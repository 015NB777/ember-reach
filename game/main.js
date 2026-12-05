// Boot and the one loop: input each frame, the world in fixed 1/60 s steps,
// and the shot hook that stages a real game forward for screenshots.
//
// ?seed=N fixes the chart. ?shot=cover|scan|arrive|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { WORLD, createSeededRandom, createSites, nearestSite } from './map.js';
import { drawSectors, drawSites, buildStarfield } from './map.js';
import { createShip, updateShip } from './ship.js';
import { burnFuel, refuelAt, canReach } from './fuel.js';
import { startScan, updateScan, drawScan } from './scan.js';
import { logDiscovery, renderLog } from './log.js';
import { drawShip } from './ship.js';
import { drawHud } from './hud.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const LAUNCH = { x: 640, y: 430 };
const CLOCK_SECONDS = 240;
const BEST_KEY = 'ember-reach.best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

/** A fresh survey: skiff, chart, tank, clock, and one launch line in the log. */
export function createState(seedValue) {
  const random = createSeededRandom(seedValue);
  const state = {
    seed: seedValue,
    time: 0,
    clock: CLOCK_SECONDS,
    fuel: 100,
    samples: 0,
    score: 0,
    ship: createShip(LAUNCH.x, LAUNCH.y),
    sites: createSites(random, LAUNCH.x, LAUNCH.y),
    log: [],
    scan: { active: false, t: 0, x: 0, y: 0 },
    target: null,
    over: null,
    title: true,
    banner: null,
    stats: { scans: 0 },
    best: readBest(),
    bg: buildStarfield(random),
  };
  logDiscovery(state, 'LAUNCH', 'SS Mote departed — chart the Expanse.');
  return state;
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function showBanner(state, text) {
  state.banner = { text, until: state.time + 2.5 };
}

function endSurvey(state, reason) {
  state.over = { reason };
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
  status.textContent = `Mission over: ${reason}. Score ${state.score}.`;
}

/** Arrivals: docking slow at a site surveys it; a depot refills the tank. */
function checkArrivals(state) {
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  for (const site of state.sites) {
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y) - site.r;
    if (d > 90 && site.depot) site.fuelTaken = false;
    if (d >= 30 || speed >= 110) continue;
    if (site.depot) {
      if (!site.fuelTaken) {
        const added = refuelAt(state, site);
        if (added > 0) {
          site.fuelTaken = true;
          logDiscovery(state, 'FUEL', `${site.name}: +${Math.round(added)} fuel.`);
          showBanner(state, `REFUELLED — ${site.name.toUpperCase()}`);
        }
      }
    } else if (!site.visited) {
      site.visited = true;
      site.scanned = true;
      state.samples += site.value;
      state.score += site.value * 10 + 25;
      logDiscovery(state, 'ARRIVE', `${site.name}: +${site.value} samples.`);
      showBanner(state, `DISCOVERY — ${site.name.toUpperCase()} +${site.value}`);
      status.textContent = `Arrived at ${site.name}, ${site.value} samples.`;
    }
  }
}

/** One fixed step of the whole game, driven by this step's input. */
export function stepWorld(state, input, dt) {
  state.time += dt;
  if (input.target !== undefined) state.target = input.target;
  if (input.scan) startScan(state);
  const steer = state.fuel <= 0 ? null : input.steer;
  updateShip(state.ship, steer, dt);
  burnFuel(state, dt);
  updateScan(state, dt);
  checkArrivals(state);
  state.clock -= dt;
  if (state.clock <= 0 && !state.over) {
    state.clock = 0;
    endSurvey(state, 'THE SURVEY WINDOW CLOSED');
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (state.fuel <= 0 && speed < 25 && !state.over) {
    endSurvey(state, 'OUT OF FUEL — ADRIFT IN THE REACH');
  }
}

function drawWorld(state) {
  drawSectors(ctx, state.bg);
  drawSites(ctx, state.sites);
  drawScan(ctx, state);
  drawShip(ctx, state.ship);
  drawHud(ctx, state);
  renderLog(ctx, state);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / WORLD.width, window.innerHeight / WORLD.height);
  canvas.style.width = `${Math.floor(WORLD.width * scale)}px`;
  canvas.style.height = `${Math.floor(WORLD.height * scale)}px`;
}

