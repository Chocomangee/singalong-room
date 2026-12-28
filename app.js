'use strict';
const $=s=>document.querySelector(s);
const VN={V:'보카',L:'가사',K:'따라부르기',S:'스토리',M:'송',C:'클립'},VI={V:'🔤',L:'📖',K:'🎤',S:'📚',M:'🎵',C:'📺'},VK={'보카':'V','가사':'L','따라부르기':'K','스토리':'S','송':'M','클립':'C'};
const an=a=>a>100?`SP ${a-100}`:`싱어롱 ${a}`;
let db,files=[],pics={},view={p:'home'},cur=null,url=null,busy=false,all=false;
const picUrl={};

const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('songs',1);r.onupgradeneeded=()=>{r.result.createObjectStore('files',{keyPath:'id'});r.result.createObjectStore('pics');r.result.createObjectStore('set');};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const tx=(st,mode,fn)=>new Promise((ok,no)=>{const t=db.transaction(st,mode),q=fn(t.objectStore(st));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error);});
const root=()=>navigator.storage.getDirectory();

function parse(name){
  const m=name.normalize('NFC').match(/^(\d+)-(\d+)\s+(.+?)\s+(보카|가사|따라부르기)\s*\.mp4$/i);
  if(!m){
    const q=name.normalize('NFC').match(/^SP(\d+)-(\d+)\s+(.+?)\s+(스토리|송|클립)\s*\.mp4$/i);if(!q)return null;
    const song=`SP${+q[1]}-${q[2]}-${q[3]}`,k=VK[q[4]];
    return{album:100+ +q[1],no:+q[2],title:q[3],ver:k,song,id:`${song}-${k}`,path:`SP${+q[1]}_${q[2]}_${k}_${q[3].replace(/[^A-Za-z0-9]/g,'')}.mp4`};
  }
  const song=`${+m[1]}-${m[2]}-${m[3]}`;
  return{album:+m[1],no:+m[2],title:m[3],ver:VK[m[4]],song,id:`${song}-${VK[m[4]]}`,path:`${+m[1]}_${m[2]}_${VK[m[4]]}_${m[3].replace(/[^A-Za-z0-9]/g,'')}.mp4`};
}
const songsOf=a=>{const o=new Map();for(const f of files)if(f.album===a){if(!o.has(f.song))o.set(f.song,{song:f.song,no:f.no,title:f.title,v:{}});o.get(f.song).v[f.ver]=f;}return[...o.values()].sort((x,y)=>x.no-y.no||x.title.localeCompare(y.title));};
const albums=()=>[...new Set(files.map(f=>f.album))].sort((a,b)=>a-b);

