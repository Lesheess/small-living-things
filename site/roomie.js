/* Roomie, living in the site's own menu bar: the same eyes as the Mac app (0.11), drawn the same way
   (roomie/main.swift: drawEyeShape, drawV2Face): one matte white shape that narrows to a line or a crescent, an iris
   and one light spot; her violet eyeshadow, his heavy arched lid. The page is dark, so this is the dark-bar picture.
   He follows the pointer, blinks, squashes when clicked, cries on the third click in half a minute
   (the drops fall down the page), gets dizzy if you shake the pointer, dozes off if you leave the page
   alone, and his pupils turn into hearts when he says hello. Stroke them (back and forth, a mouse or a finger): eyes shut,
   they lean into it, and when you stop after a while, hearts.
   <canvas data-roomie> in the bar, <canvas id="rain"> over the page, <time data-clock> for the clock,
   any [data-who="madam"|"gentleman"] button chooses who lives here. */
(function(){
  const TEAR = "rgb(57,145,211)";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.querySelector("canvas[data-roomie]"), rain = document.getElementById("rain");
  if(!cv || !rain) return;
  const g = cv.getContext("2d"), rg = rain.getContext("2d");
  const D = Math.min(2, devicePixelRatio || 1), TAU = Math.PI*2;
  let who = "madam"; try { who = localStorage.getItem("roomie-who") || "madam"; } catch(e){}
  if(who !== "madam" && who !== "gentleman") who = "madam";

  /* ---------- one eye (0.11: one matte shape, as in roomie/main.swift drawEyeShape) ----------
     The opening itself is the shape. It narrows to a soft line (blink, sleep) or a crescent (glad) and opens again;
     e.shut (0 to 1) and e.smile (0 a line, 1 a crescent) come from settle(), on springs. */
  const GAP = .24, ST = {
    madam: { rest: .2, iris: .66, bend: .26, bow: .24, irisC: ["#1d1538", "#4a3a9e", "#8a7be6"] },
    gentleman: { rest: .14, iris: .55, bend: .12, bow: .36, irisC: ["#10161c", "#2c3c4a", "#5f7789"] } };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a)*k, ease = (a, b, v) => { const k = cl((v - a)/(b - a), 0, 1); return k*k*(3 - 2*k); };
  const softMax = (a, b, k) => { const h = cl(.5 + .5*(a - b)/k, 0, 1); return mix(b, a, h) + k*h*(1 - h); };
  function heartPath(c, w){ c.beginPath(); c.moveTo(0, w*.85);
    c.bezierCurveTo(-w*.6, w*.45, -w, w*.2, -w, -w*.2); c.bezierCurveTo(-w, -w*.8, -w*.2, -w*.85, 0, -w*.45);
    c.bezierCurveTo(w*.2, -w*.85, w, -w*.8, w, -w*.2); c.bezierCurveTo(w, w*.2, w*.6, w*.45, 0, w*.85); c.closePath(); }
  function eye(c, r, e, right, wet){
    const st = ST[who], madam = who === "madam", s = right ? 1 : -1, tiny = r < 12;
    const k = e.closed ? 1 : cl(e.shut || 0, 0, 1), m = e.closed ? (e.closed === "joy" ? 1 : 0) : cl(e.smile || 0, 0, 1);
    const gx = cl(e.px/.68, -1, 1), gy = cl(e.py/.68, -1, 1), heart = e.heart || 0, spiral = e.spiral || 0, ang = e.ang || 0, upv = e.up || 0;
    const lid = cl(st.rest + upv*(1 - st.rest)*(madam && upv > 0 ? .75 : 1) + Math.max(0, gy)*(madam ? .1 : .07) - Math.max(0, -gy)*(madam ? .12 : .17), -.06, .86);
    const tilt = (right ? -ang : ang)*.57, lidY = -r + 2*r*lid, corner = r*.3*Math.max(.001, Math.min(1, Math.max(lid*6, Math.abs(tilt)*4)));
    c.save(); if(!madam) c.translate(0, -r*.53*cl(lid, 0, .3));
    const cT = mix(k, Math.pow(k, 1.5), m), cB = mix(Math.pow(k, 1.35), Math.min(1, 1 - Math.pow(1 - k, 1.6)), m);
    const thick = r*mix(tiny ? .24 : .15, .354, m), y0 = r*mix(.34, .22, m), bend = mix(st.bend, -.62, m), thp = mix(.42, .8, m), sq = mix(1, .84, k);
    const dome = x => Math.max(0, 1 - (x/r)*(x/r)), th = x => thick*Math.pow(dome(x), thp), line = x => y0 + bend*dome(x)*r;
    const edge = x => lidY - tilt*x*s + (.7 - dome(x))*r*st.bow, floor = x => r*Math.sqrt(dome(x));
    const top = x => mix(softMax(-r*Math.sqrt(dome(x)), edge(x), corner), line(x) - th(x)/2, cT), bottom = x => mix(floor(x), line(x) + th(x)/2, cB);
    /* the eye ends where the lid meets the lower edge */
    const end = d => { let a = r*.55, b = r; if(edge(d*b) <= floor(d*b)) return b; for(let i = 0; i < 9; i++){ const q = (a + b)/2; if(edge(d*q) < floor(d*q)) a = q; else b = q; } return mix(a, r, cT); };
    const N = 40, eL = end(-1), eR = end(1), xs = [], tops = [], arc = [];
    for(let i = 0; i <= N; i++){ const u = -Math.cos(i/N*Math.PI), x = u*(u < 0 ? eL : eR); xs.push(x); tops.push(top(x)); arc.push(Math.max(0, Math.sin(i/N*Math.PI))); }
    /* her eyeshadow: a matte violet lid riding on the upper edge; it folds away as the eye opens wide */
    if(madam){ const h = r*mix(mix(.13, .36, ease(-.06, .2, lid)), .2, k), under = r*.05; c.beginPath();
      xs.forEach((x, i) => i ? c.lineTo(x*sq, tops[i] + under*arc[i]) : c.moveTo(x*sq, tops[i] + under*arc[i]));
      for(let i = N; i >= 0; i--){ const u = (xs[i] + eL)/(eL + eR), o = right ? u : 1 - u; c.lineTo(xs[i]*sq, tops[i] - h*Math.pow(Math.max(0, Math.sin(Math.PI*u)), .62)*(.7 + .5*o)); }
      c.closePath(); c.fillStyle = "#8b7ce0"; c.fill(); }
    c.beginPath(); xs.forEach((x, i) => i ? c.lineTo(x*sq, tops[i]) : c.moveTo(x*sq, tops[i]));
    for(let i = N; i >= 0; i--) c.lineTo(xs[i]*sq, Math.max(tops[i] + th(xs[i])*.6*(1 - k)*arc[i], bottom(xs[i])));
    c.closePath(); const wg = c.createLinearGradient(0, -r, 0, r); wg.addColorStop(0, "#fff"); wg.addColorStop(1, "#e6e3ee"); c.fillStyle = wg; c.fill(); c.clip();
    const ia = (1 - ease(.76, .92, k))*(1 - ease(.02, .2, heart)), dz = ease(.3, .6, spiral), al = c.globalAlpha;
    if(ia > 0 && dz < 1){
      const pup = cl(e.pupil/.42, .55, 1.3), ri = r*st.iris*mix(1, pup, .55), room = r - ri*.86, ix = gx*room*.8, iy0 = gy*room*.8 + r*.3*k;
      const rim = (1 - ease(.08, .45, k))*(1 - ease(.34, .5, lid)), tx = top(cl(ix, -r, r)), iy = mix(iy0, Math.max(iy0, tx + ri + r*.07), rim), an = Math.atan2(gy, gx);
      c.save(); c.globalAlpha = al*ia*(1 - dz); c.translate(ix, iy); c.rotate(an); c.scale(1 - .1*Math.min(1, Math.hypot(gx, gy)), 1); c.rotate(-an);
      const ig = c.createLinearGradient(0, -ri, 0, ri); [0, .55, 1].forEach((o, i) => ig.addColorStop(o, st.irisC[i])); c.fillStyle = ig; c.beginPath(); c.arc(0, 0, ri, 0, TAU); c.fill();
      c.fillStyle = "#0b0912"; c.beginPath(); c.arc(0, 0, ri*.56*pup, 0, TAU); c.fill();
      const hr = ri*(tiny ? .27 : .2)*(wet ? 1.35 : 1); c.fillStyle = "#fff"; c.beginPath(); c.arc(-ri*.34, Math.max(-ri*.36, tx - iy + hr*1.5), hr, 0, TAU); c.fill(); c.restore(); }
    if(dz > 0 && ia > 0){ c.save(); c.globalAlpha = al*ia*dz; c.strokeStyle = st.irisC[1]; c.lineWidth = r*.13; c.lineCap = "round"; c.beginPath();
      for(let i = 0; i <= 60; i++){ const q = i/60, a = e.spin + q*Math.PI*5, rr = r*.74*q*mix(.6, 1, dz); i ? c.lineTo(Math.cos(a)*rr, Math.sin(a)*rr) : c.moveTo(Math.cos(a)*rr, Math.sin(a)*rr); } c.stroke(); c.restore(); }
    c.restore();
    if(heart > .02 && k < .9){ const hw = r*.74*heart; c.save(); c.translate(gx*r*.1, gy*r*.09 + r*.05); heartPath(c, hw); const hg = c.createLinearGradient(0, -hw, 0, hw);
      hg.addColorStop(0, "#d97573"); hg.addColorStop(1, "#c45a59"); c.fillStyle = hg; c.fill(); c.restore(); } }
  /* eyes never jump shut: what was asked for (closed) is reached on a spring. Each view keeps its own memory */
  function settle(mem, look, t){
    const dt = cl(t - (mem.t == null ? t : mem.t), 0, .05), n = Math.max(1, Math.ceil(dt/.004)), h = dt/n; mem.t = t; if(!mem.e) mem.e = [{ x: 0, v: 0, m: 0 }, { x: 0, v: 0, m: 0 }];
    const one = (e, q) => { const w = e.closed, joy = w === "joy" ? 1 : 0; if(w){ if(q.x < .08) q.m = joy; else q.m += (joy - q.m)*Math.min(1, dt*16); }
      const [K, C] = !w ? [330, 33] : joy ? [300, 31] : w === "sleep" ? [60, 15] : [3000, 104];
      for(let i = 0; i < n; i++){ q.v += (K*((w ? 1 : 0) - q.x) - C*q.v)*h; q.x += q.v*h; }
      return Object.assign({}, e, { closed: null, shut: cl(q.x, 0, 1), smile: q.m }); };
    return Object.assign({}, look, { l: one(look.l, mem.e[0]), r: one(look.r, mem.e[1]) }); }
  function drop(c, x, y, r, color, a){ c.save(); c.globalAlpha = a; c.translate(x, y); c.fillStyle = color; c.beginPath(); c.moveTo(0, -r*1.8);
    c.bezierCurveTo(r*.2, -r*.9, r, -r*.3, r, r*.15); c.arc(0, r*.15, r, 0, Math.PI); c.bezierCurveTo(-r, -r*.3, -r*.2, -r*.9, 0, -r*1.8); c.fill(); c.restore(); }

  /* ---------- the face: two eyes in a box ---------- */
  function face(W, H, look){
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const eh = 16, fw = eh*2.22, R0 = Math.min(eh/2*.94, fw/(4 + GAP)), RD = window.RoomieDance;
    /* dancing (dance.js): the face slides and tilts, and little notes float up beside it */
    if(RD && look.beat != null) RD.notes(g, W/2, H/2, R0, look, who);
    g.save(); if(RD) RD.transform(g, W/2, H/2, R0, look); const cs = drawFace(g, W/2, H/2, R0, look); g.restore(); return cs;
  }
  /* a small four-point star, as in the app */
  function star(c, x, y, r, color, turn){ if(r < .2) return; const k = r*.14; c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = color; c.beginPath(); c.moveTo(0, -r);
    c.quadraticCurveTo(k, -k, r, 0); c.quadraticCurveTo(k, k, 0, r); c.quadraticCurveTo(-k, k, -r, 0); c.quadraticCurveTo(-k, -k, 0, -r); c.fill(); c.restore(); }
  /* two eyes centred on (cx, cy), each R0 in radius; used by the bar, the laptop and the cards (as: draw the other one) */
  function drawFace(g, cx, cy0, R0, look, as){
    if(as && as !== who){ const was = who; who = as; try { return drawFace(g, cx, cy0, R0, look); } finally { who = was; } }
    const cy = cy0 + look.hop*R0/7.5;
    g.save();
    if(look.squash){ g.translate(cx, cy + R0); g.scale(1 + .16*look.squash, 1 - .3*look.squash); g.translate(-cx, -cy - R0); }
    const cs = [look.l, look.r].map((e, i) => { const right = i === 1, gx = Math.max(-1, Math.min(1, e.px/.68)), gy = Math.max(-1, Math.min(1, e.py/.68));
      const x = cx + (right ? 1 : -1)*(R0 + R0*GAP/2) + gx*R0*.12, y = cy + gy*R0*.08;
      g.save(); g.translate(x, y); eye(g, R0, e, right, look.tear != null); g.restore(); return [x, y]; });
    if(look.tear != null) cs.forEach((c, i) => { const q = (look.tear + i*.5) % 1, side = i ? 1 : -1;
      drop(g, c[0] + side*R0*.72, c[1] + R0*.6 + q*R0*1.3, R0*.16, TEAR, Math.min(1, (1 - q)*3)); });
    if(look.sparkle != null){ const sp = look.sparkle, a = cs[0], b = cs[1];
      [[a[0] - R0*1.15, cy - R0*.85, "#8f80eb"], [(a[0] + b[0])/2, cy - R0*1.2, "#fff"], [b[0] + R0*1.2, cy - R0*.7, "#cd6766"]].forEach((q, i) =>
        star(g, q[0], q[1], R0*.42*Math.max(0, Math.sin(sp*TAU*1.3 + i*2.1)), q[2], sp*.6)); }
    g.restore(); return cs;
  }

  /* ---------- how he lives ---------- */
  const T = () => performance.now()/1000;
  let P = { x:innerWidth*.4, y:innerHeight*.6 }, moved = T(), p = [[0, .1], [0, .1]], v = [[0, 0], [0, 0]], tgt = [[0, .1], [0, .1]];
  let up = [0, 0], ang = [0, 0], pupil = .42, micro = [0, 0], nextMicro = 0, blinkUntil = 0, nextBlink = T() + 1.6, flutterAt = 0;
  let winkAt = -100, pokes = [], pokeAt = -100, cryUntil = 0, loveAt = -100, happyUntil = 0, dizzy = 0, asleep = false, startleUntil = 0;
  let sign = 0, flips = [], lastX = P.x, lastT = T(), dropAt = 0, dropLeft = true;
  const bits = [], barMem = {};
  function love(t){ loveAt = t; happyUntil = t + 2.4 + .8; }
  function heartAmount(t, at = loveAt){ const u = t - at; if(u < 0 || u >= 2.4) return 0;
    let x = 1 - Math.exp(-7*u)*Math.cos(15*u);
    for(const b of [.85, 1.1, 1.55, 1.8]){ const d = u - b; if(d > 0 && d < .2) x += .24*Math.sin(d/.2*Math.PI); }
    const out = 2.12; if(u > out){ const k = (u - out)/.28; x *= 1 - k*k; } return Math.max(0, x); }
  /* ---------- stroking (the app's Brain.pet) ----------
     Back and forth over them, twice at least; crossing them on the way somewhere never counts. Each roommate feels their own strokes,
     so on the cards the other one enjoys it too. It dries tears and forgives pokes. */
  const pets = {}; for(const w of ["madam", "gentleman"]) pets[w] = { until: -1, total: 0, dir: 0, lean: 0, loveAt: -100 };
  const petting = w => T() < pets[w].until;
  function pet(w, dir){ const t = T(), s = pets[w]; s.until = t + .4; s.dir = dir; moved = t; if(w === who){ pokes = []; cryUntil = 0; happyUntil = 0; } }
  function petStep(t, dt){ for(const w in pets){ const s = pets[w], on = t < s.until;
    if(on) s.total += dt; else if(s.total > 0){ if(s.total > 1.2 && t - s.loveAt > 12) s.loveAt = t + .1; s.total = 0; }
    s.lean += ((on && !still ? s.dir : 0) - s.lean)*Math.min(1, dt*6); } }
  /* laid over what they feel, last of all: every picture of them (bar, laptop, card) passes its look through here */
  function petted(look, w){ const t = T(), s = pets[w], on = t < s.until, heart = heartAmount(t, s.loveAt), after = t - s.loveAt >= 0 && t - s.loveAt < 3.2;
    if(!on && !after && Math.abs(s.lean) < .01) return look;
    const eye = e => heart > 0 ? Object.assign({}, e, { heart, closed: null, spiral: 0, up: w === "madam" ? -.25 : -.55 }) : on || after ? Object.assign({}, e, { closed: "joy", heart: 0, spiral: 0 }) : e;
    return Object.assign({}, look, { l: eye(look.l), r: eye(look.r), tilt: (look.tilt || 0) + .09*s.lean, dx: (look.dx || 0) + .8*s.lean, sparkle: (on || after) && !still ? t % 1000 : null }); }
  /* el: where the pointer moves; hit(e): is it on them; min(): how long a sweep must be, in px; whom(): who is under the hand */
  function strokable(el, whom, hit, min){ let dir = 0, run = 0, x = null, turns = [];
    el.addEventListener("pointermove", e => { if(!hit(e)){ x = null; return; }
      const t = T(), dx = x == null ? 0 : e.clientX - x; x = e.clientX;
      if(Math.abs(dx) > .3){ const d = Math.sign(dx); if(d !== dir){ if(run > min()) turns.push(t); dir = d; run = 0; } run += Math.abs(dx); }
      turns = turns.filter(q => t - q < 1.8); if(turns.length >= 2) pet(whom(), dir); });
    for(const n of ["pointerleave", "pointercancel", "pointerup"]) el.addEventListener(n, () => { x = null; });
    el.style.touchAction = "pan-y pinch-zoom"; }   /* a finger strokes sideways; up and down still scrolls the page */
  function setWho(w){ if(w !== "madam" && w !== "gentleman") return; who = w; try { localStorage.setItem("roomie-who", w); } catch(e){}
    mark(); label(); love(T() + .15); moved = T(); }
  /* the chosen one's button says so */
  function mark(){ document.querySelectorAll("[data-who]").forEach(b => { const on = b.dataset.who === who;
    if(!b.dataset.label) b.dataset.label = b.textContent; b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? (b.dataset.who === "madam" ? "She lives here" : "He lives here") : b.dataset.label; }); }
  document.querySelectorAll("[data-who]").forEach(b => b.addEventListener("click", () => setWho(b.dataset.who))); mark();

  addEventListener("pointermove", e => { const t = T(), dt = Math.max(.001, t - lastT), vx = (e.clientX - lastX)/dt; lastX = e.clientX; lastT = t;
    if(petting("madam") || petting("gentleman")){ flips = []; sign = 0; P = { x:e.clientX, y:e.clientY }; moved = t; return; }   /* a stroke, not a shake */
    const sg = Math.abs(vx) > 1300 ? Math.sign(vx) : 0; if(sg && sg !== sign){ if(sign) flips.push(t); sign = sg; }
    flips = flips.filter(f => t - f < .9); if(flips.length >= 4 && sg) dizzy = Math.min(1.7, dizzy + .07);
    P = { x:e.clientX, y:e.clientY }; moved = t; });
  addEventListener("pointerdown", e => { P = { x:e.clientX, y:e.clientY }; moved = T(); });
  addEventListener("keydown", () => { moved = T(); });
  addEventListener("scroll", () => { moved = T(); }, { passive:true });
  function poke(){ const t = T(); if(petting(who)) return;   /* the button let go at the end of a stroke */
    pets[who].loveAt = -100; pokeAt = t; happyUntil = 0; loveAt = -100; moved = t;
    pokes = pokes.filter(q => t - q < 30).concat(t); if(pokes.length >= 3){ cryUntil = t + .9 + 4; pokes = []; } }
  cv.addEventListener("click", poke); strokable(cv, () => who, () => true, () => 4);
  const label = () => cv.setAttribute("aria-label", "Roomie. Click to poke. Three times and " + (who === "madam" ? "she" : "he") + " cries.");
  cv.setAttribute("role", "button"); cv.setAttribute("tabindex", "0"); label();
  cv.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); cv.click(); } });
  love(T() + 1.2);

  const clock = document.querySelector("time[data-clock]");
  function tickClock(){ if(!clock) return; const d = new Date();
    clock.textContent = d.toLocaleDateString("en-GB", { weekday:"short", day:"numeric", month:"short" }) + "  " + d.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" }); }
  tickClock(); setInterval(tickClock, 20000);

  function frame(){
    const t = T(), dt = Math.min(.05, t - (frame.last || t)); frame.last = t; petStep(t, dt);
    const b = cv.getBoundingClientRect(), w = b.width, h = b.height;
    if(cv.width !== Math.round(w*D) || cv.height !== Math.round(h*D)){ cv.width = Math.round(w*D); cv.height = Math.round(h*D); }
    const madam = who === "madam";
    /* asleep after a while with nothing happening on the page; glad when you are back */
    const idle = t - moved;
    if(idle > 45) asleep = true; else if(asleep){ asleep = false; startleUntil = t + .35; love(t + .35); }
    dizzy = Math.max(0, dizzy - dt*(dizzy > 1 ? .45 : .22));
    const dz = Math.max(0, Math.min(1, (dizzy - .55)/.35)), wince = t - pokeAt < .9, crying = !wince && t < cryUntil;
    const heart = heartAmount(t), startled = t < startleUntil, happy = t < happyUntil && heart === 0 && !startled && !crying;
    if(t > nextBlink){ blinkUntil = t + .13; if(madam && Math.random() < .35) flutterAt = blinkUntil + .12; nextBlink = t + 1.8 + Math.random()*4.2; }
    if(flutterAt && t >= flutterAt){ blinkUntil = t + .11; flutterAt = 0; }
    const [K, C, lazy, microEvery, microSize] = madam ? [420, 31, .03, .9, .05] : [150, 21, .14, 2.6, .03];
    if(t > nextMicro){ micro = [(Math.random()*2 - 1)*microSize, (Math.random()*2 - 1)*microSize*.7]; nextMicro = t + microEvery*(.6 + Math.random()*.8); }
    const look = { l:null, r:null, tear:null, hop:0, squash:0 };
    for(let i = 0; i < 2; i++){
      const L = .68, ex = b.left + w/2 + (i ? 10 : -10), ey = b.top + h/2;
      const dx = P.x - ex, dy = P.y - ey, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d/420), near = 1 - k;
      let tx = dx/d*k*L, ty = dy/d*k*L;
      if(dz > .5){ const a = t*8*(i ? -1 : 1) + i*2; tx = Math.cos(a)*L; ty = Math.sin(a)*L; }
      else if(crying){ tx = -tx*.6; ty = L*.55; }
      else if(asleep){ tx *= .3; ty = L*.6; }
      if(dz <= .5 && !crying){ if(Math.hypot(tx - tgt[i][0], ty - tgt[i][1]) > lazy){
          if(i === 0 && Math.hypot(tx - tgt[i][0], ty - tgt[i][1]) > .6 && t > blinkUntil + .6) blinkUntil = t + .12;
          tgt[i] = [tx, ty]; }
        tx = tgt[i][0] + micro[0]; ty = tgt[i][1] + micro[1]; } else tgt[i] = [tx, ty];
      const n = Math.max(1, Math.ceil(dt/.008)), hh = dt/n;                       /* small steps: a slow frame must not shake them */
      for(let j = 0; j < n; j++){ v[i][0] += (K*(tx - p[i][0]) - C*v[i][0])*hh; v[i][1] += (K*(ty - p[i][1]) - C*v[i][1])*hh; p[i][0] += v[i][0]*hh; p[i][1] += v[i][1]*hh; }
      const m = Math.hypot(p[i][0], p[i][1]); if(m > L){ const nx = p[i][0]/m, ny = p[i][1]/m, vn = v[i][0]*nx + v[i][1]*ny; p[i][0] = nx*L; p[i][1] = ny*L; if(vn > 0){ v[i][0] -= 1.5*vn*nx; v[i][1] -= 1.5*vn*ny; } }
      const q = Math.min(1, dt*14); up[i] += ((crying ? .3 : dz*(i ? .05 : .16)) - up[i])*q; ang[i] += ((crying ? (i ? .42 : -.42) : 0) - ang[i])*q;
      if(!i) pupil += ((startled ? .24 : crying ? .32 : .37 + .17*near + (madam ? .02 : 0)) - pupil)*Math.min(1, dt*6);
      const e = { px:p[i][0], py:p[i][1], pupil, up:startled ? (madam ? -.25 : -.45) : up[i], ang:ang[i], closed:null, spiral:dz, spin:t*7*(i ? -1 : 1), heart:0 };
      if(heart > 0){ e.heart = heart; e.up = madam ? -.25 : -.55; }
      if(wince){ if(t - pokeAt < .14) e.closed = "blink"; }
      else if(asleep) e.closed = "sleep";
      else if(happy) e.closed = "joy";
      else if(t < blinkUntil && heart === 0 && !startled) e.closed = "blink";
      /* goodbye: she winks, one eye shut while the other stays on you; he closes both, slowly, a small bow */
      const wu = t - winkAt; if(wu > 0 && wu < (madam ? .85 : .6) && !asleep && (i === 1 || !madam)){ e.closed = "blink"; }
      if(i) look.r = e; else look.l = e;
    }
    if(crying) look.tear = (t*.7) % 1;
    const pu = t - pokeAt; if(pu >= 0 && pu < .9 && !crying) look.squash = Math.exp(-6*pu)*Math.cos(14*pu);
    const lu = t - loveAt; if(lu >= 0 && lu < .35) look.hop = -Math.sin(lu/.35*Math.PI)*2.5;
    shared.look = look; const cs = face(w, h, settle(barMem, petted(window.RoomieDance ? window.RoomieDance.apply(look, who) : look, who), t));
    /* the tears that fall out of the bar and down the page */
    if(crying && !still && t - dropAt > 1){ dropAt = t; dropLeft = !dropLeft; bits.push({ k:0, x:b.left + cs[dropLeft ? 0 : 1][0], y:b.bottom + 2, vy:30, age:0, s:4.5 }); }
    /* the screen-sized layer for tears is touched only while something falls: clearing it every frame kept the GPU busy */
    const W = innerWidth, H = innerHeight;
    if(bits.length){
    if(rain.width !== Math.round(W*D) || rain.height !== Math.round(H*D)){ rain.width = Math.round(W*D); rain.height = Math.round(H*D); }
    rg.setTransform(D, 0, 0, D, 0, 0); rg.clearRect(0, 0, W, H);
    for(let j = bits.length - 1; j >= 0; j--){ const q = bits[j]; q.age += dt;
      if(q.k === 0){ q.vy += 520*dt; q.y += q.vy*dt;
        if(q.y >= H - 4){ bits.splice(j, 1); for(let n = -1; n <= 1; n++) bits.push({ k:3, x:q.x, y:H - 5, vx:n*70 + (Math.random() - .5)*40, vy:-150 - Math.random()*80, age:0, life:.5, s:q.s*.42 }); continue; }
        drop(rg, q.x, q.y, q.s, TEAR, 1); }
      else { q.vy += 1100*dt; q.x += q.vx*dt; q.y += q.vy*dt; if(q.age >= q.life){ bits.splice(j, 1); continue; }
        drop(rg, q.x, q.y, q.s, TEAR, Math.max(0, Math.min(1, (q.life - q.age)/.35))); } }
    }
    requestAnimationFrame(frame);
  }
  /* the stage (stage.js) draws the same roommate, bigger, from the same feelings */
  const shared = window.Roomie = { look: null, drawFace, settle, poke, petted, petting, strokable, love: () => love(T()), wink: (delay = .15) => { winkAt = T() + delay; moved = T(); }, get who(){ return who; } };
  requestAnimationFrame(frame);
})();

