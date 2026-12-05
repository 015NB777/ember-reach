// The survey scan: a ring goes out, and the reach answers.
import { FUEL_SCAN_COST } from './fuel.js';
import { nearestSite } from './map.js';
import { logDiscovery } from './log.js';

export const SCAN_DURATION = 1.5;
export const SCAN_MAX_RADIUS = 270;

/** How wide the ring is, part-way through a scan. */
export function scanRadius(progress) {
  return 40 + progress * (SCAN_MAX_RADIUS - 40);
}

/** Open a scan from the skiff; it costs fuel and takes a moment to answer. */
export function startScan(state) {
  if (state.scan.active || state.over) return false;
  if (state.fuel < FUEL_SCAN_COST) {
    logDiscovery(state, 'ALERT', 'Scan failed — not enough fuel.');
    return false;
  }
  state.fuel -= FUEL_SCAN_COST;
  state.scan = { active: true, t: 0, x: state.ship.x, y: state.ship.y };
  return true;
}

/** The scan lands: the nearest unscanned site inside the ring gives up its value. */
export function completeScan(state) {
  state.scan.active = false;
  const radius = SCAN_MAX_RADIUS;
  const site = nearestSite(
    state.sites.filter((s) => !s.scanned),
    state.scan.x,
    state.scan.y,
    radius,
  );
  state.stats.scans += 1;
  state.score += 15;
  if (!site) {
    logDiscovery(state, 'SCAN', 'Empty reach — no unscanned sites in range.');
    return null;
  }
  site.scanned = true;
  const depotNote = site.depot ? ' · fuel depot' : '';
  logDiscovery(state, 'SCAN', `${site.name}: value ${site.value} samples${depotNote}.`);
  return site;
}

/** Advance a running scan; it answers when its time is up. */
export function updateScan(state, dt) {
  if (!state.scan.active) return;
  state.scan.t += dt;
  if (state.scan.t >= SCAN_DURATION) completeScan(state);
}

/** The expanding ring and its progress, drawn over the map. */
export function drawScan(ctx, state) {
  if (!state.scan.active) return;
  const progress = Math.min(1, state.scan.t / SCAN_DURATION);
  const radius = scanRadius(progress);
  ctx.save();
  ctx.strokeStyle = `rgba(125,255,154,${0.9 - progress * 0.4})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(state.scan.x, state.scan.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(125,255,154,0.08)';
  ctx.beginPath();
  ctx.arc(state.scan.x, state.scan.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7dff9a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.round(progress * 100)}%`, state.ship.x, state.ship.y - 34);
  ctx.restore();
}
