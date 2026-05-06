/**
 * AKIRA アキラ — app.js
 * Three.js + GSAP ScrollTrigger + all interactive effects
 */

import * as THREE from 'three';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

/* Force scroll to top on every load — prevents URL hash (#features etc)
   from triggering ScrollTrigger mid-page before the user has scrolled */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

/* ══════════════════════════════════════════════════════════
   BOOT SEQUENCE
══════════════════════════════════════════════════════════ */
const ASCII_LOGO = [
  ' █████╗ ██╗  ██╗██╗██████╗  █████╗ ',
  '██╔══██╗██║ ██╔╝██║██╔══██╗██╔══██╗',
  '███████║█████╔╝ ██║██████╔╝███████║',
  '██╔══██║██╔═██╗ ██║██╔══██╗██╔══██║',
  '██║  ██║██║  ██╗██║██║  ██║██║  ██║',
  '╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝',
  '',
  '  ア キ ラ  ·  2 0 9 9  ·  未 来   ',
  ''
];

const BOOT_MSGS = [
  { text: '> AKIRA NEURAL SYSTEMS v2099.1 …………………… INIT',  delay: 60  },
  { text: '> Loading quantum firmware ……………………………… [  OK  ]', delay: 120 },
  { text: '> Neural core Ω-X9 (3nm / 280 TOPS) ………… [  OK  ]', delay: 100 },
  { text: '> Holographic display module ………………………… [ READY ]', delay: 120 },
  { text: '> Quantum camera array (200MP×5) ……………… [ LOCK  ]', delay: 100 },
  { text: '> BioLink 2.0 neural interface ………………… [ LINKED]', delay: 120 },
  { text: '> 7G quantum mesh ………………………………………………… [  OK  ]', delay: 100 },
  { text: '> Temporal displacement shielding …………… [ ACTV  ]', delay: 120 },
  { text: '> AKIRA OS v9.0 predictive core …………………… BOOT', delay: 100 },
  { text: '> SYSTEM INTEGRITY: ████████████ 100%',              delay: 80  },
  { text: '> WELCOME TO THE FUTURE. 未来へようこそ。',           delay: 200 },
];

async function runBoot() {
  const asciiEl = document.getElementById('boot-ascii');
  const logEl   = document.getElementById('boot-log');
  const barEl   = document.getElementById('boot-progress-bar');
  const pctEl   = document.getElementById('boot-pct');
  const bootEl  = document.getElementById('boot');
  const site    = document.getElementById('site');
  const sleep   = ms => new Promise(r => setTimeout(r, ms));

  let skipped = false;
  const skipHandler = () => { skipped = true; };
  document.addEventListener('keydown', skipHandler, { once: true });
  document.addEventListener('click',   skipHandler, { once: true });

  for (const line of ASCII_LOGO) {
    if (skipped) break;
    asciiEl.textContent += line + '\n';
    await sleep(80);
  }

  for (let i = 0; i < BOOT_MSGS.length; i++) {
    if (skipped) break;
    const msg  = BOOT_MSGS[i];
    const span = document.createElement('div');
    span.className   = 'boot-line ok';
    span.textContent = msg.text;
    logEl.appendChild(span);
    logEl.scrollTop  = logEl.scrollHeight;
    const pct = Math.round(((i + 1) / BOOT_MSGS.length) * 100);
    barEl.style.width  = pct + '%';
    pctEl.textContent  = pct + '%';
    await sleep(msg.delay);
  }

  if (!skipped) await sleep(400);
  document.removeEventListener('keydown', skipHandler);
  document.removeEventListener('click',   skipHandler);

  bootEl.classList.add('boot-exit');
  site.classList.remove('site-hidden');
  gsap.fromTo('#site', { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power2.out' });
  await sleep(900);
  bootEl.style.display = 'none';
}

/* ══════════════════════════════════════════════════════════
   THREE.JS SCENE
══════════════════════════════════════════════════════════ */
let scene, camera, renderer, phoneGroup, clock;
let glowMat;
let grid;
let particleGroups = [];

const phoneState = { posX:0, posY:0, posZ:0, rotX:0, rotY:0, rotZ:0, scale:1.0 };
let overrideSpin = false; // true during Konami spin — bypasses lerp on rotation.y

/* Glow color configs — tween glowMat, not the phone image */
const GLOW_CONFIGS = {
  obsidian: { color: new THREE.Color(0x00F0FF), opacity: 0.4 },
  chrome:   { color: new THREE.Color(0xFFFFFF), opacity: 0.8 },
  crimson:  { color: new THREE.Color(0xFF003C), opacity: 0.6 },
  neo:      { color: new THREE.Color(0x00F0FF), opacity: 1.0 },
};

/* White radial gradient — tinted via glowMat.color for color-section changes */
function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
  grad.addColorStop(0,   'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  grad.addColorStop(1,   'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

/* Subtle vertical scanline texture — makes the phone feel screen-displayed */
function makeCRTTexture() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 512;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, y, 4, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 30);
  return tex;
}

function initThree() {
  clock  = new THREE.Clock();
  scene  = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 6);

  const canvas = document.getElementById('three-canvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  buildPhone();
  buildParticles();
  buildGrid();

  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  animate();
}

/* ── Phone image plane + glow halo ────────────── */
function buildPhone() {
  phoneGroup = new THREE.Group();
  scene.add(phoneGroup);

  /* Glow halo — behind the phone, white texture tinted red via .color */
  const glowGeo = new THREE.PlaneGeometry(5, 5);
  glowMat = new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    color: new THREE.Color(0xFF003C),
    transparent: true,
    blending: THREE.AdditiveBlending,
    opacity: 0.6,
    depthWrite: false,
  });
  const glowPlane = new THREE.Mesh(glowGeo, glowMat);
  glowPlane.position.z = -0.2;
  phoneGroup.add(glowPlane);

  /* Phone image — baked lighting, MeshBasicMaterial preserves it exactly */
  const tex = new THREE.TextureLoader().load('./phone.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  const phoneMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.01,
    side: THREE.DoubleSide,
  });
  /* 2.5 × 3.7 matches the portrait dual-phone aspect ratio */
  const phonePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.7), phoneMat);
  phoneGroup.add(phonePlane);

  /* CRT scanline overlay — 8% additive, gives a "on-screen" feel */
  const crtMat = new THREE.MeshBasicMaterial({
    map: makeCRTTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    opacity: 0.08,
    depthWrite: false,
  });
  const crtPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.7), crtMat);
  crtPlane.position.z = 0.01;
  phoneGroup.add(crtPlane);
}

