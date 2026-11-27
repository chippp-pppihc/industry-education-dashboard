'use strict';
(()=>{
  const D=window.RISK_DATA,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct=v=>(100*v).toFixed(2)+'%',n=v=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:1});
  const valid=(items,id,fallback)=>items.some(x=>x.id===id)?id:fallback;
  const state={scope:valid(D.scopes,q.get('role'),'software'),mode:'rollout',
    scenario:valid(D.scenarios,q.get('scenario'),'optimistic'),type:valid(D.types,q.get('risk'),'faculty'),factor:1.5,caseId:'',actionId:'',applied:false};
  const context=()=>D.contexts.find(c=>c.scope===state.scope&&c.mode===state.mode&&c.scenario===state.scenario);
  const cases=()=>context().cases[state.type].filter(c=>state.type!=='demand'||c.factor===state.factor);
  const selected=()=>cases().find(c=>c.id===state.caseId);
  const selectedAction=()=>selected()?.actions.find(a=>a.id===state.actionId);
  const credits=r=>r.creditsMin===r.creditsMax?n(r.creditsMin):n(r.creditsMin)+'–'+n(r.creditsMax);
  const term=c=>'第'+c.semester+'学期'+(c.start===9?' · 后8周':c.end===8?' · 前8周':'');
  const icons={teacher:'<path d="M3 5h18v12H3zM7 21l5-4 5 4M7 9h4m-4 4h7m3-5v5"/>',
    lab:'<path d="M5 4h14v12H5zM8 20h8m-4-4v4M8 8h3v4H8zm6 0h2m-2 4h2"/>',
    gate:'<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 12l2 2 5-5M8 18h7"/>',
    demand:'<path d="M3 20h18M5 16l5-6 4 3 6-8m-5 0h5v5M5 5v3"/>'};
  function link(){
    window.DashboardNav?.update({role:state.scope,scenario:state.scenario,mode:state.mode});
    const query=new URLSearchParams({role:state.scope,mode:state.mode,scenario:state.scenario});
    $('backEffects').href='effect.html?'+query;
    try{const url=new URL(location.href);for(const[k,v]of query)url.searchParams.set(k,v);url.searchParams.set('risk',state.type);history.replaceState(null,'',url);}catch{}
  }
  function controls(){
    $('scopes').innerHTML=D.scopes.map(s=>`<button type="button" class="scope-button ${s.id===state.scope?'selected':''}" data-scope="${s.id}" aria-pressed="${s.id===state.scope}">${esc(s.name)}</button>`).join('');
    $('scenarios').innerHTML=D.scenarios.map(s=>`<button type="button" class="condition-button ${s.id===state.scenario?'selected':''}" data-scenario="${s.id}" aria-pressed="${s.id===state.scenario}">${s.name}计划</button>`).join('');
    $('riskTypes').innerHTML=D.types.map(t=>{const count=context().cases[t.id].length;
      return `<button type="button" class="risk-type ${t.id===state.type?'selected':''} ${count?'':'inactive'}" data-type="${t.id}" aria-pressed="${t.id===state.type}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[t.icon]}</svg><strong>${t.name}</strong><small>${count?count+'项风险':'未触发'}</small></button>`;
    }).join('');
    $('contextLabel').textContent=context().scopeName+' · '+context().scenarioName+'计划';
    $('pressureControl').hidden=state.type!=='demand';
    $('pressureControl').querySelectorAll('[data-factor]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.factor)===state.factor)));
    link();
  }
  function timeline(){
    const list=cases();
    $('semesterTrack').innerHTML=[4,5,6].map(semester=>{
      const items=list.filter(c=>c.course.semester===semester),title=semester===4?'语言与应用衔接':semester===5?'系统与方向基础':'方向项目与综合实践';
      const chip=c=>`<button type="button" class="course-chip ${c.id===state.caseId?'selected':''}" data-case="${esc(c.id)}" aria-pressed="${c.id===state.caseId}">${esc(c.course.name)}${c.course.start===9?'<small>后8周</small>':c.course.end===8?'<small>前8周</small>':''}</button>`;
      return `<div class="semester"><div class="semester-heading"><b>第${semester}学期</b><span>${title}</span></div>${items.length?items.slice(0,3).map(chip).join('')+(items.length>3?`<details class="more-courses"><summary>另${items.length-3}门课程</summary>${items.slice(3).map(chip).join('')}</details>`:''):'<div class="semester-empty">—</div>'}</div>`;
    }).join('');
  }
  function nodes(){
    const c=selected(),a=selectedAction(),empty=!c;
    $('responseFlow').hidden=empty;$('emptyRisk').hidden=!empty;
    if(empty){
      $('emptyRisk').innerHTML='<h3>当前组合未触发这项风险</h3><button type="button" class="btn" data-type="lab">查看实验资源风险</button>';
      return;
    }
    const beforeLabel=state.type==='demand'?'压力下课程覆盖':'受阻时可完成选修';
    const beforeValue=state.type==='demand'?pct(c.before.coverage):credits(c.before)+'学分';
    $('riskNode').innerHTML=`<h3>${esc(c.course.name)}</h3><span class="node-term">${term(c.course)}</span><p class="node-description">${esc(c.issue)}</p><div class="node-impact">${beforeLabel} <b>${beforeValue}</b></div><span class="node-small">${esc(c.trigger)}</span>${c.affectedCourses.length>1?`<span class="node-small">关联影响：${esc(c.affectedCourses.join('、'))}</span>`:''}`;
    $('actionOptions').innerHTML=c.actions.length>1?c.actions.map(x=>`<button type="button" class="action-option ${x.id===a.id?'selected':''}" data-action="${x.id}" aria-pressed="${x.id===a.id}">${esc(x.title)}</button>`).join(''):'';
    $('actionNode').innerHTML=`<h3>${esc(a.title)}</h3><p class="node-description">${esc(a.body)}</p>${c.skills?`<div class="task-skills">${c.skills.map(s=>`<span>${esc(s)}</span>`).join('')}</div>`:''}`;
    $('runResponse').textContent=state.applied?'重新演示预案 ↻':'查看应对后的变化';
    $('outcomeNode').classList.toggle('pending',!state.applied);$('outcomeNode').classList.toggle('ready',state.applied);
    $('responseFlow').classList.toggle('applied',state.applied);
    $('outcomeContent').innerHTML=state.applied?`<h3>${esc(a.finalTitle)}</h3><div class="outcome-stat">${pct(a.result.coverage)}<small>目标覆盖</small></div><span class="node-small">${a.result.paths>1?'各路径保留':'拓展选修保持'} ${credits(a.result)}学分</span>`:'<div class="pending-outcome">待运行预案</div>';
  }
  function bars(rows,max,format){
    return rows.map((r,i)=>`<div class="compare-row ${r.kind||(i?'after':'')}"><div class="compare-label"><span>${esc(r.label)}</span><strong>${format(r.value)}</strong></div><div class="compare-track"><i style="width:${Math.max(0,Math.min(100,r.value/max*100))}%"></i></div></div>`).join('');
  }
  function results(){
    const c=selected(),a=selectedAction(),show=!!c&&state.applied;
    $('resultsContent').hidden=!show;$('resultPlaceholder').hidden=show;$('exportRisk').hidden=!show;
    if(!show)return;
    const after=a.result,before=c.before,planned=context().planned,diff=100*(after.coverage-c.reference.coverage);
    $('coverageBasis').textContent=state.type==='demand'?'同一需求压力':'同一需求权重';
    const coverageRows=state.type==='demand'?[]:[{label:'原计划',value:c.reference.coverage,kind:'reference'}];
    coverageRows.push({label:state.type==='demand'?'压力下原计划':'受阻时',value:before.coverage,kind:'risk'},{label:'预案落实后',value:after.coverage,kind:'after'});
    $('coverageBars').innerHTML=bars(coverageRows,1,pct);
    $('coverageMessage').innerHTML=Math.abs(diff)<1e-10?'恢复原覆盖':`相对${state.type==='demand'?'压力下原计划':'原计划'} ${pct(c.reference.coverage)}，${diff>0?'增加':'减少'} <b>${Math.abs(diff).toFixed(2)} 个百分点</b>。`;
    $('hoursBars').innerHTML=bars([{label:'原计划',value:planned.newHours,kind:'reference'},{label:'应对后',value:after.newHours,kind:'after'}],Math.max(planned.newHours,after.newHours,32),n);
    $('hoursMessage').innerHTML=after.newHours<planned.newHours?`减少 <b>${n(planned.newHours-after.newHours)} 学时</b>新课排课。`:'排课量不变';
    $('creditValue').textContent=credits(after);$('creditBefore').textContent=state.type==='demand'?'17学分':'受阻时可完成：'+credits(before)+'学分'+(before.paths>1?'（各路径范围）':'');
    $('checks').innerHTML=a.checks.map(k=>`<div class="check ${k.status==='pending'?'pending':''}"><i aria-hidden="true">${k.status==='pending'?'!':'✓'}</i><div><b>${esc(k.name)}</b></div></div>`).join('');
  }
  function render(){
    const list=cases();if(!list.some(c=>c.id===state.caseId))state.caseId=list[0]?.id||'';
    const c=selected();if(c&&!c.actions.some(a=>a.id===state.actionId))state.actionId=c.actions[0].id;
    controls();timeline();nodes();results();
  }
  function change(key,value){
    state[key]=value;state.applied=false;
    if(['scope','mode','scenario','type','factor'].includes(key)){state.caseId='';state.actionId='';}
    if(key==='caseId')state.actionId='';render();
    $('announcement').textContent=selected()?context().scopeName+'，'+selected().course.name+'，'+selected().title:'当前组合未触发此风险';
  }
  function run(){
    if(!selected())return;state.applied=true;nodes();results();
    const flow=$('responseFlow');flow.classList.remove('applied');void flow.offsetWidth;flow.classList.add('applied');
    $('announcement').textContent='预案已展开；目标覆盖'+pct(selectedAction().result.coverage)+'，选修'+credits(selectedAction().result)+'学分；'+selectedAction().condition;
  }
  function exportRisk(){
    const c=selected(),a=selectedAction();if(!c||!state.applied)return;
    const rows=[['项目','内容'],['培养路径',context().scopeName],['口径',context().modeName],['实施情景',context().scenarioName],
      ['风险',D.types.find(t=>t.id===state.type).name],['受影响课程',c.course.name],['教学时点',term(c.course)],['应对动作',a.title],
      ['AI提及权重倍率',c.factor],['受阻或压力覆盖率',c.before.coverage],['预案目标覆盖率',a.result.coverage],
      ['原计划新课排课学时',context().planned.newHours],['应对新课排课学时',a.result.newHours],['拓展选修学分',credits(a.result)],['执行条件',a.condition]];
    const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),el=document.createElement('a');el.href=url;el.download='风险应对_'+context().scopeName+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const mapping={scope:'scope',scenario:'scenario',type:'type',case:'caseId',action:'actionId',factor:'factor'};
    for(const[k,key]of Object.entries(mapping))if(b.dataset[k]!==undefined){change(key,k==='factor'?Number(b.dataset[k]):b.dataset[k]);return;}
    if(b.id==='runResponse')run();
    if(b.id==='resetRisk'){state.applied=false;state.caseId='';state.actionId='';render();}
    if(b.id==='exportRisk')exportRisk();
  });
  render();
})();
