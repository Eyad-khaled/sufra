import type { ReactNode } from "react";
import type { BunStyle, BurgerArtSpec, BurgerExtra, PattyStyle } from "@/lib/art/types";
import { bumpyRect, dripPath, seeded, wavePath } from "./shapes";

type Layer = { height: number; draw: (y: number) => ReactNode };

const BUN: Record<BunStyle, { base: string; shade: string; light: string; seed: string | null }> = {
  sesame: { base: "#e8a04a", shade: "#b8692a", light: "#fbe2b0", seed: "#fff3d6" },
  brioche: { base: "#d9822b", shade: "#9c4f17", light: "#f6c06b", seed: null },
  potato: { base: "#f2c46d", shade: "#c98f3a", light: "#fff0c4", seed: null },
  charcoal: { base: "#3a3433", shade: "#1f1b1a", light: "#6b6260", seed: "#d9d2c5" },
};

const SEEDS: [number, number, number][] = [
  [150, 34, -20], [200, 22, 0], [252, 34, 20], [120, 62, -30], [178, 52, 10],
  [228, 56, -10], [282, 62, 30], [160, 84, 15], [214, 86, 0], [262, 88, -15],
];

const topBun = (bun: BunStyle): Layer => {
  const c = BUN[bun];
  return {
    height: 112,
    draw: (y) => (
      <g>
        <path d={`M58 ${y + 108} C58 ${y + 30} 122 ${y} 200 ${y} C278 ${y} 342 ${y + 30} 342 ${y + 108} Q342 ${y + 116} 332 ${y + 116} H68 Q58 ${y + 116} 58 ${y + 108}Z`} fill={c.base} />
        <path d={`M64 ${y + 100} H336 Q338 ${y + 114} 330 ${y + 114} H70 Q62 ${y + 114} 64 ${y + 100}Z`} fill={c.shade} opacity=".55" />
        <path d={`M98 ${y + 54} Q140 ${y + 16} 196 ${y + 12}`} stroke={c.light} strokeWidth="9" strokeLinecap="round" fill="none" opacity=".75" />
        {c.seed && (
          <g fill={c.seed}>
            {SEEDS.map(([x, dy, r]) => (
              <ellipse key={`${x}-${dy}`} cx={x} cy={y + dy} rx="6" ry="3" transform={`rotate(${r} ${x} ${y + dy})`} />
            ))}
          </g>
        )}
      </g>
    ),
  };
};

const bottomBun = (bun: BunStyle): Layer => {
  const c = BUN[bun];
  return {
    height: 44,
    draw: (y) => (
      <g>
        <path d={`M62 ${y} H338 C338 ${y + 34} 300 ${y + 44} 200 ${y + 44} C100 ${y + 44} 62 ${y + 34} 62 ${y}Z`} fill={c.base} />
        <path d={`M62 ${y} H338 V${y + 7} H62Z`} fill={c.light} opacity=".8" />
        <path d={`M90 ${y + 34} Q200 ${y + 48} 310 ${y + 34}`} stroke={c.shade} strokeWidth="6" fill="none" opacity=".5" strokeLinecap="round" />
      </g>
    ),
  };
};

const sauce = (color: string): Layer => ({
  height: 8,
  draw: (y) => <path d={dripPath(66, 334, y, 6, [[96, 10], [150, 6], [214, 12], [276, 7], [316, 10]])} fill={color} />,
});

const cheese = (color: string): Layer => ({
  height: 6,
  draw: (y) => (
    <path d={`M52 ${y} H348 L332 ${y + 10} L322 ${y + 30} L310 ${y + 10} H262 L250 ${y + 36} L238 ${y + 10} H170 L160 ${y + 28} L148 ${y + 10} H92 L84 ${y + 24} L74 ${y + 10}Z`} fill={color} />
  ),
});

