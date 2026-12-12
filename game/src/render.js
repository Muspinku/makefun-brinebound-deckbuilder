// DOM rendering for every screen. Rendering is a pure function of state;
// main.js owns actions and re-renders after each change. Clicks are routed
// through data-action attributes to the handlers object main.js supplies.
import { ACT_NAMES, intentHint, intentLabel } from "./enemies.js";
import { NODE_META, STATUS_META } from "./config.js";
import { cardDef, cardDisplayName, cardText } from "./cards.js";
import { FLASK_BY_ID, RELIC_BY_ID } from "./relics.js";
import { isTideActive } from "./combat.js";
import { reachableNodeIds } from "./map-gen.js";
import { runElapsedText } from "./state.js";

export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const TYPE_ICON = { attack: "⚔", skill: "✦", power: "♛" };

// ------------------------------------------------------------ Foe art
// Original inline SVG silhouettes, one per toll-keeper. Colours come from
// each foe's tint plus shared brass/coral/parchment accents. No external
// references; every shape is drawn here.
export function foeArtSvg(enemy) {
  const t = enemy.tint || "#2ec4b6";
  const dark = "#06222b";
  const brass = "#d9a441";
  const brassLight = "#e8c476";
  const coral = "#e07856";
  const parchment = "#f3e5c3";
  const pale = "#d7e8dd";
  const eye = "#ffe9a8";
  const art = {
    "coin-biter": `
      <path d="M26 52 Q6 44 12 66 Q16 82 30 78Z" fill="${coral}" opacity=".85"/>
      <path d="M94 52 Q114 44 108 66 Q104 82 90 78Z" fill="${coral}" opacity=".85"/>
      <circle cx="60" cy="58" r="40" fill="${t}" stroke="${brass}" stroke-width="5"/>
      <circle cx="60" cy="58" r="31" fill="none" stroke="${dark}" stroke-width="2" stroke-dasharray="4 5" opacity=".55"/>
      <path d="M38 30 Q48 20 62 22" fill="none" stroke="${parchment}" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <circle cx="45" cy="44" r="7" fill="#fff"/><circle cx="75" cy="44" r="7" fill="#fff"/>
      <circle cx="46" cy="45" r="3.4" fill="${dark}"/><circle cx="74" cy="45" r="3.4" fill="${dark}"/>
      <path d="M36 36 L52 41 M84 36 L68 41" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>
      <path d="M28 64 Q60 98 92 64 Q60 76 28 64Z" fill="#3a140d"/>
      <path d="M36 67 L42 67 L39 76Z M48 70 L54 70 L51 79Z M60 71 L66 71 L63 80Z M72 69 L78 68 L75 77Z" fill="#fff"/>
      <path d="M44 84 L50 82 L47 75Z M62 86 L68 84 L65 77Z" fill="#fff" opacity=".9"/>`,
    "drowned-clerk": `
      <rect x="14" y="74" width="26" height="34" rx="2" transform="rotate(-8 27 91)" fill="${parchment}" stroke="#8a7a52" stroke-width="2"/>
      <path d="M19 84 L35 82 M19 91 L35 89 M19 98 L31 97" stroke="#7a6a45" stroke-width="2.4"/>
      <path d="M34 110 L40 66 Q60 54 80 66 L86 110Z" fill="#23404a" stroke="${t}" stroke-width="3"/>
      <path d="M50 62 L60 78 L70 62 L66 110 L54 110Z" fill="${parchment}"/>
      <path d="M60 66 L55 76 L60 96 L65 76Z" fill="${coral}"/>
      <circle cx="60" cy="42" r="21" fill="${pale}"/>
      <path d="M39 40 Q40 18 60 19 Q81 18 81 42 L76 34 L72 46 L66 32 L58 45 L50 31 L45 46 L41 33Z" fill="#1d5a63"/>
      <circle cx="51" cy="44" r="8" fill="none" stroke="${brass}" stroke-width="3"/>
      <circle cx="69" cy="44" r="8" fill="none" stroke="${brass}" stroke-width="3"/>
      <path d="M59 44 L61 44" stroke="${brass}" stroke-width="3"/>
      <circle cx="51" cy="44" r="2.6" fill="${dark}"/><circle cx="69" cy="44" r="2.6" fill="${dark}"/>
      <path d="M52 58 Q56 55 60 58 Q64 61 68 58" fill="none" stroke="${dark}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M80 74 Q94 70 96 80" fill="none" stroke="${pale}" stroke-width="7" stroke-linecap="round"/>
      <rect x="88" y="78" width="20" height="11" rx="2" fill="${brass}" stroke="#7a5c1e" stroke-width="2"/>
      <rect x="94" y="66" width="8" height="13" rx="3" fill="#7a5c1e"/>
      <path d="M44 108 q2 6 0 9 M74 108 q2 6 0 9" stroke="${t}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    "lantern-moth": `
      <circle cx="60" cy="92" r="20" fill="${brassLight}" opacity=".28"/>
      <path d="M57 52 C34 16 8 20 12 46 C15 68 40 72 57 62Z" fill="${t}" stroke="${brass}" stroke-width="3"/>
      <path d="M63 52 C86 16 112 20 108 46 C105 68 80 72 63 62Z" fill="${t}" stroke="${brass}" stroke-width="3"/>
      <path d="M56 66 C38 62 22 70 28 84 C33 95 50 90 57 78Z" fill="${coral}" opacity=".8"/>
      <path d="M64 66 C82 62 98 70 92 84 C87 95 70 90 63 78Z" fill="${coral}" opacity=".8"/>
      <circle cx="34" cy="44" r="7" fill="${dark}" opacity=".45"/><circle cx="86" cy="44" r="7" fill="${dark}" opacity=".45"/>
      <circle cx="34" cy="44" r="3" fill="${parchment}"/><circle cx="86" cy="44" r="3" fill="${parchment}"/>
      <ellipse cx="60" cy="64" rx="11" ry="27" fill="#5b4326" stroke="${brass}" stroke-width="2.5"/>
      <path d="M51 56 Q60 60 69 56 M50 68 Q60 72 70 68 M52 80 Q60 84 68 80" stroke="${brassLight}" stroke-width="2.4" fill="none"/>
      <circle cx="60" cy="36" r="12" fill="#6e5230"/>
      <circle cx="55" cy="35" r="3.4" fill="${eye}"/><circle cx="65" cy="35" r="3.4" fill="${eye}"/>
      <path d="M54 26 Q42 10 32 12 M66 26 Q78 10 88 12" fill="none" stroke="${brassLight}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="31" cy="12" r="4" fill="${brassLight}"/><circle cx="89" cy="12" r="4" fill="${brassLight}"/>
      <rect x="51" y="84" width="18" height="22" rx="4" fill="#3a2a12" stroke="${brass}" stroke-width="3"/>
      <circle cx="60" cy="95" r="6" fill="${eye}"/>`,
    "silt-hound": `
      <path d="M88 54 Q108 40 104 22 Q96 36 84 42Z" fill="${t}"/>
      <path d="M36 78 L34 102 L44 102 L47 80Z M54 80 L54 102 L64 102 L64 80Z M74 80 L78 102 L88 102 L86 78Z" fill="#6e6250"/>
      <path d="M30 102 h16 M52 102 h14 M76 102 h14" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>
      <path d="M34 52 Q58 40 88 50 Q98 56 94 70 Q90 82 72 82 L44 80 Q28 78 28 64 Q28 56 34 52Z" fill="${t}" stroke="#5c5342" stroke-width="3"/>
      <circle cx="58" cy="60" r="7" fill="#6e6250" opacity=".7"/><circle cx="76" cy="68" r="5" fill="#6e6250" opacity=".7"/>
      <path d="M40 50 L30 30 L50 40Z" fill="#6e6250" stroke="#5c5342" stroke-width="2.5"/>
      <path d="M42 44 Q22 42 14 54 Q10 62 18 66 L36 70 Q46 66 46 54Z" fill="${t}" stroke="#5c5342" stroke-width="3"/>
      <ellipse cx="17" cy="57" rx="6" ry="5" fill="${dark}"/>
      <path d="M20 66 Q28 72 38 68 L34 74 L28 68 L24 73Z" fill="#fff"/>
      <circle cx="38" cy="52" r="4" fill="${eye}"/><circle cx="38" cy="52" r="1.8" fill="${dark}"/>
      <path d="M46 46 Q50 62 46 76" fill="none" stroke="${coral}" stroke-width="6"/>
      <circle cx="47" cy="78" r="5" fill="${brass}" stroke="#7a5c1e" stroke-width="2"/>`,
    "toll-widow": `
      <path d="M60 40 L90 110 L30 110Z" fill="#4a2430" stroke="${t}" stroke-width="3"/>
      <path d="M60 52 L76 110 L44 110Z" fill="#5d2d3a"/>
      <path d="M42 66 Q28 78 34 90 M78 66 Q92 78 86 90" fill="none" stroke="${pale}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="60" cy="38" r="19" fill="${pale}"/>
      <path d="M40 36 Q42 12 60 12 Q78 12 80 36 L74 30 L70 44 L63 29 L55 44 L49 29 L45 43Z" fill="#2a1620"/>
      <path d="M42 18 Q46 2 60 2 Q74 2 78 18Z" fill="#1c0f16" stroke="${t}" stroke-width="2.5"/>
      <ellipse cx="60" cy="18" rx="30" ry="7" fill="#1c0f16" stroke="${t}" stroke-width="2.5"/>
      <path d="M44 20 L40 66 M54 22 L52 62 M66 22 L68 62 M76 20 L80 66" stroke="${parchment}" stroke-width="2" opacity=".38"/>
      <circle cx="53" cy="39" r="3" fill="${dark}"/><circle cx="67" cy="39" r="3" fill="${dark}"/>
      <path d="M48 33 L57 35 M72 33 L63 35" stroke="${dark}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M54 50 Q60 46 66 50" fill="none" stroke="#8a2f3a" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="84" r="15" fill="${brass}" stroke="#7a5c1e" stroke-width="3"/>
      <circle cx="60" cy="84" r="9" fill="none" stroke="#7a5c1e" stroke-width="2.4" stroke-dasharray="3 3"/>
      <path d="M52 72 Q60 66 68 72" fill="none" stroke="${brassLight}" stroke-width="3"/>
      <circle cx="60" cy="60" r="5" fill="${t}" stroke="${brassLight}" stroke-width="2"/>`,
    "ledger-wraith": `
      <path d="M60 8 C84 22 90 56 94 108 L79 97 L67 110 L54 97 L42 110 L27 105 C31 56 37 22 60 8Z" fill="#123a44" stroke="${t}" stroke-width="3"/>
      <path d="M60 18 C76 30 80 54 82 84 L38 84 C40 54 44 30 60 18Z" fill="#1a4a56" opacity=".8"/>
      <ellipse cx="60" cy="42" rx="17" ry="21" fill="${dark}"/>
      <path d="M43 40 Q46 20 60 19 Q74 20 77 40 Q68 30 60 31 Q52 30 43 40Z" fill="${t}" opacity=".75"/>
      <circle cx="53" cy="43" r="3.6" fill="${eye}"/><circle cx="67" cy="43" r="3.6" fill="${eye}"/>
      <path d="M53 56 Q60 60 67 56" fill="none" stroke="${t}" stroke-width="2.6" stroke-linecap="round"/>
      <g transform="rotate(-5 60 82)">
        <rect x="40" y="66" width="40" height="32" rx="3" fill="${parchment}" stroke="#8a7a52" stroke-width="2.5"/>
        <path d="M60 66 V98 M46 74 H55 M46 81 H55 M46 88 H53 M65 74 H74 M65 81 H74 M65 88 H72" stroke="#7a6a45" stroke-width="2.2"/>
        <circle cx="71" cy="92" r="5" fill="${coral}"/>
      </g>
      <path d="M34 72 Q22 76 18 88 M86 72 Q98 76 102 88" fill="none" stroke="${pale}" stroke-width="5" stroke-linecap="round"/>
      <path d="M18 88 l-4 8 M22 89 l-1 9 M102 88 l4 8 M98 89 l1 9" stroke="${pale}" stroke-width="3.4" stroke-linecap="round"/>`,
    "brass-diver": `
      <path d="M84 30 Q110 34 106 62 Q103 84 88 92" fill="none" stroke="#3d3d3d" stroke-width="8" stroke-linecap="round"/>
      <path d="M84 30 Q110 34 106 62" fill="none" stroke="${brass}" stroke-width="3" stroke-dasharray="5 6"/>
      <path d="M26 110 L32 82 Q60 70 88 82 L94 110Z" fill="#4c3a22" stroke="${brass}" stroke-width="3"/>
      <path d="M44 84 L76 84 L72 110 L48 110Z" fill="#5d482a"/>
      <circle cx="60" cy="98" r="9" fill="${parchment}" stroke="${brass}" stroke-width="3"/>
      <path d="M60 98 L65 92" stroke="${coral}" stroke-width="3" stroke-linecap="round"/>
      <rect x="16" y="48" width="12" height="20" rx="4" fill="${brass}" stroke="#7a5c1e" stroke-width="2.5"/>
      <rect x="92" y="48" width="12" height="20" rx="4" fill="${brass}" stroke="#7a5c1e" stroke-width="2.5"/>
      <circle cx="60" cy="52" r="37" fill="${t}" stroke="#7a5c1e" stroke-width="4"/>
      <path d="M32 34 Q44 20 64 20" fill="none" stroke="${brassLight}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="60" cy="54" r="23" fill="#0a2e3d" stroke="${parchment}" stroke-width="4"/>
      <ellipse cx="60" cy="60" rx="12" ry="14" fill="#123f4f"/>
      <circle cx="54" cy="54" r="3.4" fill="${eye}"/><circle cx="66" cy="54" r="3.4" fill="${eye}"/>
      <path d="M52 68 Q60 72 68 68" fill="none" stroke="${t}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M44 40 Q52 33 62 34" fill="none" stroke="#bfeef2" stroke-width="4" stroke-linecap="round" opacity=".75"/>
      <circle cx="60" cy="22" r="3.4" fill="#7a5c1e"/><circle cx="33" cy="38" r="3.4" fill="#7a5c1e"/>
      <circle cx="87" cy="38" r="3.4" fill="#7a5c1e"/><circle cx="36" cy="74" r="3.4" fill="#7a5c1e"/>
      <circle cx="84" cy="74" r="3.4" fill="#7a5c1e"/>
      <path d="M30 88 Q16 92 15 104 M90 88 Q104 92 105 104" fill="none" stroke="#4c3a22" stroke-width="10" stroke-linecap="round"/>`,
    "choir-of-reeds": `
      <path d="M20 108 Q24 70 18 44 M102 108 Q98 70 104 40" fill="none" stroke="#3f7d5c" stroke-width="6" stroke-linecap="round"/>
      <rect x="13" y="26" width="11" height="30" rx="5.5" fill="#6e4a2a"/>
      <rect x="98" y="22" width="11" height="30" rx="5.5" fill="#6e4a2a"/>
      <path d="M34 110 Q30 74 36 52 M60 110 Q60 70 60 44 M86 110 Q90 74 84 52" fill="none" stroke="${t}" stroke-width="8" stroke-linecap="round"/>
      <path d="M36 82 Q16 74 12 58 Q30 62 38 74Z M84 82 Q104 74 108 58 Q90 62 82 74Z M60 88 Q42 96 34 108 Q52 106 60 96Z" fill="#4c9a6e"/>
      <ellipse cx="36" cy="44" rx="13" ry="17" fill="#b9d9b0" stroke="${t}" stroke-width="3"/>
      <ellipse cx="60" cy="34" rx="14" ry="19" fill="#cde6c2" stroke="${t}" stroke-width="3"/>
      <ellipse cx="84" cy="44" rx="13" ry="17" fill="#b9d9b0" stroke="${t}" stroke-width="3"/>
      <path d="M29 40 Q32 37 35 40 M38 40 Q41 37 44 40 M52 30 Q55 27 58 30 M62 30 Q65 27 68 30 M77 40 Q80 37 83 40 M86 40 Q89 37 92 40" fill="none" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="36" cy="51" rx="5" ry="7" fill="${dark}"/>
      <ellipse cx="60" cy="42" rx="5.5" ry="8" fill="${dark}"/>
      <ellipse cx="84" cy="51" rx="5" ry="7" fill="${dark}"/>
      <path d="M18 30 Q12 42 18 54 M102 30 Q108 42 102 54" fill="none" stroke="${brassLight}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
    "vault-keeper": `
      <path d="M30 66 Q12 70 14 88 M90 66 Q108 70 106 88" fill="none" stroke="#4c3a2a" stroke-width="12" stroke-linecap="round"/>
      <circle cx="14" cy="92" r="9" fill="#6e5638"/><circle cx="106" cy="92" r="9" fill="#6e5638"/>
      <path d="M42 106 L40 114 M78 106 L80 114" stroke="#4c3a2a" stroke-width="11" stroke-linecap="round"/>
      <rect x="29" y="24" width="62" height="84" rx="12" fill="#5a4632" stroke="${brass}" stroke-width="4"/>
      <rect x="38" y="33" width="44" height="66" rx="8" fill="#6e5638" stroke="${t}" stroke-width="3"/>
      <rect x="45" y="40" width="30" height="11" rx="5.5" fill="${dark}"/>
      <circle cx="54" cy="45.5" r="3.2" fill="${eye}"/><circle cx="66" cy="45.5" r="3.2" fill="${eye}"/>
      <circle cx="60" cy="72" r="16" fill="none" stroke="${brassLight}" stroke-width="5"/>
      <path d="M60 56 V88 M44 72 H76 M49 61 L71 83 M71 61 L49 83" stroke="${brassLight}" stroke-width="4"/>
      <circle cx="60" cy="72" r="5" fill="${brass}"/>
      <circle cx="37" cy="32" r="3" fill="${brassLight}"/><circle cx="83" cy="32" r="3" fill="${brassLight}"/>
      <circle cx="37" cy="100" r="3" fill="${brassLight}"/><circle cx="83" cy="100" r="3" fill="${brassLight}"/>
      <circle cx="98" cy="46" r="7" fill="none" stroke="${brass}" stroke-width="4"/>
      <path d="M98 53 V72 M98 64 H106 M98 72 H104" stroke="${brass}" stroke-width="4.5" stroke-linecap="round"/>`,
    "mother-of-tolls": `
      <path d="M60 44 L94 110 L26 110Z" fill="#5d2d2a" stroke="${t}" stroke-width="3"/>
      <path d="M60 56 L80 110 L40 110Z" fill="#74382f"/>
      <circle cx="48" cy="92" r="5" fill="${brass}"/><circle cx="66" cy="100" r="5" fill="${brass}"/><circle cx="58" cy="82" r="4" fill="${brassLight}"/>
      <path d="M42 62 Q20 56 14 42 M78 62 Q100 56 106 42" fill="none" stroke="${pale}" stroke-width="8" stroke-linecap="round"/>
      <circle cx="14" cy="38" r="10" fill="${brass}" stroke="#7a5c1e" stroke-width="3"/>
      <circle cx="106" cy="38" r="10" fill="${brass}" stroke="#7a5c1e" stroke-width="3"/>
      <circle cx="14" cy="38" r="5" fill="none" stroke="#7a5c1e" stroke-width="2"/>
      <circle cx="106" cy="38" r="5" fill="none" stroke="#7a5c1e" stroke-width="2"/>
      <circle cx="60" cy="40" r="20" fill="${pale}"/>
      <path d="M40 42 Q38 18 60 18 Q82 18 80 42 L74 30 L68 42 L60 29 L52 42 L46 30Z" fill="#3a2028"/>
      <circle cx="42" cy="16" r="8" fill="${brass}" stroke="#7a5c1e" stroke-width="2.5"/>
      <circle cx="60" cy="10" r="9" fill="${brassLight}" stroke="#7a5c1e" stroke-width="2.5"/>
      <circle cx="78" cy="16" r="8" fill="${brass}" stroke="#7a5c1e" stroke-width="2.5"/>
      <circle cx="53" cy="41" r="3" fill="${dark}"/><circle cx="67" cy="41" r="3" fill="${dark}"/>
      <path d="M47 35 L57 37 M73 35 L63 37" stroke="${dark}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M53 52 Q60 49 67 52" fill="none" stroke="#8a2f3a" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M46 62 Q60 72 74 62" fill="none" stroke="${brassLight}" stroke-width="3"/>
      <circle cx="52" cy="67" r="4" fill="${brass}"/><circle cx="60" cy="69" r="4.6" fill="${brassLight}"/><circle cx="68" cy="67" r="4" fill="${brass}"/>`,
    "name-eater": `
      <path d="M60 14 C88 14 104 38 100 66 C97 92 80 108 58 108 C34 108 18 90 20 62 C22 34 36 14 60 14Z" fill="#4a3866" stroke="${t}" stroke-width="3.5"/>
      <path d="M34 30 Q44 20 58 20" fill="none" stroke="${t}" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <circle cx="42" cy="40" r="6" fill="#fff"/><circle cx="62" cy="34" r="7" fill="#fff"/><circle cx="80" cy="42" r="5.4" fill="#fff"/>
      <circle cx="43" cy="41" r="2.8" fill="${dark}"/><circle cx="62" cy="35" r="3.2" fill="${dark}"/><circle cx="79" cy="43" r="2.4" fill="${dark}"/>
      <ellipse cx="60" cy="74" rx="30" ry="22" fill="#241430"/>
      <path d="M34 64 L42 64 L38 76Z M46 60 L54 59 L50 72Z M60 58 L68 59 L64 72Z M74 61 L82 64 L77 75Z" fill="#fff"/>
      <path d="M42 88 L50 90 L45 79Z M60 92 L68 90 L63 79Z" fill="#fff" opacity=".92"/>
      <path d="M48 90 Q60 82 74 89 Q66 97 54 95Z" fill="${coral}"/>
      <g transform="rotate(14 92 84)">
        <rect x="76" y="74" width="34" height="20" rx="3" fill="${parchment}" stroke="#8a7a52" stroke-width="2.2"/>
        <path d="M82 81 H104 M82 87 H98" stroke="#7a6a45" stroke-width="2.2"/>
        <path d="M80 76 L106 92 M106 76 L80 92" stroke="#c0392b" stroke-width="3"/>
      </g>
      <path d="M24 78 Q10 84 12 96 M96 66 Q110 62 108 50" fill="none" stroke="${t}" stroke-width="6" stroke-linecap="round"/>`,
    "abyssal-registrar": `
      <path d="M42 110 L48 58 Q60 50 72 58 L78 110Z" fill="#1d3a56" stroke="${t}" stroke-width="3"/>
      <path d="M60 58 V110" stroke="${brass}" stroke-width="2.6" stroke-dasharray="4 4"/>
      <path d="M46 68 Q30 76 32 90 M74 68 Q90 76 88 90" fill="none" stroke="${pale}" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="60" cy="44" rx="16" ry="20" fill="${pale}"/>
      <path d="M46 54 Q48 74 60 80 Q72 74 74 54 Q66 64 60 63 Q54 64 46 54Z" fill="#9fc4bd"/>
      <rect x="44" y="6" width="32" height="26" rx="3" fill="#142c42" stroke="${t}" stroke-width="2.5"/>
      <ellipse cx="60" cy="33" rx="27" ry="6" fill="#142c42" stroke="${brass}" stroke-width="2.2"/>
      <circle cx="60" cy="19" r="6" fill="none" stroke="${brassLight}" stroke-width="2.4"/>
      <circle cx="53" cy="44" r="7" fill="none" stroke="${brass}" stroke-width="2.6"/>
      <circle cx="67" cy="44" r="7" fill="none" stroke="${brass}" stroke-width="2.6"/>
      <circle cx="53" cy="44" r="2.4" fill="${dark}"/><circle cx="67" cy="44" r="2.4" fill="${dark}"/>
      <path d="M54 56 Q60 53 66 56" fill="none" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M28 92 Q44 84 60 92 Q76 84 92 92 L92 110 Q76 102 60 110 Q44 102 28 110Z" fill="${parchment}" stroke="#8a7a52" stroke-width="2.5"/>
      <path d="M60 92 V110 M36 95 Q46 91 54 95 M36 102 Q46 98 54 102 M66 95 Q76 91 84 95 M66 102 Q76 98 84 102" stroke="#7a6a45" stroke-width="2"/>
      <path d="M92 66 Q104 50 102 34 Q92 44 88 60Z" fill="#fff" stroke="${t}" stroke-width="2"/>
      <circle cx="84" cy="104" r="6" fill="${coral}" stroke="#8a2f1e" stroke-width="2"/>`,
    "hollow-ferryman": `
      <path d="M86 22 L104 104" stroke="#7a5c3a" stroke-width="6" stroke-linecap="round"/>
      <path d="M98 88 L112 112 L96 112 L90 94Z" fill="#8a6a42" stroke="#5c4326" stroke-width="2.5"/>
      <circle cx="24" cy="66" r="17" fill="${brassLight}" opacity=".3"/>
      <path d="M60 10 C82 22 88 54 90 108 L76 97 L64 110 L52 97 L40 110 L28 104 C32 54 38 22 60 10Z" fill="#1c3450" stroke="${t}" stroke-width="3"/>
      <ellipse cx="60" cy="42" rx="16" ry="20" fill="#04090f"/>
      <path d="M44 38 Q47 19 60 18 Q73 19 76 38 Q67 29 60 30 Q53 29 44 38Z" fill="${t}" opacity=".65"/>
      <circle cx="54" cy="43" r="2.2" fill="${t}" opacity=".85"/><circle cx="66" cy="43" r="2.2" fill="${t}" opacity=".85"/>
      <path d="M42 66 Q28 62 24 52 M78 64 Q88 52 88 38" fill="none" stroke="${pale}" stroke-width="6" stroke-linecap="round"/>
      <path d="M24 52 V58" stroke="${brass}" stroke-width="3"/>
      <rect x="15" y="58" width="18" height="22" rx="4" fill="#2a1c05" stroke="${brass}" stroke-width="3"/>
      <circle cx="24" cy="69" r="6" fill="${eye}"/>
      <path d="M46 78 Q60 86 74 78" fill="none" stroke="${brass}" stroke-width="2.6" stroke-dasharray="4 4"/>`,
    "the-flood-itself": `
      <path d="M8 112 V76 Q8 40 42 22 Q80 4 103 28 Q118 46 105 64 Q93 79 76 71 Q61 63 67 47 Q71 36 84 38 Q76 30 62 36 Q44 44 44 66 L44 112Z" fill="#0e5a66" stroke="${t}" stroke-width="3.5"/>
      <path d="M20 108 V80 Q22 52 50 38" fill="none" stroke="${t}" stroke-width="5" stroke-linecap="round" opacity=".75"/>
      <path d="M58 108 V74 Q58 56 74 50" fill="none" stroke="#7fe7dc" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <circle cx="30" cy="34" r="8" fill="#eafaf7"/><circle cx="48" cy="22" r="9" fill="#eafaf7"/>
      <circle cx="70" cy="16" r="8" fill="#eafaf7"/><circle cx="92" cy="24" r="7" fill="#eafaf7"/>
      <circle cx="106" cy="42" r="6" fill="#eafaf7"/>
      <circle cx="42" cy="58" r="5" fill="${eye}"/><circle cx="64" cy="52" r="5" fill="${eye}"/>
      <circle cx="42" cy="58" r="2.2" fill="${dark}"/><circle cx="64" cy="52" r="2.2" fill="${dark}"/>
      <path d="M34 48 L49 52 M72 42 L58 47" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>
      <path d="M36 78 Q46 70 54 78 Q62 86 72 77" fill="none" stroke="#eafaf7" stroke-width="4.5" stroke-linecap="round"/>
      <g transform="rotate(-18 92 92)">
        <path d="M74 92 L110 92 L102 104 L82 104Z" fill="#6e4a2a" stroke="#4c3018" stroke-width="2.5"/>
        <path d="M92 92 V74 L104 88Z" fill="${parchment}"/>
      </g>
      <circle cx="24" cy="92" r="8" fill="${brass}" stroke="#7a5c1e" stroke-width="2.5"/>
      <path d="M8 112 Q24 104 40 112 Q56 120 72 112 Q88 104 104 112 L112 112" fill="none" stroke="#7fe7dc" stroke-width="4" stroke-linecap="round"/>`,
  };
  const inner = art[enemy.defId || enemy.id] || art["ledger-wraith"];
  return `<svg class="foe-art" viewBox="0 0 120 120" role="img" aria-label="${escapeHtml(enemy.name || "foe")}">
    <ellipse cx="60" cy="109" rx="40" ry="7" fill="rgba(0,0,0,.4)"/>
    <path d="M14 112 Q30 106 46 112 Q62 118 78 112 Q94 106 106 112" fill="none"
      stroke="${t}" stroke-width="2.4" opacity=".45" stroke-linecap="round"/>
    ${inner}
  </svg>`;
}

