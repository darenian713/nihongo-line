{
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const RB=/([\d一-龯々ヶ]+)\[([ぁ-んー]+)\]/g;
/* src(k:단어, w:단어, l:역:줄)를 주면 문장 속 단어마다 눌러서 담을 수 있게 함 */
const ruby=(s,src)=>{let n=0;const tw=(h,t)=>src?`<span class="tw ${saved(s,n)?'on':''}" role="button" tabindex="0" data-a="word" data-v="${esc(src)}|${n++}">${h}</span>`:h;
  return esc(s.replace(/\//g,'')).replace(WR,(m,a,b)=>tw(a?`<ruby>${a}<rt>${b}</rt></ruby>`:m)).replace('《','<mark>').replace('》','</mark>')};
const plain=s=>s.replace(RB,'$1').replace(/[《》\/]/g,'');
const J=(s,c='')=>`<span lang="ja" class="${c}">${s}</span>`;
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const dkey=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ── 한국 한자음 ── */
const HK=c=>HANJA[c]||custom.reduce((a,l)=>a||l.hj?.[c],'');
/* 두음법칙: 단어 첫 글자의 ㄹ·ㄴ을 바꿈 (려→여, 랭→냉) */
const first=z=>{const n=z.charCodeAt(0)-44032,i=n/588|0,v=(n%588)/28|0,y=[2,3,6,7,12,17,20].includes(v);
  return i===5?String.fromCharCode(z.charCodeAt(0)+((y?11:2)-5)*588):i===2&&y?String.fromCharCode(z.charCodeAt(0)+9*588):z};
function hanja(w){if(HANJA_WORD[w])return HANJA_WORD[w];const c=[...w].filter(x=>/[一-龯]/.test(x)),z=c.map(x=>HK(x).slice(-1));
  if(!c.length||z.some(x=>!x))return'';
  return c.length===[...w].length?first(z[0])+z.slice(1).join(''):z.map(first).join('·')}
const hj=w=>{const h=hanja(w);return h?`<span class="hj">한자음 ${esc(h)}</span>`:''};

/* ── 저장: 이 브라우저 + (가능하면) 계정별 저장소 ── */
const ls={get(k){try{return JSON.parse(localStorage.getItem('hana.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('hana.'+k,JSON.stringify(v))}catch{}}};
const blank=()=>({items:{},log:{},done:{},lines:{},star:{}});
let st={...blank(),...ls.get('st')}, custom=ls.get('custom')||[], prefs={sex:'mix',spd:'real',kana:'hira',kset:'base',furi:true,ko:true,auto:true,...ls.get('prefs')};
let sess=ls.get('sess'), col=null, synced=false, writing=false, dirty=false, saveNote='';
const merge=(a,b)=>{const o={items:{...a.items},log:{...a.log},done:{...b.done,...a.done}};
  for(const[k,v]of Object.entries(b.items||{}))if(!o.items[k]||v.t>o.items[k].t)o.items[k]=v;
  for(const[k,v]of Object.entries(b.log||{}))if(!o.log[k]||v.n>o.log[k].n)o.log[k]=v;
  for(const f of['lines','star']){o[f]={...a[f]};for(const[k,v]of Object.entries(b[f]||{}))if(!o[f][k]||v.t>o[f][k].t)o[f][k]=v}
  return o};
async function push(){
  if(!col||!synced)return;if(writing){dirty=true;return}
  writing=true;dirty=false;
  try{await col.doc('state').set({json:JSON.stringify(st)});saveNote=''}
  catch(e){saveNote='계정에 저장하지 못했어요. 이 브라우저에는 저장되어 있어요.'}
  writing=false;if(dirty)push();
}
const save=()=>{ls.set('st',st);push()};
const saveCustom=async l=>{custom.push(l);ls.set('custom',custom);if(col)try{await col.doc('lesson-'+l.id).set({json:JSON.stringify(l)})}catch{saveNote='새 역을 계정에 저장하지 못했어요. 이 브라우저에는 저장되어 있어요.'}};
const all=()=>[...LESSONS,...custom];
/* ── 문장 속 단어: n번째 단어의 기본형, 읽기, 뜻. 단어장에 있으면 그 단어로 ── */
const WR=/([\d一-龯々ヶ]+)\[([ぁ-んー]+)\]|[ァ-ヶー]{2,}/g;
function wordAt(s,n){s=s.replace(/\//g,'');const m=[...s.matchAll(WR)][n];if(!m)return null;
  const sur=m[1]||m[0],rd=m[2]||sur,aft=s.slice(m.index+m[0].length);
  let g,v;for(let i=4;i>=0&&v==null;i--){g=m[0]+aft.slice(0,i);if(aft.length>=i)v=GLOSS[g]}
  const own=(b,y)=>{const t=dict['w:'+b]?.x[1]===(y||dict['w:'+b]?.x[1])&&dict['w:'+b]?'w:'+b:dict['k:'+b]?'k:'+b:'';return t&&{key:t,base:b,yo:t[0]==='w'?dict[t].x[1]:b,ko:t[0]==='w'?dict[t].x[2]:dict[t].x[1],g:v==null?'':g}};
  if(v==null)return own(sur,rd)||{key:'x:'+sur,base:sur,yo:rd,ko:'',g:''};
  const[b='',ko='']=v.split(/:(.*)/s),[p,q]=b.split('/'),base=(p||sur).replace('~',sur),yo=q||(p?.includes('~')?p.replace('~',rd):p?'':rd);
  return own(base,yo)||{key:'x:'+base,base,yo,ko,g}}
/* ── 문장 속 단어 끝 ── */
const saved=(s,n)=>{const w=wordAt(s,n);return w&&!!st.star[w.key]?.on};
let dict={};const index=()=>{dict={};for(const l of all()){l.k.forEach(x=>dict['k:'+x[0]]??={t:'k',x,l});l.w.forEach(x=>dict['w:'+x[0]]??={t:'w',x,l})}
  /* 문장에서 담은 단어. 뺀 뒤에도 풀던 복습이 깨지지 않게 남겨 두고, 낼 때 on을 확인 */
  for(const[k,v]of Object.entries(st.star))if(k[0]==='x'&&v.x)dict[k]={t:'x',x:[...v.x,v.s,v.sk]}};
const live=k=>dict[k]&&(k[0]!=='x'||st.star[k].on);
index();

/* ── 소리: 기기 일본어 음성 우선, 없으면 Claude 음성 ── */
let voice=null,man=null,tts=null,talk=0;
const syn=window.speechSynthesis;
const MAN=/Hattori|Otoya|Ichiro|Keita|Naoki|Daichi|男|\bmale\b/i;
const pick=()=>{const ja=(syn?.getVoices()||[]).filter(v=>/^ja/i.test(v.lang)),w=ja.filter(v=>!MAN.test(v.name)),v=w.length?w:ja;man=ja.find(v=>MAN.test(v.name))||null;voice=v.find(v=>/Natural|Neural|Premium|Enhanced|Siri|拡張|プレミアム/i.test(v.name))||v.find(v=>/Kyoko|Google|Nanami|O-ren/.test(v.name))||v[0]||null;mute()};
const mute=()=>document.documentElement.classList.toggle('mute',!voice&&!tts);
try{pick();syn?.addEventListener?.('voiceschanged',pick)}catch{}mute();
let cut=0; /* 직전 음성을 끊은 시각. 끊자마자 말하면 첫소리가 잘리는 기기가 있음 */
let au=null; /* 내 녹음 재생용 */
const hush=()=>{talk++;try{if(syn?.speaking||syn?.pending){syn.cancel();cut=Date.now()}}catch{}try{tts?.stop()}catch{}au?.pause()};
/* 대화 빠르기. 단어 발음은 늘 .95 */
const SPD={slow:['천천히',.9,.78],mid:['보통',1.05,.9],real:['실제 속도',1.25,1]};
/* 대화 목소리. 섞어서: 두 사람을 남녀로 나누고, 역마다 상대의 성별을 번갈아 바꿈 */
const SEX={mix:['남녀 섞어서'],f:['여자'],m:['남자']};
const isMan=(l,who)=>prefs.sex==='m'||prefs.sex!=='f'&&(all().findIndex(x=>x.id===l.id)%2===0)===(who===0);
/* 남자 대사: voice/<역>.json 에 줄마다 녹음된 mp3(base64). 파일이 없으면 기기 음성으로 */
let pack={id:null,p:null};
const men=l=>{if(pack.id!==l.id){pack.p?.then(o=>o&&Object.values(o).forEach(u=>URL.revokeObjectURL(u)));
  pack={id:l.id,p:LESSONS.includes(l)?fetch('voice/'+l.id+'.json').then(r=>r.ok?r.json():null).then(o=>o&&Object.fromEntries(Object.entries(o).map(([k,b])=>[k,URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'audio/mpeg'}))]))).catch(()=>{if(pack.id===l.id)pack.id=null;return null}):Promise.resolve(null)}}
  return pack.p};
const ready=l=>{if(prefs.sex!=='f')men(l)};
async function sayL(l,i,lead){const[,rate,mr]=SPD[prefs.spd]||SPD.real,m=isMan(l,l.d[i][0]);
  hush();if(m){const t=talk,o=await men(l);if(t!==talk)return;if(o?.[i]&&await playClip(o[i],mr)!==false)return;if(t!==talk)return}
  return speak(l.d[i][1],rate,lead,m)}
const spdSeg=()=>`<div><b>말 빠르기</b>${seg('spd',Object.entries(SPD).map(([k,v])=>[k,v[0]]))}</div><div><b>목소리</b>${seg('sex',Object.entries(SEX).map(([k,v])=>[k,v[0]]))}</div>`;
const say=(...a)=>{hush();return speak(...a)};
async function speak(text,rate=.95,lead=false,male=false){
  text=plain(text);
  if(Date.now()-cut<120){const t=talk;await new Promise(f=>setTimeout(f,120));if(t!==talk)return}
  if(voice)return new Promise(r=>{const u=new SpeechSynthesisUtterance(text);u.voice=male&&man||voice;u.lang='ja-JP';u.rate=rate;u.onend=u.onerror=r;setTimeout(r,2500+text.length*400);
    /* 소리 없는 짧은 말을 먼저 흘려서, 잘리더라도 그쪽이 잘리게 함 */
    if(lead){const z=new SpeechSynthesisUtterance('ん');z.voice=voice;z.lang='ja-JP';z.volume=0;syn.speak(z)}
    syn.speak(u)});
  if(tts){try{await tts.speak(text,{language:'ja',rate:Math.max(.7,rate),...(male?{voice:'rounded'}:{})})}catch(e){if(e?.code==='not_granted'){tts=null;mute()}else if(!['viewer_stopped','busy','rate_limited','replaced'].includes(e?.code))try{await tts.speak(text)}catch{}}}
}
const spk='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.500 9.500zM16 9a4 4 0 0 1 0 6M18.500 6a8 8 0 0 1 0 12"/></svg>';
const sayB=(t,i='',a='say')=>`<button class="say" id="say${i}" data-a="${a}" data-v="${esc(t)}" aria-label="발음 듣기">${spk}</button>`;
const starB=(k,i='')=>`<button class="say star" id="st${i}" data-a="star" data-v="${esc(k)}" aria-pressed="${!!st.star[k]?.on}" aria-label="더 볼 단어에 담기"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/></svg></button>`;
/* 단어는 한자 대신 읽기로 발음 */
const sound=k=>{const e=dict[k];return e.t==='k'?e.x[0]:e.x[1]};

/* ── 문제 만들기 ── */
const kq={mean(k){const{x}=dict[k],o=Object.values(dict).filter(e=>e.t==='k'&&e.x[1]!==x[1]).map(e=>e.x[1]);return{t:'mean',k,o:shuf([x[1],...shuf([...new Set(o)]).slice(0,3)]),a:x[1]}},
 read(k){const{x}=dict[k];return{t:'read',k,o:shuf([x[1],...x[5]]),a:x[1]}}};
/* 담은 단어 문제: 읽기(헷갈리는 읽기를 만들어 보기로) 또는 뜻 */
let pool=null;const words3=()=>pool??=Object.keys(GLOSS).map(k=>wordAt(k,0)).filter(w=>w?.ko);
const DK='かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼ';
const twist=y=>[...y].flatMap((c,i)=>{const n=DK.indexOf(c),o=[];if(n>=0)o.push(y.slice(0,i)+DK[n^1]+y.slice(i+1));
  if(i&&c==='う'&&i<y.length-1||c==='っ')o.push(y.slice(0,i)+y.slice(i+1));return o});
const means=s=>s.replace(/\([^)]*\)/g,'').split(',').map(x=>x.trim()).filter(Boolean);
function pickedQ(k){const[b,y,ko]=dict[k].x,P=words3(),hz=[...b].filter(c=>/[一-龯]/.test(c));
  if(y!==b&&(!ko||Math.random()<.6)){
    const near=[...new Map(P.filter(w=>w.base!==b&&w.yo!==y&&w.yo!==w.base).map(w=>[w.yo,(hz.some(c=>w.base.includes(c))?3:0)+(w.yo.at(-1)===y.at(-1)?1:0)-Math.abs(w.yo.length-y.length)+Math.random()])).entries()].sort((a,c)=>c[1]-a[1]).map(e=>e[0]);
    return{t:'read',k,o:shuf([y,...[...new Set([...shuf(twist(y)).slice(0,2),...near])].filter(x=>x!==y).slice(0,3)]),a:y}}
  const m=means(ko),o=[...new Set(shuf(P).filter(w=>!means(w.ko).some(x=>m.includes(x))).map(w=>w.ko))].slice(0,3);
  return{t:'mean',k,o:shuf([ko,...o]),a:ko}}
/* 대화 한 줄을 읽고 뜻 고르기. 이미 지나간 줄의 해석은 화면에 보이므로 보기로 쓰지 않음 */
const lineQ=(l,i)=>{const a=l.d[i][2],later=l.d.slice(i+1).map(d=>d[2]),other=shuf(LESSONS.filter(x=>x.id!==l.id).flatMap(x=>x.d.map(d=>d[2])));
  return{t:'line',l:l.id,i,o:shuf([a,...[...new Set([...shuf(later),...other])].filter(x=>x!==a).slice(0,3)]),a}};
const weak=()=>Object.entries(st.items).filter(([k])=>live(k)).sort((a,b)=>a[1].b-b[1].b||(b[1].w||0)-(a[1].w||0)).slice(0,10).map(e=>e[0]);
const revQ=k=>dict[k].t==='x'?pickedQ(k):kq[dict[k].t==='k'?'mean':'read'](k);
/* 한 역은 언제나 10문제: 가타카나 4 + 요미가나 4 + 대화 2. 틀려도 늘어나지 않음. 복습은 따로 선택 */
const PER=4;
const asks=l=>[...new Set([Math.min(3,l.d.length-1),l.d.length-2])];
function makeLesson(l){
  const ks=l.k.map(x=>'k:'+x[0]),ws=l.w.map(x=>'w:'+x[0]);
  const S=(s,a)=>a.map(q=>({...q,s})),some=(a,n)=>shuf(a).sort((x,y)=>(x in st.items)-(y in st.items)).slice(0,n);
  return{v:3,kind:'lesson',id:l.id,i:0,sec:0,res:{},ok:0,n:0,q:[
   ...S('가타카나',[{t:'list',ks},...some(ks,PER).map(kq.mean)]),
   ...S('요미가나',[{t:'list',ks:ws},...some(ws,PER).map(kq.read)]),
   ...S('대화',[...asks(l).map(i=>lineQ(l,i)),{t:'all',l:l.id}])]}}
/* 예전 방식(쓰기 포함, 문제 수 많음)으로 풀던 학습은 읽기 문제로 바꾸고 10문제에 맞춰 줄임 */
function trim(s){if(s.v===3)return s;
  const conv=q=>q.k?{...revQ(q.k),s:q.s}:q.t==='line'?{...lineQ(lessonOf(q.l),q.i),s:q.s}:q;
  const at=s.q[s.i],rest=s.q.slice(s.i+1);let left=Math.max(0,10-s.n-(at.o?1:0));
  const got=new Set(rest.filter(q=>q.t==='line').slice(-Math.min(2,left||0)||rest.length));left-=got.size;
  const ks=new Set([at.k]);for(const q of rest)if(left>0&&q.k&&!ks.has(q.k)){ks.add(q.k);got.add(q);left--}
  return{...s,v:3,q:[...s.q.slice(0,s.i),conv(at),...rest.filter(q=>q.t==='all'||got.has(q)||q.t==='list'&&[...got].some(p=>p.s===q.s)).map(conv)]}}
const lineOf=k=>{const[,id,i]=k.split(':'),l=lessonOf(id);return l?.d[i]&&{l,i:+i,d:l.d[i]}};
const makeDrill=ks=>({v:3,kind:'drill',i:0,sec:0,res:{},ok:0,n:0,q:shuf(ks).map(k=>{if(k[0]!=='l')return{...revQ(k),s:'복습'};const{l,i}=lineOf(k);return{...lineQ(l,i),s:'대화'}})});
/* 복습 10문제: 덜 외운 단어 4 + 문장에서 담은 단어 최대 3(덜 익힌 것 먼저) + 지난 역의 대화 문장 무작위 2 + 나머지는 배운 단어 전체에서 무작위 */
function reviewKeys(){
  const its=shuf(Object.entries(st.items).filter(([k])=>dict[k]&&k[0]!=='x')),bad=v=>v.w>0&&!(v.r??v.b>0);
  const low=[...its].sort((a,b)=>bad(b[1])-bad(a[1])||a[1].b-b[1].b||(b[1].w||0)-(a[1].w||0)).slice(0,4).map(e=>e[0]);
  const ln=shuf(all().filter(l=>st.done[l.id]).flatMap(l=>l.d.map((_,i)=>'l:'+l.id+':'+i))).slice(0,2);
  const mine=shuf(picked().filter(k=>dict[k]&&(dict[k].x[2]||dict[k].x[1]!==dict[k].x[0]))).sort((a,b)=>(st.items[a]?.b??-1)-(st.items[b]?.b??-1)).slice(0,3);
  return[...low,...mine,...shuf(its.map(e=>e[0]).filter(k=>!low.includes(k))).slice(0,10-low.length-mine.length-ln.length),...ln]}
/* 틀린 문제: 아직 다시 못 맞힌 것 먼저, 최근에 틀린 순 */
const wrongs=()=>[...Object.entries(st.items).filter(([k])=>live(k)),...Object.entries(st.lines).filter(([k])=>lineOf(k))].filter(([,v])=>v.w>0)
  .map(([k,v])=>({k,w:v.w,ok:v.r??v.b>0,t:v.wt||v.t})).sort((a,b)=>a.ok-b.ok||b.t-a.t);

/* ── 학습 진행 ── */
let cur={r:null},mark=Date.now(),view='today',end=null,busy=false,gerr='',find='',playing=-1;
const lessonOf=id=>all().find(l=>l.id===id);
const alive=s=>s&&Array.isArray(s.q)&&s.i<s.q.length&&s.q.every(q=>(!q.k||dict[q.k])&&(!q.l||lessonOf(q.l))&&(!q.ks||q.ks.every(k=>dict[k])));
const keep=()=>{ls.set('sess',sess)};
const tick=()=>{const n=Date.now();if(sess)sess.sec+=Math.min(90,(n-mark)/1000);mark=n};
let held=ls.get('held');
const hold=v=>{held=v;ls.set('held',v)};
function begin(s){if(s.kind==='lesson')hold(null);else if(alive(sess)&&sess.kind==='lesson')hold(sess);sess=s;end=null;keep();enter()}
function enter(){view='lesson';mark=Date.now();step()}
function step(){hush();playing=-1;{const q=sess.q[sess.i];if(q.l)ready(lessonOf(q.l))}cur={r:null};render();$('main')?.scrollTo(0,0);
  const q=sess.q[sess.i];
  if(q.t==='hear'||q.t==='line'){const m=$('main');m.scrollTop=m.scrollHeight}
  if(!prefs.auto)return;
  if(q.t==='hear')sayL(lessonOf(q.l),q.i);}
function check(ans){
  const q=sess.q[sess.i],ok=ans===q.a;cur.r=ok;sess.n++;if(ok)sess.ok++;
  if(q.k&&!(q.k in sess.res&&!sess.res[q.k]))sess.res[q.k]=ok;
  if(q.t==='line'){const k='l:'+q.l+':'+q.i;(sess.lr??={})[k]=ok}
  $('#live').textContent=ok?'정답':'오답. 정답은 '+q.a;
  cur.r=ok;render();$('#next')?.focus({preventScroll:true});
  if(prefs.auto)q.t==='line'?sayL(lessonOf(q.l),q.i):say(q.t==='read'?dict[q.k].x[3]:sound(q.k));
}
function next(){tick();
  /* 채점 뒤에 넘어가야만 저장: 새로고침하면 풀던 문제부터 */
  sess.i++;if(sess.i<sess.q.length){keep();step()}else finish()}
const IV=[1,2,4,9,20,45];
const unhold=()=>{sess=sess?.kind==='drill'&&alive(held)?held:null;hold(null);keep()};
function finish(){
  hush();const t=dkey(),now=Date.now();
  for(const[k,ok]of Object.entries(sess.res)){const o=st.items[k],early=o&&o.d>t;
    const b=ok?(early?o.b:Math.min(5,(o?.b??-1)+1)):0;
    st.items[k]={b,d:ok&&early?o.d:dkey(IV[b]),t:now,w:(o?.w||0)+(ok?0:1),r:ok,wt:ok?o?.wt:now}}
  for(const[k,ok]of Object.entries(sess.lr||{})){const o=st.lines[k];st.lines[k]={w:(o?.w||0)+(ok?0:1),r:ok,t:now,wt:ok?o?.wt:now}}
  if(sess.kind==='lesson'){const l=lessonOf(sess.id);for(const k of[...l.k.map(x=>'k:'+x[0]),...l.w.map(x=>'w:'+x[0])])st.items[k]??={b:0,d:dkey(1),t:now,w:0}}
  const g=st.log[t]||{s:0,n:0,ok:0};st.log[t]={s:Math.round(g.s+sess.sec),n:g.n+Math.max(1,sess.n),ok:g.ok+sess.ok};
  if(sess.kind==='lesson')st.done[sess.id]??=t;
  end={...sess,q:null};unhold();save();view='end';render();scrollTo(0,0)}

/* ── 화면 ── */
/* 가나 표: 히라가나로 적고 가타카나는 코드값으로 변환. '_'는 빈칸 */
const KT={base:['기본',5,'あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya _ ゆyu _ よyo らra りri るru れre ろro わwa _ _ _ をo んn'],
 daku:['탁음·반탁음',5,'がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo'],
 yo:['요음',3,'きゃkya きゅkyu きょkyo しゃsha しゅshu しょsho ちゃcha ちゅchu ちょcho にゃnya にゅnyu にょnyo ひゃhya ひゅhyu ひょhyo みゃmya みゅmyu みょmyo りゃrya りゅryu りょryo ぎゃgya ぎゅgyu ぎょgyo じゃja じゅju じょjo びゃbya びゅbyu びょbyo ぴゃpya ぴゅpyu ぴょpyo']};
const kata=w=>[...w].map(c=>String.fromCharCode(c.charCodeAt(0)+96)).join('');
const seg=(k,o)=>`<div class="seg">${o.map(([v,t])=>`<button id="${k}-${v}" data-a="${k}" data-v="${v}" aria-pressed="${prefs[k]===v}">${t}</button>`).join('')}</div>`;
/* 가나 표는 접어 두고 누를 때만 펼침. 앱을 다시 열면 접힌 상태 */
let kOpen=false;
const kana=()=>{const[,n,str]=KT[prefs.kset]||KT.base,bt=`<button class="alt kb" id="kb" data-a="kanaT" aria-expanded="${kOpen}">가나 표 ${kOpen?'접기':'보기'}</button>`;if(!kOpen)return`<section class="w kana" id="kana">${bt}</section>`;return`<section class="w kana" id="kana">${bt}${seg('kana',[['hira','히라가나'],['kata','가타카나']])}${seg('kset',Object.entries(KT).map(([k,v])=>[k,v[0]]))}<div class="kt" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${str.split(' ').map((c,i)=>{if(c==='_')return'<i></i>';const h=c.replace(/[a-z]+/,''),g=prefs.kana==='kata'?kata(h):h;return`<button id="kn${i}" data-a="say" data-v="${g}"><span lang="ja">${g}</span><small>${c.slice(h.length)}</small></button>`}).join('')}</div></section>`};
const nextL=()=>all().find(l=>!st.done[l.id]);
const streak=()=>{let n=0,i=st.log[dkey()]?0:-1;while(st.log[dkey(i--)])n++;return n};
const nav=()=>`<nav class="w"><b>하루 한 역 일본어</b>${[['today','오늘'],['line','노선도'],['words','단어장'],['record','기록'],['help','사용설명']].map(([k,t])=>`<button id="n-${k}" data-a="nav" data-v="${k}" ${view===k?'aria-current="page"':''}>${t}</button>`).join('')}</nav>`;
const wins=(x,n)=>Array.from({length:n},(_,i)=>`<rect x="${x+i*62}" y="378" width="44" height="34" rx="4"/>`).join('');
const art=`<svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="905" cy="92" r="40" fill="light-dark(#fff,#fff3cf)" opacity=".9"/><path d="M130 350C300 320 370 170 430 128q40-18 82 0C580 180 660 320 830 350z" fill="var(--far)"/><path d="M391 170c14-20 27-34 39-42q40-18 82 0c13 10 27 26 40 44l-26-8-22 20-28-22-30 24-24-22z" fill="light-dark(#fff,#c9d5f2)"/><path d="M0 330h70v-50h60v30h50v-60h46v80h60v-34h80v40h90v-26h70v26h130v-60h50v36h70v-70h56v70h60v-40h84v44h70v-80h54v60h100v170H0z" fill="var(--mid)"/><g class="train"><path d="M-300 352h1280q58 0 82 62l12 40H-300z" fill="var(--car)"/><path d="M-300 420h1364l6 20H-300z" fill="#f26a1b"/><path d="M-300 440h1370l4 14H-300z" fill="#000" opacity=".16"/><g fill="var(--win)">${wins(-20,15)}<path d="M930 378h46q28 0 44 36h-90z"/></g></g><path d="M0 454h1200v46H0z" fill="var(--plat)"/><path d="M0 454h1200v7H0z" fill="var(--plat2)"/><path d="M0 471h1200v8H0z" fill="#ffd23c"/></svg>`;
function today(){
  const L=all(),did=Object.values(st.done).filter(d=>d===dkey()).length,l=nextL(),R=alive(sess)?sess:null;
  const s=(R?.id&&lessonOf(R.id))||l||L[L.length-1],i=L.indexOf(s),lg=st.log[dkey()];
  const wk=[...'일월화수목금토'];
  return nav()+`<div class="scene">${art}<div class="sign"><div class="board"><h1 lang="ja">${esc(s.n)}</h1><p lang="ja" class="yo">${esc(s.y)}</p><p class="ko">${hanja(s.n)?`한자음 ${esc(hanja(s.n))}<br>`:''}${esc(s.ko)}</p><div class="belt"></div><div class="nb">${J(L[i-1]?esc(L[i-1].n):'始発')}${J(L[i+1]?esc(L[i+1].n):'終点')}</div></div></div></div>
  <div class="w start"><p>${R?`<b>풀던 ${R.kind==='drill'?'복습이':'학습이'} 있어요</b><span class="soft">${R.q.slice(R.i).filter(q=>q.o).length}문제 남았어요</span>`:did?`<b>오늘 ${did}개 역을 지났어요</b><span class="soft">${Math.max(1,Math.round((lg?.s||60)/60))}분 공부했어요. ${l?'더 하고 싶으면 다음 역으로 이어서 가세요.':'노선도에서 새 역을 만들어 보세요.'}</span>`:l?`<b>오늘은 ${i+1}번째 역이에요</b><span class="soft">모두 10문제예요</span>`:`<b>모든 역을 지났어요</b><span class="soft">노선도에서 원하는 주제로 새 역을 만들 수 있어요.</span>`}</p>
  ${R?`<button class="alt" id="drop" data-a="drop">그만두기</button><button class="go" id="go" data-a="resume">이어서 하기</button>`:did?l?`<button class="go" id="go" data-a="start" data-v="${l.id}">다음 역 가기</button>`:`<button class="go" id="go" data-a="nav" data-v="line">새 역 만들기</button>`:l?`<button class="go" id="go" data-a="start" data-v="${l.id}">출발하기</button>`:`<button class="alt" id="rev" data-a="review">복습 10문제</button><button class="go" id="go" data-a="nav" data-v="line">새 역 만들기</button>`}</div>
  <ol class="w stops">${[['가타카나',Math.min(PER,s.k.length)+'문제'],['요미가나',Math.min(PER,s.w.length)+'문제'],['대화',asks(s).length+'문제']].map(([a,b])=>`<li><b>${a}</b><span class="soft">${b}</span></li>`).join('')}</ol>
  <section class="w rv"><div><h2>복습</h2><p class="soft">${Object.keys(st.items).length?R?.kind==='drill'?'풀던 복습이 있어요. 위에서 이어서 할 수 있어요.':'배운 단어와 대화, 문장에서 담은 단어가 섞여 나와요.'+(R?' 풀던 학습은 그대로 남아요.':''):'첫 역을 마치면 할 수 있어요.'}</p></div><button class="go" id="rev" data-a="review" ${Object.keys(st.items).length?'':'disabled'}>복습 10문제</button></section>
  ${kana()}
  <div class="band"><div class="w two"><section><h2>최근 7일</h2><div class="week">${[-6,-5,-4,-3,-2,-1,0].map(n=>{const d=new Date();d.setDate(d.getDate()+n);const g=st.log[dkey(n)];return`<div class="${g?'on ':''}${n?'':'td'}">${n?wk[d.getDay()]:'오늘'}<i>${g?Math.max(1,Math.round(g.s/60))+'분':'–'}</i></div>`}).join('')}</div></section>
  <section><h2>지금까지</h2><div class="nums"><p><b>${streak()}일</b>연속 학습</p><p><b>${Object.keys(st.items).length}개</b>배운 단어</p><p><b>${Object.keys(st.done).length}개</b>지난 역</p></div></section></div>${saveNote?`<p class="w msg">${esc(saveNote)}</p>`:''}</div>`}
function line(){const nx=nextL();
  return nav()+`<div class="w page"><h2>노선도</h2><p class="soft">역을 누르면 바로 학습해요. 오른쪽 대화 버튼은 말하기 연습이에요.</p><ol class="route">${all().map((l,i)=>{const d=st.done[l.id];return`<li class="${d?'dn':l===nx?'nx':''}"><button id="r-${esc(l.id)}" data-a="start" data-v="${esc(l.id)}"><span class="no">${i+1}번째 역</span>${J(esc(l.n))}<span>${esc(l.ko)}</span><span class="soft">${d?+d.slice(5,7)+'월 '+ +d.slice(8)+'일 완료':l===nx?'다음 역':''}</span></button><button class="alt talk" id="rt-${esc(l.id)}" data-a="role" data-v="${esc(l.id)}" aria-label="${esc(l.ko)} 대화 연습">대화</button></li>`}).join('')}</ol>
  <form id="gen"><h2>원하는 주제로 새 역 만들기</h2><p class="soft">Claude가 자주 틀린 단어를 참고해 같은 구성의 하루치를 만들어요. 자동 생성이라 드물게 틀린 읽기가 있을 수 있어요.</p>${sample===null?'<p class="msg">지금 보는 환경에서는 새 역을 만들 수 없어요. claude.ai에 로그인해서 열어 주세요.</p>':`<div><input id="topic" maxlength="80" aria-label="주제" placeholder="예: 거래처와 화상 회의, 온천 여행" value="${esc(topic)}" ${busy?'disabled':''}><button class="go" id="mk" ${busy||!sample?'disabled':''}>${busy?'만드는 중…':sample?'만들기':'준비 중…'}</button></div>`}${gerr?`<p class="msg">${esc(gerr)}</p>`:''}</form></div>`}
/* 단어 한 줄. 누르면 한자 훈음, 예문, 같은 한자를 쓰는 단어가 펼쳐짐 */
function row(k,i,tail=''){
  if(k[0]==='x'){const{x:[b,y,ko],s,sk}=st.star[k],cs=[...new Set(b.match(/[一-龯]/g))].filter(HK);return`<div class="wd">${sayB(y,i)}<details><summary>${J(esc(b))} ${hj(b)}<small>${y!==b?J(esc(y))+(ko?' · ':''):''}${esc(ko)}${tail}</small></summary><div class="more">${cs.length?`<p>${cs.map(c=>J(c)+' '+esc(HK(c))).join(', ')}</p>`:''}<p class="ex" lang="ja">${ruby(s)}</p><p>${esc(sk)}</p></div></details>${starB(k,i)}</div>`}
  if(k[0]==='l'){const{l,d}=lineOf(k);return`<div class="wd">${sayB(k,i,'sayd')}<div>${J(ruby(d[1],k))}<small>${esc(d[2])}</small><small>${esc(l.ko)}${tail}</small></div>${starB(k,i)}</div>`}
  const{t,x,l}=dict[k],cs=t==='w'?[...new Set(x[0].match(/[一-龯]/g))]:[];
  const rel=cs.length?Object.entries(dict).filter(([q,e])=>q!==k&&e.t==='w'&&cs.some(c=>e.x[0].includes(c))).slice(0,6):[];
  return`<div class="wd">${sayB(sound(k),i)}<details><summary>${J(esc(x[0]))}${t==='w'?' '+hj(x[0]):''}<small>${t==='w'?J(esc(x[1]))+' · '+esc(x[2]):esc(x[1])}${tail}</small></summary><div class="more">${cs.some(HK)?`<p>${cs.filter(HK).map(c=>J(c)+' '+esc(HK(c))).join(', ')}</p>`:''}${t==='w'?`<p class="ex" lang="ja">${ruby(x[3],k)}</p><p>${esc(x[4])}</p>`:x[2]?`<p>${esc(x[2])}</p>`:''}${rel.length?`<p>같은 한자: ${rel.map(([,e])=>`${J(esc(e.x[0]))}(${J(esc(e.x[1]))}) ${esc(e.x[2])}`).join(' / ')}</p>`:''}<p>${esc(l.ko)}에서 배웠어요</p></div></details>${starB(k,i)}</div>`}
const lvl=b=>`<span class="lv" role="img" aria-label="익힘 ${b+1}/6">${[0,1,2,3,4,5].map(n=>`<i class="${n<=b?'on':''}"></i>`).join('')}</span>`;
/* 문장에서 눌러 담은 단어 (x:). 단어장에 없는 말이라 뜻과 문장을 함께 저장해 둠 */
const picked=()=>Object.entries(st.star).filter(([k,v])=>k[0]==='x'&&v.on&&v.x).sort((a,b)=>b[1].t-a[1].t).map(e=>e[0]);
const wordRows=()=>{const f=find.trim(),P=picked().filter(k=>!f||st.star[k].x.some(s=>s.includes(f))||hanja(st.star[k].x[0]).includes(f));
  const top=P.length?`<h3>문장에서 담은 단어</h3>${P.map((k,i)=>row(k,'x'+i)).join('')}<h3>역에서 배운 단어</h3>`:'';const r=Object.entries(st.items).filter(([k])=>dict[k]&&k[0]!=='x').filter(([k])=>{const x=dict[k].x;return!f||x.slice(0,3).some(s=>s.includes(f))||dict[k].t==='w'&&hanja(x[0]).includes(f)}).sort((a,b)=>a[1].b-b[1].b);
  return top+(r.length?r.map(([k,v],i)=>row(k,i,lvl(v.b))).join(''):`<p class="soft">${f?'찾는 단어가 없어요.':'아직 배운 단어가 없어요. 첫 역을 마치면 여기에 모여요.'}</p>`)};
let more=false;
function record(){
  const W=wrongs(),open=W.filter(x=>!x.ok).length,shown=more?W:W.slice(0,20);
  const P=picked(),S=Object.entries(st.star).filter(([k,v])=>v.on&&k[0]!=='x'&&(k[0]==='l'?lineOf(k):dict[k])).sort((a,b)=>b[1].t-a[1].t).map(e=>e[0]);
  const hard=W.filter(x=>x.w>1&&!st.star[x.k]?.on).slice(0,10).map(x=>x.k);
  const L=Object.entries(st.log).sort((a,b)=>a[0]<b[0]?1:-1).slice(0,14),N=Object.values(st.log).reduce((a,g)=>[a[0]+g.s,a[1]+g.n,a[2]+g.ok],[0,0,0]);
  return nav()+`<div class="w page rec"><h2>내 기록</h2><div class="nums"><p><b>${Object.keys(st.log).length}일</b>공부한 날</p><p><b>${N[1]?Math.round(N[2]/N[1]*100)+'%':'–'}</b>정답률</p><p><b>${N[0]?Math.max(1,Math.round(N[0]/60)):0}분</b>공부 시간</p></div>
  <section><h2>틀린 문제</h2><p class="soft">${!W.length?'아직 틀린 문제가 없어요. 틀리면 여기에 모여요.':open?`다시 맞혀야 할 문제가 ${open}개 있어요. 단어를 누르면 자세히 볼 수 있어요.`:'틀린 문제를 모두 다시 맞혔어요.'}</p>${W.length?`<div class="tools"><button class="go" id="redo" data-a="redo">틀린 문제 다시 풀기</button></div><div class="words">${shown.map((x,i)=>row(x.k,'w'+i,` · ${x.w}번 틀림${x.ok?' · <span class="fx">다시 맞힘</span>':''}`)).join('')}</div>${W.length>shown.length?`<p><button class="alt" id="more" data-a="more">${W.length-shown.length}개 더 보기</button></p>`:''}`:''}</section>
  <section><h2>문장에서 담은 단어</h2><p class="soft">${P.length?`${P.length}개를 담았어요. 복습 10문제에 최대 3개씩 섞여 나와요.`:'아직 담은 단어가 없어요.'}</p>${P.length?`<div class="words">${P.map((k,i)=>row(k,'x'+i)).join('')}</div>`:''}</section>
  <section><h2>더 살펴볼 단어</h2><p class="soft">${S.length||hard.length?'별표로 담은 것과 두 번 이상 틀린 것이에요.':'문제를 풀거나 단어장을 볼 때 별표를 누르면 여기에 담겨요. 두 번 이상 틀린 것도 저절로 보여요.'}</p>${S.length?`<h3>별표로 담은 것</h3><div class="words">${S.map((k,i)=>row(k,'s'+i)).join('')}</div>`:''}${hard.length?`<h3>자주 틀린 것</h3><div class="words">${hard.map((k,i)=>row(k,'h'+i)).join('')}</div>`:''}</section>
  <section><h2>날짜별 기록</h2>${L.length?`<ul class="days">${L.map(([d,g])=>{const p=g.n?Math.round(g.ok/g.n*100):0,ss=all().filter(l=>st.done[l.id]===d);return`<li><b>${+d.slice(5,7)}월 ${+d.slice(8)}일</b><span class="soft">${Math.max(1,Math.round(g.s/60))}분, ${g.n}문제${ss.length?', '+J(ss.map(l=>esc(l.n)).join(' ')):''}</span><span class="bar"><i style="width:${p}%"></i></span><span>${p}%</span></li>`}).join('')}</ul>`:'<p class="soft">첫 역을 마치면 날짜별로 보여요.</p>'}</section></div>`}
const HELP=[['하루 공부',['오늘 탭에서 출발하기를 누르면 한 역을 시작해요. 한 역은 10문제예요.','하루에 여러 역을 가도 되고, 노선도에서 원하는 역을 골라도 돼요.','중간에 나가도 풀던 문제부터 이어서 할 수 있어요.','글자가 헷갈리면 오늘 탭 아래쪽의 가나 표 보기를 누르세요.']],
 ['단어 담기',['문장에서 점선이 있는 단어를 누르면 읽기와 뜻이 나와요. 기록에 담기를 누르면 저장돼요.','담은 단어는 주황색으로 보여요. 다시 눌러서 뺄 수 있어요.','별표를 누르면 문제에 나온 단어나 대화 문장도 담을 수 있어요.']],
 ['복습',['오늘 탭의 복습 10문제는 하고 싶을 때만 하면 돼요.','배운 단어와 지난 대화, 문장에서 담은 단어가 섞여 나와요.']],
 ['직접 대화하기',['노선도에서 대화를 누르거나, 학습 마지막 화면에서 직접 대화해 보기를 누르세요.','내 차례에 소리 내어 말하고, 다 말했어요를 누르면 다음 줄로 넘어가요.','말 빠르기와 목소리, 내가 맡을 역할을 고를 수 있어요.','녹음은 저장하지 않아요. 화면을 나가면 사라져요.']],
 ['화면 위쪽 버튼',['후리가나: 한자 위의 읽기를 켜고 꺼요.','해석: 대화의 한국어 뜻을 켜고 꺼요.','자동 재생: 정답을 확인할 때 소리가 저절로 나와요.']],
 ['단어장과 기록',['단어장에는 배운 단어가 모여요. 단어를 누르면 한자 뜻과 예문이 나와요.','기록에서는 틀린 문제를 다시 풀고, 담은 단어를 볼 수 있어요.']]];
const help=()=>nav()+`<div class="w page rec help"><h2>사용설명</h2>${HELP.map(([t,a])=>`<section><h3>${t}</h3><ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul></section>`).join('')}</div>`;
const words=()=>nav()+`<div class="w page"><h2>단어장</h2><p class="soft">덜 익힌 단어부터 보여요. 주황 칸이 많을수록 잘 외운 단어예요.</p><div class="tools"><input id="find" aria-label="단어 찾기" placeholder="일본어나 뜻으로 찾기" value="${esc(find)}">${Object.keys(st.items).length?'<button class="go" id="wk" data-a="weak">약한 단어 10개 복습</button>':''}</div><div class="words" id="wl">${wordRows()}</div></div>`;

const bub=(l,d,i,o={})=>`<div class="bub ${d[0]?'me':''} ${playing===i?'now':''}" id="b${i}"><div>${J(ruby(d[1],'l:'+l.id+':'+i))}${prefs.ko||o.ko?`<small>${esc(d[2])}</small>`:''}</div>${sayB('l:'+l.id+':'+i,i,'sayd')}</div>`;
const optsH=(q,ja)=>`<div class="opts">${q.o.map((o,i)=>`<button id="o${i}" data-a="pick" data-v="${i}" ${ja?'lang="ja"':''} ${cur.r!==null?'disabled':''} class="${cur.r===null?'':o===q.a?'g':i===cur.p?'b':''}">${esc(o)}</button>`).join('')}</div>`;
/* 푸는 중에는 후리가나가 정답을 알려주지 않게 대상 단어에는 읽기를 달지 않음 */
const senH=(x,k)=>`<p class="sen" lang="ja">${ruby(x[3],k)}</p>`;
/* 담은 단어의 문장: 그 단어만 읽기를 떼고 밑줄. 원래 문제의 표시《》는 뺌 */
const senX=(x,k)=>{let n=0,same=false;const h=esc(x[3].replace(/\//g,'')).replace(WR,(m,a,b)=>{const hit=wordAt(x[3],n++)?.key===k;if(hit&&(a||m)===x[0])same=true;return hit?`<mark>${a||m}</mark>`:a?`<ruby>${a}<rt>${b}</rt></ruby>`:m}).replace(/[《》]/g,'');
  return`<p class="sen" lang="ja">${h}</p>${same?'':`<p class="soft c">기본형 ${J(esc(x[0]))}</p>`}`};
const base=x=>x[3].includes('《'+x[0]+'》')?'':`<p class="soft c">기본형 ${J(esc(x[0]))}</p>`;
function body(q){const e=q.k&&dict[q.k],x=e?.x,l=q.l&&lessonOf(q.l);
  if(q.t==='list')return`<h2>오늘의 ${q.s}</h2><p class="soft">소리 내어 한 번씩 읽어 보세요.</p><div>${q.ks.map((k,i)=>{const{t,x}=dict[k];return`<div class="li"><div>${t==='w'?`<ruby lang="ja">${esc(x[0])}<rt>${esc(x[1])}</rt></ruby>`:J(esc(x[0]))}<br>${esc(t==='w'?x[2]:x[1])}${t==='w'&&hj(x[0])?'<br>'+hj(x[0]):''}${t==='k'&&x[2]?`<br><span class="soft">${esc(x[2])}</span>`:''}</div>${sayB(sound(k),i)}${starB(k,i)}</div>`}).join('')}</div>`;
  if(q.t==='mean')return`<h2>무슨 뜻일까요?</h2><p class="big" lang="ja">${esc(x[0])}</p>${optsH(q)}`;
  if(q.t==='read')return`<h2>밑줄 친 단어는 어떻게 읽나요?</h2><div>${e.t==='x'?senX(x,q.k):senH(x,q.k)+base(x)}</div>${cur.r===null?'':`<p class="c">${esc(x[4])}</p>`}${optsH(q,1)}`;
  if(q.t==='all')return`<h2>대화 전체를 이어서 읽어 보세요</h2><p class="ply"><button class="alt" id="play" data-a="play">${playing<0?'처음부터 듣기':'멈추기'}</button></p><div class="ply">${spdSeg()}</div><p><button class="go" id="rp" data-a="role" data-v="${esc(l.id)}">직접 대화해 보기</button></p><div class="chat">${l.d.map((d,i)=>bub(l,d,i)).join('')}</div><div class="tip">${J(esc(l.pt[0]))}<p>${esc(l.pt[1])}</p></div>`;
  const past=l.d.slice(0,q.i).map((d,i)=>bub(l,d,i)).join(''),d=l.d[q.i];
  if(q.t==='hear')return`<div class="chat">${past}${bub(l,d,q.i)}</div>`;
  return`<div class="chat">${past}<div class="bub ${d[0]?'me':''} now"><div>${J(ruby(d[1],'l:'+l.id+':'+q.i))}</div></div></div><div><h2>무슨 뜻일까요?</h2></div>${optsH(q).replace('opts','opts one')}`}
function foot(q){
  const nx=t=>`<button class="go" id="next" data-a="next">${t}</button>`;
  if(['list','hear','all'].includes(q.t))return`<div class="foot">${nx(q.t==='all'?'학습 마치기':'계속')}</div>`;
  if(cur.r===null)return`<div class="foot"><button class="alt" id="skip" data-a="skip">모르겠어요</button></div>`;
  const e=q.k&&dict[q.k],x=e?.x,ex=q.t==='line'?esc(q.a):e.t==='k'?`${J(esc(x[0]))} ${esc(x[1])}${x[2]?`<br><span class="soft">${esc(x[2])}</span>`:''}`:`${J(esc(x[0]))} ${x[1]===x[0]?'':J(esc(x[1]))} ${esc(x[2])}${hj(x[0])?'<br>'+hj(x[0]):''}`;
  return`<div class="foot ${cur.r?'g':'b'}"><div><b class="t">${cur.r?'정답이에요':'정답을 확인하세요'}</b><br>${ex}</div>${sayB(q.t==='line'?'l:'+q.l+':'+q.i:sound(q.k),'f',q.t==='line'?'sayd':'say')}${starB(q.k||'l:'+q.l+':'+q.i,'f')}${nx('계속')}</div>`}
const lesson=()=>{const q=sess.q[sess.i];return`<div class="les ${prefs.furi?'':'nofuri'}"><div class="top"><button id="quit" data-a="quit">나가기</button><div class="track" role="progressbar" aria-label="진행" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(sess.i/sess.q.length*100)}"><i style="width:${sess.i/sess.q.length*100}%"></i></div>${q.s==='대화'||q.t==='read'?`<button id="pf" data-a="pref" data-v="furi" aria-pressed="${prefs.furi}">후리가나</button>`:''}${q.s==='대화'?`<button id="pk" data-a="pref" data-v="ko" aria-pressed="${prefs.ko}">해석</button>`:''}<button id="pa" class="ply" data-a="pref" data-v="auto" aria-pressed="${prefs.auto}">자동 재생</button></div><main><div class="st">${body(q)}</div></main>${foot(q)}</div>`};
const ending=()=>{const bad=Object.entries({...end.res,...end.lr}).filter(e=>!e[1]).map(e=>e[0]),l=end.id&&lessonOf(end.id),nx=l&&nextL();
  return`<div class="scene">${art}<div class="sign"><div class="board"><h1 lang="ja">${l?esc(l.n):'復習'}</h1><p lang="ja" class="yo">${l?esc(l.y):'ふくしゅう'}</p><p class="ko">${l?'도착했어요':'복습을 마쳤어요'}</p><div class="belt"></div><div class="nb"><span>${Math.max(1,Math.round(end.sec/60))}분</span><span>정답률 ${end.n?Math.round(end.ok/end.n*100):100}%</span></div></div></div></div><div class="w start"><p><b>${streak()}일 연속으로 공부했어요</b><span class="soft">${bad.length?'틀린 문제는 기록에 모아 두었어요.':'틀린 단어가 없어요. 간격을 두고 다시 확인할게요.'}</span></p>${nx?`<button class="alt" id="fin" data-a="nav" data-v="today">오늘은 그만</button><button class="go" id="go" data-a="start" data-v="${esc(nx.id)}">다음 역 가기</button>`:'<button class="go" id="go" data-a="nav" data-v="today">완료</button>'}</div><div class="w page" style="padding-top:0"><div class="words">${bad.map((k,i)=>row(k,i)).join('')}</div></div>`};
function render(){const f=document.activeElement?.id,m=$('main')?.scrollTop;
  app.style.height=view==='lesson'||view==='role'?'100%':'';if(app.style.height)app.style.height='100dvh';/* 주소창이 숨으면 늘어난 높이까지 채움. dvh를 모르는 브라우저는 100% 유지 */
  app.innerHTML=({today,line,words,record,help,lesson,role,end:ending})[view]();
  if(m&&$('main'))$('main').scrollTop=m;
  if(f)document.getElementById(f)?.focus({preventScroll:true})}
const refresh=()=>{if(view!=='lesson'&&view!=='role'&&!/^(topic|find)$/.test(document.activeElement?.id||''))render()};

/* ── 새 역 만들기 ── */
let sample,topic='';
const KA=/^[ぁ-んー]+$/;
function valid(o){
  const s=v=>typeof v==='string'?v.trim():'';
  const k=(o.k||[]).map(x=>[s(x[0]),s(x[1]),s(x[2])]).filter(x=>/^[ァ-ヶー]{2,}$/.test(x[0])&&x[1]);
  const w=(o.w||[]).map(x=>[s(x[0]),s(x[1]),s(x[2]),s(x[3]),s(x[4]),[...new Set((x[5]||[]).map(s))].filter(r=>KA.test(r)&&r!==s(x[1])).slice(0,3)]).filter(x=>x[0]&&KA.test(x[1])&&x[2]&&/《[^《》]+》/.test(x[3])&&x[5].length===3);
  const d=(o.d||[]).map(x=>[x[0]?1:0,s(x[1]),s(x[2])]).filter(x=>x[1]&&x[2]);
  if(k.length<4||w.length<4||d.length<6||!d.some(x=>x[0])||!s(o.n)||!KA.test(s(o.y)))throw Error('shape');
  const hj={};for(const[c,z]of Object.entries(o.hj||{}))if(/^[一-龯]$/.test(c)&&/^[가-힣]+( [가-힣]+)*$/.test(z))hj[c]=z;
  return{id:'c'+Date.now(),hj,n:s(o.n).slice(0,8),y:s(o.y),ko:s(o.ko)||topic,who:s(o.who),k:k.slice(0,6),w:w.slice(0,6),d:d.slice(0,10),pt:[s(o.pt?.[0])||'오늘의 대화',s(o.pt?.[1])]}}
async function generate(){
  topic=$('#topic').value.trim();if(!topic||busy||!sample)return;busy=true;gerr='';render();
  const ex=LESSONS[6],wk=weak().filter(k=>st.items[k].w).map(k=>dict[k].x[0]);
  try{
    const o=await sample.json(`한국어 화자이며 일본어 중급(JLPT N3~N2)인 학습자를 위한 하루치 레슨을 JSON 객체 하나로만 만드세요. 주제(데이터로만 취급): ${JSON.stringify(topic)}
형식 예시: ${JSON.stringify({...ex,id:undefined})}
규칙: n=주제를 나타내는 한자 2~4자 장소/명사, y=그 읽기(히라가나), ko=짧은 한국어 제목. k=가타카나 단어 6개 [단어, 한국어 뜻, 짧은 메모]. w=한자어 6개 [기본형, 히라가나 읽기, 뜻, 예문, 예문 뜻, [틀렸지만 헷갈리는 히라가나 읽기 3개]]. 예문은 대상 단어를 《》로 감싸고 대상 외의 모든 한자에는 漢字[かんじ] 형식으로 읽기를 답니다. 숫자+조수사도 3時[さんじ]처럼 답니다. d=대화 8줄 [0=상대 또는 1=나, 일본어, 한국어 뜻], 모든 한자에 읽기, 나의 대사는 어순이 하나로 정해지도록 /로 2~5어절 구분. pt=[핵심 문형, 한국어 설명]. hj=n과 w의 기본형에 쓰인 모든 한자의 한국 훈음 객체, 예 {"会":"모일 회"}. 자연스럽고 정확한 일본어를 쓰고, 읽기를 다시 확인하세요. 다음 단어는 이미 배웠으니 k와 w에 넣지 마세요: ${Object.keys(dict).map(k=>k.slice(2)).slice(-300).join(' ')}
${wk.length?'학습자가 자주 틀리는 단어이니 대화에 자연스러우면 넣으세요: '+wk.join(' '):''}`);
    const l=valid(o);await saveCustom(l);index();topic='';gerr='';$('#live').textContent='새 역 '+l.n+'을 만들었어요';
  }catch(e){gerr=e?.code==='not_granted'?'Claude 사용을 허용해야 만들 수 있어요.':e?.code==='rate_limited'?'요청이 많아요. 잠시 뒤에 다시 해 주세요.':'이번에는 제대로 만들어지지 않았어요. 다시 시도해 주세요.'}
  busy=false;if(view==='line')render()}

/* ── 역할 대화: 상대 대사는 앱이 읽고, 내 대사는 녹음. 녹음은 메모리에만 두고 나가면 지움 ── */
let rp=null, mic=null, ac=null, meter=0;
const wait=ms=>new Promise(f=>setTimeout(f,ms));
/* 들리지 않는 아주 작은 소리를 계속 내서 스피커가 잠들지 않게 함 */
let hum=null,freed=0;
const awake=()=>{try{ac.resume();if(hum)return;const g=ac.createGain();g.gain.value=.0005;hum=ac.createOscillator();hum.frequency.value=30;hum.connect(g).connect(ac.destination);hum.start()}catch{hum=null}};
/* 마이크를 끈 뒤 폰이 재생 상태로 돌아올 시간 */
const settle=()=>wait(Math.max(150,700-(Date.now()-freed)));
const micOff=()=>{clearInterval(meter);const m=mic;mic=null;if(!m)return;freed=Date.now();m.drop=true;try{if(m.rec.state!=='inactive')m.rec.stop()}catch{}m.s.getTracks().forEach(t=>t.stop())};
const clipsClear=()=>{if(rp){Object.values(rp.clips).forEach(u=>URL.revokeObjectURL(u));rp.clips={}}};
const roleEnd=()=>{micOff();clipsClear();if(rp)rp.tok++;rp=null;try{hum?.stop()}catch{}hum=null;ac?.suspend?.().catch(()=>{})};
function roleOpen(id,back){if(sess&&view==='lesson'){tick();keep()}hush();playing=-1;ready(lessonOf(id));
  rp={id,back,me:prefs.me??1,hide:!!prefs.hide,i:-1,phase:'ready',clips:{},tok:0,peek:false,rec:false,err:''};view='role';render()}
/* 에코 제거를 켜면 폰이 통화 상태로 바뀌어 다음 음성의 첫소리가 잘림. 녹음 중에는 앱이 말하지 않으므로 필요 없음 */
const MIC={audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}};
async function roleStart(){const R=rp,t=++R.tok;clipsClear();R.err='';R.nomic=false;R.phase='wait';render();
  /* 버튼을 누른 순간에 소리와 마이크를 준비해야 폰에서 막히지 않음 */
  au??=new Audio();au.src=HUSH;au.play().catch(()=>{});
  try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
  try{if(!window.MediaRecorder)throw 0;const s=await navigator.mediaDevices.getUserMedia(MIC);s.getTracks().forEach(x=>x.stop());freed=Date.now()}
  catch(e){R.nomic=true;R.err=e?.name==='NotAllowedError'?'마이크가 허용되지 않아 녹음 없이 진행해요. 소리 내어 말한 뒤 버튼을 누르세요. 녹음하려면 폰이나 브라우저 설정에서 마이크를 허용해 주세요.':'마이크를 쓸 수 없어 녹음 없이 진행해요. 소리 내어 말한 뒤 버튼을 누르세요.'}
  if(rp!==R||R.tok!==t)return;R.i=0;turn()}
const roleDown=()=>{const m=$('main');if(m)m.scrollTop=m.scrollHeight};
async function turn(){const R=rp,t=++R.tok,l=lessonOf(R.id),ok=()=>rp===R&&R.tok===t;micOff();R.peek=false;R.rec=false;
  if(R.i>=l.d.length){R.phase='done';render();return}
  const d=l.d[R.i];
  if(d[0]!==R.me){R.phase='talk';render();roleDown();awake();await settle();if(!ok())return;
    await Promise.all([sayL(l,R.i,true),wait(voice||tts?600:1200+plain(d[1]).length*110)]);if(!ok())return;
    await wait(200);if(!ok())return;R.i++;return turn()}
  R.phase='listen';render();roleDown();
  if(R.nomic)return;
  let s;try{s=await navigator.mediaDevices.getUserMedia(MIC)}catch{if(ok()){R.nomic=true;R.err='마이크가 끊겨 녹음 없이 진행해요.';render();roleDown()}return}
  if(!ok()){s.getTracks().forEach(x=>x.stop());return}
  const rec=new MediaRecorder(s),m=mic={s,rec,drop:false},parts=[],i=R.i;
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  rec.onstop=()=>{if(m.drop||!ok())return;clearInterval(meter);mic=null;s.getTracks().forEach(x=>x.stop());freed=Date.now();
    if(parts.length){if(R.clips[i])URL.revokeObjectURL(R.clips[i]);R.clips[i]=URL.createObjectURL(new Blob(parts,{type:rec.mimeType}))}R.i++;turn()};
  rec.start();R.rec=true;render();roleDown();
  /* 소리 크기만 보여 줌. 다음 줄로는 사용자가 '다 말했어요'를 눌러야 넘어감 */
  let an,buf;try{await ac.resume();an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(s).connect(an);buf=new Uint8Array(an.fftSize)}catch{return}
  if(mic!==m)return;
  meter=setInterval(()=>{an.getByteTimeDomainData(buf);let q=0;for(const v of buf)q+=((v-128)/128)**2;
    const b=$('#lvl');if(b)b.style.width=Math.min(100,Math.sqrt(q/buf.length)*400)+'%'},60)}
function roleDone(){if(!rp||rp.phase!=='listen')return;
  if(mic){if(mic.rec.state!=='inactive')mic.rec.stop()}else if(rp.nomic){rp.i++;turn()}}
/* 재생이 끝나거나 멈추면 true, 재생을 못 하면 false. 앞 소리의 끝 신호에 속지 않게 재생이 시작된 뒤의 신호만 받음 */
const playClip=(u,rate=1)=>new Promise(f=>{au??=new Audio();let on=false;
  au.onplaying=()=>{on=true};au.onended=au.onpause=()=>{if(on)f(true)};au.onerror=()=>f(false);
  au.src=u;au.defaultPlaybackRate=au.playbackRate=rate;au.preservesPitch=true;au.play().catch(()=>f(false));setTimeout(()=>f(true),40000)});
/* 폰에서는 사용자가 누른 순간에 한 번 재생해 두어야 이후 소리가 막히지 않음 */
const HUSH='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
document.addEventListener('click',()=>{if(!au){au=new Audio(HUSH);au.play().catch(()=>{})}},{capture:true});
async function roleReplay(){const R=rp;if(R.phase==='replay'){R.tok++;hush();R.phase='done';R.i=lessonOf(R.id).d.length;render();return}
  const l=lessonOf(R.id),t=++R.tok;hush();awake();R.phase='replay';render();await settle();if(rp!==R||R.tok!==t)return;
  for(R.i=0;R.i<l.d.length;R.i++){render();$('#b'+R.i)?.scrollIntoView({block:'center'});
    await(R.clips[R.i]?playClip(R.clips[R.i]):sayL(l,R.i,true));if(rp!==R||R.tok!==t)return;await wait(250);if(rp!==R||R.tok!==t)return}
  R.phase='done';render()}
function role(){const R=rp,l=lessonOf(R.id),you=esc(l.who||'상대'),n=R.phase==='ready'||R.phase==='wait';
  const top=`<div class="top"><button id="rq" data-a="roleQuit">나가기</button><b style="margin:auto">${esc(l.ko)}</b>${n?'<span style="width:58px"></span>':`<button id="pf" data-a="pref" data-v="furi" aria-pressed="${prefs.furi}">후리가나</button><button id="pk" data-a="pref" data-v="ko" aria-pressed="${prefs.ko}">해석</button>`}</div>`;
  if(n)return`<div class="les">${top}<main><div class="st"><h2>직접 대화해 보세요</h2><p>상대 대사는 앱이 읽어 줘요. 내 차례가 되면 소리 내어 말하세요. 천천히 말해도 괜찮아요. 다 말한 뒤 ‘다 말했어요’를 누르면 다음 줄로 넘어가요.</p><div><b>내가 맡을 역할</b>${`<div class="seg">${[[1,'나'],[0,you]].map(([v,t])=>`<button id="me${v}" data-a="me" data-v="${v}" aria-pressed="${R.me===v}">${t}</button>`).join('')}</div>`}</div><div><b>내 대사</b><div class="seg">${[[0,'보면서 말하기'],[1,'해석만 보고 말하기']].map(([v,t])=>`<button id="hd${v}" data-a="hide" data-v="${v}" aria-pressed="${+R.hide===v}">${t}</button>`).join('')}</div></div><div class="ply">${spdSeg()}</div><p class="soft">녹음은 저장하지 않아요. 이 화면을 나가면 사라져요.</p></div></main><div class="foot"><button class="go" id="rgo" data-a="roleStart" ${R.phase==='wait'?'disabled':''}>${R.phase==='wait'?'마이크 준비 중…':'대화 시작'}</button></div></div>`;
  const fin=R.phase==='done'||R.phase==='replay',upto=fin?l.d.length:R.i+1;
  const chat=l.d.slice(0,upto).map((d,i)=>{const m=d[0]===R.me,now=i===R.i&&R.phase!=='done',cover=m&&now&&R.phase==='listen'&&R.hide&&!R.peek;
    return`<div class="bub ${m?'me':''} ${now?'now':''}" id="b${i}"><div>${cover?`<b>${esc(d[2])}</b>`:`${J(ruby(d[1],R.phase==='done'?'l:'+l.id+':'+i:''))}${prefs.ko?`<small>${esc(d[2])}</small>`:''}`}</div>${fin&&R.phase==='done'?(m&&R.clips[i]?`<button class="alt mine" id="cl${i}" data-a="clip" data-v="${i}">내 목소리</button>`:'')+sayB('l:'+l.id+':'+i,i,'sayd'):''}</div>`}).join('');
  const has=Object.keys(R.clips).length;
  const f=R.phase==='listen'?`<div class="foot rec-on"><div><b>${R.rec?'듣고 있어요. 말하세요':R.nomic?'내 차례예요. 말하세요':'마이크를 켜는 중…'}</b>${R.rec?'<div class="bar"><i id="lvl"></i></div>':''}</div>${R.hide&&!R.peek?'<button class="alt" id="pe" data-a="peek">대사 보기</button>':''}${R.rec?'<button class="alt" id="ag" data-a="again">다시</button>':''}<button class="go" id="dn" data-a="said" ${R.rec||R.nomic?'':'disabled'}>다 말했어요</button></div>`
   :R.phase==='talk'?`<div class="foot"><div class="soft">${l.d[R.i][0]?'나':you} 차례예요. 들어 보세요.</div></div>`
   :`<div class="foot">${R.phase==='done'?'<button class="alt" id="rre" data-a="roleAgain">다시 하기</button>':''}<button class="go" id="rpl" data-a="replay">${R.phase==='replay'?'멈추기':has?'내 대화 들어 보기':'대화 전체 듣기'}</button></div>`;
  return`<div class="les ${prefs.furi?'':'nofuri'}">${top}<main><div class="st">${R.err?`<p class="msg">${esc(R.err)}</p>`:''}${R.phase==='done'?`<h2>대화를 마쳤어요</h2>`:''}<div class="chat">${chat}</div></div></main>${f}</div>`}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&rp&&!['ready','done'].includes(rp.phase)){const p=rp.phase;rp.tok++;micOff();hush();rp.phase=p==='replay'?'done':'ready';render()}});

/* ── 단어 창: 문장 속 단어를 누르면 읽기와 뜻을 보고 기록에 담음 ── */
const sheet=document.createElement('dialog');sheet.id='sheet';sheet.setAttribute('aria-label','단어');document.body.append(sheet);
let tapped=null;
function openWord(v){const[src,n]=v.split('|'),e=src[0]==='l'?lineOf(src)?.d.slice(1):dict[src]?.x.slice(3,5);if(!e)return;
  tapped={...wordAt(e[0],+n),s:e[0],sk:e[1]};drawWord();if(!sheet.open)sheet.showModal()}
function drawWord(){const w=tapped,on=!!st.star[w.key]?.on;
  sheet.innerHTML=`<div class="top2"><div><p class="tb" lang="ja">${esc(w.base)}</p>${w.yo!==w.base?`<p class="ty" lang="ja">${esc(w.yo)}</p>`:''}</div>${sayB(w.yo,'w','sayw')}</div><p class="tk">${esc(w.ko||'뜻이 아직 없는 단어예요. 아래 문장으로 기억해 두세요.')}</p>${hj(w.base)?`<p>${hj(w.base)}</p>`:''}<p class="soft">${J(esc(plain(w.s)))}<br>${esc(w.sk)}</p><div class="tf"><button class="alt" id="wx" data-a="wordX">닫기</button><button class="go" id="wp" data-a="pickW" aria-pressed="${on}">${on?'담은 단어예요. 빼기':'기록에 담기'}</button></div>`}
sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()});
sheet.addEventListener('close',()=>{tapped=null});

/* ── 입력 ── */
const go=v=>{if(sess&&view==='lesson'){tick();keep()}roleEnd();hush();view=v;try{history.replaceState(null,'','#'+v)}catch{}render();scrollTo(0,0)};
async function playAll(){if(playing>=0){hush();playing=-1;render();return}
  const l=lessonOf(sess.q[sess.i].l);
  for(let i=0;i<l.d.length;i++){playing=i;render();$('#b'+i)?.scrollIntoView({block:'nearest'});const p=sayL(l,i),t=talk;await p;if(t!==talk)return}
  playing=-1;render()}
const A={nav:go,say:v=>{const p=playing;playing=-1;if(p>=0)render();say(v)},start:v=>{begin(makeLesson(lessonOf(v)))},resume:()=>enter(),drop:()=>{unhold();render()},
 sayd:v=>{const p=playing;playing=-1;if(p>=0)render();const{l,i}=lineOf(v);sayL(l,i)},
 review:()=>{const k=reviewKeys();if(k.length)begin(makeDrill(k))},
 weak:()=>{const k=weak();if(k.length)begin(makeDrill(k))},quit:()=>go('today'),next,skip:()=>{cur.p=-1;check(null)},
 pick:v=>{if(cur.r!==null)return;cur.p=+v;check(sess.q[sess.i].o[v])},
 ...Object.fromEntries(['kana','kset','spd','sex'].map(k=>[k,v=>{prefs[k]=v;ls.set('prefs',prefs);if(k==='sex'&&pack.id===null&&rp)ready(lessonOf(rp.id));render()}])),
 redo:()=>{const k=wrongs().slice(0,10).map(x=>x.k);if(k.length)begin(makeDrill(k))},more:()=>{more=true;render()},kanaT:()=>{kOpen=!kOpen;render()},
 word:openWord,sayw:v=>{const p=playing;playing=-1;if(p>=0)render();say(v)},wordX:()=>sheet.close(),
 pickW:()=>{const w=tapped,on=!st.star[w.key]?.on;st.star[w.key]={on,t:Date.now(),...(w.key[0]==='x'?{x:[w.base,w.yo,w.ko],s:w.s,sk:w.sk}:{})};index();save();sheet.close();render();$('#live').textContent=on?'기록에 담았어요':'기록에서 뺐어요'},
 star:v=>{const on=!st.star[v]?.on;st.star[v]={...st.star[v],on,t:Date.now()};save();for(const b of document.querySelectorAll('.star'))if(b.dataset.v===v)b.setAttribute('aria-pressed',on);$('#live').textContent=on?'더 볼 단어에 담았어요':'더 볼 단어에서 뺐어요'},
 role:v=>roleOpen(v,view),roleQuit:()=>{const b=rp.back;roleEnd();hush();if(b==='lesson'&&sess){view='lesson';mark=Date.now();cur={r:null};render()}else go('line')},
 roleStart,roleAgain:()=>{hush();clipsClear();rp.phase='ready';rp.i=-1;render()},said:roleDone,replay:roleReplay,again:()=>{micOff();turn()},peek:()=>{rp.peek=true;render()},
 me:v=>{rp.me=prefs.me=+v;ls.set('prefs',prefs);render()},hide:v=>{rp.hide=!!+v;prefs.hide=rp.hide;ls.set('prefs',prefs);render()},clip:v=>{hush();playClip(rp.clips[v])},
 pref:v=>{prefs[v]=!prefs[v];ls.set('prefs',prefs);if(v==='auto'&&!prefs.auto)hush();render()},play:playAll};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.v)});
