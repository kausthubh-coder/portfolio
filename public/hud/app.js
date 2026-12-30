// Turns scrolling into beats: one beat per 90% of a screen (65% on a touchscreen, where a flick has to reach the next one), with the stage pinned the whole way.
const story=$('#story'),lines=$('#lines');lines.innerHTML=B.map(b=>({...b,h:tap(b.h),p:tap(b.p),r:b.r?tap(b.r):'',x:b.x&&tap(b.x)})).map((b,i)=>`<div class="b" data-i="${i}"><h2>${b.h}</h2><div class="tell"><div class="p">${b.p}</div>${b.r}</div>${b.x?`<div class="x">${b.x}</div>`:''}</div>`).join('')
const starts=B.map((b,i)=>b.c?i:-1).filter(i=>i>=0),slug=c=>c.toLowerCase().replace(/ /g,'-');$('#nav').innerHTML='<a href="#video" data-to="-1"><span>Video</span></a>'+starts.map(i=>`<a href="#${slug(B[i].c)}" data-to="${i}"><span>${B[i].c}</span></a>`).join('')
// On a touchscreen one flick is one beat: these are the places the page stops.
story.insertAdjacentHTML('beforeend','<i class="snap"></i>'.repeat(B.length))
const LONG=touch?.65:.9;let gap=0,wide=0,now=-1,caps=[],inside=false,seen=''
// How much room each beat's words need, with the longest answer it can show. On phones the picture gets everything that's left.
// Beats that share a scene share a height, so the scene doesn't move between them.
function measure(){const es=$$('.b',lines),res=$$('[data-long]',lines),was=res.map(r=>r.textContent);res.forEach(r=>r.textContent=tap(r.dataset.long));const h=es.map(e=>Math.ceil(e.lastElementChild.getBoundingClientRect().bottom-e.getBoundingClientRect().top));res.forEach((r,i)=>r.textContent=was[i])
const c=getComputedStyle($('#cap')),pad=parseFloat(c.paddingTop)+parseFloat(c.paddingBottom),side=$('#side').offsetHeight;if(innerWidth>=760)caps=h.map(()=>Math.max(...h,side)+pad);else caps=h.map((x,i)=>{if(B[i].s!=='photo'){for(let j=i;j>=0&&B[j].s===B[i].s;j--)x=Math.max(x,h[j]);for(let j=i;j<B.length&&B[j].s===B[i].s;j++)x=Math.max(x,h[j])}return x+pad+side+parseFloat(c.rowGap)})}
// The words, the pictures and the ending share one column: as wide as the whole photo is.
const room=i=>{$('#pin').style.setProperty('--cap',caps[i]+'px');if(!small())document.documentElement.style.setProperty('--col',Math.round(Math.min(innerWidth-64,Math.max((innerHeight-66-caps[i])*1.6,720)))+'px');else document.documentElement.style.removeProperty('--col')}
const top0=()=>story.offsetTop,y=i=>top0()+i*gap
// The video sits above the first beat, at -1.
function go(i,quick){i=Math.min(Math.max(i,-1),B.length-1);scrollTo({top:i<0?0:y(i),behavior:quick||calm.matches||Math.abs(i-now)>1?'instant':'smooth'})}
function show(i){if(i===now)return;const b=B[i],from=now<0?null:now,old=from!=null&&B[from];now=S.i=i;room(i);$$('.b',lines).forEach((e,j)=>e.classList.toggle('on',j===i));if(old&&old.s!==b.s&&S[old.s].hide)S[old.s].hide()
S[b.s].show(b,i,from);$$('.scene').forEach(e=>e.classList.toggle('on',e.dataset.s===b.s));
if(from!=null)$('#said').textContent=b.h+' '+$(`.b[data-i="${i}"] .p`).textContent}
const read=()=>{document.documentElement.classList.toggle('steps',scrollY<y(B.length-1)-2);inside=scrollY>top0()-innerHeight/2;show(Math.min(Math.max(Math.floor((scrollY-top0())/gap+.35),0),B.length-1));mark()}
function mark(){const i=inside?now:-1;if(seen===i)return;seen=i;$('#nav').style.setProperty('--at',(i+1)/B.length);const c=i<0?-1:starts.filter(s=>s<=i).pop();$$('#nav a').forEach(a=>{a.toggleAttribute('aria-current',+a.dataset.to===c);a.classList.toggle('past',+a.dataset.to<c)})}
// A phone's address bar changes the height while you scroll, so beats are only measured again when the width changes.
function size(){measure();if(innerWidth!==wide||Math.abs(innerHeight-gap/LONG)>160){const keep=now;wide=innerWidth;gap=innerHeight*LONG;story.style.height=(B.length-1)*gap+innerHeight+'px';$$('.snap').forEach((e,i)=>e.style.top=i*gap+'px');if(inside&&scrollY<y(B.length-1)+gap*.5)scrollTo({top:y(keep),behavior:'instant'})}if(now>=0){room(now);S[B[now].s].size()}}
const jump=()=>{const i=starts.find(i=>'#'+slug(B[i].c)===location.hash);if(i!=null)go(i,1);else if(location.hash==='#use')go(B.length-1,1)}
S.next=()=>go(now+1);size();jump();read();addEventListener('resize',size);document.fonts.ready.then(size);addEventListener('scroll',read,{passive:true});addEventListener('hashchange',jump)
document.addEventListener('click',e=>{const a=e.target.closest('#nav a,[data-go],#next,#back,#show');if(!a)return;if(a.dataset.to){e.preventDefault();history.replaceState(null,'',a.hash);go(+a.dataset.to,1)}else if(a.dataset.go)go(+a.dataset.go);else if(a.id==='back')go(now-1);else if(a.id==='show')S.showMe();else if(a.id==='next'&&now<B.length-1)go(now+1);else $('#end').scrollIntoView({behavior:calm.matches?'auto':'smooth'})})
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||e.target.matches('input,video,[role=slider]')||scrollY>y(B.length-1)+gap*.3)return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();go(inside?now+d:d-1)}})
// One big play button first, then the browser's own controls. It stops when you scroll on to the story.
const film=$('#video video'),play=$('#play');film.controls=false;play.addEventListener('click',()=>film.play().catch(()=>{}));film.addEventListener('play',()=>{if(play.hidden)return;play.hidden=film.controls=true;film.focus({preventScroll:true})})
new IntersectionObserver(([e])=>{if(e.intersectionRatio<.3&&!film.paused&&document.pictureInPictureElement!==film&&!film.webkitDisplayingFullscreen)film.pause()},{threshold:.3}).observe(film)
const RUNURL=location.protocol==='file:'?'../hud-run/HUD-run.html':location.pathname.startsWith('/story')?'/redesign':'/hud/run';$$('[data-run]').forEach(a=>a.href=RUNURL)
// If you came from the portfolio, the way back is a real back, so it opens where you left it.
$$('a[href="/"]').forEach(a=>a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const from=window.navigation?.activation?.from?.url,u=from&&new URL(from);if(u&&u.origin===location.origin&&u.pathname==='/'&&navigation.canGoBack){e.preventDefault();history.back()}}))
// The picture grows into the redesign, but only if it's on screen when you leave or come back.
const morph=()=>{const s=small()&&$('.phone img')||$('.board'),r=s.getBoundingClientRect();$$('.board,.phone img').forEach(e=>e.style.viewTransitionName='none');if(B[now].k==='ask'&&inside&&r.bottom>80&&r.top<innerHeight)s.style.viewTransitionName='hud-run'};addEventListener('pageswap',morph);addEventListener('pagereveal',morph)