function pic(song){
  if(pics[song]){picUrl[song]??=URL.createObjectURL(pics[song]);const i=new Image();i.src=picUrl[song];i.className='pic';i.alt='';i.dataset.song=song;return i;}
  const d=document.createElement('div');d.className='pic none';d.textContent='🎵';d.dataset.song=song;return d;
}
function card(song,name,sub,go){
  const b=document.createElement('button');b.className='card';b.append(pic(song));
  const n=document.createElement('div');n.className='name';n.textContent=name;
  if(sub){const s=document.createElement('small');s.textContent=sub;n.append(s);}
  b.append(n);b.onclick=go;return b;
}
function show(v){view=v;draw();scrollTo(0,0);}
function draw(){
  const m=$('#main');m.replaceChildren();$('#back').hidden=view.p==='home';
  if(view.p==='home'){
    $('#title').textContent='우리집 노래방';
    if(!files.length){const e=document.createElement('div');e.className='empty';e.innerHTML='아직 담긴 노래가 없어요.<br>오른쪽 위 <b>부모</b> 버튼을 꾹 눌러 영상을 담아 주세요.';m.append(e);return;}
    const both=files.some(f=>f.album<100)&&files.some(f=>f.album>100);
    for(const sp of[false,true]){const l=albums().filter(a=>a>100===sp);if(!l.length)continue;
      if(both){const h=document.createElement('h2');h.className='sec';h.textContent=sp?'스트레이트 플레이':'싱어롱';m.append(h);}
      const g=document.createElement('div');g.className='grid';
      for(const a of l){const s=songsOf(a);g.append(card((s.find(x=>pics[x.song])||s[0]).song,an(a),sp?`영상 ${s.length}개`:`노래 ${s.length}곡`,()=>show({p:sp?'sp':'album',a})));}
      m.append(g);}
  }else if(view.p==='sp'){
    $('#title').textContent=an(view.a);const ss=songsOf(view.a);if(!ss.length)return show({p:'home'});
    const g=document.createElement('div');g.className='kinds';
    for(const k of'SMC'){const l=ss.filter(s=>s.v[k]),b=document.createElement('button');b.className='kind '+k;b.disabled=!l.length;
      if(l.length)b.append(pic((l.find(s=>pics[s.song])||l[0]).song));else{const d=document.createElement('div');d.className='pic none';d.textContent=VI[k];b.append(d);}
      const t=document.createElement('div');t.className='kn';t.textContent=`${VI[k]} ${VN[k]}`;const c=document.createElement('small');c.textContent=l.length?`${l.length}개`:'아직 없어요';t.append(c);b.append(t);b.onclick=()=>show({p:'kind',a:view.a,k});g.append(b);}
    m.append(g);
  }else if(view.p==='kind'){
    const k=view.k,ss=songsOf(view.a).filter(s=>s.v[k]);if(!ss.length)return show({p:'home'});
    $('#title').textContent=`${an(view.a)} · ${VN[k]}`;
    const r=document.createElement('div');r.className='alls one';const b=document.createElement('button');b.className='ver '+k;const i=document.createElement('span');i.textContent=VI[k];const t=document.createElement('div');t.textContent=VN[k]+' 전부';const c=document.createElement('small');c.textContent=`${ss.length}개 이어 보기`;t.append(c);b.append(i,t);b.onclick=()=>{all=true;play(ss[0].v[k]);};r.append(b);m.append(r);
    const g=document.createElement('div');g.className='grid';for(const s of ss)g.append(card(s.song,s.title,'',()=>{all=false;play(s.v[k]);}));m.append(g);
  }else if(view.p==='album'){
    $('#title').textContent=`싱어롱 ${view.a}`;
    const ss=songsOf(view.a),r=document.createElement('div');r.className='alls';
    for(const k of'VLK'){const n=ss.filter(s=>s.v[k]).length,b=document.createElement('button');b.className='ver '+k;b.disabled=!n;const i=document.createElement('span');i.textContent=VI[k];const t=document.createElement('div');t.textContent=VN[k]+' 전부';const c=document.createElement('small');c.textContent=n?`${n}곡 이어 보기`:'아직 없어요';t.append(c);b.append(i,t);b.onclick=()=>{all=true;play(ss.find(s=>s.v[k]).v[k]);};r.append(b);}
    m.append(r);
    const g=document.createElement('div');g.className='grid';
    for(const s of ss)g.append(card(s.song,s.title,'',()=>show({p:'song',a:view.a,s:s.song})));
    m.append(g);
  }else{
    const s=songsOf(view.a).find(x=>x.song===view.s);if(!s)return show({p:'home'});
    $('#title').textContent=`싱어롱 ${view.a}`;
    const d=document.createElement('div');d.className='pick';d.append(pic(s.song));
    const h=document.createElement('h2');h.textContent=s.title;d.append(h);
    const r=document.createElement('div');r.className='vers';
    for(const k of'VLK'){const b=document.createElement('button');b.className='ver '+k;b.disabled=!s.v[k];const i=document.createElement('span');i.textContent=VI[k];b.append(i,VN[k]);b.onclick=()=>{all=false;play(s.v[k]);};r.append(b);}
    d.append(r);m.append(d);
  }
}
$('#back').onclick=()=>show(view.p==='song'?{p:'album',a:view.a}:view.p==='kind'?{p:'sp',a:view.a}:{p:'home'});

