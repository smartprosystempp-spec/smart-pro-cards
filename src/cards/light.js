/* Smart Pro Cards — light card (μεταφορά από 0.1.0-alpha.10) */
import { VERSION } from "../core/version.js";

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
      icon: "💡",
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

    const entity = this._entity();
    const unavailable = this._isUnavailable(entity);
    const isOn = entity?.state === "on";
    const dimmable = this._isDimmable(entity);
    const brightnessPct = this._brightnessPct(entity);
    const name = this._displayName(entity);

    const stateLabel = !entity
      ? "Φόρτωση…"
      : unavailable
        ? "Μη διαθέσιμο"
        : isOn
          ? dimmable
            ? `Αναμμένο · ${brightnessPct}%`
            : "Αναμμένο"
          : dimmable
            ? `Σβηστό · ${brightnessPct}%`
            : "Σβηστό";

    const density = ["comfortable", "compact", "ultra-compact"].includes(
      this._config.density
    )
      ? this._config.density
      : "compact";

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --sp-bg: rgba(13, 25, 48, 0.90);
          --sp-border: rgba(144, 176, 220, 0.18);
          --sp-text: #f7fbff;
          --sp-muted: #91a2b9;
          --sp-accent: #ffd64d;
          --sp-accent-soft: rgba(255, 214, 77, 0.17);

          display: block;
          font-family:
            Inter,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
        }

        .card {
          position: relative;
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          align-items: center;
          gap: 12px;
          min-height: 68px;
          padding: 12px 14px;
          overflow: hidden;
          border: 1px solid var(--sp-border);
          border-radius: 18px;
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.035),
              transparent 45%
            ),
            var(--sp-bg);
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.26);
          color: var(--sp-text);
          cursor: pointer;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
          transition:
            transform 140ms ease,
            border-color 140ms ease,
            background 140ms ease,
            box-shadow 140ms ease;
        }

        .card.has-slider {
          grid-template-rows: auto auto;
          min-height: 96px;
        }

        .card[data-density="comfortable"] {
          min-height: 92px;
          padding: 18px;
          gap: 15px;
        }

        .card[data-density="comfortable"].has-slider {
          min-height: 124px;
        }

        .card[data-density="ultra-compact"] {
          min-height: 54px;
          padding: 8px 10px;
          gap: 9px;
          border-radius: 14px;
        }

        .card[data-density="ultra-compact"].has-slider {
          min-height: 78px;
        }

        .card:hover:not(.is-unavailable) {
          transform: translateY(-1px);
          border-color: rgba(144, 176, 220, 0.32);
        }

        .card:active:not(.is-unavailable) {
          transform: scale(0.992);
        }

        .card:focus-visible {
          outline: 2px solid #49d7ff;
          outline-offset: 2px;
        }

        .card.is-on {
          border-color: rgba(255, 214, 77, 0.38);
          background:
            radial-gradient(
              circle at 12% 25%,
              var(--sp-accent-soft),
              transparent 38%
            ),
            var(--sp-bg);
        }

        .card.is-unavailable {
          cursor: not-allowed;
          opacity: 0.58;
        }

        .icon-tile {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.055);
          color: var(--sp-muted);
          transition:
            background 140ms ease,
            border-color 140ms ease,
            color 140ms ease,
            box-shadow 140ms ease;
        }

        .card[data-density="comfortable"] .icon-tile {
          width: 56px;
          height: 56px;
          border-radius: 17px;
        }

        .card[data-density="ultra-compact"] .icon-tile {
          width: 38px;
          height: 38px;
          border-radius: 12px;
        }

        .card.is-on .icon-tile {
          border-color: rgba(255, 214, 77, 0.42);
          background: var(--sp-accent-soft);
          color: var(--sp-accent);
          box-shadow: 0 0 24px rgba(255, 214, 77, 0.16);
        }

        .icon {
          font-size: 23px;
          line-height: 1;
        }

        .card[data-density="comfortable"] .icon {
          font-size: 28px;
        }

        .card[data-density="ultra-compact"] .icon {
          font-size: 19px;
        }

        .content {
          min-width: 0;
          padding-right: 8px;
        }

        .name {
          overflow: hidden;
          color: var(--sp-text);
          font-size: 14px;
          font-weight: 760;
          line-height: 1.25;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .card[data-density="comfortable"] .name {
          font-size: 16px;
        }

        .card[data-density="ultra-compact"] .name {
          font-size: 12px;
        }

        .state {
          margin-top: 4px;
          color: var(--sp-muted);
          font-size: 11px;
          font-weight: 650;
          line-height: 1.2;
        }

        .card.is-on .state {
          color: #ffe88b;
        }

        .card[data-density="ultra-compact"] .state {
          margin-top: 2px;
          font-size: 10px;
        }

        .slider-row {
          grid-column: 1 / -1;
          display: grid;
          grid-template-columns: minmax(0, 1fr) 42px;
          align-items: center;
          gap: 10px;
          padding: 2px 2px 0;
          cursor: default;
        }

        .slider {
          width: 100%;
          height: 18px;
          margin: 0;
          accent-color: var(--sp-accent);
          cursor: pointer;
        }

        .slider:focus-visible {
          outline: 2px solid #49d7ff;
          outline-offset: 3px;
          border-radius: 999px;
        }

        .percent {
          color: var(--sp-text);
          font-size: 11px;
          font-weight: 750;
          text-align: right;
          font-variant-numeric: tabular-nums;
        }

        .card[data-density="ultra-compact"] .slider-row {
          grid-template-columns: minmax(0, 1fr) 36px;
          gap: 7px;
        }

        .card[data-density="ultra-compact"] .percent {
          font-size: 10px;
        }

        .version {
          position: absolute;
          right: 9px;
          bottom: 3px;
          color: rgba(145, 162, 185, 0.32);
          font-size: 8px;
          pointer-events: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .card,
          .icon-tile {
            transition: none;
          }
        }
      </style>

      <article
        class="card ${isOn ? "is-on" : ""} ${unavailable ? "is-unavailable" : ""} ${dimmable ? "has-slider" : ""}"
        data-density="${density}"
        role="button"
        tabindex="${unavailable ? "-1" : "0"}"
        aria-disabled="${unavailable ? "true" : "false"}"
        aria-label="${isOn ? "Σβήσιμο" : "Άναμμα"}: ${this._escape(name)}"
      >
        <div class="icon-tile" aria-hidden="true">
          <span class="icon">${this._escape(this._config.icon)}</span>
        </div>

        <div class="content">
          <div class="name">${this._escape(name)}</div>
          <div class="state">${this._escape(stateLabel)}</div>
        </div>

        ${
          dimmable
            ? `
              <div class="slider-row">
                <input
                  class="slider"
                  type="range"
                  min="1"
                  max="100"
                  step="1"
                  value="${brightnessPct}"
                  aria-label="Φωτεινότητα ${this._escape(name)}"
                  ${unavailable ? "disabled" : ""}
                />
                <span class="percent">${brightnessPct}%</span>
              </div>
            `
            : ""
        }

        <span class="version">v${VERSION}</span>
      </article>
    `;

    const card = this.shadowRoot.querySelector(".card");
    const slider = this.shadowRoot.querySelector(".slider");
    const percent = this.shadowRoot.querySelector(".percent");

    card?.addEventListener("click", (event) => {
      this._toggle(event);
    });

    card?.addEventListener("keydown", (event) => {
      if (event.target === slider) {
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        this._toggle(event);
      }
    });

    if (slider) {
      for (const eventName of [
        "click",
        "pointerdown",
        "pointerup",
        "mousedown",
        "mouseup",
        "touchstart",
        "touchend",
      ]) {
        slider.addEventListener(eventName, (event) => {
          event.stopPropagation();
        });
      }

      slider.addEventListener("input", (event) => {
        event.stopPropagation();
        const value = Math.round(Number(event.target.value) || 1);
        this._lastBrightnessPct = value;

        if (percent) {
          percent.textContent = `${value}%`;
        }
      });

      slider.addEventListener("change", (event) => {
        event.stopPropagation();
        this._setBrightness(event.target.value);
      });
    }
  }
}
