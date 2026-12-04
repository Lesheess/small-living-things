/* The first screen (2026-12-03): a short scroll story. A MacBook drawn in code opens as you scroll, its screen lights up,
   the camera comes close to the menu bar and the roommate wakes up there and looks at you. Put a song on, and they dance.
   Built in roomie/lab/macbook-hero.html. Needs roomie.js first (window.Roomie); dance.js if they are to dance. */
(function(){
  const R = window.Roomie, sec = document.querySelector(".mac");
  if(!R || !sec) return;
  const stick = sec.querySelector(".stick"), cv = sec.querySelector("canvas[data-mac]"), intro = sec.querySelector(".intro"), outro = sec.querySelector(".outro");
  const g = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!still) outro.style.opacity = "0";
  const T = () => performance.now()/1000, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = u => u < .5 ? 4*u*u*u : 1 - Math.pow(-2*u + 2, 3)/2, map = (x, a, b) => clamp((x - a)/(b - a));

  /* the laptop, in lid widths: the screen is drawn in points (SW x SH) like a 14-inch display */
  const SW = 1440, SH = 926, BAR = 32, LID_H = .66, BEZ = .012, CHIN = .02;
  const DEPTH = .7, THICK = .024, BASE_W = 1.04, camZ = -2.6, camY = -.62;
  const R0 = 6.6, RB = 92;                          /* the eyes in points: as tall as the system's own icons; asleep on the dark screen, big */
  const ACC = { madam: "143,128,235", gentleman: "143,166,186" };
  const tex = document.createElement("canvas"), tg = tex.getContext("2d");
  let mouse = null; addEventListener("pointermove", e => { if(e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY }; });
  let awake = false, wokeAt = -1e9, eyeAt = { x: SW - 191, y: BAR/2 }, face = null;
  let stretch = 1, quiet = 0, flight = 0, sleepPt = null, peekAt = 2, twitchAt = -9, near = false;

  function poly(c, pts){ c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
  const lerp = (a, b, u) => a + (b - a)*u;
  /* where they are on the screen: asleep big in the middle of the dark screen, then home in the menu bar */
  function faceSpot(){ const f = flight; return { x: lerp(SW/2, eyeAt.x, f), y: lerp(SH*.47, eyeAt.y, f), r: RB*Math.pow(R0/RB, f) }; }

  /* the screen: wallpaper, the menu bar with its notch, the clock, and them */
  function drawScreen(c, light, look){
    c.fillStyle = "#000"; c.fillRect(0, 0, SW, SH);
    const fs = faceSpot(), acc = ACC[R.who] || ACC.madam;
    /* the screen at its lowest: only their glow, like a night light */
    if(light < 1){ c.save(); c.globalAlpha = (1 - light)*(1 - flight);
      const gl = c.createRadialGradient(fs.x, fs.y, 0, fs.x, fs.y, fs.r*4.2); gl.addColorStop(0, "rgba(" + acc + ",.34)"); gl.addColorStop(1, "rgba(" + acc + ",0)");
      c.fillStyle = gl; c.fillRect(0, 0, SW, SH); c.restore(); }
    if(light > 0){
      c.save(); c.globalAlpha = light;
      const bg = c.createLinearGradient(0, 0, 0, SH); bg.addColorStop(0, "#2b3058"); bg.addColorStop(1, "#141625"); c.fillStyle = bg; c.fillRect(0, 0, SW, SH);
      const gl = c.createRadialGradient(SW*.7, SH*.95, 20, SW*.7, SH*.95, SW*.75); gl.addColorStop(0, "rgba(124,104,232,.42)"); gl.addColorStop(1, "rgba(124,104,232,0)");
      c.fillStyle = gl; c.fillRect(0, 0, SW, SH);
      c.fillStyle = "rgba(12,13,22,.6)"; c.fillRect(0, 0, SW, BAR);
      /* the menu, the clock and the wi-fi step back as the camera comes close: it is about them */
      c.globalAlpha = light*(1 - quiet);
      c.textBaseline = "middle"; c.fillStyle = "rgba(255,255,255,.8)";
      let x = 22; ["Finder", "File", "Edit", "View", "Window"].forEach((w, i) => { c.font = (i ? "500" : "700") + " 14px 'Golos Text', -apple-system, sans-serif"; c.fillText(w, x, BAR/2 + 1); x += c.measureText(w).width + 22; });
      c.font = "500 14px 'Golos Text', -apple-system, sans-serif"; c.textAlign = "right"; c.fillStyle = "rgba(255,255,255,.9)";
      const d = new Date(), clock = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + "  " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      c.fillText(clock, SW - 18, BAR/2 + 1); const cw = c.measureText(clock).width; c.textAlign = "left";
      const wx = SW - 18 - cw - 24, wy = BAR/2 + 5; c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1.7; c.lineCap = "round";
      [10, 6.4, 2.8].forEach(r => { c.beginPath(); c.arc(wx, wy, r, -Math.PI*.78, -Math.PI*.22); c.stroke(); });
      eyeAt = { x: wx - 44, y: BAR/2 };
      c.restore();
    }
    /* them; on a lid seen at a slant they are drawn taller, so they still look round from where you are */
    if(look){ const RD = window.RoomieDance, k = 1/Math.max(.2, stretch);
      c.save(); c.translate(fs.x, fs.y); c.scale(1, k); c.translate(-fs.x, -fs.y);
      if(RD && look.beat != null) RD.notes(c, fs.x, fs.y, fs.r, look, R.who);
      if(RD) RD.transform(c, fs.x, fs.y, fs.r, look); R.drawFace(c, fs.x, fs.y, fs.r, look); c.restore(); }
    /* the notch is always there */
    c.fillStyle = "#000"; c.beginPath(); const nw = 188, nx = SW/2 - nw/2, nr = 10;
    c.moveTo(nx, 0); c.lineTo(nx, BAR - nr); c.quadraticCurveTo(nx, BAR + 2, nx + nr, BAR + 2); c.lineTo(nx + nw - nr, BAR + 2); c.quadraticCurveTo(nx + nw, BAR + 2, nx + nw, BAR - nr); c.lineTo(nx + nw, 0); c.fill();
    /* a screen that is off still catches a little light */
    if(light < 1){ c.save(); c.globalAlpha = 1 - light; const sh = c.createLinearGradient(0, 0, SW, SH);
      sh.addColorStop(0, "rgba(255,255,255,.07)"); sh.addColorStop(.45, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(255,255,255,.03)"); c.fillStyle = sh; c.fillRect(0, 0, SW, SH); c.restore(); }
  }
  /* the lid's face: an aluminium rim, the black bezel, the display */
  function drawLidFront(c, x, y, W, light, look){
    const H = W*LID_H, r = W*.022;
    c.fillStyle = "#3b3e48"; c.beginPath(); c.moveTo(x, y + H); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.lineTo(x + W - r, y); c.quadraticCurveTo(x + W, y, x + W, y + r); c.lineTo(x + W, y + H); c.fill();
    const b = Math.max(1, W*.003); c.fillStyle = "#050506"; c.beginPath(); c.moveTo(x + b, y + H); c.lineTo(x + b, y + r); c.quadraticCurveTo(x + b, y + b, x + r, y + b);
    c.lineTo(x + W - r, y + b); c.quadraticCurveTo(x + W - b, y + b, x + W - b, y + r); c.lineTo(x + W - b, y + H); c.fill();
    const dx = x + W*BEZ, dy = y + W*BEZ, dw = W*(1 - 2*BEZ), dh = W*(LID_H - BEZ - CHIN);
    c.save(); c.beginPath(); c.rect(dx, dy, dw, dh); c.clip(); c.translate(dx, dy); c.scale(dw/SW, dh/SH); drawScreen(c, light, look); c.restore();
  }

  /* asleep, one of them now and then opens an eye a slit and looks at you, then shuts it again */
  function peekAmount(t){ const u = t - peekAt; if(u < 0 || u > 1.5) return 0; return Math.min(1, u/.22, (1.5 - u)/.3); }
  function lookNow(t, centre){
    const base = R.look; if(!base) return null;
    const gaze = (from, L) => { let dx = 0, dy = 1, k = .35; if(mouse){ dx = mouse.x - from.x; dy = mouse.y - from.y; const d = Math.hypot(dx, dy) || 1; k = Math.min(1, d/320); dx /= d; dy /= d; } return { px: dx*k*L, py: dy*k*L }; };
    const shut = e => Object.assign({}, e, { closed: "sleep", px: 0, py: .3, heart: 0, spiral: 0 });
    if(!awake){ const out = Object.assign({}, base, { l: shut(base.l), r: shut(base.r), tear: null, squash: 0, hop: 0, tilt: 0, dx: 0 });
      const pk = flight < .5 ? peekAmount(t) : 0;
      if(pk > 0){ const madam = R.who === "madam", top = .9 - .3*pk, rest = madam ? .04 : .33, gz = gaze(sleepPt || centre, .5);
        out.r = Object.assign({}, base.r, { closed: null, heart: 0, spiral: 0, ang: 0, pupil: .42, up: (top - rest)/(1 - rest), px: gz.px, py: Math.max(.1, gz.py) }); }
      return out; }
    if(t - wokeAt < .22) return Object.assign({}, base, { l: Object.assign({}, base.l, { closed: "blink" }), r: Object.assign({}, base.r, { closed: "blink" }) });
    /* awake, they look at you: at the pointer if there is one, else out of the screen at the reader */
    const gz = gaze(centre, .68), eye = e => (e.closed || e.spiral > .5) ? e : Object.assign({}, e, gz);
    const look = Object.assign({}, base, { l: eye(base.l), r: eye(base.r), tear: null });
    return window.RoomieDance ? window.RoomieDance.apply(look, R.who) : look;
  }
  /* a z, drawn rather than typed */
  function zee(c, x, y, s){ c.beginPath(); c.moveTo(x - s/2, y - s/2); c.lineTo(x + s/2, y - s/2); c.lineTo(x - s/2, y + s/2); c.lineTo(x + s/2, y + s/2); c.stroke(); }

  let visible = true, ps = still ? 1 : 0, lastT = T();
  const header = document.querySelector(".bar canvas[data-roomie]");
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; }).observe(stick);
  function frame(){
    requestAnimationFrame(frame);
    const sb = sec.getBoundingClientRect(), vw = stick.clientWidth, vh = stick.clientHeight;
    const on = sb.bottom > vh*.5 && sb.top < vh;
    if(on !== document.body.classList.contains("mac-on")){ document.body.classList.toggle("mac-on", on); if(header) header.inert = on; }
    if(!visible || document.hidden) return;
    const D = Math.min(2, devicePixelRatio || 1), t = T(), dt = Math.min(.1, t - lastT); lastT = t;
    if(cv.width !== Math.round(vw*D) || cv.height !== Math.round(vh*D)){ cv.width = Math.round(vw*D); cv.height = Math.round(vh*D); }
    /* the scroll gives where the story should be; the scene glides there, so a wheel's steps or a jump never jerk it */
    const goal = still ? 1 : clamp(-sb.top/Math.max(1, sb.height - vh));
    ps += (goal - ps)*(1 - Math.exp(-dt*7)); if(Math.abs(goal - ps) < .0004) ps = goal;
    const p = ps;
    const open = ease(map(p, .02, .3)), light = map(p, .26, .42), zoom = ease(map(p, .4, .66));
    flight = ease(map(p, .27, .43)); quiet = zoom;
    if(!awake && p > .6){ awake = true; wokeAt = t; R.love(); }
    if(awake && p < .48) awake = false;
    if(!still){ intro.style.opacity = String(1 - map(p, .2, .34)); intro.style.transform = "translateY(" + (-24*map(p, .2, .34)) + "px)"; }
    const oa = map(p, .64, .74); outro.style.opacity = String(oa); outro.style.pointerEvents = oa > .5 ? "" : "none";

    /* the laptop's size and place: below the headline, as big as fits */
    const ib = intro.getBoundingClientRect(), top0 = Math.min(vh*.45, ib.bottom - stick.getBoundingClientRect().top + 24), bot0 = vh*.96;
    const W = Math.min(vw*.64, 1080, (bot0 - top0)/.93)     /* the near edge of the base is about 1.4 lids wide */, cx = vw/2, mid = (top0 + bot0)/2, hy = mid + .2*W;
    const P = (X, Y, Z) => { const s = -camZ/(Z - camZ); return [cx + W*X*s, hy + W*((Y - camY)*s + camY)]; };
    /* the lid starts half shut, the screen dark; when the pointer comes near it gives a little start */
    if(mouse && open < .5){ const n = Math.hypot(mouse.x - cx, mouse.y - (hy - W*.15)) < W*.6; if(n && !near){ twitchAt = t; if(!peekAmount(t)) peekAt = t + .25; } near = n; } else near = false;
    if(t - peekAt > 1.5) peekAt = t + 3.2 + Math.random()*3;
    const tw = t - twitchAt < .5 ? Math.sin(Math.PI*(t - twitchAt)/.5) : 0;
    const th = Math.max(0, (1 - open)*62*Math.PI/180 - .06*tw*(1 - open));
    /* where their eyes are in the bar before the camera moves; the camera brings them close, the line and the buttons right under them */
    const d0 = { dx: cx - W/2 + W*BEZ, dy: hy - W*LID_H + W*BEZ, dw: W*(1 - 2*BEZ) };
    const E = { x: d0.dx + eyeAt.x*d0.dw/SW, y: d0.dy + eyeAt.y*d0.dw/SW };
    const target = Math.max(56, Math.min(112, vw*.065)), Zmax = target/(2*R0*d0.dw/SW), Zf = 1 + (Zmax - 1)*zoom;
    /* the close-up: the bar with them, and right under it the line and the buttons, centred together below the page's own bar */
    const oh = outro.offsetHeight, half = target*BAR/(4*R0), group = 2*half + 24 + oh, gTop = still ? Math.max(ib.bottom - stick.getBoundingClientRect().top + 12, 32) : Math.min(32 + Math.max(0, (vh - 32 - group)/2), 32 + .55*W*BEZ*target/(2*R0*(1 - 2*BEZ)*W/SW));   /* the lid's rim stays hidden under the page's bar */
    const F = { x: vw < 700 ? vw*.5 : vw*.58, y: gTop + half }, at = { x: E.x + (F.x - E.x)*zoom, y: E.y + (F.y - E.y)*zoom };
    outro.style.top = Math.round(F.y + half + 24) + "px";
    face = zoom > .9 ? { x: at.x, y: at.y, r: target*1.3 } : null;

    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, vw, vh);
    g.translate(at.x, at.y); g.scale(Zf, Zf); g.translate(-E.x, -E.y);
    const acc = ACC[R.who] || ACC.madam, breath = .5 + .5*Math.sin(t*1.25);
    /* the room: a lamp somewhere above, a pool of its light on the desk */
    const lamp = g.createRadialGradient(cx, hy - W*.3, 0, cx, hy - W*.3, W*1.25);
    lamp.addColorStop(0, "rgba(88,76,170,.26)"); lamp.addColorStop(.55, "rgba(52,46,104,.1)"); lamp.addColorStop(1, "rgba(14,15,20,0)");
    g.fillStyle = lamp; g.fillRect(cx - W*1.3, hy - W*1.6, W*2.6, W*2.6);
    /* the desk itself: a dark surface that fades out into the room behind */
    const dk = [P(-2.6, 0, 1.6), P(2.6, 0, 1.6), P(2.6, 0, -1.5), P(-2.6, 0, -1.5)], dkg = g.createLinearGradient(0, dk[0][1], 0, dk[2][1]);
    dkg.addColorStop(0, "rgba(40,40,62,0)"); dkg.addColorStop(.35, "rgba(40,40,62,.5)"); dkg.addColorStop(1, "rgba(26,26,38,.7)");
    poly(g, dk); g.fillStyle = dkg; g.fill();
    const pc = P(0, 0, -.38); g.save(); g.translate(pc[0], pc[1]); g.scale(1, .26);
    const pool = g.createRadialGradient(0, 0, 0, 0, 0, W*1.05); pool.addColorStop(0, "rgba(160,148,240,.16)"); pool.addColorStop(.6, "rgba(120,108,210,.06)"); pool.addColorStop(1, "rgba(120,108,210,0)");
    g.fillStyle = pool; g.beginPath(); g.arc(0, 0, W*1.05, 0, Math.PI*2); g.fill(); g.restore();
    /* its shadow on the desk */
    const sp = P(0, THICK, -DEPTH*.5), sg = g.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], W*.75);
    sg.addColorStop(0, "rgba(0,0,0,.55)"); sg.addColorStop(1, "rgba(0,0,0,0)"); g.save(); g.translate(sp[0], sp[1]); g.scale(1, .22); g.translate(-sp[0], -sp[1]);
    g.fillStyle = sg; g.beginPath(); g.arc(sp[0], sp[1], W*.75, 0, Math.PI*2); g.fill(); g.restore();
    /* the base: the deck, the keyboard, the trackpad, the front edge (once the camera is close it is off screen) */
    if(zoom < .98){
      const hb = BASE_W/2, deck = [P(-hb, 0, 0), P(hb, 0, 0), P(hb, 0, -DEPTH), P(-hb, 0, -DEPTH)];
      const dg = g.createLinearGradient(0, deck[0][1], 0, deck[2][1]); dg.addColorStop(0, "#23252c"); dg.addColorStop(1, "#353842");
      poly(g, deck); g.fillStyle = dg; g.fill();
      poly(g, [P(-.43, 0, -.05), P(.43, 0, -.05), P(.43, 0, -.36), P(-.43, 0, -.36)]); g.fillStyle = "#141519"; g.fill();
      g.fillStyle = "#24262d";
      for(let row = 0; row < 6; row++) for(let col = 0; col < 14; col++){
        const z0 = -.06 - row*.05, z1 = z0 - .042, x0 = -.42 + col*.06, x1 = x0 + .052;
        poly(g, [P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)]); g.fill(); }
      poly(g, [P(-.2, 0, -.41), P(.2, 0, -.41), P(.2, 0, -.66), P(-.2, 0, -.66)]); g.fillStyle = "#2c2e37"; g.fill();
      g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 1/Zf; g.stroke();
      /* the screen's light on the keys: their glow while they sleep, the whole screen once it is on */
      const lp = P(0, 0, -.1); g.save(); g.translate(lp[0], lp[1]); g.scale(1, .32);
      const la = (1 - light)*(.3 + .12*breath) + light*.16, lgl = g.createRadialGradient(0, 0, 0, 0, 0, W*.6);
      lgl.addColorStop(0, "rgba(" + acc + "," + la.toFixed(3) + ")"); lgl.addColorStop(1, "rgba(" + acc + ",0)");
      g.fillStyle = lgl; g.beginPath(); g.arc(0, 0, W*.6, 0, Math.PI*2); g.fill(); g.restore();
      const fe = [P(-hb, 0, -DEPTH), P(hb, 0, -DEPTH), P(hb*.985, THICK, -DEPTH), P(-hb*.985, THICK, -DEPTH)];
      const fg = g.createLinearGradient(0, fe[0][1], 0, fe[2][1]); fg.addColorStop(0, "#4a4d58"); fg.addColorStop(1, "#1d1f25");
      poly(g, fe); g.fillStyle = fg; g.fill();
      poly(g, [P(-.07, 0, -DEPTH), P(.07, 0, -DEPTH), P(.06, THICK*.45, -DEPTH), P(-.06, THICK*.45, -DEPTH)]); g.fillStyle = "#1f2127"; g.fill();
      /* the hinge */
      poly(g, [P(-.46, 0, 0), P(.46, 0, 0), P(.46, -.012, .004), P(-.46, -.012, .004)]); g.fillStyle = "#121317"; g.fill();
    }

    /* the lid: in strips while it turns, then flat and sharp once it stands */
    const row = v => { const Y = -v*LID_H*Math.cos(th), Z = -v*LID_H*Math.sin(th), a = P(-.5, Y, Z), b = P(.5, Y, Z); return { y: a[1], x0: a[0], x1: b[0] }; };
    const r0 = row(0), r1 = row(1), front = r1.y < r0.y - .5;
    stretch = Math.abs(r0.y - r1.y)/(W*LID_H);
    /* where their sleeping face is, on the page: the z's rise from there and a peek looks out from there */
    const fs = faceSpot(), fr = row(1 - (BEZ + fs.y*(1 - 2*BEZ)/SW)/LID_H), fx = fr.x0 + (fr.x1 - fr.x0)*(BEZ + fs.x/SW*(1 - 2*BEZ));
    sleepPt = { x: (fx - E.x)*Zf + at.x, y: (fr.y - E.y)*Zf + at.y };
    const look = lookNow(t, at);
    if(th < .002){ drawLidFront(g, cx - W/2, hy - W*LID_H, W, light, look); }
    else if(front){
      const TW = Math.max(2, Math.round(W*D)), TH = Math.max(2, Math.round(W*LID_H*D));
      if(tex.width !== TW || tex.height !== TH){ tex.width = TW; tex.height = TH; }
      tg.setTransform(D, 0, 0, D, 0, 0); tg.clearRect(0, 0, W, W*LID_H); drawLidFront(tg, 0, 0, W, light, look);
      const N = Math.max(40, Math.min(160, Math.round(Math.abs(r0.y - r1.y)/2)));
      for(let i = 0; i < N; i++){ const a = row(i/N), b = row((i + 1)/N), sy = (1 - (i + 1)/N)*TH;
        const w = ((a.x1 - a.x0) + (b.x1 - b.x0))/2, yTop = Math.min(a.y, b.y), h = Math.abs(a.y - b.y) + .7;
        g.drawImage(tex, 0, sy, TW, TH/N, cx - w/2, yTop, w, h); }
    } else {
      const lid = [[r0.x0, r0.y], [r0.x1, r0.y], [r1.x1, r1.y], [r1.x0, r1.y]];
      const lg = g.createLinearGradient(0, r0.y, 0, r1.y); lg.addColorStop(0, "#2a2c33"); lg.addColorStop(1, "#464a55");
      poly(g, lid); g.fillStyle = lg; g.fill(); g.strokeStyle = "rgba(255,255,255,.1)"; g.lineWidth = 1; g.stroke();
    }
    /* they are asleep in there: z's rise from them, and stop as they wake and go home to the bar */
    const zf = 1 - map(flight, 0, .35), fpx = (fr.x1 - fr.x0)/SW*(1 - 2*BEZ), rr = fs.r*fpx;
    if(zf > 0 && !still){ g.save(); g.lineCap = g.lineJoin = "round";
      for(let i = 0; i < 3; i++){ const u = (t*.28 + i/3) % 1, sz = rr*(.45 + .5*u);
        g.globalAlpha = zf*Math.sin(u*Math.PI)*.9*(1 - .7*peekAmount(t)); g.strokeStyle = i === 1 ? "rgb(" + acc + ")" : "#f2f1ec"; g.lineWidth = Math.max(1.2, sz*.2);
        zee(g, fx + rr*(2.7 + 1.6*u) + Math.sin(u*5 + i)*rr*.25, fr.y - rr*stretch*(1.1 + 4.2*u), sz); }
      g.restore(); }
  }
  requestAnimationFrame(frame);

  /* keyboard: a button of the scene getting focus skips the story to its end, where the buttons are */
  outro.addEventListener("focusin", () => { if(ps < .7) scrollTo({ top: sec.offsetTop + sec.offsetHeight - stick.clientHeight, behavior: still ? "auto" : "smooth" }); });

  /* a click on them, once they are close, is a poke */
  const onFace = e => { if(!face) return false; const b = cv.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - face.x, e.clientY - b.top - face.y) < face.r; };
  cv.addEventListener("click", e => { if(onFace(e) && !(window.RoomieDance && window.RoomieDance.amount > .02)) R.poke(); });
  cv.addEventListener("pointermove", e => { cv.style.cursor = onFace(e) ? "pointer" : ""; });

  /* the song: they dance in the laptop's bar, and in the page's own bar once the scene is over */
  const play = document.querySelector("[data-play]");
  if(play) play.addEventListener("click", () => window.RoomieDance && window.RoomieDance.toggle());
  document.addEventListener("roomie-dance", e => { if(!play) return; play.setAttribute("aria-pressed", String(e.detail));
    play.querySelector("span").textContent = e.detail ? "Stop the music" : "Put a song on"; });
})();

/* Who moves in: each of them big on their card, alive, looking at you. The one who lives here feels what the bar feels
   (hearts when chosen, a poke); the other one only watches. Click a face to poke it. */
(function(){
  const R = window.Roomie, cvs = [...document.querySelectorAll("canvas[data-face]")];
  if(!R || !cvs.length) return;
  let mouse = null; addEventListener("pointermove", e => { if(e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY }; });
  const shown = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? shown.add(e.target) : shown.delete(e.target)));
  cvs.forEach(cv => { io.observe(cv);
    cv.addEventListener("click", () => { if(cv.dataset.face === R.who) R.poke(); else { const b = document.querySelector('[data-who="' + cv.dataset.face + '"]'); if(b) b.click(); } }); });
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
      if(!mine) Object.assign(look, { squash: 0, hop: 0 });
      const RD = window.RoomieDance; if(RD && mine) look = RD.apply(look, who);
      g.save(); if(RD && mine) RD.transform(g, cx, cy, R0, look); R.drawFace(g, cx, cy, R0, look, who); g.restore();
      cv.style.cursor = "pointer"; });
  }
  requestAnimationFrame(frame);
})();