const v=$('#v');let cont=localStorage.cont==='1';
const mark=()=>{$('#loop').classList.toggle('on',cont);$('#loop').setAttribute('aria-pressed',cont);$('#loop').textContent=all?(cont?'끝나면 처음부터':'끝까지 한 번'):(cont?'이어서 재생 켜짐':'이어서 재생 꺼짐');$('#next').hidden=!all&&!cont;};
$('#loop').onclick=()=>{cont=!cont;localStorage.cont=cont?'1':'0';mark();};mark();
async function play(f){
  $('#close').textContent=f.album>100?'← 뒤로':'← 노래 고르기';$('#next').textContent=f.album>100?'다음 영상 →':'다음 노래 →';$('#player').classList.add('on');mark();wake();const l=songsOf(f.album).filter(s=>s.v[f.ver]),n=l.findIndex(s=>s.song===f.song)+1;$('#now').textContent=`${f.title} · ${VN[f.ver]}${all?` · ${n}/${l.length}`:''}`;$('#next').hidden=!all&&!cont;cur=f;
  try{
    const file=await(await(await root()).getFileHandle(f.path)).getFile();
    if(cur!==f)return;
    if(url)URL.revokeObjectURL(url);
    url=URL.createObjectURL(new Blob([file],{type:'video/mp4'}));v.src=url;await v.play();
  }catch(e){if(cur===f&&e.name!=='AbortError'&&e.name!=='NotAllowedError')$('#now').textContent='영상을 열지 못했어요. 부모 설정에서 다시 담아 주세요.';}
}
function stop(){cur=null;v.pause();v.removeAttribute('src');v.load();if(url){URL.revokeObjectURL(url);url=null;}$('#player').classList.remove('on');}
$('#close').onclick=stop;
const pl=$('#player'),seek=$('#seek'),fmt=s=>isFinite(s)?`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`:'0:00';let hid,drag=false;
function wake(){pl.classList.remove('hide');clearTimeout(hid);hid=setTimeout(()=>{if(!v.paused&&!drag)pl.classList.add('hide');},3000);}
v.onclick=()=>{if(pl.classList.contains('hide')||v.paused)wake();else{clearTimeout(hid);pl.classList.add('hide');}};
for(const x of['#bar','#ctl'])$(x).addEventListener('pointerdown',wake);
$('#pp').onclick=()=>{v.paused?v.play().catch(()=>{}):v.pause();wake();};
v.onplay=()=>{$('#pp').textContent='멈춤';wake();};v.onpause=()=>{$('#pp').textContent='재생';wake();};
v.ontimeupdate=()=>{$('#t1').textContent=fmt(v.currentTime);$('#t2').textContent=fmt(v.duration);if(!drag&&v.duration)seek.value=v.currentTime/v.duration*1000;};
seek.oninput=()=>{drag=true;if(v.duration)$('#t1').textContent=fmt(seek.value/1000*v.duration);};
seek.onchange=()=>{if(v.duration)v.currentTime=seek.value/1000*v.duration;drag=false;wake();};
function step(auto){
  if(!cur)return;const l=songsOf(cur.album).filter(s=>s.v[cur.ver]),i=l.findIndex(s=>s.song===cur.song);
  if(auto&&!all&&!cont)return stop();
  if(i+1>=l.length&&!cont)return stop();
  play(l[(i+1)%l.length].v[cur.ver]);
}
v.onended=()=>step(true);$('#next').onclick=()=>step(false);

