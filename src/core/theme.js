/*
 * Smart Pro Cards — κοινό σύστημα σχεδίασης
 *
 * Κάθε κάρτα δέχεται:
 *   style:   "modern" | "solid"                        (προεπιλογή: modern)
 *   mode:    "auto" | "night" | "graphite" | "light"   (προεπιλογή: auto = Night ή Light, ανάλογα με το θέμα του Home Assistant)
 *            ("dark" γίνεται δεκτό ως Night, για συμβατότητα)
 *   surface: "solid" | "soft-glass" | "glass"          (προεπιλογή: solid)
 *   density: "comfortable" | "compact" | "ultra-compact"
 *
 * Επιλογές του Εργαστηρίου εμφάνισης (όλες προαιρετικές· χωρίς αυτές η κάρτα μένει όπως πριν):
 *   accent:     cyan | ocean | emerald | amber | violet | coral | rose | graphite
 *   coloring:   "category" (χρώμα ανά κατηγορία) | "single" (ένα χρώμα παντού)
 *   intensity:  "strong" | "mild"
 *   corners:    "soft" (όπως ορίζει το στυλ) | "round" | "square"
 *   icon_shape: "tile" | "circle" | "bare"
 *   border:     "on" | "off"
 *
 * Τα θέματα Night / Graphite / Light και οι επιφάνειες Solid / Soft Glass / Glass
 * προέρχονται από την εργασία του Νοεμβρίου 2026 (design/themes.json στα PR #2–#6).
 *
 * Τα χρώματα κατηγορίας (τόνοι):
 *   y φως · b ρολά/ψύξη · o θέρμανση · g ασφάλεια · p ενέργεια/πολυμέσα · t νερό · r προσοχή
 * Στο στιβαρό στυλ όλοι οι τόνοι γίνονται ένα χρώμα, εκτός από το κόκκινο της προσοχής.
 */

import { ACCENTS } from "./profile.js";

export const STYLES = ["modern", "solid"];
export const LOOK = {
  accent: Object.keys(ACCENTS),
  coloring: ["category", "single"],
  intensity: ["strong", "mild"],
  corners: ["soft", "round", "square"],
  icon_shape: ["tile", "circle", "bare"],
  border: ["on", "off"],
};
export const MODES = ["auto", "night", "graphite", "light"];
export const SURFACES_LIST = ["solid", "soft-glass", "glass"];
const SURFACE_FX = { solid: { alpha: 1, blur: "0px" }, "soft-glass": { alpha: 0.92, blur: "12px" }, glass: { alpha: 0.84, blur: "20px" } };
export const DENSITIES = ["comfortable", "compact", "ultra-compact"];

const TONES = {
  "modern-night": { y: "255,214,77", b: "73,215,255", o: "255,173,92", g: "61,220,151", p: "194,173,255", t: "79,209,197", r: "255,125,138" },
  "modern-light": { y: "154,103,0", b: "10,111,156", o: "178,86,0", g: "18,122,80", p: "91,63,208", t: "13,122,113", r: "184,48,60" },
  "modern-graphite": { y: "237,189,114", b: "141,217,234", o: "240,164,106", g: "116,219,174", p: "196,181,253", t: "127,216,207", r: "255,154,154" },
  "solid-night": { accent: "59,142,234", r: "229,72,77" },
  "solid-graphite": { accent: "141,217,234", r: "255,154,154" },
  "solid-light": { accent: "29,95,196", r: "198,47,58" },
};