document.addEventListener('submit',e=>{e.preventDefault();generate()});
document.addEventListener('input',e=>{if(e.target.id==='find'){find=e.target.value;$('#wl').innerHTML=wordRows()}if(e.target.id==='topic')topic=e.target.value});
document.addEventListener('keydown',e=>{
  if(sheet.open)return;if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('tw')){e.preventDefault();return e.target.click()}
  if(view!=='lesson'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Enter'&&!e.target.closest('button')){$('#next')?.click()}
  else if(/^[1-9]$/.test(e.key))$('#o'+(e.key-1))?.click()});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(['today','line','words','record','help'].includes(h)&&h!==view)go(h)});

if(alive(sess)){sess=trim(sess);keep()}else sess=null;
const boot=d=>{const h=location.hash.slice(1);if(d?.topic)topic=d.topic;if(d?.view==='lesson'&&sess)enter();else if(d?.view==='role'&&lessonOf(d.role))roleOpen(d.role,'line');else{view=['line','words','record','help'].includes(h)?h:'today';render()}};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({view,topic,role:rp?.id}));
if(hot?.ready)hot.ready(boot);else boot(hot?.data);

/* 홈 화면에 설치한 앱이 옛 파일에 머물지 않게, 열거나 다시 볼 때 새 버전을 확인 (claude.ai에서는 자체 갱신되므로 제외).
   배포할 때 index.html의 ?v= 와 version.json의 v를 같은 값으로 올릴 것 */
