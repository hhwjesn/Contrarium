"use strict";
(() => {
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const range=(p,a,b)=>clamp((p-a)/(b-a));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const root=document.documentElement;
const sections=$$(".scene");
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const viewport=()=>window.innerHeight;
let scheduled=false;
function resize(){const w=document.documentElement.clientWidth,h=viewport(),s=Math.min(w/1440,h/800); root.style.setProperty("--scale",s);root.style.setProperty("--cx",(w-1440*s)/2+"px");root.style.setProperty("--cy",(h-800*s)/2+"px");root.style.setProperty("--vh",h+"px");sections.forEach(el=>{el.style.height=h*(1+Number(el.dataset.length))+"px"});requestRender();}
function progress(el){return clamp(-el.getBoundingClientRect().top/Math.max(1,el.offsetHeight-viewport()));}
function jump(el,p){window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top+(el.offsetHeight-viewport())*p,behavior:reduced?"auto":"smooth"});}
let opened=false,press=null,skipClick=false;
const handle=$("#handle"),blinds=$("#blinds");
function setBlinds(open){opened=open;handle.setAttribute("aria-expanded",String(open));blinds.style.transform=open?"scaleY(.055)":"none";}
handle.addEventListener("pointerdown",e=>{if(e.button!==0)return;press={id:e.pointerId,y:e.clientY,done:false};handle.setPointerCapture?.(e.pointerId)});
handle.addEventListener("pointermove",e=>{if(!press||press.id!==e.pointerId)return;if(e.clientY-press.y>22&&!press.done){setBlinds(true);press.done=true;}});
handle.addEventListener("pointerup",e=>{if(press?.id===e.pointerId){skipClick=press.done;press=null;}});
handle.addEventListener("pointercancel",()=>{press=null;skipClick=false;});
handle.addEventListener("click",()=>{if(skipClick){skipClick=false;return;}setBlinds(!opened)});
const intro=$("#intro"),phrases=$$(".intro-lines p"),introDots=$$(".intro-progress i");
const chars=phrases.map(p=>{const val=p.textContent.trim();p.setAttribute("aria-label",val);p.textContent="";const arr=[];val.split(" ").forEach((word,i)=>{if(i)p.append(" ");const wrap=document.createElement("span");wrap.className="word";wrap.setAttribute("aria-hidden","true");for(const ch of Array.from(word)){const mask=document.createElement("span"),letter=document.createElement("span");mask.className="letter-mask";letter.className="letter";letter.textContent=ch;mask.append(letter);wrap.append(mask);arr.push(letter);}p.append(wrap);});return arr;});
function renderIntro(p){
  let active=0,local=0,phase="hold";
  if(p<.19){active=0;}else if(p<.30){active=0;local=range(p,.19,.30);phase="out";}
  else if(p<.42){active=1;local=range(p,.30,.42);phase="in";}
  else if(p<.55){active=1;}else if(p<.66){active=1;local=range(p,.55,.66);phase="out";}
  else if(p<.79){active=2;local=range(p,.66,.79);phase="in";}else active=2;
  for(let i=0;i<phrases.length;i++){
    const current=i===active;phrases[i].style.visibility=current?"visible":"hidden";
    introDots[i].classList.toggle("active",current);
    if(!current)continue;
    chars[i].forEach((letter,j)=>{
      const offset=j/Math.max(1,chars[i].length-1)*.52;const t=ease(clamp((local-offset)/.48)); 
      const y=reduced||phase==="hold"?0:phase==="in"?mix(115,0,t):mix(0,-115,t);
      letter.style.transform="translateY("+y+"%)";
    });
  }
}
const office=$("#office"),room=$(".office-art"),monitor=$("#monitor"),screen=$(".screen");
const scrambles=$$(".scramble").map(p=>{const original=p.textContent;const real=document.createElement("span"),fake=document.createElement("span");real.className="scramble-original";real.textContent=original;fake.className="scramble-animated";fake.setAttribute("aria-hidden","true");p.replaceChildren(real,fake);return{p,original,fake}});
const alphabet="АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩ0123456789";
function scrambled(value,t){let out="",n=Math.floor(value.length*clamp(t)*1.13),step=Math.floor(t*75);for(let i=0;i<value.length;i++){const ch=value[i];if(i<n||/\s|[.,—?!:]/.test(ch))out+=ch;else if(i<n+16)out+=alphabet[(i*113+step*17+i*step*3)%alphabet.length];else out+=" ";}return out;}
function renderOffice(p){
  const z=ease(range(p,0,.49)),cross=ease(range(p,.30,.49));
  room.style.transform="translateY("+(-124*z)+"px) scale("+mix(1,11.1,z)+")";
  room.style.opacity=String(1-cross);room.style.visibility=cross===1?"hidden":"visible";
  monitor.style.visibility=cross>0?"visible":"hidden";monitor.style.opacity=String(cross);monitor.style.transform="scale("+mix(.66,1,cross)+")";
  const t=range(p,.49,.93);screen.classList.toggle("scrambling",t<1&&!reduced);
  scrambles.forEach((s,i)=>{let v=range(t,i*.43,i*.43+.57);s.p.classList.toggle("active",t<1&&v>0&&v<1);s.fake.textContent=t>=1||reduced?"":scrambled(s.original,v)});
}
const caseData=[["198","Неопознанные объекты в небе"],["204","Необычные атмосферные явления"],["216","Загадки архивных записей"],["231","Неизвестные сигналы"],["242","Истории тайных обществ"],["257","Необъяснимые наблюдения"],["260","Городские легенды"],["271","Потерянные свидетельства"],["282","Неразгаданные шифры"]];
const motifs=[
'<ellipse cx="225" cy="125" rx="150" ry="66"/><ellipse cx="225" cy="125" rx="114" ry="44"/><circle cx="225" cy="125" r="18"/><path d="M75 125H375M225 33V221"/>',
'<path d="M35 165Q80 52 140 144T250 133T410 120M35 180Q95 74 160 160T275 151T410 140M35 197Q100 96 165 176T290 167T410 158"/><circle cx="334" cy="72" r="30"/>',
'<rect x="134" y="37" width="182" height="184"/><path d="M162 78H289M162 96H289M162 114H270M162 159H289M162 177H253M162 195H285"/><path d="M35 125H112M339 125H415"/>',
'<path d="M30 130H90L105 94L128 194L150 57L177 167L195 108L220 130H258L280 69L310 177L333 119L365 130H420"/><circle cx="225" cy="130" r="96" stroke-dasharray="3 7"/>',
'<circle cx="225" cy="130" r="97"/><path d="M225 45L318 201H132Z"/><circle cx="225" cy="142" r="24"/><path d="M124 130H326"/>',
'<circle cx="225" cy="130" r="90"/><circle cx="225" cy="130" r="50"/><path d="M225 13V246M108 130H342M145 50L305 211M305 50L145 211"/>',
'<path d="M100 217V105H166V217M166 217V60H229V217M229 217V122H290V217M290 217V85H350V217M70 217H380"/><circle cx="310" cy="48" r="20"/>',
'<rect x="125" y="44" width="200" height="172"/><path d="M148 188L191 125L219 147L271 92L304 188ZM148 64H303"/><circle cx="173" cy="92" r="15"/>',
'<path d="M125 68H325V192H125Z M145 91H305M145 111H305M145 131H305M145 151H305M145 171H305" stroke-dasharray="12 7"/><path d="M225 36V220"/>'];
const cards=$("#cards"),cases=$("#cases");
caseData.forEach(([num,title],i)=>{if(i%3===0){const row=document.createElement("div");row.className="cards-row";cards.append(row)}const article=document.createElement("article");article.className="case-card";article.innerHTML='<div class="case-cover" aria-hidden="true"><svg viewBox="0 0 450 255" fill="none" stroke="currentColor" stroke-width="1.25">'+motifs[i]+'</svg></div><div class="case-copy"><small>Дело №'+num+'</small><h3>'+title+'</h3></div>';cards.lastElementChild.append(article);});
const caseButtons=$$(".case-nav button");caseButtons.forEach((btn,i)=>btn.addEventListener("click",()=>jump(cases,i/2)));
function renderCases(p){const v=range(p,.04,.96);cards.style.transform="translateY("+(-1044*v)+"px)";caseButtons.forEach((btn,i)=>btn.classList.toggle("active",i===Math.round(v*2)))}
const evidence=$("#danger"),drawer=$("#drawer"),mainPaper=$("#paper-main"),paperCopy=$(".paper-copy"),note=$("#note-trigger"),p2=$("#paper-two"),p3=$("#paper-three"),tapes=$("#tapes");
const tapeData=[[-13,344,-1],[17,180,1],[-45,330,-1],[-17,76,1]];
const tapeEls=tapeData.map(([angle,top,dir])=>{const el=document.createElement("div");el.className="tape";el.style.top=top+"px";el.innerHTML=Array(7).fill("<span>ОПАСНОСТЬ</span>").join("");tapes.append(el);return{el,angle,dir}});
note.addEventListener("click",()=>jump(evidence,.49));
function renderEvidence(p){
  const t=ease(range(p,0,.21));tapeEls.forEach(({el,angle,dir},i)=>{el.style.transform="translate("+dir*t*(1680+i*80)+"px,"+(i%2===0?1:-1)*t*410+"px) rotate("+angle+"deg)";el.style.visibility=t>=1?"hidden":"visible"});
  const lift=ease(range(p,.33,.51));drawer.style.opacity=String(ease(range(p,.025,.17))*(1-lift));drawer.style.transform="scale("+mix(1,1.08,lift)+")";drawer.style.visibility=lift>=1?"hidden":"visible";
  note.disabled=p<.20||p>.33;
  mainPaper.style.opacity=String(ease(range(p,.025,.17)));mainPaper.style.left=mix(522,470,lift)+"px";mainPaper.style.top=mix(153,82,lift)+"px";mainPaper.style.width=mix(467,500,lift)+"px";mainPaper.style.height=mix(149,600,lift)+"px";mainPaper.style.background="linear-gradient(165deg,#7450ad,#4e609e)";$(".note-art").style.opacity=String(1-lift);paperCopy.style.opacity=String(ease(range(lift,.42,1)));
  function stack(el,start,end,dx,rot){const v=ease(range(p,start,end));el.style.visibility=v===0?"hidden":"visible";el.style.transform="translate("+dx*v+"px,"+mix(900,0,v)+"px) rotate("+rot*v+"deg)";el.style.opacity=String(v>0?1:0);}
  stack(p2,.56,.73,-28,-5);stack(p3,.77,.94,36,5);
}
const folderData=[
 ["Разрозненность информации","Всё в одном месте","Собирайте статьи, архивные записи, ссылки и собственные заметки по темам. Возвращайтесь к ним без поисков по десяткам чатов.","Структурированный архив","#a3c5bf"],
 ["Трудно сравнивать версии","Сопоставляйте гипотезы","Смотрите разные объяснения одного события рядом: аргументы, противоречия и источники. Отделяйте факты от догадок.","Сравнение версий","#8aa9a5"],
 ["Сложно найти качественный разбор","Находите нужное быстрее","Поиск и тематические подборки помогают выбирать содержательные материалы с понятными ссылками на источники.","Поиск и навигация","#7c92b1"],
 ["Нет своего пространства","Ведите личное исследование","Сохраняйте находки, создавайте подборки и записывайте собственные версии. Ваша работа не растворяется в ленте.","Личный архив","#aa8bbd"],
 ["Информационный шум","Общайтесь по существу","При желании обсуждайте гипотезы с заинтересованными людьми. Общение дополняет исследование, а не заменяет его.","Тематические обсуждения","#b2c5bd"]
];
const archive=$("#archive"),shelf=$("#folder-shelf"),folderEls=[];
folderData.forEach(([pain,title,desc,solution,color],i)=>{
 const f=document.createElement("button");f.className="folder";f.setAttribute("aria-label",pain);f.style.setProperty("--folder-height",[399,420,386,411,374][i]+"px");
 f.innerHTML='<div class="folder-spine"><svg viewBox="0 0 148 420" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="spine'+i+'" x1="0" x2="1"><stop stop-color="#343c3a"/><stop offset=".07" stop-color="'+color+'"/><stop offset=".89" stop-color="'+color+'"/><stop offset="1" stop-color="#33423d"/></linearGradient></defs><path d="M1 22H30V1H102V22H147V419H1Z" fill="url(#spine'+i+')" stroke="#252b29"/><path d="M12 30V394M136 30V394" stroke="#384c46" stroke-opacity=".5"/><rect x="15" y="41" width="118" height="31" fill="#d0dfd9" stroke="#61746c"/><circle cx="74" cy="365" r="13" fill="#34413b" stroke="#d4e5e0" stroke-width="2"/></svg><span>'+pain+'</span><span class="folder-number">0'+(i+1)+'</span></div><div class="folder-detail"><div class="tag">Contrarium / '+pain+'</div><h3>'+title+'</h3><p>'+desc+'</p><div class="solution">'+solution+'</div></div>';
 f.addEventListener("click",()=>jump(archive,i/4));shelf.append(f);folderEls.push(f);
});
let activeFolder=0;$("#folder-prev").addEventListener("click",()=>jump(archive,Math.max(0,activeFolder-1)/4));$("#folder-next").addEventListener("click",()=>jump(archive,Math.min(4,activeFolder+1)/4));
function renderArchive(p){
 const pos=p*4,index=Math.round(pos);activeFolder=index;$("#folder-count").textContent=String(index+1).padStart(2,"0")+" / 05";
 folderEls.forEach((f,i)=>{const openness=ease(clamp(1-Math.abs(i-pos)));f.style.setProperty("--folder-width",148+openness*560+"px");const detail=$(".folder-detail",f);detail.style.opacity=String(ease(range(openness,.2,.9)));detail.style.transform="scaleX("+mix(.8,1,openness)+")";f.setAttribute("aria-expanded",String(i===index));});
}
const timelines=[[intro,renderIntro],[office,renderOffice],[cases,renderCases],[evidence,renderEvidence],[archive,renderArchive]];const last=new Map();function render(){scheduled=false;for(const [el,fn] of timelines){const p=progress(el);if(last.get(el)!==p){fn(p);last.set(el,p)}}}
function requestRender(){if(!scheduled){scheduled=true;requestAnimationFrame(render)}}
window.addEventListener("scroll",requestRender,{passive:true});window.addEventListener("resize",resize,{passive:true});resize();
const dialog=$("#email-dialog"),form=$("#email-form"),status=$(".form-status",form);
$$("[data-subscribe]").forEach(b=>b.addEventListener("click",()=>{status.textContent="";dialog.showModal();$("#email").focus()}));$(".close",dialog).addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
form.addEventListener("submit",async e=>{e.preventDefault();const endpoint=window.CONTRARIUM_FORM_ENDPOINT;const submit=$("button[type=submit]",form);if(!endpoint||!/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(endpoint)){status.textContent="Это предварительная версия. Приём email ещё не подключён — адрес не отправлен.";return;}if(location.protocol==="file:"){status.textContent="Для отправки откройте сайт через HTTP или HTTPS.";return;}submit.disabled=true;status.textContent="Отправляем…";try{const result=await fetch(endpoint,{method:"POST",body:new FormData(form),headers:{Accept:"application/json"}});if(!result.ok)throw Error("submit");status.textContent="Спасибо! Заявка отправлена.";form.reset()}catch{status.textContent="Не удалось отправить. Попробуйте ещё раз позже."}finally{submit.disabled=false}});
$$(".faq details").forEach(d=>d.addEventListener("toggle",()=>{if(d.open)$$(".faq details").filter(x=>x!==d).forEach(x=>x.open=false)}));
})();