const SURFACES = {
  "modern-night": {
    surface: "#0d1930", surfaceRgb: "13,25,48",
    sheen: "linear-gradient(180deg, rgba(255,255,255,.035), rgba(255,255,255,0))",
    border: "rgba(144,176,220,.18)", text: "#f7fbff", muted: "#91a2b9",
    chip: "rgba(255,255,255,.045)", chipBorder: "rgba(255,255,255,.08)", btnText: "#d8e2ef",
    track: "rgba(255,255,255,.12)", knob: "#d8e2ef", knobOn: "#0d1930",
    shadow: "0 14px 34px rgba(0,0,0,.26)", radius: "22px", tile: "14px", btn: "14px",
    glow: ".15", onBorder: ".38", tileBg: ".16", tileBorder: ".42", tileFg: "tone",
  },
  "modern-graphite": {
    surface: "#2a3038", surfaceRgb: "42,48,56",
    sheen: "linear-gradient(180deg, rgba(255,255,255,.035), rgba(255,255,255,0))",
    border: "rgba(192,199,207,.22)", text: "#f4f6f8", muted: "#c0c7cf",
    chip: "rgba(255,255,255,.05)", chipBorder: "rgba(255,255,255,.10)", btnText: "#e6eaee",
    track: "rgba(255,255,255,.16)", knob: "#e9edf1", knobOn: "#2a3038",
    shadow: "0 14px 34px rgba(0,0,0,.30)", radius: "22px", tile: "14px", btn: "14px",
    glow: ".13", onBorder: ".40", tileBg: ".16", tileBorder: ".42", tileFg: "tone",
  },
  "modern-light": {
    surface: "#ffffff", surfaceRgb: "255,255,255", sheen: "none",
    border: "rgba(16,36,64,.10)", text: "#0f1f33", muted: "#5b6b80",
    chip: "#f1f5fa", chipBorder: "rgba(16,36,64,.08)", btnText: "#0f1f33",
    track: "#dbe3ee", knob: "#ffffff", knobOn: "#ffffff",
    shadow: "0 8px 22px rgba(16,36,64,.08)", radius: "22px", tile: "14px", btn: "14px",
    glow: ".10", onBorder: ".45", tileBg: ".13", tileBorder: ".42", tileFg: "tone",
  },
  "solid-night": {
    surface: "#151b23", surfaceRgb: "21,27,35", sheen: "none",
    border: "#2a3441", text: "#e8edf3", muted: "#9aa7b5",
    chip: "transparent", chipBorder: "#2a3441", btnText: "#e8edf3",
    track: "#2a3441", knob: "#e8edf3", knobOn: "#ffffff",
    shadow: "none", radius: "10px", tile: "8px", btn: "8px",
    glow: "0", onBorder: "1", tileBg: "1", tileBorder: "1", tileFg: "#ffffff",
  },
  "solid-graphite": {
    surface: "#2a3038", surfaceRgb: "42,48,56", sheen: "none",
    border: "#4a535e", text: "#f4f6f8", muted: "#c0c7cf",
    chip: "transparent", chipBorder: "#4a535e", btnText: "#f4f6f8",
    track: "#4a535e", knob: "#f4f6f8", knobOn: "#1b2026",
    shadow: "none", radius: "10px", tile: "8px", btn: "8px",
    glow: "0", onBorder: "1", tileBg: "1", tileBorder: "1", tileFg: "#1b2026",
  },
  "solid-light": {
    surface: "#f7f9fb", surfaceRgb: "247,249,251", sheen: "none",
    border: "#c3ccd8", text: "#111827", muted: "#4b5563",
    chip: "transparent", chipBorder: "#c3ccd8", btnText: "#111827",
    track: "#c9d1db", knob: "#ffffff", knobOn: "#ffffff",
    shadow: "none", radius: "10px", tile: "8px", btn: "8px",
    glow: "0", onBorder: "1", tileBg: "1", tileBorder: "1", tileFg: "#ffffff",
  },
};

function defaults() {
  return (typeof window !== "undefined" && window.SmartProCards && window.SmartProCards.defaults) || {};
}

export function resolveTheme(config, hass) {
  const d = defaults();
  const style = STYLES.includes(config?.style) ? config.style : STYLES.includes(d.style) ? d.style : "modern";
  const norm = (m) => (m === "dark" ? "night" : m);
  let mode = MODES.includes(norm(config?.mode)) ? norm(config.mode) : MODES.includes(norm(d.mode)) ? norm(d.mode) : "auto";
  if (mode === "auto") {
    mode = hass?.themes?.darkMode === false ? "light" : "night";
  }
  const surface = SURFACES_LIST.includes(config?.surface) ? config.surface : SURFACES_LIST.includes(d.surface) ? d.surface : "solid";
  const density = DENSITIES.includes(config?.density) ? config.density : "compact";
  const look = {};
  for (const [key, allowed] of Object.entries(LOOK)) {
    const v = config?.[key] ?? d[key];
    look[key] = allowed.includes(v) ? v : null;
  }
  return { style, mode, surface, density, ...look };
}

