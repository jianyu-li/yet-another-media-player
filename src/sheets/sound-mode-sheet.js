import { html } from "lit";
import { localize } from "../localize/localize.js";

/**
 * Render the sound mode selection sheet.
 * @this {import("../types.d.ts").YetAnotherMediaPlayerCard}
 * @param {string[]} soundModeList
 * @param {string|null} currentSoundMode
 */
export function renderSoundModeSheet(soundModeList, currentSoundMode) {
  const isGridMode = this._isGridMode;

  return html`
    <div class="entity-options-header">
      <button
        class="entity-options-item close-item"
        @click=${() => {
          if (this._quickMenuInvoke) {
            this._dismissWithAnimation();
          } else {
            this._closeSoundModeList();
          }
        }}
      >
        ${localize("common.back")}
      </button>
      <div class="entity-options-divider"></div>
    </div>
    <div class="entity-options-scroll source-list-centering-wrapper">
      <div class="source-list-sheet">
        <div class="source-list-scroll ${isGridMode ? "grid-menu" : ""}">
          ${soundModeList.map((mode) => {
            const isActive =
              currentSoundMode !== null &&
              currentSoundMode !== undefined &&
              String(mode) === String(currentSoundMode);
            if (isGridMode) {
              return html`
                <button
                  class="entity-options-item menu-action-item"
                  @click=${() => this._selectSoundMode(mode)}
                >
                  <ha-icon
                    class="menu-action-icon"
                    icon=${isActive ? "mdi:check" : "mdi:surround-sound"}
                  ></ha-icon>
                  <span class="menu-action-label">${mode}</span>
                </button>
              `;
            }
            return html`
              <div
                class="entity-options-item"
                data-sound-mode="${mode}"
                @click=${() => this._selectSoundMode(mode)}
              >
                ${mode}${isActive ? ` ${localize("card.menu.active")}` : ""}
              </div>
            `;
          })}
        </div>
      </div>
    </div>
  `;
}
