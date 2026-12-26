(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  let activeDialog = null;
  let previousFocus = null;
  const menu=$('.menu-toggle'), nav=$('#navigation');
  if(menu&&nav){
    menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true'; menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu');nav.classList.toggle('open',open);});
    nav.addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu');nav.classList.remove('open');});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu')}});
  }
  function show(dialog, trigger){
    if(!dialog || dialog.open)return;
    previousFocus=trigger||document.activeElement;
    activeDialog=dialog;
    document.body.classList.add('modal-open');
    dialog.showModal();
    const bookingFrame=$('.booking-frame',dialog);
    if(bookingFrame&&!bookingFrame.hasAttribute('src')) bookingFrame.src=bookingFrame.dataset.src;
    const scroll=$('.project-scroll',dialog);
    if(scroll) scroll.scrollTop=0;
    $('.close',dialog)?.focus({preventScroll:true});
  }
  function hide(dialog){
    if(!dialog?.open)return;
    $$('video',dialog).forEach(video=>video.pause());
    dialog.close();
  }
  $$('dialog').forEach(dialog=>{
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide(dialog);}});
    dialog.addEventListener('cancel',e=>{e.preventDefault();hide(dialog);});
    dialog.addEventListener('close',()=>{if(activeDialog===dialog){document.body.classList.remove('modal-open');activeDialog=null;previousFocus?.focus({preventScroll:true});}$$('video',dialog).forEach(video=>video.pause());if(dialog.id==='video-dialog'){const v=$('#portfolio-video');v.removeAttribute('src');v.load();}});
  });
  $$('[data-dialog]').forEach(button=>button.addEventListener('click',()=>show(document.getElementById(button.dataset.dialog),button)));
  $$('[data-close]').forEach(button=>button.addEventListener('click',()=>hide(button.closest('dialog'))));
  const videos={
    kimchi:{name:'Lisbon Kimchi — Promotional Animatic',file:'kimchi.mp4',poster:'kimchi.png'},
    space:{name:'Spaceship Cleaner',file:'space-cleaner.mp4',poster:'space-cleaner.png'},
    birthday:{name:'Best B-Day Gift',file:'birthday.mp4',poster:'birthday.png'}
  };
  $$('[data-video]').forEach(button=>button.addEventListener('click',()=>{
    const item=videos[button.dataset.video],video=$('#portfolio-video');
    $('#video-title').textContent=item.name;
    video.src='assets/portfolio/'+item.file;video.poster='assets/portfolio/'+item.poster;
    show($('#video-dialog'),button);video.play().catch(()=>{});
  }));
  // The actual video surface toggles playback; the native controls remain accessible.
  const npfhPlayer=$('.npfh-player');
  if(npfhPlayer){
    const video=$('video',npfhPlayer),surface=$('.npfh-surface',npfhPlayer);
    const sync=()=>{
      const playing=!video.paused&&!video.ended;
      npfhPlayer.classList.toggle('is-playing',playing);
      surface.setAttribute('aria-label',playing?'Pause animatic':'Play animatic');
      surface.setAttribute('aria-pressed',String(playing));
    };
    surface.addEventListener('click',()=>{
      if(video.paused||video.ended)video.play().catch(sync);
      else video.pause();
    });
    ['play','pause','ended','error'].forEach(event=>video.addEventListener(event,sync));
    sync();
  }
  // Three independent illustration layers, with eased pointer/scroll parallax.
  const hero=$('.hero'),art=$('.hero-art');
  if(hero&&art){
    const layers=$$('img',art),motion=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
    let x=0,y=0,tx=0,ty=0,raf=0;
    const clamp=n=>Math.max(-1,Math.min(1,n));
    function paint(){
      if(motion.matches){x=y=tx=ty=0;}
      else {x+=(tx-x)*.12;y+=(ty-y)*.12;}
      const width=art.clientWidth;
      layers.forEach((layer,i)=>{
        const depth=[.012,.025,.042][i]||.02;
        layer.style.transform=`translate3d(${(x*width*depth).toFixed(2)}px,${(y*width*depth*.7).toFixed(2)}px,0)`;
      });
      if(Math.abs(x-tx)+Math.abs(y-ty)>.002)raf=requestAnimationFrame(paint);
      else raf=0;
    }
    function target(a,b){tx=motion.matches?0:a;ty=motion.matches?0:b;if(!raf)raf=requestAnimationFrame(paint);}
    hero.addEventListener('pointermove',event=>{
      if(!fine.matches||motion.matches)return;
      const r=hero.getBoundingClientRect();
      target(clamp((event.clientX-r.left)/r.width*2-1),clamp((event.clientY-r.top)/r.height*2-1));
    },{passive:true});
    hero.addEventListener('pointerleave',()=>target(0,0));
    function scrollParallax(){
      if(fine.matches||motion.matches)return;
      const r=art.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight)return;
      target(0,clamp((innerHeight*.45-(r.top+r.height/2))/(innerHeight*.6))*.8);
    }
    addEventListener('scroll',scrollParallax,{passive:true});
    addEventListener('resize',()=>{if(fine.matches)target(0,0);else scrollParallax();},{passive:true});
    motion.addEventListener?.('change',()=>target(0,0));
    scrollParallax();
  }
  function cycle(current,step,total){return (current+step+total)%total}
  let sketch=0, flipping=false;
  const book=$('.book');
  function turnSketch(step){
    if(!book||flipping)return;
    const target=cycle(sketch,step,9);
    const [left,right]=target===3?[8,7]:[target*2+1,target*2+2];
    const url=n=>'assets/sketchbook/page-'+String(n).padStart(2,'0')+'.png';
    function update(){
      sketch=target;
      [['#left-page',left],['#right-page',right]].forEach(([id,n])=>{const el=$(id);el.src=url(n);el.alt='Sketchbook page '+n;});
      $('#sketch-count').textContent=(sketch+1)+' / 9';
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate){update();return}
    flipping=true;
    const from=$(step>0?'#right-page':'#left-page');
    const overlay=from.cloneNode();overlay.removeAttribute('id');overlay.setAttribute('aria-hidden','true');
    overlay.className='page-flip '+(step>0?'flip-next':'flip-prev');
    book.append(overlay);
    const targetPage=step>0?right:left;
    from.src=url(targetPage);
    const transform=step>0?'rotateY(-92deg)':'rotateY(92deg)';
    const flip=overlay.animate([{transform:'rotateY(0)'},{transform}],{duration:280,easing:'ease-in',fill:'forwards'});
    flip.finished.then(()=>{
      update();
      overlay.className='page-flip '+(step>0?'flip-prev':'flip-next');
      overlay.src=url(step>0?left:right);
      overlay.animate([{transform:step>0?'rotateY(92deg)':'rotateY(-92deg)'},{transform:'rotateY(0)'}],{duration:280,easing:'ease-out',fill:'forwards'}).finished.then(()=>{overlay.remove();flipping=false;});
    }).catch(()=>{overlay.remove();update();flipping=false;});
  }
  $$('[data-sketch]').forEach(button=>button.addEventListener('click',()=>turnSketch(Number(button.dataset.sketch))));
  book?.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turnSketch(e.key==='ArrowRight'?1:-1);}});
  let pointerX=null;
  book?.addEventListener('pointerdown',e=>{pointerX=e.clientX;});
  book?.addEventListener('pointerup',e=>{if(pointerX===null)return;const distance=e.clientX-pointerX;pointerX=null;if(Math.abs(distance)>45)turnSketch(distance<0?1:-1);});
  book?.addEventListener('pointercancel',()=>pointerX=null);
  // Six persistent cards, with three visible at rest. No cloning, source swaps,
  // or changing card heights during transitions.
  const deck=$('.about-deck'),aboutCards=deck?$$('.about-card',deck):[];
  let aboutIndex=0,aboutAnimating=false,queuedStep=0;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function renderAbout(index){
    aboutIndex=index;
    aboutCards.forEach((card,i)=>{
      const offset=cycle(i,-index,aboutCards.length);
      const position=offset===0?'current':offset===1?'next':offset===aboutCards.length-1?'previous':offset<=aboutCards.length/2?'far-right':'far-left';
      card.dataset.position=position;
      card.inert=position!=='current';
      if(position==='current')card.removeAttribute('aria-hidden');
      else card.setAttribute('aria-hidden','true');
    });
    $('#about-count').textContent=(index+1)+' / '+aboutCards.length;
  }
  function turnAbout(step){
    if(!deck||!aboutCards.length)return;
    if(aboutAnimating){queuedStep=step;return;}
    const next=cycle(aboutIndex,step,aboutCards.length);
    if(reduced()){renderAbout(next);return;}
    aboutAnimating=true;
    const incoming=aboutCards[next];
    const peek=parseFloat(getComputedStyle(deck).paddingRight)||32;
    const w=incoming.offsetWidth;
    // Uncover the incoming card from its exposed edge rather than abruptly
    // drawing it in front of the centre card at the start of the transition.
    const visible=Math.max(2,(peek-w*.03)/.94);
    const hidden=Math.max(0,w-visible);
    const initialClip=step>0
      ? 'inset(-32px -32px -32px '+hidden+'px)'
      : 'inset(-32px '+hidden+'px -32px -32px)';
    const duration=520;
    let reveal=null;
    if(incoming.animate){
      reveal=incoming.animate([
        {clipPath:initialClip},
        {clipPath:'inset(-32px -32px -32px -32px)'}
      ],{duration,easing:'cubic-bezier(.22,.72,.26,1)'});
    }
    renderAbout(next);
    const finish=()=>{
      aboutAnimating=false;
      const pending=queuedStep;
      queuedStep=0;
      if(pending)turnAbout(pending);
    };
    if(reveal)reveal.finished.then(finish,finish);
    else setTimeout(finish,duration);
  }
  if(deck)renderAbout(0);
  $$('[data-about]').forEach(button=>button.addEventListener('click',()=>turnAbout(Number(button.dataset.about))));
  deck?.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turnAbout(e.key==='ArrowRight'?1:-1);}});
  let aboutTouch=null;
  deck?.addEventListener('pointerdown',e=>{aboutTouch={x:e.clientX,y:e.clientY};});
  deck?.addEventListener('pointerup',e=>{
    if(!aboutTouch)return;
    const dx=e.clientX-aboutTouch.x,dy=e.clientY-aboutTouch.y;aboutTouch=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)turnAbout(dx<0?1:-1);
  });
  deck?.addEventListener('pointercancel',()=>aboutTouch=null);
  let cv=0;
  $$('[data-cv]').forEach(button=>button.addEventListener('click',()=>{cv=cycle(cv,Number(button.dataset.cv),2);$('#cv-image').src='assets/cv/page-'+(cv+1)+'.png';$('#cv-image').alt='Valeriia Kostenetska CV, page '+(cv+1);$('#cv-count').textContent=(cv+1)+' / 2';}));
  const contactForm=$('#contact-form');
  if(contactForm){
    const sendButton=$('button[type="submit"]',contactForm),status=$('.form-status',contactForm);
    let sending=false;
    const feedback=(message,state)=>{
      status.hidden=false;status.textContent=message;status.dataset.state=state;
    };
    contactForm.addEventListener('submit',async e=>{
      e.preventDefault();
      if(sending||!contactForm.reportValidity())return;
      if(location.protocol==='file:'){
        feedback('Please open the published website (or a local web server) to send a message.','error');
        return;
      }
      sending=true;
      sendButton.disabled=true;
      sendButton.textContent='Sending…';
      contactForm.setAttribute('aria-busy','true');
      feedback('Sending your message…','pending');
      const fields=Object.fromEntries(new FormData(contactForm));
      fields._url=location.href.split('#')[0];
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),20000);
      try{
        const response=await fetch(contactForm.dataset.ajaxAction,{
          method:'POST',
          headers:{'Content-Type':'application/json','Accept':'application/json'},
          body:JSON.stringify(fields),
          signal:controller.signal
        });
        const result=await response.json();
        const providerMessage=typeof result.message==='string'?result.message:'';
        if(/activat|confirm.{0,30}email|verif.{0,30}email/i.test(providerMessage)){
          feedback('The contact form is awaiting email activation. Please try again later or email me directly.','error');
        }else if(response.ok&&(result.success===true||result.success==='true')){
          contactForm.reset();
          feedback('Thank you! Your message has been submitted.','success');
        }else{
          feedback('Your message could not be submitted. Please try again or email me directly.','error');
        }
      }catch(error){
        feedback('We could not confirm submission. Please check your connection and try again, or email me directly.','error');
      }finally{
        clearTimeout(timeout);
        sending=false;sendButton.disabled=false;sendButton.textContent='Send message';
        contactForm.removeAttribute('aria-busy');
      }
    });
  }
})();
