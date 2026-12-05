// The heads-up display: the numbers a route is decided on, always on screen.
import { FUEL_MAX } from './fuel.js';
import { canReach } from './fuel.js';
import { WORLD } from './map.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,26,0.78)';
  ctx.strokeStyle = 'rgba(127,231,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

/** The big resource figure: fuel, with its bar, samples and score under it. */
export function drawResourceFigure(ctx, state) {
  const x = 16;
  const y = 16;
  panel(ctx, x, y, 268, 118);
  ctx.save();
  ctx.fillStyle = '#93a7bd';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FUEL', x + 14, y + 24);
  const fuelColor = state.fuel <= 20 ? '#ff7a6b' : '#7fe7ff';
  ctx.fillStyle = fuelColor;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(String(Math.ceil(state.fuel)), x + 14, y + 68);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#93a7bd';
  ctx.fillText(`/ ${FUEL_MAX}`, x + 108, y + 68);
  ctx.fillStyle = 'rgba(127,231,255,0.18)';
  ctx.fillRect(x + 14, y + 80, 240, 8);
  ctx.fillStyle = fuelColor;
  ctx.fillRect(x + 14, y + 80, 240 * (state.fuel / FUEL_MAX), 8);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText(`SAMPLES ${state.samples}`, x + 14, y + 108);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`SCORE ${state.score}`, x + 150, y + 108);
  ctx.restore();
}

function drawClock(ctx, state) {
  const w = 218;
  const x = WORLD.width - w - 16;
  panel(ctx, x, 16, w, 64);
  ctx.save();
  const left = Math.max(0, Math.ceil(state.clock));
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  ctx.fillStyle = '#93a7bd';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SURVEY WINDOW', x + 14, 38);
  ctx.fillStyle = left <= 30 ? '#ff7a6b' : '#eaf6ff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`T-${mm}:${ss}`, x + 14, 66);
  ctx.fillStyle = '#93a7bd';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`SITES ${state.sites.filter((s) => s.visited).length}/${state.sites.length}`, x + 128, 66);
  ctx.restore();
}

function drawRoute(ctx, state) {
  const target = state.target;
  if (!target || state.over) return;
  const leg = canReach(state, target);
  ctx.save();
  ctx.strokeStyle = leg.ok ? 'rgba(125,255,154,0.8)' : 'rgba(255,122,107,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const dx = target.x - state.ship.x;
  const dy = target.y - state.ship.y;
  const mx = state.ship.x + dx * 0.25;
  const my = state.ship.y + dy * 0.25;
  // Sit the label above the route line, clear of the site's own name plate.
  const len = Math.hypot(dx, dy) || 1;
  const px = dy / len;
  const py = -dx / len;
  const side = py < 0 ? 1 : -1;
  const lx = mx + px * 36 * side;
  const ly = my + py * 36 * side;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = `${leg.cost} FUEL · ${leg.ok ? 'IN RANGE' : 'TOO FAR'}`;
  const tw = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(8,14,26,0.85)';
  ctx.beginPath();
  ctx.roundRect(lx - tw / 2, ly - 18, tw, 26, 5);
  ctx.fill();
  ctx.fillStyle = leg.ok ? '#7dff9a' : '#ff7a6b';
  ctx.fillText(label, lx, ly + 1);
  ctx.restore();
}

function drawBanner(ctx, state) {
  if (!state.banner || state.time > state.banner.until) return;
  ctx.save();
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(state.banner.text).width + 48;
  const x = WORLD.width / 2 - w / 2;
  const y = 96;
  ctx.fillStyle = 'rgba(8,14,26,0.85)';
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 48, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd23c';
  ctx.fillText(state.banner.text, WORLD.width / 2, y + 33);
  ctx.restore();
}

function drawOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,7,14,0.72)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  if (state.over) {
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('MISSION OVER', WORLD.width / 2, 300);
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(state.over.reason, WORLD.width / 2, 348);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(`SAMPLES ${state.samples}   ·   SCANS ${state.stats.scans}   ·   FINAL SCORE ${state.score}`, WORLD.width / 2, 398);
    ctx.fillStyle = '#93a7bd';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press R or click to fly again', WORLD.width / 2, 448);
  } else if (state.title) {
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('EMBER REACH', WORLD.width / 2, 290);
    ctx.fillStyle = '#7fe7ff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Survey the Veridian Expanse aboard the skiff SS Mote', WORLD.width / 2, 332);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('WASD / arrows — thrust      SPACE — scan      CLICK a site — set course      R — restart', WORLD.width / 2, 398);
    ctx.fillStyle = '#93a7bd';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Fuel prices every leg. Scan before you spend it. The far sites pay best.', WORLD.width / 2, 430);
    if (state.best > 0) {
      ctx.fillStyle = '#ffd23c';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(`BEST SCORE ${state.best}`, WORLD.width / 2, 468);
    }
    ctx.fillStyle = '#7dff9a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS SPACE TO LAUNCH', WORLD.width / 2, 530);
  }
  ctx.restore();
}

function drawHints(ctx, state) {
  if (state.title || state.over) return;
  ctx.save();
  ctx.fillStyle = 'rgba(147,167,189,0.85)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD thrust · SPACE scan · CLICK site to target · R restart', 16, WORLD.height - 16);
  ctx.restore();
}

/** Every frame's interface: figures, clock, route, banner, hints, overlays. */
export function drawHud(ctx, state) {
  drawResourceFigure(ctx, state);
  drawClock(ctx, state);
  drawRoute(ctx, state);
  drawBanner(ctx, state);
  drawHints(ctx, state);
  if (state.title || state.over) drawOverlay(ctx, state);
}
