import type { DessertArtSpec, DrinkArtSpec, FriesArtSpec, SideArtSpec } from "@/lib/art/types";
import { bumpyRect, seeded, wavePath } from "./shapes";

const CHAR = "#2b1407";
const SHADOW = <ellipse cx="200" cy="356" rx="130" ry="13" fill={CHAR} opacity=".16" />;

/* ---------------- Fries ---------------- */

const FRY_COLOR: Record<FriesArtSpec["style"], [string, string]> = {
  crinkle: ["#ffcf4a", "#e8a020"],
  cheese: ["#ffcf4a", "#e8a020"],
  loaded: ["#ffcf4a", "#e8a020"],
  dukkah: ["#f6c04a", "#c98a1e"],
  sweet: ["#f28c28", "#c9601a"],
};

const FRIES: [number, number, number][] = [
  [138, 90, -14], [160, 70, -8], [184, 58, -3], [206, 50, 2], [228, 62, 7], [252, 74, 12],
  [150, 108, -10], [174, 96, -4], [198, 84, 1], [222, 92, 5], [246, 100, 10], [268, 112, 15],
];

const crinkleFry = (x: number, top: number, angle: number, colors: [string, string], key: number) => {
  const zig = Array.from({ length: 9 }, (_, i) => `L${i % 2 ? x - 13 : x - 10} ${top + 14 + i * 14}`).join(" ");
  return (
    <g key={key} transform={`rotate(${angle} ${x} 260)`}>
      <path d={`M${x - 11} ${top} H${x + 11} V250 H${x - 11}Z`} fill={colors[0]} />
      <path d={`M${x - 11} ${top} ${zig} L${x - 11} 250`} stroke={colors[1]} strokeWidth="2" fill="none" />
      <rect x={x - 11} y={top} width="22" height="6" rx="2" fill={colors[1]} opacity=".6" />
    </g>
  );
};

export const renderFries = (spec: FriesArtSpec) => {
  const colors = FRY_COLOR[spec.style];
  const rand = seeded(spec.style.length * 31);
  const toppings = spec.style === "cheese" || spec.style === "loaded";
  return (
    <g>
      {SHADOW}
      {FRIES.map(([x, top, angle], i) => crinkleFry(x, top, angle, colors, i))}
      {toppings && (
        <path d="M118 196 Q150 160 200 170 Q252 158 286 194 L280 214 Q272 234 262 214 Q240 230 226 212 Q206 240 192 212 Q170 228 154 210 Q138 232 126 212Z" fill="#ffb703" />
      )}
      {spec.style === "loaded" && (
        <g>
          {[[150, 186], [184, 176], [222, 182], [256, 192], [200, 196], [168, 200]].map(([x, y]) => (
            <rect key={`${x}${y}`} x={x - 8} y={y - 6} width="16" height="12" rx="4" fill="#5a2a10" transform={`rotate(${x % 30} ${x} ${y})`} />
          ))}
          {[[136, 192], [238, 172], [270, 200]].map(([x, y]) => (
            <ellipse key={`${x}${y}`} cx={x} cy={y} rx="10" ry="6" fill="#5c8a24" />
          ))}
          <path d={wavePath(132, 272, 184, 7, 14)} stroke="#f28c28" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
      {spec.style === "dukkah" &&
        Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={130 + rand() * 140} cy={60 + rand() * 170} r={1.6 + rand() * 1.4} fill={i % 3 ? "#7a4a1a" : "#c4320f"} />
        ))}
      {/* carton */}
      <path d="M108 200 H292 L270 346 H130Z" fill={spec.carton} />
      <path d="M108 200 H292 L290 214 H110Z" fill={CHAR} opacity=".18" />
      <circle cx="200" cy="276" r="30" fill="none" stroke={spec.carton === "#fff8e7" ? CHAR : "#fff8e7"} strokeWidth="9" />
    </g>
  );
};

/* ---------------- Sides ---------------- */

const paperBoat = (fill = "#fff8e7") => (
  <g>
    <path d="M70 250 H330 L306 334 H94Z" fill={fill} />
    <path d="M70 250 H330 L326 264 H74Z" fill={CHAR} opacity=".12" />
    <path d="M86 300 H314" stroke="#e3261b" strokeWidth="6" strokeDasharray="14 10" />
  </g>
);

const RING = (cx: number, cy: number, rx: number, ry: number, key: string) => (
  <g key={key}>
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#b8681a" strokeWidth="30" />
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#e59a3a" strokeWidth="22" />
    <ellipse cx={cx} cy={cy - 4} rx={rx - 6} ry={ry - 4} fill="none" stroke="#f6c67a" strokeWidth="5" strokeDasharray="8 10" />
  </g>
);