export function playerArtSvg() {
  return `<svg class="player-art" viewBox="0 0 120 120" role="img" aria-label="The Ferryman">
    <ellipse cx="60" cy="109" rx="42" ry="7" fill="rgba(0,0,0,.4)"/>
    <circle cx="26" cy="52" r="18" fill="#e8c476" opacity=".32"/>
    <path d="M78 30 L98 106" stroke="#7a5c3a" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M93 90 L106 112 L92 112 L87 96Z" fill="#8a6a42" stroke="#5c4326" stroke-width="2.4"/>
    <path d="M14 84 L106 84 L92 104 L30 104Z" fill="#5d4026" stroke="#d9a441" stroke-width="3"/>
    <path d="M14 84 Q60 76 106 84" fill="none" stroke="#e8c476" stroke-width="4"/>
    <path d="M34 94 H88" stroke="#3d2812" stroke-width="3"/>
    <path d="M26 84 V58" stroke="#7a5c3a" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="17" y="40" width="18" height="22" rx="4" fill="#2a1c05" stroke="#d9a441" stroke-width="3"/>
    <circle cx="26" cy="51" r="6" fill="#ffe9a8"/>
    <path d="M60 34 C74 42 78 60 79 84 L41 84 C42 60 46 42 60 34Z" fill="#14424f" stroke="#2ec4b6" stroke-width="3"/>
    <circle cx="60" cy="42" r="13" fill="#d7e8dd"/>
    <path d="M47 40 Q49 26 60 26 Q71 26 73 40 L67 33 L62 43 L56 32 L51 42Z" fill="#0e2e3d"/>
    <circle cx="55" cy="43" r="2.4" fill="#06222b"/><circle cx="65" cy="43" r="2.4" fill="#06222b"/>
    <path d="M55 51 Q60 54 65 51" fill="none" stroke="#06222b" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M72 58 Q82 50 84 40 M48 60 Q40 68 34 70" fill="none" stroke="#d7e8dd" stroke-width="6" stroke-linecap="round"/>
    <path d="M50 66 Q60 72 70 66" fill="none" stroke="#d9a441" stroke-width="2.6"/>
    <circle cx="60" cy="70" r="4.4" fill="#d9a441"/>
    <path d="M10 112 Q26 106 42 112 Q58 118 74 112 Q90 106 110 112" fill="none"
      stroke="#2ec4b6" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  </svg>`;
}