/** The screenshot scenes: each plays the real rules forward from a fresh chart. */
function stageShot(name, state) {
  state.title = false;
  const vellum = state.sites.find((s) => s.id === 'vellum');
  const steerToward = (tx, ty) => {
    const dx = tx - state.ship.x;
    const dy = ty - state.ship.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  };
  const runFor = (seconds, steerFn, scanAt) => {
    const steps = Math.round(seconds / STEP);
    for (let i = 0; i < steps; i += 1) {
      stepWorld(state, { steer: steerFn ? steerFn() : null, scan: scanAt !== undefined && i === Math.round(scanAt / STEP) }, STEP);
      if (state.over) break;
    }
  };
  if (name === 'scan') {
    // Fly in under control, stop off Vellum's shoulder, hold still while the ring goes out.
    let settled = false;
    for (let i = 0; i < 14 / STEP && !settled; i += 1) {
      const dx = vellum.x - state.ship.x;
      const dy = vellum.y - state.ship.y;
      const dist = Math.hypot(dx, dy);
      const want = dist < 180 ? 0 : Math.min(140, (dist - 170) * 2);
      const desVx = (dx / (dist || 1)) * want;
      const desVy = (dy / (dist || 1)) * want;
      const sx = desVx - state.ship.vx;
      const sy = desVy - state.ship.vy;
      const sl = Math.hypot(sx, sy);
      stepWorld(state, { steer: sl > 20 ? { x: sx / sl, y: sy / sl } : null }, STEP);
      settled = dist < 200 && Math.hypot(state.ship.vx, state.ship.vy) < 40;
    }
    stepWorld(state, { steer: null, scan: true }, STEP);
    runFor(0.9, () => {
      const speed = Math.hypot(state.ship.vx, state.ship.vy);
      if (speed < 25) return null;
      return { x: -state.ship.vx / speed, y: -state.ship.vy / speed };
    });
  } else if (name === 'arrive') {
    state.target = vellum;
    logDiscovery(state, 'TARGET', 'Course set — Vellum.');
    let docked = false;
    for (let i = 0; i < 30 / STEP && !docked; i += 1) {
      const dx = vellum.x - state.ship.x;
      const dy = vellum.y - state.ship.y;
      const dist = Math.hypot(dx, dy);
      const want = Math.min(130, dist * 1.4);
      const desVx = (dx / (dist || 1)) * want;
      const desVy = (dy / (dist || 1)) * want;
      const sx = desVx - state.ship.vx;
      const sy = desVy - state.ship.vy;
      const sl = Math.hypot(sx, sy);
      stepWorld(state, { steer: sl > 20 ? { x: sx / sl, y: sy / sl } : null }, STEP);
      docked = vellum.visited;
    }
    runFor(0.5, null);
  } else if (name === 'end') {
    runFor(60, () => ({ x: 0.97, y: 0.24 }));
    runFor(0.3, null);
  } else {
    state.target = vellum;
    const leg = canReach(state, vellum);
    logDiscovery(state, 'TARGET', `Course set — Vellum, ${leg.cost} fuel.`);
    runFor(2.0, () => steerToward(vellum.x, vellum.y));
    stepWorld(state, { steer: null, scan: true }, STEP);
    runFor(1.5, () => steerToward(vellum.x, vellum.y));
    const glassmere = state.sites.find((s) => s.id === 'glassmere');
    runFor(1.1, () => steerToward(glassmere.x, glassmere.y));
  }
  let painted = 0;
  function paint() {
    drawWorld(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Keyboard, mouse and the live loop. */
export function bootstrap() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const state = createState(seed);
  const keys = new Set();
  let scanQueued = false;

  const steerFromKeys = () => {
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  };

  function startFlying() {
    state.title = false;
    state.over = null;
    status.textContent = 'Flying. Thrust with WASD, scan with Space.';
  }

  function restart() {
    const fresh = createState(Math.floor(Math.random() * 4294967296));
    Object.assign(state, fresh);
    state.title = false;
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'tab') {
      event.preventDefault();
      const unscanned = state.sites;
      const idx = unscanned.indexOf(state.target);
      state.target = unscanned[(idx + 1) % unscanned.length];
      if (state.target) logDiscovery(state, 'TARGET', `Course set — ${state.target.name}.`);
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      if (state.title || state.over) {
        if (state.title) startFlying();
        else restart();
        return;
      }
      scanQueued = true;
      return;
    }
    if (key === 'r') {
      if (!state.title) restart();
      return;
    }
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

  canvas.addEventListener('click', (event) => {
    if (state.title) {
      startFlying();
      return;
    }
    if (state.over) {
      restart();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WORLD.width;
    const y = ((event.clientY - rect.top) / rect.height) * WORLD.height;
    const site = nearestSite(state.sites, x, y, 60);
    if (site) {
      state.target = site;
      const leg = canReach(state, site);
      logDiscovery(state, 'TARGET', `Course set — ${site.name}, ${leg.cost} fuel.`);
    } else {
      state.target = null;
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) keys.clear();
  });

  if (shot) {
    stageShot(shot, state);
    return;
  }

  let last = performance.now();
  let accumulator = 0;
  status.textContent = 'Ember Reach. Click or press Space to launch.';
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      if (!state.title && !state.over) {
        const input = { steer: steerFromKeys(), scan: scanQueued };
        scanQueued = false;
        stepWorld(state, input, STEP);
      }
      accumulator -= STEP;
    }
    drawWorld(state);
  }
  requestAnimationFrame(frame);
}

bootstrap();