export const renderSide = (spec: SideArtSpec) => {
  const rand = seeded(spec.style.length * 17);
  switch (spec.style) {
    case "rings":
      return (
        <g>
          {SHADOW}
          {RING(200, 310, 104, 30, "a")}
          {RING(188, 252, 96, 28, "b")}
          {RING(210, 196, 88, 26, "c")}
          {RING(196, 142, 78, 24, "d")}
        </g>
      );
    case "pickles":
      return (
        <g>
          {SHADOW}
          {[[140, 226], [196, 210], [254, 224], [170, 252], [230, 250], [292, 244], [116, 252]].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r="30" fill="#c98a2b" />
              <circle cx={x} cy={y} r="20" fill="#9cc95a" opacity=".7" />
              <circle cx={x} cy={y} r="22" fill="none" stroke="#a5661a" strokeWidth="3" strokeDasharray="4 5" />
            </g>
          ))}
          {paperBoat()}
        </g>
      );
    case "sticks":
      return (
        <g>
          {SHADOW}
          {[[-24, 120], [-8, 170], [10, 220], [24, 270]].map(([angle, x]) => (
            <g key={x} transform={`rotate(${angle} ${x} 220)`}>
              <rect x={x - 20} y="96" width="40" height="230" rx="20" fill="#d98a2b" />
              <rect x={x - 12} y="104" width="12" height="210" rx="6" fill="#f2b45a" opacity=".8" />
            </g>
          ))}
          <path d="M184 150 C190 120 238 118 250 152" stroke="#fff3d6" strokeWidth="10" fill="none" strokeLinecap="round" />
          <circle cx="306" cy="318" r="34" fill="#c4320f" />
          <ellipse cx="306" cy="310" rx="26" ry="10" fill="#e3401f" />
        </g>
      );
    case "slaw":
      return (
        <g>
          {SHADOW}
          <path d="M80 210 Q200 150 320 210 Z" fill="#f4efe2" />
          {Array.from({ length: 70 }, (_, i) => {
            const x = 96 + rand() * 208;
            const y = 172 + rand() * 40;
            const color = ["#7b2d6e", "#f4efe2", "#f28c28", "#9cc95a", "#a34a8c"][i % 5];
            return <path key={i} d={`M${x} ${y} q${8 + rand() * 8} ${-6 + rand() * 12} ${18 + rand() * 12} ${-4 + rand() * 8}`} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />;
          })}
          <path d="M70 210 H330 Q320 300 200 312 Q80 300 70 210Z" fill="#6b9a2e" />
          <path d="M84 222 H316" stroke="#9cc95a" strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case "bites":
      return (
        <g>
          {SHADOW}
          {[[132, 214, -8], [190, 200, 6], [250, 212, -4], [160, 248, 10], [222, 246, -6], [282, 240, 8]].map(([x, y, r]) => (
            <g key={`${x}${y}`} transform={`rotate(${r} ${x} ${y})`}>
              <rect x={x - 28} y={y - 28} width="56" height="56" rx="12" fill="#d98a2b" />
              <rect x={x - 20} y={y - 20} width="40" height="14" rx="6" fill="#f2b45a" />
            </g>
          ))}
          {paperBoat()}
        </g>
      );
    case "tenders":
      return (
        <g>
          {SHADOW}
          {[[-18, 150], [-6, 186], [8, 222], [20, 258]].map(([angle, x]) => (
            <g key={x} transform={`rotate(${angle} ${x} 220)`}>
              <path d={bumpyRect(x - 26, 100, 52, 180, 8)} fill="#d98a2b" />
              <path d={`M${x - 8} 116 V264`} stroke="#f2b45a" strokeWidth="8" strokeLinecap="round" opacity=".7" />
            </g>
          ))}
          {paperBoat()}
          <circle cx="318" cy="316" r="32" fill="#fff8e7" />
          <circle cx="318" cy="312" r="24" fill="#f28c28" />
        </g>
      );
    case "wings":
      return (
        <g>
          {SHADOW}
          {[[136, 186, -20], [200, 168, 10], [262, 190, 30], [166, 226, -40], [236, 224, 20]].map(([x, y, r]) => (
            <g key={`${x}${y}`} transform={`rotate(${r} ${x} ${y})`}>
              <path d={`M${x - 42} ${y} Q${x - 40} ${y - 30} ${x} ${y - 26} Q${x + 44} ${y - 22} ${x + 40} ${y + 6} Q${x + 30} ${y + 30} ${x - 6} ${y + 24} Q${x - 44} ${y + 22} ${x - 42} ${y}Z`} fill="#c4320f" />
              <path d={`M${x - 24} ${y - 12} Q${x} ${y - 20} ${x + 22} ${y - 10}`} stroke="#ff8a5a" strokeWidth="6" fill="none" strokeLinecap="round" />
            </g>
          ))}
          {paperBoat()}
        </g>
      );
  }
};

