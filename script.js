/* ================================================================
   THE INFINITE CORRIDOR — script.js
   Pure JS: no frameworks, no dependencies.

   Architecture:
   ─────────────
   1. Entry screen → corridor enter animation
   2. Corridor: dynamically built segments with doors
   3. IntersectionObserver reveals segments as user scrolls
   4. Each door opens a micro-world Room
   5. Rooms have unique interactive mechanics
   6. Final EXIT door triggers the brain revelation
================================================================ */

/* ── Utility: pick random from array ───────────────────────── */
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/* ── Utility: random in range ───────────────────────────────── */
const rand = (min, max) => Math.random() * (max - min) + min;

/* ── DOM shortcuts ──────────────────────────────────────────── */
const $ = id => document.getElementById(id);

/* ================================================================
   1. ENTRY SCREEN
================================================================ */

/* Spawn ambient particles on entry screen */
function spawnEntryParticles() {
  const container = $('entry-particles');
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'entry-particle';
    p.style.cssText = `
      left: ${rand(5, 95)}%;
      top:  ${rand(10, 90)}%;
      --dur:   ${rand(5, 12)}s;
      --delay: ${rand(0, 8)}s;
      --op:    ${rand(0.15, 0.5)};
    `;
    container.appendChild(p);
  }
}

/* Enter button click → transition into corridor */
$('enter-btn').addEventListener('click', () => {
  const entry = $('entry-screen');
  entry.classList.add('exiting');

  /* After animation, show corridor */
  setTimeout(() => {
    entry.classList.add('hidden');
    $('corridor-world').classList.remove('hidden');
    buildCorridor();
    spawnCorridorParticles();
    startScrollHint();
  }, 1500);
});

/* ================================================================
   2. CORRIDOR BUILDING
   We generate N segments; each may have a door on left/right/center.
   Later segments get "surreal" classes and strange symbols.
================================================================ */

/* Door definitions — 5 rooms + exit */
const DOORS = [
  { id: 1, label: 'I',    symbol: null, room: 'gravity',    side: 'left',   surreal: false },
  { id: 2, label: 'II',   symbol: null, room: 'flashlight', side: 'right',  surreal: false },
  { id: 3, label: 'III',  symbol: null, room: 'echo',       side: 'left',   surreal: false },
  { id: 4, label: 'IV',   symbol: '⟁',  room: 'mirror',     side: 'right',  surreal: true  },
  { id: 5, label: 'V',    symbol: '⌬',  room: 'dissolve',   side: 'left',   surreal: true  },
  { id: 'exit', label: 'EXIT', symbol: '⊗', room: 'exit',  side: 'center', surreal: true  },
];

/* Total corridor segments — spacer sections between doors */
const SEGMENTS_PER_GAP = 3; // empty hallway segments between each door
const TOTAL_SEGMENTS = DOORS.length * (SEGMENTS_PER_GAP + 1) + 2;

function buildCorridor() {
  const container = $('corridor-segments');
  container.innerHTML = '';

  let doorIndex = 0;

  for (let i = 0; i < TOTAL_SEGMENTS; i++) {
    const isDoorSegment = i > 0 && i % (SEGMENTS_PER_GAP + 1) === 0 && doorIndex < DOORS.length;
    const door = isDoorSegment ? DOORS[doorIndex++] : null;

    const section = document.createElement('div');
    section.className = 'corridor-section';

    /* Surreal progression */
    const progress = i / TOTAL_SEGMENTS;
    if (progress > 0.75) section.classList.add('deep-surreal');
    else if (progress > 0.45) section.classList.add('surreal');

    section.appendChild(makeHallway(progress));

    if (door) {
      section.appendChild(makeDoor(door, progress));
    }

    container.appendChild(section);
  }

  /* Start IntersectionObserver to animate sections in */
  observeSegments();
}

/* Build hallway HTML for a segment */
function makeHallway(progress) {
  const h = document.createElement('div');
  h.className = 'hallway';
  h.innerHTML = `
    <div class="hall-left"></div>
    <div class="hall-right"></div>
    <div class="hall-ceiling"></div>
    <div class="hall-floor"></div>
    <div class="wall-light left"></div>
    <div class="wall-light right"></div>
    <div class="hall-wainscot top"></div>
    <div class="hall-wainscot bottom"></div>
  `;

  /* Dim lights progressively */
  const dimAmount = Math.min(progress * 0.6, 0.5);
  h.style.filter = `brightness(${1 - dimAmount})`;

  return h;
}

