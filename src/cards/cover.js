/* Smart Pro Cards — cover card (μεταφορά από 0.1.0-alpha.10) */
import { VERSION } from "../core/version.js";

export class SmartProCoverCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._expanded = false;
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
      icon: "mdi:window-shutter",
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

    const unavailable = this._isUnavailable();
    const position = this._position();
    const targetPosition = this._targetPosition();
    const status = this._normalizedStatus();
    const hasPosition = this._hasPosition();
    const isMoving = status === "opening" || status === "closing";
    const atClosed = position !== null && position <= 0;
    const atOpen = position !== null && position >= 100;
    const name = this._displayName();
    const stateLabel = this._statusLabel(status, position);

    if (
      this._pendingPosition !== null &&
      targetPosition !== null &&
      Math.abs(targetPosition - this._pendingPosition) <= 1
    ) {
      this._pendingPosition = null;
    }

    const density = ["comfortable", "compact", "ultra-compact"].includes(
      this._config.density
    )
      ? this._config.density
      : "compact";

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --sp-cover-bg: rgba(13, 25, 48, 0.90);
          --sp-cover-border: rgba(144, 176, 220, 0.18);
          --sp-cover-text: #f7fbff;
          --sp-cover-muted: #91a2b9;
          --sp-cover-accent: #49d7ff;
          --sp-cover-accent-soft: rgba(73, 215, 255, 0.16);

          display: block;
          font-family:
            Inter,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
        }

        button,
        input {
          font: inherit;
        }

        .card {
          position: relative;
          overflow: hidden;
          border: 1px solid var(--sp-cover-border);
          border-radius: 18px;
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.035),
              transparent 45%
            ),
            var(--sp-cover-bg);
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.26);
          color: var(--sp-cover-text);
          transition:
            border-color 150ms ease,
            background 150ms ease,
            box-shadow 150ms ease;
        }

        .card.is-active {
          border-color: rgba(73, 215, 255, 0.40);
          background:
            radial-gradient(
              circle at 12% 20%,
              var(--sp-cover-accent-soft),
              transparent 38%
            ),
            var(--sp-cover-bg);
        }

        .card.is-unavailable {
          opacity: 0.58;
        }

        .summary {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 12px;
          min-height: 68px;
          padding: 12px 14px;
          cursor: pointer;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        .summary:hover:not(.disabled) {
          background: rgba(255, 255, 255, 0.025);
        }

        .summary:focus-visible,
        .control:focus-visible,
        .position-slider:focus-visible {
          outline: 2px solid var(--sp-cover-accent);
          outline-offset: -2px;
        }

        .summary.disabled {
          cursor: not-allowed;
        }

        .icon-tile {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.055);
          color: var(--sp-cover-muted);
        }

        .card.is-active .icon-tile {
          border-color: rgba(73, 215, 255, 0.40);
          background: var(--sp-cover-accent-soft);
          color: var(--sp-cover-accent);
          box-shadow: 0 0 24px rgba(73, 215, 255, 0.14);
        }

        ha-icon {
          width: 24px;
          height: 24px;
        }

        .content {
          min-width: 0;
        }

        .name {
          overflow: hidden;
          color: var(--sp-cover-text);
          font-size: 14px;
          font-weight: 760;
          line-height: 1.25;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .state {
          margin-top: 4px;
          color: var(--sp-cover-muted);
          font-size: 11px;
          font-weight: 650;
          line-height: 1.2;
        }

        .card.is-active .state {
          color: #9cecff;
        }

        .chevron {
          display: grid;
          place-items: center;
          width: 32px;
          height: 32px;
          border-radius: 10px;
          color: var(--sp-cover-muted);
          transition: transform 150ms ease;
        }

        .card.is-expanded .chevron {
          transform: rotate(180deg);
        }

        .quick-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
        }

        .quick-action {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 11px;
          background: rgba(255, 255, 255, 0.045);
          color: var(--sp-cover-muted);
          cursor: pointer;
          transition:
            transform 120ms ease,
            border-color 140ms ease,
            background 140ms ease,
            color 140ms ease;
        }

        .quick-action:hover:not(:disabled) {
          border-color: rgba(73, 215, 255, 0.34);
          color: var(--sp-cover-text);
        }

        .quick-action:active:not(:disabled) {
          transform: scale(0.95);
        }

        .quick-action:focus-visible {
          outline: 2px solid var(--sp-cover-accent);
          outline-offset: 2px;
        }

        .quick-action:disabled {
          cursor: not-allowed;
          opacity: 0.32;
        }

        .quick-action.quick-stop {
          width: 74px;
          border-color: rgba(73, 215, 255, 0.42);
          background: var(--sp-cover-accent-soft);
          color: var(--sp-cover-accent);
        }

        .details {
          display: grid;
          gap: 12px;
          padding: 0 14px 14px;
          border-top: 1px solid rgba(255, 255, 255, 0.055);
        }

        .controls {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          padding-top: 12px;
        }

        .control {
          display: grid;
          place-items: center;
          min-height: 44px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 13px;
          background: rgba(255, 255, 255, 0.045);
          color: var(--sp-cover-muted);
          cursor: pointer;
          transition:
            transform 120ms ease,
            border-color 140ms ease,
            background 140ms ease,
            color 140ms ease;
        }

        .control:hover:not(:disabled) {
          border-color: rgba(73, 215, 255, 0.30);
          color: var(--sp-cover-text);
        }

        .control:active:not(:disabled) {
          transform: scale(0.97);
        }

        .control.active {
          border-color: rgba(73, 215, 255, 0.44);
          background: var(--sp-cover-accent-soft);
          color: var(--sp-cover-accent);
        }

        .control.stop {
          color: #d8e2ef;
        }

        .control:disabled {
          cursor: not-allowed;
          opacity: 0.45;
        }

        .position-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 44px;
          align-items: center;
          gap: 10px;
        }

        .position-slider {
          width: 100%;
          height: 18px;
          margin: 0;
          accent-color: var(--sp-cover-accent);
          cursor: pointer;
        }

        .position-value {
          color: var(--sp-cover-text);
          font-size: 11px;
          font-weight: 760;
          text-align: right;
          font-variant-numeric: tabular-nums;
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
          min-height: 92px;
          padding: 18px;
          gap: 15px;
        }

        .card[data-density="comfortable"] .icon-tile {
          width: 56px;
          height: 56px;
          border-radius: 17px;
        }

        .card[data-density="comfortable"] .name {
          font-size: 16px;
        }

        .card[data-density="ultra-compact"] {
          border-radius: 14px;
        }

        .card[data-density="ultra-compact"] .summary {
          min-height: 54px;
          padding: 8px 10px;
          gap: 9px;
        }

        .card[data-density="ultra-compact"] .icon-tile {
          width: 38px;
          height: 38px;
          border-radius: 12px;
        }

        .card[data-density="ultra-compact"] .name {
          font-size: 12px;
        }

        .card[data-density="ultra-compact"] .state,
        .card[data-density="ultra-compact"] .position-value {
          font-size: 10px;
        }

        .card[data-density="ultra-compact"] .details {
          gap: 8px;
          padding: 0 10px 10px;
        }

        .card[data-density="ultra-compact"] .controls {
          gap: 6px;
          padding-top: 9px;
        }

        .card[data-density="ultra-compact"] .control {
          min-height: 38px;
          border-radius: 11px;
        }

        .card[data-density="ultra-compact"] .quick-action {
          width: 30px;
          height: 30px;
          border-radius: 10px;
        }

        .card[data-density="ultra-compact"] .quick-action.quick-stop {
          width: 62px;
        }

        @media (prefers-reduced-motion: reduce) {
          .card,
          .chevron,
          .control,
          .quick-action {
            transition: none;
          }
        }
      </style>

      <article
        class="card ${this._expanded ? "is-expanded" : ""} ${
          status === "opening" || status === "closing" || (position ?? 0) > 0
            ? "is-active"
            : ""
        } ${unavailable ? "is-unavailable" : ""}"
        data-density="${density}"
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

          <div class="content">
            <div class="name">${this._escape(name)}</div>
            <div class="state">${this._escape(stateLabel)}</div>
          </div>

          ${
            this._expanded
              ? `
                <div class="chevron" aria-hidden="true">
                  <ha-icon icon="mdi:chevron-down"></ha-icon>
                </div>
              `
              : isMoving
                ? `
                  <div class="quick-actions">
                    <button
                      class="quick-action quick-stop quick-stop-command"
                      type="button"
                      aria-label="Άμεσο σταμάτημα ${this._escape(name)}"
                      ${unavailable ? "disabled" : ""}
                    >
                      <ha-icon icon="mdi:stop"></ha-icon>
                    </button>
                  </div>
                `
                : `
                  <div class="quick-actions">
                    <button
                      class="quick-action quick-close"
                      type="button"
                      aria-label="Γρήγορο κλείσιμο ${this._escape(name)}"
                      ${unavailable || atClosed ? "disabled" : ""}
                    >
                      <ha-icon icon="mdi:chevron-left"></ha-icon>
                    </button>

                    <button
                      class="quick-action quick-open"
                      type="button"
                      aria-label="Γρήγορο άνοιγμα ${this._escape(name)}"
                      ${unavailable || atOpen ? "disabled" : ""}
                    >
                      <ha-icon icon="mdi:chevron-right"></ha-icon>
                    </button>
                  </div>
                `
          }
        </div>

        ${
          this._expanded
            ? `
              <div class="details">
                <div class="controls">
                  <button
                    class="control close ${status === "closing" ? "active" : ""}"
                    type="button"
                    aria-label="Κλείσιμο ${this._escape(name)}"
                    ${unavailable || atClosed ? "disabled" : ""}
                  >
                    <ha-icon icon="mdi:chevron-left"></ha-icon>
                  </button>

                  <button
                    class="control stop"
                    type="button"
                    aria-label="Σταμάτημα ${this._escape(name)}"
                    ${unavailable ? "disabled" : ""}
                  >
                    <ha-icon icon="mdi:stop"></ha-icon>
                  </button>

                  <button
                    class="control open ${status === "opening" ? "active" : ""}"
                    type="button"
                    aria-label="Άνοιγμα ${this._escape(name)}"
                    ${unavailable || atOpen ? "disabled" : ""}
                  >
                    <ha-icon icon="mdi:chevron-right"></ha-icon>
                  </button>
                </div>

                ${
                  hasPosition
                    ? `
                      <div class="position-row">
                        <input
                          class="position-slider"
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value="${targetPosition ?? position ?? 0}"
                          aria-label="Θέση ${this._escape(name)}"
                          ${unavailable ? "disabled" : ""}
                        />
                        <span class="position-value">${targetPosition ?? position ?? 0}%</span>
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
    const openButton = this.shadowRoot.querySelector(".open");
    const stopButton = this.shadowRoot.querySelector(".stop");
    const closeButton = this.shadowRoot.querySelector(".close");
    const quickOpenButton = this.shadowRoot.querySelector(".quick-open");
    const quickCloseButton = this.shadowRoot.querySelector(".quick-close");
    const quickStopButton = this.shadowRoot.querySelector(".quick-stop-command");
    const slider = this.shadowRoot.querySelector(".position-slider");
    const positionValue = this.shadowRoot.querySelector(".position-value");

    summary?.addEventListener("click", (event) => {
      this._toggleExpanded(event);
    });

    summary?.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        this._toggleExpanded(event);
      }
    });

    openButton?.addEventListener("click", (event) => this._open(event));
    stopButton?.addEventListener("click", (event) => this._stop(event));
    closeButton?.addEventListener("click", (event) => this._close(event));
    quickOpenButton?.addEventListener("click", (event) => this._open(event));
    quickCloseButton?.addEventListener("click", (event) => this._close(event));
    quickStopButton?.addEventListener("click", (event) => this._stop(event));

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
        const value = this._clampPosition(event.target.value) ?? 0;
        this._pendingPosition = value;

        if (positionValue) {
          positionValue.textContent = `${value}%`;
        }
      });

      slider.addEventListener("change", (event) => {
        event.stopPropagation();
        this._setPosition(event.target.value);
      });
    }
  }
}
