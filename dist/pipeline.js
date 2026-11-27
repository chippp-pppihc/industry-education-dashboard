'use strict';
(()=>{
 const D=window.PIPELINE_DATA,$=id=>document.getElementById(id),q=new URLSearchParams(location.search),page=document.body.dataset.page;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const n=v=>Number(v).toLocaleString('zh-CN'),pct=v=>(100*v).toFixed(1)+'%';
 let storedRole='software';try{storedRole=sessionStorage.getItem('pipeline-role')||storedRole;}catch{}
 let role=D.roles.some(r=>r.id===q.get('role'))?q.get('role'):D.roles.some(r=>r.id===storedRole)?storedRole:'software';
 const url=file=>file+'?role='+encodeURIComponent(role);
 function links(){
  window.DashboardNav?.update({role});
  $('next').href=url(page==='data'?'features.html':'index.html');
 }
 links();
 const announce=t=>{$('announcement').textContent=t;};
 const fieldsTable=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const schoolCount=name=>D.employment.find(e=>e.name===name)?.count;
 if(page==='data'){
  const state={busy:false,tab:'jobs',timers:[],frames:new Set()};
  const previewNames={jobs:'招聘样本',courses:'课程信息',employment:'毕业去向'};
  function renderSources(){
   const metrics=[['分析公告',D.summary.analysisAds,'条'],['培养课程',D.summary.courses,'门'],['技能条目',D.summary.skills,'项'],['技术归组',D.summary.groups,'组'],['毕业生',schoolCount('本科毕业生'),'人']];
   $('sources').innerHTML=metrics.map(([label,value,unit],i)=>'<div class="metric" style="--load-delay:'+(i*65)+'ms"><span class="metric-label">'+label+'</span><div class="metric-number"><span data-count="'+value+'">'+n(value)+'</span><small>'+unit+'</small></div></div>').join('');
   const samples=[['计算机相关公告',D.summary.relatedAds],['本科应届主样本',D.summary.mainAds],['七方向分析样本',D.summary.analysisAds]];
   $('funnel').innerHTML=samples.map(([label,value],i)=>'<div class="sample-row" style="--load-delay:'+(i*85)+'ms"><span class="sample-label">'+label+'</span><div class="sample-track"><i class="'+(i?'secondary':'')+'" style="width:'+(100*value/D.summary.relatedAds)+'%"></i></div><strong data-count="'+value+'">'+n(value)+'</strong><span class="sample-share">'+(i?(100*value/D.summary.relatedAds).toFixed(2)+'%':'100%')+'</span></div>').join('');
   const total=schoolCount('本科毕业生'),advanced=schoolCount('深造'),other=schoolCount('非深造毕业生'),circumference=2*Math.PI*76;
   $('cohort').innerHTML='<svg viewBox="0 0 220 220" class="cohort-ring" role="img" aria-label="2024届毕业'+total+'人，深造'+advanced+'人，非深造'+other+'人"><circle cx="110" cy="110" r="76" fill="none" stroke="#78B6C8" stroke-width="22"/><circle class="cohort-arc" style="--ring-start:'+(circumference*advanced/total)+'px" cx="110" cy="110" r="76" fill="none" stroke="#466F87" stroke-width="22" stroke-dasharray="'+circumference*advanced/total+' '+circumference+'" transform="rotate(-90 110 110)"/><text x="110" y="110" text-anchor="middle" class="cohort-total" data-count="'+total+'">'+total+'</text><text x="110" y="137" text-anchor="middle" class="cohort-year">2024届</text></svg><div class="cohort-legend">'+[['深造',advanced,''],['非深造',other,'secondary']].map(([label,value,kind])=>'<div class="cohort-row"><span class="cohort-key '+kind+'"></span><span>'+label+'</span><strong><span data-count="'+value+'">'+n(value)+'</span><small>人</small></strong><span class="cohort-share">'+(100*value/total).toFixed(2)+'%</span></div>').join('')+'</div>';
  }
  function preview(){
   $('previewTabs').innerHTML=D.sources.map(s=>'<button type="button" role="tab" data-preview="'+s.id+'" aria-selected="'+(s.id===state.tab)+'">'+previewNames[s.id]+'</button>').join('');
   let headers,rows;
   if(state.tab==='jobs'){
    headers=['岗位名称','岗位方向','发布日期','工作地','学历'];
    rows=D.examples.filter(e=>e.year===2025).slice(0,4).map(e=>['<a class="row-title-link" href="features.html?role='+e.role+'&sample='+e.id+'">'+esc(e.title)+'</a>',esc(D.roles.find(r=>r.id===e.role).name),esc(e.date),esc(e.city),esc(e.degree)]);
   }else if(state.tab==='courses'){
    headers=['课程名称','课程模块','学分','总学时','开课学期'];
    rows=D.courses.filter(c=>c.vector.some(Boolean)).slice(0,4).map(c=>['<a class="row-title-link" href="features.html?role='+role+'&source=courses&sample='+c.id+'">'+esc(c.title)+'</a>',esc(c.module),n(c.credits),c.hours===null?'—':n(c.hours),esc(c.semester)]);
   }else{
    headers=['2024届主体专业','人数'];rows=D.employment.map(e=>[esc(e.name),n(e.count)]);
   }
   $('preview').innerHTML=fieldsTable(headers,rows);
   $('previewCount').textContent=rows.length+'条展示记录';
  }
  function animateNumbers(root){
   for(const element of root.querySelectorAll('[data-count]')){
    const target=Number(element.dataset.count),start=performance.now();let frame;
    element.textContent='0';
    const tick=now=>{
     state.frames.delete(frame);
     const progress=Math.max(0,Math.min(1,(now-start)/720));
     element.textContent=n(Math.round(target*(1-Math.pow(1-progress,3))));
     if(progress<1&&state.busy){frame=requestAnimationFrame(tick);state.frames.add(frame);}
    };
    frame=requestAnimationFrame(tick);state.frames.add(frame);
   }
  }
  function finishLoad(){
   state.busy=false;
   state.timers.forEach(clearTimeout);state.timers=[];
   state.frames.forEach(cancelAnimationFrame);state.frames.clear();
   renderSources();preview();
   const view=$('dataWorkbench');view.classList.remove('is-reloading','load-demand','load-supply','load-table');view.setAttribute('aria-busy','false');
   $('loadStatus').textContent='数据已就绪';$('loadStatus').classList.add('ready');
   $('loadData').classList.remove('is-loading');$('loadData').textContent='重新加载';$('loadData').disabled=false;
   announce('已载入'+n(D.summary.analysisAds)+'条分析公告、'+n(D.summary.courses)+'门课程及毕业去向数据。');
  }
  function load(){
   if(state.busy)return;
   state.busy=true;
   const view=$('dataWorkbench');
   view.classList.remove('load-demand','load-supply','load-table');view.classList.add('is-reloading');view.setAttribute('aria-busy','true');
   $('loadData').disabled=true;$('loadData').textContent='正在加载';$('loadData').classList.add('is-loading');
   $('loadStatus').classList.remove('ready');$('loadStatus').textContent='读取数据';
   renderSources();preview();$('previewCount').textContent='正在读取样本';
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){finishLoad();return;}
   for(const root of [$('sources'),$('funnel'),$('cohort')])for(const el of root.querySelectorAll('[data-count]'))el.textContent='0';
   animateNumbers($('sources'));
   const later=(fn,delay)=>state.timers.push(setTimeout(fn,delay));
   later(()=>{view.classList.add('load-demand');$('loadStatus').textContent='整理招聘样本';animateNumbers($('funnel'));},700);
   later(()=>{view.classList.add('load-supply');$('loadStatus').textContent='关联培养数据';animateNumbers($('cohort'));},1450);
   later(()=>{view.classList.add('load-table');$('loadStatus').textContent='载入样本表格';preview();},2250);
   later(finishLoad,3100);
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-preview]');if(b&&!state.busy){state.tab=b.dataset.preview;preview();}});
  $('loadData').addEventListener('click',load);renderSources();preview();
  return;
 }
 const stages={jobs:['文本整理','条目识别','标准归组','数值编码'],courses:['课程字段','技能对应','标准归组','数值编码']};
 const state={source:q.get('source')==='courses'?'courses':'jobs',year:'all',sample:q.get('sample'),stage:0,matrix:'items',playing:false,timer:0};
 const skillIndex=Object.fromEntries(D.skills.map((s,i)=>[s.id,i]));
 const item=()=>state.source==='jobs'?D.examples.find(e=>e.id===state.sample):D.courses.find(c=>c.id===state.sample);
 const accepted=e=>e.evidence.filter(x=>x.accepted);
 const unique=values=>[...new Set(values)];
 function candidates(){return state.source==='jobs'?D.examples.filter(e=>e.role===role&&(state.year==='all'||String(e.year)===state.year)):D.courses;}
 function choose(){const options=candidates();if(!options.some(e=>e.id===state.sample)){
  if(state.source==='jobs')state.sample=options.find(e=>e.year===2025)?.id||options.at(-1).id;
  else state.sample=options.find(e=>e.title.includes('Python'))?.id||options.find(e=>e.vector.some(Boolean)).id;
 }}
 function stop(){clearTimeout(state.timer);state.playing=false;$('play').textContent='播放提取过程';}
 function setup(){
  choose();$('role').innerHTML=D.roles.map(r=>'<option value="'+r.id+'"'+(r.id===role?' selected':'')+'>'+esc(r.name)+'</option>').join('');
  $('year').value=state.year;$('yearLabel').hidden=state.source==='courses';
  $('sampleLabel').textContent=state.source==='jobs'?'展示样本':'展示课程';
  $('sample').innerHTML=candidates().map(e=>'<option value="'+e.id+'"'+(e.id===state.sample?' selected':'')+'>'+esc(state.source==='jobs'?e.year+' · '+e.title:e.title)+'</option>').join('');
  for(const b of $('sourceTabs').querySelectorAll('button'))b.setAttribute('aria-selected',String(b.dataset.source===state.source));
  links();render();
 }
 function markedText(e){
  const text=e.text;if(state.stage===0)return esc(text);
  const order={'技能':0,'能力':1,'工作活动':2};
  const spans=accepted(e).slice().sort((a,b)=>a.start-b.start||(order[a.category]-order[b.category])||b.end-a.end);
  let at=0,html='';
  for(const s of spans){if(s.start<at)continue;html+=esc(text.slice(at,s.start))+'<mark class="'+(s.category==='能力'?'ability':s.category==='工作活动'?'activity':'skill')+'" title="'+esc(s.name+' · '+s.group)+'">'+esc(text.slice(s.start,s.end))+'</mark>';at=s.end;}
  return html+esc(text.slice(at));
 }
 function sourceDocument(){
  const e=item();$('documentKicker').textContent=state.source==='jobs'?'企业招聘 / JD原文':'学校培养 / 课程信息';$('documentTitle').textContent=e.title;
  if(state.source==='jobs'){
   $('documentMeta').textContent=[e.company,e.date,e.city,e.degree,e.experience].filter(Boolean).join(' · ');
   $('document').innerHTML=markedText(e);$('sourceReference').textContent='公告ID '+e.id;
  }else{
   $('documentMeta').textContent=e.module+' · '+e.nature;
   $('document').innerHTML='<div class="course-fields">'+[['课程号',e.id],['课程名称',e.title],['学分',e.credits],['总学时',e.hours],['理论 / 实践学时',e.theory+' / '+e.practice],['开课学期',e.semester]].map(([t,v])=>'<div class="course-field"><span>'+t+'</span>'+esc(v??'—')+'</div>').join('')+'</div>';
   $('sourceReference').textContent='2020级培养方案 · '+e.id;
  }
 }
 function strip(e){return '<div class="category-strip">'+(state.source==='jobs'?['工作活动','技能','能力']:['技能']).map(c=>'<span>'+c+'<b>'+unique(accepted(e).filter(x=>x.category===c).map(x=>x.id)).length+'</b></span>').join('')+'</div>';}
 function stageContent(){
  const e=item(),ev=accepted(e),skills=ev.filter(x=>x.category==='技能'),groups=unique(skills.map(x=>x.groupId));
  $('stageKicker').textContent='步骤 '+(state.stage+1)+' / 4';$('stageTitle').textContent=stages[state.source][state.stage];
  $('stageCount').textContent=state.stage===0?(state.source==='jobs'?e.segments.length+'条文本片段':'7项课程字段'):unique(skills.map(x=>x.id)).length+'项技能';
  let html='';
  if(state.stage===0){
   if(state.source==='jobs')html='<div class="segment-list">'+e.segments.map(s=>'<div class="segment"><div class="segment-label">'+esc(s.section)+(s.categories==='未归类'?'':' · '+esc(s.categories))+'</div><p>'+esc(s.text)+'</p></div>').join('')+'</div>';
   else html='<div class="segment-list"><div class="segment"><div class="segment-label">识别依据</div><p>'+esc(e.title)+'</p></div><div class="segment"><div class="segment-label">学分与学时</div><p>'+n(e.credits)+'学分 · '+(e.hours===null?'未披露':n(e.hours)+'学时')+'</p></div><div class="segment"><div class="segment-label">归属与时点</div><p>'+esc(e.module)+' · '+esc(e.semester)+'</p></div></div>';
  }else if(state.stage===1){
   const priority={'技能':0,'工作活动':1,'能力':2},merged=new Map();
   for(const s of ev){const key=s.category+':'+s.id+':'+s.hit;const previous=merged.get(key);if(!previous||s.level||s.necessity==='优先或加分')merged.set(key,s);}
   const ordered=[...merged.values()].sort((a,b)=>priority[a.category]-priority[b.category]);
   html='<div class="evidence-table">'+fieldsTable(['原文表达','标准条目','类别 / 语境'],ordered.map(s=>[esc(s.hit),esc(s.name)+'<small>'+esc(s.id)+'</small>',esc(s.category)+'<small>'+esc(s.level||s.section||'课程标题')+(s.alternative?' · 任选':'')+(s.necessity==='优先或加分'?' · 优先':'')+'</small>']))+'</div>'+strip(e);
   if(!ordered.length)html='<div class="empty">该课程暂无明确条目对应</div>';
   const excluded=e.evidence.filter(x=>!x.accepted);
   if(excluded.length)html+='<details class="dim"><summary style="font-size:12px;margin-top:10px">查看排除的'+excluded.length+'处表达</summary>'+excluded.map(s=>'<p style="font-size:12px">'+esc(s.hit)+' · '+esc(s.reason)+'</p>').join('')+'</details>';
  }else if(state.stage===2){
   html='<div class="group-list">'+groups.map(g=>{const info=D.groups.find(x=>x.id===g);return '<div class="group-block"><h3>'+esc(info.name)+'</h3><p>'+unique(skills.filter(s=>s.groupId===g).map(s=>s.name)).map(esc).join(' · ')+'</p></div>';}).join('')+'</div>'+strip(e);
   if(!groups.length)html='<div class="empty">暂无可归组的明确技能条目</div>';
  }else{
   const count=e.vector.reduce((a,b)=>a+b,0),one=D.skills[e.vector.findIndex(Boolean)],zero=D.skills[e.vector.findIndex(x=>!x)];
   html='<div class="encoding-formula">提及 / 支持 = 1<br>未提及 / 无明确对应 = 0</div><div class="feature-summary"><div><strong>'+count+'</strong><span>技能条目记为1</span></div><div><strong>'+groups.length+'</strong><span>命中技能组</span></div><div><strong>238</strong><span>统一矩阵列</span></div></div><div class="formula-example">本条记录：'+(one?esc(one.name)+' = 1；':'')+esc(zero.name)+' = 0。</div>';
  }
  $('stageContent').innerHTML=html;$('stageContent').classList.remove('arrive');void $('stageContent').offsetWidth;$('stageContent').classList.add('arrive');
  $('nextStep').textContent=state.stage===3?'重新查看':'下一步';
 }
 function rowsForMatrix(){
  const e=item();let pool;
  if(state.source==='jobs')pool=candidates();
  else{const ids=new Set(D.paths[role]);pool=D.courses.filter(x=>ids.has(x.id)||x.nature==='必修').sort((a,b)=>b.vector.reduce((s,v)=>s+v,0)-a.vector.reduce((s,v)=>s+v,0));}
  return [e,...pool.filter(x=>x.id!==e.id)].slice(0,5);
 }
 function groupVector(e){return D.groups.map(g=>Number(D.skills.some((s,i)=>s.groupId===g.id&&e.vector[i])));}
 const textCells=e=>(state.source==='jobs'?['工作活动','技能','能力']:['技能']).map(c=>unique(accepted(e).filter(x=>x.category===c).map(x=>x.name)).join('、')||'—');
 function renderMatrix(){
  const e=item(),rows=rowsForMatrix(),isJobs=state.source==='jobs',agg=D.aggregates[role+':'+state.year];
  for(const b of $('matrixTabs').querySelectorAll('button')){b.setAttribute('aria-selected',String(b.dataset.matrix===state.matrix));b.disabled=state.stage<3;}
  $('exportMatrix').disabled=state.stage<3;
  if(state.stage<3){
   $('matrixSummary').innerHTML='<span>共同技能表 <b>238</b> 条目</span><span>技术归组 <b>20</b> 组</span>';
   $('matrix').innerHTML='<div class="empty">完成数值编码后展示矩阵</div>';
   $('matrixNote').textContent='';return;
  }
  $('matrixSummary').innerHTML='<span>当前记录 <b>'+e.vector.reduce((s,v)=>s+v,0)+'</b> 项技能</span><span>展示 <b>'+rows.length+'</b> '+(isJobs?'条真实JD':'门真实课程')+'</span><span>'+(isJobs?'该方向统计样本 <b>'+n(agg.n)+'</b> 条公告':'课程数据 <b>'+D.courses.length+'</b> 门')+'</span>';
  let html;
  if(state.matrix==='text'){
   html='<table class="matrix-text"><thead><tr><th>'+(isJobs?'招聘样本':'课程')+'</th>'+(isJobs?['工作活动','技能','能力']:['技能']).map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr class="'+(r.id===e.id?'selected':'')+'"><td>'+esc(r.title)+'</td>'+textCells(r).map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }else{
   const isGroup=state.matrix==='groups',preferred=['Python','Java','C++','JavaScript','SQL','Linux','Git','机器学习','深度学习','Excel'];
   let columns;
   if(isGroup)columns=D.groups;
   else{const present=D.skills.filter((s,i)=>e.vector[i]);const anchors=preferred.map(name=>D.skills.find(s=>s.name===name)).filter(Boolean);columns=[...present.slice(0,6),...anchors.filter(s=>!present.slice(0,6).some(x=>x.id===s.id))].slice(0,10);}
   html='<table class="matrix-table" style="min-width:'+Math.max(950,230+columns.length*90)+'px"><thead><tr><th>'+(isJobs?'招聘样本':'课程')+'</th>'+columns.map(c=>'<th>'+esc(c.name)+'<small>'+esc(c.id)+'</small></th>').join('')+'</tr></thead><tbody>'+rows.map(r=>{const v=isGroup?groupVector(r):columns.map(c=>r.vector[skillIndex[c.id]]);return '<tr class="'+(r.id===e.id?'selected':'')+'"><td><button data-record="'+r.id+'">'+esc(r.title)+'</button><small>'+esc(isJobs?r.year+' · '+D.roles.find(x=>x.id===r.role).name:r.id)+'</small></td>'+v.map(b=>'<td class="'+(b?'one':'zero')+'">'+b+'</td>').join('')+'</tr>';}).join('')+'</tbody></table>';
  }
  $('matrix').innerHTML=html;
  const current=unique(accepted(e).filter(x=>x.category==='技能').map(x=>x.id));let detail='';
  if(isJobs&&current.length){const sid=current[0],i=skillIndex[sid],count=agg.counts[i];detail=' · '+D.skills[i].name+'：该方向'+n(count)+' / '+n(agg.n)+'条公告提及，提及率'+pct(count/agg.n);}
   $('matrixNote').textContent=detail.replace(/^ · /,'');
  if(!isJobs)$('matrixNote').textContent='';
 }
 function render(){
  $('steps').innerHTML=stages[state.source].map((s,i)=>'<button type="button" role="tab" data-stage="'+i+'" class="'+(i===state.stage?'active':'')+'" aria-selected="'+(i===state.stage)+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+s+'</button>').join('');
  sourceDocument();stageContent();renderMatrix();
  try{const u=new URL(location.href);u.searchParams.set('role',role);u.searchParams.set('source',state.source);u.searchParams.set('sample',state.sample);history.replaceState(null,'',u);}catch{}
 }
 function play(){
  if(state.playing){stop();return;}state.playing=true;state.stage=0;$('play').textContent='停止播放';render();
  function tick(){if(!state.playing)return;if(state.stage===3){stop();announce('已完成从原文到数值矩阵的展示。');return;}state.stage++;render();state.timer=setTimeout(tick,2000);}
  state.timer=setTimeout(tick,matchMedia('(prefers-reduced-motion: reduce)').matches?0:1600);
 }
 function exportMatrix(){
  const rows=rowsForMatrix(),isGroup=state.matrix==='groups',isText=state.matrix==='text',headers=['记录ID','名称',...(isText?(state.source==='jobs'?['工作活动','技能','能力']:['技能']):isGroup?D.groups.map(g=>g.id+'|'+g.name):D.skills.map(s=>s.id+'|'+s.name))];
  const body=rows.map(e=>[e.id,e.title,...(isText?textCells(e):isGroup?groupVector(e):e.vector)]);
  const csv='\ufeff'+[headers,...body].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const blob=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=blob;a.download=(state.source==='jobs'?'招聘':'课程')+'_'+(isText?'文字矩阵':isGroup?'20组01矩阵':'238条目01矩阵')+'_展示.csv';a.click();setTimeout(()=>URL.revokeObjectURL(blob),1000);
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-source],[data-stage],[data-matrix],[data-record]');if(!b)return;
  if(b.dataset.source){stop();state.source=b.dataset.source;state.sample=null;state.stage=0;setup();}
  else if(b.dataset.stage!==undefined){stop();state.stage=Number(b.dataset.stage);render();}
  else if(b.dataset.matrix){state.matrix=b.dataset.matrix;renderMatrix();}
  else if(b.dataset.record){stop();state.sample=b.dataset.record;setup();}
 });
 $('role').addEventListener('change',e=>{stop();role=e.target.value;state.sample=null;setup();});
 $('year').addEventListener('change',e=>{stop();state.year=e.target.value;state.sample=null;setup();});
 $('sample').addEventListener('change',e=>{stop();state.sample=e.target.value;render();});
 $('nextStep').addEventListener('click',()=>{stop();state.stage=(state.stage+1)%4;render();});
 $('play').addEventListener('click',play);$('exportMatrix').addEventListener('click',exportMatrix);setup();
})();
