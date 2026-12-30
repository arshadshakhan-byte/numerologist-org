import { resultCard } from '/result-card.js';
import { lifePath, localDateValue, nameNumbers, personalDay, personalMonth, personalYear, reduceNumber as redP } from '/numerology-math.js';

const M={1:["The Initiator","You begin things. Independence is your strength, and learning to ask for help is your growth."],2:["The Peacemaker","You read rooms and hold people together. Your gift is partnership; your task is trusting your own voice."],3:["The Communicator","Expression comes naturally to you. You lift others when you stay focused and finish what you start."],4:["The Builder","You make things last. Discipline and reliability are your edge, flexibility is your lesson."],5:["The Explorer","You need change and freedom. Your skill is adapting; your challenge is committing to one thing long enough to deepen it."],6:["The Caregiver","People lean on you, and you carry it well. Your work is caring for yourself with the same attention."],7:["The Seeker","You look beneath the surface. Solitude recharges you, and sharing what you find makes it matter."],8:["The Achiever","You are drawn to results, authority, and money. Your growth is in using power fairly and resting without guilt."],9:["The Humanist","You think big and feel widely. You are here to give, and to learn when to let things end."],11:["The Illuminator","A master number. You are intuitive and inspiring, and your nerves need as much care as your ideas."],22:["The Master Builder","A master number. You can turn large visions into real structures, if you accept the pressure that comes with them."],33:["The Master Teacher","A master number. You heal through service, and you have to guard against giving more than you have."]};
const dob=document.getElementById('dob');
const reading=document.getElementById('reading');
const steps=document.getElementById('steps');
const today=document.getElementById('today');
const share=document.getElementById('share');
const saveCard=document.getElementById('save-card');
const shareStatus=document.getElementById('share-status');
const readingSupport=document.getElementById('reading-support');
const traits=document.getElementById('traits');
const TR={1:['Independent','Driven','Original'],2:['Diplomatic','Intuitive','Patient'],3:['Expressive','Joyful','Creative'],4:['Steady','Practical','Loyal'],5:['Adventurous','Adaptable','Curious'],6:['Nurturing','Responsible','Warm'],7:['Reflective','Analytical','Spiritual'],8:['Ambitious','Capable','Strategic'],9:['Compassionate','Generous','Wise'],11:['Intuitive','Inspiring','Sensitive'],22:['Visionary','Disciplined','Grounded'],33:['Devoted','Healing','Selfless']};
const birthDates=document.querySelectorAll('input[type=date]');
const refreshDateLimits=()=>birthDates.forEach(input=>{input.max=localDateValue(new Date())});
refreshDateLimits();
let lifeResult=null;
function life(){
 refreshDateLimits();
 shareStatus.textContent='';
 if(!dob.validity.valid){
  lifeResult=null; share.hidden=true; saveCard.hidden=true; readingSupport.hidden=true; today.hidden=true; steps.textContent='';
  document.getElementById('num').textContent='–'; document.getElementById('num-title').textContent='Your number'; traits.hidden=true; traits.replaceChildren();
  document.getElementById('tr').replaceChildren(); hl(0);
  reading.textContent='Enter a valid birth date that is not in the future.';
  document.dispatchEvent(new CustomEvent('life-path:change'));
  return;
 }
 const {year:y,month:m,day:d,parts:[a,b,c],total:s,number:r}=lifePath(dob.value);
 lifeResult=r; share.hidden=false; saveCard.hidden=false; readingSupport.hidden=false; today.hidden=false;
 roll(r);trace(dob.value);daily(m,d);
 const t=M[r];
 steps.setAttribute('aria-label',`Month ${m} → ${a} · Day ${d} → ${b} · Year ${y} → ${c}. ${a} + ${b} + ${c} = ${s}${s!==r?' → '+r:''}`);
 steps.innerHTML=`<span class="step-chip"><small>Month</small>${m} → <b>${a}</b></span><span class="step-op" aria-hidden="true">+</span><span class="step-chip"><small>Day</small>${d} → <b>${b}</b></span><span class="step-op" aria-hidden="true">+</span><span class="step-chip"><small>Year</small>${y} → <b>${c}</b></span><span class="step-op" aria-hidden="true">=</span><span class="step-chip step-total"><small>Total</small>${s!==r?`${s} → <b>${r}</b>`:`<b>${s}</b>`}</span>`;
 document.getElementById('num-title').textContent=t[0];
 traits.replaceChildren(...TR[r].map(word=>{const li=document.createElement('li');li.textContent=word;return li}));traits.hidden=false;
 reading.innerHTML=`<b>${r} · ${t[0]}</b>${t[1]}`;
 document.dispatchEvent(new CustomEvent('life-path:change',{detail:{number:r}}));
}
function name(){
 const input=document.getElementById('nm');
 const {expression,soulUrge,personality}=nameNumbers(input.value);
 const out=(id,number)=>document.getElementById(id).textContent=number||'–';
 out('ex',expression);out('su',soulUrge);out('pe',personality);
 document.getElementById('name-status').textContent=input.value.trim()&&!expression?'No letters from A to Z found. Try a Latin-alphabet spelling.':'';
}
document.getElementById('go').onclick=life;
document.getElementById('try-example').onclick=()=>{dob.value='1990-07-14';life();dob.focus()};
dob.onchange=life;
dob.addEventListener('keydown',event=>{if(event.key==='Enter')life()});
document.getElementById('nm').oninput=name;
const atlasPrompts=[
 'What could you start before you feel completely ready?',
 'Where could listening change the outcome of a conversation?',
 'What idea have you kept to yourself that you’d enjoy sharing?',
 'Which small routine would make the rest of your week easier?',
 'Where would a small change give you more room to breathe?',
 'What kind of care are you good at giving but reluctant to receive?',
 'What question would you sit with if you didn’t need an answer yet?',
 'Where could you use your influence to make more room for someone else?',
 'What are you holding on to that has already served its purpose?',
 'When has a quiet hunch helped you notice something important?',
 'What is the smallest concrete step toward an idea that feels too big?',
 'How can you help someone without taking on what isn’t yours to carry?'
];
const atlasButtons=document.getElementById('atlas-buttons');
const atlasReading=document.querySelector('.atlas-reading');
Object.keys(M).forEach((number,index)=>{
 const button=document.createElement('button');
 button.type='button'; button.textContent=number; button.setAttribute('aria-pressed',String(index===0));
 button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return;
  Array.from(atlasButtons.children).forEach(choice=>choice.setAttribute('aria-pressed',String(choice===button)));
  const [title,text]=M[number];
  document.getElementById('atlas-number').textContent=number;
  document.getElementById('atlas-label').textContent=`Number ${number}`;
  document.getElementById('atlas-title').textContent=title;
  document.getElementById('atlas-text').textContent=text;
  document.getElementById('atlas-prompt').textContent=atlasPrompts[index];
  atlasReading.classList.remove('is-new'); void atlasReading.offsetWidth; atlasReading.classList.add('is-new');
 };
 atlasButtons.append(button);
});
const ring=document.getElementById('ring');
const ang=n=>(n-1)*Math.PI*2/9-Math.PI/2,pt=(n,r)=>[(Math.cos(ang(n))*r).toFixed(1),(Math.sin(ang(n))*r).toFixed(1)];
let rh='<defs><radialGradient id="orb-glow"><stop offset="0" stop-color="#6b4528"/><stop offset=".7" stop-color="#3a281b"/><stop offset="1" stop-color="#2b1e16" stop-opacity="0"/></radialGradient></defs><circle r="146" fill="url(#orb-glow)"/>';
rh+='<g class="orb-ticks"><circle r="140" fill="none" stroke="#d6b26a" stroke-opacity=".45"/>';
for(let i=0;i<72;i++){const a=i*Math.PI/36,l=i%8===0?126:133;rh+=`<line x1="${(Math.cos(a)*l).toFixed(1)}" y1="${(Math.sin(a)*l).toFixed(1)}" x2="${(Math.cos(a)*140).toFixed(1)}" y2="${(Math.sin(a)*140).toFixed(1)}" stroke="#d6b26a" stroke-opacity="${i%8===0?.7:.3}"/>`}
rh+='</g><circle r="122" fill="none" stroke="#d6b26a" stroke-opacity=".35" stroke-dasharray="2 6"/><circle r="90" fill="none" stroke="#d6b26a" stroke-opacity=".2"/>';
rh+=`<polygon class="orb-star" points="${[1,5,9,4,8,3,7,2,6].map(n=>pt(n,88).join(',')).join(' ')}" fill="none" stroke="#d6b26a" stroke-opacity=".16"/>`;
rh+='<circle id="orb-mark" r="19" fill="#d6b26a" fill-opacity=".16" stroke="#f1c78d" stroke-width="1.2" opacity="0"/>';
for(let n=1;n<=9;n++){const [x,y]=pt(n,107);rh+=`<text data-n="${n}" x="${x}" y="${y}">${n}</text>`}
ring.innerHTML=rh+'<g id="tr"></g><circle r="64" fill="#2b1e16" fill-opacity=".86" stroke="#dfb477" stroke-opacity=".75"/><circle r="58" fill="none" stroke="#dfb477" stroke-opacity=".25"/>';
const hl=r=>{const base=redP(r),mark=document.getElementById('orb-mark');ring.querySelectorAll('text').forEach(t=>t.classList.toggle('on',+t.dataset.n===base));if(base>=1&&base<=9){const [x,y]=pt(base,107);mark.setAttribute('cx',x);mark.setAttribute('cy',y);mark.setAttribute('opacity','1')}else mark.setAttribute('opacity','0')};
function roll(number){
 const numeral=document.getElementById('num');
 numeral.textContent=number; hl(number);
 numeral.classList.remove('pop'); void numeral.offsetWidth; numeral.classList.add('pop');
}
const wheelFigure=document.querySelector('.hero-figure');
if('IntersectionObserver' in window){
 const wheelObserver=new IntersectionObserver(([entry])=>{
  wheelFigure.classList.toggle('wheel-offscreen',!entry.isIntersecting);
 });
 wheelObserver.observe(wheelFigure);

 const engraving=document.querySelector('.footer-engraving svg');
 const engravingThreshold=.25;
 const engravingObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting) engraving.classList.remove('is-in-view');
  else if(entry.intersectionRatio>=engravingThreshold) engraving.classList.add('is-in-view');
 },{threshold:[0,engravingThreshold]});
 engravingObserver.observe(engraving);

 const signature=document.querySelector('.founder-signature svg');
 const signatureObserver=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){signature.classList.add('is-signed');signatureObserver.disconnect();}
 },{threshold:.6});
 signature.classList.add('is-unsigned');
 signatureObserver.observe(signature);
}
document.querySelectorAll('.tool').forEach(t=>t.addEventListener('pointermove',e=>{const r=t.getBoundingClientRect();t.style.setProperty('--mx',e.clientX-r.left+'px');t.style.setProperty('--my',e.clientY-r.top+'px')}));
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.add('in');observer.unobserve(entry.target)}
 }),{threshold:.1});
 document.querySelectorAll('section h2,section .sub,.tool,.plan,.card').forEach((element,index)=>{
  element.classList.add('rv'); element.style.transitionDelay=(index%3)*65+'ms'; observer.observe(element);
 });
 // Lists that arrive item by item. Items entering together are staggered within their own list.
 const staggerSteps=new Map([['.signature-cards',150],['.life-reveals',110],['.stone-shelf',75],['.history-timeline',240],['.journey-steps',240],['.founder-opening',140],['.journey-name',140],['.journey-now',140],['.now-numbers',55]]);
 const staggerObserver=new IntersectionObserver(entries=>{
  const placed=new Map();
  entries.filter(entry=>entry.isIntersecting).forEach(({target})=>{
   const list=target.parentElement,position=placed.get(list)??0;
   placed.set(list,position+1);
   target.style.setProperty('--arrive-delay',position*Number(list.dataset.stagger)+'ms');
   target.classList.replace('arrive-wait','arrive');
   staggerObserver.unobserve(target);
  });
 },{rootMargin:'0px 0px -10% 0px'});
 staggerSteps.forEach((step,selector)=>{
  const list=document.querySelector(selector);
  list.dataset.stagger=step;
  [...list.children].forEach(item=>{item.classList.add('arrive-wait');staggerObserver.observe(item)});
 });
}
const giftAmounts=document.querySelectorAll('#amts button');
let selectedGift=document.querySelector('#amts [aria-pressed="true"]');
const giftForm=document.getElementById('gift-form');
const customGift=document.getElementById('gift-custom');
const giftFormatter=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0});
const isCustomGift=()=>customGift.value!==''||customGift.validity.badInput;
const giftAmount=()=>isCustomGift()?customGift.valueAsNumber:Number(selectedGift.dataset.amount);
const updateGift=()=>{
 giftAmounts.forEach(option=>option.setAttribute('aria-pressed',String(!isCustomGift()&&option===selectedGift)));
 document.getElementById('gift-cta-label').textContent=customGift.validity.valid
  ?`Give ${giftFormatter.format(giftAmount())} with PayPal`:'Continue to PayPal';
};
giftAmounts.forEach(option=>option.addEventListener('click',()=>{
 selectedGift=option;
 customGift.value='';
 updateGift();
}));
customGift.addEventListener('input',updateGift);
giftForm.addEventListener('submit',event=>{
 event.preventDefault();
 if(!giftForm.reportValidity())return;
 const query=new URLSearchParams({cmd:'_donations',business:PP,item_name:'Numerologist.org donation',currency_code:'USD',amount:giftAmount().toFixed(2),no_note:1});
 location.assign(`https://www.paypal.com/cgi-bin/webscr?${query}`);
});
const PP='arshadsha.khan@gmail.com';
updateGift();
giftForm.hidden=false;
saveCard.onclick=async()=>{
 if(lifeResult===null)return;
 const number=lifeResult;
 try{
  const url=URL.createObjectURL(await resultCard(number,M[number][0],TR[number]));
  Object.assign(document.createElement('a'),{href:url,download:`life-path-${number}.png`}).click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  shareStatus.textContent='Image created. It shows your number, not your birth date.';
 }catch{shareStatus.textContent='Couldn’t create the image in this browser.'}
};
share.onclick=async()=>{
 if(lifeResult===null)return;
 const text=`My Life Path number is ${lifeResult}. Find yours:`;
 const url='https://numerologist.org/life-path-number/#calculator';
 try{
  if(navigator.share){await navigator.share({title:'Numerologist.org',text,url})}
  else{await navigator.clipboard.writeText(`${text} ${url}`);shareStatus.textContent='Link copied.'}
 }catch(error){if(error.name!=='AbortError')shareStatus.textContent='Sharing isn’t available in this browser.'}
};
const TD=['What are you ready to begin?','Where could you listen a little longer?','What idea would you enjoy sharing?','What small task would make tomorrow easier?','What could you try in a different way?','Who could use a little support?','What question deserves a little quiet?','Where could you spend your attention more deliberately?','What can you finish or stop carrying?'];
function daily(m,d){const t=new Date(),py=personalYear(m,d,t.getFullYear()),pm=personalMonth(py,t.getMonth()+1),pd=personalDay(pm,t.getDate());today.textContent=`Personal Year ${py} · Personal Month ${pm} · Personal Day ${pd}. ${TD[pd-1]}`}
function trace(v){const g=document.getElementById('tr'),d=v.replace(/\D/g,'').split('').filter(x=>x!=='0'),P=d.map(n=>{const a=(n-1)*Math.PI*2/9-Math.PI/2;return[Math.cos(a)*107,Math.sin(a)*107]});
g.innerHTML=`<polyline class="tl" pathLength="1" fill="none" stroke="#d6b26a" stroke-width="1.2" stroke-linejoin="round" points="${P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>`+P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="#d6b26a"/>`).join('')}
const GR={1:0,5:0,7:0,2:1,4:1,8:1,3:2,6:2,9:2};
const matchResult=document.getElementById('mres');
const matchMeter=document.getElementById('mt');
function cmp(){refreshDateLimits();const lp=id=>{const input=document.getElementById(id);return input.validity.valid?lifePath(input.value).number:0};
const a=lp('d1'),b=lp('d2');if(!a||!b){matchResult.textContent='Enter two valid birth dates that are not in the future.';matchMeter.style.transform='scaleX(0)';return}
const k=[GR[redP(a)],GR[redP(b)]].sort().join();
const R={'0,0':[82,'You share a rhythm and tend to want similar things. Watch for sameness.'],'1,1':[82,'You share a rhythm and tend to want similar things. Watch for sameness.'],'2,2':[82,'You share a rhythm and tend to want similar things. Watch for sameness.'],'0,1':[56,'Different paces: one of you wants freedom, the other wants stability. It works when each respects that.'],'0,2':[66,'Lively and warm together. Agree early on how much space each of you needs.'],'1,2':[70,'Steady meets expressive. One brings structure and the other brings warmth.']};
let [s,t]=R[k];if(a===b){s=88;t='The same number. You understand each other quickly, and may share the same blind spots.'}
matchResult.innerHTML=`<b>${a} and ${b}: ${s}% in tune</b>${t}`;
matchMeter.style.transform=`scaleX(${s/100})`;
showPair(a,b,s)}
const RN=['Free spirits','Builders','Heart-led'];
function showPair(a,b,s){
 const ga=GR[redP(a)],gb=GR[redP(b)],rings=document.getElementById('pair-rings');
 document.getElementById('pair-a').textContent=a;document.getElementById('pair-b').textContent=b;
 document.getElementById('pair-score').textContent=`${s}%`;
 document.getElementById('pair-caption').textContent=ga===gb?`Both ${RN[ga]}: a shared rhythm.`:`${RN[ga]} meet ${RN[gb]}: a pairing of contrasts.`;
 document.querySelectorAll('.rhythms li').forEach(li=>li.classList.toggle('on',Number(li.dataset.g)===ga||Number(li.dataset.g)===gb));
 rings.classList.remove('lit');void rings.offsetWidth;rings.classList.add('lit');
}
const tb=document.getElementById('tb'),pg=document.getElementById('pg');
const syncTopbar=()=>{
 const visible=scrollY>520;
 tb.classList.toggle('on',visible); tb.inert=!visible;
 pg.style.transform=`scaleX(${Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))})`;
};
addEventListener('scroll',syncTopbar,{passive:true});
syncTopbar();
document.getElementById('cmp').onclick=cmp;
document.getElementById('go').disabled=false;
document.getElementById('cmp').disabled=false;
document.querySelectorAll('#match input').forEach(input=>{
 input.addEventListener('change',()=>{
  matchResult.textContent='Press Compare to read these dates.'; matchMeter.style.transform='scaleX(0)';
 });
 input.addEventListener('keydown',event=>{if(event.key==='Enter')cmp()});
});
if(dob.value)life();
name();
