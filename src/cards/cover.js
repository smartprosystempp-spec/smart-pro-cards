/* Smart Pro Cards — cover card (μεταφορά από 0.1.0-alpha.10) */
import { VERSION } from "../core/version.js";
import { resolveTheme, toneRgb, iconHtml, styleTag, svg } from "../core/theme.js";

export class SmartProCoverCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._expanded = null;
    this._pendingPosition = null;
  }

  setConfig(config) {
    const hasCoverEntity =
      typeof config?.entity === "string" &&
      config.entity.startsWith("cover.");

    const hasHelperAdapter =
      typeof config?.position_entity === "string" &&
      typeof config?.target_entity === "string";

    if (!hasCoverEntity && !hasHelperAdapter) {
      throw new Error(
        "Η Smart Pro Cover Card χρειάζεται entity: cover.* ή position_entity και target_entity για δοκιμαστικό helper mode."
      );
    }

    this._config = {
      name: "",
      icon: "",
      density: "compact",
      show_position: true,
      ...config,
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
    return this._config?.position_entity
      ? this._state(this._config.position_entity)
      : null;
  }

  _targetEntity() {
    return this._config?.target_entity
      ? this._state(this._config.target_entity)
      : null;
  }

  _statusEntity() {
    return this._config?.status_entity
      ? this._state(this._config.status_entity)
      : null;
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

    // The slider is a live position indicator, not a target indicator.
    // This keeps it synchronized with the actual roller movement.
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

    if (["opening", "ανοιγμα", "άνοιγμα", "opening..."].includes(status)) {
      return "opening";
    }

    if (["closing", "κλεισιμο", "κλείσιμο", "closing..."].includes(status)) {
      return "closing";
    }

    if (["open", "opened", "ανοιχτό", "ανοικτό"].includes(status)) {
      return "open";
    }

    if (["closed", "κλειστό"].includes(status)) {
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

      return (
        !position ||
        !target ||
        ["unavailable", "unknown"].includes(position.state) ||
        ["unavailable", "unknown"].includes(target.state)
      );
    }

    const cover = this._coverEntity();

    return (
      !cover ||
      ["unavailable", "unknown"].includes(cover.state)
    );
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
    const entity = this._isHelperMode()
      ? this._positionEntity()
      : this._coverEntity();

    return (
      this._config?.name ||
      entity?.attributes?.friendly_name ||
      "Ρολό"
    );
  }

  _statusLabel(status, position) {
    if (!this._hass) {
      return "Φόρτωση…";
    }

    if (this._isUnavailable()) {
      return "Μη διαθέσιμο";
    }

    if (status === "opening") {
      return position === null ? "Ανοίγει" : `Ανοίγει · ${position}%`;
    }

    if (status === "closing") {
      return position === null ? "Κλείνει" : `Κλείνει · ${position}%`;
    }

    if (position !== null) {
      if (position <= 0) {
        return "Κλειστό";
      }

      if (position >= 100) {
        return "Ανοιχτό";
      }

      return `Ανοιχτό · ${position}%`;
    }

    if (status === "open") {
      return "Ανοιχτό";
    }

    if (status === "closed") {
      return "Κλειστό";
    }

    return "Έτοιμο";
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
          composed: true,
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
      ...data,
    });
  }

  _setHelperTarget(value) {
    const position = this._clampPosition(value);
    if (position === null) {
      return;
    }

    this._hass.callService("input_number", "set_value", {
      entity_id: this._config.target_entity,
      value: position,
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
        position,
      });
    }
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

    if (
      this._pendingPosition !== null &&
      targetPosition !== null &&
      Math.abs(targetPosition - this._pendingPosition) <= 1
    ) {
      this._pendingPosition = null;
    }
    const shown = targetPosition ?? position ?? 0;
    const dis = unavailable ? "disabled" : "";

    let quick = "";
    if (!expanded) {
      if (moving) {
        quick = `<button class="btn q-stop" type="button" ${dis} aria-label="Σταμάτημα ${this._escape(name)}">${svg("stop")}</button>`;
      } else {
        quick = `${!atOpen ? `<button class="btn q-open" type="button" ${dis} aria-label="Άνοιγμα ${this._escape(name)}">${svg("up")}</button>` : ""}
                 ${!atClosed ? `<button class="btn q-close" type="button" ${dis} aria-label="Κλείσιμο ${this._escape(name)}">${svg("down")}</button>` : ""}`;
      }
    }

    this.shadowRoot.innerHTML = `
      ${styleTag(theme)}
      <div class="card ${isOn ? "on" : ""} ${unavailable ? "unavailable" : ""} ${expanded ? "open" : ""}"
        style="--sp-tone:${tone}" data-style="${style}" data-mode="${mode}" data-surface="${theme.surface}" data-density="${density}">
        <div class="row">
          <div class="row head" style="flex:1" role="button" tabindex="${unavailable ? "-1" : "0"}"
            aria-expanded="${expanded}" aria-label="${expanded ? "Κλείσιμο" : "Άνοιγμα"} χειριστηρίων: ${this._escape(name)}">
            <div class="tile">${iconHtml(this._config.icon, "blind", (v) => this._escape(v))}</div>
            <div class="txt"><p class="name">${this._escape(name)}</p><p class="state">${this._escape(stateLabel)}</p></div>
          </div>
          ${quick}
          ${density !== "ultra-compact" ? `<span class="chev" aria-hidden="true">${svg("down")}</span>` : ""}
        </div>
        ${expanded ? `
          <div class="btns">
            <button class="btn open-b ${status === "opening" ? "active" : ""}" type="button" ${dis || (atOpen && !moving ? "disabled" : "")} aria-label="Άνοιγμα ${this._escape(name)}">${svg("up")}</button>
            <button class="btn stop-b" type="button" ${dis} aria-label="Σταμάτημα ${this._escape(name)}">${svg("stop")}</button>
            <button class="btn close-b ${status === "closing" ? "active" : ""}" type="button" ${dis || (atClosed && !moving ? "disabled" : "")} aria-label="Κλείσιμο ${this._escape(name)}">${svg("down")}</button>
          </div>
          ${hasPosition ? `
            <div class="slider">
              <input class="range" type="range" min="0" max="100" step="1" value="${shown}" style="--p:${shown}%" ${dis}
                aria-label="Θέση ${this._escape(name)}">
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

}
