(() => {
  'use strict';
  const data=window.PAIRING_DATA,$=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let selected=data.items.find(item=>item.id===new URLSearchParams(location.search).get('role'))||data.items[0],version=0,timers=[],ready=false,outputStarted=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function later(fn,ms,token){timers.push(setTimeout(()=>{if(token===version)fn();},motion?0:ms));}
  function phase(n){document.querySelectorAll('.sequence span').forEach((el,i)=>el.classList.toggle('active',i===n));}
  function setRoles(){
    $('roles').innerHTML=data.items.map(item=>'<button class="role-node '+(item.id===selected.id?'selected':'')+'" data-role="'+item.id+'" aria-pressed="'+(item.id===selected.id)+'"><span>'+esc(item.role)+'</span><i>›</i></button>').join('');
    $('roles').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{selected=data.items.find(item=>item.id===b.dataset.role);connect(false);}));
  }
  function setModules(){
    $('modules').innerHTML=data.modules.map(m=>'<button class="module-node '+(selected.modules.includes(m.id)?'active':'dim')+'" data-module="'+m.id+'" aria-expanded="false"><span class="module-title">'+esc(m.name)+'<small>'+m.id+'</small></span><span class="module-courses" hidden>'+m.courses.map(esc).join(' · ')+'</span></button>').join('');
    $('modules').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));b.querySelector('.module-courses').hidden=!open;requestAnimationFrame(()=>{draw(false);if(outputStarted)drawOutput(false);});}));
  }
  function drawOutput(animate){
    const network=$('network'),rect=network.getBoundingClientRect(),target=$('result').getBoundingClientRect();
    const svg=$('mergeLinks');svg.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);svg.innerHTML='';
    const endX=target.left-rect.left-1,endY=target.top-rect.top+target.height/2,joinX=endX-20;
    function addPath(d,kind){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('class',kind);svg.append(p);if(animate&&!motion){const len=p.getTotalLength();p.style.setProperty('--line-length',len);p.style.strokeDasharray=len;p.classList.add('drawing');}}
    function dot(x,y,r=2.5){const p=document.createElementNS(ns,'circle');p.setAttribute('cx',x);p.setAttribute('cy',y);p.setAttribute('r',r);svg.append(p);}
    selected.modules.forEach(mid=>{const from=network.querySelector('[data-module="'+mid+'"]').getBoundingClientRect(),x=from.right-rect.left+1,y=from.top-rect.top+from.height/2,m=(joinX-x)*.5;
      addPath(`M${x},${y} C${x+m},${y} ${joinX-m},${endY} ${joinX},${endY}`,'merge-branch');dot(x,y);
    });
    addPath(`M${joinX},${endY} L${endX},${endY}`,'merge-trunk');dot(joinX,endY,3);dot(endX,endY,3);
  }
  function draw(animate){
    const network=$('network'),rect=network.getBoundingClientRect(),from=network.querySelector('.role-node.selected')?.getBoundingClientRect();if(!from)return;
    const svg=$('links');svg.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);svg.innerHTML='';
    selected.modules.forEach(mid=>{const to=network.querySelector('[data-module="'+mid+'"]').getBoundingClientRect(),x1=from.right-rect.left+1,y1=from.top-rect.top+from.height/2,x2=to.left-rect.left-1,y2=to.top-rect.top+to.height/2,m=(x2-x1)*.52;
      const path=document.createElementNS(ns,'path');path.setAttribute('d',`M${x1},${y1} C${x1+m},${y1} ${x2-m},${y2} ${x2},${y2}`);svg.append(path);const len=path.getTotalLength();if(animate&&!motion){path.style.setProperty('--line-length',len);path.style.strokeDasharray=len;path.classList.add('drawing');}
      for(const [x,y] of [[x1,y1],[x2,y2]]){const dot=document.createElementNS(ns,'circle');dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r','2.5');svg.append(dot);}
    });
  }
  function reveal(){
    ready=true;phase(2);$('result').className='path-result ready';
    const names=data.modules.filter(m=>selected.modules.includes(m.id)).map(m=>m.name);
    $('result').innerHTML='<div><div class="result-name">'+esc(selected.pathway)+'</div><div class="result-context">'+names.map(esc).join(' ＋ ')+'</div></div><a class="result-link" href="gap.html?role='+selected.id+'">查看现状差距</a>';
    requestAnimationFrame(()=>drawOutput(false));
    $('announcement').textContent=selected.role+'已连接至学校培养模块，可查看现状差距。';
  }
  function connect(initial){
    window.DashboardNav?.update({role:selected.id});
    try{const u=new URL(location.href);u.searchParams.set('role',selected.id);history.replaceState(null,'',u);}catch{}
    version++;const token=version;timers.forEach(clearTimeout);timers=[];ready=false;outputStarted=false;setRoles();setModules();$('result').className='path-result pending';$('result').innerHTML='<span class="pending-text">等待模块汇入</span>';$('links').innerHTML='';$('mergeLinks').innerHTML='';
    const merge=()=>{phase(2);outputStarted=true;drawOutput(true);};
    const network=$('network');if(initial){network.className='network start';phase(0);later(()=>{network.classList.add('supply-visible');phase(1);},650,token);later(()=>draw(true),1150,token);later(merge,1950,token);later(reveal,2800,token);}else{network.className='network';phase(1);requestAnimationFrame(()=>draw(true));later(merge,800,token);later(reveal,1650,token);}
  }
  $('replay').addEventListener('click',()=>connect(true));
  new ResizeObserver(()=>{if($('links').childNodes.length)draw(false);if(outputStarted)drawOutput(false);}).observe($('network'));
  connect(true);
})();
