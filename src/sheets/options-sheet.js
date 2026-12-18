import { html, nothing } from "lit";
import { localize } from "../localize/localize.js";
import { renderChipRow } from "../chip-row.js";
import { isValidArtworkUrl } from "../yamp-utils.js";
import { normalizeMenuQuickBar, normalizeMenuStyle } from "../config-schema.js";
import { extractMassQueueControlEntities } from "../controllers/queue-controller.js";

/**
 * Determine whether the Players/Grouping menu option should be visible for a card instance.
 * @param {import("../types.d.ts").YetAnotherMediaPlayerCard} card
 * @returns {boolean}
 */
function shouldShowPlayersMenuOption(card) {
  if (card._isMenuOptionHidden?.("group_players") || card._isMenuOptionHidden?.("players")) {
    return false;
  }
  const totalEntities = card.entityIds?.length || 0;
  const canSearchPlayers = card.config?.show_player_search !== false;
  return totalEntities >= 1 && !(totalEntities <= 1 && !canSearchPlayers);
}

/**
 * Partition built-in menu items and custom actions into Quick Bar favorites vs. remaining items.
 * @template {{ id: string, label: string, icon: string, onClick: () => void, kind: "quick" | "sheet", section: "media" | "playback" | "device" | "display", active?: boolean, isToggle?: boolean, detail?: string }} TBuiltIn
 * @template {{ action: any, idx: number, label: string, onClick: () => void }} TCustom
 * @param {TBuiltIn[]} builtInItems
 * @param {TCustom[]} customActions
 * @param {any} rawQuickBar
 * @returns {{
 *   quickItems: Array<{ id: string, label: string, icon: string, onClick: () => void, active?: boolean, isToggle?: boolean, detail?: string }>,
 *   sheetItems: TBuiltIn[],
 *   remainingCustomActions: TCustom[],
 * }}
 */
export function partitionQuickBarItems(builtInItems, customActions, rawQuickBar) {
  const quickBarKeys = normalizeMenuQuickBar(rawQuickBar);
  const builtInById = new Map((builtInItems || []).map((item) => [item.id, item]));
  const safeCustomActions = customActions || [];
  const usedBuiltInIds = new Set();
  const usedCustomIndices = new Set();
  /** @type {Array<{ id: string, label: string, icon: string, onClick: () => void, active?: boolean, isToggle?: boolean, detail?: string }>} */
  const quickItems = [];

  const matchesCustomAction = (custom, lowerKey) =>
    [
      custom.action?.id,
      custom.action?.name,
      custom.action?.label,
      custom.action?.action,
      custom.action?.service,
      custom.label,
    ].some(
      (candidate) => typeof candidate === "string" && candidate.trim().toLowerCase() === lowerKey
    );

  for (const key of quickBarKeys) {
    const builtInItem = builtInById.get(key);
    if (builtInItem && !usedBuiltInIds.has(key)) {
      quickItems.push(builtInItem);
      usedBuiltInIds.add(key);
      continue;
    }
    const lowerKey = key.toLowerCase();
    const matchedCustom = safeCustomActions.find(
      (custom) => !usedCustomIndices.has(custom.idx) && matchesCustomAction(custom, lowerKey)
    );
    if (matchedCustom) {
      quickItems.push({
        id: `custom_${matchedCustom.idx}`,
        label: matchedCustom.label || key,
        icon: matchedCustom.action?.icon || "",
        onClick: matchedCustom.onClick,
        active: false,
      });
      usedCustomIndices.add(matchedCustom.idx);
    }
  }

  return {
    quickItems,
    sheetItems: (builtInItems || []).filter((item) => !usedBuiltInIds.has(item.id)),
    remainingCustomActions: safeCustomActions.filter(({ idx }) => !usedCustomIndices.has(idx)),
  };
}

/**
 * @param {import("lit").TemplateResult} closeHeader
 * @param {string} menuClasses
 * @param {any[]} builtInItems
 * @param {any[]} visibleCustomActions
 */
function renderListMainMenu(closeHeader, menuClasses, builtInItems, visibleCustomActions) {
  return html`
    ${closeHeader}
    <div class=${menuClasses} style="display:flex; flex-direction:column;">
      ${builtInItems.map(
        (item) => html`
          <button
            type="button"
            class="entity-options-item"
            aria-pressed=${item.isToggle ? (item.active ? "true" : "false") : nothing}
            @click=${item.onClick}
          >
            ${item.label}
          </button>
        `
      )}
      ${
        visibleCustomActions.length
          ? html`
              ${visibleCustomActions.map(
                ({ action, label, onClick }) => html`
                  <button
                    type="button"
                    class="entity-options-item menu-action-item"
                    @click=${onClick}
                  >
                    ${
                      action.icon
                        ? html`<ha-icon class="menu-action-icon" .icon=${action.icon}></ha-icon>`
                        : nothing
                    }
                    ${label ? html`<span class="menu-action-label">${label}</span>` : nothing}
                  </button>
                `
              )}
            `
          : nothing
      }
    </div>
  `;
}

