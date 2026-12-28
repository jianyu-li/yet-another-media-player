import { html, nothing } from "lit";
import { localize } from "../localize/localize.js";
import { getEntityName } from "../yamp-utils.js";

/**
 * Render the Announcement sheet for broadcasting spoken TTS messages.
 * @this {import("../types.d.ts").YetAnotherMediaPlayerCard}
 */
export function renderAnnounceSheet() {
  const ttsEntity = this._getTtsEntity?.();
  const entityIds = Array.isArray(this.entityIds) ? this.entityIds : [];
  const entityIdSet = new Set(entityIds);
  const selectedTargets = (
    Array.isArray(this._announceTargets) ? this._announceTargets : []
  ).filter((id) => entityIdSet.has(id));
  const selectedSet = new Set(selectedTargets);
  const message = typeof this._announceMessage === "string" ? this._announceMessage : "";
  const trimmedMessage = message.trim();
  const status = this._announceStatus || "idle";
  const isSending = status === "sending";
  const sendLabel = isSending ? localize("card.announce.sending") : localize("card.announce.send");
  const presets = Array.isArray(this.config?.announcement_presets)
    ? this.config.announcement_presets
    : [];
  const allSelected = entityIds.length > 0 && entityIds.every((id) => selectedSet.has(id));
  const isCompact = this._collapsedMode === "mini";

  const getTargetLabel = (id) => {
    if (typeof this.getChipName === "function") {
      return this.getChipName(id);
    }
    const state = this.hass?.states?.[id];
    return getEntityName(this.hass, state || id);
  };

  const getTargetIcon = (id) => this.hass?.states?.[id]?.attributes?.icon || "mdi:speaker";

  return html`
    <div class="entity-options-header">
      <button
        type="button"
        class="entity-options-item close-item"
        @click=${() => {
          if (this._quickMenuInvoke) {
            this._dismissWithAnimation();
          } else {
            this._closeAnnounceSheet();
          }
        }}
      >
        ${localize("common.back")}
      </button>
      <div class="entity-options-divider"></div>
    </div>
    <div
      class="entity-options-scroll announce-sheet-wrapper${isCompact ? " announce-compact" : ""}"
    >
      <div
        class="announce-sheet"
        role="region"
        aria-label="${localize("card.announce.title")}"
        @keydown=${(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          if (e.target?.id === "yamp-announce-input" && this._announceMessage) {
            this._announceMessage = "";
            this.requestUpdate();
          } else if (this._quickMenuInvoke) {
            this._dismissWithAnimation();
          } else {
            this._closeAnnounceSheet();
          }
        }}
      >
        ${
          !ttsEntity
            ? html`<div class="announce-empty">${localize("card.announce.no_tts_entity")}</div>`
            : html`
                <form
                  class="announce-form"
                  @submit=${(e) => {
                    e.preventDefault();
                    this._sendAnnouncement();
                  }}
                >
                  <label for="yamp-announce-input" class="announce-sr-only">
                    ${localize("card.announce.message_label")}
                  </label>
                  <input
                    id="yamp-announce-input"
                    type="text"
                    class="announce-input"
                    .value=${message}
                    ?autofocus=${!this._disableSearchAutofocus}
                    placeholder="${localize("card.announce.placeholder")}"
                    @input=${(e) => {
                      this._announceMessage = e.target.value;
                    }}
                  />
                  <button
                    type="submit"
                    class="announce-send-btn ${status === "sent" ? "sent" : ""}"
                    ?disabled=${isSending || !trimmedMessage || selectedTargets.length === 0}
                    title="${sendLabel}"
                    aria-label="${sendLabel}"
                  >
                    <ha-icon
                      class=${isSending ? "spin" : ""}
                      icon=${isSending ? "mdi:loading" : status === "sent" ? "mdi:check" : "mdi:send"}
                    ></ha-icon>
                  </button>
                </form>
                ${
                  status === "sent"
                    ? html`<div class="announce-status sent" role="status">
                        ${localize("card.announce.sent")}
                      </div>`
                    : status === "error"
                      ? html`<div class="announce-status error" role="alert">
                          ${this._announceError || localize("card.announce.error")}
                        </div>`
                      : nothing
                }
                ${
                  entityIds.length > 0
                    ? html`
                        <div class="announce-section">
                          <div class="announce-section-label">
                            ${localize("card.announce.targets")}
                          </div>
                          <div class="announce-chips">
                            ${
                              entityIds.length > 1
                                ? html`
                                    <button
                                      type="button"
                                      class="announce-chip ${allSelected ? "active" : ""}"
                                      aria-pressed="${String(allSelected)}"
                                      @click=${() => this._toggleAllAnnounceTargets()}
                                    >
                                      <ha-icon icon="mdi:speaker-multiple"></ha-icon>
                                      <span class="announce-chip-label"
                                        >${localize("card.announce.all_speakers")}</span
                                      >
                                    </button>
                                  `
                                : nothing
                            }
                            ${entityIds.map((id) => {
                              const isSelected = selectedSet.has(id);
                              return html`
                                <button
                                  type="button"
                                  class="announce-chip ${isSelected ? "active" : ""}"
                                  aria-pressed="${String(isSelected)}"
                                  @click=${() => this._toggleAnnounceTarget(id)}
                                >
                                  <ha-icon .icon=${getTargetIcon(id)}></ha-icon>
                                  <span class="announce-chip-label">${getTargetLabel(id)}</span>
                                </button>
                              `;
                            })}
                          </div>
                        </div>
                      `
                    : nothing
                }
                ${
                  presets.length > 0
                    ? html`
                        <div class="announce-section">
                          <div class="announce-section-label">
                            ${localize("card.announce.presets")}
                          </div>
                          <div class="announce-presets">
                            ${presets.map(
                              (preset) => html`
                                <button
                                  type="button"
                                  class="announce-preset-btn"
                                  title=${preset}
                                  ?disabled=${isSending || selectedTargets.length === 0}
                                  @click=${() => this._sendAnnouncement(preset)}
                                >
                                  <ha-icon icon="mdi:bullhorn-outline"></ha-icon>
                                  <span class="announce-preset-label">${preset}</span>
                                </button>
                              `
                            )}
                          </div>
                        </div>
                      `
                    : nothing
                }
              `
        }
      </div>
    </div>
  `;
}
