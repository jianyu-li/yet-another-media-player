import { html, nothing } from "lit";
import { localize } from "../localize/localize.js";
import { renderChipRow } from "../chip-row.js";
import { isValidArtworkUrl } from "../yamp-utils.js";

/**
 * Render the main options menu (More info, search, source, sound mode, transfer queue, group players, remote, lyrics, custom actions).
 * @this {import("../types.d.ts").YetAnotherMediaPlayerCard}
 * @param {string[]} sourceList
 * @param {Array<{action: any, idx: number}>} menuOnlyActions
 * @param {boolean} showChipsInMenu
 * @param {string[]} [soundModeList=[]]
 */
export function renderMainMenu(sourceList, menuOnlyActions, showChipsInMenu, soundModeList = []) {
  const isGridMode = this._isGridMode;
  const renderMenuItem = (label, icon, onClick) => {
    if (isGridMode) {
      return html`
        <button class="entity-options-item menu-action-item" @click=${onClick}>
          <ha-icon class="menu-action-icon" icon=${icon}></ha-icon>
          <span class="menu-action-label">${label}</span>
        </button>
      `;
    }
    return html` <button class="entity-options-item" @click=${onClick}>${label}</button> `;
  };

  return html`
    <div class="entity-options-header">
      <button class="entity-options-item close-item" @click=${() => this._closeEntityOptions()}>
        ${localize("common.close")}
      </button>
      <div class="entity-options-divider"></div>
    </div>
    <div
      class="entity-options-menu ${showChipsInMenu ? "chips-in-menu" : ""} ${
        isGridMode ? "grid-menu" : "entity-options-scroll"
      }"
      style="${!isGridMode ? "display:flex; flex-direction:column;" : ""}"
    >
      ${
        !this._isMenuOptionHidden?.("more_info")
          ? renderMenuItem(localize("card.menu.more_info"), "mdi:information-outline", () => {
              const resolvedEntities = this._getResolvedEntitiesForCurrentChip();
              if (resolvedEntities.length === 1) {
                this._openMoreInfoForEntity(resolvedEntities[0]);
                this._showEntityOptions = false;
              } else {
                this._showResolvedEntities = true;
              }
              this.requestUpdate();
            })
          : nothing
      }
      ${
        !this._isMenuOptionHidden?.("search")
          ? renderMenuItem(localize("common.search"), "mdi:magnify", () => {
              this._showSearchSheetInOptions();
            })
          : nothing
      }
      ${
        !this._isMenuOptionHidden?.("source") && Array.isArray(sourceList) && sourceList.length > 0
          ? renderMenuItem(localize("card.menu.source"), "mdi:import", () => this._openSourceList())
          : nothing
      }
      ${
        !this._isMenuOptionHidden?.("sound_mode") &&
        Array.isArray(soundModeList) &&
        soundModeList.length > 0
          ? renderMenuItem(localize("card.menu.sound_mode"), "mdi:surround-sound", () =>
              this._openSoundModeList()
            )
          : nothing
      }
      ${this._renderGroupingMenuOption(isGridMode)}
      ${
        !this._isMenuOptionHidden?.("remote_controls") && this._hasRemoteControlSupport()
          ? renderMenuItem(localize("card.menu.remote_controls"), "mdi:remote", () =>
              this._openRemoteControl()
            )
          : nothing
      }
      ${
        !this._isMenuOptionHidden?.("announce") && Boolean(this._getTtsEntity?.())
          ? renderMenuItem(localize("card.menu.announce"), "mdi:bullhorn-outline", () =>
              this._openAnnounceSheet()
            )
          : nothing
      }
      ${
        !this._isMenuOptionHidden?.("lyrics") && !this._alwaysCollapsed
          ? renderMenuItem(
              localize(this._lyricsActive ? "card.menu.hide_lyrics" : "card.menu.show_lyrics"),
              "mdi:script-text-outline",
              () => {
                if (this._lyricsController?.toggle) {
                  this._lyricsController.toggle();
                } else {
                  this._lyricsActive = !this._lyricsActive;
                  if (this._lyricsActive) {
                    this._fetchLyrics();
                  }
                }
                this._dismissWithAnimation();
              }
            )
          : nothing
      }
      ${
        !this._isMenuOptionHidden?.("full_screen")
          ? renderMenuItem(
              localize(this._isFullScreen ? "card.menu.exit_full_screen" : "card.menu.full_screen"),
              this._isFullScreen ? "mdi:fullscreen-exit" : "mdi:fullscreen",
              () => {
                this._toggleFullScreen();
                this._showEntityOptions = false;
                this.requestUpdate();
              }
            )
          : nothing
      }
      ${
        menuOnlyActions.length
          ? html`
              ${menuOnlyActions
                .filter(({ action }) => !this._isMenuActionHidden?.(action))
                .map(({ action, idx }) => {
                  const label = this._getActionLabel(action);
                  return html`
                    <button
                      class="entity-options-item menu-action-item"
                      @click=${() => this._onMenuActionClick(idx)}
                    >
                      ${
                        action.icon
                          ? html`
                              <ha-icon class="menu-action-icon" .icon=${action.icon}></ha-icon>
                            `
                          : nothing
                      }
                      ${label ? html`<span class="menu-action-label">${label}</span>` : nothing}
                    </button>
                  `;
                })}
            `
          : nothing
      }
    </div>
  `;
}

