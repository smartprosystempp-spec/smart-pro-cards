import assert from "node:assert/strict";
import { defaultProfile, normalizeProfile, applyPreset, profileToCardConfig, PRESETS, OPTIONS, PROFILE_SCHEMA } from "../src/core/profile.js";
import { readFileSync } from "node:fs";

let n = 0;
const t = (name, fn) => { fn(); n++; console.log("  ✓", name); };
console.log("profile");

t("η προεπιλογή είναι έγκυρη και σταθερή", () => {
  const d = defaultProfile();
  assert.equal(d.schema, PROFILE_SCHEMA);
  assert.deepEqual(normalizeProfile(d), d);
  assert.equal(d.functions.columns, 3);
  assert.equal(d.functions.home.alerts, true);
});

t("κενό ή χαλασμένο προφίλ δίνει την προεπιλογή", () => {
  for (const bad of [undefined, null, 42, "x", [], {}]) assert.deepEqual(normalizeProfile(bad), defaultProfile());
});

t("άγνωστες τιμές γυρίζουν στην προεπιλογή, οι σωστές μένουν", () => {
  const p = normalizeProfile({ appearance: { accent: "neon", corners: "round", mode: "dark" }, functions: { columns: "4", topbar: "huge", home: { scenes: false, alerts: "no" } } });
  assert.equal(p.appearance.accent, "cyan");
  assert.equal(p.appearance.corners, "round");
  assert.equal(p.appearance.mode, "night");
  assert.equal(p.functions.columns, 4);
  assert.equal(p.functions.topbar, "full");
  assert.equal(p.functions.home.scenes, false);
  assert.equal(p.functions.home.alerts, true);
});

t("διάταξη και επεκτάσεις διατηρούνται (μελλοντικά πεδία)", () => {
  const p = normalizeProfile({ layout: { pages: [{ id: "home", cards: ["a"] }], futureKey: 1 }, extensions: { wallTablet: { clock: true } } });
  assert.deepEqual(p.layout.pages, [{ id: "home", cards: ["a"] }]);
  assert.equal(p.layout.futureKey, 1);
  assert.equal(p.layout.schema, 1);
  assert.deepEqual(p.extensions, { wallTablet: { clock: true } });
});

t("τα έτοιμα θέματα εφαρμόζονται και έχουν μόνο έγκυρες τιμές", () => {
  for (const id of Object.keys(PRESETS)) {
    const p = applyPreset(defaultProfile(), id);
    assert.equal(p.preset, id);
    const { name, ...vals } = PRESETS[id];
    for (const [k, v] of Object.entries(vals)) {
      assert.ok(OPTIONS.appearance[k].includes(v), id + "." + k);
      assert.equal(p.appearance[k], v);
    }
  }
  const keep = applyPreset({ functions: { columns: 2 } }, "carbon");
  assert.equal(keep.functions.columns, 2);
});

t("το παράδειγμα examples/profile.json είναι έγκυρο", () => {
  const ex = JSON.parse(readFileSync(new URL("../examples/profile.json", import.meta.url)));
  assert.deepEqual(normalizeProfile(ex), ex);
});

t("μετατροπή σε ρυθμίσεις κάρτας", () => {
  const c = profileToCardConfig(applyPreset({}, "arctic"));
  assert.equal(c.mode, "light");
  assert.equal(c.accent, "ocean");
  assert.equal(c.icon_shape, "circle");
  assert.equal(c.style, "modern");
});

console.log(`profile: ${n} PASS`);
