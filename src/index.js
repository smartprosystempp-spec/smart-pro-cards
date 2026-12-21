/*
 * Smart Pro Cards
 * Οικογένεια καρτών Home Assistant της Smart Pro.
 *
 * Πηγαίος κώδικας: src/  ·  Τελικό αρχείο: dist/smart-pro-cards.js
 */
import { VERSION } from "./core/version.js";
import { STYLES, MODES, DENSITIES, SURFACES_LIST } from "./core/theme.js";
import * as profile from "./core/profile.js";
import { SmartProLightCard } from "./cards/light.js";
import { SmartProCoverCard } from "./cards/cover.js";
import { SmartProThermostatCard } from "./cards/thermostat.js";

const CARDS = [
  {
    type: "smart-pro-light-card",
    element: SmartProLightCard,
    name: "Smart Pro Light Card",
    description: "Κάρτα φωτισμού με αυτόματη αναγνώριση απλού ON/OFF ή dimmer.",
  },
  {
    type: "smart-pro-cover-card",
    element: SmartProCoverCard,
    name: "Smart Pro Cover Card",
    description: "Κάρτα ρολού με ανάπτυξη χειριστηρίων και προαιρετική θέση 0–100%.",
  },
  {
    type: "smart-pro-thermostat-card",
    element: SmartProThermostatCard,
    name: "Smart Pro Thermostat Card",
    description: "Θερμοστάτης για climate.* ή για helpers.",
  },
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
      preview: true,
    });
  }
}

const previous = window.SmartProCards || {};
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
    schema: profile.PROFILE_SCHEMA,
    options: profile.OPTIONS,
    accents: profile.ACCENTS,
    presets: profile.PRESETS,
    homeSections: profile.HOME_SECTIONS,
    defaults: profile.defaultProfile,
    normalize: profile.normalizeProfile,
    applyPreset: profile.applyPreset,
    toCardConfig: profile.profileToCardConfig,
  },
};

console.info(`%c Smart Pro Cards %c ${VERSION} `, "background:#1d5fc4;color:#fff;border-radius:3px 0 0 3px;padding:2px 4px", "background:#151b23;color:#e8edf3;border-radius:0 3px 3px 0;padding:2px 4px");