let qa=0,qb=0,typed='',qt;
const drawQ=()=>{$('#q').textContent=`${qa} × ${qb} = ${typed||'?'}`;};
function ask(){clearTimeout(qt);const r=()=>3+Math.floor(Math.random()*7),a=qa,b=qb;do{qa=r();qb=r();}while(qa===a&&qb===b||qa*qb<12);typed='';$('#q').classList.remove('no');drawQ();$('#gate').classList.add('on');}
const shutGate=()=>{clearTimeout(qt);$('#gate').classList.remove('on');};
function key(k){
  if($('#q').classList.contains('no'))return;
  if(k==='지움')typed=typed.slice(0,-1);
  else if(k==='확인'){if(!typed)return;if(+typed===qa*qb){shutGate();sheet();return;}$('#q').classList.add('no');$('#q').textContent='다시 해 보세요';qt=setTimeout(ask,1200);return;}
  else if(typed.length<2)typed+=k;
  drawQ();
}
for(const k of['1','2','3','4','5','6','7','8','9','지움','0','확인']){const b=document.createElement('button');b.textContent=k;if(k==='확인')b.className='ok';b.onclick=()=>key(k);$('#keys').append(b);}
$('#gout').onclick=shutGate;
let ht;const hold=$('#hold');
hold.onpointerdown=()=>{hold.classList.add('go');ht=setTimeout(()=>{hold.classList.remove('go');ask();},1500);};
for(const e of['pointerup','pointerleave','pointercancel'])hold.addEventListener(e,()=>{clearTimeout(ht);hold.classList.remove('go');});
hold.oncontextmenu=e=>e.preventDefault();
const gb=n=>n>=1e9?(n/1e9).toFixed(1)+'GB':Math.round(n/1e6)+'MB';
async function sheet(){
  $('#sheet').classList.add('on');
  const e=await navigator.storage.estimate(),p=await navigator.storage.persisted?.();
  $('#space').textContent=`담은 영상 ${gb(files.reduce((s,f)=>s+f.size,0))} · 이 앱이 쓸 수 있는 공간 약 ${gb(e.quota)}${p?' · 자동 삭제 방지 켜짐':''}`;
  const l=$('#list');l.replaceChildren();
  if(!files.length)l.textContent='아직 없어요.';
  for(const a of albums()){const fs=files.filter(f=>f.album===a),r=document.createElement('div');r.className='row';const s=document.createElement('span');s.textContent=`${an(a)} · 영상 ${fs.length}개 · ${gb(fs.reduce((x,f)=>x+f.size,0))}`;const b=document.createElement('button');b.className='del';b.textContent='지우기';b.disabled=busy;
    b.onclick=async()=>{if(busy||!confirm(`${an(a)} 영상을 이 기기에서 지울까요?\n컴퓨터에 있는 원본은 그대로예요.`))return;const d=await root();for(const f of fs){await d.removeEntry(f.path).catch(()=>{});await tx('files','readwrite',s=>s.delete(f.id));await tx('pics','readwrite',s=>s.delete(f.song));delete pics[f.song];}await load();sheet();show({p:'home'});};
    r.append(s,b);l.append(r);}
}
$('#shut').onclick=()=>{$('#sheet').classList.remove('on');draw();};
$('#add').onclick=()=>{if(!busy)$('#file').click();};
$('#file').onchange=e=>{const l=[...e.target.files];e.target.value='';if(l.length)take(l);};