/**
 * @param {import("lit").TemplateResult} closeHeader
 * @param {string} menuClasses
 * @param {any[]} builtInItems
 * @param {any[]} visibleCustomActions
 * @param {any} rawQuickBar
 */
function renderHybridMainMenu(
  closeHeader,
  menuClasses,
  builtInItems,
  visibleCustomActions,
  rawQuickBar
) {
  const { quickItems, sheetItems, remainingCustomActions } = partitionQuickBarItems(
    builtInItems,
    visibleCustomActions,
    rawQuickBar
  );
  const primarySheetItems = sheetItems.filter((item) => item.section !== "playback");
  const playbackItems = sheetItems.filter((item) => item.section === "playback");

  const renderTileButton = (item) => html`
    <button
      type="button"
      class="menu-tile-btn ${item.active ? "is-active" : ""}"
      aria-pressed=${item.isToggle ? (item.active ? "true" : "false") : nothing}
      @click=${item.onClick}
    >
      <ha-icon class="menu-tile-icon" icon=${item.icon}></ha-icon>
      <span class="menu-tile-text">
        <span class="menu-tile-label">${item.label}</span>
        ${item.detail ? html`<span class="menu-tile-detail">${item.detail}</span>` : nothing}
      </span>
    </button>
  `;

  return html`
    ${closeHeader}
    <div class=${menuClasses}>
      ${
        quickItems.length
          ? html`
              <div class="menu-quick-bar">
                ${quickItems.map(
                  (item) => html`
                    <button
                      type="button"
                      class="menu-quick-pill ${item.active ? "is-active" : ""}"
                      aria-pressed=${item.isToggle ? (item.active ? "true" : "false") : nothing}
                      @click=${item.onClick}
                    >
                      ${
                        item.icon
                          ? html`<ha-icon
                              class="menu-quick-pill-icon"
                              .icon=${item.icon}
                            ></ha-icon>`
                          : nothing
                      }
                      ${
                        item.label
                          ? html`<span class="menu-quick-pill-label">${item.label}</span>`
                          : nothing
                      }
                    </button>
                  `
                )}
              </div>
            `
          : nothing
      }
      ${
        primarySheetItems.length
          ? html` <div class="menu-tile-grid">${primarySheetItems.map(renderTileButton)}</div> `
          : nothing
      }
      ${
        playbackItems.length
          ? html`
              <div class="menu-section">
                <div class="menu-section-header">${localize("card.menu.section_playback")}</div>
                <div class="menu-tile-grid">${playbackItems.map(renderTileButton)}</div>
              </div>
            `
          : nothing
      }
      ${
        remainingCustomActions.length
          ? html`
              <div class="menu-section">
                <div class="menu-section-header">${localize("card.menu.section_actions")}</div>
                <div class="menu-custom-grid">
                  ${remainingCustomActions.map(
                    ({ action, label, onClick }) => html`
                      <button
                        type="button"
                        class="menu-tile-btn menu-custom-tile"
                        @click=${onClick}
                      >
                        ${
                          action.icon
                            ? html`<ha-icon class="menu-tile-icon" .icon=${action.icon}></ha-icon>`
                            : nothing
                        }
                        ${label ? html`<span class="menu-tile-label">${label}</span>` : nothing}
                      </button>
                    `
                  )}
                </div>
              </div>
            `
          : nothing
      }
    </div>
  `;
}

/**
 * @param {import("lit").TemplateResult} closeHeader
 * @param {string} menuClasses
 * @param {any[]} builtInItems
 * @param {any[]} visibleCustomActions
 */