/* Build a clickable door element */
function makeDoor(door, progress) {
  const wrapper = document.createElement('div');
  wrapper.className = `corridor-door ${door.side}${door.id === 'exit' ? ' exit-door' : ''}`;

  /* Doors shrink very slightly in later sections for forced-perspective feel */
  const scale = 1 - progress * 0.15;
  const w = Math.round(90 * scale);
  const h = Math.round(160 * scale);

  const labelContent = door.symbol
    ? `<span class="symbol-label">${door.symbol}</span>`
    : door.label;

  wrapper.innerHTML = `
    <div class="door-frame-outer" style="--door-w:${w}px; --door-h:${h}px;">
      <div class="door-frame-inner">
        <div class="door-knob"></div>
        <div class="door-light-seep"></div>
      </div>
    </div>
    <div class="door-label">${labelContent}</div>
    <div class="door-glow"></div>
  `;

  /* Click handler — opens the matching room */
  wrapper.addEventListener('click', () => openRoom(door.room));

  return wrapper;
}

/* ── IntersectionObserver: reveal corridor sections ─────────── */
function observeSegments() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        /* Stop observing once revealed */
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.corridor-section').forEach(s => observer.observe(s));
}

/* ── Floating particles inside corridor ─────────────────────── */
function spawnCorridorParticles() {
  const container = $('corridor-particles');
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'c-particle';
    p.style.cssText = `
      left: ${rand(20, 80)}%;
      top:  ${rand(10, 90)}%;
      --dur:   ${rand(4, 10)}s;
      --delay: ${rand(0, 6)}s;
      --dx: ${rand(-15, 15)}px;
      --dy: ${rand(-30, -8)}px;
    `;
    container.appendChild(p);
  }
}

/* ── Scroll hint auto-hides ─────────────────────────────────── */
function startScrollHint() {
  const hint = $('scroll-hint');
  const scroller = $('corridor-scroll');

  const hide = () => {
    hint.classList.add('gone');
    scroller.removeEventListener('scroll', hide);
  };
  scroller.addEventListener('scroll', hide, { passive: true });
}

/* ================================================================
   3. ROOM SYSTEM
   openRoom(roomId) → shows overlay, activates the right room
   closeRoom()      → hides overlay, reactivates corridor
================================================================ */

let activeRoom = null;

function openRoom(roomId) {
  if (roomId === 'exit') {
    triggerFinalReveal();
    return;
  }

  const overlay = $('room-overlay');
  overlay.classList.remove('hidden');
  overlay.classList.add('entering');

  /* Hide all rooms, show the target */
  document.querySelectorAll('.room').forEach(r => r.classList.remove('active'));
  const room = $(`room-${roomId}`);
  room.classList.add('active');

  activeRoom = roomId;
  initRoom(roomId);

  /* Clean up enter animation class */
  overlay.addEventListener('animationend', () => {
    overlay.classList.remove('entering');
  }, { once: true });
}

function closeRoom() {
  const overlay = $('room-overlay');
  overlay.classList.add('exiting');

  overlay.addEventListener('animationend', () => {
    overlay.classList.remove('exiting');
    overlay.classList.add('hidden');
    document.querySelectorAll('.room').forEach(r => r.classList.remove('active'));
    teardownRoom(activeRoom);
    activeRoom = null;
  }, { once: true });
}

$('room-close').addEventListener('click', closeRoom);

/* ================================================================
   4. ROOM INITIALIZERS
   Each room has an init (setup) and teardown (cleanup).
================================================================ */

function initRoom(id) {
  switch (id) {
    case 'gravity':    initGravity();    break;
    case 'flashlight': initFlashlight(); break;
    case 'echo':       initEcho();       break;
    case 'mirror':     initMirror();     break;
    case 'dissolve':   initDissolve();   break;
  }
}