// Layered night-river backdrop: moon, drowned bridge arches, fog, ripples.
export function backdropSvg(tall = false) {
  const stars = [[70, 36], [180, 70], [300, 30], [430, 58], [560, 26], [700, 64],
    [820, 34], [950, 72], [1080, 30], [1200, 62], [240, 110], [640, 104], [1020, 116]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#eaf4f1" opacity=".55"/>`).join("");
  const ripples = [430, 462, 494].map((baseY, i) => { const y = baseY + (tall ? 210 : 0); return
    `<path d="M-20 ${y} Q160 ${y - 14} 340 ${y} T700 ${y} T1060 ${y} T1420 ${y}"
      fill="none" stroke="#2ec4b6" stroke-width="3" opacity="${0.16 - i * 0.04}"/>`; }).join("");
  return `<svg class="scene-backdrop" viewBox="0 0 1280 ${tall ? 800 : 520}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${stars}
    <circle cx="1128" cy="82" r="44" fill="#f3e5c3" opacity=".9"/>
    <circle cx="1108" cy="70" r="40" fill="#0a2e3d" opacity=".92"/>
    <circle cx="1128" cy="82" r="62" fill="none" stroke="#e8c476" stroke-width="2" opacity=".25"/>
    <g transform="translate(0 ${tall ? 190 : 52})">
      <path d="M-40 356 Q170 226 380 356 M340 356 Q550 226 760 356 M720 356 Q930 226 1140 356 M1100 356 Q1240 262 1340 340"
        fill="none" stroke="#04161d" stroke-width="30" opacity=".45"/>
      <path d="M-40 338 Q170 208 380 338 M340 338 Q550 208 760 338 M720 338 Q930 208 1140 338"
        fill="none" stroke="#2ec4b6" stroke-width="2.4" opacity=".15"/>
      <rect x="356" y="300" width="34" height="130" fill="#04161d" opacity=".45"/>
      <rect x="736" y="300" width="34" height="130" fill="#04161d" opacity=".45"/>
      <rect x="1116" y="300" width="34" height="130" fill="#04161d" opacity=".45"/>
      <ellipse cx="300" cy="392" rx="330" ry="24" fill="#eaf4f1" opacity=".04"/>
      <ellipse cx="940" cy="418" rx="380" ry="27" fill="#eaf4f1" opacity=".032"/>
    </g>
    ${ripples}
  </svg>`;
}

export function cardHtml(instance, options = {}) {
  const def = cardDef(instance);
  const classes = [
    "card", `rarity-${def.rarity}`, `type-${def.type}`,
    options.unaffordable ? "unaffordable" : "",
    options.selected ? "selected" : "",
    options.hoverLift ? "hover-lift" : "",
    options.shake ? "shake" : "",
    options.small ? "card-small" : "",
  ].join(" ");
  const badges = [
    def.tide ? '<span class="card-badge badge-tide">TIDE</span>' : "",
    def.anchor ? '<span class="card-badge badge-anchor">ANCHOR</span>' : "",
    def.exhaust ? '<span class="card-badge badge-exhaust">EXHAUST</span>' : "",
  ].join("");
  const style = options.fanStyle ? ` style="${options.fanStyle}"` : "";
  const action = options.action ? ` data-action="${options.action}" data-uid="${instance.uid}"` : "";
  return `
  <article class="${classes}"${style}${action} tabindex="0" role="button"
    aria-label="${escapeHtml(cardDisplayName(instance))}, cost ${def.cost}">
    <div class="card-top">
      <span class="card-cost">${def.cost}</span>
      <span class="card-name">${escapeHtml(cardDisplayName(instance))}</span>
      <span class="card-type-icon">${TYPE_ICON[def.type]}</span>
    </div>
    <div class="card-art art-${def.type}"><span>${TYPE_ICON[def.type]}</span></div>
    <div class="card-kind">${def.type} · ${def.rarity}</div>
    <p class="card-text">${escapeHtml(cardText(instance))}</p>
    <div class="card-badges">${badges}</div>
  </article>`;
}

function statusChips(status) {
  return Object.entries(status)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => {
      const meta = STATUS_META[key];
      return `<span class="status-chip status-${key}" title="${meta.name}: ${meta.hint}">${meta.icon} ${value}</span>`;
    })
    .join("");
}

