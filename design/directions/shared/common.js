/* Shared by the four previews: the switcher, the stamped-edge filter, sounds and small helpers. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=(d,o)=>d.toLocaleDateString('en-US',o);
const NUM=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const words=n=>NUM[n]??String(n);
(()=>{const here=location.pathname.split('/').pop();
const L=[['1-by-hand.html','By hand'],['2-typewriter.html','Typewriter'],['3-pressed.html','Pressed'],['4-lamplight.html','Lamplight']];
const solo='solo' in document.body.dataset;if(solo)document.documentElement.style.setProperty('--bar','0px');
document.body.insertAdjacentHTML('afterbegin',`${solo?'':`<nav class="switch" aria-label="Design directions">${L.map(([h,t],i)=>`<a href="${h}"${h===here?' aria-current="page"':''}>${i+1} ${t}</a>`).join('')}</nav>`}
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="stamp" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6"/></filter>
<filter id="torn" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".018 .022" numOctaves="4" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="17"/></filter>
<filter id="print"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="8" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/></filter></svg>`)})();
// Writes a heading on, and makes sure it is visible even if the animation never runs
const writeOn=el=>{el.classList.add('on');setTimeout(()=>el.classList.contains('on')&&el.classList.add('done'),2400)},writeOff=el=>el.classList.remove('on','done');
// Letters appear one by one, as if written
function ink(el,text,ms=24){el.classList.add('ink');el.setAttribute('aria-label',text);el.innerHTML=text.split(/(\s+)/).map(w=>/\s/.test(w)?w:`<b style="font-weight:inherit;white-space:nowrap" aria-hidden="true">${[...w].map(c=>`<span>${esc(c)}</span>`).join('')}</b>`).join('');$$('span',el).forEach((s,i)=>s.style.animationDelay=i*ms+'ms')}
// The app's own background sounds
const SOUNDS=[['rain','Rain','cloud-rain'],['ocean','Ocean','waves'],['fire','Fireplace','flame'],['cafe','Café','coffee'],['forest','Forest','trees']];
const sound={on:null,a:null,play(id){this.a?.pause();if(this.on===id){this.on=null}else{this.a=new Audio(`../sounds/${id}.mp3`);this.a.loop=true;this.a.volume=.5;this.a.play().catch(()=>{});this.on=id}document.dispatchEvent(new CustomEvent('sound',{detail:this.on}));$$('[data-sound]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sound===this.on))}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-sound]');if(b)sound.play(b.dataset.sound)});
// A reading timer: timer(el, onchange) keeps real time
function timer(show){let t0=0,acc=0,h;const sec=()=>Math.floor((acc+(t0?Date.now()-t0:0))/1000);const draw=()=>show(sec(),!!t0);draw();return{toggle(){if(t0){acc+=Date.now()-t0;t0=0;clearInterval(h)}else{t0=Date.now();h=setInterval(draw,1000)}draw()},reset(){acc=0;t0=0;clearInterval(h);draw()}}}
const clock=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
// Sample companion answers, built only from the sample shelf
function reply(q){const N=NOOK,five=N.finished.filter(b=>b.rating===5),b=N.reading[0];
if(/next/i.test(q))return`You gave ${words(five.length)} books five stars, and two of them, The Song of Achilles and Circe, are by the same author. Of the four waiting on your shelf, Babel and The Priory of the Orange Tree are both fantasy, like Circe. Babel is the shorter of the two.`;
if(/favorites/i.test(q))return`Several of your five-star books are labeled emotional or reflective, and they are not short: A Little Life runs to 720 pages. You seem happy to stay a long while with a book that moves you.`;
if(/set aside/i.test(q))return`You set Piranesi aside about a third of the way in. It is 245 pages, so there is not much left. It could be a good one for a quiet weekend.`;
if(/slump/i.test(q))return`Start small. Crying in H Mart is the shortest of the four books waiting for you, at 256 pages. One page tonight counts.`;
return`This preview answers only the four questions printed here. In the real app, your companion would answer this one.`}
const ASKS=['What should I read next from my shelf?','What do my favorites have in common?','Is anything I set aside worth another try?','Help me get out of a reading slump'];