/* ── Particles — 800 total, 2 size groups, upward drift ── */
function buildParticles() {
  particleGroups = [];
  const makeGroup = (count, spread, size, opacity) => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i*3]   = (Math.random()-0.5) * spread;
      pos[i*3+1] = (Math.random()-0.5) * 22;
      pos[i*3+2] = (Math.random()-0.5) * 12 - 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color:0x00F0FF, size, transparent:true, opacity, sizeAttenuation:true });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    return { pts, pos };
  };
  particleGroups.push(makeGroup(600, 22, 0.018, 0.28));
  particleGroups.push(makeGroup(200, 18, 0.040, 0.16));
}

/* ── Cyberpunk grid floor ───────────────────── */
function buildGrid() {
  const geo = new THREE.PlaneGeometry(60, 60, 60, 60);
  const mat = new THREE.MeshBasicMaterial({ color:0x00F0FF, wireframe:true, transparent:true, opacity:0.12 });
  grid = new THREE.Mesh(geo, mat);
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = -3;
  scene.add(grid);
  scene.fog = new THREE.Fog(0x0A0A0F, 8, 30);
}

/* ── Glow color/intensity for colors section ─── */
let currentFinish = 'crimson';
function setFinish(name) {
  if (name === currentFinish) return;
  currentFinish = name;
  const { color, opacity } = GLOW_CONFIGS[name];
  if (!glowMat) return;
  gsap.to(glowMat.color, { r: color.r, g: color.g, b: color.b, duration: 0.8 });
  gsap.to(glowMat, { opacity, duration: 0.8 });
}

/* ── Render loop ────────────────────────────── */
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  if (grid) grid.position.z = (grid.position.z + 0.02) % 1;

  for (const { pts, pos } of particleGroups) {
    const n = pos.length / 3;
    for (let i = 0; i < n; i++) {
      pos[i*3+1] += 0.003;
      if (pos[i*3+1] > 11) pos[i*3+1] = -11;
    }
    pts.geometry.attributes.position.needsUpdate = true;
  }

  if (phoneGroup) {
    const floatY = Math.sin(t*0.7)*0.08;
    const floatR = Math.sin(t*0.5)*0.015;
    const lf = 0.04;
    phoneGroup.position.x += (phoneState.posX - phoneGroup.position.x)*lf;
    phoneGroup.position.y += (phoneState.posY+floatY - phoneGroup.position.y)*lf;
    phoneGroup.position.z += (phoneState.posZ - phoneGroup.position.z)*lf;
    phoneGroup.rotation.x += (phoneState.rotX+floatR - phoneGroup.rotation.x)*lf;
    if (!overrideSpin) phoneGroup.rotation.y += (phoneState.rotY - phoneGroup.rotation.y)*lf;
    phoneGroup.rotation.z += (phoneState.rotZ - phoneGroup.rotation.z)*lf;
    const s = phoneState.scale;
    phoneGroup.scale.x += (s - phoneGroup.scale.x)*lf;
    phoneGroup.scale.y += (s - phoneGroup.scale.y)*lf;
    phoneGroup.scale.z += (s - phoneGroup.scale.z)*lf;
  }

  renderer.render(scene, camera);
}