/**
 * Render the Group Players menu button in the main options menu if multi-player grouping is supported.
 * @this {import("../types.d.ts").YetAnotherMediaPlayerCard}
 * @param {boolean} [isGridMode=false]
 */
export function renderGroupingMenuOption(isGridMode = false) {
  if (this._isMenuOptionHidden?.("group_players") || this._isMenuOptionHidden?.("players")) {
    return nothing;
  }
  const totalEntities = this.entityIds?.length || 0;
  const canSearchPlayers = this.config?.show_player_search !== false;
  if (totalEntities < 1 || (totalEntities <= 1 && !canSearchPlayers)) return nothing;

  const label = localize("card.menu.players") || localize("card.menu.group_players") || "Players";

  if (isGridMode) {
    return html`
      <button class="entity-options-item menu-action-item" @click=${() => this._openGrouping()}>
        <ha-icon class="menu-action-icon" icon="mdi:speaker-multiple"></ha-icon>
        <span class="menu-action-label">${label}</span>
      </button>
    `;
  }
  return html`
    <button class="entity-options-item" @click=${() => this._openGrouping()}>${label}</button>
  `;
}

/**
 * Render the outer Entity Options overlay container, sub-sheet content switcher, and persistent bottom media controls.
 * @this {import("../types.d.ts").YetAnotherMediaPlayerCard}
 * @param {object} props
 * @param {boolean} props.showChipsInMenu
 * @param {boolean} props.reserveChipSpaceInMenu
 * @param {boolean} props.effectivePinHeaders
 * @param {string[]} props.sourceList
 * @param {string[]} [props.soundModeList]
 * @param {string|null} [props.currentSoundMode]
 * @param {Array<{action: any, idx: number}>} props.menuOnlyActions
 * @param {boolean} props.showSearchHeaders
 * @param {string[]} props.sourceLetters
 * @param {Set<string>} props.availableSourceFirstLetters
 * @param {boolean} props.shouldShowPersistentControls
 * @param {any} props.persistentArt
 * @param {any} props.selectedArt
 * @param {number} [props.backgroundFade]
 */
