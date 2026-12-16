/* HYPERBOREA — alternância dos símbolos e fechamento acessível. */
(()=>{
  const menus=Array.from(document.querySelectorAll('details.mobile-menu.hb-menu'));
  for(const menu of menus){
    const summary=menu.querySelector('summary');
    const images=Array.from(summary.querySelectorAll('.hb-menu-symbol'));
    for(const img of images){
      const errorClass=img.classList.contains('hb-menu-closed')?'hb-closed-error':'hb-open-error';
      const syncArt=()=>menu.classList.toggle(errorClass,img.complete&&img.naturalWidth===0);
      img.addEventListener('load',syncArt);img.addEventListener('error',syncArt);syncArt();
    }
    const syncLabel=()=>summary.setAttribute('aria-label',menu.open?'Fechar menu':'Abrir menu');
    menu.addEventListener('toggle',()=>{syncLabel();if(menu.open){for(const other of menus)if(other!==menu)other.open=false;}});
    syncLabel();
    menu.addEventListener('click',event=>{if(event.target.closest('nav a'))menu.open=false;});
  }
  // Somente artes marcadas da interface; não bloqueia menus de links, texto ou página.
  const isInterfaceImage=target=>target instanceof Element&&target.matches('img[draggable="false"], #portfolioImage');
  document.addEventListener('contextmenu',event=>{if(isInterfaceImage(event.target))event.preventDefault();},true);
  document.addEventListener('dragstart',event=>{if(isInterfaceImage(event.target))event.preventDefault();},true);
  document.addEventListener('click',event=>{for(const menu of menus)if(menu.open&&!menu.contains(event.target))menu.open=false;});
  document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;for(const menu of menus)if(menu.open){menu.open=false;menu.querySelector('summary').focus();}},true);
  window.addEventListener('pageshow',()=>{for(const menu of menus)menu.open=false;});
  window.addEventListener('resize',()=>{for(const menu of menus)if(menu.open&&getComputedStyle(menu).display==='none')menu.open=false;},{passive:true});
})();