/* ══════════════════════════════════════════════════════════
   SCROLL ANIMATIONS
══════════════════════════════════════════════════════════ */
function initScrollAnimations() {

  ScrollTrigger.create({
    start: 'top -60',
    onUpdate: self => document.getElementById('nav').classList.toggle('scrolled', self.scroll() > 60),
  });

  document.getElementById('scroll-reveal').style.minHeight = '220vh';
  ScrollTrigger.create({
    trigger: '#scroll-reveal', start: 'top top', end: 'bottom bottom', scrub: 1.5,
    onUpdate(self) {
      /* Constrained parallax tilt — image is fixed-angle, not a true 3D model */
      phoneState.rotY  = -0.25 + self.progress * 0.5;
      phoneState.scale = 1.0 - self.progress * 0.15;
    },
    onEnter()     { gsap.to('[data-callout]', { opacity:1, x:0, stagger:0.15, duration:1, ease:'power3.out', clearProps:'x' }); },
    onLeaveBack() { gsap.to('[data-callout]', { opacity:0, x:-20, stagger:0.1, duration:0.5 }); },
  });

  const featSlides = Array.from(document.querySelectorAll('.feat-slide'));
  featSlides[0].classList.add('active');
  let currentFeat = 0;

  ScrollTrigger.create({
    trigger: '#features', start: 'top top', end: 'bottom bottom',
    onUpdate(self) {
      const idx = Math.min(Math.floor(self.progress * 4), 3);
      if (idx !== currentFeat) {
        featSlides[currentFeat].classList.remove('active');
        featSlides[idx].classList.add('active');
        currentFeat = idx;
        const featNum = document.getElementById('shud-feat-num');
        if (featNum) featNum.textContent = String(idx + 1).padStart(2, '0');
      }
      phoneState.posX  = 1.5;
      phoneState.scale = 0.75;
      phoneState.rotY  = 0;
    },
    onLeave()     { phoneState.posX = 0; phoneState.scale = 0.85; phoneState.rotY = 0; },
    onLeaveBack() { phoneState.posX = 0; phoneState.scale = 1.0;  phoneState.rotY = 0; },
  });

  const colTrack = document.getElementById('colors-track');
  colTrack.style.transition = 'none';
  gsap.to(colTrack, {
    xPercent: -75, ease: 'none',
    scrollTrigger: {
      trigger: '#colors', start: 'top top', end: '+=300%', pin: true, scrub: 1.2,
      onUpdate(self) {
        const pct      = self.progress;
        const progFill = document.getElementById('colors-progress-fill');
        if (progFill) progFill.style.width = (25 + pct*75) + '%';
        const idx   = Math.min(Math.floor(pct*4), 3);
        const names = ['obsidian','chrome','crimson','neo'];
        setFinish(names[idx]);
        document.querySelectorAll('.colors-dots .cdot').forEach((d,i) => d.classList.toggle('active', i===idx));
        phoneState.posX  = 0;
        phoneState.scale = 0.85;
        phoneState.rotY  = 0;
      },
    }
  });

  document.querySelectorAll('.sc').forEach(el => {
    const target = parseInt(el.dataset.target, 10);
    const suffix = el.dataset.suffix || '';
    const valEl  = el.querySelector('.sc-val');
    const proxy  = { val: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 82%', once: true,
      onEnter() { gsap.to(proxy, { val:target, duration:2.2, ease:'power2.out', onUpdate() { valEl.textContent = Math.round(proxy.val)+suffix; } }); }
    });
  });

  gsap.from('.spec-row', { opacity:0, x:-20, stagger:0.06, duration:0.5, ease:'power3.out', scrollTrigger:{ trigger:'.specs-table', start:'top 80%' } });
  gsap.from('.pc-card',  { opacity:0, y:60,  stagger:0.15, duration:0.8, ease:'power3.out', scrollTrigger:{ trigger:'.pricing-grid', start:'top 80%' } });

  ScrollTrigger.create({
    trigger: '#specs', start: 'top center',
    onEnter()     { gsap.to(phoneState, { scale:0.0001, duration:0.6 }); },
    onLeaveBack() { gsap.to(phoneState, { scale:0.85,   duration:0.6 }); },
  });

  ScrollTrigger.create({
    trigger: '#preorder', start: 'top 70%',
    onEnter() {
      phoneState.posX = 0; phoneState.posY = 0; phoneState.rotY = 0;
      gsap.to(phoneState, { scale:0.5, duration:0.8, ease:'back.out(1.4)' });
    }
  });

  gsap.from('.po-title, .po-countdown, .po-units, .btn-po', { opacity:0, y:40, stagger:0.15, duration:0.8, ease:'power3.out', scrollTrigger:{ trigger:'#preorder', start:'top 70%' } });

  /* ── HUD VISIBILITY CONTROL ─────────────────────────────────
     Hero-HUD fades out when entering #features; section mini-panels
     each fade in/out for only their own section.                  */

  ScrollTrigger.create({
    trigger: '#features',
    start: 'top 80%',
    onEnter:    () => gsap.to('#hero-hud', { opacity: 0, duration: 0.5 }),
    onLeaveBack: () => gsap.to('#hero-hud', { opacity: 1, duration: 0.5 }),
  });

  ScrollTrigger.create({
    trigger: '#features',
    start: 'top 80%',
    end: 'bottom top',
    onEnter:     () => gsap.to('#hud-features-panel', { opacity: 1, duration: 0.5 }),
    onLeave:     () => gsap.to('#hud-features-panel', { opacity: 0, duration: 0.5 }),
    onEnterBack: () => gsap.to('#hud-features-panel', { opacity: 1, duration: 0.5 }),
    onLeaveBack: () => gsap.to('#hud-features-panel', { opacity: 0, duration: 0.5 }),
  });

  ScrollTrigger.create({
    trigger: '#specs',
    start: 'top 80%',
    end: 'bottom top',
    onEnter:     () => gsap.to('#hud-specs-panel', { opacity: 1, duration: 0.5 }),
    onLeave:     () => gsap.to('#hud-specs-panel', { opacity: 0, duration: 0.5 }),
    onEnterBack: () => gsap.to('#hud-specs-panel', { opacity: 1, duration: 0.5 }),
    onLeaveBack: () => gsap.to('#hud-specs-panel', { opacity: 0, duration: 0.5 }),
  });

  ScrollTrigger.create({
    trigger: '#pricing',
    start: 'top 80%',
    end: 'bottom top',
    onEnter:     () => gsap.to('#hud-pricing-panel', { opacity: 1, duration: 0.5 }),
    onLeave:     () => gsap.to('#hud-pricing-panel', { opacity: 0, duration: 0.5 }),
    onEnterBack: () => gsap.to('#hud-pricing-panel', { opacity: 1, duration: 0.5 }),
    onLeaveBack: () => gsap.to('#hud-pricing-panel', { opacity: 0, duration: 0.5 }),
  });
}