const PATTY: Record<PattyStyle, Layer> = {
  beef: {
    height: 30,
    draw: (y) => (
      <g>
        <rect x="54" y={y} width="292" height="30" rx="15" fill="#5a2a10" />
        <path d={wavePath(62, 338, y + 12, 5, 16)} stroke="#8a4a1f" strokeWidth="4" fill="none" opacity=".8" />
        <path d={`M70 ${y + 25} H330`} stroke="#3a1a08" strokeWidth="4" strokeLinecap="round" opacity=".6" />
      </g>
    ),
  },
  chicken: {
    height: 42,
    draw: (y) => (
      <g>
        <path d={bumpyRect(48, y + 4, 304, 36, 9)} fill="#d98a2b" />
        <path d={bumpyRect(60, y + 10, 280, 18, 7)} fill="#efab4a" opacity=".8" />
        {[88, 140, 196, 250, 304].map((x) => (
          <circle key={x} cx={x} cy={y + 30} r="3" fill="#a8581a" />
        ))}
      </g>
    ),
  },
  falafel: {
    height: 34,
    draw: (y) => {
      const rand = seeded(y);
      return (
        <g>
          <rect x="56" y={y} width="288" height="34" rx="17" fill="#7a5426" />
          <rect x="66" y={y + 4} width="268" height="10" rx="5" fill="#9a6d35" />
          {Array.from({ length: 22 }, (_, i) => (
            <circle key={i} cx={74 + rand() * 252} cy={y + 8 + rand() * 20} r={1.8 + rand() * 1.6} fill="#8fbf4a" />
          ))}
        </g>
      );
    },
  },
  mushroom: {
    height: 32,
    draw: (y) => (
      <g>
        <path d={`M60 ${y + 26} Q60 ${y} 200 ${y} Q340 ${y} 340 ${y + 26} Q340 ${y + 32} 330 ${y + 32} H70 Q60 ${y + 32} 60 ${y + 26}Z`} fill="#4a3224" />
        {[90, 124, 158, 192, 226, 260, 294].map((x) => (
          <path key={x} d={`M${x} ${y + 30} L${x + 14} ${y + 14}`} stroke="#7a5a44" strokeWidth="3" strokeLinecap="round" />
        ))}
      </g>
    ),
  },
};