/* ---------------- Drinks ---------------- */

export const renderDrink = (spec: DrinkArtSpec) => {
  switch (spec.style) {
    case "cup":
      return (
        <g>
          {SHADOW}
          <rect x="226" y="22" width="16" height="110" rx="6" fill={spec.accent} transform="rotate(12 234 80)" />
          <path d="M118 110 H282 L262 350 H138Z" fill="#fff8e7" />
          <path d="M126 200 H274 L268 268 H132Z" fill={spec.accent} />
          <circle cx="200" cy="234" r="22" fill="none" stroke="#fff8e7" strokeWidth="8" />
          <rect x="108" y="92" width="184" height="26" rx="13" fill={CHAR} />
          <path d="M134 92 Q200 66 266 92Z" fill={CHAR} />
        </g>
      );
    case "shake":
      return (
        <g>
          {SHADOW}
          <rect x="222" y="18" width="18" height="140" rx="7" fill={spec.accent} transform="rotate(14 231 90)" />
          <path d="M126 92 Q130 56 168 64 Q172 30 210 40 Q250 34 252 66 Q286 64 278 96Z" fill="#fffaf0" />
          <circle cx="214" cy="36" r="13" fill="#e3261b" />
          <path d="M120 98 H280 L262 336 Q200 352 138 336Z" fill={spec.liquid} />
          <path d="M120 98 H280 L276 128 Q240 118 230 140 Q220 120 196 136 Q180 116 160 132 Q140 116 124 130Z" fill={spec.accent} opacity=".85" />
          <path d="M140 150 V320" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".35" />
          <path d="M120 98 H280 L262 336 Q200 352 138 336Z" fill="none" stroke={CHAR} strokeWidth="4" opacity=".2" />
        </g>
      );
    case "bottle":
      return (
        <g>
          {SHADOW}
          <path d="M176 40 H224 V96 Q262 120 262 170 V332 Q262 350 244 350 H156 Q138 350 138 332 V170 Q138 120 176 96Z" fill={spec.liquid} />
          <rect x="172" y="26" width="56" height="26" rx="6" fill={spec.accent} />
          <rect x="138" y="206" width="124" height="74" fill={spec.accent} />
          <circle cx="200" cy="243" r="20" fill="none" stroke="#fff8e7" strokeWidth="7" />
          {[[170, 150], [222, 170], [190, 310], [236, 300], [160, 296]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#fff" opacity=".7" />
          ))}
          <path d="M156 132 V190" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".5" />
        </g>
      );
    case "glass":
      return (
        <g>
          {SHADOW}
          <rect x="226" y="30" width="16" height="130" rx="6" fill={CHAR} transform="rotate(16 234 95)" />
          <path d="M124 96 H276 L258 346 H142Z" fill="#ffffff" opacity=".35" />
          <path d="M130 140 H270 L258 346 H142Z" fill={spec.liquid} />
          {[[172, 168, 12], [224, 186, -10], [188, 222, 20]].map(([x, y, r]) => (
            <rect key={`${x}${y}`} x={x - 22} y={y - 22} width="44" height="44" rx="8" fill="#fff" opacity=".45" transform={`rotate(${r} ${x} ${y})`} />
          ))}
          <circle cx="272" cy="104" r="34" fill={spec.accent} />
          <circle cx="272" cy="104" r="26" fill="#fff8e7" opacity=".6" />
          <path d="M272 78 V130 M246 104 H298 M254 86 L290 122 M290 86 L254 122" stroke={spec.accent} strokeWidth="3" />
          <path d="M148 160 V320" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".35" />
        </g>
      );
  }
};

/* ---------------- Desserts ---------------- */

const swirl = (cx: number, top: number, width: number) => (
  <g>
    <path d={`M${cx - width / 2} ${top + 96} Q${cx - width / 2 - 6} ${top + 70} ${cx - width / 2 + 16} ${top + 64} Q${cx - width / 2 + 4} ${top + 40} ${cx - 20} ${top + 36} Q${cx - 26} ${top + 10} ${cx} ${top} Q${cx + 10} ${top + 22} ${cx + 26} ${top + 34} Q${cx + width / 2 - 2} ${top + 40} ${cx + width / 2 - 14} ${top + 64} Q${cx + width / 2 + 8} ${top + 72} ${cx + width / 2} ${top + 96}Z`} fill="#fffaf0" />
    <path d={`M${cx - width / 2 + 18} ${top + 66} Q${cx} ${top + 78} ${cx + width / 2 - 16} ${top + 64} M${cx - 18} ${top + 38} Q${cx} ${top + 46} ${cx + 22} ${top + 36}`} stroke="#e8dcc0" strokeWidth="4" fill="none" />
  </g>
);

