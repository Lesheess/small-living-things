/* The first screen in 3D (lab, 2026-12-03): a MacBook made in three.js, on a desk in a dark room, almost shut. They live inside:
   now and then they lift the lid from within and look out, light spilling on the desk, then let it fall with a bump.
   Scroll: they push it open, the screen lights up, they jump from the middle of the screen into the menu bar, the camera comes close.
   The eyes are the site's own, drawn in code (roomie.js), painted onto the screen. Needs roomie.js first; dance.js to dance.
   Markup: section.mac > .stick > [data-mac3d] + .intro + .outro (as on the site). */
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/three/RoundedBoxGeometry.js";
import { RoomEnvironment } from "./vendor/three/RoomEnvironment.js";

const R = window.Roomie, sec = document.querySelector(".mac");
if(R && sec) start();

function start(){
  const stick = sec.querySelector(".stick"), host = sec.querySelector("[data-mac3d]"), intro = sec.querySelector(".intro"), outro = sec.querySelector(".outro");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = () => performance.now()/1000, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a)*u;
  const ease = u => u < .5 ? 4*u*u*u : 1 - Math.pow(-2*u + 2, 3)/2, map = (x, a, b) => clamp((x - a)/(b - a));
  const BG = 0x0e0f14, ACC = { madam: [143, 128, 235], gentleman: [143, 166, 186] };

  /* ---------- renderer, room ---------- */
  /* no WebGL: the scene stays a plain first screen with its words and buttons */
  let renderer; try{ renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }catch(e){ sec.classList.add("flat"); document.body.classList.remove("mac-on"); return; }
  sec.classList.remove("flat"); sec.classList.add("live"); document.body.classList.add("mac-on");   /* they are in the laptop from the start, not in the page's bar */
  if(!still) outro.style.opacity = "0";
  renderer.setClearColor(BG, 1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(BG, 2.6, 5.5);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .28;
  const camera = new THREE.PerspectiveCamera(28, 1, .05, 30);

  const desk = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x14151d, roughness: .55, metalness: 0 }));
  desk.rotation.x = -Math.PI/2; desk.receiveShadow = true; scene.add(desk);
  const hemi = new THREE.HemisphereLight(0x9aa0c4, BG, .22); scene.add(hemi);
  const key = new THREE.SpotLight(0xe9ecff, 70, 0, .36, 1, 2); key.position.set(-1.2, 2.6, 1.6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0003; key.shadow.normalBias = .01; key.shadow.radius = 5; key.shadow.camera.near = .5; key.shadow.camera.far = 7;
  scene.add(key, key.target);
  /* a cool rim from behind, aimed at the lid only, so the desk stays dark */
  const rim = new THREE.SpotLight(0x8e98d8, 14, 0, .2, 1, 2); rim.position.set(1.6, 1.4, -2.6); rim.target.position.set(0, .3, -.3); scene.add(rim, rim.target);

  /* ---------- the laptop ---------- */
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x7d818c, metalness: .9, roughness: .34 });
  const mac = new THREE.Group(); scene.add(mac);
  const BH = .036, BD = .7;
  const base = new THREE.Mesh(new RoundedBoxGeometry(1, BH, BD, 4, .012), alu); base.position.y = BH/2; base.castShadow = base.receiveShadow = true; mac.add(base);
  const well = new THREE.Mesh(new THREE.PlaneGeometry(.86, .3), new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: .85 }));
  well.rotation.x = -Math.PI/2; well.position.set(0, BH + .0004, -.155); mac.add(well);
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(.053, .007, .043, 2, .004), new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: .5, metalness: .1 }), 84);
  { const m = new THREE.Matrix4(); let i = 0; for(let r = 0; r < 6; r++) for(let c = 0; c < 14; c++){ m.makeTranslation(-.43 + .0307 + c*.0614, BH + .0035, -.305 + .025 + r*.05); keys.setMatrixAt(i++, m); } }
  keys.castShadow = true; keys.receiveShadow = true; mac.add(keys);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(.42, .26), new THREE.MeshPhysicalMaterial({ color: 0x30333b, metalness: .5, roughness: .26 }));
  pad.rotation.x = -Math.PI/2; pad.position.set(0, BH + .0004, .185); mac.add(pad);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .86, 16), new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: .5 }));
  hinge.rotation.z = Math.PI/2; hinge.position.set(0, BH, -BD/2 + .004); mac.add(hinge);

  const LH = .66, DW = .976, DH = .628, DY = .02 + DH/2, PT = DW/1440, SW = 1440, SH = 926, BAR = 32;
  const lid = new THREE.Group(); lid.position.set(0, BH, -BD/2); mac.add(lid);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(1, LH, .011, 4, .009), alu); shell.position.set(0, LH/2, -.0055); shell.castShadow = true; lid.add(shell);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(.99, .652), new THREE.MeshBasicMaterial({ color: 0x030304 }));
  bezel.position.set(0, LH/2, .0003); lid.add(bezel);
  /* the screen is three layers painted once (the clock once a minute) and faded on the GPU: repainting a big canvas every frame stuttered.
     The black under them is the bezel itself: the screen while it is off. */
  const layer = (w, h, z, size) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size ? size[0] : DW, size ? size[1] : DH), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    m.position.set(0, DY, z); lid.add(m); return { cv, g: cv.getContext("2d"), tx, m }; };
  const wall = layer(2048, Math.round(2048*SH/SW), .0007), menu = layer(2048, Math.round(2048*BAR*2/SW), .0009, [DW, BAR*2*PT]);
  menu.m.position.y = DY + DH/2 - BAR*PT;
  const wifi = layer(256, 128, .00095, [64*PT, 32*PT]);                            /* the wi-fi on its own: it stays in the close-up, so the bar reads as a menu bar */
  const halo = layer(256, 256, .001, [1, 1]);                                         /* their glow on the dark screen */
  /* transparent layers are drawn in this order, whatever the camera's distance to each (sorting hid the face behind the wallpaper) */
  wall.m.renderOrder = 1; menu.m.renderOrder = 2; wifi.m.renderOrder = 2; halo.m.renderOrder = 3;
  /* their face: its own small canvas, laid on the screen, so it stays sharp when the camera is close */
  const FW = 768, FHt = 384, FR = 96, FCY = 200, fc = document.createElement("canvas"); fc.width = FW; fc.height = FHt; const fg = fc.getContext("2d");
  const faceTex = new THREE.CanvasTexture(fc); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
  face.position.z = .0011; face.renderOrder = 4; lid.add(face);
  const glow = new THREE.PointLight(0x8f80eb, 1, 1.8, 2); glow.position.set(0, .34, .14); lid.add(glow);

  /* a point of the screen, in points, to the lid's own frame */
  const onLid = (x, y) => new THREE.Vector3(-DW/2 + x*PT, DY + DH/2 - y*PT, 0);

  /* ---------- the screen: wallpaper and bar; the menu, clock and wi-fi; their glow while the screen is off ---------- */
  let eyeAt = { x: SW - 191, y: BAR/2 }, menuKey = "", haloWho = "";
  const fontOK = document.fonts ? document.fonts.ready : Promise.resolve();
  (function paintWall(){ const c = wall.g, k = wall.cv.width/SW; c.setTransform(k, 0, 0, k, 0, 0);
    const bg = c.createLinearGradient(0, 0, 0, SH); bg.addColorStop(0, "#2b3058"); bg.addColorStop(1, "#141625"); c.fillStyle = bg; c.fillRect(0, 0, SW, SH);
    const gl = c.createRadialGradient(SW*.7, SH*.95, 20, SW*.7, SH*.95, SW*.75); gl.addColorStop(0, "rgba(124,104,232,.42)"); gl.addColorStop(1, "rgba(124,104,232,0)"); c.fillStyle = gl; c.fillRect(0, 0, SW, SH);
    c.fillStyle = "rgba(12,13,22,.6)"; c.fillRect(0, 0, SW, BAR);
    c.fillStyle = "#000"; c.beginPath(); const nw = 188, nx = SW/2 - nw/2, nr = 10;
    c.moveTo(nx, 0); c.lineTo(nx, BAR - nr); c.quadraticCurveTo(nx, BAR + 2, nx + nr, BAR + 2); c.lineTo(nx + nw - nr, BAR + 2); c.quadraticCurveTo(nx + nw, BAR + 2, nx + nw, BAR - nr); c.lineTo(nx + nw, 0); c.fill();
    wall.tx.needsUpdate = true; })();
  function paintMenu(){ const c = menu.g, k = menu.cv.width/SW; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, SW, BAR*2);
    c.textBaseline = "middle"; c.fillStyle = "rgba(255,255,255,.82)";
    let x = 22; ["Finder", "File", "Edit", "View", "Window"].forEach((w, i) => { c.font = (i ? "500" : "700") + " 14px 'Golos Text', -apple-system, sans-serif"; c.fillText(w, x, BAR/2 + 1); x += c.measureText(w).width + 22; });
    c.font = "500 14px 'Golos Text', -apple-system, sans-serif"; c.textAlign = "right"; c.fillStyle = "rgba(255,255,255,.9)";
    const d = new Date(), clock = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + "  " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    c.fillText(clock, SW - 18, BAR/2 + 1); const cw = c.measureText(clock).width; c.textAlign = "left";
    const wx = SW - 18 - cw - 24, w = wifi.g; w.setTransform(4, 0, 0, 4, 0, 0); w.clearRect(0, 0, 64, 32);
    w.strokeStyle = "rgba(255,255,255,.9)"; w.lineWidth = 1.7; w.lineCap = "round";
    [10, 6.4, 2.8].forEach(r => { w.beginPath(); w.arc(32, 21, r, -Math.PI*.78, -Math.PI*.22); w.stroke(); });
    const wp = onLid(wx, BAR/2); wifi.m.position.set(wp.x, wp.y, .00095); wifi.tx.needsUpdate = true;
    eyeAt = { x: wx - 44, y: BAR/2 }; menu.tx.needsUpdate = true; }
  fontOK.then(() => { menuKey = ""; W = 0; });   /* the real font changes the text widths and the heights read on resize */
  function paintHalo(){ const c = halo.g, acc = ACC[R.who] || ACC.madam; c.clearRect(0, 0, 256, 256);
    const gl = c.createRadialGradient(128, 128, 0, 128, 128, 128); gl.addColorStop(0, "rgba(" + acc + ",.38)"); gl.addColorStop(1, "rgba(" + acc + ",0)");
    c.fillStyle = gl; c.fillRect(0, 0, 256, 256); halo.tx.needsUpdate = true; }

  /* ---------- how they look ---------- */
  let mouse = null; addEventListener("pointermove", e => { if(e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY }; });
  let facePx = null, sac = { x: 0, y: .25 }, sacAt = 0, crouch = 0, falling = false, airNow = 0, gaze = { px: 0, py: .25 }, gazeT = 0;
  function lookNow(t, inBar){
    const base = R.look; if(!base) return null;
    const from = facePx || { x: innerWidth/2, y: innerHeight/2 };
    /* in the lid they look at the pointer if there is one, else about the room; at home in the bar, at the pointer */
    if(t > sacAt){ sac = { x: (Math.random()*2 - 1)*.6, y: -.1 + Math.random()*.5 }; sacAt = t + 1.4 + Math.random()*2.2; }
    let want = { px: sac.x, py: sac.y };
    if(mouse){ let dx = mouse.x - from.x, dy = mouse.y - from.y; const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d/320)*.68; want = { px: dx/d*k, py: dy/d*k }; }
    /* the gaze glides to where they want to look, it never jumps */
    const gdt = Math.min(.1, t - gazeT); gazeT = t; const ga = 1 - Math.exp(-gdt*(R.who === "madam" ? 7 : 4));
    gaze.px += (want.px - gaze.px)*ga; gaze.py += (want.py - gaze.py)*ga;
    const gz = { px: gaze.px, py: gaze.py };
    /* in the lid they are only curious: open eyes, their own blinks, none of the page's hearts or tears */
    const eye = inBar ? (e => (e.closed || e.spiral > .5) ? e : Object.assign({}, e, gz))
      : (e => Object.assign({}, e, { closed: e.closed === "blink" ? "blink" : null, heart: 0, spiral: 0, ang: 0, up: 0, pupil: .44 }, gz));
    let look = Object.assign({}, base, { l: eye(base.l), r: eye(base.r), tear: null }, inBar ? {} : { squash: 0, hop: 0 });
    /* a squint as they crouch to jump; a quick shut as the lid comes down on them */
    if(crouch > .3 || falling){ const c = crouch > .3 ? "joy" : "blink"; look = Object.assign({}, look, { l: Object.assign({}, look.l, { closed: c }), r: Object.assign({}, look.r, { closed: c }) }); }
    /* in the air: eyes wide, looking where they are going */
    if(airNow > .05){ const wide = e => Object.assign({}, e, { closed: null, heart: 0, spiral: 0, up: 0, pupil: .5, px: home ? .6 : -.3, py: home ? -.6 : .6 });
      look = Object.assign({}, look, { l: wide(look.l), r: wide(look.r) }); }
    return inBar ? R.petted(window.RoomieDance ? window.RoomieDance.apply(look, R.who) : look, R.who) : look;
  }
  const faceMem = {};
  function paintFace(look, sx, sy){
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, FW, FHt); if(!look) return;
    look = R.settle(faceMem, look, performance.now()/1000);
    const RD = window.RoomieDance, cx = FW/2;
    if(RD && look.beat != null) RD.notes(fg, cx, FCY, FR, look, R.who);
    fg.save(); fg.translate(cx, FCY + FR*1.05); fg.scale(sx, sy); fg.translate(-cx, -(FCY + FR*1.05));   /* squash and stretch from their feet */
    if(RD) RD.transform(fg, cx, FCY, FR, look); R.drawFace(fg, cx, FCY, FR, look); fg.restore();
    faceTex.needsUpdate = true;
  }

  /* ---------- the story ---------- */
  const R0 = 6.6, RB = 70, SPOT = { x: SW/2, y: SH*.3 };
  const header = document.querySelector(".bar canvas[data-roomie]");
  if(header) header.inert = document.body.classList.contains("mac-on");   /* unseen, so not a stop for the keyboard either */
  let visible = true, ps = still ? 1 : 0, lastT = T(), W = 0, H = 0, hitR = 0, introBottom = 0, outroH = 0, stillH = 0;
  /* the lid is a spring they push: up when they lift it, down with a bump when they let go */
  let lidA = 1, lidV = 0, lidUp = false, lidUntil = T() + .6, liftTo = 24, near = false, jolt = 0, poked = false, scrolled = still;
  /* the jump: from their spot in the screen to the menu bar, and back when you scroll up */
  let home = still, jumpAt = -9, loved = false, jumpHold = null;
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; }).observe(stick);
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), tmp = new THREE.Vector3();
  const project = v => { tmp.copy(v).project(camera); return { x: (tmp.x + 1)/2*W, y: (1 - tmp.y)/2*H }; };
  const CROUCH = .16, FLY = .5;

  function frame(){
    requestAnimationFrame(frame);
    const sb = sec.getBoundingClientRect(), vw = stick.clientWidth, vh = stick.clientHeight;
    const on = sb.bottom > vh - 24 && sb.top < vh;
    if(on !== document.body.classList.contains("mac-on")){ document.body.classList.toggle("mac-on", on); if(header) header.inert = on; }
    if(!visible || document.hidden) return;
    const t = T(), dt = Math.min(.1, t - lastT); lastT = t;
    const D = Math.min(1.5, devicePixelRatio || 1);
    if(vw !== W || vh !== H){ W = vw; H = vh; introBottom = intro.offsetTop + intro.offsetHeight; outroH = outro.offsetHeight; renderer.setPixelRatio(D); renderer.setSize(W, H, false); camera.aspect = W/H; }
    const goal = still ? 1 : clamp(-sb.top/Math.max(1, sb.height - vh));
    ps += (goal - ps)*(1 - Math.exp(-dt*6)); if(Math.abs(goal - ps) < .0004) ps = goal;
    const p = ps, open = 1 - Math.pow(1 - map(p, .02, .27), 2.2), light = map(p, .17, .3), zoom = ease(map(p, .34, .64));
    if(!still){ const io = map(p, .015, .1); intro.style.opacity = String(1 - io); intro.style.transform = "translateY(" + (-24*io) + "px)";
      intro.style.visibility = io >= 1 ? "hidden" : ""; }   /* the words make way as the lid comes up */
    const oa = map(p, .58, .68); outro.style.opacity = String(oa); outro.style.pointerEvents = oa > .5 ? "" : "none";

    /* the lid. Shut, they lift it now and then and look out; the pointer coming near (or a click) brings them out at once */
    const closed = open < .02;
    const n = closed && mouse && facePx && Math.hypot(mouse.x - facePx.x, mouse.y - facePx.y) < Math.min(W, H)*.3;
    if(closed && !still){
      if(!lidUp && (t > lidUntil || (n && !near) || poked)){ lidUp = true; liftTo = n || poked ? 30 : 20 + Math.random()*7; lidUntil = t + (n || poked ? 3.2 : 2.4 + Math.random()*1.8); }
      else if(lidUp && poked){ liftTo = 31; lidUntil = Math.max(lidUntil, t + 3.2); }   /* a click while they are out keeps them out */
      else if(lidUp && t > lidUntil && !(n && t < lidUntil + 3)){ lidUp = false; lidUntil = t + (Math.random() < .15 ? .9 : scrolled ? 4 + Math.random()*4 : 2.2 + Math.random()*2); }
    } else if(open > .6) lidUp = false;
    if(p > .02) scrolled = true;
    near = !!n; poked = false;
    const tgt = lerp(lidUp ? liftTo : 1.8, 106, open), steps = Math.ceil(dt/.006), h = dt/steps;
    for(let i = 0; i < steps; i++){ const upw = tgt > lidA, k = upw ? 42 : 150, c = upw ? 11.5 : 13;   /* up slowly and carefully; down by its own weight */
      lidV += (k*(tgt - lidA) - c*lidV)*h; lidA += lidV*h;
      if(lidA < .5 && lidV < 0){ if(lidV < -20) jolt = Math.min(1, Math.max(jolt, -lidV/140)); lidA = .5; lidV = -lidV*.22; } }
    falling = !lidUp && lidV < -45 && open < .5;
    jolt *= Math.exp(-dt*12);
    lid.rotation.x = Math.PI/2 - lidA*Math.PI/180;
    mac.rotation.y = lerp(camera.aspect < 1 ? -.1 : -.24, 0, ease(map(p, 0, .4)));   /* a phone turns it less, so it fits */
    mac.position.y = .0025*jolt; mac.rotation.x = -.006*jolt;   /* one soft bump, no rattle */

    /* the jump */
    if(!home && p > .27){ home = true; jumpAt = t; }
    if(home && p < .2){ home = false; jumpAt = t; loved = false; }
    const ju = jumpHold != null ? jumpHold : t - jumpAt;
    crouch = ju < CROUCH ? Math.sin(Math.PI*ju/CROUCH) : 0;
    const uu = clamp((ju - CROUCH)/FLY), fu = ease(uu), f = home ? fu : 1 - fu;   /* 0 in their spot, 1 in the bar */
    const rise = home ? 1 - Math.pow(1 - uu, 2.4) : Math.pow(1 - uu, 2.4);         /* up first, then across: a hop, not a slide */
    const air = ju > CROUCH && ju < CROUCH + FLY ? Math.sin(Math.PI*(ju - CROUCH)/FLY) : 0, land = ju - CROUCH - FLY;
    airNow = air;
    const settle = land > 0 && land < .8 ? Math.exp(-land*6)*Math.cos(land*18) : 0;
    let sx = 1 + .16*crouch - .1*air + .18*settle, sy = 1 - .24*crouch + .22*air - .24*settle;
    const bulge = 1 + .4*air;                                                     /* coming out at you on the way */
    const fsPt = { x: lerp(SPOT.x, eyeAt.x, f), y: lerp(SPOT.y, eyeAt.y, rise), r: RB*Math.pow(R0/RB, f)*bulge };
    fsPt.y = Math.max(fsPt.y, fsPt.r*1.25*Math.max(1, sy));                      /* never over the bezel */
    if(home && zoom > .9 && !loved){ loved = true; R.love(); }
    if(zoom < .5) loved = false;

    const mk = String(new Date().getMinutes()); if(mk !== menuKey){ menuKey = mk; paintMenu(); }
    if(haloWho !== R.who){ haloWho = R.who; paintHalo(); }
    wall.m.material.opacity = light; menu.m.material.opacity = light*(1 - zoom); wifi.m.material.opacity = light*(1 - (W < 700 ? 1 : .45)*zoom);   /* on a phone it would be cut by the edge */
    const acc = ACC[R.who] || ACC.madam; glow.color.setRGB(acc[0]/255, acc[1]/255, acc[2]/255, THREE.SRGBColorSpace);
    /* their light: a slit under the lid, a pool on the desk when they lift it */
    const gap = clamp(Math.sin(lidA*Math.PI/180)/Math.sin(26*Math.PI/180));
    glow.position.set(0, LH*.72, .012 + .11*gap);
    glow.intensity = (1 - light)*1.1*Math.pow(clamp((lidA - 2.5)/23.5), 1.3) + light*.9;   /* shut, no light at all; it spills only as they lift the lid */

    /* the camera: low on the desk at first, looking into the gap; up as the lid opens; then close to them, facing the screen */
    scene.updateMatrixWorld(true);
    const aspectFit = Math.max(1, (camera.aspect < 1 ? 1.6 : 1.7)/(2*Math.tan(camera.fov*Math.PI/360)*2.3*camera.aspect));
    const oPos = v3(0, lerp(.24, .72, open), lerp(1.8, 2.05, open)).multiplyScalar(aspectFit), oLook = v3(0, lerp(.1, .3, open), lerp(0, -.12, open));
    scene.fog.near = 2.6*aspectFit; scene.fog.far = 5.5*aspectFit;   /* a phone puts the camera further back */
    const oS = { x: W/2, y: clamp((introBottom + H)/2 - H*.03, H*.45, H*.66) };
    /* close up: the eyes in the bar, the line and the buttons right under it, centred together below the page's own bar */
    const target = Math.max(60, Math.min(124, W*.072)), half = target*BAR/(4*R0), oh = outroH;
    const gTop = still ? introBottom : 32;   /* their menu bar right under the page's own: the bezel above it hides behind that */
    if(still){ const need = Math.ceil(gTop + 2*half + oh + 56); if(need !== stillH){ stillH = need; stick.style.minHeight = "max(100svh, " + need + "px)"; } }   /* a low window: the screen grows instead of cutting the buttons */
    const F = { x: W/2, y: gTop + half };
    const below = F.y + half, otop = Math.round(below + Math.max(24, (H - below - oh)*.4)) + "px";   /* the words in the middle of the screen under the bar */ if(outro.style.top !== otop) outro.style.top = otop;
    const eyeW = lid.localToWorld(onLid(eyeAt.x, eyeAt.y)), nrm = v3(0, 0, 1).transformDirection(lid.matrixWorld), upL = v3(0, 1, 0).transformDirection(lid.matrixWorld);
    const dist = 2*R0*PT*H/(target*2*Math.tan(camera.fov*Math.PI/360));
    /* the flight in: the distance shrinks by the same factor every moment, so they grow steadily instead of rushing up at the end;
       the camera turns to face the screen and looks at them early, so they stay the subject the whole way */
    const el = 1 - Math.pow(1 - zoom, 2.2), off = oPos.clone().sub(eyeW), d0 = off.length();
    const dir = off.normalize().lerp(nrm, el).normalize();
    camera.position.copy(eyeW).addScaledVector(dir, d0*Math.pow(dist/d0, zoom));
    camera.up.lerpVectors(v3(0, 1, 0), upL, el).normalize();
    const look3 = oLook.clone().lerp(eyeW, el); camera.lookAt(look3);
    /* keep them in the picture all the way: where they would be with the plain overview framing, moving straight to their place */
    camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const pe = project(eyeW), c0 = { x: W/2, y: H/2 };
    const S = { x: lerp(oS.x, F.x - pe.x + c0.x, el), y: lerp(oS.y, F.y - pe.y + c0.y, el) };
    camera.setViewOffset(W, H, W/2 - S.x, H/2 - S.y, W, H); camera.updateProjectionMatrix();

    /* their face on the lid; while the lid is low and seen edge-on, drawn taller so it still looks round from here */
    const fp = onLid(fsPt.x, fsPt.y), s = fsPt.r*PT;
    const fW = lid.localToWorld(fp.clone()), cosv = Math.abs(camera.position.clone().sub(fW).normalize().dot(nrm));
    const st = lerp(1, Math.min(1.9, 1/Math.max(.2, cosv)), 1 - f);
    face.scale.set(FW/FR*s, FHt/FR*s*st, 1); face.position.set(fp.x, fp.y - (FHt/2 - FCY)/FR*s*st, .0011);
    halo.m.scale.set(s*9, s*9*st, 1); halo.m.position.set(fp.x, fp.y, .001); halo.m.material.opacity = 1 - light;
    scene.environmentIntensity = lerp(.28, .06, zoom); key.intensity = 70*(1 - .95*zoom); rim.intensity = 14*(1 - zoom); hemi.intensity = .22*(1 - .9*zoom);
    scene.updateMatrixWorld(true);

    /* where their face is on the page: they look at the pointer from there, and a click there is a poke */
    const fpx = project(face.getWorldPosition(v3()));
    const edge = project(lid.localToWorld(onLid(fsPt.x + fsPt.r, fsPt.y))), rpx = Math.hypot(edge.x - fpx.x, edge.y - fpx.y);
    facePx = { x: fpx.x, y: fpx.y }; hitR = zoom > .9 ? rpx*2.6 : 0;
    paintFace(lookNow(t, home && f > .99), sx, sy);
    renderer.render(scene, camera);
  }
  /* the shaders are compiled before the first frame (off the main thread where the browser can), so a first visit does not
     stutter through their first peek; the peek is timed from then */
  let went = false;
  const go = () => { if(went) return; went = true; lidUntil = T() + .6; lastT = T(); frame(); sec.classList.add("ready"); };
  (renderer.compileAsync ? Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 700))]) : Promise.resolve()).then(go, go);

  /* shut, a click on the laptop brings them out; close, a click on them is a poke */
  const onFace = e => hitR > 0 && facePx && Math.hypot(e.clientX - facePx.x, e.clientY - facePx.y) < hitR;
  renderer.domElement.addEventListener("click", e => { if(ps < .02){ poked = true; return; } if(onFace(e) && !(window.RoomieDance && window.RoomieDance.amount > .02)) R.poke(); });
  renderer.domElement.addEventListener("pointermove", e => { renderer.domElement.style.cursor = onFace(e) || ps < .02 ? "pointer" : ""; });
  R.strokable(renderer.domElement, () => R.who, onFace, () => hitR*.12);
  /* keyboard: a button of the scene getting focus skips the story to its end */
  outro.addEventListener("focusin", () => { if(ps < .7) scrollTo({ top: sec.offsetTop + sec.offsetHeight - stick.clientHeight, behavior: still ? "auto" : "smooth" }); });
  /* the song */
  const play = document.querySelector("[data-play]");
  if(play) play.addEventListener("click", () => window.RoomieDance && window.RoomieDance.toggle());
  document.addEventListener("roomie-dance", e => { if(!play) return; play.setAttribute("aria-pressed", String(e.detail));
    play.querySelector("span").textContent = e.detail ? "Stop the music" : "Put a song on"; });
}