function floatersHtml(combat, targetUid) {
  if (!combat) return "";
  return combat.floaters
    .filter((f) => f.targetUid === targetUid)
    .map((f, i) => `<span class="floater floater-${f.kind}" style="left:${38 + i * 14}%">${escapeHtml(f.text)}</span>`)
    .join("");
}

function hpBarHtml(hp, maxHp, extraClass = "") {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hp-bar ${extraClass}"><div class="hp-fill" style="width:${pct}%"></div>
    <span class="hp-text">${hp} / ${maxHp}</span></div>`;
}

// ---------------------------------------------------------------- HUD
function hudHtml(state) {
  const relics = state.relics.map((id) => {
    const relic = RELIC_BY_ID[id];
    return `<span class="relic-icon" title="${escapeHtml(relic.name)} — ${escapeHtml(relic.text)}">${relic.icon}</span>`;
  }).join("");
  const flasks = state.flasks.map((id, i) => {
    const flask = FLASK_BY_ID[id];
    const usable = state.screen === "combat";
    return `<button class="flask-btn" data-action="flask" data-index="${i}" ${usable ? "" : "disabled"}
      title="${escapeHtml(flask.name)} — ${escapeHtml(flask.text)}">${flask.icon}</button>`;
  }).join("");
  return `
  <div class="hud-left">
    <span class="hud-title">⚓ BRINEBOUND</span>
    <span class="hud-chip">Act ${state.act} · ${ACT_NAMES[state.act]}</span>
    <span class="hud-chip">Floor ${state.floor}</span>
  </div>
  <div class="hud-mid">
    <span class="hud-hp">❤ ${state.hp}/${state.maxHp}</span>
    <span class="hud-gold">🪙 ${state.gold}</span>
    <button class="hud-btn" data-action="deck-view" title="View your deck">🂠 Deck ${state.deck.length}</button>
    <span class="hud-relics">${relics}</span>
    <span class="hud-flasks">${flasks}</span>
  </div>
  <div class="hud-right">
    <span class="hud-seed" title="Run seed">seed ${escapeHtml(state.seed)}</span>
    <button class="hud-btn" data-action="mute" title="Mute (M)">${state.muted ? "🔇" : "🔊"}</button>
    <button class="hud-btn" data-action="help" title="Help (H)">?</button>
    <button class="hud-btn" data-action="restart" title="Restart run (R)">↻</button>
  </div>`;
}

// ---------------------------------------------------------------- Title
function titleHtml(state) {
  const difficulties = ["calm", "rising", "flood"].map((id) => {
    const diff = state.difficultyOptions[id];
    return `<button class="difficulty-btn ${id === "rising" ? "difficulty-main" : ""}"
      data-action="begin" data-difficulty="${id}">
      <strong>${diff.name}</strong><span>${diff.blurb}</span></button>`;
  }).join("");
  return `
  <section class="title-screen">
    ${backdropSvg(true)}
    <div class="title-lantern">🏮</div>
    <h1 class="game-title">BRINEBOUND</h1>
    <p class="game-subtitle">— The Ferryman's Ledger —</p>
    <p class="title-tagline">The dead pay in tolls, memories, and promises.<br>
      Those payments are your cards. The toll-keepers refuse to let anyone pass.</p>
    <div class="difficulty-row">${difficulties}</div>
    <p class="title-begin-hint">Choose a crossing to begin · daily seed <strong>${escapeHtml(state.seed)}</strong></p>
    <div class="title-how">
      <span>🗺 Travel the branching river, 3 acts</span>
      <span>🂠 Play cards with 3 energy, read enemy intents</span>
      <span>🌊 Chain Skills to raise the TIDE</span>
      <span>♛ Draft cards, claim relics, sink the Flood</span>
    </div>
    <p class="title-content-count">36 cards · 14 foes · 12 relics · 3 acts · keys 1–9, Enter, H, M, R</p>
  </section>`;
}

// ---------------------------------------------------------------- Map
function mapHtml(state) {
  const map = state.map;
  const reachable = new Set(reachableNodeIds(map, state.currentNodeId, state.visitedNodeIds));
  const lines = [];
  for (const node of map.nodes) {
    for (const nextId of node.next) {
      const target = map.nodeById[nextId];
      const travelled = state.visitedNodeIds.includes(node.id) && state.visitedNodeIds.includes(nextId);
      const open = node.id === state.currentNodeId && reachable.has(nextId);
      lines.push(`<line x1="${node.x * 100}" y1="${(1 - node.y) * 84 + 8}"
        x2="${target.x * 100}" y2="${(1 - target.y) * 84 + 8}"
        class="map-line ${travelled ? "line-travelled" : ""} ${open ? "line-open" : ""}" />`);
    }
  }
  const nodes = map.nodes.map((node) => {
    const meta = NODE_META[node.type];
    const isCurrent = node.id === state.currentNodeId;
    const isVisited = state.visitedNodeIds.includes(node.id);
    const isReachable = reachable.has(node.id);
    const classes = ["map-node", `node-${node.type}`,
      isCurrent ? "node-current" : "", isVisited ? "node-visited" : "",
      isReachable ? "node-reachable" : ""].join(" ");
    return `<button class="${classes}" style="left:${node.x * 100}%;top:${(1 - node.y) * 84 + 8}%"
      ${isReachable ? `data-action="node" data-node-id="${node.id}"` : "disabled"}
      title="${meta.label}${isCurrent ? " (you are here)" : ""}">
      <span class="node-icon">${isCurrent ? "⛵" : meta.icon}</span>
      ${node.type === "boss" ? '<span class="node-boss-label">BOSS</span>' : ""}
    </button>`;
  }).join("");
  const legend = Object.values(NODE_META)
    .map((meta) => `<span>${meta.icon} ${meta.label}</span>`).join("");
  return `
  <section class="map-screen">
    <h2 class="screen-heading">Act ${state.act} — ${ACT_NAMES[state.act]}</h2>
    <p class="screen-sub">${state.currentNodeId ? "Choose your next landing. Glowing nodes are within reach." : "The river forks. Choose your first landing."}</p>
    <div class="map-panel">
      <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join("")}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </section>`;
}

// ---------------------------------------------------------------- Combat
function enemyHtml(state, enemy) {
  const combat = state.combat;
  const dead = enemy.hp <= 0;
  const targetable = combat.selectedUid !== null && !dead;
  const isBoss = enemy.maxHp >= 80;
  return `
  <div class="enemy ${dead ? "enemy-dead" : ""} ${targetable ? "enemy-targetable" : ""} ${isBoss ? "enemy-boss" : ""}"
    ${targetable ? `data-action="enemy" data-uid="${enemy.uid}"` : ""}>
    ${dead ? "" : `<div class="intent" title="${escapeHtml(intentHint(enemy.intent))}">${escapeHtml(intentLabel(enemy.intent))}</div>`}
    <div class="enemy-body" style="--tint:${enemy.tint}">
      ${foeArtSvg(enemy)}
      ${floatersHtml(combat, enemy.uid)}
    </div>
    <div class="enemy-name">${escapeHtml(enemy.name)}${enemy.elite ? " ♛" : ""}</div>
    ${hpBarHtml(enemy.hp, enemy.maxHp, isBoss ? "hp-bar-boss" : "")}
    <div class="enemy-status">
      ${enemy.block > 0 ? `<span class="status-chip status-guard">🛡 ${enemy.block}</span>` : ""}
      ${statusChips(enemy.status)}
    </div>
  </div>`;
}

function combatHtml(state) {
  const combat = state.combat;
  const tide = isTideActive(combat);
  const powers = combat.powers.map((power) => {
    const names = {
      "barnacle-hull": "🦪 Barnacle Hull", "salt-rain": "🧂 Salt Rain",
      "lantern-heart": "🏮 Lantern Heart", "rising-ledger": "📈 Rising Ledger",
      "echo-bell": "🔔 Echo Bell",
    };
    return `<span class="power-chip">${names[power.powerId] || power.powerId}${power.amount > 1 ? ` ×${power.amount}` : ""}</span>`;
  }).join("");
  const log = combat.log.slice(-3).map((line) => `<div>${escapeHtml(line)}</div>`).join("");
  return `
  <section class="combat-screen">
    ${backdropSvg()}
    <div class="combat-topbar">
      <span class="turn-banner">Turn ${combat.turn}</span>
      <span class="tide-indicator ${tide ? "tide-on" : ""}" title="Play a Skill, then Tide cards hit harder">
        🌊 TIDE ${tide ? "RISING — Tide cards empowered" : "calm — play a Skill to raise it"}
      </span>
      ${combat.selectedUid !== null ? '<span class="target-hint">Choose a glowing enemy (Esc to cancel)</span>' : ""}
    </div>
    <div class="battlefield">
      <div class="player-figure">
        <div class="player-body">${playerArtSvg()}${floatersHtml(combat, "player")}</div>
        <div class="enemy-name">The Ferryman</div>
        ${hpBarHtml(state.hp, state.maxHp)}
        <div class="enemy-status">
          ${combat.guard > 0 ? `<span class="status-chip status-guard">🛡 Guard ${combat.guard}</span>` : ""}
          ${statusChips(combat.playerStatus)}
        </div>
        <div class="player-powers">${powers}</div>
      </div>
      <div class="enemies-row">${combat.enemies.map((e) => enemyHtml(state, e)).join("")}</div>
    </div>
    <div class="combat-log">${log}</div>
  </section>`;
}

function handHtml(state, ui) {
  const combat = state.combat;
  const count = combat.hand.length;
  const cards = combat.hand.map((instance, i) => {
    const def = cardDef(instance);
    const offset = i - (count - 1) / 2;
    const fanStyle = `transform: rotate(${offset * 1.9}deg) translateY(${Math.abs(offset) * 3}px); z-index:${i + 1}`;
    return cardHtml(instance, {
      action: "card",
      fanStyle,
      unaffordable: def.cost > combat.energy,
      selected: combat.selectedUid === instance.uid,
      hoverLift: ui.hoverUid === instance.uid,
      shake: ui.shakeUid === instance.uid,
    });
  }).join("");
  return `
  <div class="hand-row">
    <div class="pile-box" data-action="deck-view" title="Draw pile — click to view deck">
      <span class="pile-icon">🂠</span><strong>${combat.drawPile.length}</strong><small>Draw</small>
    </div>
    <div class="energy-orb" title="Energy">
      <span class="energy-number">${combat.energy}<small>/${combat.maxEnergy}</small></span>
      <small>energy</small>
    </div>
    <div class="hand-cards">${cards || '<p class="hand-empty">Your hand is empty — end the turn.</p>'}</div>
    <div class="hand-side">
      <div class="pile-box" title="Discard pile"><span class="pile-icon">♻</span><strong>${combat.discardPile.length}</strong><small>Discard</small></div>
      <div class="pile-box" title="Exhaust pile"><span class="pile-icon">✦</span><strong>${combat.exhaustPile.length}</strong><small>Exhaust</small></div>
      <button class="end-turn-btn" data-action="end-turn">End Turn ⏭</button>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- Rewards & rooms