const TOPPING: Record<BurgerExtra, Layer> = {
  lettuce: {
    height: 12,
    draw: (y) => (
      <g>
        <path d={`${wavePath(50, 350, y + 4, 8, 20)} L350 ${y + 14} H50Z`} fill="#6b9a2e" />
        <path d={wavePath(64, 336, y + 8, 4, 22)} stroke="#9cc95a" strokeWidth="3" fill="none" />
      </g>
    ),
  },
  tomato: {
    height: 12,
    draw: (y) => (
      <g>
        <ellipse cx="140" cy={y + 6} rx="76" ry="10" fill="#d8301f" />
        <ellipse cx="262" cy={y + 6} rx="76" ry="10" fill="#e3401f" />
        <ellipse cx="140" cy={y + 4} rx="52" ry="5" fill="#f25a3c" />
        <ellipse cx="262" cy={y + 4} rx="52" ry="5" fill="#f56a46" />
      </g>
    ),
  },
  onion: {
    height: 8,
    draw: (y) => (
      <g fill="none" stroke="#e9d7f0" strokeWidth="5">
        {[100, 160, 222, 290].map((x) => (
          <ellipse key={x} cx={x} cy={y + 4} rx="30" ry="4" />
        ))}
        <ellipse cx="190" cy={y + 4} rx="20" ry="3" stroke="#b98ac8" />
      </g>
    ),
  },
  pickles: {
    height: 8,
    draw: (y) => (
      <g>
        {[96, 158, 220, 284].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={y + 4} rx="26" ry="5" fill="#5c8a24" />
            <ellipse cx={x} cy={y + 3} rx="17" ry="2.5" fill="#a8cf5c" />
          </g>
        ))}
      </g>
    ),
  },
  jalapeno: {
    height: 8,
    draw: (y) => (
      <g>
        {[88, 134, 182, 230, 276, 318].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={y + 4} rx="18" ry="5" fill="#3f7a1e" />
            <ellipse cx={x} cy={y + 4} rx="9" ry="2.5" fill="#d9e9a8" />
          </g>
        ))}
      </g>
    ),
  },
  bacon: {
    height: 12,
    draw: (y) => (
      <g fill="none" strokeLinecap="round">
        <path d={wavePath(58, 342, y + 4, 4, 24)} stroke="#a3361d" strokeWidth="8" />
        <path d={wavePath(58, 342, y + 4, 4, 24)} stroke="#f2b8a0" strokeWidth="2" />
        <path d={wavePath(70, 330, y + 9, 4, 26)} stroke="#8c2a14" strokeWidth="7" />
      </g>
    ),
  },
  egg: {
    height: 16,
    draw: (y) => (
      <g>
        <path d={`M58 ${y + 12} Q70 ${y - 2} 130 ${y + 2} Q200 ${y - 6} 270 ${y + 2} Q336 ${y - 2} 344 ${y + 12} Q330 ${y + 20} 200 ${y + 18} Q70 ${y + 20} 58 ${y + 12}Z`} fill="#fffaf0" />
        <ellipse cx="214" cy={y + 6} rx="34" ry="11" fill="#ffb21a" />
        <ellipse cx="206" cy={y + 3} rx="10" ry="3" fill="#ffd77a" />
      </g>
    ),
  },
  mushrooms: {
    height: 12,
    draw: (y) => (
      <g>
        {[94, 150, 206, 262, 312].map((x) => (
          <g key={x}>
            <path d={`M${x - 24} ${y + 10} Q${x - 24} ${y - 6} ${x} ${y - 6} Q${x + 24} ${y - 6} ${x + 24} ${y + 10}Z`} fill="#8a5a33" />
            <rect x={x - 6} y={y + 4} width="12" height="8" rx="3" fill="#d8b98e" />
          </g>
        ))}
      </g>
    ),
  },
  rings: {
    height: 22,
    draw: (y) => (
      <g fill="none">
        <ellipse cx="140" cy={y + 11} rx="74" ry="12" stroke="#c97a1e" strokeWidth="14" />
        <ellipse cx="262" cy={y + 11} rx="74" ry="12" stroke="#d98a2b" strokeWidth="14" />
        <ellipse cx="262" cy={y + 7} rx="70" ry="9" stroke="#f2b45a" strokeWidth="4" />
      </g>
    ),
  },
  slaw: {
    height: 14,
    draw: (y) => {
      const rand = seeded(y + 7);
      const colors = ["#7b2d6e", "#f4efe2", "#f28c28", "#9cc95a"];
      return (
        <g strokeLinecap="round" strokeWidth="4">
          <path d={`M60 ${y + 14} Q200 ${y - 4} 340 ${y + 14}Z`} fill="#f4efe2" />
          {Array.from({ length: 30 }, (_, i) => {
            const x = 70 + rand() * 260;
            const yy = y + 4 + rand() * 9;
            return <path key={i} d={`M${x} ${yy} l${10 + rand() * 12} ${rand() * 6 - 3}`} stroke={colors[i % colors.length]} />;
          })}
        </g>
      );
    },
  },
};

/** Builds the stack bottom-up so each layer naturally sits on the one below */
const buildLayers = (spec: BurgerArtSpec): Layer[] => {
  const layers: Layer[] = [bottomBun(spec.bun), sauce(spec.sauce)];
  spec.patties.forEach((patty, index) => {
    layers.push(PATTY[patty]);
    if (spec.cheese && (index === 0 || spec.patties.length > 1)) layers.push(cheese(spec.cheese));
  });
  for (const topping of [...spec.toppings].reverse()) layers.push(TOPPING[topping]);
  layers.push(topBun(spec.bun));
  return layers;
};

const OVERLAP = 3;

export const renderBurger = (spec: BurgerArtSpec) => {
  const layers = buildLayers(spec);
  const total = layers.reduce((sum, layer) => sum + layer.height - OVERLAP, 0) + OVERLAP;
  const bottom = 210 + total / 2;
  let cursor = bottom;
  const placed = layers.map((layer, index) => {
    cursor -= layer.height - (index === 0 ? 0 : OVERLAP);
    return { layer, y: cursor };
  });
  // Cheese is drawn after the patty it sits on, so it drips over it
  return (
    <g>
      <ellipse cx="200" cy={bottom + 14} rx="160" ry="14" fill="#2b1407" opacity=".16" />
      {placed.map(({ layer, y }, index) => (
        <g key={index}>{layer.draw(y)}</g>
      ))}
    </g>
  );
};
