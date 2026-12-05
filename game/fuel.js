// Fuel: the number every route is priced in.

export const FUEL_MAX = 100;
export const FUEL_BURN_PER_SECOND = 7;
export const FUEL_SCAN_COST = 5;
export const FUEL_REFILL = 45;

/** Burn while the engine runs; true when the tank runs dry on this step. */
export function burnFuel(state, dt) {
  if (!state.ship.thrusting) return false;
  state.fuel = Math.max(0, state.fuel - FUEL_BURN_PER_SECOND * dt);
  return state.fuel <= 0;
}

/** Fill up at a depot, up to the tank's brim; returns how much fuel went in. */
export function refuelAt(state, site) {
  if (!site.depot) return 0;
  const added = Math.min(FUEL_REFILL, FUEL_MAX - state.fuel);
  state.fuel += added;
  return added;
}

/** What a leg to `site` costs, and whether the tank covers it with a margin for the scan. */
export function canReach(state, site) {
  const dist = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
  const cost = Math.ceil(dist * 0.055) + 4;
  return { cost, ok: cost <= state.fuel, dist };
}