function teardownRoom(id) {
  switch (id) {
    case 'gravity':    teardownGravity();    break;
    case 'flashlight': teardownFlashlight(); break;
    case 'echo':       teardownEcho();       break;
    case 'mirror':     teardownMirror();     break;
    case 'dissolve':   break;
  }
}

/* ================================================================
   ROOM 1 — THE GRAVITY ROOM
   The room flips upside down and objects float upward.
   Click to "anchor" (un-flip).
================================================================ */

function initGravity() {
  const room = $('room-gravity');
  const floats = $('floating-objects');
  floats.innerHTML = '';

  /* Start upright, then flip after a short delay */
  room.classList.remove('flipped');

  /* Spawn floating geometric shapes */
  const shapes = ['circle', 'square', 'triangle'];
  for (let i = 0; i < 18; i++) {
    const obj = document.createElement('div');
    obj.className = 'float-obj';
    const size = rand(8, 40);
    const shape = pick(shapes);

    obj.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${rand(5, 95)}%;
      top:  ${rand(20, 80)}%;
      border-radius: ${shape === 'circle' ? '50%' : shape === 'triangle' ? '0' : '2px'};
      border-color: rgba(200,146,74,${rand(0.15, 0.45)});
      clip-path: ${shape === 'triangle' ? 'polygon(50% 0%, 100% 100%, 0% 100%)' : 'none'};
      --dur:   ${rand(2, 6)}s;
      --delay: ${rand(0, 3)}s;
      --dx:    ${rand(-20, 20)}px;
      --dy:    ${rand(-60, -15)}px;
      --rot:   ${rand(-30, 30)}deg;
    `;
    floats.appendChild(obj);
  }

  /* Flip the room after 800ms */
  const flipTimer = setTimeout(() => {
    room.classList.add('flipped');
  }, 800);

  /* Click anywhere on room (not close button) to un-flip */
  const onRoomClick = (e) => {
    if (e.target.closest('.room-close')) return;
    room.classList.toggle('flipped');
  };

  room.addEventListener('click', onRoomClick);
  room._cleanup = () => {
    clearTimeout(flipTimer);
    room.removeEventListener('click', onRoomClick);
    room.classList.remove('flipped');
  };
}

function teardownGravity() {
  const room = $('room-gravity');
  if (room._cleanup) { room._cleanup(); delete room._cleanup; }
}

/* ================================================================
   ROOM 2 — THE FLASHLIGHT ROOM
   Dark room; cursor acts as a flashlight revealing hidden words.
================================================================ */

const FLASHLIGHT_WORDS = [
  'look closer', 'you found it', 'remember this', 'not everything is visible',
  'open your eyes', 'the light is yours', 'what else is hidden?',
  'breathe', 'silence speaks', 'follow the dark', 'trust the void',
  'every shadow has a name', 'you were always here'
];

let flashlightHandler = null;

function initFlashlight() {
  const beam   = $('flashlight-beam');
  const hidden = $('hidden-words');
  hidden.innerHTML = '';

  /* Place hidden words at random positions */
  FLASHLIGHT_WORDS.forEach(word => {
    const el = document.createElement('div');
    el.className = 'hidden-word';
    el.textContent = word;
    el.style.cssText = `
      left: ${rand(5, 80)}%;
      top:  ${rand(5, 88)}%;
      font-size: ${rand(0.9, 2.2)}rem;
      transform: rotate(${rand(-12, 12)}deg);
      opacity: ${rand(0.4, 0.85)};
    `;
    hidden.appendChild(el);
  });

  /* Move flashlight beam with cursor */
  flashlightHandler = (e) => {
    beam.style.left = e.clientX + 'px';
    beam.style.top  = e.clientY + 'px';
  };

  document.addEventListener('mousemove', flashlightHandler);

  /* Start beam at center */
  beam.style.left = '50vw';
  beam.style.top  = '50vh';
}

function teardownFlashlight() {
  if (flashlightHandler) {
    document.removeEventListener('mousemove', flashlightHandler);
    flashlightHandler = null;
  }
}

/* ================================================================
   ROOM 3 — THE ECHO ROOM
   User types; each keystroke spawns echo copies flying outward.
================================================================ */

let echoHandler = null;

function initEcho() {
  const input = $('echo-input');
  const stage = $('echo-stage');
  input.value = '';

  /* Clear old echoes */
  document.querySelectorAll('.echo-copy').forEach(e => e.remove());

  /* Focus with delay to avoid accidental input */
  setTimeout(() => input.focus(), 300);

  echoHandler = (e) => {
    const char = e.key.length === 1 ? e.key : null;
    if (!char) return;

    const text = input.value + char;

    /* Spawn multiple copies flying in different directions */
    const count = Math.min(5, 2 + Math.floor(text.length * 0.15));
    for (let i = 0; i < count; i++) {
      spawnEchoCopy(text, stage);
    }
  };

  input.addEventListener('keydown', echoHandler);
}

function spawnEchoCopy(text, stage) {
  const el = document.createElement('div');
  el.className = 'echo-copy';
  el.textContent = text;

  /* Random start position near center */
  const cx = stage.clientWidth  / 2;
  const cy = stage.clientHeight / 2;
  const startX = cx + rand(-60, 60);
  const startY = cy + rand(-30, 30);

  const angle = rand(0, Math.PI * 2);
  const dist  = rand(100, 320);
  const tx    = Math.cos(angle) * dist;
  const ty    = Math.sin(angle) * dist;
  const sc    = rand(0.3, 0.9);
  const dur   = rand(2.5, 5.5);
  const size  = rand(0.8, 2.2);

  el.style.cssText = `
    left: ${startX}px;
    top:  ${startY}px;
    font-size: ${size}rem;
    --tx: ${tx}px;
    --ty: ${ty}px;
    --sc: ${sc};
    --dur: ${dur}s;
    --start-op: ${rand(0.4, 0.85)};
    color: rgba(200,146,74,${rand(0.4, 0.9)});
    transform-origin: left top;
  `;

  stage.appendChild(el);

  /* Remove element after animation completes */
  setTimeout(() => el.remove(), dur * 1000);
}

function teardownEcho() {
  const input = $('echo-input');
  if (echoHandler) {
    input.removeEventListener('keydown', echoHandler);
    echoHandler = null;
  }
  input.value = '';
  document.querySelectorAll('.echo-copy').forEach(e => e.remove());
}

/* ================================================================
   ROOM 4 — THE MIRROR ROOM
   Canvas: mirrors the cursor across both axes.
   Moving creates symmetrical geometric trail patterns.
================================================================ */

let mirrorCanvas    = null;
let mirrorCtx       = null;
let mirrorHandler   = null;
let mirrorRAF       = null;
let mirrorPrevPos   = { x: null, y: null };
let mirrorHue       = 0;

function initMirror() {
  mirrorCanvas = $('mirror-canvas');
  mirrorCtx    = mirrorCanvas.getContext('2d');

  const resize = () => {
    mirrorCanvas.width  = window.innerWidth;
    mirrorCanvas.height = window.innerHeight;
    /* Fill with dark background after resize */
    mirrorCtx.fillStyle = '#000';
    mirrorCtx.fillRect(0, 0, mirrorCanvas.width, mirrorCanvas.height);
  };
  resize();
  window.addEventListener('resize', resize);
  mirrorCanvas._resizeClean = () => window.removeEventListener('resize', resize);

  mirrorPrevPos = { x: null, y: null };
  mirrorHue = 30; /* warm amber starting hue */

  /* Draw mirrored cursor trails on mouse move */
  mirrorHandler = (e) => {
    const x = e.clientX;
    const y = e.clientY;
    const w = mirrorCanvas.width;
    const h = mirrorCanvas.height;

    if (mirrorPrevPos.x === null) {
      mirrorPrevPos = { x, y };
      return;
    }

    /* Slowly fade canvas so trails decay */
    mirrorCtx.fillStyle = 'rgba(0, 0, 0, 0.035)';
    mirrorCtx.fillRect(0, 0, w, h);

    /* Derive mirrored coordinates across 4 quadrants */
    const mirrors = [
      { x1: mirrorPrevPos.x, y1: mirrorPrevPos.y, x2: x, y2: y },
      { x1: w - mirrorPrevPos.x, y1: mirrorPrevPos.y, x2: w - x, y2: y },
      { x1: mirrorPrevPos.x, y1: h - mirrorPrevPos.y, x2: x, y2: h - y },
      { x1: w - mirrorPrevPos.x, y1: h - mirrorPrevPos.y, x2: w - x, y2: h - y },
    ];

    /* Advance hue for color shift */
    mirrorHue = (mirrorHue + 0.4) % 360;
    const alpha = rand(0.4, 0.85);
    const lineW = rand(0.5, 2.5);

    mirrors.forEach(m => {
      mirrorCtx.beginPath();
      mirrorCtx.moveTo(m.x1, m.y1);
      mirrorCtx.lineTo(m.x2, m.y2);
      mirrorCtx.strokeStyle = `hsla(${mirrorHue}, 60%, 60%, ${alpha})`;
      mirrorCtx.lineWidth   = lineW;
      mirrorCtx.lineCap     = 'round';
      mirrorCtx.stroke();

      /* Small dot at line endpoint for texture */
      mirrorCtx.beginPath();
      mirrorCtx.arc(m.x2, m.y2, lineW * 0.8, 0, Math.PI * 2);
      mirrorCtx.fillStyle = `hsla(${mirrorHue}, 70%, 70%, ${alpha * 0.5})`;
      mirrorCtx.fill();
    });

    mirrorPrevPos = { x, y };
  };

  document.addEventListener('mousemove', mirrorHandler);
}

function teardownMirror() {
  if (mirrorHandler) {
    document.removeEventListener('mousemove', mirrorHandler);
    mirrorHandler = null;
  }
  if (mirrorCanvas && mirrorCanvas._resizeClean) {
    mirrorCanvas._resizeClean();
    delete mirrorCanvas._resizeClean;
  }
  if (mirrorCtx) {
    mirrorCtx.clearRect(0, 0, mirrorCanvas.width, mirrorCanvas.height);
  }
  mirrorPrevPos = { x: null, y: null };
  cancelAnimationFrame(mirrorRAF);
}

/* ================================================================
   ROOM 5 — THE DISSOLVING ROOM
   Hover over words / buttons to dissolve them like sand.
================================================================ */

const DISSOLVE_WORDS_LIST = [
  'memory', 'time', 'certainty', 'form', 'structure',
  'beginning', 'meaning', 'presence', 'permanence', 'truth'
];

const DISSOLVE_BTNS_LIST = [
  'Hold on', 'Let go', 'Remember', 'Forget', 'Continue'
];

function initDissolve() {
  const wordsEl = $('dissolve-words');
  const btnsEl  = $('dissolve-buttons');
  wordsEl.innerHTML = '';
  btnsEl.innerHTML  = '';

  /* Create dissolve words */
  DISSOLVE_WORDS_LIST.forEach(word => {
    const el = document.createElement('span');
    el.className = 'dissolve-word';
    el.textContent = word;
    el.addEventListener('mouseenter', () => el.classList.add('dissolved'));
    wordsEl.appendChild(el);
  });

  /* Create dissolve buttons */
  DISSOLVE_BTNS_LIST.forEach(label => {
    const btn = document.createElement('button');
    btn.className = 'dissolve-btn';
    btn.textContent = label;
    btn.addEventListener('mouseenter', () => btn.classList.add('dissolved'));
    btnsEl.appendChild(btn);
  });

  /* Dissolve title on hover */
  const title = document.querySelector('.dissolve-title');
  if (title) {
    title.addEventListener('mouseenter', () => {
      title.style.opacity = '0';
      title.style.filter  = 'blur(20px)';
      title.style.transform = 'scale(0.85)';
    });
  }

  /* Reset button restores everything */
  $('dissolve-reset').onclick = () => {
    document.querySelectorAll('.dissolve-word, .dissolve-btn').forEach(el => {
      el.classList.remove('dissolved');
    });
    if (title) {
      title.style.opacity   = '';
      title.style.filter    = '';
      title.style.transform = '';
    }
  };
}

/* ================================================================
   5. FINAL REVELATION — EXIT DOOR
   Camera zooms out; the corridor is revealed as a brain.
   Uses canvas to draw the brain silhouette with the corridor inside.
================================================================ */

function triggerFinalReveal() {
  const finalScreen = $('final-screen');
  finalScreen.classList.remove('hidden');
  finalScreen.style.opacity = '0';
  finalScreen.style.transition = 'opacity 1.2s ease';

  requestAnimationFrame(() => {
    finalScreen.style.opacity = '1';
  });

  /* Draw animated brain on canvas */
  drawBrain();

  /* Show message after a delay */
  setTimeout(() => {
    $('final-message').classList.add('revealed');
  }, 2200);
}

/* Draw brain silhouette with corridor corridor pulsing inside */
function drawBrain() {
  const canvas = $('brain-canvas');
  const ctx    = canvas.getContext('2d');

  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  const cx = canvas.width  / 2;
  const cy = canvas.height / 2;
  let t = 0;

  /* Corridor lines that fill the brain */
  const corridorLines = [];
  for (let i = 0; i < 80; i++) {
    corridorLines.push({
      x:     cx + rand(-220, 220),
      y:     cy + rand(-160, 160),
      len:   rand(20, 90),
      angle: rand(0, Math.PI * 2),
      speed: rand(0.005, 0.02),
      hue:   rand(20, 45),
      phase: rand(0, Math.PI * 2),
    });
  }

  /* Brain outline path — stylized freehand brain */
  function drawBrainOutline(alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.85);

    ctx.beginPath();
    /* Left hemisphere */
    ctx.moveTo(-10, -140);
    ctx.bezierCurveTo(-80, -200, -240, -160, -240, -60);
    ctx.bezierCurveTo(-240, 20, -180, 80, -120, 100);
    ctx.bezierCurveTo(-80, 120, -60, 160, -20, 150);
    ctx.bezierCurveTo(-10, 148, 0, 145, 10, 148);
    /* Right hemisphere */
    ctx.bezierCurveTo(20, 148, 60, 160, 80, 140);
    ctx.bezierCurveTo(120, 120, 180, 80, 220, 40);
    ctx.bezierCurveTo(260, -20, 240, -120, 180, -170);
    ctx.bezierCurveTo(120, -220, 60, -200, 10, -140);
    ctx.closePath();

    ctx.strokeStyle = `rgba(200, 146, 74, ${alpha})`;
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    /* Brain folds */
    const folds = [
      [[-80,-140],[-100,-80],[-80,-20]],
      [[-40,-160],[-60,-90],[-40,-30]],
      [[60,-160],[80,-90],[60,-30]],
      [[120,-130],[140,-60],[120,10]],
      [[-160,-80],[-180,-10],[-160,60]],
      [[-110,-100],[-130,-30],[-110,40]],
      [[0,-140],[0,-60],[0,20]],
    ];

    folds.forEach(fold => {
      ctx.beginPath();
      ctx.moveTo(...fold[0]);
      ctx.quadraticCurveTo(...fold[1], ...fold[2]);
      ctx.strokeStyle = `rgba(200,146,74,${alpha * 0.4})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    ctx.restore();
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    /* Subtle background glow at center */
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 300);
    grad.addColorStop(0, 'rgba(200,146,74,0.04)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    /* Animated corridor lines inside brain */
    corridorLines.forEach(line => {
      const pulse = Math.sin(t * line.speed * 60 + line.phase) * 0.5 + 0.5;
      const alpha = pulse * 0.35;
      const len   = line.len * (0.6 + pulse * 0.4);
      const x2    = line.x + Math.cos(line.angle) * len;
      const y2    = line.y + Math.sin(line.angle) * len;

      ctx.beginPath();
      ctx.moveTo(line.x, line.y);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = `hsla(${line.hue}, 55%, 55%, ${alpha})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    /* Brain outline — fades in */
    const brainAlpha = Math.min(t / 2, 0.7);
    drawBrainOutline(brainAlpha);

    t++;
    requestAnimationFrame(animate);
  }

  animate();
}

/* ── Restart button ─────────────────────────────────────────── */
$('restart-btn').addEventListener('click', () => {
  location.reload();
});

/* ================================================================
   6. KEYBOARD: Escape closes any open room
================================================================ */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activeRoom) {
    closeRoom();
  }
});

/* ================================================================
   INIT on page load
================================================================ */
spawnEntryParticles();