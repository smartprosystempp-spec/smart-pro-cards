/*
 * Smart Pro Cards — έλεγχος αναγνωσιμότητας (WCAG AA, 4.5:1) για κάθε θέμα.
 * Η ιδέα και η μέθοδος προέρχονται από το tests/theme-contract.cjs του Νοεμβρίου 2026.
 */
import assert from "node:assert/strict";
import { tokens, toneRgb, lookCss } from "../src/core/theme.js";
import { ACCENTS } from "../src/core/profile.js";

const lum = (rgb) => {
  const c = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((u, v) => v - u);
  return (x + 0.05) / (y + 0.05);
};
const read = (css, name) => css.match(new RegExp(`--sp-${name}:(#[0-9a-f]{6})`, "i"))?.[1];

let count = 0;
for (const style of ["modern", "solid"]) {
  for (const mode of ["night", "graphite", "light"]) {
    const css = tokens(style, mode, "solid");
    const surface = hex(read(css, "surface-solid"));
    const text = hex(read(css, "text"));
    const muted = hex(read(css, "muted"));
    assert(ratio(surface, text) >= 4.5, `${style}/${mode}: χαμηλή αντίθεση κειμένου`);
    assert(ratio(surface, muted) >= 4.5, `${style}/${mode}: χαμηλή αντίθεση δευτερεύοντος κειμένου`);
    for (const tone of style === "solid" ? ["b", "r"] : ["y", "b", "o", "g", "p", "t", "r"]) {
      const t = toneRgb(tone, style, mode).split(",").map(Number);
      assert(ratio(surface, t) >= 3, `${style}/${mode}: τόνος ${tone} δυσδιάκριτος`);
    }
    count += 1;
  }
}
let accents = 0;
for (const style of ["modern", "solid"]) {
  for (const mode of ["night", "graphite", "light"]) {
    const surface = hex(read(tokens(style, mode, "solid"), "surface-solid"));
    for (const accent of Object.keys(ACCENTS)) {
      const look = { accent, coloring: "single" };
      const a = toneRgb("y", style, mode, look).split(",").map(Number);
      assert(ratio(surface, a) >= 3, `${style}/${mode}: χρώμα ${accent} δυσδιάκριτο (${ratio(surface, a).toFixed(2)})`);
      if (style === "solid") {
        const fg = lookCss({ style, mode, accent }).match(/--sp-tile-fg:(#[0-9a-f]{6})/i)[1];
        assert(ratio(a, hex(fg)) >= 3, `${style}/${mode}: εικονίδιο πάνω σε ${accent} δυσδιάκριτο`);
      }
      accents += 1;
    }
  }
}
console.log(`PASS: χρώματα έμφασης σε ${accents} συνδυασμούς`);
console.log(`PASS: αναγνωσιμότητα σε ${count} συνδυασμούς στυλ/χρωμάτων`);
