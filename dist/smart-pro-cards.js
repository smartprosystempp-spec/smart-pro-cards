/*! Smart Pro Cards — https://github.com/smartprosystempp-spec/smart-pro-cards */
(() => {
  // src/core/version.js
  var VERSION = "0.2.0";

  // src/core/profile.js
  var PROFILE_SCHEMA = 1;
  var ACCENTS = {
    cyan: { name: "Smart Pro \u039A\u03C5\u03B1\u03BD\u03CC", night: "73,215,255", light: "0,132,184" },
    ocean: { name: "\u03A9\u03BA\u03B5\u03B1\u03BD\u03CC\u03C2", night: "108,150,255", light: "44,92,214" },
    emerald: { name: "\u03A3\u03BC\u03B1\u03C1\u03B1\u03B3\u03B4\u03AF", night: "61,220,151", light: "22,150,96" },
    amber: { name: "\u039A\u03B5\u03C7\u03C1\u03B9\u03BC\u03C0\u03B1\u03C1\u03AF", night: "255,184,64", light: "190,124,0" },
    violet: { name: "\u039C\u03C9\u03B2", night: "180,156,255", light: "116,84,214" },
    coral: { name: "\u039A\u03BF\u03C1\u03B1\u03BB\u03AF", night: "255,128,110", light: "208,70,54" },
    rose: { name: "\u03A1\u03CC\u03B4\u03B9\u03BD\u03BF", night: "255,122,182", light: "196,46,120" },
    graphite: { name: "\u0393\u03C1\u03B1\u03C6\u03AF\u03C4\u03B7\u03C2", night: "200,210,225", light: "70,82,100" }
  };
  var OPTIONS = {
    appearance: {
      style: ["modern", "solid"],
      mode: ["auto", "night", "graphite", "light"],
      surface: ["solid", "soft-glass", "glass"],
      accent: Object.keys(ACCENTS),
      coloring: ["category", "single"],
      intensity: ["strong", "mild"],
      corners: ["soft", "round", "square"],
      iconShape: ["tile", "circle", "bare"],
      border: ["on", "off"]
    },
    functions: {
      topbar: ["full", "compact", "none"],
      navigation: ["bottom", "left", "folders"],
      density: ["comfortable", "compact", "ultra-compact"],
      columns: [3, 2, 4]
    }
  };
  var HOME_SECTIONS = ["greeting", "timeWeather", "summary", "favorites", "scenes", "alerts"];
  var LAYOUT_DEFAULT = { schema: 1, mode: "auto", pages: [] };
  function defaultProfile() {
    const pick = (group) => Object.fromEntries(Object.entries(OPTIONS[group]).map(([k, v]) => [k, v[0]]));
    return {
      schema: PROFILE_SCHEMA,
      preset: "smart-pro",
      appearance: pick("appearance"),
      functions: {
        ...pick("functions"),
        ownerName: "",
        home: Object.fromEntries(HOME_SECTIONS.map((k) => [k, true]))
      },
      layout: structuredCloneSafe(LAYOUT_DEFAULT),
      extensions: {}
    };
  }
  var PRESETS = {
    "smart-pro": { name: "Smart Pro", mode: "night", accent: "cyan", coloring: "category", intensity: "strong", corners: "soft", iconShape: "tile", border: "on" },
    carbon: { name: "Carbon", mode: "night", accent: "graphite", coloring: "single", intensity: "mild", corners: "square", iconShape: "tile", border: "off" },
    arctic: { name: "Arctic", mode: "light", accent: "ocean", coloring: "single", intensity: "mild", corners: "round", iconShape: "circle", border: "off" },
    "warm-home": { name: "Warm Home", mode: "light", accent: "amber", coloring: "single", intensity: "strong", corners: "round", iconShape: "circle", border: "on" },
    forest: { name: "Forest", mode: "night", accent: "emerald", coloring: "single", intensity: "strong", corners: "soft", iconShape: "circle", border: "on" },
    lavender: { name: "Lavender", mode: "light", accent: "violet", coloring: "single", intensity: "strong", corners: "soft", iconShape: "tile", border: "on" },
    sunset: { name: "Sunset", mode: "night", accent: "coral", coloring: "single", intensity: "strong", corners: "round", iconShape: "tile", border: "off" },
    blossom: { name: "Blossom", mode: "light", accent: "rose", coloring: "category", intensity: "mild", corners: "round", iconShape: "bare", border: "on" }
  };
  function applyPreset(profile, presetId) {
    const preset = PRESETS[presetId];
    const base = normalizeProfile(profile);
    if (!preset) return base;
    const { name, ...values } = preset;
    return normalizeProfile({ ...base, preset: presetId, appearance: { ...base.appearance, ...values } });
  }
  function migrateProfile(raw) {
    const p = isObject(raw) ? { ...raw } : {};
    let schema = Number.isInteger(p.schema) ? p.schema : 1;
    p.schema = Math.min(schema, PROFILE_SCHEMA);
    return p;
  }
  function normalizeProfile(raw) {
    const src = migrateProfile(raw);
    const def = defaultProfile();
    const app = isObject(src.appearance) ? src.appearance : {};
    const fn = isObject(src.functions) ? src.functions : {};
    const home = isObject(fn.home) ? fn.home : {};
    const choose = (group, key, value) => {
      const allowed = OPTIONS[group][key];
      const v = key === "columns" ? Number(value) : key === "mode" && value === "dark" ? "night" : value;
      return allowed.includes(v) ? v : allowed[0];
    };
    return {
      schema: PROFILE_SCHEMA,
      preset: typeof src.preset === "string" && src.preset ? src.preset : def.preset,
      appearance: Object.fromEntries(Object.keys(OPTIONS.appearance).map((k) => [k, choose("appearance", k, app[k])])),
      functions: {
        ...Object.fromEntries(Object.keys(OPTIONS.functions).map((k) => [k, choose("functions", k, fn[k])])),
        ownerName: typeof fn.ownerName === "string" ? fn.ownerName.trim().slice(0, 40) : "",
        home: Object.fromEntries(HOME_SECTIONS.map((k) => [k, typeof home[k] === "boolean" ? home[k] : true]))
      },
      layout: isObject(src.layout) ? { ...structuredCloneSafe(LAYOUT_DEFAULT), ...structuredCloneSafe(src.layout) } : structuredCloneSafe(LAYOUT_DEFAULT),
      extensions: isObject(src.extensions) ? structuredCloneSafe(src.extensions) : {}
    };
  }
  function profileToCardConfig(profile) {
    const p = normalizeProfile(profile);
    const a = p.appearance;
    return {
      style: a.style,
      mode: a.mode,
      surface: a.surface,
      density: p.functions.density,
      accent: a.accent,
      coloring: a.coloring,
      intensity: a.intensity,
      corners: a.corners,
      icon_shape: a.iconShape,
      border: a.border
    };
  }
  function isObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }
  function structuredCloneSafe(v) {
    return JSON.parse(JSON.stringify(v));
  }

  // src/core/theme.js
  var STYLES = ["modern", "solid"];
  var LOOK = {
    accent: Object.keys(ACCENTS),
    coloring: ["category", "single"],
    intensity: ["strong", "mild"],
    corners: ["soft", "round", "square"],
    icon_shape: ["tile", "circle", "bare"],
    border: ["on", "off"]
  };
  var MODES = ["auto", "night", "graphite", "light"];
  var SURFACES_LIST = ["solid", "soft-glass", "glass"];
  var SURFACE_FX = { solid: { alpha: 1, blur: "0px" }, "soft-glass": { alpha: 0.92, blur: "12px" }, glass: { alpha: 0.84, blur: "20px" } };
  var DENSITIES = ["comfortable", "compact", "ultra-compact"];
  var TONES = {
    "modern-night": { y: "255,214,77", b: "73,215,255", o: "255,173,92", g: "61,220,151", p: "194,173,255", t: "79,209,197", r: "255,125,138" },
    "modern-light": { y: "154,103,0", b: "10,111,156", o: "178,86,0", g: "18,122,80", p: "91,63,208", t: "13,122,113", r: "184,48,60" },
    "modern-graphite": { y: "237,189,114", b: "141,217,234", o: "240,164,106", g: "116,219,174", p: "196,181,253", t: "127,216,207", r: "255,154,154" },
    "solid-night": { accent: "59,142,234", r: "229,72,77" },
    "solid-graphite": { accent: "141,217,234", r: "255,154,154" },
    "solid-light": { accent: "29,95,196", r: "198,47,58" }
  };
  var SURFACES = {
    "modern-night": {
      surface: "#0d1930",
      surfaceRgb: "13,25,48",
      sheen: "linear-gradient(180deg, rgba(255,255,255,.035), rgba(255,255,255,0))",
      border: "rgba(144,176,220,.18)",
      text: "#f7fbff",
      muted: "#91a2b9",
      chip: "rgba(255,255,255,.045)",
      chipBorder: "rgba(255,255,255,.08)",
      btnText: "#d8e2ef",
      track: "rgba(255,255,255,.12)",
      knob: "#d8e2ef",
      knobOn: "#0d1930",
      shadow: "0 14px 34px rgba(0,0,0,.26)",
      radius: "22px",
      tile: "14px",
      btn: "14px",
      glow: ".15",
      onBorder: ".38",
      tileBg: ".16",
      tileBorder: ".42",
      tileFg: "tone"
    },
    "modern-graphite": {
      surface: "#2a3038",
      surfaceRgb: "42,48,56",
      sheen: "linear-gradient(180deg, rgba(255,255,255,.035), rgba(255,255,255,0))",
      border: "rgba(192,199,207,.22)",
      text: "#f4f6f8",
      muted: "#c0c7cf",
      chip: "rgba(255,255,255,.05)",
      chipBorder: "rgba(255,255,255,.10)",
      btnText: "#e6eaee",
      track: "rgba(255,255,255,.16)",
      knob: "#e9edf1",
      knobOn: "#2a3038",
      shadow: "0 14px 34px rgba(0,0,0,.30)",
      radius: "22px",
      tile: "14px",
      btn: "14px",
      glow: ".13",
      onBorder: ".40",
      tileBg: ".16",
      tileBorder: ".42",
      tileFg: "tone"
    },
    "modern-light": {
      surface: "#ffffff",
      surfaceRgb: "255,255,255",
      sheen: "none",
      border: "rgba(16,36,64,.10)",
      text: "#0f1f33",
      muted: "#5b6b80",
      chip: "#f1f5fa",
      chipBorder: "rgba(16,36,64,.08)",
      btnText: "#0f1f33",
      track: "#dbe3ee",
      knob: "#ffffff",
      knobOn: "#ffffff",
      shadow: "0 8px 22px rgba(16,36,64,.08)",
      radius: "22px",
      tile: "14px",
      btn: "14px",
      glow: ".10",
      onBorder: ".45",
      tileBg: ".13",
      tileBorder: ".42",
      tileFg: "tone"
    },
    "solid-night": {
      surface: "#151b23",
      surfaceRgb: "21,27,35",
      sheen: "none",
      border: "#2a3441",
      text: "#e8edf3",
      muted: "#9aa7b5",
      chip: "transparent",
      chipBorder: "#2a3441",
      btnText: "#e8edf3",
      track: "#2a3441",
      knob: "#e8edf3",
      knobOn: "#ffffff",
      shadow: "none",
      radius: "10px",
      tile: "8px",
      btn: "8px",
      glow: "0",
      onBorder: "1",
      tileBg: "1",
      tileBorder: "1",
      tileFg: "#ffffff"
    },
    "solid-graphite": {
      surface: "#2a3038",
      surfaceRgb: "42,48,56",
      sheen: "none",
      border: "#4a535e",
      text: "#f4f6f8",
      muted: "#c0c7cf",
      chip: "transparent",
      chipBorder: "#4a535e",
      btnText: "#f4f6f8",
      track: "#4a535e",
      knob: "#f4f6f8",
      knobOn: "#1b2026",
      shadow: "none",
      radius: "10px",
      tile: "8px",
      btn: "8px",
      glow: "0",
      onBorder: "1",
      tileBg: "1",
      tileBorder: "1",
      tileFg: "#1b2026"
    },
    "solid-light": {
      surface: "#f7f9fb",
      surfaceRgb: "247,249,251",
      sheen: "none",
      border: "#c3ccd8",
      text: "#111827",
      muted: "#4b5563",
      chip: "transparent",
      chipBorder: "#c3ccd8",
      btnText: "#111827",
      track: "#c9d1db",
      knob: "#ffffff",
      knobOn: "#ffffff",
      shadow: "none",
      radius: "10px",
      tile: "8px",
      btn: "8px",
      glow: "0",
      onBorder: "1",
      tileBg: "1",
      tileBorder: "1",
      tileFg: "#ffffff"
    }
  };
  function defaults() {
    return typeof window !== "undefined" && window.SmartProCards && window.SmartProCards.defaults || {};
  }
  function resolveTheme(config, hass) {
    const d = defaults();
    const style = STYLES.includes(config?.style) ? config.style : STYLES.includes(d.style) ? d.style : "modern";
    const norm = (m) => m === "dark" ? "night" : m;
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
  function accentRgb(accent, mode) {
    const a = ACCENTS[accent];
    if (!a) return null;
    return mode === "light" ? a.light : a.night;
  }
  function toneRgb(tone, style, mode, look = {}) {
    const t = TONES[`${style}-${mode}`] || TONES["modern-night"];
    if (tone === "r") return t.r;
    const useAccent = look.accent && (style === "solid" || look.coloring !== "category") || look.coloring === "single" && style === "modern";
    if (useAccent) return accentRgb(look.accent || "cyan", mode);
    return t.accent || t[tone] || t.b;
  }
  var relLum = (rgb) => {
    const c = rgb.split(",").map(Number).map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  function lookCss(theme) {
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
  var tokenCache = /* @__PURE__ */ new Map();
  function tokens(style, mode, surface = "solid") {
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
  var BASE_CSS = `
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
  var PATHS = {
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
    tank: "M7 3h10v18H7zM10 7h4M12 11v6"
  };
  function iconHtml(icon, fallback, escape) {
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
  function svg(name) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name] || ""}"></path></svg>`;
  }
  function styleTag(theme, extra = "") {
    return `<style>${tokens(theme.style, theme.mode, theme.surface)}${BASE_CSS}${lookCss(theme)}${extra}</style>`;
  }

  // src/cards/light.js
  var SmartProLightCard = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._config = null;
      this._hass = null;
      this._lastBrightnessPct = 1;
    }
    setConfig(config) {
      if (!config?.entity) {
        throw new Error("\u0397 Smart Pro Light Card \u03C7\u03C1\u03B5\u03B9\u03AC\u03B6\u03B5\u03C4\u03B1\u03B9 entity.");
      }
      const domain = this._domain(config.entity);
      if (!["light", "switch"].includes(domain)) {
        throw new Error(
          "\u0397 Smart Pro Light Card \u03C5\u03C0\u03BF\u03C3\u03C4\u03B7\u03C1\u03AF\u03B6\u03B5\u03B9 \u03BF\u03BD\u03C4\u03CC\u03C4\u03B7\u03C4\u03B5\u03C2 light.* \u03BA\u03B1\u03B9 switch.*."
        );
      }
      this._config = {
        name: "",
        icon: "",
        density: "compact",
        ...config
      };
      this._render();
    }
    set hass(hass) {
      this._hass = hass;
      this._render();
    }
    getCardSize() {
      const entity = this._entity();
      return this._isDimmable(entity) ? 2 : 1;
    }
    _domain(entityId) {
      return String(entityId || "").split(".", 1)[0];
    }
    _entity() {
      return this._hass?.states?.[this._config?.entity] || null;
    }
    _displayName(entity) {
      return this._config?.name || entity?.attributes?.friendly_name || this._config?.entity || "\u03A6\u03C9\u03C4\u03B9\u03C3\u03BC\u03CC\u03C2";
    }
    _isUnavailable(entity) {
      return !entity || ["unavailable", "unknown"].includes(entity.state);
    }
    _isDimmable(entity) {
      if (!entity || this._domain(this._config?.entity) !== "light") {
        return false;
      }
      const modes = Array.isArray(entity.attributes?.supported_color_modes) ? entity.attributes.supported_color_modes : [];
      if (modes.some((mode) => mode && mode !== "onoff")) {
        return true;
      }
      return Object.prototype.hasOwnProperty.call(
        entity.attributes || {},
        "brightness"
      );
    }
    _brightnessPct(entity) {
      const brightness = Number(entity?.attributes?.brightness);
      if (Number.isFinite(brightness)) {
        const pct = Math.round(brightness / 255 * 100);
        this._lastBrightnessPct = Math.min(100, Math.max(1, pct || 1));
      }
      return this._lastBrightnessPct;
    }
    _toggle(event) {
      event?.preventDefault();
      event?.stopPropagation();
      const entity = this._entity();
      if (this._isUnavailable(entity)) {
        return;
      }
      const domain = this._domain(this._config.entity);
      this._hass.callService(domain, "toggle", {
        entity_id: this._config.entity
      });
    }
    _setBrightness(value) {
      const entity = this._entity();
      if (this._isUnavailable(entity) || !this._isDimmable(entity)) {
        return;
      }
      const brightnessPct = Math.min(
        100,
        Math.max(1, Math.round(Number(value) || 1))
      );
      this._lastBrightnessPct = brightnessPct;
      this._hass.callService("light", "turn_on", {
        entity_id: this._config.entity,
        brightness_pct: brightnessPct
      });
    }
    _escape(value) {
      return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
    }
    _render() {
      if (!this.shadowRoot || !this._config) {
        return;
      }
      const theme = resolveTheme(this._config, this._hass);
      const { style, mode, density } = theme;
      const entity = this._entity();
      const unavailable = this._isUnavailable(entity);
      const isOn = entity?.state === "on";
      const dimmable = this._isDimmable(entity);
      const pct = this._brightnessPct(entity);
      const name = this._displayName(entity);
      const stateLabel = !entity ? "\u0394\u03B5\u03BD \u03B2\u03C1\u03AD\u03B8\u03B7\u03BA\u03B5" : unavailable ? "\u039C\u03B7 \u03B4\u03B9\u03B1\u03B8\u03AD\u03C3\u03B9\u03BC\u03BF" : isOn ? dimmable ? `\u0391\u03BD\u03B1\u03BC\u03BC\u03AD\u03BD\u03BF \xB7 ${pct}%` : "\u0391\u03BD\u03B1\u03BC\u03BC\u03AD\u03BD\u03BF" : "\u03A3\u03B2\u03B7\u03C3\u03C4\u03CC";
      const tone = toneRgb("y", style, mode, theme);
      const showSlider = dimmable && density !== "ultra-compact";
      this.shadowRoot.innerHTML = `
      ${styleTag(theme)}
      <div class="card ${isOn ? "on" : ""} ${unavailable ? "unavailable" : ""}"
        style="--sp-tone:${tone}" data-style="${style}" data-mode="${mode}" data-surface="${theme.surface}" data-density="${density}"
        role="button" tabindex="${unavailable ? "-1" : "0"}" aria-pressed="${isOn}"
        aria-label="${isOn ? "\u03A3\u03B2\u03AE\u03C3\u03B9\u03BC\u03BF" : "\u0386\u03BD\u03B1\u03BC\u03BC\u03B1"}: ${this._escape(name)}">
        <div class="row">
          <div class="tile">${iconHtml(this._config.icon, "bulb", (v) => this._escape(v))}</div>
          <div class="txt"><p class="name">${this._escape(name)}</p><p class="state">${this._escape(stateLabel)}</p></div>
          <button class="sw ${isOn ? "on" : ""}" type="button" tabindex="-1" aria-hidden="true" ${unavailable ? "disabled" : ""}></button>
        </div>
        ${showSlider ? `
          <div class="slider">
            <input class="range" type="range" min="1" max="100" step="1" value="${pct}" style="--p:${pct}%"
              ${unavailable ? "disabled" : ""} aria-label="\u03A6\u03C9\u03C4\u03B5\u03B9\u03BD\u03CC\u03C4\u03B7\u03C4\u03B1 ${this._escape(name)}">
            <span class="pct">${pct}%</span>
          </div>` : ""}
        <span class="ver">v${VERSION}</span>
      </div>`;
      const card = this.shadowRoot.querySelector(".card");
      card?.addEventListener("click", (event) => this._toggle(event));
      card?.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          this._toggle(event);
        }
      });
      const slider = this.shadowRoot.querySelector(".range");
      const pctLabel = this.shadowRoot.querySelector(".pct");
      if (slider) {
        for (const name2 of ["click", "pointerdown", "mousedown", "touchstart", "keydown"]) {
          slider.addEventListener(name2, (event) => event.stopPropagation(), { passive: true });
        }
        slider.addEventListener("input", (event) => {
          const value = Math.round(Number(event.target.value) || 1);
          this._lastBrightnessPct = value;
          slider.style.setProperty("--p", `${value}%`);
          if (pctLabel) pctLabel.textContent = `${value}%`;
        });
        slider.addEventListener("change", (event) => {
          event.stopPropagation();
          this._setBrightness(event.target.value);
        });
      }
    }
  };

  // src/cards/cover.js
  var SmartProCoverCard = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._config = null;
      this._hass = null;
      this._expanded = null;
      this._pendingPosition = null;
    }
    setConfig(config) {
      const hasCoverEntity = typeof config?.entity === "string" && config.entity.startsWith("cover.");
      const hasHelperAdapter = typeof config?.position_entity === "string" && typeof config?.target_entity === "string";
      if (!hasCoverEntity && !hasHelperAdapter) {
        throw new Error(
          "\u0397 Smart Pro Cover Card \u03C7\u03C1\u03B5\u03B9\u03AC\u03B6\u03B5\u03C4\u03B1\u03B9 entity: cover.* \u03AE position_entity \u03BA\u03B1\u03B9 target_entity \u03B3\u03B9\u03B1 \u03B4\u03BF\u03BA\u03B9\u03BC\u03B1\u03C3\u03C4\u03B9\u03BA\u03CC helper mode."
        );
      }
      this._config = {
        name: "",
        icon: "",
        density: "compact",
        show_position: true,
        ...config
      };
      this._render();
    }
    set hass(hass) {
      this._hass = hass;
      this._render();
    }
    getCardSize() {
      return this._expanded ? 3 : 1;
    }
    _isHelperMode() {
      return !this._config?.entity;
    }
    _state(entityId) {
      return this._hass?.states?.[entityId] || null;
    }
    _coverEntity() {
      return this._config?.entity ? this._state(this._config.entity) : null;
    }
    _positionEntity() {
      return this._config?.position_entity ? this._state(this._config.position_entity) : null;
    }
    _targetEntity() {
      return this._config?.target_entity ? this._state(this._config.target_entity) : null;
    }
    _statusEntity() {
      return this._config?.status_entity ? this._state(this._config.status_entity) : null;
    }
    _clampPosition(value) {
      const number = Math.round(Number(value));
      if (!Number.isFinite(number)) {
        return null;
      }
      return Math.min(100, Math.max(0, number));
    }
    _position() {
      if (this._isHelperMode()) {
        return this._clampPosition(this._positionEntity()?.state);
      }
      return this._clampPosition(
        this._coverEntity()?.attributes?.current_position
      );
    }
    _targetPosition() {
      if (this._pendingPosition !== null) {
        return this._pendingPosition;
      }
      return this._position();
    }
    _normalizedStatus() {
      let rawStatus = "";
      if (this._isHelperMode()) {
        rawStatus = String(this._statusEntity()?.state || "idle");
      } else {
        rawStatus = String(this._coverEntity()?.state || "unknown");
      }
      const status = rawStatus.trim().toLowerCase();
      if (["opening", "\u03B1\u03BD\u03BF\u03B9\u03B3\u03BC\u03B1", "\u03AC\u03BD\u03BF\u03B9\u03B3\u03BC\u03B1", "opening..."].includes(status)) {
        return "opening";
      }
      if (["closing", "\u03BA\u03BB\u03B5\u03B9\u03C3\u03B9\u03BC\u03BF", "\u03BA\u03BB\u03B5\u03AF\u03C3\u03B9\u03BC\u03BF", "closing..."].includes(status)) {
        return "closing";
      }
      if (["open", "opened", "\u03B1\u03BD\u03BF\u03B9\u03C7\u03C4\u03CC", "\u03B1\u03BD\u03BF\u03B9\u03BA\u03C4\u03CC"].includes(status)) {
        return "open";
      }
      if (["closed", "\u03BA\u03BB\u03B5\u03B9\u03C3\u03C4\u03CC"].includes(status)) {
        return "closed";
      }
      return "idle";
    }
    _isUnavailable() {
      if (!this._hass) {
        return true;
      }
      if (this._isHelperMode()) {
        const position = this._positionEntity();
        const target = this._targetEntity();
        return !position || !target || ["unavailable", "unknown"].includes(position.state) || ["unavailable", "unknown"].includes(target.state);
      }
      const cover = this._coverEntity();
      return !cover || ["unavailable", "unknown"].includes(cover.state);
    }
    _hasPosition() {
      if (this._config?.show_position === false) {
        return false;
      }
      if (this._isHelperMode()) {
        return Boolean(this._positionEntity() && this._targetEntity());
      }
      return this._position() !== null;
    }
    _displayName() {
      const entity = this._isHelperMode() ? this._positionEntity() : this._coverEntity();
      return this._config?.name || entity?.attributes?.friendly_name || "\u03A1\u03BF\u03BB\u03CC";
    }
    _statusLabel(status, position) {
      if (!this._hass) {
        return "\u03A6\u03CC\u03C1\u03C4\u03C9\u03C3\u03B7\u2026";
      }
      if (this._isUnavailable()) {
        return "\u039C\u03B7 \u03B4\u03B9\u03B1\u03B8\u03AD\u03C3\u03B9\u03BC\u03BF";
      }
      if (status === "opening") {
        return position === null ? "\u0391\u03BD\u03BF\u03AF\u03B3\u03B5\u03B9" : `\u0391\u03BD\u03BF\u03AF\u03B3\u03B5\u03B9 \xB7 ${position}%`;
      }
      if (status === "closing") {
        return position === null ? "\u039A\u03BB\u03B5\u03AF\u03BD\u03B5\u03B9" : `\u039A\u03BB\u03B5\u03AF\u03BD\u03B5\u03B9 \xB7 ${position}%`;
      }
      if (position !== null) {
        if (position <= 0) {
          return "\u039A\u03BB\u03B5\u03B9\u03C3\u03C4\u03CC";
        }
        if (position >= 100) {
          return "\u0391\u03BD\u03BF\u03B9\u03C7\u03C4\u03CC";
        }
        return `\u0391\u03BD\u03BF\u03B9\u03C7\u03C4\u03CC \xB7 ${position}%`;
      }
      if (status === "open") {
        return "\u0391\u03BD\u03BF\u03B9\u03C7\u03C4\u03CC";
      }
      if (status === "closed") {
        return "\u039A\u03BB\u03B5\u03B9\u03C3\u03C4\u03CC";
      }
      return "\u0388\u03C4\u03BF\u03B9\u03BC\u03BF";
    }
    _setExpanded(expanded) {
      if (this._isUnavailable()) {
        return;
      }
      this._expanded = expanded;
      this._render();
      requestAnimationFrame(() => {
        this.dispatchEvent(
          new CustomEvent("iron-resize", {
            bubbles: true,
            composed: true
          })
        );
      });
    }
    _toggleExpanded(event) {
      event?.preventDefault();
      event?.stopPropagation();
      this._setExpanded(!this._expanded);
    }
    _callCoverService(service, data = {}) {
      this._hass.callService("cover", service, {
        entity_id: this._config.entity,
        ...data
      });
    }
    _setHelperTarget(value) {
      const position = this._clampPosition(value);
      if (position === null) {
        return;
      }
      this._hass.callService("input_number", "set_value", {
        entity_id: this._config.target_entity,
        value: position
      });
    }
    _open(event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable()) {
        return;
      }
      if (this._isHelperMode()) {
        this._setHelperTarget(100);
      } else {
        this._callCoverService("open_cover");
      }
    }
    _stop(event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable()) {
        return;
      }
      if (this._isHelperMode()) {
        this._setHelperTarget(this._position() ?? 0);
      } else {
        this._callCoverService("stop_cover");
      }
    }
    _close(event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable()) {
        return;
      }
      if (this._isHelperMode()) {
        this._setHelperTarget(0);
      } else {
        this._callCoverService("close_cover");
      }
    }
    _setPosition(value) {
      const position = this._clampPosition(value);
      if (position === null || this._isUnavailable()) {
        return;
      }
      this._pendingPosition = position;
      if (this._isHelperMode()) {
        this._setHelperTarget(position);
      } else {
        this._callCoverService("set_cover_position", {
          position
        });
      }
    }
    _escape(value) {
      return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
    }
    _render() {
      if (!this.shadowRoot || !this._config) {
        return;
      }
      if (this._expanded === null) {
        this._expanded = Boolean(this._config.expanded);
      }
      const theme = resolveTheme(this._config, this._hass);
      const { style, mode, density } = theme;
      const unavailable = this._isUnavailable();
      const position = this._position();
      const targetPosition = this._targetPosition();
      const status = this._normalizedStatus();
      const hasPosition = this._hasPosition() && this._config.show_position !== false;
      const moving = status === "opening" || status === "closing";
      const atClosed = position !== null ? position <= 0 : status === "closed";
      const atOpen = position !== null ? position >= 100 : status === "open";
      const name = this._displayName();
      const stateLabel = this._statusLabel(status, position);
      const isOn = moving || (position !== null ? position > 0 : status === "open");
      const tone = toneRgb("b", style, mode, theme);
      const expanded = this._expanded && density !== "ultra-compact";
      if (this._pendingPosition !== null && targetPosition !== null && Math.abs(targetPosition - this._pendingPosition) <= 1) {
        this._pendingPosition = null;
      }
      const shown = targetPosition ?? position ?? 0;
      const dis = unavailable ? "disabled" : "";
      let quick = "";
      if (!expanded) {
        if (moving) {
          quick = `<button class="btn q-stop" type="button" ${dis} aria-label="\u03A3\u03C4\u03B1\u03BC\u03AC\u03C4\u03B7\u03BC\u03B1 ${this._escape(name)}">${svg("stop")}</button>`;
        } else {
          quick = `${!atOpen ? `<button class="btn q-open" type="button" ${dis} aria-label="\u0386\u03BD\u03BF\u03B9\u03B3\u03BC\u03B1 ${this._escape(name)}">${svg("up")}</button>` : ""}
                 ${!atClosed ? `<button class="btn q-close" type="button" ${dis} aria-label="\u039A\u03BB\u03B5\u03AF\u03C3\u03B9\u03BC\u03BF ${this._escape(name)}">${svg("down")}</button>` : ""}`;
        }
      }
      this.shadowRoot.innerHTML = `
      ${styleTag(theme)}
      <div class="card ${isOn ? "on" : ""} ${unavailable ? "unavailable" : ""} ${expanded ? "open" : ""}"
        style="--sp-tone:${tone}" data-style="${style}" data-mode="${mode}" data-surface="${theme.surface}" data-density="${density}">
        <div class="row">
          <div class="row head" style="flex:1" role="button" tabindex="${unavailable ? "-1" : "0"}"
            aria-expanded="${expanded}" aria-label="${expanded ? "\u039A\u03BB\u03B5\u03AF\u03C3\u03B9\u03BC\u03BF" : "\u0386\u03BD\u03BF\u03B9\u03B3\u03BC\u03B1"} \u03C7\u03B5\u03B9\u03C1\u03B9\u03C3\u03C4\u03B7\u03C1\u03AF\u03C9\u03BD: ${this._escape(name)}">
            <div class="tile">${iconHtml(this._config.icon, "blind", (v) => this._escape(v))}</div>
            <div class="txt"><p class="name">${this._escape(name)}</p><p class="state">${this._escape(stateLabel)}</p></div>
          </div>
          ${quick}
          ${density !== "ultra-compact" ? `<span class="chev" aria-hidden="true">${svg("down")}</span>` : ""}
        </div>
        ${expanded ? `
          <div class="btns">
            <button class="btn open-b ${status === "opening" ? "active" : ""}" type="button" ${dis || (atOpen && !moving ? "disabled" : "")} aria-label="\u0386\u03BD\u03BF\u03B9\u03B3\u03BC\u03B1 ${this._escape(name)}">${svg("up")}</button>
            <button class="btn stop-b" type="button" ${dis} aria-label="\u03A3\u03C4\u03B1\u03BC\u03AC\u03C4\u03B7\u03BC\u03B1 ${this._escape(name)}">${svg("stop")}</button>
            <button class="btn close-b ${status === "closing" ? "active" : ""}" type="button" ${dis || (atClosed && !moving ? "disabled" : "")} aria-label="\u039A\u03BB\u03B5\u03AF\u03C3\u03B9\u03BC\u03BF ${this._escape(name)}">${svg("down")}</button>
          </div>
          ${hasPosition ? `
            <div class="slider">
              <input class="range" type="range" min="0" max="100" step="1" value="${shown}" style="--p:${shown}%" ${dis}
                aria-label="\u0398\u03AD\u03C3\u03B7 ${this._escape(name)}">
              <span class="pct">${shown}%</span>
            </div>` : ""}` : ""}
        <span class="ver">v${VERSION}</span>
      </div>`;
      const $ = (sel) => this.shadowRoot.querySelector(sel);
      const head = $(".head");
      head?.addEventListener("click", (event) => this._toggleExpanded(event));
      head?.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") this._toggleExpanded(event);
      });
      $(".q-open")?.addEventListener("click", (event) => this._open(event));
      $(".q-close")?.addEventListener("click", (event) => this._close(event));
      $(".q-stop")?.addEventListener("click", (event) => this._stop(event));
      $(".open-b")?.addEventListener("click", (event) => this._open(event));
      $(".stop-b")?.addEventListener("click", (event) => this._stop(event));
      $(".close-b")?.addEventListener("click", (event) => this._close(event));
      const slider = $(".range");
      const pctLabel = $(".pct");
      if (slider) {
        for (const n of ["click", "pointerdown", "mousedown", "touchstart", "keydown"]) {
          slider.addEventListener(n, (event) => event.stopPropagation(), { passive: true });
        }
        slider.addEventListener("input", (event) => {
          const value = this._clampPosition(event.target.value) ?? 0;
          this._pendingPosition = value;
          slider.style.setProperty("--p", `${value}%`);
          if (pctLabel) pctLabel.textContent = `${value}%`;
        });
        slider.addEventListener("change", (event) => {
          event.stopPropagation();
          this._setPosition(event.target.value);
        });
      }
    }
  };

  // src/cards/thermostat.js
  var SmartProThermostatCard = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._config = null;
      this._hass = null;
      this._expanded = false;
      this._pendingTarget = null;
    }
    setConfig(config) {
      const hasClimateEntity = typeof config?.entity === "string" && config.entity.startsWith("climate.");
      const hasHelperAdapter = typeof config?.power_entity === "string" && typeof config?.heat_mode_entity === "string" && typeof config?.target_entity === "string" && typeof config?.current_temperature_entity === "string";
      if (!hasClimateEntity && !hasHelperAdapter) {
        throw new Error(
          "\u0397 Smart Pro Thermostat Card \u03C7\u03C1\u03B5\u03B9\u03AC\u03B6\u03B5\u03C4\u03B1\u03B9 entity: climate.* \u03AE power_entity, heat_mode_entity, target_entity \u03BA\u03B1\u03B9 current_temperature_entity."
        );
      }
      this._config = {
        name: "",
        icon: "",
        density: "compact",
        show_humidity: true,
        show_presets: true,
        show_boiler: true,
        ...config
      };
      this._render();
    }
    set hass(hass) {
      this._hass = hass;
      this._reconcilePendingTarget();
      this._render();
    }
    getCardSize() {
      return this._expanded ? 5 : 2;
    }
    _isHelperMode() {
      return !this._config?.entity;
    }
    _state(entityId) {
      return entityId ? this._hass?.states?.[entityId] || null : null;
    }
    _entity() {
      return this._config?.entity ? this._state(this._config.entity) : null;
    }
    _attributes() {
      return this._entity()?.attributes || {};
    }
    _helperBoolean(entityId) {
      return this._state(entityId)?.state === "on";
    }
    _number(value) {
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    }
    _isUnavailable() {
      if (!this._hass) {
        return true;
      }
      if (this._isHelperMode()) {
        const requiredEntities = [
          this._config.power_entity,
          this._config.heat_mode_entity,
          this._config.target_entity,
          this._config.current_temperature_entity
        ];
        return requiredEntities.some((entityId) => {
          const entity2 = this._state(entityId);
          return !entity2 || ["unavailable", "unknown"].includes(entity2.state);
        });
      }
      const entity = this._entity();
      return !entity || ["unavailable", "unknown"].includes(entity.state);
    }
    _unit() {
      if (this._isHelperMode()) {
        return this._config.temperature_unit || this._state(this._config.current_temperature_entity)?.attributes?.unit_of_measurement || this._hass?.config?.unit_system?.temperature || "\xB0C";
      }
      return this._attributes().temperature_unit || this._hass?.config?.unit_system?.temperature || "\xB0C";
    }
    _temperatureStep() {
      if (this._isHelperMode()) {
        const helperStep = this._number(this._config.temperature_step) ?? this._number(
          this._state(this._config.target_entity)?.attributes?.step
        );
        if (helperStep && helperStep > 0) {
          return helperStep;
        }
      }
      const step = this._number(this._attributes().target_temp_step);
      if (step && step > 0) {
        return step;
      }
      return this._unit() === "\xB0F" ? 1 : 0.5;
    }
    _temperatureLimits() {
      const unit = this._unit();
      const fallbackMin = unit === "\xB0F" ? 45 : 7;
      const fallbackMax = unit === "\xB0F" ? 95 : 35;
      if (this._isHelperMode()) {
        const attributes = this._state(this._config.target_entity)?.attributes || {};
        return {
          min: this._number(this._config.min_temp) ?? this._number(attributes.min) ?? fallbackMin,
          max: this._number(this._config.max_temp) ?? this._number(attributes.max) ?? fallbackMax
        };
      }
      return {
        min: this._number(this._attributes().min_temp) ?? fallbackMin,
        max: this._number(this._attributes().max_temp) ?? fallbackMax
      };
    }
    _roundToStep(value) {
      const step = this._temperatureStep();
      const decimals = step < 1 ? 1 : 0;
      const rounded = Math.round(value / step) * step;
      return Number(rounded.toFixed(decimals));
    }
    _clampTemperature(value) {
      const { min, max } = this._temperatureLimits();
      return Math.min(max, Math.max(min, this._roundToStep(value)));
    }
    _currentTemperature() {
      if (this._isHelperMode()) {
        return this._number(
          this._state(this._config.current_temperature_entity)?.state
        );
      }
      return this._number(this._attributes().current_temperature);
    }
    _actualTarget() {
      if (this._isHelperMode()) {
        const temperature2 = this._number(
          this._state(this._config.target_entity)?.state
        );
        return temperature2 === null ? null : {
          type: "single",
          temperature: temperature2
        };
      }
      const attributes = this._attributes();
      const low = this._number(attributes.target_temp_low);
      const high = this._number(attributes.target_temp_high);
      if (low !== null && high !== null) {
        return {
          type: "range",
          low,
          high
        };
      }
      const temperature = this._number(attributes.temperature);
      if (temperature !== null) {
        return {
          type: "single",
          temperature
        };
      }
      return null;
    }
    _target() {
      return this._pendingTarget || this._actualTarget();
    }
    _reconcilePendingTarget() {
      if (!this._pendingTarget) {
        return;
      }
      const actual = this._actualTarget();
      const step = this._temperatureStep();
      const tolerance = Math.max(0.1, step / 2);
      if (!actual || actual.type !== this._pendingTarget.type) {
        return;
      }
      if (actual.type === "single" && Math.abs(actual.temperature - this._pendingTarget.temperature) <= tolerance) {
        this._pendingTarget = null;
      }
      if (actual.type === "range" && Math.abs(actual.low - this._pendingTarget.low) <= tolerance && Math.abs(actual.high - this._pendingTarget.high) <= tolerance) {
        this._pendingTarget = null;
      }
    }
    _targetCenter(target = this._target()) {
      if (!target) {
        return null;
      }
      if (target.type === "range") {
        return (target.low + target.high) / 2;
      }
      return target.temperature;
    }
    _formatTemperature(value, includeUnit = true) {
      if (value === null || value === void 0 || !Number.isFinite(Number(value))) {
        return "\u2014";
      }
      const step = this._temperatureStep();
      const decimals = step < 1 || Math.abs(Number(value) % 1) > 1e-3 ? 1 : 0;
      const formatted = Number(value).toFixed(decimals).replace(".", ",");
      return includeUnit ? `${formatted}${this._unit()}` : formatted;
    }
    _formatTarget(target = this._target()) {
      if (!target) {
        return "\u2014";
      }
      if (target.type === "range") {
        return `${this._formatTemperature(target.low, false)}\u2013${this._formatTemperature(
          target.high,
          false
        )}${this._unit()}`;
      }
      return this._formatTemperature(target.temperature);
    }
    _hvacMode() {
      if (this._isHelperMode()) {
        if (!this._helperBoolean(this._config.power_entity)) {
          return "off";
        }
        return this._helperBoolean(this._config.heat_mode_entity) ? "heat" : "cool";
      }
      return String(this._entity()?.state || "unknown");
    }
    _hvacModes() {
      if (this._isHelperMode()) {
        return ["off", "heat", "cool"];
      }
      const modes = this._attributes().hvac_modes;
      return Array.isArray(modes) ? modes : [];
    }
    _presetModes() {
      if (this._isHelperMode()) {
        return [];
      }
      const presets = this._attributes().preset_modes;
      return Array.isArray(presets) ? presets : [];
    }
    _hvacAction() {
      if (this._isHelperMode()) {
        const mode = this._hvacMode();
        if (mode === "off") {
          return "off";
        }
        if (this._config.eco_pause_entity && this._helperBoolean(this._config.eco_pause_entity)) {
          return "idle";
        }
        const current = this._currentTemperature();
        const target = this._targetCenter();
        if (current === null || target === null) {
          return "idle";
        }
        const deadband = this._number(this._config.deadband) ?? Math.max(0.1, this._temperatureStep() / 2);
        if (mode === "heat" && current < target - deadband) {
          return "heating";
        }
        if (mode === "cool" && current > target + deadband) {
          return "cooling";
        }
        return "idle";
      }
      return String(this._attributes().hvac_action || "idle");
    }
    _modeLabel(mode) {
      const labels = {
        off: "\u039A\u03BB\u03B5\u03B9\u03C3\u03C4\u03CC",
        heat: "\u0398\u03AD\u03C1\u03BC\u03B1\u03BD\u03C3\u03B7",
        cool: "\u03A8\u03CD\u03BE\u03B7",
        heat_cool: "Auto H/C",
        auto: "\u0391\u03C5\u03C4\u03CC\u03BC\u03B1\u03C4\u03BF",
        dry: "\u0391\u03C6\u03CD\u03B3\u03C1\u03B1\u03BD\u03C3\u03B7",
        fan_only: "\u0391\u03BD\u03B5\u03BC\u03B9\u03C3\u03C4\u03AE\u03C1\u03B1\u03C2"
      };
      return labels[mode] || String(mode || "\u0386\u03B3\u03BD\u03C9\u03C3\u03C4\u03BF");
    }
    _presetLabel(preset) {
      const labels = {
        none: "\u039A\u03B1\u03BD\u03BF\u03BD\u03B9\u03BA\u03CC",
        home: "\u03A3\u03C0\u03AF\u03C4\u03B9",
        away: "\u0391\u03C0\u03BF\u03C5\u03C3\u03AF\u03B1",
        eco: "Eco",
        comfort: "Comfort",
        sleep: "\u038E\u03C0\u03BD\u03BF\u03C2",
        activity: "\u0394\u03C1\u03B1\u03C3\u03C4\u03B7\u03C1\u03B9\u03CC\u03C4\u03B7\u03C4\u03B1",
        boost: "Boost"
      };
      return labels[preset] || String(preset);
    }
    _actionLabel() {
      const action = this._hvacAction();
      const labels = {
        heating: "\u0398\u03B5\u03C1\u03BC\u03B1\u03AF\u03BD\u03B5\u03B9",
        cooling: "\u03A8\u03CD\u03C7\u03B5\u03B9",
        drying: "\u0391\u03C6\u03C5\u03B3\u03C1\u03B1\u03AF\u03BD\u03B5\u03B9",
        fan: "\u0391\u03B5\u03C1\u03B9\u03C3\u03BC\u03CC\u03C2",
        idle: "\u03A3\u03B5 \u03B1\u03BD\u03B1\u03BC\u03BF\u03BD\u03AE",
        off: "\u039A\u03BB\u03B5\u03B9\u03C3\u03C4\u03CC"
      };
      if (labels[action]) {
        return labels[action];
      }
      return this._modeLabel(this._hvacMode());
    }
    _tone() {
      const action = this._hvacAction();
      const mode = this._hvacMode();
      if (action === "heating") {
        return "heat";
      }
      if (action === "cooling") {
        return "cool";
      }
      if (action === "drying") {
        return "dry";
      }
      if (action === "fan") {
        return "fan";
      }
      if (mode === "heat") {
        return "heat-idle";
      }
      if (mode === "cool") {
        return "cool-idle";
      }
      if (mode === "off") {
        return "off";
      }
      return "neutral";
    }
    _displayName() {
      const helperFriendlyName = this._isHelperMode() ? this._state(this._config.current_temperature_entity)?.attributes?.friendly_name : "";
      return this._config?.name || this._attributes().friendly_name || helperFriendlyName || "\u0398\u03B5\u03C1\u03BC\u03BF\u03C3\u03C4\u03AC\u03C4\u03B7\u03C2";
    }
    _humidity() {
      if (this._isHelperMode()) {
        return this._number(
          this._state(this._config.humidity_entity)?.state
        );
      }
      return this._number(this._attributes().current_humidity) ?? this._number(this._attributes().humidity);
    }
    _boilerIsOn() {
      return Boolean(
        this._config.boiler_entity && this._helperBoolean(this._config.boiler_entity)
      );
    }
    _ecoPauseIsOn() {
      return Boolean(
        this._config.eco_pause_entity && this._helperBoolean(this._config.eco_pause_entity)
      );
    }
    _dialProgress() {
      const center = this._targetCenter();
      const { min, max } = this._temperatureLimits();
      if (center === null || max <= min) {
        return 0;
      }
      const ratio = Math.min(1, Math.max(0, (center - min) / (max - min)));
      return Math.round(ratio * 270);
    }
    _toggleExpanded(event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable()) {
        return;
      }
      this._expanded = !this._expanded;
      this._render();
      requestAnimationFrame(() => {
        this.dispatchEvent(
          new CustomEvent("iron-resize", {
            bubbles: true,
            composed: true
          })
        );
      });
    }
    _adjustTarget(direction, event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable()) {
        return;
      }
      const target = this._target();
      if (!target) {
        return;
      }
      const delta = this._temperatureStep() * direction;
      let serviceData;
      if (target.type === "range") {
        const width = Math.max(this._temperatureStep(), target.high - target.low);
        let low = this._clampTemperature(target.low + delta);
        let high = this._clampTemperature(target.high + delta);
        const { min, max } = this._temperatureLimits();
        if (high - low < width) {
          if (direction > 0) {
            low = this._roundToStep(Math.max(min, high - width));
          } else {
            high = this._roundToStep(Math.min(max, low + width));
          }
        }
        this._pendingTarget = {
          type: "range",
          low,
          high
        };
        serviceData = {
          entity_id: this._config.entity,
          target_temp_low: low,
          target_temp_high: high
        };
      } else {
        const temperature = this._clampTemperature(
          target.temperature + delta
        );
        this._pendingTarget = {
          type: "single",
          temperature
        };
        serviceData = {
          entity_id: this._config.entity,
          temperature
        };
      }
      this._render();
      if (this._isHelperMode()) {
        this._hass.callService("input_number", "set_value", {
          entity_id: this._config.target_entity,
          value: this._pendingTarget.temperature
        });
        return;
      }
      this._hass.callService("climate", "set_temperature", serviceData);
    }
    _setMode(mode, event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable() || !this._hvacModes().includes(mode)) {
        return;
      }
      if (this._isHelperMode()) {
        if (mode === "off") {
          this._hass.callService("input_boolean", "turn_off", {
            entity_id: this._config.power_entity
          });
          return;
        }
        this._hass.callService("input_boolean", "turn_on", {
          entity_id: this._config.power_entity
        });
        this._hass.callService(
          "input_boolean",
          mode === "heat" ? "turn_on" : "turn_off",
          {
            entity_id: this._config.heat_mode_entity
          }
        );
        return;
      }
      this._hass.callService("climate", "set_hvac_mode", {
        entity_id: this._config.entity,
        hvac_mode: mode
      });
    }
    _toggleBoiler(event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable() || !this._config.boiler_entity) {
        return;
      }
      this._hass.callService("input_boolean", "toggle", {
        entity_id: this._config.boiler_entity
      });
    }
    _setPreset(preset, event) {
      event?.preventDefault();
      event?.stopPropagation();
      if (this._isUnavailable() || !this._presetModes().includes(preset)) {
        return;
      }
      this._hass.callService("climate", "set_preset_mode", {
        entity_id: this._config.entity,
        preset_mode: preset
      });
    }
    _escape(value) {
      return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
    }
    _render() {
      if (!this.shadowRoot || !this._config) {
        return;
      }
      const theme = resolveTheme(this._config, this._hass);
      const { style, mode: themeMode, density } = theme;
      const unavailable = this._isUnavailable();
      const hasSource = this._isHelperMode() ? Boolean(this._state(this._config.current_temperature_entity)) : Boolean(this._entity());
      const current = this._currentTemperature();
      const target = this._target();
      const humidity = this._humidity();
      const mode = this._hvacMode();
      const modes = this._hvacModes();
      const presets = this._presetModes();
      const activePreset = this._isHelperMode() ? "" : String(this._attributes().preset_mode || "");
      const boilerIsOn = this._boilerIsOn();
      const ecoPauseIsOn = this._ecoPauseIsOn();
      const name = this._displayName();
      const toneKey = this._tone();
      const short = (text) => String(text).replace("\xB0C", "\xB0");
      const targetText = short(this._formatTarget(target));
      const currentText = short(this._formatTemperature(current));
      const statusText = !hasSource ? "\u03A6\u03CC\u03C1\u03C4\u03C9\u03C3\u03B7\u2026" : unavailable ? "\u039C\u03B7 \u03B4\u03B9\u03B1\u03B8\u03AD\u03C3\u03B9\u03BC\u03BF" : ecoPauseIsOn ? `Eco Pause \xB7 \u03C3\u03C4\u03CC\u03C7\u03BF\u03C2 ${targetText}` : `${this._actionLabel()} \xB7 \u03C3\u03C4\u03CC\u03C7\u03BF\u03C2 ${targetText}`;
      const toneLetter = { heat: "o", "heat-idle": "o", cool: "b", "cool-idle": "b", dry: "p", fan: "t" }[toneKey] || "b";
      const tone = toneRgb(toneLetter, style, themeMode, theme);
      const isOn = Boolean(mode) && mode !== "off" && !unavailable;
      const autoIcon = { heat: "flame", "heat-idle": "flame", cool: "snow", "cool-idle": "snow", dry: "drop", fan: "fan" }[toneKey] || "thermo";
      const compact = density === "ultra-compact";
      const expanded = this._expanded && !compact;
      const dis = unavailable ? "disabled" : "";
      const e = (v) => this._escape(v);
      const facts = [];
      facts.push(["\u039A\u03B1\u03C4\u03AC\u03C3\u03C4\u03B1\u03C3\u03B7", this._actionLabel()]);
      if (this._config.show_humidity && humidity !== null) facts.push(["\u03A5\u03B3\u03C1\u03B1\u03C3\u03AF\u03B1", `${Math.round(humidity)}%`]);
      if (activePreset && !(this._config.show_presets && presets.length)) facts.push(["\u03A3\u03B5\u03BD\u03AC\u03C1\u03B9\u03BF", this._presetLabel(activePreset)]);
      if (this._config.boiler_entity) facts.push(["Boiler", boilerIsOn ? "\u0395\u03BD\u03B5\u03C1\u03B3\u03CC" : "\u0391\u03BD\u03B5\u03BD\u03B5\u03C1\u03B3\u03CC"]);
      if (this._config.eco_pause_entity) facts.push(["Eco Pause", ecoPauseIsOn ? "\u0395\u03BD\u03B5\u03C1\u03B3\u03CC" : "\u0391\u03BD\u03B5\u03BD\u03B5\u03C1\u03B3\u03CC"]);
      this.shadowRoot.innerHTML = `
      ${styleTag(theme, ".target{flex:1;min-width:0;height:44px;display:flex;align-items:center;justify-content:center;border-radius:var(--sp-btn-radius);background:rgba(var(--sp-tone),.08);font-size:17px;font-weight:800;color:var(--sp-text)}")}
      <div class="card ${isOn ? "on" : ""} ${unavailable ? "unavailable" : ""} ${expanded ? "open" : ""}"
        style="--sp-tone:${tone}" data-style="${style}" data-mode="${themeMode}" data-surface="${theme.surface}" data-density="${density}">
        <div class="row head" role="button" tabindex="${unavailable ? "-1" : "0"}" aria-expanded="${expanded}"
          aria-label="${expanded ? "\u039B\u03B9\u03B3\u03CC\u03C4\u03B5\u03C1\u03B1" : "\u03A0\u03B5\u03C1\u03B9\u03C3\u03C3\u03CC\u03C4\u03B5\u03C1\u03B1"}: ${e(name)}">
          <div class="tile">${iconHtml(this._config.icon, autoIcon, e)}</div>
          <div class="txt"><p class="name">${e(name)}</p><p class="state">${e(statusText)}</p></div>
          <p class="big">${e(currentText)}</p>
        </div>
        ${compact ? "" : `
          <div class="row" style="gap:8px">
            <button class="btn t-down" type="button" ${dis || (!target || !isOn ? "disabled" : "")} aria-label="\u039C\u03B5\u03AF\u03C9\u03C3\u03B7 \u03B8\u03B5\u03C1\u03BC\u03BF\u03BA\u03C1\u03B1\u03C3\u03AF\u03B1\u03C2">${svg("minus")}</button>
            <div class="target" aria-live="polite" aria-label="\u0395\u03C0\u03B9\u03B8\u03C5\u03BC\u03B7\u03C4\u03AE \u03B8\u03B5\u03C1\u03BC\u03BF\u03BA\u03C1\u03B1\u03C3\u03AF\u03B1 ${e(targetText)}">${e(targetText)}</div>
            <button class="btn t-up" type="button" ${dis || (!target || !isOn ? "disabled" : "")} aria-label="\u0391\u03CD\u03BE\u03B7\u03C3\u03B7 \u03B8\u03B5\u03C1\u03BC\u03BF\u03BA\u03C1\u03B1\u03C3\u03AF\u03B1\u03C2">${svg("plus")}</button>
          </div>
          ${modes.length ? `
            <div class="chips" role="group" aria-label="\u039B\u03B5\u03B9\u03C4\u03BF\u03C5\u03C1\u03B3\u03AF\u03B1">
              ${modes.map((m) => `<button class="btn chip mode-b ${m === mode ? "active" : ""}" type="button" data-mode="${e(m)}" ${dis}>${e(this._modeLabel(m))}</button>`).join("")}
            </div>` : ""}`}
        ${expanded ? `
          <div class="facts">${facts.map(([k, v]) => `<div class="fact"><span>${e(k)}</span><b>${e(v)}</b></div>`).join("")}</div>
          ${this._config.show_presets && presets.length ? `
            <div><p class="lb">\u03A3\u03B5\u03BD\u03AC\u03C1\u03B9\u03BF</p><div class="chips">
              ${presets.map((p) => `<button class="btn chip preset-b ${p === activePreset ? "active" : ""}" type="button" data-preset="${e(p)}" ${dis}>${e(this._presetLabel(p))}</button>`).join("")}
            </div></div>` : ""}
          ${this._config.show_boiler && this._config.boiler_entity ? `
            <div><p class="lb">\u0396\u03B5\u03C3\u03C4\u03CC \u03BD\u03B5\u03C1\u03CC</p>
              <button class="btn boiler-b ${boilerIsOn ? "active" : ""}" type="button" ${dis}>${boilerIsOn ? "Boiler \u03B5\u03BD\u03B5\u03C1\u03B3\u03CC" : "\u0395\u03BD\u03B5\u03C1\u03B3\u03BF\u03C0\u03BF\u03AF\u03B7\u03C3\u03B7 boiler"}</button>
            </div>` : ""}` : ""}
        <span class="ver">v${VERSION}</span>
      </div>`;
      const $ = (sel) => this.shadowRoot.querySelector(sel);
      const head = $(".head");
      head?.addEventListener("click", (event) => this._toggleExpanded(event));
      head?.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") this._toggleExpanded(event);
      });
      $(".t-down")?.addEventListener("click", (event) => this._adjustTarget(-1, event));
      $(".t-up")?.addEventListener("click", (event) => this._adjustTarget(1, event));
      $(".boiler-b")?.addEventListener("click", (event) => this._toggleBoiler(event));
      this.shadowRoot.querySelectorAll(".mode-b").forEach(
        (b) => b.addEventListener("click", (event) => this._setMode(b.dataset.mode, event))
      );
      this.shadowRoot.querySelectorAll(".preset-b").forEach(
        (b) => b.addEventListener("click", (event) => this._setPreset(b.dataset.preset, event))
      );
    }
  };

  // src/index.js
  var CARDS = [
    {
      type: "smart-pro-light-card",
      element: SmartProLightCard,
      name: "Smart Pro Light Card",
      description: "\u039A\u03AC\u03C1\u03C4\u03B1 \u03C6\u03C9\u03C4\u03B9\u03C3\u03BC\u03BF\u03CD \u03BC\u03B5 \u03B1\u03C5\u03C4\u03CC\u03BC\u03B1\u03C4\u03B7 \u03B1\u03BD\u03B1\u03B3\u03BD\u03CE\u03C1\u03B9\u03C3\u03B7 \u03B1\u03C0\u03BB\u03BF\u03CD ON/OFF \u03AE dimmer."
    },
    {
      type: "smart-pro-cover-card",
      element: SmartProCoverCard,
      name: "Smart Pro Cover Card",
      description: "\u039A\u03AC\u03C1\u03C4\u03B1 \u03C1\u03BF\u03BB\u03BF\u03CD \u03BC\u03B5 \u03B1\u03BD\u03AC\u03C0\u03C4\u03C5\u03BE\u03B7 \u03C7\u03B5\u03B9\u03C1\u03B9\u03C3\u03C4\u03B7\u03C1\u03AF\u03C9\u03BD \u03BA\u03B1\u03B9 \u03C0\u03C1\u03BF\u03B1\u03B9\u03C1\u03B5\u03C4\u03B9\u03BA\u03AE \u03B8\u03AD\u03C3\u03B7 0\u2013100%."
    },
    {
      type: "smart-pro-thermostat-card",
      element: SmartProThermostatCard,
      name: "Smart Pro Thermostat Card",
      description: "\u0398\u03B5\u03C1\u03BC\u03BF\u03C3\u03C4\u03AC\u03C4\u03B7\u03C2 \u03B3\u03B9\u03B1 climate.* \u03AE \u03B3\u03B9\u03B1 helpers."
    }
  ];
  for (const card of CARDS) {
    if (!customElements.get(card.type)) {
      customElements.define(card.type, card.element);
    }
  }
  window.customCards = window.customCards || [];
  for (const card of CARDS) {
    if (!window.customCards.some((c) => c.type === card.type)) {
      window.customCards.push({
        type: card.type,
        name: card.name,
        description: card.description,
        preview: true
      });
    }
  }
  var previous = window.SmartProCards || {};
  window.SmartProCards = {
    ...previous,
    version: VERSION,
    styles: STYLES,
    modes: MODES,
    densities: DENSITIES,
    surfaces: SURFACES_LIST,
    cards: CARDS.map((c) => c.type),
    defaults: previous.defaults || {},
    profile: {
      schema: PROFILE_SCHEMA,
      options: OPTIONS,
      accents: ACCENTS,
      presets: PRESETS,
      homeSections: HOME_SECTIONS,
      defaults: defaultProfile,
      normalize: normalizeProfile,
      applyPreset,
      toCardConfig: profileToCardConfig
    }
  };
  console.info(`%c Smart Pro Cards %c ${VERSION} `, "background:#1d5fc4;color:#fff;border-radius:3px 0 0 3px;padding:2px 4px", "background:#151b23;color:#e8edf3;border-radius:0 3px 3px 0;padding:2px 4px");
})();
