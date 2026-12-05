// The charted reach: sector grid, starfield, and the sites worth flying to.
// All names, shapes and colours here are original to this game.
export const WORLD = { width: 1280, height: 800 };

export const SITE_KIND = { PLANET: 'planet', FIELD: 'field', STATION: 'station' };

/** A small seeded generator (mulberry32): the same seed charts the same reach. */
export function createSeededRandom(seed) {
  let a = seed | 0;
  return function seededRandom() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SITE_DEFS = [
  { id: 'cinderhold', name: 'Cinderhold', kind: SITE_KIND.PLANET, look: 'ember', x: 240, y: 250, r: 62 },
  { id: 'vellum', name: 'Vellum', kind: SITE_KIND.PLANET, look: 'ice', x: 990, y: 230, r: 44 },
  { id: 'glassmere', name: 'Glassmere', kind: SITE_KIND.PLANET, look: 'crystal', x: 770, y: 645, r: 30 },
  { id: 'anvil', name: 'Pale Anvil', kind: SITE_KIND.PLANET, look: 'rock', x: 430, y: 645, r: 42 },
  { id: 'motes', name: 'The Mote Fields', kind: SITE_KIND.FIELD, look: 'field', x: 165, y: 590, r: 26 },
  { id: 'ash', name: 'Waystation Ash', kind: SITE_KIND.STATION, look: 'station', x: 640, y: 165, r: 20, depot: true },
  { id: 'ember', name: 'Waystation Ember', kind: SITE_KIND.STATION, look: 'station', x: 1150, y: 405, r: 20, depot: true },
];

/** Sample value of a site: further from the launch point pays more, so the map rewards going far. */
export function siteValue(site) {
  return site.value;
}

/** The sites of the reach, jittered a little by the seed and valued by distance from launch. */
export function createSites(random, launchX, launchY) {
  return SITE_DEFS.map((def) => {
    const x = def.x + Math.round((random() - 0.5) * 28);
    const y = def.y + Math.round((random() - 0.5) * 28);
    const dist = Math.hypot(x - launchX, y - launchY);
    const site = { ...def, x, y, scanned: false, visited: false, fuelTaken: false, craters: [] };
    site.value = def.kind === SITE_KIND.STATION ? 0 : 10 + Math.round(dist / 45);
    const spots = def.look === 'ember' || def.look === 'rock' ? 7 : 4;
    for (let i = 0; i < spots; i += 1) {
      const a = random() * Math.PI * 2;
      const d = random() * site.r * 0.62;
      site.craters.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: 3 + random() * site.r * 0.14 });
    }
    return site;
  });
}