/* ══════════════════════════════════════════════════════════
   GLITCH FLASH — random horizontal RGB-split line
══════════════════════════════════════════════════════════ */
function initGlitchEffect() {
  const el = document.getElementById('glitch-line');
  if (!el) return;
  function flash() {
    el.style.top = (80 + Math.random() * (innerHeight - 160)) + 'px';
    el.classList.add('active');
    setTimeout(() => el.classList.remove('active'), 100);
    setTimeout(flash, 15000 + Math.random() * 12000);
  }
  setTimeout(flash, 10000 + Math.random() * 8000);
}

/* ══════════════════════════════════════════════════════════
   SIDE DATA TICKERS
══════════════════════════════════════════════════════════ */
function buildTickers() {
  const LEFT = [
    '0x4A2F','192.168.99.7','NEURAL://','0xFF003C','AKIRA-9',
    '0x0001','STATUS:OK','ACTIVE','72.0°C','MEM:99%',
    '0xBEEF','10.0.0.1','QUANTUM','0x00F0FF','NODE:12',
    '0x2099','UPLINK:OK','SYNC','38.4°C','CPU:87%',
    '0xDEAD','255.255.0.1','Ω-X9','0x7B2FFF','CORE:03',
    '0xF00D','BIOSCAN','LOCKED','41.2°C','RAM:32GB',
    '0x9900','NEURAL:OK','PREDICT','BURST:2.1W','0.1ms',
    'SYS:BOOT','172.16.0.9','HOLO:ON','0x0A0A0F','LAT:OK',
  ];
  const RIGHT = [
    'AKIRA-OS','0xFFFFFF','v9.0.1','SECURE','280TOPS',
    'PHOTON:∞','0x00FFAA','Q-CAM','IRIS:OK','NFC:LOCK',
    'TX:9MB/s','0x3D00FF','CHARGE','8MIN','7200mAh',
    'BW:96GB','0xC800C8','RELAY','LINK:ON','MESH:7G',
    'Δ-0.003','0xFF9500','HOLO','SCAN:↑','FIELD:OK',
    'BOOT:OK','0x1A1A2E','NEURAL','ADAPT','99.97%',
    'ENCRYPT','0x4D004D','SIGNED','AUTH:OK','USER:1',
    'LATENCY','0x002020','TUNNEL','ROUTE:7','∞LEARNS',
  ];
  const fill = (id, lines) => {
    const el    = document.getElementById(id);
    if (!el) return;
    const inner = el.querySelector('.ticker-inner');
    if (!inner) return;
    inner.innerHTML = [...lines, ...lines].map(l => `<span>${l}</span>`).join('');
  };
  fill('ticker-left',  LEFT);
  fill('ticker-right', RIGHT);
}