function draftHtml(state) {
  const draft = state.draft;
  const options = draft.options.map((cardId, i) => `
    <div class="draft-option">
      ${cardHtml({ uid: -100 - i, cardId, upgraded: false }, { action: "draft-pick" })}
      <button class="primary-btn" data-action="draft-pick" data-index="${i}">Take this card</button>
    </div>`).join("");
  const relicLine = draft.relicId
    ? `<p class="reward-line">♛ Relic claimed: <strong>${RELIC_BY_ID[draft.relicId].icon} ${RELIC_BY_ID[draft.relicId].name}</strong> — ${escapeHtml(RELIC_BY_ID[draft.relicId].text)}</p>`
    : "";
  return `
  <section class="panel-screen">
    <h2 class="screen-heading">${escapeHtml(draft.title)}</h2>
    <p class="reward-line">🪙 +${draft.goldEarned} gold &nbsp;·&nbsp; Deck: ${state.deck.length} cards &nbsp;·&nbsp; HP ${state.hp}/${state.maxHp}</p>
    ${relicLine}
    <p class="screen-sub">Choose one card to add to your ledger, or let the river keep them all.</p>
    <div class="draft-row">${options}</div>
    <button class="ghost-btn" data-action="draft-skip">Skip — take none</button>
  </section>`;
}