/** The nearest site to a point, inside `maxDist` when given; null when nothing is near. */
export function nearestSite(sites, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist === undefined ? Infinity : maxDist;
  for (const site of sites) {
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

/** A pre-rendered backdrop: gradient, nebulae and stars, painted once and blitted each frame. */
export function buildStarfield(random) {
  const bg = document.createElement('canvas');
  bg.width = WORLD.width;
  bg.height = WORLD.height;
  const g = bg.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, '#0a1020');
  grad.addColorStop(0.55, '#070b16');
  grad.addColorStop(1, '#0c1220');
  g.fillStyle = grad;
  g.fillRect(0, 0, WORLD.width, WORLD.height);
  const nebulae = [
    { x: 300, y: 200, r: 260, color: '45,140,160' },
    { x: 1020, y: 560, r: 300, color: '220,110,50' },
    { x: 760, y: 120, r: 220, color: '120,90,200' },
  ];
  for (const n of nebulae) {
    const rg = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, `rgba(${n.color},0.20)`);
    rg.addColorStop(1, `rgba(${n.color},0)`);
    g.fillStyle = rg;
    g.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (let i = 0; i < 240; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    const r = random() < 0.12 ? 2 : 1;
    g.fillStyle = random() < 0.2 ? 'rgba(255,210,140,0.9)' : `rgba(230,240,255,${0.35 + random() * 0.55})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  return bg;
}

/** Sector grid and labels: the map a surveyor reads, faint enough to stay behind the play. */
export function drawSectors(ctx, bg) {
  ctx.drawImage(bg, 0, 0);
  ctx.save();
  ctx.strokeStyle = 'rgba(127,231,255,0.07)';
  ctx.lineWidth = 1;
  for (let x = 320; x < WORLD.width; x += 320) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD.height);
    ctx.stroke();
  }
  for (let y = 266; y < WORLD.height; y += 266) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(147,167,189,0.55)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('SECTOR A1', 300, 24);
  ctx.fillText('SECTOR B1', 972, 24);
  ctx.fillText('SECTOR A2', 12, 556);
  ctx.fillText('SECTOR B2', 972, 556);
  ctx.restore();
}

function drawPlanetBody(ctx, site) {
  const looks = {
    ember: { body: '#c94f2a', rim: '#ff8a4c', dark: '#8a2f16', glow: 'rgba(255,122,60,0.35)' },
    ice: { body: '#a8d8f0', rim: '#eaf8ff', dark: '#6fa8c8', glow: 'rgba(150,210,255,0.30)' },
    crystal: { body: '#7fd8b8', rim: '#d8fff0', dark: '#3f9a80', glow: 'rgba(120,240,200,0.30)' },
    rock: { body: '#b8a88f', rim: '#e8dcc8', dark: '#7a6a55', glow: 'rgba(220,200,170,0.22)' },
  };
  const look = looks[site.look];
  ctx.save();
  ctx.shadowColor = look.glow;
  ctx.shadowBlur = 26;
  const grad = ctx.createRadialGradient(site.x - site.r * 0.35, site.y - site.r * 0.4, site.r * 0.15, site.x, site.y, site.r);
  grad.addColorStop(0, look.rim);
  grad.addColorStop(0.45, look.body);
  grad.addColorStop(1, look.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (site.look === 'ice') {
    ctx.strokeStyle = 'rgba(234,248,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.r * 1.55, site.r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (site.look === 'crystal') {
    ctx.strokeStyle = 'rgba(216,255,240,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const a = -0.6 + i * 0.7;
      ctx.beginPath();
      ctx.moveTo(site.x + Math.cos(a) * site.r * 0.3, site.y + Math.sin(a) * site.r * 0.3);
      ctx.lineTo(site.x + Math.cos(a + 0.5) * site.r * 0.95, site.y + Math.sin(a + 0.5) * site.r * 0.95);
      ctx.stroke();
    }
  }
  ctx.fillStyle = look.dark;
  for (const c of site.craters) {
    ctx.beginPath();
    ctx.arc(site.x + c.dx, site.y + c.dy, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (site.look === 'ember') {
    ctx.fillStyle = 'rgba(255,190,90,0.85)';
    ctx.beginPath();
    ctx.arc(site.x - site.r * 0.3, site.y + site.r * 0.25, 5, 0, Math.PI * 2);
    ctx.arc(site.x + site.r * 0.35, site.y - site.r * 0.15, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawField(ctx, site) {
  ctx.save();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const d = site.r * (0.55 + (i % 3) * 0.28);
    const x = site.x + Math.cos(a) * d;
    const y = site.y + Math.sin(a) * d;
    const r = 5 + (i % 3) * 3;
    ctx.fillStyle = i % 2 ? '#cfc8b8' : '#9a917e';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStation(ctx, site) {
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * site.r;
    const y = Math.sin(a) * site.r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#2a2118';
  ctx.fill();
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('F', 0, 1);
  ctx.restore();
}

/** Every site on the map, plus the label a surveyor reads under each one. */
export function drawSites(ctx, sites) {
  for (const site of sites) {
    if (site.kind === SITE_KIND.FIELD) drawField(ctx, site);
    else if (site.kind === SITE_KIND.STATION) drawStation(ctx, site);
    else drawPlanetBody(ctx, site);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = site.visited ? '#7dff9a' : '#eaf6ff';
    const labelY = site.y + site.r + 24;
    ctx.fillText(site.name.toUpperCase(), site.x, labelY);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = site.visited ? '#7dff9a' : site.scanned ? '#ffd23c' : '#93a7bd';
    const sub = site.visited
      ? 'SURVEYED ✓'
      : site.kind === SITE_KIND.STATION
        ? 'FUEL DEPOT'
        : site.scanned
          ? `VALUE ${site.value} SAMPLES`
          : 'UNSCANNED · ???';
    ctx.fillText(sub, site.x, labelY + 19);
    ctx.restore();
  }
}
