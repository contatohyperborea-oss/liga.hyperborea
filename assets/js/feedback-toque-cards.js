(() => {
  "use strict";

  const mobile = window.matchMedia("(max-width:850px)");

  document.querySelectorAll("#precos .test-grid > a.test-card, #precos .prices-grid > .price-card > a.btn").forEach(link => {
    const card = link.closest(".test-card, .price-card");
    let pressedPointer = null;

    const clearPress = event => {
      if (event && event.pointerId !== pressedPointer) return;
      pressedPointer = null;
      card.classList.remove("is-card-pressed");
    };

    link.addEventListener("pointerdown", event => {
      if (!mobile.matches || event.pointerType !== "touch" || !event.isPrimary) return;
      pressedPointer = event.pointerId;
      card.classList.add("is-card-pressed");
    }, { passive:true });

    ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"].forEach(type => {
      link.addEventListener(type, clearPress, { passive:true });
    });
    link.addEventListener("blur", () => clearPress());
  });
})();
