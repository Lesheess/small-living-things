/* After the scene you stay inside their Mac: the page below is the screen's own wallpaper, going on down.
   It starts the colour of the close-up and darkens slowly to a deep indigo, never to black; their glow
   (her violet, his slate) drifts with the scroll. Needs roomie.js first for who lives here. */
(function(){
  const sky = document.querySelector(".sky"), hero = document.querySelector(".mac");
  if(!sky) return;
  const A = [49, 51, 98], B = [22, 23, 44];                              /* the close-up's wallpaper; the end of the page */
  const ACC = { madam: "143,128,235", gentleman: "143,166,186" };
  const [g1, g2] = sky.querySelectorAll("i");
  let queued = false, who = "";
  function paint(){
    queued = false;
    const top = hero ? hero.offsetTop + hero.offsetHeight : 0;   /* the close-up's colour holds until the scene has gone up out of sight */
    const len = Math.max(1, document.documentElement.scrollHeight - innerHeight - top);
    const k = Math.max(0, Math.min(1, (scrollY - top)/len)), e = Math.pow(k, .8);
    sky.style.backgroundColor = "rgb(" + A.map((a, i) => Math.round(a + (B[i] - a)*e)).join(",") + ")";
    /* two soft lights: one sinks slowly from the top right to the left, the other rises from the bottom left */
    g1.style.transform = "translate3d(" + (58 - 40*k) + "vw," + (-24 + 46*k) + "vh,0)";
    g2.style.transform = "translate3d(" + (-22 + 52*k) + "vw," + (62 - 30*k) + "vh,0)";
    const w = (window.Roomie && window.Roomie.who) || "madam";
    if(w !== who){ who = w; sky.style.setProperty("--acc", ACC[w] || ACC.madam); }
  }
  const ask = () => { if(!queued){ queued = true; requestAnimationFrame(paint); } };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
  document.addEventListener("click", () => setTimeout(ask, 50));          /* choosing who moves in changes the light */
  paint();
})();