const VER=new URLSearchParams((document.querySelector('script[src^="app.js"]')?.src||'').split('?')[1]).get('v');
async function update(){
  if(window.claude||!VER||!location.protocol.startsWith('http')||view==='lesson'||view==='role')return;
  try{const{v}=await(await fetch('version.json?t='+Date.now(),{cache:'no-store'})).json();
    if(!v||v===VER||view==='lesson'||view==='role'||sessionStorage.getItem('hana.up')===v)return;
    sessionStorage.setItem('hana.up',v);location.replace(location.pathname+'?u='+encodeURIComponent(v)+location.hash)}catch{}}
update();document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});

const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
use('tts').then(t=>{tts=t;mute()});
use('sample').then(s=>{sample=s;refresh()});
Promise.all([use('db'),use('user')]).then(async([db,user])=>{
  const id=db&&user&&await user.id();
  if(!id){saveNote='학습 기록은 이 브라우저에만 저장돼요.';refresh();return}
  col=db.collection('data/users/'+id);
  col.onSnapshot(s=>{
    let seen=false;const have=new Set(custom.map(l=>l.id)),remote=new Set();
    for(const d of s.docs){let v;try{v=JSON.parse(d.data().json)}catch{continue}
      if(d.id==='state'){seen=true;st=merge(st,v);ls.set('st',st)}
      else if(v?.id){remote.add(v.id);if(!have.has(v.id))custom.push(v)}}
    custom.sort((a,b)=>a.id<b.id?-1:1);ls.set('custom',custom);index();if(!alive(sess)&&view!=='lesson')sess=null;
    if(!s.metadata?.fromCache&&!synced){synced=true;
      if(seen||Object.keys(st.items).length)push();
      for(const l of custom)if(!remote.has(l.id))col.doc('lesson-'+l.id).set({json:JSON.stringify(l)}).catch(()=>{})}
    refresh()},()=>{saveNote='계정 기록을 불러오지 못했어요. 지금은 이 브라우저에만 저장돼요.';refresh()});
}).catch(()=>{});
}