/* ══════════════════════════════════════════════════════════
   TYPEWRITER
══════════════════════════════════════════════════════════ */
function initTypewriter() {
  const el   = document.getElementById('typewriter-text');
  const text = 'The future,\nin your hands.';
  let i = 0;
  function type() {
    if (i <= text.length) {
      el.innerHTML = text.slice(0,i).replace('\n','<br>');
      i++;
      setTimeout(type, i < 15 ? 80 : 55);
    }
  }
  setTimeout(type, 300);
}

/* ══════════════════════════════════════════════════════════
   CUSTOM CURSOR
══════════════════════════════════════════════════════════ */
function initCursor() {
  const cursor = document.getElementById('cursor');
  let mx = innerWidth/2, my = innerHeight/2, cx = mx, cy = my;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
  (function track() {
    cx += (mx-cx)*0.18; cy += (my-cy)*0.18;
    cursor.style.left = cx+'px'; cursor.style.top = cy+'px';
    requestAnimationFrame(track);
  })();
  document.querySelectorAll('a, button, [data-magnetic]').forEach(el => {
    el.addEventListener('mouseenter', () => gsap.to('#cursor-svg', { scale:1.6, duration:0.3 }));
    el.addEventListener('mouseleave', () => gsap.to('#cursor-svg', { scale:1.0, duration:0.3 }));
  });
}

/* ══════════════════════════════════════════════════════════
   MAGNETIC BUTTONS
══════════════════════════════════════════════════════════ */
function initMagnetic() {
  document.querySelectorAll('.magnetic').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const rect = btn.getBoundingClientRect();
      gsap.to(btn, { x:(e.clientX-(rect.left+rect.width/2))*0.28, y:(e.clientY-(rect.top+rect.height/2))*0.28, duration:0.4, ease:'power2.out' });
    });
    btn.addEventListener('mouseleave', () => gsap.to(btn, { x:0, y:0, duration:0.7, ease:'elastic.out(1,0.5)' }));
  });
}

/* ══════════════════════════════════════════════════════════
   COUNTDOWN
══════════════════════════════════════════════════════════ */
function initCountdown() {
  const target = new Date('2099-01-01T00:00:00').getTime();
  function update() {
    const diff = target - Date.now();
    if (diff <= 0) return;
    const pad = n => String(n).padStart(2,'0');
    document.getElementById('cd-days').textContent  = pad(Math.floor(diff/86400000));
    document.getElementById('cd-hours').textContent = pad(Math.floor((diff%86400000)/3600000));
    document.getElementById('cd-mins').textContent  = pad(Math.floor((diff%3600000)/60000));
    document.getElementById('cd-secs').textContent  = pad(Math.floor((diff%60000)/1000));
  }
  update(); setInterval(update, 1000);
}