/* on a phone there is nothing to download to: send the link to yourself instead */
document.querySelectorAll("[data-share]").forEach(b => b.addEventListener("click", async () => {
  const url = location.origin + location.pathname, text = "Roomie: a pair of eyes for my Mac's menu bar", was = b.dataset.was || (b.dataset.was = b.textContent);
  const show = (s, ms) => { b.textContent = s; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = was; }, ms); };
  try { if(navigator.share){ await navigator.share({ title: "Roomie", text, url }); return; }
        await navigator.clipboard.writeText(url); show("Link copied", 2500); }
  catch(e){ if(e && e.name === "AbortError") return; show(url.replace(/^https?:\/\//, ""), 9000); } }));   /* no share, no clipboard: show the link to copy by hand */


/* a last smile: reach the end of the page and, once you have stopped scrolling, they say goodbye in the bar */
(function(){ const f = document.querySelector("footer"); if(!f || !window.Roomie) return;
  let last = -1e9, timer = 0;
  const atEnd = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 40;
  addEventListener("scroll", () => { clearTimeout(timer); timer = setTimeout(() => { const t = performance.now();
    if(atEnd() && t - last > 8000){ last = t; window.Roomie.wink(.1); } }, 450); }, { passive: true });
 })();

/* the makers' marks: a tap shows the name for a moment, like a hover does */
document.querySelectorAll(".maker").forEach(m => m.addEventListener("click", () => { m.classList.add("on"); clearTimeout(m._t); m._t = setTimeout(() => m.classList.remove("on"), 1800); }));