function deckGridHtml(state, action, filterFn) {
  const cards = state.deck
    .filter(filterFn || (() => true))
    .map((instance) => cardHtml(instance, { action, small: true }))
    .join("");
  return `<div class="deck-grid">${cards || '<p class="screen-sub">No eligible cards.</p>'}</div>`;
}

function shopHtml(state) {
  const shop = state.shop;
  if (shop.mode === "remove") {
    return `<section class="panel-screen">
      <h2 class="screen-heading">⚖ Toll Market — tear out a page</h2>
      <p class="screen-sub">Choose a card to remove forever (${shop.removePrice} gold). You have ${state.gold} gold.</p>
      ${deckGridHtml(state, "shop-remove-pick")}
      <button class="ghost-btn" data-action="shop-cancel-mode">Back to the market</button>
    </section>`;
  }
  const cardOffers = shop.cards.map((offer, i) => `
    <div class="draft-option">
      ${cardHtml({ uid: -200 - i, cardId: offer.cardId, upgraded: false }, {})}
      <button class="primary-btn" data-action="shop-buy-card" data-index="${i}"
        ${offer.sold || state.gold < offer.price ? "disabled" : ""}>
        ${offer.sold ? "Sold" : `Buy · ${offer.price} gold`}</button>
    </div>`).join("");
  const relicOffer = shop.relic ? `
    <div class="shop-service">
      <span class="shop-service-icon">${RELIC_BY_ID[shop.relic.id].icon}</span>
      <strong>${RELIC_BY_ID[shop.relic.id].name}</strong>
      <span>${escapeHtml(RELIC_BY_ID[shop.relic.id].text)}</span>
      <button class="primary-btn" data-action="shop-buy-relic"
        ${shop.relic.sold || state.gold < shop.relic.price ? "disabled" : ""}>
        ${shop.relic.sold ? "Sold" : `${shop.relic.price} gold`}</button>
    </div>` : "";
  const flaskOffer = shop.flask ? `
    <div class="shop-service">
      <span class="shop-service-icon">${FLASK_BY_ID[shop.flask.id].icon}</span>
      <strong>${FLASK_BY_ID[shop.flask.id].name}</strong>
      <span>${escapeHtml(FLASK_BY_ID[shop.flask.id].text)}</span>
      <button class="primary-btn" data-action="shop-buy-flask"
        ${shop.flask.sold || state.gold < shop.flask.price || state.flasks.length >= 3 ? "disabled" : ""}>
        ${shop.flask.sold ? "Sold" : `${shop.flask.price} gold`}</button>
    </div>` : "";
  return `
  <section class="panel-screen">
    <h2 class="screen-heading">⚖ The Toll Market</h2>
    <p class="reward-line">🪙 ${state.gold} gold &nbsp;·&nbsp; ❤ ${state.hp}/${state.maxHp} &nbsp;·&nbsp; Deck ${state.deck.length}</p>
    <div class="draft-row">${cardOffers}</div>
    <div class="shop-services">
      ${relicOffer}${flaskOffer}
      <div class="shop-service">
        <span class="shop-service-icon">✂</span><strong>Tear out a page</strong>
        <span>Remove a card from your deck.</span>
        <button class="primary-btn" data-action="shop-remove-mode" ${state.gold < shop.removePrice ? "disabled" : ""}>${shop.removePrice} gold</button>
      </div>
      <div class="shop-service">
        <span class="shop-service-icon">🍲</span><strong>Hot broth</strong>
        <span>Heal 18 HP.</span>
        <button class="primary-btn" data-action="shop-heal" ${state.gold < shop.healPrice || state.hp >= state.maxHp ? "disabled" : ""}>${shop.healPrice} gold</button>
      </div>
    </div>
    <button class="ghost-btn" data-action="to-map">Leave the market →</button>
  </section>`;
}

