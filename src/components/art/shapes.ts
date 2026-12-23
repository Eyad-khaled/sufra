/** Small path helpers shared by the illustrations. All coordinates are in a 400 × 400 box. */

/** A soft wave along a horizontal line, used for lettuce, sauce and patty texture */
export const wavePath = (x0: number, x1: number, y: number, amplitude: number, step: number) => {
  let d = `M${x0} ${y}`;
  let up = true;
  for (let x = x0; x < x1; x += step) {
    const next = Math.min(x + step, x1);
    d += ` Q${(x + next) / 2} ${y + (up ? -amplitude : amplitude)} ${next} ${y}`;
    up = !up;
  }
  return d;
};

/** Drips hanging from a straight edge: cheese and sauce */
export const dripPath = (x0: number, x1: number, y: number, thickness: number, drips: [number, number][]) => {
  let d = `M${x0} ${y} H${x1} V${y + thickness}`;
  const sorted = [...drips].sort((a, b) => b[0] - a[0]);
  for (const [x, length] of sorted) {
    d += ` H${x + 9} Q${x + 9} ${y + thickness + length} ${x} ${y + thickness + length} Q${x - 9} ${y + thickness + length} ${x - 9} ${y + thickness}`;
  }
  d += ` H${x0} Z`;
  return d;
};

/** Bumpy outline for fried coatings */
export const bumpyRect = (x: number, y: number, w: number, h: number, bump: number) => {
  const n = Math.round(w / (bump * 2));
  const step = w / n;
  let d = `M${x} ${y + h / 2}`;
  d += ` Q${x} ${y} ${x + step / 2} ${y}`;
  for (let i = 0; i < n - 1; i++) {
    const cx = x + step / 2 + step * i;
    d += ` Q${cx + step / 2} ${y - bump} ${cx + step} ${y}`;
  }
  d += ` Q${x + w} ${y} ${x + w} ${y + h / 2}`;
  d += ` Q${x + w} ${y + h} ${x + w - step / 2} ${y + h}`;
  for (let i = 0; i < n - 1; i++) {
    const cx = x + w - step / 2 - step * i;
    d += ` Q${cx - step / 2} ${y + h + bump * 0.7} ${cx - step} ${y + h}`;
  }
  d += ` Q${x} ${y + h} ${x} ${y + h / 2} Z`;
  return d;
};

/** Deterministic pseudo-random numbers so server and client draw the same speckles */
export const seeded = (seed: number) => {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
};
