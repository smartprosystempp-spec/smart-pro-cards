/* Smart Pro Cards — thermostat card (μεταφορά από 0.1.0-alpha.10) */
import { VERSION } from "../core/version.js";
import { resolveTheme, toneRgb, iconHtml, styleTag, svg } from "../core/theme.js";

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
      icon: "",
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
    const formatted = Number(value).toFixed(decimals).replace(".", ",");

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

    const theme = resolveTheme(this._config, this._hass);
    const { style, mode: themeMode, density } = theme;
    const unavailable = this._isUnavailable();
    const hasSource = this._isHelperMode()
      ? Boolean(this._state(this._config.current_temperature_entity))
      : Boolean(this._entity());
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
    const short = (text) => String(text).replace("°C", "°");
    const targetText = short(this._formatTarget(target));
    const currentText = short(this._formatTemperature(current));
    const statusText = !hasSource
      ? "Φόρτωση…"
      : unavailable
        ? "Μη διαθέσιμο"
        : ecoPauseIsOn
          ? `Eco Pause · στόχος ${targetText}`
          : `${this._actionLabel()} · στόχος ${targetText}`;

    const toneLetter = { heat: "o", "heat-idle": "o", cool: "b", "cool-idle": "b", dry: "p", fan: "t" }[toneKey] || "b";
    const tone = toneRgb(toneLetter, style, themeMode, theme);
    const isOn = Boolean(mode) && mode !== "off" && !unavailable;
    const autoIcon = { heat: "flame", "heat-idle": "flame", cool: "snow", "cool-idle": "snow", dry: "drop", fan: "fan" }[toneKey] || "thermo";
    const compact = density === "ultra-compact";
    const expanded = this._expanded && !compact;
    const dis = unavailable ? "disabled" : "";
    const e = (v) => this._escape(v);

    const facts = [];
    facts.push(["Κατάσταση", this._actionLabel()]);
    if (this._config.show_humidity && humidity !== null) facts.push(["Υγρασία", `${Math.round(humidity)}%`]);
    if (activePreset && !(this._config.show_presets && presets.length)) facts.push(["Σενάριο", this._presetLabel(activePreset)]);
    if (this._config.boiler_entity) facts.push(["Boiler", boilerIsOn ? "Ενεργό" : "Ανενεργό"]);
    if (this._config.eco_pause_entity) facts.push(["Eco Pause", ecoPauseIsOn ? "Ενεργό" : "Ανενεργό"]);

    this.shadowRoot.innerHTML = `
      ${styleTag(theme, ".target{flex:1;min-width:0;height:44px;display:flex;align-items:center;justify-content:center;border-radius:var(--sp-btn-radius);background:rgba(var(--sp-tone),.08);font-size:17px;font-weight:800;color:var(--sp-text)}")}
      <div class="card ${isOn ? "on" : ""} ${unavailable ? "unavailable" : ""} ${expanded ? "open" : ""}"
        style="--sp-tone:${tone}" data-style="${style}" data-mode="${themeMode}" data-surface="${theme.surface}" data-density="${density}">
        <div class="row head" role="button" tabindex="${unavailable ? "-1" : "0"}" aria-expanded="${expanded}"
          aria-label="${expanded ? "Λιγότερα" : "Περισσότερα"}: ${e(name)}">
          <div class="tile">${iconHtml(this._config.icon, autoIcon, e)}</div>
          <div class="txt"><p class="name">${e(name)}</p><p class="state">${e(statusText)}</p></div>
          <p class="big">${e(currentText)}</p>
        </div>
        ${compact ? "" : `
          <div class="row" style="gap:8px">
            <button class="btn t-down" type="button" ${dis || (!target || !isOn ? "disabled" : "")} aria-label="Μείωση θερμοκρασίας">${svg("minus")}</button>
            <div class="target" aria-live="polite" aria-label="Επιθυμητή θερμοκρασία ${e(targetText)}">${e(targetText)}</div>
            <button class="btn t-up" type="button" ${dis || (!target || !isOn ? "disabled" : "")} aria-label="Αύξηση θερμοκρασίας">${svg("plus")}</button>
          </div>
          ${modes.length ? `
            <div class="chips" role="group" aria-label="Λειτουργία">
              ${modes.map((m) => `<button class="btn chip mode-b ${m === mode ? "active" : ""}" type="button" data-mode="${e(m)}" ${dis}>${e(this._modeLabel(m))}</button>`).join("")}
            </div>` : ""}`}
        ${expanded ? `
          <div class="facts">${facts.map(([k, v]) => `<div class="fact"><span>${e(k)}</span><b>${e(v)}</b></div>`).join("")}</div>
          ${this._config.show_presets && presets.length ? `
            <div><p class="lb">Σενάριο</p><div class="chips">
              ${presets.map((p) => `<button class="btn chip preset-b ${p === activePreset ? "active" : ""}" type="button" data-preset="${e(p)}" ${dis}>${e(this._presetLabel(p))}</button>`).join("")}
            </div></div>` : ""}
          ${this._config.show_boiler && this._config.boiler_entity ? `
            <div><p class="lb">Ζεστό νερό</p>
              <button class="btn boiler-b ${boilerIsOn ? "active" : ""}" type="button" ${dis}>${boilerIsOn ? "Boiler ενεργό" : "Ενεργοποίηση boiler"}</button>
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
    this.shadowRoot.querySelectorAll(".mode-b").forEach((b) =>
      b.addEventListener("click", (event) => this._setMode(b.dataset.mode, event))
    );
    this.shadowRoot.querySelectorAll(".preset-b").forEach((b) =>
      b.addEventListener("click", (event) => this._setPreset(b.dataset.preset, event))
    );
  }

}