function renderGridMainMenu(closeHeader, menuClasses, builtInItems, visibleCustomActions) {
  return html`
    ${closeHeader}
    <div class=${menuClasses}>
      <div class="menu-icon-grid">
        ${builtInItems.map(
          (item) => html`
            <button
              type="button"
              class="menu-icon-tile ${item.active ? "is-active" : ""}"
              aria-pressed=${item.isToggle ? (item.active ? "true" : "false") : nothing}
              @click=${item.onClick}
            >
              <ha-icon class="menu-icon-tile-icon" icon=${item.icon}></ha-icon>
              <span class="menu-tile-label">${item.label}</span>
              ${item.detail ? html`<span class="menu-tile-detail">${item.detail}</span>` : nothing}
            </button>
          `
        )}
        ${visibleCustomActions.map(
          ({ action, label, onClick }) => html`
            <button type="button" class="menu-icon-tile menu-custom-tile" @click=${onClick}>
              ${
                action.icon
                  ? html`<ha-icon class="menu-icon-tile-icon" .icon=${action.icon}></ha-icon>`
                  : nothing
              }
              ${label ? html`<span class="menu-tile-label">${label}</span>` : nothing}
            </button>
          `
        )}
      </div>
    </div>
  `;
}

/**
 * @param {import("lit").TemplateResult} closeHeader
 * @param {string} menuClasses
 * @param {any[]} builtInItems
 * @param {any[]} visibleCustomActions
 */
function renderGroupedMainMenu(closeHeader, menuClasses, builtInItems, visibleCustomActions) {
  const sectionOrder = [
    { key: "media", label: localize("card.menu.section_media") },
    { key: "playback", label: localize("card.menu.section_playback") },
    { key: "device", label: localize("card.menu.section_device") },
    { key: "display", label: localize("card.menu.section_display") },
  ];

  return html`
    ${closeHeader}
    <div class=${menuClasses}>
      ${sectionOrder.map(({ key, label: sectionLabel }) => {
        const items = builtInItems.filter((item) => item.section === key);
        if (!items.length) return nothing;
        return html`
          <div class="menu-section">
            <div class="menu-section-header">${sectionLabel}</div>
            <div class="menu-section-card">
              ${items.map(
                (item) => html`
                  <button
                    type="button"
                    class="menu-group-row ${item.active ? "is-active" : ""}"
                    aria-pressed=${item.isToggle ? (item.active ? "true" : "false") : nothing}
                    @click=${item.onClick}
                  >
                    <span class="menu-group-row-main">
                      <ha-icon class="menu-group-row-icon" icon=${item.icon}></ha-icon>
                      <span class="menu-group-row-label">${item.label}</span>
                    </span>
                    <span class="menu-group-row-meta">
                      ${
                        item.detail
                          ? html`<span class="menu-group-row-detail">${item.detail}</span>`
                          : nothing
                      }
                      ${
                        item.kind === "sheet"
                          ? html`
                              <ha-icon
                                class="menu-group-row-chevron"
                                icon="mdi:chevron-right"
                              ></ha-icon>
                            `
                          : item.active
                            ? html`
                                <ha-icon class="menu-group-row-check" icon="mdi:check"></ha-icon>
                              `
                            : nothing
                      }
                    </span>
                  </button>
                `
              )}
            </div>
          </div>
        `;
      })}
      ${
        visibleCustomActions.length
          ? html`
              <div class="menu-section">
                <div class="menu-section-header">${localize("card.menu.section_actions")}</div>
                <div class="menu-section-card">
                  ${visibleCustomActions.map(
                    ({ action, label, onClick }) => html`
                      <button type="button" class="menu-group-row" @click=${onClick}>
                        <span class="menu-group-row-main">
                          ${
                            action.icon
                              ? html`
                                  <ha-icon
                                    class="menu-group-row-icon"
                                    .icon=${action.icon}
                                  ></ha-icon>
                                `
                              : nothing
                          }
                          ${
                            label
                              ? html`<span class="menu-group-row-label">${label}</span>`
                              : nothing
                          }
                        </span>
                      </button>
                    `
                  )}
                </div>
              </div>
            `
          : nothing
      }
    </div>
  `;
}

/**
 * Assemble built-in options menu items for the active card state.
 * Exported so automated tests can assert parity with `BUILT_IN_MENU_OPTIONS`.
 * @param {import("../types.d.ts").YetAnotherMediaPlayerCard} card
 * @param {object} [options={}]
 * @param {string[]} [options.sourceList=[]]
 * @param {string[]} [options.soundModeList=[]]
 * @param {string | null} [options.currentSoundMode=null]
 * @returns {Array<{id: string, label: string, icon: string, onClick: () => void, kind: "quick" | "sheet", section: "media" | "playback" | "device" | "display", active?: boolean, isToggle?: boolean, detail?: string}>}
 */