/** Χρώμα έμφασης (R,G,B) για την εμφάνιση: Night/Graphite παίρνουν τη φωτεινή απόχρωση, Light τη βαθιά. */
export function accentRgb(accent, mode) {
  const a = ACCENTS[accent];
  if (!a) return null;
  return mode === "light" ? a.light : a.night;
}

/**
 * Τιμή RGB ενός τόνου για τον συνδυασμό στυλ/εμφάνισης.
 * Με accent (εκτός αν coloring="category") ή με coloring="single", όλοι οι τόνοι εκτός της προσοχής
 * γίνονται το χρώμα έμφασης. Στο στιβαρό στυλ το accent αντικαθιστά πάντα το βασικό του χρώμα.
 */
export function toneRgb(tone, style, mode, look = {}) {
  const t = TONES[`${style}-${mode}`] || TONES["modern-night"];
  if (tone === "r") return t.r;
  const useAccent = (look.accent && (style === "solid" || look.coloring !== "category")) || (look.coloring === "single" && style === "modern");
  if (useAccent) return accentRgb(look.accent || "cyan", mode);
  return t.accent || t[tone] || t.b;
}

const relLum = (rgb) => {
  const c = rgb.split(",").map(Number).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

/** CSS για τις επιλογές σχήματος/έντασης. Κενό όταν δεν έχει οριστεί τίποτα (η κάρτα μένει ως είχε). */
export function lookCss(theme) {
  const out = [];
  const host = [];
  const night = theme.mode !== "light";
  if (theme.corners === "round") host.push("--sp-radius:28px;--sp-tile-radius:16px;--sp-btn-radius:18px");
  if (theme.corners === "square") host.push("--sp-radius:8px;--sp-tile-radius:6px;--sp-btn-radius:6px");
  if (theme.icon_shape === "circle") host.push("--sp-tile-radius:50%");
  if (theme.intensity === "mild" && theme.style === "modern") host.push("--sp-glow:0;--sp-on-border:.22");
  if (theme.style === "solid" && theme.accent) {
    const acc = accentRgb(theme.accent, theme.mode);
    if (acc) {
      const l = relLum(acc);
      const onDark = (l + 0.05) / (relLum("13,21,32") + 0.05), onWhite = 1.05 / (l + 0.05);
      host.push(`--sp-tile-fg:${onDark > onWhite ? "#0d1520" : "#ffffff"}`);
    }
  }
  if (theme.border === "off") {
    host.push(`--sp-shadow:${night ? "0 18px 44px rgba(0,0,0,.42)" : "0 12px 30px rgba(16,36,64,.14)"}`);
    out.push(".card,.card.on{border-color:transparent}");
  }
  if (theme.icon_shape === "bare") {
    out.push(".tile,.card.on .tile{background:transparent;border-color:transparent;width:auto;min-width:28px}.card.on .tile{color:rgb(var(--sp-tone))}");
  }
  if (host.length) out.unshift(`:host{${host.join(";")}}`);
  return out.join("\n");
}

const tokenCache = new Map();

export function tokens(style, mode, surface = "solid") {
  const key = `${style}-${mode}-${surface}`;
  if (tokenCache.has(key)) return tokenCache.get(key);
  const s = SURFACES[`${style}-${mode}`] || SURFACES["modern-night"];
  const fx = SURFACE_FX[surface] || SURFACE_FX.solid;
  const css = `:host{
--sp-surface:rgba(${s.surfaceRgb},${fx.alpha});--sp-surface-solid:${s.surface};--sp-blur:${fx.blur};--sp-sheen:${s.sheen};--sp-border:${s.border};--sp-text:${s.text};--sp-muted:${s.muted};
--sp-chip:${s.chip};--sp-chip-border:${s.chipBorder};--sp-btn-text:${s.btnText};--sp-track:${s.track};
--sp-knob:${s.knob};--sp-knob-on:${s.knobOn};--sp-shadow:${s.shadow};--sp-radius:${s.radius};--sp-tile-radius:${s.tile};--sp-btn-radius:${s.btn};
--sp-glow:${s.glow};--sp-on-border:${s.onBorder};--sp-tile-bg:${s.tileBg};--sp-tile-border:${s.tileBorder};
--sp-tile-fg:${s.tileFg === "tone" ? "rgb(var(--sp-tone))" : s.tileFg};
--sp-alert:${toneRgb("r", style, mode)};
}`;
  tokenCache.set(key, css);
  return css;
}

/** Κοινό CSS όλων των καρτών. Ο τόνος ορίζεται με --sp-tone (R,G,B) στην κάρτα. */
export const BASE_CSS = `
:host{display:block;container-type:inline-size;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}
button{font:inherit}
.card{position:relative;display:flex;flex-direction:column;gap:14px;padding:16px;border:1px solid var(--sp-border);border-radius:var(--sp-radius);
  background:var(--sp-sheen),var(--sp-surface);box-shadow:var(--sp-shadow);color:var(--sp-text);
  transition:border-color .15s ease,background .15s ease}
.card{-webkit-backdrop-filter:blur(var(--sp-blur));backdrop-filter:blur(var(--sp-blur))}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:host{--sp-surface:var(--sp-surface-solid)}}
@media (prefers-reduced-transparency: reduce),(prefers-contrast: more){:host{--sp-surface:var(--sp-surface-solid)}.card{backdrop-filter:none;-webkit-backdrop-filter:none}}
.card.on{border-color:rgba(var(--sp-tone),var(--sp-on-border));
  background:radial-gradient(130% 100% at 0 0,rgba(var(--sp-tone),var(--sp-glow)),transparent 55%),var(--sp-surface)}
.card.alert{--sp-tone:var(--sp-alert)}
.card.unavailable{opacity:.55}
.card[data-density="comfortable"]{padding:18px;gap:16px}
.card[data-density="ultra-compact"]{padding:10px 12px;gap:10px}
.row{display:flex;align-items:center;gap:12px;min-width:0}
.head{cursor:pointer;border-radius:calc(var(--sp-radius) - 6px);-webkit-tap-highlight-color:transparent;outline:none}
.head:focus-visible,.card[role="button"]:focus-visible{outline:2px solid rgb(var(--sp-tone));outline-offset:3px}
.card[role="button"]{cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}
.tile{width:44px;height:44px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:var(--sp-tile-radius);
  background:var(--sp-chip);border:1px solid var(--sp-chip-border);color:var(--sp-muted);font-size:22px;line-height:1}
.card[data-density="comfortable"] .tile{width:52px;height:52px}
.card[data-density="ultra-compact"] .tile{width:36px;height:36px;font-size:18px}
.card.on .tile{background:rgba(var(--sp-tone),var(--sp-tile-bg));border-color:rgba(var(--sp-tone),var(--sp-tile-border));color:var(--sp-tile-fg)}
.tile svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.tile ha-icon{--mdc-icon-size:22px;display:flex}
.txt{flex:1;min-width:0}
.name{margin:0;font-size:15px;font-weight:700;line-height:1.25;color:var(--sp-text);overflow-wrap:anywhere}
.card[data-density="comfortable"] .name{font-size:16px}
.card[data-density="ultra-compact"] .name{font-size:14px}
.state{margin:2px 0 0;font-size:12.5px;font-weight:600;color:var(--sp-muted)}
.card.on .state{color:rgb(var(--sp-tone))}
.big{margin:0;font-size:24px;font-weight:800;line-height:1;white-space:nowrap;color:var(--sp-text)}
.btn{min-width:44px;height:44px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:var(--sp-btn-radius);
  border:1px solid var(--sp-chip-border);background:var(--sp-chip);color:var(--sp-btn-text);font-size:13px;font-weight:700;cursor:pointer}
.btn:hover:not(:disabled){border-color:rgba(var(--sp-tone),.45)}
.btn:disabled{opacity:.4;cursor:default}
.btn.active{color:rgb(var(--sp-tone));border-color:rgba(var(--sp-tone),.6);background:rgba(var(--sp-tone),.10)}
.btn:focus-visible{outline:2px solid rgb(var(--sp-tone));outline-offset:2px}
.btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.btns{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{height:32px;padding:0 12px;border-radius:99px;font-size:12px;min-width:0}
.card[data-style="solid"] .chip{border-radius:6px}
.sw{position:relative;width:46px;height:28px;flex:none;border-radius:99px;border:0;padding:0;background:var(--sp-track);cursor:pointer}
.sw::after{content:"";position:absolute;top:4px;left:4px;width:20px;height:20px;border-radius:50%;background:var(--sp-knob);box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .15s ease}
.sw.on{background:rgb(var(--sp-tone))}
.sw.on::after{left:22px;background:var(--sp-knob-on)}
.card[data-style="solid"] .sw{border-radius:7px}
.card[data-style="solid"] .sw::after{border-radius:4px}
.sw:focus-visible{outline:2px solid rgb(var(--sp-tone));outline-offset:2px}
.slider{display:flex;align-items:center;gap:12px}
.range{flex:1;min-width:0;height:10px;margin:0;border-radius:99px;-webkit-appearance:none;appearance:none;cursor:pointer;
  background:linear-gradient(90deg,rgb(var(--sp-tone)) 0 var(--p,0%),var(--sp-track) var(--p,0%) 100%)}
.card[data-style="solid"] .range{border-radius:4px}
.range::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:#fff;border:3px solid rgb(var(--sp-tone));box-shadow:0 1px 4px rgba(0,0,0,.3)}
.range::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid rgb(var(--sp-tone))}
.range:focus-visible{outline:2px solid rgb(var(--sp-tone));outline-offset:4px}
.pct{min-width:42px;text-align:right;font-size:13px;font-weight:700}
.lb{margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--sp-muted)}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.fact{padding:10px 12px;border-radius:var(--sp-btn-radius);background:var(--sp-chip);border:1px solid var(--sp-chip-border)}
.fact b{display:block;margin-top:2px;font-size:14px;color:var(--sp-text)}
.fact span{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--sp-muted)}
.chev{flex:none;color:var(--sp-muted);transition:transform .15s ease}
.chev svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;display:block}
.open .chev{transform:rotate(180deg)}
.ver{position:absolute;right:12px;bottom:6px;font-size:9px;font-weight:600;color:var(--sp-muted);opacity:.5;pointer-events:none}
.card[data-density="ultra-compact"] .ver{display:none}
@media (prefers-reduced-motion: reduce){*{transition:none !important}}
@container (max-width: 260px){.card{padding:12px;gap:10px}.tile{width:38px;height:38px}.name{font-size:14px}.big{font-size:20px}.btn{min-width:40px;padding:0 8px}.chip{padding:0 9px}}
@container (min-width: 520px){.card[data-density="compact"]{padding:18px}}
`;

const PATHS = {
  bulb: "M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z",
  blind: "M4 3h16M5 3v14M19 3v14M5 7h14M5 11h14M5 15h14M12 17v4",
  thermo: "M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z",
  snow: "M12 2v20M4 7l16 10M20 7L4 17",
  flame: "M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z",
  fan: "M12 12c0-4 1-8 4-8s2 5-4 8zM12 12c4 0 8 1 8 4s-5 2-8-4zM12 12c0 4-1 8-4 8s-2-5 4-8zM12 12c-4 0-8-1-8-4s5-2 8 4z",
  drop: "M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z",
  power: "M12 2v10M6.3 6.3a8 8 0 1 0 11.4 0",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  stop: "M7 7h10v10H7z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  awning: "M3 5h18l-2 7H5zM4 5v16",
  garage: "M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 16h10",
  plug: "M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4",
  tank: "M7 3h10v18H7zM10 7h4M12 11v6",
};

/** Εικονίδιο: όνομα από τα δικά μας, «mdi:…» (ha-icon) ή emoji/κείμενο. */
export function iconHtml(icon, fallback, escape) {
  const value = String(icon || "").trim();
  if (value.startsWith("mdi:") || value.startsWith("hass:")) {
    return `<ha-icon icon="${escape(value)}"></ha-icon>`;
  }
  const key = PATHS[value] ? value : !value ? fallback : null;
  if (key && PATHS[key]) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[key]}"></path></svg>`;
  }
  return `<span aria-hidden="true">${escape(value)}</span>`;
}

export function svg(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name] || ""}"></path></svg>`;
}

/** Το <style> κάθε κάρτας: χρώματα + κοινό CSS + τυχόν δικό της. */
export function styleTag(theme, extra = "") {
  return `<style>${tokens(theme.style, theme.mode, theme.surface)}${BASE_CSS}${lookCss(theme)}${extra}</style>`;
}
