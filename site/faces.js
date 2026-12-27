/* Who moves in: each of them big on their card, alive, looking at you. The one who lives here feels what the bar feels
   (hearts when chosen, a poke); the other one only watches. Click a face to poke it, stroke it and it melts, whoever lives here. */
(function(){
  const R = window.Roomie, cvs = [...document.querySelectorAll("canvas[data-face]")];
  if(!R || !cvs.length) return;
  let mouse = null; addEventListener("pointermove", e => { if(e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY }; });
  const shown = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)));
  cvs.forEach(cv => { io.observe(cv);
    R.strokable(cv, () => cv.dataset.face, () => true, () => cv.clientWidth*.05);
    cv.addEventListener("click", () => { if(R.petting(cv.dataset.face)) return; if(cv.dataset.face === R.who) R.poke(); else { const b = document.querySelector('[data-who="' + cv.dataset.face + '"]'); if(b) b.click(); } }); });
  const mem = new Map();
  function frame(){
    requestAnimationFrame(frame);
    const base = R.look; if(!base || document.hidden) return;
    shown.forEach(cv => {
      const w = cv.clientWidth, h = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1), who = cv.dataset.face, mine = who === R.who;
      if(cv.width !== Math.round(w*D) || cv.height !== Math.round(h*D)){ cv.width = Math.round(w*D); cv.height = Math.round(h*D); }
      const g = cv.getContext("2d"); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h);
      const b = cv.getBoundingClientRect(), cx = w/2, cy = h/2, R0 = Math.min(h*.2, w*.14);
      let dx = 0, dy = .4, k = .4; if(mouse){ dx = mouse.x - (b.left + cx); dy = mouse.y - (b.top + cy); const d = Math.hypot(dx, dy) || 1; k = Math.min(1, d/360); dx /= d; dy /= d; }
      const eye = e => { const o = Object.assign({}, e); if(!mine){ o.heart = 0; o.spiral = 0; o.up = 0; o.ang = 0; o.pupil = .42; if(o.closed === "joy" || o.closed === "sleep") o.closed = null; }
        if(!o.closed && o.spiral <= .5){ o.px = dx*k*.68; o.py = dy*k*.68; } return o; };
      let look = Object.assign({}, base, { l: eye(base.l), r: eye(base.r), tear: mine ? base.tear : null });
      if(!mine) Object.assign(look, { squash: 0, hop: 0, tilt: 0, dx: 0 });
      const RD = window.RoomieDance; if(RD && mine) look = RD.apply(look, who);
      look = R.petted(look, who);
      if(!mem.has(cv)) mem.set(cv, {}); look = R.settle(mem.get(cv), look, performance.now()/1000);
      g.save(); if(RD) RD.transform(g, cx, cy, R0, look); R.drawFace(g, cx, cy, R0, look, who); g.restore();
      cv.style.cursor = "pointer"; });
  }
  requestAnimationFrame(frame);
})();
