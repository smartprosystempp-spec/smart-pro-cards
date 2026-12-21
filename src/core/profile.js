/*
 * Smart Pro Cards — προφίλ πελάτη
 *
 * Ένα προφίλ κρατά όλες τις επιλογές του Εργαστηρίου εμφάνισης για έναν πελάτη.
 * Το διαβάζουν το Design Studio (προεπισκόπηση) και οι κάρτες στο Home Assistant.
 *
 *   {
 *     schema: 1,                 // έκδοση δομής· ανεβαίνει μόνο όταν αλλάζει νόημα πεδίου
 *     preset: "smart-pro",       // από ποιο έτοιμο θέμα ξεκίνησε (πληροφοριακό)
 *     appearance: { ... },       // πώς φαίνονται οι κάρτες
 *     functions:  { ... },       // τι εμφανίζεται και πώς πλοηγείται ο πελάτης
 *     layout:     { ... },       // διάταξη καρτών — κρατημένη θέση, θα οριστεί αργότερα
 *     extensions: { ... }        // ελεύθερος χώρος για μελλοντικές επιλογές
 *   }
 *
 * Κανόνες συμβατότητας:
 *   - Πεδίο που λείπει παίρνει την προεπιλογή.
 *   - Άγνωστη τιμή αντικαθίσταται από την προεπιλογή (δεν «σπάει» ποτέ το dashboard).
 *   - Άγνωστα πεδία μέσα στο layout και στο extensions διατηρούνται όπως είναι.
 *   - Παλαιότερες εκδόσεις σχήματος μεταφέρονται στη νεότερη από τη migrateProfile().
 */

export const PROFILE_SCHEMA = 1;

export const ACCENTS = {
  cyan: { name: "Smart Pro Κυανό", night: "73,215,255", light: "0,132,184" },
  ocean: { name: "Ωκεανός", night: "108,150,255", light: "44,92,214" },
  emerald: { name: "Σμαραγδί", night: "61,220,151", light: "22,150,96" },
  amber: { name: "Κεχριμπαρί", night: "255,184,64", light: "190,124,0" },
  violet: { name: "Μωβ", night: "180,156,255", light: "116,84,214" },
  coral: { name: "Κοραλί", night: "255,128,110", light: "208,70,54" },
  rose: { name: "Ρόδινο", night: "255,122,182", light: "196,46,120" },
  graphite: { name: "Γραφίτης", night: "200,210,225", light: "70,82,100" },
};

/* Επιτρεπτές τιμές κάθε πεδίου· η πρώτη είναι η προεπιλογή. */
export const OPTIONS = {
  appearance: {
    style: ["modern", "solid"],
    mode: ["auto", "night", "graphite", "light"],
    surface: ["solid", "soft-glass", "glass"],
    accent: Object.keys(ACCENTS),
    coloring: ["category", "single"],
    intensity: ["strong", "mild"],
    corners: ["soft", "round", "square"],
    iconShape: ["tile", "circle", "bare"],
    border: ["on", "off"],
  },
  functions: {
    topbar: ["full", "compact", "none"],
    navigation: ["bottom", "left", "folders"],
    density: ["comfortable", "compact", "ultra-compact"],
    columns: [3, 2, 4],
  },
};

export const HOME_SECTIONS = ["greeting", "timeWeather", "summary", "favorites", "scenes", "alerts"];

const LAYOUT_DEFAULT = { schema: 1, mode: "auto", pages: [] };

export function defaultProfile() {
  const pick = (group) => Object.fromEntries(Object.entries(OPTIONS[group]).map(([k, v]) => [k, v[0]]));
  return {
    schema: PROFILE_SCHEMA,
    preset: "smart-pro",
    appearance: pick("appearance"),
    functions: {
      ...pick("functions"),
      ownerName: "",
      home: Object.fromEntries(HOME_SECTIONS.map((k) => [k, true])),
    },
    layout: structuredCloneSafe(LAYOUT_DEFAULT),
    extensions: {},
  };
}

/* Έτοιμα θέματα του Εργαστηρίου. Καθορίζουν μόνο την εμφάνιση. */
export const PRESETS = {
  "smart-pro": { name: "Smart Pro", mode: "night", accent: "cyan", coloring: "category", intensity: "strong", corners: "soft", iconShape: "tile", border: "on" },
  carbon: { name: "Carbon", mode: "night", accent: "graphite", coloring: "single", intensity: "mild", corners: "square", iconShape: "tile", border: "off" },
  arctic: { name: "Arctic", mode: "light", accent: "ocean", coloring: "single", intensity: "mild", corners: "round", iconShape: "circle", border: "off" },
  "warm-home": { name: "Warm Home", mode: "light", accent: "amber", coloring: "single", intensity: "strong", corners: "round", iconShape: "circle", border: "on" },
  forest: { name: "Forest", mode: "night", accent: "emerald", coloring: "single", intensity: "strong", corners: "soft", iconShape: "circle", border: "on" },
  lavender: { name: "Lavender", mode: "light", accent: "violet", coloring: "single", intensity: "strong", corners: "soft", iconShape: "tile", border: "on" },
  sunset: { name: "Sunset", mode: "night", accent: "coral", coloring: "single", intensity: "strong", corners: "round", iconShape: "tile", border: "off" },
  blossom: { name: "Blossom", mode: "light", accent: "rose", coloring: "category", intensity: "mild", corners: "round", iconShape: "bare", border: "on" },
};

export function applyPreset(profile, presetId) {
  const preset = PRESETS[presetId];
  const base = normalizeProfile(profile);
  if (!preset) return base;
  const { name, ...values } = preset;
  return normalizeProfile({ ...base, preset: presetId, appearance: { ...base.appearance, ...values } });
}

/* Μεταφορά παλαιότερων εκδόσεων. Σήμερα υπάρχει μόνο η 1· εδώ θα μπαίνουν τα επόμενα βήματα. */
export function migrateProfile(raw) {
  const p = isObject(raw) ? { ...raw } : {};
  let schema = Number.isInteger(p.schema) ? p.schema : 1;
  // Παράδειγμα μελλοντικού βήματος:
  // if (schema === 1) { ...μετατροπή...; schema = 2; }
  p.schema = Math.min(schema, PROFILE_SCHEMA);
  return p;
}

export function normalizeProfile(raw) {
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
      home: Object.fromEntries(HOME_SECTIONS.map((k) => [k, typeof home[k] === "boolean" ? home[k] : true])),
    },
    layout: isObject(src.layout) ? { ...structuredCloneSafe(LAYOUT_DEFAULT), ...structuredCloneSafe(src.layout) } : structuredCloneSafe(LAYOUT_DEFAULT),
    extensions: isObject(src.extensions) ? structuredCloneSafe(src.extensions) : {},
  };
}

/* Οι ρυθμίσεις που περνούν σε κάθε κάρτα. Όσες δεν υποστηρίζει ακόμα η κάρτα απλώς αγνοούνται. */
export function profileToCardConfig(profile) {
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
    border: a.border,
  };
}

function isObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function structuredCloneSafe(v) {
  return JSON.parse(JSON.stringify(v));
}
