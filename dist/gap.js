'use strict';
(()=>{
 const D=window.PAIR_CASES,$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pct=v=>(100*v).toFixed(2)+'%',n=v=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:2});
 const query=new URLSearchParams(location.search),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const methods=['整数补全估计人数','已披露人数','统一中位数2人对照'];
 const state={role:D.cases.some(c=>c.id===query.get('role'))?query.get('role'):'software',
  tab:['skills','direction','scale'].includes(query.get('tab'))?query.get('tab'):'skills',skill:'',
  supply:[19,38,56].includes(Number(query.get('supply')))?Number(query.get('supply')):38,
  measure:methods.includes(query.get('measure'))?query.get('measure'):methods[0],t:5000,running:false,frame:0};
 const current=()=>D.cases.find(c=>c.id===state.role),center={x:320,y:255},radius=190;
 const vertices=[{x:320,y:65},{x:320+Math.sqrt(3)*radius/2,y:350},{x:320-Math.sqrt(3)*radius/2,y:350}];
 const point=(i,v)=>({x:center.x+(vertices[i].x-center.x)*v/100,y:center.y+(vertices[i].y-center.y)*v/100});
 const path=ps=>ps.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' ')+'Z';
 const svg=(tag,attrs={},text)=>{const el=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el;};
 const scale=c=>{const x=c.comparison.scale,d=x.demand[state.measure];return{...d,supplyShare:x.supplyShare,
  displayPercent:x.displayPercent,allocation:x.allocation[String(state.supply)],sourceCount:x.sourceCount,sourceTotal:x.sourceTotal};};
 function grid(){const g=$('triangleGrid');g.replaceChildren();for(let v=20;v<=100;v+=20){g.append(svg('path',{d:path([0,1,2].map(i=>point(i,v))),class:'triangle-grid'}));const p=point(0,v);g.append(svg('text',{x:p.x+8,y:p.y+3,class:'triangle-tick'},String(v)));}vertices.forEach(v=>g.append(svg('line',{x1:center.x,y1:center.y,x2:v.x,y2:v.y,class:'triangle-grid'})));}
 function links(){window.DashboardNav?.update({role:state.role});$('nextPlan').href='plan.html?role='+state.role;
  try{const u=new URL(location.href);for(const[k,v]of Object.entries({role:state.role,tab:state.tab,supply:state.supply,measure:state.measure}))u.searchParams.set(k,v);history.replaceState(null,'',u);}catch{}}
 function setup(id){stop();state.role=id;const c=current();state.skill=c.topSkills.slice(0,12).find(s=>!s.covered)?.id||c.topSkills[0].id;
  $('gapRoles').innerHTML=D.cases.map(c=>`<button type="button" class="scope-button ${c.id===id?'selected':''}" data-role="${c.id}" aria-pressed="${c.id===id}">${esc(c.role)}</button>`).join('');
  $('gapHeading').textContent=c.role+'供需现状差距';$('gapRoleName').textContent=c.role+'岗位';$('gapPathName').textContent=c.pathway;
  $('pairSample').textContent='2023—2025年 · '+n(c.ads)+'条岗位公告';$('nextHeading').textContent=c.pathway+'的课程调整';document.title=c.role+' · 现状差距';
  links();renderDetail();draw(5000);
 }
 function values(){const c=current(),x=c.comparison,s=scale(c);return{d:[x.skills.demandShare,x.direction.demandShare,s.share],s:[x.skills.supplyShare,x.direction.supplyShare,s.supplyShare]};}
 function pairedBars(d,s,dp,sp,supplyLabel){return `<div class="compare-bar"><span>企业</span><div><i style="width:${100*d*dp}%"></i></div><b>${pct(d*dp)}</b></div><div class="compare-bar school"><span>学校</span><div><i style="width:${100*s*sp}%"></i></div><b>${supplyLabel&&sp===1?supplyLabel:pct(s*sp)}</b></div>`;}
 function draw(t){state.t=Math.max(0,Math.min(5000,t));const c=current(),x=c.comparison,sc=scale(c),v=values();
  const dp=Math.max(0,Math.min(1,(state.t-700)/1400)),sp=Math.max(0,Math.min(1,(state.t-1900)/2100));
  const refs=v.d.map((value,i)=>point(i,100*value*dp)),schools=v.s.map((value,i)=>point(i,100*value*sp));
  for(const[id,points,opacity]of [['referenceLine',refs,dp],['referenceFill',refs,dp],['schoolLine',schools,sp],['schoolFill',schools,sp]]){$(id).setAttribute('d',path(points));$(id).style.opacity=opacity;}
  const dots=$('triangleDots');dots.replaceChildren();for(const[ps,color,opacity]of [[refs,'#466F87',dp],[schools,'#78B6C8',sp]])for(const p of ps)dots.append(svg('circle',{cx:p.x,cy:p.y,r:4,fill:color,stroke:'#fff','stroke-width':1.5,opacity}));
  $('triangleScaleValue').setAttribute('x',schools[2].x-9);$('triangleScaleValue').setAttribute('y',schools[2].y+18);$('triangleScaleValue').style.opacity=sp;
  $('triangleScaleValue').textContent=sp===1?sc.displayPercent.toFixed(2)+'%':pct(sc.supplyShare*sp);
  $('triangleTitle').textContent=c.role+'三维份额对照';$('triangleDesc').textContent=`技能条目占比${pct(v.d[0])}对${pct(v.s[0])}；岗位公告与课程方向配置份额${pct(v.d[1])}对${pct(v.s[1])}；2024招聘人数与外部职业结构估计份额${pct(v.d[2])}对${pct(v.s[2])}。`;
  $('gapPhase').textContent=state.t<700?'建立三维坐标':state.t<1900?'展开企业需求':state.t<4000?'接入学校供给':'配对完成';
  $('gapSeek').value=state.t;$('gapClock').textContent=(state.t/1000).toFixed(1)+' / 5.0 s';
  const rows=[['skills','技能结构 · 条目广度',`${x.skills.demandCount}项需求 / ${x.skills.supplyCount}项课程支持 / ${x.skills.total}项`],
   ['direction','培养方向 · 配置份额','岗位公告份额 / 课程模块分配权重'],['scale','规模匹配 · 人数结构',`${state.measure} / 外部结构估计 · 本岗位情景${sc.allocation}人`]];
  $('gapReadout').innerHTML=rows.map(([tab,title,caption],i)=>`<button type="button" class="readout-row ${state.tab===tab?'selected':''}" data-tab="${tab}"><div class="readout-top"><b>${title}</b></div>${pairedBars(v.d[i],v.s[i],dp,sp,i===2?sc.displayPercent.toFixed(2)+'%':null)}</button>`).join('');
 }
 const fractionCards=(items)=>`<div class="evidence-summary">${items.map(([label,value,formula])=>`<div><small>${label}</small><strong>${value}</strong><p>${formula}</p></div>`).join('')}</div>`;
 function renderSkills(c){const x=c.comparison.skills,top=c.topSkills.slice(0,12),s=c.topSkills.find(s=>s.id===state.skill)||top[0];
  return `<h2>岗位技能与课程支持</h2>${fractionCards([['企业技能广度',pct(x.demandShare),`${x.demandCount}项被提及技能 / ${x.total}项标准条目`],['学校支持广度',pct(x.supplyShare),`${x.supplyCount}项有课程证据 / ${x.total}项标准条目`]])}<div class="skill-layout"><div class="skill-list">${top.map(s=>`<button type="button" class="skill-item ${s.id===state.skill?'selected':''}" data-skill="${s.id}" aria-pressed="${s.id===state.skill}"><span class="skill-name">${esc(s.name)}</span><span class="skill-track"><i style="width:${s.rate*100}%"></i></span><span class="skill-rate">${(s.rate*100).toFixed(1)}%</span><span class="skill-status ${s.covered?'':'missing'}">${s.covered?'有课程证据':'未标明'}</span></button>`).join('')}</div><aside class="skill-evidence"><h3>${esc(s.name)}</h3><p>${n(s.count)}条公告提及，占该方向公告的${pct(s.rate)}。</p><div class="small-label">关联课程</div><div class="evidence-tags">${s.courses.length?s.courses.map(n=>'<span>'+esc(n)+'</span>').join(''):'<span>未标明条目</span>'}</div></aside></div><div class="coverage-context">${[['共同必修加权覆盖',c.commonCoverage],['原路径加权覆盖',c.baselineCoverage],['17学分组合可达上限',c.bestCoverage]].map(([label,value])=>`<div class="coverage-cell"><strong>${pct(value)}</strong><small>${label}</small></div>`).join('')}</div>`;
 }
 function renderDirection(c){const x=c.comparison.direction;
  return `<h2>岗位方向与课程配置</h2>${fractionCards([['岗位公告份额',pct(x.demandShare),`${n(x.demandCount)} / ${n(x.demandTotal)}条公告`],['课程方向配置份额',pct(x.supplyShare),'']])}<div class="table-scroll"><table class="direction-share-table"><thead><tr><th>方向模块</th><th>本路径学分</th><th>路径内占比</th><th>对总配置的贡献</th></tr></thead><tbody>${x.modules.map(m=>`<tr><td>${esc(m.name)}</td><td>${n(m.credits)} / 10</td><td><span class="inline-share">${pct(m.pathShare)}</span><div class="skill-track"><i style="width:${m.pathShare*100}%"></i></div></td><td>${pct(m.allocatedShare)}</td></tr>`).join('')}</tbody></table></div><div class="old-course-section"><h3>原选修组合 · 17学分</h3><div class="evidence-tags">${c.baseline.map(id=>'<span>'+esc(D.catalog[id].name)+'</span>').join('')}</div></div>`;
 }
 function renderScale(c){const sc=scale(c),x=c.comparison.scale,source=D.externalSupply;
  return `<h2>岗位规模结构与供给情景</h2><div class="scale-select-row"><div><span class="small-label">需求人数口径</span><div class="reference-options">${methods.map(label=>`<button type="button" data-measure="${label}" class="${label===state.measure?'selected':''}" aria-pressed="${label===state.measure}">${label}</button>`).join('')}</div></div><div><span class="small-label">供给总量情景</span><div class="reference-options">${[[19,'25%'],[38,'50%'],[56,'75%']].map(([v,label])=>`<button type="button" data-supply="${v}" class="${v===state.supply?'selected':''}" aria-pressed="${v===state.supply}">${label} · ${v}人</button>`).join('')}</div></div></div>${fractionCards([['本岗位需求份额',pct(sc.share),`${n(sc.count)} / ${n(sc.total)}人 · ${state.measure}`],['本岗位供给估计份额',sc.displayPercent.toFixed(2)+'%',`${n(sc.sourceCount)} / ${n(sc.sourceTotal)}个外部职业样本`],['本岗位情景配置',sc.allocation+'人',`总量${state.supply}人`]])}<div class="source-ribbon"><b>估计来源</b><span>${source.name}</span><a href="${source.url}" target="_blank" rel="noopener noreferrer">Stack Overflow 2024 ↗</a></div><div class="table-scroll"><table class="scale-share-table"><thead><tr><th>岗位方向</th><th>需求人数与份额</th><th>情景配置与供给份额</th></tr></thead><tbody>${D.cases.map(other=>{const z=scale(other);return `<tr class="${other.id===c.id?'selected':''}"><td><button type="button" class="table-role" data-role="${other.id}">${esc(other.role)}</button></td><td><div class="share-cell"><b>${n(z.count)}人</b><span>${pct(z.share)}</span></div><div class="skill-track demand-track"><i style="width:${100*z.share}%"></i></div></td><td><div class="share-cell"><b>${z.allocation}人</b><span>${z.displayPercent.toFixed(2)}%</span></div><div class="skill-track"><i style="width:${100*z.supplyShare}%"></i></div></td></tr>`;}).join('')}<tr class="share-total"><td>七类合计</td><td>${n(sc.total)}人 · 100%</td><td>${state.supply}人 · 100%</td></tr></tbody></table></div>`;
 }
 function renderDetail(){document.querySelectorAll('#detailTabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===state.tab)));$('gapDetailContent').innerHTML=({skills:renderSkills,direction:renderDirection,scale:renderScale})[state.tab](current());}
 function stop(){cancelAnimationFrame(state.frame);state.running=false;$('playGap').textContent='播放';}
 function play(){if(state.running){stop();return;}if(reduce.matches){draw(5000);return;}state.running=true;$('playGap').textContent='暂停';const offset=state.t>=5000?0:state.t,start=performance.now();function tick(now){if(!state.running)return;draw(Math.max(0,Math.min(5000,offset+now-start)));if(state.t<5000)state.frame=requestAnimationFrame(tick);else stop();}state.frame=requestAnimationFrame(tick);}
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.role){setup(b.dataset.role);play();return;}if(b.dataset.tab){state.tab=b.dataset.tab;links();renderDetail();draw(state.t);return;}if(b.dataset.skill){state.skill=b.dataset.skill;renderDetail();return;}
  if(b.dataset.supply||b.dataset.measure){stop();if(b.dataset.supply)state.supply=Number(b.dataset.supply);if(b.dataset.measure)state.measure=b.dataset.measure;links();renderDetail();draw(5000);return;}if(b.id==='playGap')play();if(b.id==='replayGap'){stop();draw(0);play();}});
 $('gapSeek').addEventListener('input',()=>{stop();draw(Number($('gapSeek').value));});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});grid();setup(state.role);if(!reduce.matches){draw(0);play();}
})();