/* ══════════════════════════════════════════════════════════
   UNITS TICKER
══════════════════════════════════════════════════════════ */
function initUnitsTicker() {
  let units = 2099;
  const el = document.getElementById('units-remaining');
  function decrement() {
    if (units > 1800 && Math.random() < 0.4) {
      units -= Math.floor(Math.random()*2)+1;
      el.textContent = units.toLocaleString();
      gsap.fromTo(el, { color:'#FF003C', textShadow:'0 0 20px rgba(255,0,60,0.8)' }, { color:'#FF003C', textShadow:'0 0 20px rgba(255,0,60,0)', duration:0.8 });
    }
    setTimeout(decrement, 2500+Math.random()*3500);
  }
  setTimeout(decrement, 5000);
}

/* ══════════════════════════════════════════════════════════
   KONAMI — SYSTEM OVERRIDE
══════════════════════════════════════════════════════════ */
function initKonami() {
  const SEQ = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown',
               'ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA'];
  let idx = 0;
  document.addEventListener('keydown', e => {
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) { idx = 0; return; }
    if (e.code === SEQ[idx]) {
      idx++;
      if (idx === SEQ.length) { triggerOverride(); idx = 0; }
    } else {
      idx = (e.code === SEQ[0]) ? 1 : 0;
    }
  });
}

