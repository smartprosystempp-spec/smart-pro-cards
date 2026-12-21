/* Smart Pro Cards — light card (μεταφορά από 0.1.0-alpha.10) */
import { VERSION } from "../core/version.js";
import { resolveTheme, toneRgb, iconHtml, styleTag } from "../core/theme.js";

export class SmartProLightCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._lastBrightnessPct = 1;
  }

  setConfig(config) {
    if (!config?.entity) {
      throw new Error("Η Smart Pro Light Card χρειάζεται entity.");
    }

    const domain = this._domain(config.entity);
    if (!["light", "switch"].includes(domain)) {
      throw new Error(
        "Η Smart Pro Light Card υποστηρίζει οντότητες light.* και switch.*."
      );
    }

    this._config = {
      name: "",
      icon: "",
      density: "compact",
      ...config,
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
    return (
      this._config?.name ||
      entity?.attributes?.friendly_name ||
      this._config?.entity ||
      "Φωτισμός"
    );
  }

  _isUnavailable(entity) {
    return !entity || ["unavailable", "unknown"].includes(entity.state);
  }

  _isDimmable(entity) {
    if (!entity || this._domain(this._config?.entity) !== "light") {
      return false;
    }

    const modes = Array.isArray(entity.attributes?.supported_color_modes)
      ? entity.attributes.supported_color_modes
      : [];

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
      const pct = Math.round((brightness / 255) * 100);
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
      entity_id: this._config.entity,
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
      brightness_pct: brightnessPct,
    });
  }

  _escape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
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
    const stateLabel = !entity
      ? "Δεν βρέθηκε"
      : unavailable
        ? "Μη διαθέσιμο"
        : isOn
          ? dimmable ? `Αναμμένο · ${pct}%` : "Αναμμένο"
          : "Σβηστό";
    const tone = toneRgb("y", style, mode, theme);
    const showSlider = dimmable && density !== "ultra-compact";

    this.shadowRoot.innerHTML = `
      ${styleTag(theme)}
      <div class="card ${isOn ? "on" : ""} ${unavailable ? "unavailable" : ""}"
        style="--sp-tone:${tone}" data-style="${style}" data-mode="${mode}" data-surface="${theme.surface}" data-density="${density}"
        role="button" tabindex="${unavailable ? "-1" : "0"}" aria-pressed="${isOn}"
        aria-label="${isOn ? "Σβήσιμο" : "Άναμμα"}: ${this._escape(name)}">
        <div class="row">
          <div class="tile">${iconHtml(this._config.icon, "bulb", (v) => this._escape(v))}</div>
          <div class="txt"><p class="name">${this._escape(name)}</p><p class="state">${this._escape(stateLabel)}</p></div>
          <button class="sw ${isOn ? "on" : ""}" type="button" tabindex="-1" aria-hidden="true" ${unavailable ? "disabled" : ""}></button>
        </div>
        ${showSlider ? `
          <div class="slider">
            <input class="range" type="range" min="1" max="100" step="1" value="${pct}" style="--p:${pct}%"
              ${unavailable ? "disabled" : ""} aria-label="Φωτεινότητα ${this._escape(name)}">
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
      for (const name of ["click", "pointerdown", "mousedown", "touchstart", "keydown"]) {
        slider.addEventListener(name, (event) => event.stopPropagation(), { passive: true });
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

}
