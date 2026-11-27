'use strict';
(()=>{
 const D=window.PAIR_CASES,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const n=x=>Number(x).toLocaleString('zh-CN',{maximumFractionDigits:1});
 const labels={replace:'选修位置调整',rebalance:'学时重配',content:'内容与考核更新',sequence:'教学衔接',move:'课程前移'};
 const tags=ss=>ss.map(s=>'<span class="tag">'+esc(s)+'</span>').join('');
 let C=D.cases.find(c=>c.id===q.get('role'))||D.cases[0],actions={};
 const state={step:0,group:'',course:'',filter:'related',action:'',applied:new Set(),tour:false,timer:0,tourIndex:0};
 function term(c){if(c.summer||/夏季|^S[123]$/.test(c.semester))return c.summer?'第二学年夏季S2':c.semester;
  return '第'+c.semester+'学期'+(c.start===9?' · 后8周':c.end===8?' · 前8周':'');}
 function stop(){clearTimeout(state.timer);state.tour=false;$('tour').textContent='演示全流程';}
 function links(){window.DashboardNav?.update({role:C.id});$('toEffects').href='effect.html?role='+C.id+'&scenario=optimistic';}
 function setup(id,preserve=false){
  stop();C=D.cases.find(c=>c.id===id)||D.cases[0];actions=Object.fromEntries(C.actions.map(a=>[a.id,a]));
  state.group=C.groups[0].id;state.action=C.groups[0].actions[0];state.course=actions[state.action].beforeId;
  state.filter='related';state.applied.clear();if(!preserve)state.step=0;
  document.title=C.role+' · 专业方案设计';
  $('planHeading').textContent=C.role+'培养方案调整';
  $('ads').textContent=n(C.ads);$('planFoot').textContent=C.pathway;
  $('planRoles').innerHTML=D.cases.map(c=>`<button type="button" class="plan-role ${c.id===C.id?'selected':''}" data-role="${c.id}" aria-pressed="${c.id===C.id}">${esc(c.role)}</button>`).join('');
  links();try{const u=new URL(location.href);u.searchParams.set('role',C.id);history.replaceState(null,'',u);}catch{}
  show(state.step,true);
 }
 function show(step,fromTour=false){
  if(!fromTour)stop();state.step=step;
  if(step===3)C.actions.forEach(a=>state.applied.add(a.id));
  document.querySelectorAll('[role="tabpanel"]').forEach((el,i)=>el.hidden=i!==step);
  document.querySelectorAll('.step').forEach((el,i)=>{el.classList.toggle('active',i===step);el.classList.toggle('done',i<step);el.setAttribute('aria-selected',String(i===step));el.tabIndex=i===step?0:-1;});
  $('flowProgress').style.width=step/3*100+'%';
  [renderGaps,renderCourses,renderChanges,renderFinal][step]();
 }
 const group=()=>C.groups.find(g=>g.id===state.group);
 function renderGaps(){
  $('gapCards').innerHTML=C.groups.map(g=>`<button type="button" class="gap-card ${g.id===state.group?'selected':''}" data-group="${g.id}" aria-pressed="${g.id===state.group}"><h3>${esc(g.name)}</h3>${g.skills.map(s=>`<div class="skill-mini"><span>${esc(s.name)}</span><div class="tiny-track"><i style="width:${s.rate*100}%"></i></div><span class="rate">${(s.rate*100).toFixed(1)}%</span></div>`).join('')}<div class="group-covered">课程覆盖 ${g.skills.filter(s=>s.covered).length} / ${g.skills.length}项</div></button>`).join('');
  const g=group();$('gapDetail').innerHTML='<div class="detail-title">相关原课程</div><div class="tags">'+tags([...new Set(g.actions.map(id=>actions[id].before.name))])+'</div><span class="arrow">→</span><div class="detail-title">'+esc(g.recommendation)+'</div>';
 }
 function courseScope(){return state.filter==='core'?D.core:state.filter==='elective'?C.baseline:state.filter==='all'?[...D.core,...C.baseline]:[...new Set(group().actions.map(id=>actions[id].beforeId))];}
 function renderCourses(){
  const ids=courseScope();if(!ids.includes(state.course))state.course=ids[0];
  for(const[k,id]of Object.entries({related:'filterRelated',elective:'filterElective',core:'filterCore',all:'filterAll'}))$(id).classList.toggle('selected',state.filter===k);
  $('courseRows').innerHTML=ids.map(id=>{const c=D.catalog[id];return `<tr class="course-row ${id===state.course?'selected':''}" data-course="${id}" tabindex="0" role="button" aria-label="查看${esc(c.name)}"><td>${esc(c.name)}<small>${esc(c.module)}</small></td><td>${n(c.credits)}</td><td>${n(c.hours)}</td><td>${n(c.theory)} / ${n(c.practice)}</td><td>${esc(c.semester)}</td></tr>`;}).join('');
  const c=D.catalog[state.course],a=C.actions.find(a=>a.beforeId===c.id);
  $('courseScopeNote').textContent='专业核心＋选修52学分 · 832学时';
  $('courseDetail').innerHTML=`<span class="course-id">${c.id}</span><h3>${esc(c.name)}</h3><span class="caption">${esc(c.module)} · ${esc(term(c))}</span><div class="course-stats">${[['学分',c.credits],['总学时',c.hours],['理论学时',c.theory],['实践学时',c.practice]].map(([k,v])=>`<div><strong>${n(v)}</strong><small>${k}</small></div>`).join('')}</div><div class="tags">${tags(c.skills)}</div>${c.topics?'<span class="topic-label">课程主题：'+esc(c.topics)+'</span>':''}<div class="detail-action">${a?esc(labels[a.type])+' → '+esc(a.after.name):'保留原课程'}</div>`;
 }
 function renderChanges(){
  const a=actions[state.action]||C.actions[0];state.action=a.id;
  $('appliedCount').textContent='已应用 '+state.applied.size+' / '+C.actions.length+' 项';
  $('changeList').innerHTML=C.actions.map(a=>`<button type="button" class="change-item ${state.action===a.id?'selected ':''}${state.applied.has(a.id)?'applied':''}" data-action="${a.id}" aria-pressed="${state.action===a.id}"><span class="check">${state.applied.has(a.id)?'✓':''}</span><span><b>${esc(a.after.name)}</b><small>${esc(labels[a.type])}${a.outsideScope?' · 共同实践':''}</small></span></button>`).join('');
  $('editType').textContent=labels[a.type];$('editReason').textContent=n(a.after.credits)+'学分 · '+n(a.after.hours)+'学时'+(a.outsideScope?' · 共同实践':'');
  function pane(c,after){const differs=a.before.id!==a.after.id;const beforeSkills=new Set(a.before.skills);
   const skills=after?c.skills.map(s=>beforeSkills.has(s)?'<span>'+esc(s)+'</span>':'<ins>＋ '+esc(s)+'</ins>').join(' · '):c.skills.map(esc).join(' · ');
   const hs=[['theory','理论学时'],['practice','实践学时']].map(([k,t])=>`<div class="${after&&c[k]!==a.before[k]?(c[k]>a.before[k]?'plus':'minus'):''}"><strong>${n(c[k])}</strong><small>${t}</small></div>`).join('');
   return `<h3 class="${differs?(after?'added':'removed'):''}">${esc(c.name)}</h3><div class="diff-meta">${n(c.credits)}学分 · ${n(c.hours)}学时 · ${esc(term(c))}</div><div class="hours">${hs}</div><div class="caption">${after?'目标训练条目':'原有技能'}</div><div class="skill-lines">${skills||'<span class="caption">—</span>'}</div>${c.topics?'<span class="topic-label">课程主题：'+esc(c.topics)+'</span>':''}`;
  }
  $('beforeContent').innerHTML=pane(a.before,false);$('afterContent').innerHTML=pane(a.after,true);$('taskText').textContent=a.task;
  $('editStatus').textContent=state.applied.has(a.id)?'✓ 已应用':'待应用';$('applyOne').textContent=state.applied.has(a.id)?'撤销此修改':'应用此修改';
  const s=compute();$('changeSummary').textContent='专业核心＋选修 '+n(s.credits)+'学分 / '+n(s.hours)+'学时，实践 '+n(s.practice)+'学时。';
 }
 function currentIds(){if(state.applied.size===C.actions.length)return [...D.core,...C.target];return [...D.core,...C.baseline.map(id=>C.actions.find(a=>a.type==='replace'&&a.beforeId===id&&state.applied.has(a.id))?.id||id)];}
 function afterCourse(id){return state.applied.size===C.actions.length?D.plannedCatalog[id]:state.applied.has(id)?actions[id].after:D.catalog[id];}
 function compute(){const ids=currentIds(),courses=ids.map(afterCourse);return{ids,courses,credits:courses.reduce((s,c)=>s+c.credits,0),hours:courses.reduce((s,c)=>s+c.hours,0),practice:courses.reduce((s,c)=>s+c.practice,0),newCourses:courses.filter(c=>c.new)};}
 function tile(c){const a=state.applied.has(c.id)?actions[c.id]:null;return `<div class="route-course ${c.new?'new':''}"><strong>${esc(c.name)}${a?'<span class="new-mark">'+esc(c.new?'新增':labels[a.type])+'</span>':''}</strong><small>${n(c.credits)}学分 · ${n(c.theory)}理论 / ${n(c.practice)}实践 · ${esc(term(c))}</small></div>`;}
 function renderFinal(){
  const s=compute(),b=C.summary.originalPractice;
  $('finalTitle').textContent=C.role+' · 调整方案';$('finalDescription').textContent=C.actions.length+'项调整';
  $('finalChanges').innerHTML=C.actions.map(a=>`<div class="final-change"><div class="final-change-label">${esc(labels[a.type])}${a.outsideScope?' · 共同实践':''}</div><div class="final-change-courses">${a.type==='replace'?'<del>'+esc(a.before.name)+'</del><span class="change-arrow">→</span>':''}<strong>${esc(a.after.name)}</strong></div><div class="final-change-hours">${a.type==='sequence'&&term(a.before)===term(a.after)?'先修衔接':a.type==='move'||a.type==='sequence'?esc(term(a.before))+' → '+esc(term(a.after)):a.type==='rebalance'?'实践 '+n(a.before.practice)+' → '+n(a.after.practice)+' 学时':n(a.after.credits)+'学分 · '+n(a.after.hours)+'学时'}</div></div>`).join('');
  const summary=[['拓展选修','17','学分','A类5 ＋ B类10 ＋ C类2'],['核心＋选修总学时',n(s.hours),'学时','合计 '+n(s.credits)+' 学分'],['实践学时',n(b)+' → '+n(s.practice),'学时',s.practice===b?'实践总量保持':(s.practice>b?'增加 ':'减少 ')+n(Math.abs(s.practice-b))+' 学时'],['新增选修',s.newCourses.length,'门',s.newCourses.length?'每门2学分 · 32学时':'更新既有内容与教学安排']];
  $('summaryStrip').innerHTML=summary.map(([k,v,u,d])=>`<div class="summary-item"><div class="caption">${k}</div><div class="summary-value">${v}<small>${u}</small></div><div class="summary-sub">${d}</div></div>`).join('');
  const selected=s.courses.slice(D.core.length);$('finalRoute').innerHTML=[['A类','5学分',selected.slice(0,2)],['B类','10学分',selected.slice(2,7)],['C类','2学分',selected.slice(7)]].map(([k,n,cs])=>`<div class="route-bucket"><div class="bucket-label"><b>${k}</b>${n}</div><div class="bucket-courses">${cs.map(tile).join('')}</div></div>`).join('');
  $('finalCore').innerHTML=s.courses.slice(0,D.core.length).map(tile).join('');$('finalCommon').innerHTML=D.commonPractice.map(id=>tile(afterCourse(id))).join('');
  const early=selected.filter(c=>Number(c.semester)<=4),late=selected.filter(c=>Number(c.semester)>=5&&Number(c.semester)<=6);
  $('implementation').innerHTML=`<div class="milestone"><b>第3—4学期 · 基础与衔接</b>${early.map(c=>esc(c.name)).join('、')}。</div><div class="milestone"><b>第5—6学期 · 方向应用</b>${late.map(c=>esc(c.name)).join('、')}。</div><div class="milestone"><b>第7—8学期 · 综合实践</b>实习 · 毕业设计</div>`;
  const nh=s.newCourses.reduce((t,c)=>t+c.hours,0),np=s.newCourses.reduce((t,c)=>t+c.practice,0);
  $('resourceBox').innerHTML=nh?'新课每门各1班：<br><b>'+n(nh)+' 排课学时</b>，其中实践 '+n(np)+' 学时。':'无新增选修';
  const valid=s.credits===52&&s.hours===832&&new Set(s.ids).size===17;
  $('validation').innerHTML=(valid?['52学分','832学时','A5＋B10＋C2','无重复计分']:['当前组合需核对']).map(v=>'<span>'+v+'</span>').join('');
 }
 function apply(id){if(state.applied.has(id))state.applied.delete(id);else state.applied.add(id);renderChanges();const e=document.querySelector('.editor');e.classList.remove('flash');void e.offsetWidth;e.classList.add('flash');}
 function exportPlan(){const s=compute(),rows=[['培养路径','原课程','方案课程','课程号或方案编号','学分','总学时','理论学时','实践学时','教学时点','动作']];s.courses.forEach(c=>{const a=actions[c.id];rows.push([C.role,a?.before.name||c.name,c.name,c.id,c.credits,c.hours,c.theory,c.practice,term(c),a?labels[a.type]:'保留']);});const text='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=C.role+'_课程调整方案.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 function startTour(){if(state.tour){stop();return;}state.applied.clear();state.tour=true;state.tourIndex=0;$('tour').textContent='停止演示';const events=[()=>show(0,true),()=>{state.filter='all';show(1,true);},...C.actions.map(a=>()=>{state.action=a.id;show(2,true);state.applied.add(a.id);renderChanges();}),()=>show(3,true)];function tick(){if(!state.tour)return;if(state.tourIndex===events.length){stop();return;}events[state.tourIndex++]();state.timer=setTimeout(tick,1400);}if(matchMedia('(prefers-reduced-motion: reduce)').matches){show(3,true);stop();}else tick();}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-role],[data-group],[data-course],[data-action],button');if(!b)return;
  if(b.dataset.role){setup(b.dataset.role,true);return;}
  if(b.dataset.group){stop();state.group=b.dataset.group;state.course=actions[group().actions[0]].beforeId;renderGaps();return;}
  if(b.dataset.course){state.course=b.dataset.course;renderCourses();return;}
  if(b.dataset.action){stop();state.action=b.dataset.action;renderChanges();return;}
  if(b.dataset.step){show(Number(b.dataset.step));return;}
  const filters={filterRelated:'related',filterElective:'elective',filterCore:'core',filterAll:'all'};
  if(filters[b.id]){stop();state.filter=filters[b.id];renderCourses();return;}
  if(b.id==='tour')startTour();if(b.id==='reset')setup(C.id);
  if(b.id==='toCourses'){state.filter='all';show(1);}if(b.id==='toChanges'){state.action=group().actions[0];show(2);}
  if(b.id==='applyOne'){stop();apply(state.action);}if(['previewPlan','completePlan'].includes(b.id))show(3);
  if(b.id==='backChanges')show(2);if(b.id==='export')exportPlan();
 });
 document.addEventListener('keydown',e=>{const row=e.target.closest('[data-course]');if(row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();state.course=row.dataset.course;renderCourses();}
  if(e.target.closest('.step')&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();show((state.step+(e.key==='ArrowRight'?1:3))%4);$('tab'+state.step).focus();}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});setup(C.id);
})();
