'use strict';
(() => {
  const D=window.EFFECT_DATA,$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct=v=>(100*v).toFixed(2)+'%',num=v=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:0});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const query=new URLSearchParams(location.search),requested=query.get('role')||'overview';
  const initialMode=D.modes.find(m=>m.id==='rollout');
  const state={mode:initialMode.id,scope:initialMode.scopes.some(s=>s.id===requested)?requested:'overview',year:4,focus:['optimistic','base','pessimistic'].includes(query.get('scenario'))?query.get('scenario'):'all',playing:false,frame:0,progress:1};
  const mode=()=>D.modes.find(m=>m.id===state.mode);
  if(query.has('mode')){try{const u=new URL(location.href);u.searchParams.delete('mode');history.replaceState(null,'',u);}catch{}}
  const scope=()=>mode().scopes.find(s=>s.id===state.scope);
  const X=[60,300,540,780],Y=v=>290-266*v;
  const yearNames=['第一学年','第二学年','第三学年','第四学年'];
  const node=(tag,attrs={},text)=>{const el=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el;};
  const activeScenario=()=>mode().scenarios.find(s=>s.id===state.focus)||mode().scenarios[0];
  function delta(v,b){const d=(v-b)*100;return Math.abs(d)<.000001?'与原方案一致':(d>0?'增加 ':'减少 ')+Math.abs(d).toFixed(2)+' 个百分点';}
  function announce(t){$('announcement').textContent=t;}

  function riskLinks(){
    window.DashboardNav?.update({role:state.scope,scenario:state.focus==='all'?'optimistic':state.focus,mode:state.mode});
    const q=new URLSearchParams({role:state.scope,mode:state.mode,scenario:state.focus==='all'?'optimistic':state.focus});
    for(const id of ['riskNext']){const el=$(id);if(el)el.href='risk.html?'+q;}
  }
  function renderScopes(){
    $('scopes').innerHTML=mode().scopes.map(s=>`<button class="scope-button ${s.id===state.scope?'selected':''}" data-scope="${s.id}" aria-pressed="${s.id===state.scope}" type="button">${esc(s.name)}</button>`).join('');
    $('chartHeading').textContent=scope().label;riskLinks();
    $('overlapNote').textContent=scope().coincident?'三种情景曲线重合':'';
  }
  function renderLegend(){
    $('legend').innerHTML='<span class="legend-original"><i class="line-key original"></i>原方案</span>'+
      mode().scenarios.map(s=>`<button class="legend-button ${state.focus===s.id?'selected':''}" style="--series:${s.color}" data-focus="${s.id}" aria-pressed="${state.focus===s.id}" type="button"><i class="line-key ${s.id}"></i>${s.name}</button>`).join('')+
      `<button class="legend-button ${state.focus==='all'?'selected':''}" data-focus="all" aria-pressed="${state.focus==='all'}" type="button">全部</button>`;
  }
  function renderChart(){
    const s=scope(),grid=$('grid');grid.replaceChildren();
    for(const tick of [0,.25,.5,.75,1]){
      grid.append(node('line',{x1:60,y1:Y(tick),x2:780,y2:Y(tick),class:'grid-line'}));
      grid.append(node('text',{x:46,y:Y(tick)+4,'text-anchor':'end',class:'axis-text'},String(tick*100)));
    }
    grid.append(node('text',{x:26,y:13,'text-anchor':'middle',class:'axis-text'},'%'));
    const axes=$('axisLabels');axes.replaceChildren();
    X.forEach((x,i)=>axes.append(node('text',{x,y:321,'text-anchor':i===0?'start':i===3?'end':'middle',class:'axis-label'},'第'+(i+1)+'学年末')));
    const hits=$('yearHits');hits.replaceChildren();
    X.forEach((x,i)=>hits.append(node('rect',{x:Math.max(55,x-112),y:20,width:i===3?117:224,height:280,class:'year-hit',
      'data-year':i+1,role:'button',tabindex:0,'aria-label':'查看第'+(i+1)+'学年末的课程覆盖率'})));
    const curves=$('curves');curves.replaceChildren();
    const series=[...mode().scenarios,{id:'baseline',name:'原方案',color:'#263B4A'}];
    for(const line of series){
      const g=node('g',{class:'chart-series','data-series':line.id,style:'--series:'+line.color,'pointer-events':'none'});
      const path=s.years.map((r,i)=>(i?'L':'M')+X[i]+' '+Y(r[line.id])).join(' ');
      g.append(node('path',{d:path,class:'series-line '+line.id}));
      s.years.forEach((r,i)=>g.append(node('circle',{cx:X[i],cy:Y(r[line.id]),r:3.2,class:'series-point','data-point-year':i+1})));
      curves.append(g);
    }
    $('chartTitle').textContent=s.name+'：原方案与三种实施情景的四年课程覆盖率';
    $('chartDesc').textContent=s.years.map(r=>'第'+r.year+'学年末，原方案'+pct(r.baseline)+'，乐观'+pct(r.optimistic)+'，基准'+pct(r.base)+'，悲观'+pct(r.pessimistic)).join('；')+(s.coincident?'。三种情景曲线重合。':'。');
    applyFocus();drawCursor();
  }
  function applyFocus(){
    document.querySelectorAll('[data-series]').forEach(g=>g.classList.toggle('dim',state.focus!=='all'&&g.dataset.series!=='baseline'&&g.dataset.series!==state.focus));
    document.querySelectorAll('[data-series] circle').forEach(c=>c.setAttribute('r',Number(c.dataset.pointYear)===state.year?'4.3':'3.2'));
  }
  function drawCursor(){
    const x=X[state.year-1];$('cursor').replaceChildren(node('rect',{x:x-27,y:20,width:54,height:275,class:'cursor-band'}),node('line',{x1:x,y1:20,x2:x,y2:295,class:'cursor-line'}));
    applyFocus();
  }
  function renderSnapshot(){
    const r=scope().years[state.year-1];$('snapshotTitle').textContent='第'+state.year+'学年末';
    $('originalValue').textContent=pct(r.baseline);
    $('stageValues').innerHTML=mode().scenarios.map(s=>`<button class="stage-value ${state.focus!=='all'&&state.focus!==s.id?'dim':''}" style="--series:${s.color}" data-focus="${s.id}" aria-pressed="${state.focus===s.id}" type="button"><span class="stage-name"><i class="line-key ${s.id}"></i>${s.name}</span><strong data-value="${s.id}">${pct(r[s.id])}</strong><small>${delta(r[s.id],r.baseline)}</small><span class="stage-interval">95%区间 ${pct(scope().uncertainty[s.id][state.year-1].lower)}—${pct(scope().uncertainty[s.id][state.year-1].upper)}</span></button>`).join('');
  }
  function renderTimeline(){
    $('timeline').innerHTML=D.years.map(y=>`<button class="year-button ${state.year===y.year?'selected':''}" data-year="${y.year}" aria-pressed="${state.year===y.year}" type="button"><span class="year-num">0${y.year}</span><span><b>${y.title}</b><small>${y.subtitle}</small></span></button>`).join('');
  }
  function renderEvents(){
    const sc=activeScenario(),year=D.years[state.year-1],events=scope().events[sc.id].filter(e=>e.year===state.year);
    $('stageKicker').textContent=yearNames[state.year-1];$('stageHeading').textContent=year.title;
    $('stageScenario').textContent=sc.name+'情景';
    if(events.length){
      $('courseEvents').innerHTML=events.map(e=>`<div class="course-event"><b>${esc(e.name)}${e.new?'<span class="event-mark">新增</span>':''}</b><small>${e.weeks.startsWith('夏季')?'第二学年'+esc(e.weeks):'第'+e.semester+'学期'+(e.weeks?' · '+esc(e.weeks):'')} · ${esc(e.action)}</small></div>`).join('');
    }else{
      const title=state.year===1?'完成数学、程序设计与基础实训':state.year===4?'衔接实习、毕业设计与成果检验':'按原课程安排完成本学年训练';
      $('courseEvents').innerHTML=`<div class="empty-stage"><span class="stage-icon" aria-hidden="true">${state.year===4?'✓':'↗'}</span><div><p>${title}</p></div></div>`;
    }
  }
  function renderScenarios(){
    const s=scope();$('scenarioCards').innerHTML=mode().scenarios.map(sc=>{
      const impl=s.implementation[sc.id],isOverview=s.id==='overview';
      const courses=isOverview?sc.courses:impl.courses;
      const updated=isOverview?sc.updatedCourses:impl.updatedCourses;
      const updateHTML=`<span class="existing-update"><b>${isOverview?'更新课程':'本路径更新 '+updated.length+' 门'}</b><small>${esc(updated.length?updated.join('、'):'无更新')}</small></span>`;
      const list=courses.length?courses.map(n=>'<span>'+esc(n)+'</span>').join(''):'<span>'+'本路径无新增选修'+'</span>';
      const bottom=impl.fallback.length?'保留原选修：'+impl.fallback.join('、'):
        isOverview?'':'核心＋选修实践：'+num(s.originalPractice)+' → '+num(impl.practice)+'学时';
      return `<button class="scenario-card ${state.focus===sc.id?'selected':''}" style="--series:${sc.color}" data-focus="${sc.id}" aria-pressed="${state.focus===sc.id}" type="button"><span class="scenario-top"><b>${sc.name}情景</b><span class="scenario-budget">${sc.budget}<small>学时</small></span></span><span class="scenario-budget-label">全专业新课排课 · 各1班</span><span class="scenario-update-count">既有课程更新 ${sc.updatedCount} 门</span><span class="scenario-course-list">${list}</span>${updateHTML}</button>`;
    }).join('');
  }
  function refreshStage(){renderSnapshot();renderTimeline();renderEvents();drawCursor();}
  function focusScenario(id){
    state.focus=id===state.focus?'all':id;riskLinks();renderLegend();renderSnapshot();renderEvents();renderScenarios();applyFocus();
    announce(state.focus==='all'?'显示全部情景':activeScenario().name+'情景已突出显示');
  }
  function finish(){
    cancelAnimationFrame(state.frame);state.playing=false;state.progress=1;$('reveal').setAttribute('width','760');
    $('replay').innerHTML='<span aria-hidden="true">↻</span> 重播走势';
    $('replay').setAttribute('aria-label','重新演示四年课程覆盖走势');
  }
  function selectYear(year){finish();state.year=year;refreshStage();announce(scope().name+'，第'+year+'学年末，原方案'+$('originalValue').textContent+'，乐观'+pct(scope().years[year-1].optimistic));}
  function play(){
    if(state.playing){finish();return;}
    if(reduce.matches){state.year=4;finish();refreshStage();return;}
    state.playing=true;state.progress=0;state.year=1;refreshStage();
    $('replay').innerHTML='<span aria-hidden="true">Ⅱ</span> 停止演示';
    $('replay').setAttribute('aria-label','停止当前走势演示');
    const start=performance.now(),duration=3700;
    function tick(now){
      if(!state.playing)return;
      state.progress=Math.max(0,Math.min(1,(now-start)/duration));$('reveal').setAttribute('width',String(5+755*state.progress));
      const next=Math.min(4,1+Math.floor(state.progress*3));
      if(next!==state.year){state.year=next;refreshStage();}
      if(state.progress<1)state.frame=requestAnimationFrame(tick);else{finish();state.year=4;refreshStage();announce('四年走势演示完成');}
    }
    state.frame=requestAnimationFrame(tick);
  }
  function selectScope(id){
    finish();state.scope=id;state.year=4;renderScopes();renderLegend();renderChart();refreshStage();renderScenarios();
    try{const u=new URL(location.href);u.searchParams.set('role',id);u.searchParams.set('mode',state.mode);history.replaceState(null,'',u);}catch{}
    announce('已切换至'+scope().name);
  }
  function exportData(){
    const s=scope(),rows=[['方案版本','情景口径','培养路径','学年末','情景','覆盖率','SGI','相对原方案变化_百分点','覆盖率95%下界','覆盖率95%上界','改善95%下界_百分点','改善95%上界_百分点']];
    for(const r of s.years)for(const sc of [{id:'baseline',name:'原方案'},...mode().scenarios]){
      const interval=s.uncertainty[sc.id]?.[r.year-1];
      rows.push([D.version,mode().name,s.name,r.year,sc.name,r[sc.id],1-r[sc.id],100*(r[sc.id]-r.baseline),interval?.lower??'',interval?.upper??'',interval?.gainLower??'',interval?.gainUpper??'']);
    }
    const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
    a.href=url;a.download='效果验证_'+s.name+'_四年情景.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    announce('当前路径四年情景数据已导出');
  }
  document.addEventListener('click',e=>{const el=e.target.closest('[data-scope],[data-focus],[data-year]');if(!el)return;
    if(el.dataset.scope){selectScope(el.dataset.scope);return;}
    if(el.dataset.focus){focusScenario(el.dataset.focus);return;}
    if(el.dataset.year)selectYear(Number(el.dataset.year));
  });
  $('chart').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.year){e.preventDefault();selectYear(Number(e.target.dataset.year));}});
  $('timeline').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();const next=(state.year-1+(e.key==='ArrowRight'?1:3))%4+1;selectYear(next);$('timeline').querySelector('[data-year="'+next+'"]').focus();
  }});
  $('replay').addEventListener('click',play);$('export').addEventListener('click',exportData);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.playing)finish();});
  reduce.addEventListener('change',()=>{if(reduce.matches){finish();state.year=4;refreshStage();}});
  renderScopes();renderLegend();renderChart();refreshStage();renderScenarios();
  if(!reduce.matches)play();else finish();
})();