function restHtml(state) {
  if (state.restMode === "upgrade") {
    return `<section class="panel-screen">
      <h2 class="screen-heading">🏮 Lantern Shrine — mend a page</h2>
      <p class="screen-sub">Choose a card to upgrade permanently.</p>
      ${deckGridHtml(state, "rest-upgrade-pick", (c) => !c.upgraded)}
      <button class="ghost-btn" data-action="rest-cancel-mode">Back</button>
    </section>`;
  }
  const healAmount = Math.round(state.maxHp * 0.3);
  return `
  <section class="panel-screen">
    <h2 class="screen-heading">🏮 Lantern Shrine</h2>
    <p class="screen-sub">A lantern that never drowns, tended by nobody. The water here is almost warm.</p>
    <p class="reward-line">❤ ${state.hp}/${state.maxHp} &nbsp;·&nbsp; Deck ${state.deck.length} cards</p>
    <div class="choice-row">
      <button class="big-choice" data-action="rest-heal">
        <strong>🛌 Rest by the lantern</strong><span>Heal ${healAmount} HP (30% of max).</span></button>
      <button class="big-choice" data-action="rest-upgrade-mode">
        <strong>🔨 Mend a page</strong><span>Upgrade one card in your deck.</span></button>
    </div>
    <button class="ghost-btn" data-action="to-map">Sail on without resting →</button>
  </section>`;
}

