/*
 * Smart Pro Cards — θέματα εμφάνισης
 *
 * Κάθε κάρτα δέχεται:
 *   style: "modern" | "solid"         (προεπιλογή: modern)
 *   mode:  "auto" | "dark" | "light"  (προεπιλογή: auto = ακολουθεί το θέμα του Home Assistant)
 *
 * Το Modern Dark είναι η αρχική εμφάνιση των καρτών και δεν αλλάζει τίποτα.
 * Τα υπόλοιπα προσθέτουν ένα στρώμα CSS πάνω από την κάρτα.
 */

export const STYLES = ["modern", "solid"];
export const MODES = ["auto", "dark", "light"];

export const PALETTES = {
  modern: {
    dark: null,
    light: {
      bg: "#ffffff",
      border: "rgba(16, 36, 64, 0.10)",
      text: "#0f1f33",
      muted: "#5b6b80",
      chip: "#f1f5fa",
      chipBorder: "rgba(16, 36, 64, 0.08)",
      shadow: "0 8px 22px rgba(16, 36, 64, 0.08)",
      light: "#9a6700",
      cover: "#0a6f9c",
      heat: "#b25600",
      cool: "#0a6f9c",
    },
  },
  solid: {
    dark: {
      bg: "#151b23",
      border: "#2a3441",
      text: "#e8edf3",
      muted: "#9aa7b5",
      chip: "transparent",
      chipBorder: "#2a3441",
      shadow: "none",
      accent: "#3b8eea",
      radius: "10px",
      tileRadius: "8px",
    },
    light: {
      bg: "#f7f9fb",
      border: "#c3ccd8",
      text: "#111827",
      muted: "#4b5563",
      chip: "transparent",
      chipBorder: "#c3ccd8",
      shadow: "none",
      accent: "#1d5fc4",
      radius: "10px",
      tileRadius: "8px",
    },
  },
};

function rgba(hex, alpha) {
  const h = String(hex || "").replace("#", "");
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

const KINDS = {
  light: { prefix: "--sp-", active: ".card.is-on", accent: "var(--sp-accent)" },
  cover: { prefix: "--sp-cover-", active: ".card.is-active", accent: "var(--sp-cover-accent)" },
  climate: { prefix: "--sp-climate-", active: ".card.is-active", accent: "var(--sp-climate-tone)" },
};

const cache = new Map();

export function themeCss(kind, style, mode) {
  const key = `${kind}|${style}|${mode}`;
  if (cache.has(key)) return cache.get(key);

  const p = PALETTES[style]?.[mode];
  const k = KINDS[kind];
  if (!p || !k) {
    cache.set(key, "");
    return "";
  }

  const solid = style === "solid";
  const pre = k.prefix;
  const accent = solid ? p.accent : kind === "light" ? p.light : kind === "cover" ? p.cover : null;

  let vars = `${pre}bg:${p.bg};${pre}border:${p.border};${pre}text:${p.text};${pre}muted:${p.muted};`;
  if (kind === "climate") {
    vars += `${pre}heat:${solid ? p.accent : p.heat};${pre}cool:${solid ? p.accent : p.cool};${pre}neutral:${p.muted};`;
  } else {
    vars += `${pre}accent:${accent};${pre}accent-soft:${rgba(accent, 0.14)};`;
  }

  const A = k.active;
  const buttons = ".quick-action,.control,.temperature-button,.mode-button,.preset-button";

  let css = `
:host{${vars}}
.card{box-shadow:${p.shadow} !important;}
.icon-tile,${buttons},.fact{background:${p.chip} !important;border-color:${p.chipBorder} !important;}
${buttons}{color:${p.text} !important;}
.version{color:${p.muted} !important;}
${A} .state,${A} .status{color:${k.accent} !important;}
.control.active,.mode-button.active,.preset-button.active{color:${k.accent} !important;border-color:${k.accent} !important;}
`;

  if (!solid && kind !== "climate") {
    css += `
${A}{border-color:${rgba(accent, 0.45)} !important;}
${A} .icon-tile{background:${rgba(accent, 0.14)} !important;border-color:${rgba(accent, 0.42)} !important;color:${accent} !important;box-shadow:none !important;}
`;
  }

  if (solid) {
    css += `
.card{border-radius:${p.radius} !important;background:${p.bg} !important;}
${A}{background:${p.bg} !important;border-color:${k.accent} !important;box-shadow:none !important;}
.icon-tile{border-radius:${p.tileRadius} !important;box-shadow:none !important;}
${A} .icon-tile{background:${k.accent} !important;border-color:${k.accent} !important;color:#ffffff !important;}
.icon-tile::after{box-shadow:none !important;}
${buttons}{border-radius:8px !important;box-shadow:none !important;}
`;
  }

  cache.set(key, css);
  return css;
}

function defaults() {
  return (typeof window !== "undefined" && window.SmartProCards && window.SmartProCards.defaults) || {};
}

export function resolveTheme(config, hass) {
  const d = defaults();
  const style = STYLES.includes(config?.style) ? config.style : STYLES.includes(d.style) ? d.style : "modern";
  let mode = MODES.includes(config?.mode) ? config.mode : MODES.includes(d.mode) ? d.mode : "auto";
  if (mode === "auto") {
    mode = hass?.themes?.darkMode === false ? "light" : "dark";
  }
  return { style, mode };
}

/**
 * Τυλίγει μια κάρτα ώστε μετά από κάθε σχεδίαση να εφαρμόζεται το θέμα.
 */
export function themed(Base, kind) {
  return class extends Base {
    setConfig(config) {
      this._spThemeConfig = { style: config?.style, mode: config?.mode };
      super.setConfig(config);
    }

    _render() {
      super._render();
      this._spApplyTheme();
    }

    _spApplyTheme() {
      const root = this.shadowRoot;
      if (!root) return;

      const { style, mode } = resolveTheme(this._spThemeConfig, this._hass);
      const css = themeCss(kind, style, mode);

      let el = root.querySelector("style[data-sp-theme]");
      if (!el) {
        el = document.createElement("style");
        el.setAttribute("data-sp-theme", "");
        root.appendChild(el);
      }
      if (el.textContent !== css) el.textContent = css;

      this.setAttribute("data-sp-style", style);
      this.setAttribute("data-sp-mode", mode);
    }
  };
}
