(function(){
  if(document.documentElement.hasAttribute('data-iqtr-ready'))return;
  document.documentElement.setAttribute('data-iqtr-ready','');
  function choose(section,index){
    const show = String(index);
    section.querySelectorAll('[data-tr-tab]').forEach(function(tab){
      tab.setAttribute('aria-pressed',String(tab.dataset.trTab===show));
    });
    section.querySelectorAll('[data-tr-media]').forEach(function(item){
      item.hidden=item.dataset.trMedia!==show;
      if(item.hidden) item.querySelectorAll('video').forEach(function(video){video.pause()});
    });
    section.querySelectorAll('[data-tr-panel]').forEach(function(panel){
      panel.setAttribute('aria-hidden',String(panel.dataset.trPanel!==show));
    });
  }
  // Keep the vest's image, active tab and explanation in sync on touchscreens.
  let swipe = null;
  document.addEventListener('touchstart',function(event){
    swipe = null;
    if(event.touches.length !== 1 || event.target.closest('a,button')) return;
    const frame = event.target.closest('[data-iqtr="vest"] .iqtr-media [data-tr-media]');
    if(!frame) return;
    const touch = event.touches[0];
    swipe = {frame:frame, id:touch.identifier, x:touch.clientX, y:touch.clientY};
  },{passive:true});
  document.addEventListener('touchcancel',function(){swipe = null;},{passive:true});
  document.addEventListener('touchend',function(event){
    const start = swipe;
    swipe = null;
    if(!start || event.touches.length || start.frame.hidden || !start.frame.isConnected) return;
    const touch = event.changedTouches[0];
    if(!touch || touch.identifier !== start.id) return;
    const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
    if(Math.abs(dx) < 42 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    const section = start.frame.closest('[data-iqtr="vest"]');
    const tabs = Array.from(section.querySelectorAll('[data-tr-tab]'));
    const index = tabs.findIndex(tab=>tab.getAttribute('aria-pressed') === 'true');
    if(index < 0 || tabs.length < 2) return;
    const next = (index + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length;
    choose(section,tabs[next].dataset.trTab);
  },{passive:true});
  document.addEventListener('click',function(event){
    const button=event.target.closest('[data-iqtr] [data-tr-tab]');
    if(button) choose(button.closest('[data-iqtr]'),button.dataset.trTab);
    const zoom=event.target.closest('[data-iqtr] .iqtr-zoom');
    if(!zoom || !window.HTMLDialogElement || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const modal=document.createElement('dialog'), close=document.createElement('button'), photo=new Image();
    modal.className='iqtr-zoomed';
    close.type='button';
    close.textContent=document.documentElement.lang.startsWith('en')?'Close ×':'Schließen ×';
    photo.src=zoom.href;
    photo.alt=zoom.parentElement.querySelector('img').alt;
    modal.setAttribute('aria-label',photo.alt);
    const diagram=zoom.parentElement.querySelector('.iqtr-diagram');
    modal.append(close,diagram?diagram.cloneNode(true):photo);
    modal.addEventListener('click',function(){modal.close()});
    modal.addEventListener('close',function(){modal.remove();zoom.focus({preventScroll:true})},{once:true});
    document.body.append(modal);
    modal.showModal();
  });
  document.addEventListener('shopify:block:select',function(event){
    const section=event.target.closest('[data-iqtr]');
    if(!section)return;
    const target=Array.from(section.querySelectorAll('[data-tr-id]')).find(function(el){return el.dataset.trId===event.detail.blockId});
    if(target)choose(section,target.dataset.trMedia);
  });
})();