export function renderOptionsOverlay(props) {
  const {
    showChipsInMenu,
    reserveChipSpaceInMenu,
    effectivePinHeaders,
    sourceList,
    soundModeList = [],
    currentSoundMode = null,
    menuOnlyActions,
    showSearchHeaders,
    sourceLetters,
    availableSourceFirstLetters,
    shouldShowPersistentControls,
    persistentArt,
    selectedArt,
    backgroundFade,
  } = props;

  const effectiveFade = backgroundFade ?? this._getBackgroundFade?.() ?? 75;

  return html`
    <div
      class="entity-options-overlay entity-options-overlay-opening"
      style="--yamp-background-fade: ${effectiveFade}%; background: color-mix(in srgb, var(--yamp-overlay-base, #000) ${effectiveFade}%, transparent);"
      @click=${(e) => this._closeEntityOptions(e)}
    >
      <div
        class="entity-options-container entity-options-container-opening"
        style="${this._showSearchInSheet ? "height:100%;" : ""}"
      >
        <div
          class="entity-options-sheet${
            showChipsInMenu || reserveChipSpaceInMenu ? " chips-mode" : ""
          }${this._showSearchInSheet ? " search-mode" : ""} entity-options-sheet-opening"
          @click=${(e) => e.stopPropagation()}
          data-pin-search-headers="${effectivePinHeaders}"
        >
          ${
            showChipsInMenu || reserveChipSpaceInMenu
              ? html`
                  <div
                    class="entity-options-chips-wrapper"
                    style="${
                      reserveChipSpaceInMenu && !showChipsInMenu
                        ? "visibility:hidden;pointer-events:none;"
                        : ""
                    }"
                    @click=${(e) => e.stopPropagation()}
                  >
                    <div class="chip-row entity-options-chips-strip">
                      ${renderChipRow(this._getChipRowProps())}
                    </div>
                  </div>
                `
              : nothing
          }
          ${
            !this._showGrouping &&
            !this._showSourceList &&
            !this._showSoundModeList &&
            !this._showAnnounceSheet &&
            !this._showSearchInSheet &&
            !this._showResolvedEntities &&
            !this._showTransferQueue &&
            !this._showRemoteControl
              ? this._renderMainMenu(sourceList, menuOnlyActions, showChipsInMenu, soundModeList)
              : this._showRemoteControl
                ? this._renderRemoteControlSheet()
                : this._showGrouping || this._showTransferQueue
                  ? this._renderGroupingSheet()
                  : this._showResolvedEntities
                    ? this._renderResolvedEntitiesSheet()
                    : this._showSearchInSheet
                      ? this._renderSearchInOptions(showSearchHeaders, effectivePinHeaders)
                      : this._showAnnounceSheet
                        ? this._renderAnnounceSheet()
                        : this._showSoundModeList
                          ? this._renderSoundModeSheet(soundModeList, currentSoundMode)
                          : this._renderSourceListSheet(
                              sourceList,
                              sourceLetters,
                              availableSourceFirstLetters
                            )
          }
        </div>
      </div>
      <!-- Persistent Media Controls Section - Outside Scrollable Area -->
      ${
        shouldShowPersistentControls
          ? html`
              <div class="persistent-media-controls" @click=${(e) => e.stopPropagation()}>
                <div class="persistent-controls-artwork">
                  ${(() => {
                    const artwork = persistentArt?.url ? persistentArt : selectedArt;
                    return artwork?.url && isValidArtworkUrl(artwork.url)
                      ? html`
                          <img
                            src="${artwork.url}"
                            alt="${localize("common.album_art")}"
                            class="persistent-artwork"
                            onerror="this.style.display='none'"
                          />
                        `
                      : html`
                          <div class="persistent-artwork-placeholder">
                            <ha-icon icon="mdi:music"></ha-icon>
                          </div>
                        `;
                  })()}
                </div>
                <div class="persistent-controls-buttons" style="position: relative;">
                  <button
                    class="persistent-control-btn"
                    @click=${() => this._onControlClick("prev")}
                    title="${localize("card.media_controls.previous")}"
                  >
                    <ha-icon icon="mdi:skip-previous"></ha-icon>
                  </button>
                  <button
                    class="persistent-control-btn"
                    @click=${() => this._onControlClick("play_pause")}
                    title="${localize("card.media_controls.play_pause")}"
                  >
                    <ha-icon
                      icon=${
                        this._isEntityPlaying(this.currentPlaybackStateObj)
                          ? "mdi:pause"
                          : "mdi:play"
                      }
                    ></ha-icon>
                  </button>
                  <button
                    class="persistent-control-btn"
                    @click=${() => this._onControlClick("next")}
                    title="${localize("card.media_controls.next")}"
                  >
                    <ha-icon icon="mdi:skip-next"></ha-icon>
                  </button>
                  ${(() => {
                    const showQueueOps =
                      !this.config.hide_reorder_progress &&
                      !this.config.hide_menu_player &&
                      this._queueOpsTotal > 0;
                    if (showQueueOps) {
                      return html`
                        <div
                          class="queue-ops-progress"
                          style="position: absolute !important; bottom: -20px !important; left: 50% !important; transform: translate(-50%, 0) !important; z-index: 1000 !important; width: max-content !important; pointer-events: none !important; color: var(--search-text-secondary) !important;"
                        >
                          ${localize("search.reordering") || "Re-ordering"}
                          ${this._queueOpsCompleted} / ${this._queueOpsTotal}
                        </div>
                      `;
                    }
                    const showLyricsFinding =
                      this._lyricsActive && !this._isIdle && this._fetchingLyrics;
                    if (showLyricsFinding) {
                      return html`
                        <div
                          class="queue-ops-progress"
                          style="position: absolute !important; bottom: -20px !important; left: 50% !important; transform: translate(-50%, 0) !important; z-index: 1000 !important; width: max-content !important; pointer-events: none !important; color: var(--search-text-secondary) !important;"
                        >
                          ${localize("lyrics.finding")}
                        </div>
                      `;
                    }
                    return nothing;
                  })()}
                </div>
                ${(() => {
                  const idx = this._selectedIndex;
                  const volumeEntity = this._getVolumeEntity(idx);
                  if (!volumeEntity) return nothing;

                  const isRemote = volumeEntity.startsWith && volumeEntity.startsWith("remote.");
                  const volumeState = this.currentVolumeStateObj;
                  const volumeLevel = Number(volumeState?.attributes?.volume_level ?? 0);
                  const isHoldActive = this._volumeHoldController?.active;
                  const effectiveVol = isHoldActive
                    ? this._volumeHoldController.value
                    : volumeLevel;
                  const percentLabel = !isRemote
                    ? `${Math.round((effectiveVol || 0) * 100)}%`
                    : null;

                  if (this._getEffectiveVolumeMode() === "hidden") return nothing;

                  const canHold = this._canUseVolumeHold?.(true);
                  const holdHandlers = canHold ? this._volumeHoldController : null;

                  return html`
                    <div
                      class="persistent-volume-stepper ${holdHandlers ? "vol-stepper-holdable" : ""}"
                      @pointerdown=${holdHandlers?.onPointerDown}
                      @pointermove=${holdHandlers?.onPointerMove}
                      @pointerup=${holdHandlers?.onPointerUp}
                      @pointercancel=${holdHandlers?.onPointerCancel}
                      @lostpointercapture=${holdHandlers?.onLostPointerCapture}
                      @contextmenu=${holdHandlers?.onContextMenu}
                      @click=${holdHandlers?.clickCapture}
                    >
                      <button
                        class="stepper-btn"
                        @click=${() => this._onVolumeStep(-1)}
                        title="${localize("common.vol_down")}"
                      >
                        –
                      </button>
                      ${
                        percentLabel
                          ? html`<span class="stepper-value">${percentLabel}</span>`
                          : nothing
                      }
                      <button
                        class="stepper-btn"
                        @click=${() => this._onVolumeStep(1)}
                        title="${localize("common.vol_up")}"
                      >
                        +
                      </button>
                    </div>
                  `;
                })()}
              </div>
            `
          : nothing
      }
    </div>
  `;
}