const nap=ms=>new Promise(r=>setTimeout(r,ms));
function shot(x){
  const c=document.createElement('canvas');c.width=480;c.height=270;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(x,0,0,480,270);
  const d=g.getImageData(0,0,480,270).data;let n=0,s=0,q=0;for(let i=0;i<d.length;i+=388){const y=d[i]*.3+d[i+1]*.59+d[i+2]*.11;n++;s+=y;q+=y*y;}
  return{c,flat:Math.sqrt(Math.max(0,q/n-(s/n)**2))<6};
}
const jpg=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.82));
async function snap(file,ver){
  const x=document.createElement('video'),u=URL.createObjectURL(new Blob([file],{type:'video/mp4'}));
  const ev=(n,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(Error(n)),ms);x.addEventListener(n,()=>{clearTimeout(t);ok();},{once:true});});
  x.muted=true;x.playsInline=true;x.setAttribute('muted','');x.setAttribute('playsinline','');x.preload='auto';
  x.style.cssText='position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none';document.body.append(x);
  try{
    const m=ev('loadedmetadata',10000);x.src=u;x.play().catch(()=>{});await m;
    for(const p of ver==='V'?[.75,.45,.3,.6]:[.45,.6,.3,.75]){
      try{const s=ev('seeked',6000);x.currentTime=x.duration*p;await s;}catch{continue;}
      for(let i=0;i<4;i++){await nap(200);if(x.readyState<2)continue;const r=shot(x);if(!r.flat)return await jpg(r.c);}
    }
  }catch{}finally{x.pause();x.removeAttribute('src');x.load();x.remove();URL.revokeObjectURL(u);}
  return null;
}
async function keep(song,b){
  await tx('pics','readwrite',s=>s.put(b,song));pics[song]=b;if(picUrl[song]){URL.revokeObjectURL(picUrl[song]);delete picUrl[song];}
  for(const e of document.querySelectorAll('.pic'))if(e.dataset.song===song)e.replaceWith(pic(song));
}
const tried=new Set();let filling=false;
async function fill(){
  if(filling||busy)return;filling=true;
  try{
    for(const k of Object.keys(pics)){if(tried.has('c'+k))continue;tried.add('c'+k);
      try{const i=await createImageBitmap(pics[k]);if(shot(i).flat)delete pics[k];i.close();}catch{delete pics[k];}}
    const d=await root();
    for(const a of albums())for(const s of songsOf(a)){
      for(const k of'VLKSMC'){
        while(cur||document.hidden)await nap(1500);
        if(busy)return;const f=s.v[k];if(pics[s.song]||!f||tried.has(f.id))continue;tried.add(f.id);
        try{const b=await snap(await(await d.getFileHandle(f.path)).getFile(),k);if(b&&files.some(x=>x.id===f.id))await keep(s.song,b);}catch{}
      }
    }
  }finally{filling=false;}
}
let grab=0;
async function grabNow(){
  const f=cur;if(!f||pics[f.song]||v.seeking||v.readyState<2||v.currentTime<v.duration*.2||Date.now()-grab<2000)return;grab=Date.now();
  try{const r=shot(v);if(!r.flat){const b=await jpg(r.c);if(b&&!pics[f.song])await keep(f.song,b);}}catch{}
}
v.addEventListener('timeupdate',grabNow);
async function take(list){
  busy=true;let lock;try{lock=await navigator.wakeLock?.request('screen');}catch{}
  navigator.storage.persist?.().catch(()=>{});
  const box=$('#prog');box.innerHTML='<p></p><progress max="1" value="0"></progress>';const msg=box.firstChild,bar=box.lastChild,bad=[];let n=0,same=0,full=false;
  const d=await root();list.sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true}));
  for(let i=0;i<list.length;i++){
    const f=list[i],p=parse(f.name);msg.textContent=`${i+1} / ${list.length} 담는 중: ${f.name}`;bar.value=i/list.length;
    if(!p){bad.push(f.name+' (이름 형식이 달라요)');continue;}
    const old=files.find(x=>x.id===p.id);if(old&&old.size===f.size){same++;continue;}
    try{
      const h=await d.getFileHandle(p.path,{create:true}),w=await h.createWritable();
      try{await w.write(f);await w.close();}catch(e){await w.abort?.().catch(()=>{});throw e;}
      const saved=await h.getFile();if(saved.size!==f.size)throw new Error('크기가 달라요');
      const meta={...p,size:f.size};await tx('files','readwrite',s=>s.put(meta));files=files.filter(x=>x.id!==p.id).concat(meta);n++;
      if(!pics[p.song]||p.ver==='V'){const b=await snap(saved,p.ver);if(b)await keep(p.song,b);}
    }catch(e){if(!files.some(x=>x.id===p.id))await d.removeEntry(p.path).catch(()=>{});
      if(e.name==='QuotaExceededError'){full=true;break;}bad.push(`${f.name} (${e.message||e.name})`);}
  }
  bar.value=1;busy=false;lock?.release?.();
  msg.textContent=`${n}개를 담았어요.`+(same?` 이미 있던 ${same}개는 건너뛰었어요.`:'')+(full?' 저장 공간이 부족해서 멈췄어요.':'');
  if(bad.length){const e=document.createElement('p');e.className='err';e.textContent='못 담은 영상: '+bad.slice(0,8).join(', ')+(bad.length>8?` 외 ${bad.length-8}개`:'');box.append(e);}
  sheet();draw();fill();
}
async function load(){files=await tx('files','readonly',s=>s.getAll());const k=await tx('pics','readonly',s=>s.getAllKeys()),b=await tx('pics','readonly',s=>s.getAll());pics={};k.forEach((x,i)=>pics[x]=b[i]);}
(async()=>{
  if(!navigator.storage?.getDirectory){$('#main').innerHTML='<div class="empty">이 주소에서는 영상을 저장할 수 없어요.<br>https 주소로 열어 주세요.</div>';return;}
  db=await open();await load();draw();fill();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();