export function collectBuiltInMenuItems(
  card,
  { sourceList = [], soundModeList = [], currentSoundMode = null } = {}
) {
  const currentSource =
    card.currentStateObj?.attributes?.source ||
    card.currentPlaybackStateObj?.attributes?.source ||
    "";

  /** @type {Array<{id: string, label: string, icon: string, onClick: () => void, kind: "quick" | "sheet", section: "media" | "playback" | "device" | "display", active?: boolean, isToggle?: boolean, detail?: string}>} */
  const builtInItems = [];

  if (!card._isMenuOptionHidden?.("more_info")) {
    builtInItems.push({
      id: "more_info",
      label: localize("card.menu.more_info"),
      icon: "mdi:information-outline",
      kind: "quick",
      section: "device",
      onClick: () => {
        const resolvedEntities = card._getResolvedEntitiesForCurrentChip();
        if (resolvedEntities.length === 1) {
          card._openMoreInfoForEntity(resolvedEntities[0]);
          card._showEntityOptions = false;
        } else {
          card._showResolvedEntities = true;
        }
        card.requestUpdate();
      },
    });
  }

  if (!card._isMenuOptionHidden?.("search")) {
    builtInItems.push({
      id: "search",
      label: localize("common.search"),
      icon: "mdi:magnify",
      kind: "sheet",
      section: "media",
      onClick: () => card._showSearchSheetInOptions(),
    });
  }

  if (!card._isMenuOptionHidden?.("source") && Array.isArray(sourceList) && sourceList.length > 0) {
    builtInItems.push({
      id: "source",
      label: localize("card.menu.source"),
      icon: "mdi:import",
      kind: "sheet",
      section: "media",
      detail: currentSource || "",
      onClick: () => card._openSourceList(),
    });
  }

  if (
    !card._isMenuOptionHidden?.("sound_mode") &&
    Array.isArray(soundModeList) &&
    soundModeList.length > 0
  ) {
    builtInItems.push({
      id: "sound_mode",
      label: localize("card.menu.sound_mode"),
      icon: "mdi:surround-sound",
      kind: "sheet",
      section: "playback",
      detail: currentSoundMode || "",
      onClick: () => card._openSoundModeList(),
    });
  }

  if (shouldShowPlayersMenuOption(card)) {
    builtInItems.push({
      id: "group_players",
      label: localize("card.menu.players") || localize("card.menu.group_players") || "Players",
      icon: "mdi:speaker-multiple",
      kind: "sheet",
      section: "media",
      onClick: () => card._openGrouping(),
    });
  }

  if (!card._isMenuOptionHidden?.("remote_controls") && card._hasRemoteControlSupport()) {
    builtInItems.push({
      id: "remote_controls",
      label: localize("card.menu.remote_controls"),
      icon: "mdi:remote",
      kind: "sheet",
      section: "device",
      onClick: () => card._openRemoteControl(),
    });
  }

  if (!card._isMenuOptionHidden?.("announce") && Boolean(card._getTtsEntity?.())) {
    builtInItems.push({
      id: "announce",
      label: localize("card.menu.announce"),
      icon: "mdi:bullhorn-outline",
      kind: "sheet",
      section: "device",
      onClick: () => card._openAnnounceSheet(),
    });
  }

  if (!card._isMenuOptionHidden?.("lyrics") && !card._alwaysCollapsed) {
    builtInItems.push({
      id: "lyrics",
      label: localize(card._lyricsActive ? "card.menu.hide_lyrics" : "card.menu.show_lyrics"),
      icon: "mdi:script-text-outline",
      kind: "quick",
      section: "display",
      isToggle: true,
      active: Boolean(card._lyricsActive),
      onClick: () => {
        if (card._lyricsController?.toggle) {
          card._lyricsController.toggle();
        } else {
          card._lyricsActive = !card._lyricsActive;
          if (card._lyricsActive) {
            card._fetchLyrics();
          }
        }
        card._dismissWithAnimation();
      },
    });
  }

  if (!card._isMenuOptionHidden?.("full_screen")) {
    builtInItems.push({
      id: "full_screen",
      label: localize(card._isFullScreen ? "card.menu.exit_full_screen" : "card.menu.full_screen"),
      icon: card._isFullScreen ? "mdi:fullscreen-exit" : "mdi:fullscreen",
      kind: "quick",
      section: "display",
      isToggle: true,
      active: Boolean(card._isFullScreen),
      onClick: () => {
        card._toggleFullScreen();
        card._showEntityOptions = false;
        card.requestUpdate();
      },
    });
  }

  if (card.config?.disable_mass_queue !== true && card._massQueueAvailable) {
    const maEntityId =
      card._queueController?.resolveMassQueueTargetEntityId?.() ??
      card._getMusicAssistantState?.()?.entity_id;
    const controlEntities = extractMassQueueControlEntities(
      card._queueController?.getCachedEntityInfo?.(maEntityId),
      card.hass?.states
    );
    /** @type {Array<{ key: string, icon: string }>} */
    const switchControls = [
      { key: "crossfade", icon: "mdi:shuffle-variant" },
      { key: "autoplay", icon: "mdi:playlist-play" },
      { key: "night_mode", icon: "mdi:weather-night" },
      { key: "speech_enhancement", icon: "mdi:account-voice" },
      { key: "loudness", icon: "mdi:volume-high" },
    ];
    for (const { key, icon } of switchControls) {
      const entityId = controlEntities[key];
      if (!entityId || card._isMenuOptionHidden?.(key)) continue;
      builtInItems.push({
        id: key,
        label: localize(`card.menu.${key}`),
        icon,
        kind: "quick",
        section: "playback",
        isToggle: true,
        active: card.hass?.states?.[entityId]?.state === "on",
        onClick: () => {
          card.hass?.callService("switch", "toggle", { entity_id: entityId });
        },
      });
    }
  }

  return builtInItems;
}

