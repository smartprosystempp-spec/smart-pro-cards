/* Smart Pro Cards — thermostat card (μεταφορά από 0.1.0-alpha.10) */
import { VERSION } from "../core/version.js";

export class SmartProThermostatCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._expanded = false;
    this._pendingTarget = null;
  }

  setConfig(config) {
    const hasClimateEntity =
      typeof config?.entity === "string" &&
      config.entity.startsWith("climate.");

    const hasHelperAdapter =
      typeof config?.power_entity === "string" &&
      typeof config?.heat_mode_entity === "string" &&
      typeof config?.target_entity === "string" &&
      typeof config?.current_temperature_entity === "string";

    if (!hasClimateEntity && !hasHelperAdapter) {
      throw new Error(
        "Η Smart Pro Thermostat Card χρειάζεται entity: climate.* ή power_entity, heat_mode_entity, target_entity και current_temperature_entity."
      );
    }

    this._config = {
      name: "",
      icon: "mdi:thermostat",
      density: "compact",
      show_humidity: true,
      show_presets: true,
      show_boiler: true,
      ...config,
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
    return this._config?.entity
      ? this._state(this._config.entity)
      : null;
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
        this._config.current_temperature_entity,
      ];

      return requiredEntities.some((entityId) => {
        const entity = this._state(entityId);
        return (
          !entity ||
          ["unavailable", "unknown"].includes(entity.state)
        );
      });
    }

    const entity = this._entity();

    return (
      !entity ||
      ["unavailable", "unknown"].includes(entity.state)
    );
  }

  _unit() {
    if (this._isHelperMode()) {
      return (
        this._config.temperature_unit ||
        this._state(this._config.current_temperature_entity)
          ?.attributes?.unit_of_measurement ||
        this._hass?.config?.unit_system?.temperature ||
        "°C"
      );
    }

    return (
      this._attributes().temperature_unit ||
      this._hass?.config?.unit_system?.temperature ||
      "°C"
    );
  }

  _temperatureStep() {
    if (this._isHelperMode()) {
      const helperStep =
        this._number(this._config.temperature_step) ??
        this._number(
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

    return this._unit() === "°F" ? 1 : 0.5;
  }

  _temperatureLimits() {
    const unit = this._unit();
    const fallbackMin = unit === "°F" ? 45 : 7;
    const fallbackMax = unit === "°F" ? 95 : 35;

    if (this._isHelperMode()) {
      const attributes =
        this._state(this._config.target_entity)?.attributes || {};

      return {
        min:
          this._number(this._config.min_temp) ??
          this._number(attributes.min) ??
          fallbackMin,
        max:
          this._number(this._config.max_temp) ??
          this._number(attributes.max) ??
          fallbackMax,
      };
    }

    return {
      min: this._number(this._attributes().min_temp) ?? fallbackMin,
      max: this._number(this._attributes().max_temp) ?? fallbackMax,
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
      const temperature = this._number(
        this._state(this._config.target_entity)?.state
      );

      return temperature === null
        ? null
        : {
            type: "single",
            temperature,
          };
    }

    const attributes = this._attributes();
    const low = this._number(attributes.target_temp_low);
    const high = this._number(attributes.target_temp_high);

    if (low !== null && high !== null) {
      return {
        type: "range",
        low,
        high,
      };
    }

    const temperature = this._number(attributes.temperature);

    if (temperature !== null) {
      return {
        type: "single",
        temperature,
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

    if (
      actual.type === "single" &&
      Math.abs(actual.temperature - this._pendingTarget.temperature) <= tolerance
    ) {
      this._pendingTarget = null;
    }

    if (
      actual.type === "range" &&
      Math.abs(actual.low - this._pendingTarget.low) <= tolerance &&
      Math.abs(actual.high - this._pendingTarget.high) <= tolerance
    ) {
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
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
      return "—";
    }

    const step = this._temperatureStep();
    const decimals =
      step < 1 || Math.abs(Number(value) % 1) > 0.001 ? 1 : 0;
    const formatted = Number(value).toFixed(decimals);

    return includeUnit ? `${formatted}${this._unit()}` : formatted;
  }

  _formatTarget(target = this._target()) {
    if (!target) {
      return "—";
    }

    if (target.type === "range") {
      return `${this._formatTemperature(target.low, false)}–${this._formatTemperature(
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

      return this._helperBoolean(this._config.heat_mode_entity)
        ? "heat"
        : "cool";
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

      if (
        this._config.eco_pause_entity &&
        this._helperBoolean(this._config.eco_pause_entity)
      ) {
        return "idle";
      }

      const current = this._currentTemperature();
      const target = this._targetCenter();

      if (current === null || target === null) {
        return "idle";
      }

      const deadband =
        this._number(this._config.deadband) ??
        Math.max(0.1, this._temperatureStep() / 2);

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
      off: "Κλειστό",
      heat: "Θέρμανση",
      cool: "Ψύξη",
      heat_cool: "Auto H/C",
      auto: "Αυτόματο",
      dry: "Αφύγρανση",
      fan_only: "Ανεμιστήρας",
    };

    return labels[mode] || String(mode || "Άγνωστο");
  }

  _presetLabel(preset) {
    const labels = {
      none: "Κανονικό",
      home: "Σπίτι",
      away: "Απουσία",
      eco: "Eco",
      comfort: "Comfort",
      sleep: "Ύπνος",
      activity: "Δραστηριότητα",
      boost: "Boost",
    };

    return labels[preset] || String(preset);
  }

  _actionLabel() {
    const action = this._hvacAction();
    const labels = {
      heating: "Θερμαίνει",
      cooling: "Ψύχει",
      drying: "Αφυγραίνει",
      fan: "Αερισμός",
      idle: "Σε αναμονή",
      off: "Κλειστό",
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
    const helperFriendlyName = this._isHelperMode()
      ? this._state(this._config.current_temperature_entity)
          ?.attributes?.friendly_name
      : "";

    return (
      this._config?.name ||
      this._attributes().friendly_name ||
      helperFriendlyName ||
      "Θερμοστάτης"
    );
  }

  _humidity() {
    if (this._isHelperMode()) {
      return this._number(
        this._state(this._config.humidity_entity)?.state
      );
    }

    return (
      this._number(this._attributes().current_humidity) ??
      this._number(this._attributes().humidity)
    );
  }

  _boilerIsOn() {
    return Boolean(
      this._config.boiler_entity &&
      this._helperBoolean(this._config.boiler_entity)
    );
  }

  _ecoPauseIsOn() {
    return Boolean(
      this._config.eco_pause_entity &&
      this._helperBoolean(this._config.eco_pause_entity)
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
          composed: true,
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
        high,
      };

      serviceData = {
        entity_id: this._config.entity,
        target_temp_low: low,
        target_temp_high: high,
      };
    } else {
      const temperature = this._clampTemperature(
        target.temperature + delta
      );

      this._pendingTarget = {
        type: "single",
        temperature,
      };

      serviceData = {
        entity_id: this._config.entity,
        temperature,
      };
    }

    this._render();

    if (this._isHelperMode()) {
      this._hass.callService("input_number", "set_value", {
        entity_id: this._config.target_entity,
        value: this._pendingTarget.temperature,
      });
      return;
    }

    this._hass.callService("climate", "set_temperature", serviceData);
  }

  _setMode(mode, event) {
    event?.preventDefault();
    event?.stopPropagation();

    if (
      this._isUnavailable() ||
      !this._hvacModes().includes(mode)
    ) {
      return;
    }

    if (this._isHelperMode()) {
      if (mode === "off") {
        this._hass.callService("input_boolean", "turn_off", {
          entity_id: this._config.power_entity,
        });
        return;
      }

      this._hass.callService("input_boolean", "turn_on", {
        entity_id: this._config.power_entity,
      });

      this._hass.callService(
        "input_boolean",
        mode === "heat" ? "turn_on" : "turn_off",
        {
          entity_id: this._config.heat_mode_entity,
        }
      );
      return;
    }

    this._hass.callService("climate", "set_hvac_mode", {
      entity_id: this._config.entity,
      hvac_mode: mode,
    });
  }

  _toggleBoiler(event) {
    event?.preventDefault();
    event?.stopPropagation();

    if (
      this._isUnavailable() ||
      !this._config.boiler_entity
    ) {
      return;
    }

    this._hass.callService("input_boolean", "toggle", {
      entity_id: this._config.boiler_entity,
    });
  }

  _setPreset(preset, event) {
    event?.preventDefault();
    event?.stopPropagation();

    if (
      this._isUnavailable() ||
      !this._presetModes().includes(preset)
    ) {
      return;
    }

    this._hass.callService("climate", "set_preset_mode", {
      entity_id: this._config.entity,
      preset_mode: preset,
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

    const unavailable = this._isUnavailable();
    const entity = this._entity();
    const hasSource = this._isHelperMode()
      ? Boolean(this._state(this._config.current_temperature_entity))
      : Boolean(entity);
    const currentTemperature = this._currentTemperature();
    const target = this._target();
    const humidity = this._humidity();
    const mode = this._hvacMode();
    const modes = this._hvacModes();
    const presets = this._presetModes();
    const activePreset = this._isHelperMode()
      ? ""
      : String(this._attributes().preset_mode || "");
    const boilerIsOn = this._boilerIsOn();
    const ecoPauseIsOn = this._ecoPauseIsOn();
    const name = this._displayName();
    const tone = this._tone();
    const targetText = this._formatTarget(target);
    const currentText = this._formatTemperature(currentTemperature);
    const progress = this._dialProgress();

    const statusText = !hasSource
      ? "Φόρτωση…"
      : unavailable
        ? "Μη διαθέσιμο"
        : ecoPauseIsOn
          ? `Eco Pause · Στόχος ${targetText}`
          : `${this._actionLabel()} · Στόχος ${targetText}`;

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --sp-climate-bg: rgba(13, 25, 48, 0.92);
          --sp-climate-border: rgba(144, 176, 220, 0.18);
          --sp-climate-text: #f7fbff;
          --sp-climate-muted: #91a2b9;
          --sp-climate-heat: #ffad4d;
          --sp-climate-cool: #49d7ff;
          --sp-climate-dry: #c897ff;
          --sp-climate-fan: #6ee7c8;
          --sp-climate-neutral: #91a2b9;
          --sp-climate-tone: var(--sp-climate-neutral);
          --sp-climate-tone-soft: rgba(145, 162, 185, 0.12);

          display: block;
          font-family:
            Inter,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
        }

        button {
          font: inherit;
        }

        .card[data-tone="heat"],
        .card[data-tone="heat-idle"] {
          --sp-climate-tone: var(--sp-climate-heat);
          --sp-climate-tone-soft: rgba(255, 173, 77, 0.15);
        }

        .card[data-tone="cool"],
        .card[data-tone="cool-idle"] {
          --sp-climate-tone: var(--sp-climate-cool);
          --sp-climate-tone-soft: rgba(73, 215, 255, 0.15);
        }

        .card[data-tone="dry"] {
          --sp-climate-tone: var(--sp-climate-dry);
          --sp-climate-tone-soft: rgba(200, 151, 255, 0.15);
        }

        .card[data-tone="fan"] {
          --sp-climate-tone: var(--sp-climate-fan);
          --sp-climate-tone-soft: rgba(110, 231, 200, 0.14);
        }

        .card[data-tone="off"] {
          --sp-climate-tone: #77869a;
          --sp-climate-tone-soft: rgba(119, 134, 154, 0.10);
        }

        .card {
          position: relative;
          overflow: hidden;
          border: 1px solid var(--sp-climate-border);
          border-radius: 20px;
          background:
            radial-gradient(
              circle at 88% 10%,
              var(--sp-climate-tone-soft),
              transparent 36%
            ),
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.035),
              transparent 48%
            ),
            var(--sp-climate-bg);
          box-shadow: 0 16px 38px rgba(0, 0, 0, 0.28);
          color: var(--sp-climate-text);
          transition:
            border-color 160ms ease,
            background 160ms ease,
            box-shadow 160ms ease;
        }

        .card.is-active {
          border-color: color-mix(
            in srgb,
            var(--sp-climate-tone) 42%,
            transparent
          );
          box-shadow:
            0 16px 38px rgba(0, 0, 0, 0.28),
            0 0 30px color-mix(
              in srgb,
              var(--sp-climate-tone) 11%,
              transparent
            );
        }

        .card.is-unavailable {
          opacity: 0.58;
        }

        .summary {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 13px;
          min-height: 82px;
          padding: 14px 15px;
          cursor: pointer;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        .summary:hover:not(.disabled) {
          background: rgba(255, 255, 255, 0.022);
        }

        .summary.disabled {
          cursor: not-allowed;
        }

        .summary:focus-visible,
        .temperature-button:focus-visible,
        .mode-button:focus-visible,
        .preset-button:focus-visible {
          outline: 2px solid var(--sp-climate-tone);
          outline-offset: 2px;
        }

        .icon-tile {
          position: relative;
          display: grid;
          place-items: center;
          width: 50px;
          height: 50px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.05);
          color: var(--sp-climate-tone);
        }

        .icon-tile::after {
          content: "";
          position: absolute;
          width: 7px;
          height: 7px;
          right: 5px;
          bottom: 5px;
          border: 2px solid var(--sp-climate-bg);
          border-radius: 999px;
          background: var(--sp-climate-tone);
          box-shadow: 0 0 12px var(--sp-climate-tone);
        }

        ha-icon {
          width: 25px;
          height: 25px;
        }

        .summary-content {
          min-width: 0;
        }

        .name-line {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .name {
          overflow: hidden;
          color: var(--sp-climate-text);
          font-size: 14px;
          font-weight: 780;
          line-height: 1.25;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mode-badge {
          flex: 0 0 auto;
          max-width: 98px;
          overflow: hidden;
          padding: 4px 7px;
          border: 1px solid color-mix(
            in srgb,
            var(--sp-climate-tone) 32%,
            transparent
          );
          border-radius: 999px;
          background: var(--sp-climate-tone-soft);
          color: var(--sp-climate-tone);
          font-size: 9px;
          font-weight: 820;
          letter-spacing: 0.35px;
          text-overflow: ellipsis;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .status {
          margin-top: 5px;
          overflow: hidden;
          color: var(--sp-climate-muted);
          font-size: 11px;
          font-weight: 650;
          line-height: 1.25;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .current-block {
          min-width: 72px;
          text-align: right;
        }

        .current-temperature {
          color: var(--sp-climate-text);
          font-size: 24px;
          font-weight: 850;
          line-height: 1;
          letter-spacing: -0.8px;
          font-variant-numeric: tabular-nums;
        }

        .current-caption {
          margin-top: 5px;
          color: var(--sp-climate-muted);
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .details {
          display: grid;
          gap: 15px;
          padding: 14px 15px 16px;
          border-top: 1px solid rgba(255, 255, 255, 0.055);
        }

        .temperature-stage {
          display: grid;
          grid-template-columns: 52px minmax(0, 1fr) 52px;
          align-items: center;
          gap: 11px;
        }

        .temperature-button {
          display: grid;
          place-items: center;
          width: 52px;
          height: 52px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.045);
          color: var(--sp-climate-text);
          cursor: pointer;
          font-size: 25px;
          font-weight: 350;
          transition:
            transform 120ms ease,
            border-color 140ms ease,
            background 140ms ease,
            color 140ms ease;
        }

        .temperature-button:hover:not(:disabled) {
          border-color: color-mix(
            in srgb,
            var(--sp-climate-tone) 40%,
            transparent
          );
          background: var(--sp-climate-tone-soft);
          color: var(--sp-climate-tone);
        }

        .temperature-button:active:not(:disabled) {
          transform: scale(0.96);
        }

        .temperature-button:disabled {
          cursor: not-allowed;
          opacity: 0.4;
        }

        .dial {
          position: relative;
          display: grid;
          place-items: center;
          width: min(176px, 100%);
          aspect-ratio: 1;
          margin: 0 auto;
        }

        .dial-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background:
            conic-gradient(
              from 225deg,
              var(--sp-climate-tone) 0deg,
              var(--sp-climate-tone) var(--dial-progress),
              rgba(255, 255, 255, 0.085) var(--dial-progress),
              rgba(255, 255, 255, 0.085) 270deg,
              transparent 270deg,
              transparent 360deg
            );
          filter: drop-shadow(
            0 0 13px
            color-mix(
              in srgb,
              var(--sp-climate-tone) 18%,
              transparent
            )
          );
          -webkit-mask:
            radial-gradient(
              circle,
              transparent 59%,
              #000 60%,
              #000 69%,
              transparent 70%
            );
          mask:
            radial-gradient(
              circle,
              transparent 59%,
              #000 60%,
              #000 69%,
              transparent 70%
            );
        }

        .dial-center {
          position: relative;
          z-index: 1;
          display: grid;
          place-items: center;
          text-align: center;
        }

        .target-caption {
          color: var(--sp-climate-muted);
          font-size: 10px;
          font-weight: 780;
          letter-spacing: 0.7px;
          text-transform: uppercase;
        }

        .target-temperature {
          margin-top: 5px;
          color: var(--sp-climate-text);
          font-size: clamp(28px, 5vw, 42px);
          font-weight: 900;
          line-height: 1;
          letter-spacing: -1.5px;
          font-variant-numeric: tabular-nums;
        }

        .dial-current {
          margin-top: 7px;
          color: var(--sp-climate-tone);
          font-size: 11px;
          font-weight: 750;
        }

        .facts {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
          gap: 8px;
        }

        .fact {
          min-width: 0;
          padding: 9px 10px;
          border: 1px solid rgba(255, 255, 255, 0.065);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.028);
        }

        .fact-label {
          color: var(--sp-climate-muted);
          font-size: 9px;
          font-weight: 750;
          letter-spacing: 0.45px;
          text-transform: uppercase;
        }

        .fact-value {
          margin-top: 4px;
          overflow: hidden;
          color: var(--sp-climate-text);
          font-size: 12px;
          font-weight: 760;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .section {
          display: grid;
          gap: 8px;
        }

        .section-title {
          color: var(--sp-climate-muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.65px;
          text-transform: uppercase;
        }

        .button-list {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .mode-button,
        .preset-button {
          min-height: 34px;
          padding: 0 11px;
          border: 1px solid rgba(255, 255, 255, 0.075);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.035);
          color: var(--sp-climate-muted);
          cursor: pointer;
          font-size: 10px;
          font-weight: 760;
          transition:
            transform 120ms ease,
            border-color 140ms ease,
            background 140ms ease,
            color 140ms ease;
        }

        .mode-button:hover:not(:disabled),
        .preset-button:hover:not(:disabled) {
          color: var(--sp-climate-text);
        }

        .mode-button:active:not(:disabled),
        .preset-button:active:not(:disabled) {
          transform: scale(0.97);
        }

        .mode-button.active,
        .preset-button.active {
          border-color: color-mix(
            in srgb,
            var(--sp-climate-tone) 42%,
            transparent
          );
          background: var(--sp-climate-tone-soft);
          color: var(--sp-climate-tone);
        }

        .mode-button:disabled,
        .preset-button:disabled {
          cursor: not-allowed;
          opacity: 0.42;
        }

        .version {
          position: absolute;
          right: 9px;
          bottom: 3px;
          color: rgba(145, 162, 185, 0.30);
          font-size: 8px;
          pointer-events: none;
        }

        .card[data-density="comfortable"] .summary {
          min-height: 96px;
          padding: 18px;
        }

        .card[data-density="comfortable"] .icon-tile {
          width: 58px;
          height: 58px;
          border-radius: 18px;
        }

        .card[data-density="comfortable"] .name {
          font-size: 16px;
        }

        .card[data-density="comfortable"] .current-temperature {
          font-size: 28px;
        }

        .card[data-density="comfortable"] .details {
          padding: 18px;
        }

        .card[data-density="ultra-compact"] {
          border-radius: 15px;
        }

        .card[data-density="ultra-compact"] .summary {
          min-height: 61px;
          padding: 9px 10px;
          gap: 9px;
        }

        .card[data-density="ultra-compact"] .icon-tile {
          width: 39px;
          height: 39px;
          border-radius: 12px;
        }

        .card[data-density="ultra-compact"] .name {
          font-size: 12px;
        }

        .card[data-density="ultra-compact"] .status {
          margin-top: 3px;
          font-size: 9px;
        }

        .card[data-density="ultra-compact"] .current-temperature {
          font-size: 19px;
        }

        .card[data-density="ultra-compact"] .current-caption {
          display: none;
        }

        .card[data-density="ultra-compact"] .mode-badge {
          display: none;
        }

        .card[data-density="ultra-compact"] .details {
          gap: 11px;
          padding: 11px 10px 12px;
        }

        .card[data-density="ultra-compact"] .temperature-stage {
          grid-template-columns: 42px minmax(0, 1fr) 42px;
          gap: 7px;
        }

        .card[data-density="ultra-compact"] .temperature-button {
          width: 42px;
          height: 42px;
          border-radius: 13px;
        }

        .card[data-density="ultra-compact"] .dial {
          width: min(140px, 100%);
        }

        @media (max-width: 390px) {
          .summary {
            grid-template-columns: auto minmax(0, 1fr) 66px;
          }

          .mode-badge {
            display: none;
          }

          .temperature-stage {
            grid-template-columns: 46px minmax(0, 1fr) 46px;
            gap: 8px;
          }

          .temperature-button {
            width: 46px;
            height: 46px;
          }

          .dial {
            width: min(150px, 100%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .card,
          .temperature-button,
          .mode-button,
          .preset-button {
            transition: none;
          }
        }
      </style>

      <article
        class="card ${
          ["heating", "cooling", "drying", "fan"].includes(this._hvacAction())
            ? "is-active"
            : ""
        } ${unavailable ? "is-unavailable" : ""}"
        data-tone="${this._escape(tone)}"
        data-density="${this._escape(this._config.density)}"
      >
        <div
          class="summary ${unavailable ? "disabled" : ""}"
          role="button"
          tabindex="${unavailable ? "-1" : "0"}"
          aria-expanded="${this._expanded ? "true" : "false"}"
          aria-disabled="${unavailable ? "true" : "false"}"
          aria-label="${this._expanded ? "Κλείσιμο" : "Άνοιγμα"} χειριστηρίων για ${this._escape(name)}"
        >
          <div class="icon-tile" aria-hidden="true">
            <ha-icon icon="${this._escape(this._config.icon)}"></ha-icon>
          </div>

          <div class="summary-content">
            <div class="name-line">
              <div class="name">${this._escape(name)}</div>
              <span class="mode-badge">${this._escape(this._modeLabel(mode))}</span>
            </div>
            <div class="status">${this._escape(statusText)}</div>
          </div>

          <div class="current-block">
            <div class="current-temperature">${this._escape(currentText)}</div>
            <div class="current-caption">Χώρος</div>
          </div>
        </div>

        ${
          this._expanded
            ? `
              <div class="details">
                <div class="temperature-stage">
                  <button
                    class="temperature-button temperature-down"
                    type="button"
                    aria-label="Μείωση επιθυμητής θερμοκρασίας"
                    ${unavailable || !target ? "disabled" : ""}
                  >
                    −
                  </button>

                  <div
                    class="dial"
                    style="--dial-progress: ${progress}deg;"
                    aria-label="Επιθυμητή θερμοκρασία ${this._escape(targetText)}"
                  >
                    <div class="dial-ring" aria-hidden="true"></div>
                    <div class="dial-center">
                      <div class="target-caption">Επιθυμητή</div>
                      <div class="target-temperature">${this._escape(targetText)}</div>
                      <div class="dial-current">Χώρος ${this._escape(currentText)}</div>
                    </div>
                  </div>

                  <button
                    class="temperature-button temperature-up"
                    type="button"
                    aria-label="Αύξηση επιθυμητής θερμοκρασίας"
                    ${unavailable || !target ? "disabled" : ""}
                  >
                    +
                  </button>
                </div>

                <div class="facts">
                  <div class="fact">
                    <div class="fact-label">Κατάσταση</div>
                    <div class="fact-value">${this._escape(this._actionLabel())}</div>
                  </div>

                  ${
                    this._config.show_humidity && humidity !== null
                      ? `
                        <div class="fact">
                          <div class="fact-label">Υγρασία</div>
                          <div class="fact-value">${Math.round(humidity)}%</div>
                        </div>
                      `
                      : ""
                  }

                  ${
                    activePreset
                      ? `
                        <div class="fact">
                          <div class="fact-label">Preset</div>
                          <div class="fact-value">${this._escape(this._presetLabel(activePreset))}</div>
                        </div>
                      `
                      : ""
                  }

                  ${
                    this._config.boiler_entity
                      ? `
                        <div class="fact">
                          <div class="fact-label">Boiler</div>
                          <div class="fact-value">${boilerIsOn ? "Ενεργό" : "Ανενεργό"}</div>
                        </div>
                      `
                      : ""
                  }

                  ${
                    this._config.eco_pause_entity
                      ? `
                        <div class="fact">
                          <div class="fact-label">Eco Pause</div>
                          <div class="fact-value">${ecoPauseIsOn ? "Ενεργό" : "Ανενεργό"}</div>
                        </div>
                      `
                      : ""
                  }
                </div>

                ${
                  this._config.show_boiler && this._config.boiler_entity
                    ? `
                      <div class="section">
                        <div class="section-title">Ζεστό νερό</div>
                        <div class="button-list">
                          <button
                            class="preset-button boiler-button ${boilerIsOn ? "active" : ""}"
                            type="button"
                            ${unavailable ? "disabled" : ""}
                          >
                            ${boilerIsOn ? "Boiler ενεργό" : "Ενεργοποίηση boiler"}
                          </button>
                        </div>
                      </div>
                    `
                    : ""
                }

                ${
                  modes.length
                    ? `
                      <div class="section">
                        <div class="section-title">Λειτουργία</div>
                        <div class="button-list">
                          ${modes
                            .map(
                              (availableMode) => `
                                <button
                                  class="mode-button ${
                                    availableMode === mode ? "active" : ""
                                  }"
                                  type="button"
                                  data-mode="${this._escape(availableMode)}"
                                  ${unavailable ? "disabled" : ""}
                                >
                                  ${this._escape(this._modeLabel(availableMode))}
                                </button>
                              `
                            )
                            .join("")}
                        </div>
                      </div>
                    `
                    : ""
                }

                ${
                  this._config.show_presets && presets.length
                    ? `
                      <div class="section">
                        <div class="section-title">Σενάριο</div>
                        <div class="button-list">
                          ${presets
                            .map(
                              (preset) => `
                                <button
                                  class="preset-button ${
                                    preset === activePreset ? "active" : ""
                                  }"
                                  type="button"
                                  data-preset="${this._escape(preset)}"
                                  ${unavailable ? "disabled" : ""}
                                >
                                  ${this._escape(this._presetLabel(preset))}
                                </button>
                              `
                            )
                            .join("")}
                        </div>
                      </div>
                    `
                    : ""
                }
              </div>
            `
            : ""
        }

        <span class="version">v${VERSION}</span>
      </article>
    `;

    const summary = this.shadowRoot.querySelector(".summary");
    const downButton = this.shadowRoot.querySelector(".temperature-down");
    const upButton = this.shadowRoot.querySelector(".temperature-up");
    const boilerButton = this.shadowRoot.querySelector(".boiler-button");

    summary?.addEventListener("click", (event) => {
      this._toggleExpanded(event);
    });

    summary?.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        this._toggleExpanded(event);
      }
    });

    downButton?.addEventListener("click", (event) => {
      this._adjustTarget(-1, event);
    });

    upButton?.addEventListener("click", (event) => {
      this._adjustTarget(1, event);
    });

    boilerButton?.addEventListener("click", (event) => {
      this._toggleBoiler(event);
    });

    this.shadowRoot.querySelectorAll(".mode-button").forEach((button) => {
      button.addEventListener("click", (event) => {
        this._setMode(button.dataset.mode, event);
      });
    });

    this.shadowRoot.querySelectorAll(".preset-button").forEach((button) => {
      button.addEventListener("click", (event) => {
        this._setPreset(button.dataset.preset, event);
      });
    });
  }
}
