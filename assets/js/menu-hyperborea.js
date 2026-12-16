/* HYPERBOREA — alternância dos símbolos e fechamento acessível. */
(()=>{
  const menus=Array.from(document.querySelectorAll('details.mobile-menu.hb-menu'));
  for(const menu of menus){
    const summary=menu.querySelector('summary');
    const images=Array.from(summary.querySelectorAll('.hb-menu-symbol'));
    const syncArt=()=>menu.classList.toggle('hb-icon-ready',images.length===2&&images.every(img=>img.complete&&img.naturalWidth>0));
    for(const img of images){img.addEventListener('load',syncArt);img.addEventListener('error',syncArt);}
    syncArt();
    const syncLabel=()=>summary.setAttribute('aria-label',menu.open?'Fechar menu':'Abrir menu');
    menu.addEventListener('toggle',()=>{syncLabel();if(menu.open){for(const other of menus)if(other!==menu)other.open=false;}});
    syncLabel();
    menu.addEventListener('click',event=>{if(event.target.closest('nav a'))menu.open=false;});
  }
  document.addEventListener('click',event=>{for(const menu of menus)if(menu.open&&!menu.contains(event.target))menu.open=false;});
  document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;for(const menu of menus)if(menu.open){menu.open=false;menu.querySelector('summary').focus();}},true);
  window.addEventListener('pageshow',()=>{for(const menu of menus)menu.open=false;});
  window.addEventListener('resize',()=>{for(const menu of menus)if(menu.open&&getComputedStyle(menu).display==='none')menu.open=false;},{passive:true});
})();