/**
 * Render the main options menu (More info, search, source, sound mode, transfer queue, group players, remote, lyrics, custom actions).
 * @this {import("../types.d.ts").YetAnotherMediaPlayerCard}
 * @param {string[]} sourceList
 * @param {Array<{action: any, idx: number}>} [menuOnlyActions=[]]
 * @param {boolean} [showChipsInMenu=false]
 * @param {string[]} [soundModeList=[]]
 * @param {string|null} [currentSoundMode=null]
 */
export function renderMainMenu(
  sourceList,
  menuOnlyActions = [],
  showChipsInMenu = false,
  soundModeList = [],
  currentSoundMode = null
) {
  const effectiveStyle = normalizeMenuStyle(this.config?.menu_style);
  const isCompact = this._collapsedMode === "mini";

  const closeHeader = html`
    <div class="entity-options-header">
      <button
        type="button"
        class="entity-options-item close-item"
        @click=${() => this._closeEntityOptions()}
      >
        ${localize("common.close")}
      </button>
      <div class="entity-options-divider"></div>
    </div>
  `;

  const builtInItems = collectBuiltInMenuItems(this, {
    sourceList,
    soundModeList,
    currentSoundMode,
  });

  const visibleCustomActions = (menuOnlyActions || [])
    .filter(({ action }) => !this._isMenuActionHidden?.(action))
    .map(({ action, idx }) => ({
      action,
      idx,
      label: this._getActionLabel(action),
      onClick: () => this._onMenuActionClick(idx),
    }));

  const menuClasses = `entity-options-menu entity-options-scroll menu-style-${effectiveStyle}${
    isCompact ? " menu-compact" : ""
  }${showChipsInMenu ? " chips-in-menu" : ""}`;

  if (effectiveStyle === "list") {
    return renderListMainMenu(closeHeader, menuClasses, builtInItems, visibleCustomActions);
  }
  if (effectiveStyle === "hybrid") {
    return renderHybridMainMenu(
      closeHeader,
      menuClasses,
      builtInItems,
      visibleCustomActions,
      this.config?.menu_quick_bar
    );
  }
  if (effectiveStyle === "grid") {
    return renderGridMainMenu(closeHeader, menuClasses, builtInItems, visibleCustomActions);
  }
  return renderGroupedMainMenu(closeHeader, menuClasses, builtInItems, visibleCustomActions);
}

/**
 * Render the Group Players menu button in the main options menu if multi-player grouping is supported.
 * @this {import("../types.d.ts").YetAnotherMediaPlayerCard}
 * @param {boolean} [isGridMode=false]
 */
export function renderGroupingMenuOption(isGridMode = false) {
  if (!shouldShowPlayersMenuOption(this)) {
    return nothing;
  }

  const label = localize("card.menu.players") || localize("card.menu.group_players") || "Players";

  if (isGridMode) {
    return html`
      <button
        type="button"
        class="entity-options-item menu-action-item"
        @click=${() => this._openGrouping()}
      >
        <ha-icon class="menu-action-icon" icon="mdi:speaker-multiple"></ha-icon>
        <span class="menu-action-label">${label}</span>
      </button>
    `;
  }
  return html`
    <button type="button" class="entity-options-item" @click=${() => this._openGrouping()}>
      ${label}
    </button>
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
              ? this._renderMainMenu(
                  sourceList,
                  menuOnlyActions,
                  showChipsInMenu,
                  soundModeList,
                  currentSoundMode
                )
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
