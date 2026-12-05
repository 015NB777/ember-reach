// The survey skiff: thrust you can see, drift you can feel.
import { WORLD } from './map.js';

export const SHIP_THRUST = 300;
export const SHIP_MAX_SPEED = 340;
export const SHIP_DRAG = 0.16;

/** A fresh skiff at the launch point, nose pointing up-reach. */
export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, trail: [] };
}

/** Push the skiff along (dx, dy) for one step; the nose swings toward the push. */
export function thrust(ship, dx, dy, dt) {
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return;
  const nx = dx / len;
  const ny = dy / len;
  ship.vx += nx * SHIP_THRUST * dt;
  ship.vy += ny * SHIP_THRUST * dt;
  ship.angle = Math.atan2(ny, nx);
  ship.thrusting = true;
}

/** Coast: drag bleeds speed slowly, the hull keeps sliding, the edge of the chart bounces it back. */
export function drift(ship, dt) {
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const m = 14;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - m) { ship.x = WORLD.width - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - m) { ship.y = WORLD.height - m; ship.vy = -Math.abs(ship.vy) * 0.5; }
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
}

/** One step of flight: thrust when steered, always drift. */
export function updateShip(ship, steer, dt) {
  ship.thrusting = false;
  if (steer) thrust(ship, steer.x, steer.y, dt);
  drift(ship, dt);
}

/** The skiff: a dart hull with an ember stripe, a glass nose, and a flame while it burns. */
export function drawShip(ctx, ship) {
  ctx.save();
  if (ship.trail.length > 2) {
    for (let i = 1; i < ship.trail.length; i += 1) {
      const a = i / ship.trail.length;
      ctx.strokeStyle = `rgba(127,231,255,${a * 0.65})`;
      ctx.lineWidth = 2 + a * 4;
      ctx.beginPath();
      ctx.moveTo(ship.trail[i - 1].x, ship.trail[i - 1].y);
      ctx.lineTo(ship.trail[i].x, ship.trail[i].y);
      ctx.stroke();
    }
  }
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.scale(1.6, 1.6);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 8;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.lineTo(0, 14 + flick + 8);
    ctx.lineTo(7, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.moveTo(-4, 14);
    ctx.lineTo(0, 14 + flick);
    ctx.lineTo(4, 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(6, 8);
  ctx.lineTo(13, 14);
  ctx.lineTo(6, 11);
  ctx.lineTo(-6, 11);
  ctx.lineTo(-13, 14);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb454';
  ctx.fillRect(-2, -8, 4, 16);
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.arc(0, -10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