export const renderDessert = (spec: DessertArtSpec) => {
  const rand = seeded(spec.style.length * 13);
  switch (spec.style) {
    case "sundae":
      return (
        <g>
          {SHADOW}
          {swirl(200, 96, 170)}
          <path d="M128 176 Q150 196 166 180 Q176 212 192 184 Q208 206 222 182 Q238 200 252 178 Q262 190 272 176 V196 H128Z" fill="#4a1e0c" />
          {[[160, 150], [196, 136], [232, 152], [214, 170]].map(([x, y]) => (
            <ellipse key={`${x}${y}`} cx={x} cy={y} rx="7" ry="5" fill="#d9a45a" />
          ))}
          <circle cx="204" cy="92" r="16" fill={spec.accent} />
          <path d="M204 78 Q212 56 226 48" stroke="#3f6a1a" strokeWidth="4" fill="none" />
          <path d="M112 190 H288 L268 330 Q200 350 132 330Z" fill={spec.accent} />
          <path d="M118 232 H282" stroke="#fff8e7" strokeWidth="12" />
          <path d="M112 190 H288 L285 206 H115Z" fill={CHAR} opacity=".15" />
        </g>
      );
    case "cookie":
      return (
        <g>
          {SHADOW}
          <path d="M200 76 A126 126 0 1 0 322 170 Q296 176 284 154 Q262 160 256 134 Q234 126 240 100 Q216 98 214 78Z" fill="#c9883d" />
          <path d="M200 96 A104 104 0 1 0 300 180" stroke="#e0a65a" strokeWidth="8" fill="none" opacity=".6" />
          {Array.from({ length: 12 }, (_, i) => {
            const angle = rand() * Math.PI * 2;
            const radius = 20 + rand() * 80;
            return <path key={i} d={`M${200 + Math.cos(angle) * radius} ${206 + Math.sin(angle) * radius} l12 -4 l4 12 l-14 4Z`} fill={spec.accent} />;
          })}
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={`s${i}`} x={130 + rand() * 140} y={150 + rand() * 110} width="4" height="4" fill="#fff" opacity=".8" />
          ))}
        </g>
      );
    case "brownie":
      return (
        <g>
          {SHADOW}
          <path d="M92 196 L200 156 L314 196 V306 L200 346 L92 306Z" fill="#3a1a0c" />
          <path d="M92 196 L200 156 L314 196 L200 236Z" fill="#5a2a14" />
          <path d="M120 196 L160 186 L190 202 L230 182 L270 198" stroke="#7a4a2a" strokeWidth="3" fill="none" />
          <path d="M200 236 V346" stroke="#1f0d05" strokeWidth="3" opacity=".5" />
          {swirl(204, 84, 120)}
          <path d="M170 176 Q168 200 178 204 Q186 196 184 180" fill="#fffaf0" />
        </g>
      );
    case "pie":
      return (
        <g>
          {SHADOW}
          <path d="M72 300 A130 130 0 0 1 328 300Z" fill="#e0a04a" />
          <path d="M72 300 H328" stroke="#b8692a" strokeWidth="18" strokeLinecap="round" strokeDasharray="2 20" />
          <path d="M104 260 Q200 150 296 260" stroke="#f6c97a" strokeWidth="10" fill="none" strokeLinecap="round" opacity=".7" />
          {Array.from({ length: 18 }, (_, i) => (
            <circle key={i} cx={110 + rand() * 180} cy={200 + rand() * 80} r="4" fill={i % 2 ? spec.accent : "#fff8e7"} />
          ))}
        </g>
      );
    case "cone":
      return (
        <g>
          {SHADOW}
          <path d="M150 170 H250 L200 350Z" fill="#d99a4a" />
          <path d="M160 190 L238 260 M168 228 L224 280 M240 190 L162 260 M232 228 L176 280" stroke="#a8692a" strokeWidth="4" />
          {swirl(200, 50, 130)}
          <path d="M140 160 Q200 176 260 160 L254 176 Q200 190 146 176Z" fill={spec.accent} opacity=".9" />
        </g>
      );
  }
};