function eventHtml(state) {
  const event = state.event;
  if (state.eventResult) {
    return `<section class="panel-screen">
      <h2 class="screen-heading">? ${escapeHtml(event.title)}</h2>
      <p class="event-text">${escapeHtml(state.eventResult)}</p>
      <button class="primary-btn" data-action="to-map">Sail on →</button>
    </section>`;
  }
  const choices = event.choices.map((choice, i) => `
    <button class="big-choice" data-action="event-choice" data-index="${i}">
      <strong>${escapeHtml(choice.label)}</strong><span>${escapeHtml(choice.detail)}</span>
    </button>`).join("");
  return `
  <section class="panel-screen">
    <h2 class="screen-heading">? ${escapeHtml(event.title)}</h2>
    <p class="event-text">${escapeHtml(event.text)}</p>
    <div class="choice-row">${choices}</div>
  </section>`;
}

function treasureHtml(state) {
  const treasure = state.treasure;
  const relicLine = treasure.relicId
    ? `<p class="reward-line">♛ <strong>${RELIC_BY_ID[treasure.relicId].icon} ${RELIC_BY_ID[treasure.relicId].name}</strong> — ${escapeHtml(RELIC_BY_ID[treasure.relicId].text)}</p>`
    : "";
  return `
  <section class="panel-screen">
    <h2 class="screen-heading">✦ Sunken Cache</h2>
    <p class="event-text">A toll-chest from a ferry that never arrived, still locked, still patient. The lock gives up without a fight.</p>
    <p class="reward-line">🪙 +${treasure.gold} gold</p>
    ${relicLine}
    <button class="primary-btn" data-action="to-map">Take it and sail on →</button>
  </section>`;
}

function endScreenHtml(state, won) {
  return `
  <section class="panel-screen end-screen">
    <div class="title-lantern">${won ? "🌅" : "🌊"}</div>
    <h2 class="screen-heading">${won ? "THE CROSSING IS COMPLETE" : "THE LEDGER CLOSES"}</h2>
    <p class="event-text">${won
      ? "The Flood settles back into a river. On the far shore, every soul you ferried is waiting with the lanterns lit. Your ledger balances at last."
      : "The current takes the oar from your hands. Somewhere upstream, another ferryman is already being chosen."}</p>
    <div class="run-stats">
      <span>Act reached<strong>${state.act} / 3</strong></span>
      <span>Floors crossed<strong>${state.floor}</strong></span>
      <span>Foes sunk<strong>${state.stats.kills}</strong></span>
      <span>Battles won<strong>${state.stats.battlesWon}</strong></span>
      <span>Cards in deck<strong>${state.deck.length}</strong></span>
      <span>Relics<strong>${state.relics.length}</strong></span>
      <span>Gold<strong>${state.gold}</strong></span>
      <span>Time<strong>${runElapsedText(state)}</strong></span>
    </div>
    <p class="screen-sub">Seed ${escapeHtml(state.seed)} · ${escapeHtml(state.difficulty.name)}</p>
    <button class="primary-btn big" data-action="new-run">Begin a new crossing</button>
  </section>`;
}

// ---------------------------------------------------------------- Overlays
function overlayHtml(state) {
  if (state.helpOpen) {
    return `<div class="overlay"><div class="overlay-panel">
      <h2>How to ferry the dead</h2>
      <ul class="help-list">
        <li><strong>Map:</strong> click a glowing node to travel. Boss at the top of each act; beat the Act 3 boss to win.</li>
        <li><strong>Combat:</strong> 3 energy per turn, hand of 5. Click a card; glowing enemies are valid targets. The intent above an enemy is exactly what it will do.</li>
        <li><strong>🌊 TIDE:</strong> play a Skill first, then Tide cards gain their bonus.</li>
        <li><strong>ECHO</strong> replays your last card at reduced strength. <strong>ANCHOR</strong> cards stay in hand. <strong>EXHAUST</strong> cards leave the combat.</li>
        <li><strong>Statuses:</strong> Brine damages each turn · Exposed +50% damage taken · Weakened −25% damage dealt · Might +damage · Thorns reflects.</li>
        <li><strong>Keys:</strong> 1–9 play a card · Enter/Space end turn · Esc cancel · H help · M mute · R restart.</li>
      </ul>
      <button class="primary-btn" data-action="close-overlay">Back to the river</button>
    </div></div>`;
  }
  if (state.deckViewOpen) {
    const sorted = state.deck.slice().sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
    const cards = sorted.map((instance) => cardHtml(instance, { small: true })).join("");
    return `<div class="overlay"><div class="overlay-panel overlay-wide">
      <h2>Your ledger — ${state.deck.length} cards</h2>
      <div class="deck-grid">${cards}</div>
      <button class="primary-btn" data-action="close-overlay">Close (Esc)</button>
    </div></div>`;
  }
  return "";
}

// ---------------------------------------------------------------- Entry
export function renderAll(state, handlers, ui = {}) {
  const hud = document.getElementById("hud");
  const stage = document.getElementById("stage");
  const handArea = document.getElementById("hand-area");
  const overlayRoot = document.getElementById("overlay-root");

  // Keep the HUD element in the grid even on the title screen (empty),
  // so the stage stays in the flexible middle row and centres correctly.
  hud.innerHTML = state.screen === "title" ? "" : hudHtml(state);

  let stageHtml = "";
  switch (state.screen) {
    case "title": stageHtml = titleHtml(state); break;
    case "map": stageHtml = mapHtml(state); break;
    case "combat": stageHtml = combatHtml(state); break;
    case "draft": stageHtml = draftHtml(state); break;
    case "shop": stageHtml = shopHtml(state); break;
    case "rest": stageHtml = restHtml(state); break;
    case "event": stageHtml = eventHtml(state); break;
    case "treasure": stageHtml = treasureHtml(state); break;
    case "win": stageHtml = endScreenHtml(state, true); break;
    case "lose": stageHtml = endScreenHtml(state, false); break;
    default: stageHtml = mapHtml(state);
  }
  if (state.message) {
    stageHtml += `<div class="toast">${escapeHtml(state.message)}</div>`;
  }
  stage.innerHTML = stageHtml;
  handArea.innerHTML = state.screen === "combat" && state.combat ? handHtml(state, ui) : "";
  handArea.style.display = state.screen === "combat" ? "" : "none";
  overlayRoot.innerHTML = overlayHtml(state);

  document.querySelectorAll("[data-action]").forEach((element) => {
    element.addEventListener("click", (event) => {
      event.stopPropagation();
      const action = element.dataset.action;
      if (handlers[action]) handlers[action](element.dataset, element);
    });
  });
}