function triggerOverride() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  console.log(
    '%c[SYSTEM OVERRIDE]%c PROTOCOL UNLOCKED · LEVEL 9',
    'color:#FF003C;font-weight:bold;font-size:14px',
    'color:#00F0FF;font-size:12px'
  );

  /* Web Audio — 880 Hz square burst → 440 Hz sine fade */
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const beep = (freq, type, t0, dur, vol) => {
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime + t0);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(ctx.currentTime + t0);
      osc.stop(ctx.currentTime + t0 + dur + 0.01);
    };
    beep(880, 'square', 0,   0.08, 0.15);
    beep(440, 'sine',   0.1, 0.20, 0.10);
  } catch (_) {}

  /* Phone spin — bypasses lerp loop via overrideSpin flag */
  if (phoneGroup) {
    overrideSpin = true;
    const targetY = phoneGroup.rotation.y + Math.PI * 2;
    gsap.to(phoneGroup.rotation, {
      y: targetY, duration: 1.0, ease: 'power2.inOut',
      onComplete() {
        /* Normalize so lerp doesn't unwind a full rotation */
        phoneGroup.rotation.y = ((phoneGroup.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        phoneState.rotY = phoneGroup.rotation.y;
        overrideSpin = false;
      },
    });
  }

  /* Glow flare to red */
  if (glowMat) {
    gsap.to(glowMat.color, { r: 1, g: 0, b: 0.235, duration: 0.15 });
    gsap.to(glowMat, { opacity: 1.0, duration: 0.15 });
  }

  /* Viewport shake — JS loop, stopped after 1.1 s */
  if (!prefersReduced) {
    let shaking = true;
    const shake = () => {
      if (!shaking) return;
      gsap.to(document.body, {
        x: (Math.random() - 0.5) * 6,
        y: (Math.random() - 0.5) * 6,
        duration: 0.06, ease: 'none', overwrite: true,
        onComplete: shake,
      });
    };
    shake();
    setTimeout(() => {
      shaking = false;
      gsap.to(document.body, { x: 0, y: 0, duration: 0.2 });
    }, 1100);
  }

  /* Main timeline */
  const el    = document.getElementById('system-override');
  const lines = el.querySelectorAll('.override-line');
  el.classList.add('active');
  gsap.set(el, { opacity: 0 });
  gsap.set(lines, { opacity: 0, y: 16 });

  const tl = gsap.timeline({
    onComplete() {
      el.classList.remove('active');
      if (!prefersReduced) gsap.set(document.body, { clearProps: 'filter' });
      /* Restore glow to section colour */
      if (glowMat) {
        const cfg = GLOW_CONFIGS[currentFinish] || GLOW_CONFIGS.crimson;
        gsap.to(glowMat.color, { r: cfg.color.r, g: cfg.color.g, b: cfg.color.b, duration: 0.6 });
        gsap.to(glowMat, { opacity: cfg.opacity, duration: 0.6 });
      }
    },
  });

  /* White flash → dark red overlay */
  tl.set(el,  { opacity: 1, background: 'rgba(255,255,255,0.85)' })
    .to(el,   { background: 'rgba(10,0,4,0.93)', duration: 0.08 });

  if (!prefersReduced) {
    tl.set(document.body, { filter: 'hue-rotate(0deg)' }, 0);
    tl.to(document.body,  { filter: 'hue-rotate(360deg)', duration: 0.5, ease: 'none' }, 0);
  }

  /* Text lines stagger in */
  tl.to(lines, { opacity: 1, y: 0, stagger: 0.2, duration: 0.3, ease: 'power3.out' }, 0.1);

  /* Hold */
  tl.to({}, { duration: 1.5 });

  /* Lines stagger out → overlay fades */
  tl.to(lines, { opacity: 0, stagger: 0.1, duration: 0.25 });
  tl.to(el,    { opacity: 0, duration: 0.4 });
}

/* ══════════════════════════════════════════════════════════
   HERO PARALLAX — constrained tilt, image is fixed-angle
══════════════════════════════════════════════════════════ */
function initHeroParallax() {
  document.getElementById('hero').addEventListener('mousemove', e => {
    const nx = (e.clientX/innerWidth-0.5)*2;
    const ny = (e.clientY/innerHeight-0.5)*2;
    phoneState.rotY = nx * 0.25;   /* ±0.25 rad = ±14° */
    phoneState.rotX = -ny * 0.14;  /* ±0.14 rad = ±8°  */
  });
  document.getElementById('hero').addEventListener('mouseleave', () => {
    phoneState.rotY = 0;
    phoneState.rotX = 0;
  });
}

/* ══════════════════════════════════════════════════════════
   SPEC ROW HOVER GLITCH
══════════════════════════════════════════════════════════ */
function initSpecHoverGlitch() {
  document.querySelectorAll('.spec-row').forEach(row => {
    row.addEventListener('mouseenter', () => gsap.fromTo(row, { x:-3, filter:'blur(0.5px)' }, { x:0, filter:'none', duration:0.3, ease:'power3.out' }));
  });
}

/* ══════════════════════════════════════════════════════════
   HUD AMBIENT LAYERS
══════════════════════════════════════════════════════════ */

function initHUD() {
  buildHUDRings();
  initHUDWave();
  initHUDTemp();
  initHUDTerminal();
}

function buildHUDRings() {
  const container = document.getElementById('hud-rings');
  if (!container) return;
  const NS  = 'http://www.w3.org/2000/svg';
  const cx  = 450, cy = 450;

  function el(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    return e;
  }

  const svg = el('svg', { viewBox: '0 0 900 900', width: 900, height: 900 });

  /* Inner ring — r=225, double-stroke, 4 scanner arcs, CW 30s */
  const innerG = document.createElementNS(NS, 'g');
  innerG.style.transformOrigin = `${cx}px ${cy}px`;
  innerG.style.animation = 'hring-cw 30s linear infinite';
  innerG.appendChild(el('circle', { cx, cy, r: 225, fill: 'none', stroke: 'rgba(0,240,255,0.06)', 'stroke-width': 1 }));
  innerG.appendChild(el('circle', { cx, cy, r: 221, fill: 'none', stroke: 'rgba(0,240,255,0.03)', 'stroke-width': 1 }));
  const c225 = 2 * Math.PI * 225;
  innerG.appendChild(el('circle', {
    cx, cy, r: 225, fill: 'none',
    stroke: 'rgba(0,240,255,0.30)', 'stroke-width': 1.5,
    'stroke-dasharray': `${(c225 / 12).toFixed(1)} ${(c225 / 6).toFixed(1)}`,
  }));
  svg.appendChild(innerG);

  /* Middle ring — r=325, dashed (8 4), CCW 45s */
  const midG = document.createElementNS(NS, 'g');
  midG.style.transformOrigin = `${cx}px ${cy}px`;
  midG.style.animation = 'hring-ccw 45s linear infinite';
  midG.appendChild(el('circle', {
    cx, cy, r: 325, fill: 'none',
    stroke: 'rgba(0,240,255,0.10)', 'stroke-width': 1,
    'stroke-dasharray': '8 4',
  }));
  svg.appendChild(midG);

  /* Outer ring — r=440, tick marks every 15°, CW 60s */
  const outerG = document.createElementNS(NS, 'g');
  outerG.style.transformOrigin = `${cx}px ${cy}px`;
  outerG.style.animation = 'hring-cw 60s linear infinite';
  outerG.appendChild(el('circle', { cx, cy, r: 440, fill: 'none', stroke: 'rgba(0,240,255,0.08)', 'stroke-width': 1 }));

  for (let a = 0; a < 360; a += 15) {
    const rad = (a * Math.PI) / 180;
    const R   = 440;
    const len = a % 90 === 0 ? 14 : a % 45 === 0 ? 9 : 5;
    const sw  = a % 90 === 0 ? 1.5 : 1;
    outerG.appendChild(el('line', {
      x1: (cx + R         * Math.sin(rad)).toFixed(2),
      y1: (cy - R         * Math.cos(rad)).toFixed(2),
      x2: (cx + (R - len) * Math.sin(rad)).toFixed(2),
      y2: (cy - (R - len) * Math.cos(rad)).toFixed(2),
      stroke: 'rgba(0,240,255,0.32)', 'stroke-width': sw,
    }));
  }
  svg.appendChild(outerG);

  /* Cardinal degree labels — fixed (not in rotating group) */
  const labelG = document.createElementNS(NS, 'g');
  labelG.setAttribute('font-family', "'JetBrains Mono', monospace");
  labelG.setAttribute('font-size', '9');
  labelG.setAttribute('fill', 'rgba(0,240,255,0.38)');
  labelG.setAttribute('text-anchor', 'middle');
  [{ a: 0, t: '000°' }, { a: 90, t: '090°' }, { a: 180, t: '180°' }, { a: 270, t: '270°' }]
    .forEach(({ a, t }) => {
      const rad = (a * Math.PI) / 180, r = 414;
      const te  = document.createElementNS(NS, 'text');
      te.setAttribute('x', (cx + r * Math.sin(rad)).toFixed(1));
      te.setAttribute('y', (cy - r * Math.cos(rad) + 4).toFixed(1));
      te.textContent = t;
      labelG.appendChild(te);
    });
  svg.appendChild(labelG);

  container.appendChild(svg);
}

function initHUDWave() {
  const svg = document.getElementById('hud-wave');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const bars = Array.from({ length: 16 }, (_, i) => {
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', i * 5);
    r.setAttribute('width', 3);
    r.setAttribute('rx', 1);
    r.setAttribute('fill', 'rgba(0,240,255,0.50)');
    svg.appendChild(r);
    return r;
  });
  (function update() {
    bars.forEach(b => {
      const h = 2 + Math.random() * 16;
      b.setAttribute('height', h.toFixed(1));
      b.setAttribute('y', (20 - h).toFixed(1));
    });
    setTimeout(update, 120);
  })();
}

function initHUDTemp() {
  const el = document.getElementById('hud-temp');
  if (!el) return;
  (function fluc() {
    el.textContent = (38.4 + (Math.random() - 0.5) * 0.6).toFixed(1);
    setTimeout(fluc, 2000 + Math.random() * 1000);
  })();
}

function initHUDTerminal() {
  const container = document.getElementById('hud-term-lines');
  if (!container) return;
  const msgs = [
    '> INIT_NEURAL_BRIDGE...',
    '> AUTH 0xFF003C ✓',
    '> LINK ESTABLISHED',
    '> SYNC: 99.7%',
    '> SCANNING...',
    '> BIOMETRIC: MATCH',
    '> NEURAL: ACTIVE',
    '> QUANTUM: LOCKED',
    '> READY_',
    '> UPLINK: OK',
    '> TX: 9.2 MB/s',
    '> LATENCY: 0.1ms',
    '> PREDICT: ENABLED',
    '> STATUS: NOMINAL',
  ];
  let idx = 0;
  (function tick() {
    const div = document.createElement('div');
    div.className = 'hterm-line';
    const msg = msgs[idx % msgs.length];
    if (msg.endsWith('_')) {
      div.innerHTML = msg.slice(0, -1) + '<span class="hterm-cursor">_</span>';
    } else {
      div.textContent = msg;
    }
    container.appendChild(div);
    while (container.children.length > 4) container.firstChild.remove();
    idx++;
    setTimeout(tick, 1400 + Math.random() * 400);
  })();
}

/* ══════════════════════════════════════════════════════════
   SECTION PANEL LIVE TIMESTAMP
══════════════════════════════════════════════════════════ */
function initSectionPanels() {
  const timeEl = document.getElementById('shud-time');
  if (!timeEl) return;
  const pad = n => String(n).padStart(2, '0');
  (function tick() {
    const now = new Date();
    timeEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    setTimeout(tick, 1000);
  })();
}

/* ══════════════════════════════════════════════════════════
   MAIN INIT
══════════════════════════════════════════════════════════ */
async function init() {
  await runBoot();
  initThree();
  buildTickers();
  initScrollAnimations();
  initTypewriter();
  initCursor();
  initMagnetic();
  initCountdown();
  initUnitsTicker();
  initKonami();
  initHeroParallax();
  initSpecHoverGlitch();
  initGlitchEffect();
  initHUD();
  initSectionPanels();
}

init().catch(console.error);
