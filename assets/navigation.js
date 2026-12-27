'use strict';
(()=>{
  const menu=document.getElementById('menu'),links=document.getElementById('links');
  document.documentElement.classList.add('js');
  function toggle(open){
    menu.setAttribute('aria-expanded',String(open));
    links.classList.toggle('shown',open);
    if(open)links.querySelector('a').focus();
  }
  menu.onclick=()=>toggle(!links.classList.contains('shown'));
  document.addEventListener('click',event=>{if(!menu.contains(event.target))toggle(false)});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&links.classList.contains('shown')){toggle(false);menu.focus()}
  });
  document.addEventListener('focusin',event=>{if(!event.target.closest('.mast'))toggle(false)});
  const switcher=document.querySelector('.photoswitch');
  if(!switcher)return;
  const slides=Array.from(document.querySelectorAll('.slide'));
  let active=0;
  function change(n){
    active=(active+n+slides.length)%slides.length;
    slides.forEach((el,i)=>{
      el.classList.toggle('current',i===active);
      el.setAttribute('aria-hidden',String(i!==active));
    });
    const frame=document.getElementById('frame');
    frame.firstChild.nodeValue=String(active+1).padStart(2,'0')+' ';
    frame.setAttribute('aria-label',slides[active].querySelector('img').alt);
  }
  for(const button of switcher.querySelectorAll('button'))button.onclick=()=>change(Number(button.dataset.change));
  switcher.hidden=false;
  let initial;
  const hero=document.querySelector('.intro');
  hero.addEventListener('touchstart',e=>{initial=e.touches[0]},{passive:true});
  hero.addEventListener('touchend',e=>{
    if(!initial)return;
    const dx=e.changedTouches[0].clientX-initial.clientX,dy=e.changedTouches[0].clientY-initial.clientY;
    if(Math.abs(dx)>Math.max(55,Math.abs(dy)*1.6))change(dx<0?1:-1);
  },{passive:true});
})();

(()=>{
  const copy=document.querySelector('.copyaddress');
  if(!copy)return;
  const address=document.querySelector('.mailbox a');
  const result=document.getElementById('copyresult');
  let reset;
  copy.hidden=false;
  copy.addEventListener('click',async()=>{
    clearTimeout(reset);
    try{
      await navigator.clipboard.writeText(address.textContent.trim());
      copy.textContent='Email address copied';
    }catch{
      const range=document.createRange();
      range.selectNodeContents(address);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent='Address selected. Use Copy.';
    }
    result.textContent=copy.textContent;
    reset=setTimeout(()=>{copy.textContent='Copy email address';result.textContent=''},3500);
  });
})();
