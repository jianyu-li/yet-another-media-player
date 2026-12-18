/* global __VERSION__ */
import { LitElement, html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { styleMap } from "lit/directives/style-map.js";

import { createHoldToPinHandler, renderChipRow } from "./chip-row.js";
import { renderActionChipRow } from "./action-chip-row.js";
import { renderControlsRow, countMainControls } from "./controls-row.js";
import { renderVolumeRow } from "./volume-row.js";
import { renderProgressBar } from "./progress-bar.js";
import { renderTinyCard } from "./tiny-card.js";
import { yampCardStyles } from "./yamp-card-styles.js";
import { QueueDragMixin } from "./yamp-queue-drag.js";
import "./lyrics-view.js";
import { YampMediaSessionManager } from "./yamp-media-session.js";
import {
  renderSearchOptionsOverlay,
  isTrackFavorited,
} from "./search-sheet.js";
import "./yamp-editor.js";

import { renderSourceListSheet } from "./sheets/source-selector-sheet.js";
import { renderSoundModeSheet } from "./sheets/sound-mode-sheet.js";
import { renderAnnounceSheet } from "./sheets/announce-sheet.js";
import { renderRemoteControlSheet } from "./sheets/remote-control-sheet.js";
import {
  renderGroupingSheet,
  renderTransferQueueSheet,
  renderResolvedEntitiesSheet,
} from "./sheets/device-group-sheet.js";
import {
  renderSearchInOptions,
  renderSearchSubFilters,
} from "./sheets/options-search-sheet.js";
import {
  renderMainMenu,
  renderGroupingMenuOption,
  renderOptionsOverlay,
} from "./sheets/options-sheet.js";
import { TemplateController } from "./controllers/template-controller.js";
import { LyricsController, cleanTrackMetadata } from "./controllers/lyrics-controller.js";
import { ArtworkController } from "./controllers/artwork-controller.js";
import { QueueController } from "./controllers/queue-controller.js";
import { VolumeHoldController, getVolumeIconForPercent } from "./controllers/volume-hold-controller.js";
import { SearchController } from "./controllers/search-controller.js";
import { IdleController } from "./controllers/idle-controller.js";
import {
  mediaPlay,
  mediaPause,
  mediaStop,
  mediaNextTrack,
  mediaPreviousTrack,
  mediaSeek,
  setShuffle,
  setRepeat,
  selectSource,
  selectSoundMode,
  sendTtsAnnouncement,
  togglePower,
  setVolume,
  setMute,
  sendRemoteCommand,
  sendRemoteVolumeStep,
  joinPlayers,
  unjoinPlayer,
} from "./services/ha-media-services.js";


import {
  resolveTemplateAtActionTime,
  resolveStringTemplate,
  resolveStringTemplateSync,
  evaluateJsTemplate,
  getActionPlacement,
  findAssociatedButtonEntities,
  getMusicAssistantState,
  isMusicAssistantEntity,
  isMusicAssistantMediaUri,
  isValidArtworkUrl,
  getEntityName,
  areEntitiesPlayingSameMedia,
  isPlaceholderMediaTitle,
  findPlayingUnconfiguredPlayers,
  isKioskSatellite,
  getMediaPlayerEntityIds,
  parseRemoteCommandsMap,
  resolveRemoteCommand,
  isPodcastOrAudiobook,
  resolveSoundModeSource,
  resolveTtsEntity,
  buildFontColorCssVars,
} from "./yamp-utils.js";
import { localize, setHassLanguage } from "./localize/localize.js";


import {
  SUPPORT_SEEK,
  SUPPORT_VOLUME_SET,
  SUPPORT_VOLUME_MUTE,
  SUPPORT_TURN_ON,
  SUPPORT_TURN_OFF,
  SUPPORT_STOP,
  SUPPORT_GROUPING,
  DEFAULT_PROGRESS_BAR_HEIGHT,
  DEFAULT_BACKGROUND_FADE,
  DEFAULT_DUAL_PANE_MAIN_WIDTH,
  DEFAULT_SKIP_SECONDS,
  GROUP_SELECTION_FEEDBACK_DURATION_MS,
  getTemplatePresetDefaults,
  normalizeCollapsedMode,
  normalizeCardLayout,
  CANONICAL_MENU_OPTION_MAP,
  SESSION_STORAGE_PREFIX,
  SESSION_STORAGE_TTL_MS,
  normalizeCardType,
  isOverlayCardType,
  isPlayerCardType,
  getDualPaneHiddenMenuOptions,
  resolveDualPaneConfig,
  buildSecondaryPaneConfig,
} from "./constants.js";

const ADAPTIVE_TEXT_TARGETS = Object.freeze(["details", "menu", "action_chips", "lyrics"]);
const DEFAULT_ADAPTIVE_TEXT_TARGETS = Object.freeze([...ADAPTIVE_TEXT_TARGETS]);
const ADAPTIVE_TEXT_VAR_MAP = Object.freeze({
  details: "--yamp-text-scale-details",
  menu: "--yamp-text-scale-menu",
  action_chips: "--yamp-text-scale-action-chips"
});


const GESTURE_HOLD_TIMEOUT = 500;
const GESTURE_MOVE_THRESHOLD = 15;
const GESTURE_DOUBLE_TAP_MAX_DELAY = 300;
const GESTURE_DOUBLE_TAP_IGNORE_NATIVE_DELAY = 500;
const GESTURE_TAP_DELAY = 300;
const GESTURE_SWIPE_THRESHOLD = 50;

let cachedKioskDeviceName = "";
let kioskDeviceInfoPromise = null;
export function _resetKioskSatelliteCacheForTests() {
  cachedKioskDeviceName = "";
  kioskDeviceInfoPromise = null;
}

window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === "yet-another-media-player")) {
  window.customCards.push({
    type: "yet-another-media-player",
    name: "Yet Another Media Player",
    description: "YAMP is a multi-entity media card with custom actions",
    preview: true,
    getEntitySuggestion: (hass, entityId) => {
      const domain = entityId.split(".")[0];
      if (domain !== "media_player") {
        return null;
      }
      return {
        config: { type: "custom:yet-another-media-player", entities: [entityId] },
      };
    },
  });
}

console.info(
  `%c YET-ANOTHER-MEDIA-PLAYER %c ${__VERSION__} `,
  "color: white; background: #ff9800; font-weight: bold; border-radius: 4px 0 0 4px; padding: 1px 5px;",
  "color: #ff9800; background: white; font-weight: bold; border-radius: 0 4px 4px 0; padding: 1px 5px; border: 1px solid #ff9800; border-left: none;"
);

export class YetAnotherMediaPlayerCard extends QueueDragMixin(LitElement) {

  _handleChipPointerDown(e, idx) {
    this._chipGestureStartX = e.clientX;
    this._chipGestureStartY = e.clientY;

    if (this._holdToPin && this._holdHandler) {
      this._holdHandler.pointerDown(e, idx);
    }
  }

  _applyIdleScreen() {
    this._ensureIdleController().applyIdleScreen();
  }

  _getSearchDismissBehavior() {
    return this._ensureIdleController().getSearchDismissBehavior();
  }

  _resetIdleScreen() {
    this._ensureIdleController().resetIdleScreen();
  }
  _handleChipPointerMove(e, idx) {
    if (this._holdToPin && this._holdHandler) {
      this._holdHandler.pointerMove(e, idx);
    }
  }
  _handleChipPointerUp(e, idx) {
    if (this._holdToPin && this._holdHandler) {
      this._holdHandler.pointerUp(e, idx);
    }

    // Rely on native @dblclick for mice/desktop. This manual tap logic is only needed for touch screens.
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;

    // Both @pointerup and @pointerleave trigger this method. We must ignore pointerleave to avoid fake double-clicks.
    if (e.type !== 'pointerup') return;

    const diffX = e.clientX - this._chipGestureStartX;
    const diffY = e.clientY - this._chipGestureStartY;
    const absDiffX = Math.abs(diffX);
    const absDiffY = Math.abs(diffY);
    if (absDiffX > GESTURE_MOVE_THRESHOLD || absDiffY > GESTURE_MOVE_THRESHOLD) return;

    const now = Date.now();
    const timeSinceLastTap = now - (this._lastChipTapTime || 0);
    this._lastChipTapTime = now;

    if (timeSinceLastTap < GESTURE_DOUBLE_TAP_MAX_DELAY && this._lastChipTapIdx === idx) {
      this._lastChipTapTime = 0; // reset
      this._lastChipDoubleTapTime = now;
      this._quickGroupingMode = !this._quickGroupingMode;
      this.requestUpdate();
    }
    this._lastChipTapIdx = idx;
  }
  _lastChipDoubleTapTime = 0;
  _hoveredSourceLetterIndex = null;
  // Stores the last grouping master id for group chip selection
  _lastGroupingMasterId = null;
  _cardTriggers = { tap: null, hold: null, double_tap: null, swipe_left: null, swipe_right: null };
  _debouncedVolumeTimer = null;
  _supportsFeature(stateObj, featureBit) {
    if (!stateObj || typeof stateObj.attributes.supported_features !== "number") return false;
    return (stateObj.attributes.supported_features & featureBit) !== 0;
  }

  _isGroupCapable(stateObj) {
    if (!stateObj) return false;
    if (stateObj.attributes?.mass_player_type === 'group') return false;
    if (this._supportsFeature(stateObj, SUPPORT_GROUPING)) return true;
    return Array.isArray(stateObj.attributes?.group_members);
  }

  // Returns true if entity is group-capable AND currently has members
  _isCurrentlyGrouped(stateObj) {
    if (!this._isGroupCapable(stateObj)) return false;
    return Array.isArray(stateObj?.attributes?.group_members) && stateObj.attributes.group_members.length > 1;
  }

  // Find button entities associated with a Music Assistant entity
  _findAssociatedButtonEntities(maEntityId) {
    return findAssociatedButtonEntities(this.hass, maEntityId);
  }

  /**
   * Cleans track/artist names for better matching with external APIs like LRCLIB.
   * Strips common suffixes like "- Remastered", "(feat. ...)", etc.
   */
  _cleanTrackMetadata(text) {
    return cleanTrackMetadata(text);
  }

  // Get the favorite button entity for the current Music Assistant entity
  _getFavoriteButtonEntity() {
    const obj = this.entityObjs[this._selectedIndex];
    if (!obj) return null;

    // Get the active entity (the one currently selected or playing)
    const activeEntityId = this._getActivePlaybackEntityId(this._selectedIndex);
    if (!activeEntityId) return null;

    // Check if the active entity exists
    const activeState = this.hass?.states?.[activeEntityId];
    if (!activeState) {
      return null;
    }

    if (!this._favoriteButtonCache) {
      this._favoriteButtonCache = new Map();
    }
    const currentEntities = this.hass?.entities ?? null;
    if (this._lastEntitiesRef !== currentEntities) {
      this._favoriteButtonCache.clear();
      this._lastEntitiesRef = currentEntities;
    }

    if (
      this.config?.disable_mass_queue !== true &&
      this._massQueueAvailable &&
      isMusicAssistantEntity(activeState)
    ) {
      const cachedInfo = this._queueController?.getCachedEntityInfo?.(activeEntityId);
      if (cachedInfo) {
        const mqFavorite = cachedInfo?.control_entities?.favorite;
        if (typeof mqFavorite === "string" && mqFavorite.trim() !== "") {
          const trimmedFavorite = mqFavorite.trim();
          if (this.hass?.states?.[trimmedFavorite]) {
            return trimmedFavorite;
          }
        }
      } else if (!this._queueController?.hasFreshEntityInfo?.(activeEntityId)) {
        this._queueController?.getEntityInfo?.(activeEntityId);
      }
    }

    if (this._favoriteButtonCache.has(activeEntityId)) {
      const cachedId = this._favoriteButtonCache.get(activeEntityId);
      if (!cachedId || this.hass?.states?.[cachedId]) {
        return cachedId;
      }
      this._favoriteButtonCache.delete(activeEntityId);
    }

    // Find a favorite button associated with this entity
    const buttonEntities = this._findAssociatedButtonEntities(activeEntityId);
    const favoriteButton = buttonEntities.find(btn =>
      btn.friendly_name.toLowerCase().includes('favorite') ||
      btn.friendly_name.toLowerCase().includes('like') ||
      btn.device_class === 'favorite' ||
      btn.entity_id.toLowerCase().includes('favorite')
    );
    const result = favoriteButton?.entity_id || null;
    if (result || !/** @type {any} */ (buttonEntities)._incomplete) {
      this._favoriteButtonCache.set(activeEntityId, result);
    }
    return result;
  }

  // Get the current Music Assistant state
  _getMusicAssistantState() {
    const activeEntityId = this._getActivePlaybackEntityId(this._selectedIndex);
    if (!activeEntityId) return null;

    return getMusicAssistantState(this.hass, activeEntityId);
  }

  // Check if the currently playing track is favorited
  _isCurrentTrackFavorited() {
    const obj = this.entityObjs[this._selectedIndex];
    if (!obj) return false;

    // Get the Music Assistant state (either main entity or configured MA entity)
    const maState = this._getMusicAssistantState();
    if (!maState) return false;
    if (!isMusicAssistantEntity(maState)) return false;

    const isExternalSource =
      !maState.attributes?.active_queue &&
      Boolean(maState.attributes?.app_id) &&
      maState.attributes.app_id !== "music_assistant";
    if (isExternalSource) return false;

    // Check favorite status
    const mediaContentId = maState.attributes?.media_content_id;
    if (!mediaContentId) return false;

    if (
      typeof mediaContentId === "string" &&
      mediaContentId.includes("://") &&
      !isMusicAssistantMediaUri(mediaContentId)
    ) {
      return false;
    }

    // Check if Music Assistant provides favorite status in entity attributes
    if (typeof maState.attributes?.is_favorite === 'boolean') {
      return maState.attributes.is_favorite;
    }

    // Use cached result if available (scoped by resolved MA username when available)
    const syncUsername =
      typeof this._getResolvedMusicAssistantUsernameSync === "function"
        ? this._getResolvedMusicAssistantUsernameSync(this._selectedIndex)
        : null;
    if (syncUsername !== undefined) {
      const favCacheKey = syncUsername ? `${syncUsername}::${mediaContentId}` : mediaContentId;
      if (this._favoriteStatusCache && this._favoriteStatusCache[favCacheKey] !== undefined) {
        const cached = this._favoriteStatusCache[favCacheKey];
        if (typeof cached === 'object' && cached.isFavorited !== undefined) {
          return cached.isFavorited;
        } else if (typeof cached === 'boolean') {
          return cached;
        }
      }
    }

    // Query Music Assistant for favorite status asynchronously (only if not already checking)
    if (!this._checkingFavorites || this._checkingFavorites !== mediaContentId) {
      this._checkingFavorites = mediaContentId;
      this._checkFavoriteStatusAsync(mediaContentId);
    }

    // Return false initially, will update when async check completes
    return false;
  }

  // Asynchronously check favorite status and cache the result
  async _checkFavoriteStatusAsync(mediaContentId) {
    if (!mediaContentId || !this.hass) {
      return;
    }

    const startIdx = this._selectedIndex;
    try {
      // Get the current Music Assistant entity ID
      const maState = this._getMusicAssistantState();
      if (!maState) {
        if (this._checkingFavorites === mediaContentId) {
          this._checkingFavorites = null;
        }
        return;
      }
      const entityId = maState.entity_id;

      const trackName = maState.attributes?.media_title;
      const artistName = maState.attributes?.media_artist;

      const limitToUse = Math.min(this._getSearchResultsLimit(), 10);
      const maUsername =
        typeof this._resolveMusicAssistantUsername === "function"
          ? await this._resolveMusicAssistantUsername(startIdx)
          : null;
      const isFavorited = await isTrackFavorited(
        this.hass,
        mediaContentId,
        entityId,
        trackName,
        artistName,
        limitToUse,
        {
          disableMassQueue: this.config?.disable_mass_queue === true,
          ...(maUsername ? { username: maUsername } : {}),
        }
      );

      if (this.isConnected === false || this._selectedIndex !== startIdx) {
        if (this._checkingFavorites === mediaContentId) {
          this._checkingFavorites = null;
        }
        return;
      }

      // Initialize cache if needed
      if (!this._favoriteStatusCache) {
        this._favoriteStatusCache = {};
      }

      // Cache the result scoped by resolved username
      const favCacheKey = maUsername ? `${maUsername}::${mediaContentId}` : mediaContentId;
      this._favoriteStatusCache[favCacheKey] = {
        isFavorited
      };

      // Clear the checking flag
      if (this._checkingFavorites === mediaContentId) {
        this._checkingFavorites = null;
      }

      // Trigger a re-render to update the heart icon
      this.requestUpdate();

    } catch (error) {
      if (this._checkingFavorites === mediaContentId) {
        this._checkingFavorites = null;
      }
    }
  }

  connectedCallback() {
    super.connectedCallback();
    this._initKioskSatellite();
    this._isEditorPreviewCached = undefined;
    this._initialAutoDiscoveryDone = false;
    if (this.config) {
      const stored = this._loadStoredSessionEntities();
      if (stored.length > 0) {
        const configuredSet = new Set(
          (this.config.entities || [])
            .map((e) => (typeof e === "string" ? e : e?.entity_id || e?.entity))
            .filter(Boolean)
        );
        const currentSession = this._sessionEntities || [];
        const merged = Array.from(new Set([...stored, ...currentSession])).filter(
          (id) => !configuredSet.has(id)
        );
        if (merged.length !== this._sessionEntities?.length) {
          this._sessionEntities = merged;
          this._cachedEffectiveEntities = null;
          this._cachedEntityIds = null;
          this._cachedEntityObjs = null;
        }
      }
    }
    window.addEventListener("scroll", this._handleGlobalScroll, { passive: true });
    window.addEventListener("resize", this._handleViewportResize, { passive: true });
    if (this._handleKeyDownBound) {
      window.addEventListener("keydown", this._handleKeyDownBound);
    }
    if (this._handleVisibilityChangeBound) {
      document.addEventListener("visibilitychange", this._handleVisibilityChangeBound);
    }
    this._updateViewportFlags();
    this._updateAdaptiveTextObserverState();
    if (this._mediaSessionManager && this._isMediaSessionEnabled && !this._isDualPaneSecondary) {
      this._mediaSessionManager.attach();
    }
  }

  // Scroll to first source option starting with the given letter
  _scrollToSourceLetter(letter) {
    // Find the options sheet (source list) in the shadow DOM
    const menu = this.renderRoot.querySelector('.entity-options-sheet');
    if (!menu) return;
    const items = Array.from(menu.querySelectorAll('.entity-options-item'));
    const item = items.find(el =>
      (el.textContent || "").trim().toUpperCase().startsWith(letter)
    );
    if (item) item.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  _isActiveCompanionMaState(playbackStateObj, maState) {
    if (!maState?.entity_id) return false;
    if (playbackStateObj?.entity_id === maState.entity_id) return true;
    return (
      ["playing", "paused", "buffering"].includes(maState.state) &&
      this._areEntitiesPlayingSameMedia(playbackStateObj, maState)
    );
  }

  _isPodcastOrAudiobookPlaying(playbackStateObj) {
    if (isPodcastOrAudiobook(playbackStateObj)) return true;
    const metadataStateObj = this.metadataStateObj;
    if (
      metadataStateObj &&
      (playbackStateObj?.entity_id === metadataStateObj.entity_id ||
        this._areEntitiesPlayingSameMedia(playbackStateObj, metadataStateObj)) &&
      isPodcastOrAudiobook(metadataStateObj)
    ) {
      return true;
    }
    const maState = this._getMusicAssistantState();
    return (
      this._isActiveCompanionMaState(playbackStateObj, maState) &&
      isPodcastOrAudiobook(maState)
    );
  }

  _canSkipPlayback(playbackStateObj) {
    const maState = this._getMusicAssistantState();
    const isMaActive = this._isActiveCompanionMaState(playbackStateObj, maState);
    return Boolean(
      (this._massQueueAvailable &&
        this.config?.disable_mass_queue !== true &&
        isMaActive) ||
        this._supportsFeature(playbackStateObj, SUPPORT_SEEK)
    );
  }

  // Show Stop button if supported and layout allows.
  _shouldShowStopButton(stateObj) {
    if (!this._supportsFeature(stateObj, SUPPORT_STOP)) return false;
    // Show if wide layout or few controls.
    const row = this.renderRoot?.querySelector('.controls-row');
    if (!row) return true; // Default to show if can't measure
    const minWide = row.offsetWidth > 480;
    const hiddenControls = this._getHiddenControlsForCurrentEntity();
    const showFavorite = !hiddenControls.favorite && !!this._getFavoriteButtonEntity();
    const showSkip = Boolean(
      this._isPodcastOrAudiobookPlaying?.(stateObj) && this._canSkipPlayback?.(stateObj)
    );
    const controls = countMainControls(
      stateObj,
      (s, f) => this._supportsFeature(s, f),
      showFavorite,
      hiddenControls,
      true,
      this._controlLayout,
      showSkip
    );
    // Limit Stop visibility on compact layouts.
    return minWide || controls <= 5;
  }
  _isAutoSelectDisabled(idx) {
    const conf = this._effectiveEntities?.[idx];
    const raw = typeof conf === "string" ? false : conf?.disable_auto_select;
    if (
      typeof raw === "string" &&
      (raw.includes("{{") || raw.includes("{%") || raw.trim().startsWith("[[["))
    ) {
      let resolved;
      if (raw.trim().startsWith("[[[")) {
        if (!this._evaluatingAutoSelectIndices) {
          this._evaluatingAutoSelectIndices = new Set();
        }
        if (this._evaluatingAutoSelectIndices.has(idx)) {
          return false;
        }
        this._evaluatingAutoSelectIndices.add(idx);
        try {
          const entityId = this.entityIds?.[idx];
          const extraContext = entityId ? { entity: entityId } : null;
          if (typeof this._templateController?.evaluateJsTemplate === "function") {
            resolved = this._templateController.evaluateJsTemplate(raw, extraContext);
          } else {
            const baseContext =
              typeof this._getTemplateContext === "function" ? this._getTemplateContext() : {};
            const context = extraContext ? { ...baseContext, ...extraContext } : baseContext;
            resolved = evaluateJsTemplate(
              raw,
              this.hass,
              context,
              this._compiledJsTemplates || {}
            );
          }
        } catch {
          resolved = false;
        } finally {
          this._evaluatingAutoSelectIndices.delete(idx);
        }
      } else {
        resolved = this._disableAutoSelectResolveCache?.[idx]?.value;
      }

      if (typeof resolved === "boolean") {
        return resolved;
      }
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        const lower = String(resolved).trim().toLowerCase();
        return lower === "true" || lower === "1" || lower === "on" || lower === "yes";
      }
      return false;
    }
    return !!raw;
  }

  get sortedEntityIds() {
    const idList = this.entityIds;
    // Map with metadata for O(n log n) sorting
    const meta = idList.map((id, idx) => {
      const disabled = this._isAutoSelectDisabled(idx);
      const ts = disabled ? 0 : (this._playTimestamps[id] || 0);
      return { id, idx, ts, disabled };
    });

    return meta
      .sort((a, b) => {
        // Disabled entities always sort to the end
        if (a.disabled !== b.disabled) return a.disabled ? 1 : -1;
        if (a.ts === b.ts) return a.idx - b.idx;
        return b.ts - a.ts;
      })
      .map(m => m.id);
  }

  // Return array of groups, ordered by most recent play
  get groupedSortedEntityIds() {
    const idList = this.entityIds;
    if (!idList || !Array.isArray(idList)) return [];

    const idSet = new Set(idList);
    const map = {};
    for (let i = 0; i < idList.length; i++) {
      const id = idList[i];
      let key = this._getGroupKey(id);
      if (this._quickGroupingMode || !idSet.has(key)) {
        key = id;
      }

      if (!map[key]) map[key] = { ids: [], ts: 0, minIdx: i, allDisabled: true };
      map[key].ids.push(id);

      const disabled = this._isAutoSelectDisabled(i);
      const effectiveTs = disabled ? 0 : (this._playTimestamps[id] || 0);

      if (!disabled) map[key].allDisabled = false;
      map[key].ts = Math.max(map[key].ts, effectiveTs);
    }
    const result = Object.values(map)
      .sort((a, b) => {
        // Groups where all members are disabled sort to the end
        if (a.allDisabled !== b.allDisabled) return a.allDisabled - b.allDisabled;
        if (b.ts === a.ts) return a.minIdx - b.minIdx;
        return b.ts - a.ts;
      })   // sort groups by recency
      .map(g => g.ids.sort());       // sort ids alphabetically inside each group

    return result;
  }
  static properties = {
    _aspectRatioCache: { state: true },
    _quickGroupingMode: { state: true },
    hass: {},
    config: {},
    _selectedIndex: { state: true },
    _lastPlaying: { state: true },
    _shouldDropdownOpenUp: { state: true },
    _pinnedIndex: { state: true },
    _showSourceList: { state: true },
    _showSoundModeList: { state: true },
    _showAnnounceSheet: { state: true },
    _announceMessage: { state: true },
    _announceTargets: { state: true },
    _announceStatus: { state: true },
    _announceError: { state: true },
    _holdToPin: { state: true },
    _showQueueSuccessMessage: { state: true },
    _searchActiveOptionsItem: { state: true },
    _activeSearchRowMenuId: { state: true },
    _loadingSearchRowMenuId: { state: true },
    _errorSearchRowMenuId: { state: true },
    _successSearchRowMenuId: { state: true },
    _successSearchRowType: { state: true },
    _radioModeActive: { state: true },
    _showEntityOptions: { state: true },
    _showGrouping: { state: true },
    _showRemoteControl: { state: true },
    _showTransferQueue: { state: true },
    _queueOpsTotal: { state: true },
    _queueOpsCompleted: { state: true },
    _showResolvedEntities: { state: true },
    _showSearchInSheet: { state: true },
    _addToPlaylistTarget: { state: true },
    _showMediaTitleOptions: { state: true },
    _similarTracksStatus: { state: true },
    _dismissMenuAfterPlaylistAdd: { state: false },
    _lyricsActive: { state: true },
    _massLyrics: { state: true },
    _fetchingLyrics: { state: true },
    _lyricsError: { state: true },
    _lastLyricsTrackId: { state: true },
    _lastLyricsEntityId: { state: true },
    _showSourceMenu: { state: true },
    _volumeDraggingEntity: { state: true },
    _dragVolume: { state: true },
    _mediaSessionOverride: { state: true },
    _fullScreenOverride: { state: true },
    _sessionEntities: { state: true },
    _autoEntities: { state: true },
    _playerSearchQuery: { state: true },
    _renderTick: { state: true },
    _tinyChipOverlayOpen: { state: true },
    isDualPaneSecondary: { type: Boolean, attribute: "dual-pane-secondary", reflect: true },
    dualPaneHost: { attribute: false },
    dualPaneConfig: { attribute: false },
    dualPaneSelectedIndex: { type: Number },
    dualPanePinnedIndex: { attribute: false },
    dualPaneSessionEntities: { attribute: false },
    dualPaneAutoEntities: { attribute: false }
  };

  static styles = yampCardStyles;

  /**
   * Handles tab/browser visibility changes to pause background timers when hidden.
   */
  _handleVisibilityChange() {
    if (typeof document !== "undefined" && document.hidden) {
      if (this._progressTimer) {
        clearInterval(this._progressTimer);
        this._progressTimer = null;
      }
    } else {
      if (this.config?.auto_add_playing_entities && !this._isEditorPreview) {
        this._discoverAutoEntities(null);
      }
      this.requestUpdate();
    }
  }

  /**
   * Forces a re-render safely, ensuring it isn't swallowed by shouldUpdate
   * if batched in the same microtask as an irrelevant 'hass' update.
   */
  triggerRender() {
    this._renderTick = Date.now();
  }

  /**
   * Lit lifecycle hook: determines whether the element should re-render.
   * Filters out high-frequency Home Assistant entity updates unrelated to YAMP.
   * @param {Map<string | number | symbol, unknown>} changedProps
   * @returns {boolean}
   */
  shouldUpdate(changedProps) {
    // If the document is completely hidden (e.g. tablet screen off, background tab),
    // skip DOM re-renders to save RAM and CPU.
    if (typeof document !== "undefined" && document.hidden) {
      return false;
    }

    if (
      changedProps.has("dualPaneConfig") ||
      changedProps.has("dualPaneSelectedIndex") ||
      changedProps.has("dualPanePinnedIndex") ||
      changedProps.has("dualPaneSessionEntities") ||
      changedProps.has("dualPaneAutoEntities") ||
      changedProps.has("dualPaneHost") ||
      changedProps.has("isDualPaneSecondary")
    ) {
      return true;
    }

    // Always update if anything other than 'hass' changed
    if (!changedProps.has("hass") || changedProps.size > 1) {
      return true;
    }

    const oldHass = /** @type {any} */ (changedProps.get("hass"));
    if (!oldHass || !this.hass) {
      return true;
    }

    // Always update in editor preview for maximum responsiveness
    if (this._isEditorPreview) {
      return true;
    }

    // Check themes, dark mode, language, locale
    if (
      this.hass.themes !== oldHass.themes ||
      this.hass.darkMode !== oldHass.darkMode ||
      this.hass.language !== oldHass.language ||
      this.hass.selectedLanguage !== oldHass.selectedLanguage ||
      this.hass.locale !== oldHass.locale
    ) {
      return true;
    }

    // Check if any overlay, sheet, or menu is active
    if (
      this._isTinyMode
        ? this._tinyChipOverlayOpen
        : (
            this._showEntityOptions ||
            this._showSearchInSheet ||
            this._showTransferQueue ||
            this._showGrouping ||
            this._showRemoteControl ||
            this._showSourceList ||
            this._showSoundModeList ||
            this._showAnnounceSheet ||
            this._lyricsActive
          )
    ) {
      return true;
    }

    const currentStates = this.hass.states;
    const oldStates = oldHass.states;
    if (!currentStates || !oldStates) {
      return true;
    }

    // Check all configured media player entities
    const entityIds = this.entityIds;
    for (let i = 0; i < entityIds.length; i++) {
      const id = entityIds[i];
      if (currentStates[id] !== oldStates[id]) {
        this._cachedEntityObjs = null;
        return true;
      }
      // Check group members if present
      const members = currentStates[id]?.attributes?.group_members;
      if (Array.isArray(members)) {
        for (let j = 0; j < members.length; j++) {
          const mId = members[j];
          if (currentStates[mId] !== oldStates[mId]) {
            this._cachedEntityObjs = null;
            return true;
          }
        }
      }
    }

    // Check resolved companion entities (MA, Volume, Remote)
    if (this._templateController) {
      const checkCache = (cache) => {
        if (!cache) return false;
        for (const k in cache) {
          const id = cache[k]?.value || cache[k]?.id;
          if (typeof id === "string" && id.includes(".") && currentStates[id] !== oldStates[id]) {
            return true;
          }
        }
        return false;
      };

      if (
        checkCache(this._maResolveCache) ||
        checkCache(this._volResolveCache) ||
        checkCache(this._remoteResolveCache)
      ) {
        return true;
      }
    }

    // Check action helper entities (sync_selected_entity, select_entity, etc.)
    if (this._actionHelperEntities) {
      for (let i = 0; i < this._actionHelperEntities.length; i++) {
        const id = this._actionHelperEntities[i];
        if (currentStates[id] !== oldStates[id]) {
          return true;
        }
      }
    }

    // Check external entities referenced in client-side JS templates
    if (this._jsTemplateEntities) {
      for (let i = 0; i < this._jsTemplateEntities.length; i++) {
        const id = this._jsTemplateEntities[i];
        if (currentStates[id] !== oldStates[id]) {
          this._cachedEntityObjs = null;
          return true;
        }
      }
    }

    // Check auto-added playing entities if feature is enabled
    if (this.config?.auto_add_playing_entities && !this._isEditorPreview) {
      if (!this._initialAutoDiscoveryDone && this.hass?.states) {
        this._initialAutoDiscoveryDone = true;
        if (this._discoverAutoEntities(null)) {
          return true;
        }
      } else if (this._discoverAutoEntities(oldHass)) {
        return true;
      }
    }

    // Even when the primary pane has no relevant changes, forward fresh `hass` to the
    // secondary pane so isolated or secondary-only entities still receive state updates.
    if (this._isDualPaneEnabled && changedProps.has("hass") && this.hass) {
      const secondary = /** @type {any} */ (
        this.renderRoot?.querySelector?.(".yamp-dual-pane-secondary > yet-another-media-player")
      );
      if (secondary && secondary.hass !== this.hass) {
        secondary.hass = this.hass;
      }
    }

    // No relevant entities or settings changed - skip re-render!
    return false;
  }

  _syncDualPaneSecondaryProps(changedProps) {
    if (!this._isDualPaneSecondary) return;
    if (
      this.dualPaneConfig &&
      (!this.config || changedProps.has("dualPaneConfig")) &&
      this._lastAppliedDualPaneConfig !== this.dualPaneConfig
    ) {
      const newConfig = this.dualPaneConfig;
      const newKey = JSON.stringify(newConfig);
      this._lastAppliedDualPaneConfig = newConfig;
      if (!this.config || newKey !== this._lastAppliedDualPaneConfigKey) {
        this._lastAppliedDualPaneConfigKey = newKey;
        this.setConfig(newConfig);
      }
    }
    if (!this.config || this.config._dualPaneIsolatedEntities) {
      return;
    }
    const arraysEqual = (a, b) =>
      Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);

    if (!this._dualPaneInitialSynced) {
      this._dualPaneInitialSynced = true;
      this._sessionEntities = Array.isArray(this.dualPaneSessionEntities)
        ? [...this.dualPaneSessionEntities]
        : [];
      this._autoEntities = Array.isArray(this.dualPaneAutoEntities)
        ? [...this.dualPaneAutoEntities]
        : [];
      this._pinnedIndex = this.dualPanePinnedIndex ?? null;
      if (typeof this.dualPaneSelectedIndex === "number" && this.entityIds?.length) {
        this._selectedIndex = Math.max(
          0,
          Math.min(this.dualPaneSelectedIndex, Math.max(0, this.entityIds.length - 1))
        );
      }
      return;
    }

    let listChanged = false;
    if (changedProps.has("dualPaneSessionEntities")) {
      const nextSession = Array.isArray(this.dualPaneSessionEntities)
        ? [...this.dualPaneSessionEntities]
        : [];
      if (!arraysEqual(this._sessionEntities, nextSession)) {
        this._sessionEntities = nextSession;
        listChanged = true;
      }
    }
    if (changedProps.has("dualPaneAutoEntities")) {
      const nextAuto = Array.isArray(this.dualPaneAutoEntities)
        ? [...this.dualPaneAutoEntities]
        : [];
      if (!arraysEqual(this._autoEntities, nextAuto)) {
        this._autoEntities = nextAuto;
        listChanged = true;
      }
    }
    if (changedProps.has("dualPanePinnedIndex")) {
      this._pinnedIndex = this.dualPanePinnedIndex ?? null;
    }
    if (
      changedProps.has("dualPaneSelectedIndex") ||
      listChanged ||
      changedProps.has("dualPaneConfig")
    ) {
      const clamped = Math.max(
        0,
        Math.min(this.dualPaneSelectedIndex ?? 0, Math.max(0, (this.entityIds?.length || 1) - 1))
      );
      if (clamped !== this._selectedIndex) {
        this._selectedIndex = clamped;
        this._dualPanePendingSelectionSync = true;
      }
    }
  }

  willUpdate(changedProps) {
    super.willUpdate?.(changedProps);
    this._syncDualPaneSecondaryProps(changedProps);
    if (!this._isDualPaneSecondary && this._sessionEntities?.length) {
      this._pruneMissingSessionEntities();
    }
    if (!this._isDualPaneSecondary && this.config?.auto_add_playing_entities && !this._isEditorPreview) {
      if (!this._initialAutoDiscoveryDone && this.hass?.states) {
        this._initialAutoDiscoveryDone = true;
        this._discoverAutoEntities(null);
      }
    }
  }

  get _cardLayout() {
    const raw = this.config?.card_layout;
    let val = raw;
    if (
      typeof raw === "string" &&
      (raw.includes("{{") || raw.includes("{%") || raw.trim().startsWith("[[["))
    ) {
      let resolved = this._cardLayoutResolveCache?.["card"]?.value;
      if (resolved === undefined && raw.trim().startsWith("[[[")) {
        try {
          resolved = resolveStringTemplateSync(this.hass, raw, this._getTemplateContext());
        } catch {
          resolved = undefined;
        }
      }
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        val = resolved;
      } else {
        return "standard";
      }
    }
    return normalizeCardLayout(val);
  }

  get _isLandscapeLayout() {
    return !this._isTinyMode && !this._isSpecializedCard && this._cardLayout === "landscape";
  }

  get _controlLayout() {
    const raw = this.config?.control_layout;
    let val = raw;
    if (typeof raw === 'string' && (raw.includes('{{') || raw.includes('{%') || raw.trim().startsWith('[[['))) {
      const resolved = this._controlLayoutResolveCache?.['card']?.value;
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        val = resolved;
      } else {
        return "classic"; // Default until template resolves
      }
    }
    const layoutPref = typeof val === "string" ? val.trim().toLowerCase() : "classic";
    return layoutPref === "modern" ? "modern" : "classic";
  }

  get _cardHeight() {
    const raw = this.config?.card_height;
    if (typeof raw === 'string' && (raw.includes('{{') || raw.includes('{%') || raw.trim().startsWith('[[['))) {
      let resolved = this._cardHeightResolveCache?.['card']?.value;
      
      // Fallback for synchronous client-side JS template evaluation if not yet in cache
      if (resolved === undefined && raw.trim().startsWith('[[[')) {
        try {
           resolved = resolveStringTemplateSync(this.hass, raw, this._getTemplateContext());
        } catch(e) {
           // Ignore sync evaluation error
        }
      }
      
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        return resolved;
      }
      return null;
    }
    return raw;
  }

  get _collapsedMode() {
    if (this._isFullScreen) {
      return "standard";
    }
    if (this._cardType === "tiny") {
      return "tiny";
    }
    const raw = this.config?.always_collapsed;
    if (
      typeof raw === "string" &&
      (raw.includes("{{") || raw.includes("{%") || raw.trim().startsWith("[[["))
    ) {
      let resolved = this._alwaysCollapsedResolveCache?.["card"]?.value;
      if (resolved === undefined && raw.trim().startsWith("[[[")) {
        try {
          resolved = resolveStringTemplateSync(this.hass, raw, this._getTemplateContext());
        } catch {
          resolved = undefined;
        }
      }
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        return normalizeCollapsedMode(resolved);
      }
      return "standard"; // Default until template resolves
    }
    return normalizeCollapsedMode(raw);
  }

  get _isTinyMode() {
    return this._collapsedMode === "tiny";
  }

  get _alwaysCollapsed() {
    return this._collapsedMode !== "standard";
  }

  get _backgroundFade() {
    const raw = this.config?.background_fade ?? this.config?.lyrics_background_fade;
    if (typeof raw === "string" && (raw.includes("{{") || raw.includes("{%") || raw.trim().startsWith("[[["))) {
      let resolved =
        this._backgroundFadeResolveCache?.["card"]?.value ??
        this._lyricsBackgroundFadeResolveCache?.["card"]?.value;
      if (resolved === undefined && raw.trim().startsWith("[[[")) {
        try {
          resolved = resolveStringTemplateSync(this.hass, raw, this._getTemplateContext());
        } catch (e) {
          // Ignore sync evaluation error
        }
      }
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        const num = Number(resolved);
        return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : DEFAULT_BACKGROUND_FADE;
      }
      return DEFAULT_BACKGROUND_FADE;
    }
    if (raw === undefined || raw === null || raw === "") return DEFAULT_BACKGROUND_FADE;
    const num = Number(raw);
    return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : DEFAULT_BACKGROUND_FADE;
  }

  _getBackgroundFade() {
    return this._backgroundFade;
  }

  get _lyricsBackgroundFade() {
    return this._backgroundFade;
  }

  _getLyricsBackgroundFade() {
    return this._backgroundFade;
  }

  get _showChipRow() {
    const raw = this.config?.show_chip_row;
    let val = raw;
    if (typeof raw === "string" && (raw.includes("{{") || raw.includes("{%") || raw.trim().startsWith("[[["))) {
      let resolved = this._showChipRowResolveCache?.["card"]?.value;
      if (resolved === undefined && raw.trim().startsWith("[[[")) {
        try {
          resolved = resolveStringTemplateSync(this.hass, raw, this._getTemplateContext());
        } catch (e) {
          // Ignore sync evaluation error
        }
      }
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        val = resolved;
      } else {
        return "auto"; // Default until template resolves
      }
    }
    return typeof val === "string" ? val.trim() : (val || "auto");
  }

  _getShowChipRow() {
    return this._showChipRow;
  }

  get _artworkGradientDisabled() {
    return this.config?.disable_artwork_gradient === true;
  }

  get _menuArtworkGradient() {
    return this.config?.menu_artwork_gradient === true;
  }

  get _artworkObjectFit() {
    const fit = this._baseArtworkObjectFit || "cover";
    if (fit === "scaled-contain-alternate" && this._alwaysCollapsed) {
      return "scaled-contain";
    }
    return fit;
  }

  get _isDualPaneSecondary() {
    return Boolean(this.isDualPaneSecondary || this.hasAttribute?.("dual-pane-secondary"));
  }

  get _dualPaneResolved() {
    if (this._isDualPaneSecondary) {
      return {
        enabled: false,
        cardType: null,
        mainWidth: DEFAULT_DUAL_PANE_MAIN_WIDTH,
        overrides: {},
      };
    }
    const raw = this.config?.dual_pane;
    if (
      typeof raw === "string" &&
      (raw.includes("{{") || raw.includes("{%") || raw.trim().startsWith("[[["))
    ) {
      let resolved = this._dualPaneResolveCache?.["card"]?.value;
      if (resolved === undefined && raw.trim().startsWith("[[[")) {
        try {
          resolved =
            typeof this._templateController?.evaluateJsTemplate === "function"
              ? this._templateController.evaluateJsTemplate(raw)
              : evaluateJsTemplate(raw, this.hass, this._getTemplateContext());
        } catch (e) {
          // Ignore sync evaluation error
        }
      }
      if (resolved === undefined || resolved === null) {
        return {
          enabled: false,
          cardType: null,
          mainWidth: DEFAULT_DUAL_PANE_MAIN_WIDTH,
          overrides: {},
        };
      }
      return resolveDualPaneConfig({ ...(this.config || {}), dual_pane: resolved });
    }
    return resolveDualPaneConfig(this.config || {});
  }

  get _isDualPaneEnabled() {
    const r = this._dualPaneResolved;
    return Boolean(r?.enabled && r?.cardType);
  }

  get _dualPaneCompanionCardType() {
    if (this._isDualPaneSecondary) {
      if (this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
        return this.dualPaneHost._cardType || null;
      }
      return null;
    }
    if (this._isDualPaneEnabled) {
      const resolved = this._dualPaneResolved;
      if (!resolved?.overrides?.entities) {
        return resolved?.cardType || null;
      }
    }
    return null;
  }

  get _shouldSuppressMenuPlayerForDualPane() {
    return Boolean(
      !this._isDualPaneSecondary &&
        !this._explicitHideMenuPlayer &&
        isOverlayCardType(this._cardType) &&
        isPlayerCardType(this._dualPaneCompanionCardType)
    );
  }

  _getEffectiveShowChipRow() {
    if (
      this._dualPaneCompanionCardType === "group_players" &&
      this._explicitShowChipRow !== "always"
    ) {
      return "hidden";
    }
    return this._showChipRow || "auto";
  }

  _getSecondaryPaneConfig() {
    if (!this._isDualPaneEnabled) return null;
    const resolved = this._dualPaneResolved;
    const resolvedKey = JSON.stringify(resolved);
    if (
      this._dualPaneSecondaryConfigFor === this.config &&
      this._dualPaneSecondaryConfigKey === resolvedKey
    ) {
      return this._dualPaneSecondaryConfigCache;
    }
    const rawSecondary = buildSecondaryPaneConfig(this.config || {}, resolved);
    this._dualPaneSecondaryConfigFor = this.config;
    this._dualPaneSecondaryConfigKey = resolvedKey;
    this._dualPaneSecondaryConfigCache = rawSecondary || null;
    return this._dualPaneSecondaryConfigCache;
  }

  _getPrimaryCardElement() {
    return (
      this.renderRoot?.querySelector?.(".yamp-dual-pane-primary > ha-card.yamp-card") ||
      this.renderRoot?.querySelector?.("ha-card.yamp-card") ||
      null
    );
  }

  _getSecondaryPaneElement() {
    if (!this._isDualPaneEnabled || this._dualPaneResolved?.overrides?.entities) {
      return null;
    }
    return /** @type {any} */ (
      this.renderRoot?.querySelector?.(".yamp-dual-pane-secondary > yet-another-media-player") ||
        null
    );
  }

  _notifyCompanionQueueChanged(delayMs = 350) {
    if (!this._isDualPaneSecondary) {
      if (this._dualPaneCompanionCardType === "up_next") {
        const secondary = this._getSecondaryPaneElement();
        secondary?._queueController?.refreshQueue?.({ delayMs });
        return;
      }
      if (this._dualPaneCompanionCardType === "search") {
        const secondary = this._getSecondaryPaneElement();
        if (secondary?._upcomingFilterActive) {
          secondary._queueController?.refreshQueue?.({ delayMs });
        }
        return;
      }
    }
    if (
      this._isDualPaneSecondary &&
      !this.config?._dualPaneIsolatedEntities &&
      (this.dualPaneHost?._cardType === "up_next" ||
        (this.dualPaneHost?._cardType === "search" && this.dualPaneHost?._upcomingFilterActive))
    ) {
      this.dualPaneHost._queueController?.refreshQueue?.({ delayMs });
    }
  }

  get _cardType() {
    let type = this.config?.card_type;
    const templateCardType = this.config?.template
      ? getTemplatePresetDefaults(this.config.template)?.card_type
      : null;
    if ((!type || type === "default" || type === "standard") && templateCardType) {
      type = templateCardType;
    }
    return normalizeCardType(type);
  }

  get _isSpecializedCard() {
    return this._cardType !== "default";
  }

  get _isEditorPreview() {
    if (this._isEditorPreviewCached !== undefined) {
      return this._isEditorPreviewCached;
    }
    if (this.preview === true || (this.hasAttribute && this.hasAttribute("preview"))) {
      return (this._isEditorPreviewCached = true);
    }
    // Traverse upwards across all shadow DOM and light DOM boundaries
    let node = this;
    while (node) {
      if (
        node.preview === true ||
        (node.hasAttribute && node.hasAttribute("preview")) ||
        (node.tagName && (
          node.tagName.toLowerCase() === "hui-card-preview" ||
          node.tagName.toLowerCase() === "hui-dialog-edit-card" ||
          node.tagName.toLowerCase() === "hui-card-element-editor" ||
          node.tagName.toLowerCase() === "ha-dialog" ||
          node.tagName.toLowerCase().includes("editor") ||
          node.tagName.toLowerCase().includes("preview")
        ))
      ) {
        return (this._isEditorPreviewCached = true);
      }
      node = node.parentElement || node.parentNode || (node.getRootNode && node.getRootNode()?.host);
    }
    if (this.isConnected) {
      this._isEditorPreviewCached = false;
    }
    return false;
  }

  get _lockScreenControls() {
    const raw = this.config?.lock_screen_controls;
    if (typeof raw === 'string' && (raw.includes('{{') || raw.includes('{%') || raw.trim().startsWith('[[['))) {
      const resolved = this._lockScreenControlsResolveCache?.['card']?.value;
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        if (typeof resolved === 'boolean') return resolved;
        const lower = String(resolved).trim().toLowerCase();
        return lower === "true" || lower === "1" || lower === "on" || lower === "yes";
      }
      return false; // Default until template resolves
    }
    return raw === true;
  }

  get _isMediaSessionEnabled() {
    if (this._isEditorPreview || this._isDualPaneSecondary) {
      return false;
    }
    if (this._mediaSessionOverride !== null) {
      return this._mediaSessionOverride;
    }
    if (isKioskSatellite()) {
      return false;
    }
    return this._lockScreenControls;
  }

  get _fullScreenConfig() {
    const raw = this.config?.full_screen;
    if (typeof raw === "string" && (raw.includes("{{") || raw.includes("{%") || raw.trim().startsWith("[[["))) {
      const resolved = this._fullScreenResolveCache?.["card"]?.value;
      if (resolved !== undefined && resolved !== null && resolved !== "") {
        if (typeof resolved === "boolean") return resolved;
        const lower = String(resolved).trim().toLowerCase();
        return lower === "true" || lower === "1" || lower === "on" || lower === "yes";
      }
      return false; // Default until template resolves
    }
    return raw === true;
  }

  get _isFullScreen() {
    if (this._isEditorPreview) {
      return false;
    }
    if (this._fullScreenOverride !== null) {
      return this._fullScreenOverride;
    }
    return this._fullScreenConfig;
  }

  constructor() {
    super();
    /** @type {boolean | null} */
    this._fullScreenOverride = null;
    this._handleKeyDownBound = this._handleKeyDown.bind(this);
    this._handleVisibilityChangeBound = this._handleVisibilityChange.bind(this);
    /** @type {any[] | null} */
    this._cachedEffectiveEntities = null;
    /** @type {string[] | null} */
    this._cachedEntityIds = null;
    /** @type {any[] | null} */
    this._cachedEntityObjs = null;
    /** @type {string[]} */
    this._sessionEntities = [];
    /** @type {string[]} */
    this._autoEntities = [];
    /** @type {boolean} */
    this._initialAutoDiscoveryDone = false;
    /** @type {string} */
    this._playerSearchQuery = "";
    /** @type {string[] | null} */
    this._actionHelperEntities = null;
    /** @type {string[] | null} */
    this._jsTemplateEntities = null;
    /** @type {Map<string, string | null> | null} */
    this._favoriteButtonCache = null;
    /** @type {Record<string, any> | null} */
    this._lastEntitiesRef = null;
    this._mediaSessionOverride = null;
    this._mediaSessionUpdatePending = false;
    this._mediaSessionManager = new YampMediaSessionManager(this);
    this._mediaSessionManager.onReadyChange = () => {
      if (this._isMediaSessionEnabled && !this._isEditorPreview) {
        if (!this._mediaSessionUpdatePending) {
          this._mediaSessionUpdatePending = true;
          this._mediaSessionUpdateTimer = setTimeout(() => {
            this._mediaSessionUpdateTimer = null;
            this._mediaSessionUpdatePending = false;
            if (this._isMediaSessionEnabled && !this._isEditorPreview) {
              this.requestUpdate();
            }
          }, 50);
        }
      }
    };
    this._selectedIndex = 0;
    this._lastSyncedEntityId = null;
    this._lastPlaying = null;
    this._manualSelect = false;
    this._lastActiveEntityId = null;
    this._playTimestamps = {};
    this._lastMediaTitle = null;
    this._showSourceMenu = false;
    this._shouldDropdownOpenUp = false;
    this._collapsedArtDominantColor = "#444";
    this._lastArtworkUrl = null;
    this._aspectRatioCache = {};
    this._addToPlaylistTarget = null;
    // Timer for progress updates
    this._progressTimer = null;
    this._progressValue = null;
    this._lastProgressEntityId = null;
    this._pinnedIndex = null;
    // Accent color, updated in setConfig
    // Outside click handler for source dropdown
    this._sourceDropdownOutsideHandler = null;
    // Idle controller
    /** @type {IdleController} */
    this._idleController = new IdleController(this);
    // Overlay state for entity options
    this._showEntityOptions = false;
    this._showMediaTitleOptions = false;
    this._similarTracksStatus = null;
    this._dismissMenuAfterPlaylistAdd = false;
    // Overlay state for grouping sheet
    this._showGrouping = false;
    // Overlay state for source list sheet
    this._showSourceList = false;
    // Overlay state for sound mode list sheet
    this._showSoundModeList = false;
    // Overlay state for announcement sheet
    this._showAnnounceSheet = false;
    this._announceMessage = "";
    /** @type {string[]} */
    this._announceTargets = [];
    /** @type {"idle" | "sending" | "sent" | "error"} */
    this._announceStatus = "idle";
    /** @type {string | null} */
    this._announceError = null;
    this._announceStatusTimeout = null;
    this._announceRequestToken = 0;
    // Queue state & controller
    /** @type {QueueController} */
    this._queueController = new QueueController(this);
    // Overlay state for transfer queue sheet
    this._showTransferQueue = false;
    this._showRemoteControl = false;
    this._tinyChipOverlayOpen = false;
    this._tinyChipOverlayOutsideHandler = null;
    this._tinyChipOverlayKeyHandler = null;
    this._cardHeightTemplateValue = {};
    this._cardHeightResolveCache = {};
    this._backgroundFadeTemplateValue = {};
    this._backgroundFadeResolveCache = {};
    this._lyricsBackgroundFadeTemplateValue = this._backgroundFadeTemplateValue;
    this._lyricsBackgroundFadeResolveCache = this._backgroundFadeResolveCache;
    this._lockScreenControlsTemplateValue = {};
    this._lockScreenControlsResolveCache = {};
    this._fullScreenTemplateValue = {};
    this._fullScreenResolveCache = {};
    this._showChipRowTemplateValue = {};
    this._showChipRowResolveCache = {};
    this._dualPaneTemplateValue = {};
    this._dualPaneResolveCache = {};
    this._transferQueuePendingTarget = null;
    this._transferQueueStatus = null;
    this._hasTransferQueueForCurrent = false;
    this._transferQueueAutoCloseTimer = null;
    // Alternate progress‑bar mode
    this._alternateProgressBar = false;
    this._lastSpacerRendered = true;
    this._lastVolumeRendered = true;
    // Group base volume for group gain logic
    this._groupBaseVolume = null;
    // Search controller
    /** @type {SearchController} */
    this._searchController = new SearchController(this);
    // Search sheet state variables
    this._searchQuery = "";
    this._searchLoading = false;
    this._kioskObscured = false;
    this._kioskDeviceName = "";
    this._kioskListenersAttached = false;
    this._searchResults = [];
    this._searchDisplaySortOverride = null;
    this._searchError = "";
    this._searchTotalRows = 15;  // minimum 15 rows for layout padding
    // Cache search results by media type for better performance
    this._searchResultsByType = {}; // { mediaType: results[] }
    // Track the current search query for cache invalidation
    this._currentSearchQuery = "";
    this._latestSearchToken = 0;
    this._latestManualShiftTime = 0;
    this._searchTimeoutHandle = null;
    this._swapPauseForStop = false;
    this._controlLayoutTemplateValue = {};
    this._controlLayoutResolveCache = {};
    this._cardLayoutTemplateValue = {};
    this._cardLayoutResolveCache = {};
    // Search hierarchy tracking
    this._searchHierarchy = []; // Array of {type: 'artist'|'album', name: string, query: string}
    this._searchBreadcrumb = ""; // Display string for current search context
    // Per-chip linger map to keep MA entity selected briefly after pause
    this._playbackLingerByIdx = {};
    // Track the last resolved entity for each chip to provide "sticky" selection and prevent flickers
    this._lastResolvedEntityIdByChip = {};
    // Track manual active entity overrides selected via More Info sheet
    this._manualActiveEntityByChip = {};
    // Show search-in-sheet flag for entity options sheet
    this._showSearchInSheet = false;
    this._searchHeadersRetracted = false;
    this._searchHeaderOffset = 0;
    this._searchHeaderNaturalHeight = 0;
    this._lastSearchResultsScrollTop = 0;
    this._showResolvedEntities = false;
    // Queue success message
    this._showQueueSuccessMessage = false;
    this._searchActiveOptionsItem = null;
    this._volumeDraggingEntity = null;
    this._dragVolume = 0;
    this._activeSearchRowMenuId = null;
    this._loadingSearchRowMenuId = null;
    this._errorSearchRowMenuId = null;
    this._successSearchRowMenuId = null;
    this._successSearchRowType = null;
    // Search filter toggles
    this._favoritesFilterActive = false;
    this._recentlyPlayedFilterActive = false;
    this._upcomingFilterActive = false;
    this._recommendationsFilterActive = false;
    this._radioModeActive = false;
    // mass_queue availability tracking
    this._massQueueAvailable = false;
    this._hasMassQueueIntegration = null;
    this._checkingMassQueueIntegration = false;
    this._aiRadioShowsAvailable = false;
    // Quick-dismiss mode for action-triggered menu items
    this._quickMenuInvoke = false;
    // Track collapsed layout height for idle mode
    this._collapsedBaselineHeight = 220;
    this._lastRenderedCollapsed = false;
    this._lastRenderedHideControls = false;
    this._baseArtworkObjectFit = "cover";
    this._idleScreen = "default";
    this._adaptiveText = false;
    this._textResizeObserver = null;
    this._currentTextScale = null;
    this._adaptiveTextTargets = new Set();
    this._idleImageTemplate = null;
    this._idleImageTemplateResult = "";
    this._resolvingIdleImageTemplate = false;
    this._idleImageTemplateNeedsResolve = false;
    this._backgroundImageTemplate = null;
    this._backgroundImageTemplateResult = "";
    this._resolvingBackgroundImageTemplate = false;
    this._backgroundImageTemplateNeedsResolve = false;
    this._fontColorTemplate = null;
    this._fontColorTemplateResult = "";
    this._resolvingFontColorTemplate = false;
    this._fontColorTemplateNeedsResolve = false;
    // Artwork controller
    /** @type {ArtworkController} */
    this._artworkController = new ArtworkController(this);
    this._artworkOverrideTemplateCache = this._artworkController.artworkOverrideTemplateCache;
    this._artworkOverrideIndexMap = this._artworkController.artworkOverrideIndexMap;
    this._hideActiveEntityLabel = false;
    this._hideActiveEntityLabelOnIdle = false;
    this._currentDetailsScale = null;
    this._lastNonLyricsLowerContentHeight = null;
    this._lowerControlsHeight = null;

    // Lyrics state & controller
    /** @type {LyricsController} */
    this._lyricsController = new LyricsController(this);
    this._lyricsCache = this._lyricsController.cache;
    this._massLyrics = []; // Array of parsed lyric objects { time, text }
    this._lastLyricsTrackId = null; // Track ID of currently loaded lyrics
    this._lastLyricsArtist = null; // Artist of currently loaded lyrics
    this._lastLyricsTitle = null; // Title of currently loaded lyrics
    this._lastLyricsEntityId = null; // Entity ID of currently loaded lyrics
    this._lyricsActive = false; // Is the lyrics view open?
    this._fetchingLyrics = false;
    this._fetchingCacheKey = null;
    this._lyricsError = false;
    this._suspendAdaptiveScaling = false;
    this._pendingAdaptiveScaleUpdate = false;
    this._adaptiveScrollTimer = null;
    this._marqueeSequentialTimer = null;
    this._marqueeAnimationEndHandler = null;
    this._marqueeObservedElements = null;
    this._lastMarqueeKey = null;
    this._marqueeCleanups = [];
    this._marqueeManualResetTimers = new Map();
    this._suppressMarqueeClick = false;
    this._suppressMarqueeClickTimer = null;
    this._lyricsFetchTimeout = null;
    this._handleGlobalScroll = this._handleGlobalScroll.bind(this);
    this._handleViewportResize = this._handleViewportResize.bind(this);
    this._isNarrowViewport = false;
    this._lastIsMobile = false;

    // Collapse on load if nothing is playing (but respect linger state and idle_timeout_ms)
    // In specialized card modes, skip idle and auto-open dedicated view
    this._idleController.scheduleInitialIdleCheck();
    // Store previous collapsed state
    this._prevCollapsed = null;
    // Search attempted flag for search-in-sheet
    this._searchAttempted = false;
    // Media class filter for search results
    this._searchMediaClassFilter = "all";
    this._keepFiltersOnSearch = false;
    // Track last search chip classes for filter chip row scroll
    this._lastSearchChipClasses = "";
    // --- swipe‑to‑filter helpers ---
    this._swipeStartX = null;
    this._searchSwipeAttached = false;
    // Snapshot of entities that were playing when manual‑select started.
    this._manualSelectPlayingSet = null;
    this._volumeStep = 0.05;
    this._searchInputAutoFocused = false;
    this._disableSearchAutofocus = false;
    // Optimistic playback state after control clicks
    this._optimisticPlayback = null;
    // Debounce entity switching to prevent rapid state changes
    this._lastPlaybackEntityId = null;
    this._entitySwitchDebounceTimer = null;
    // Track previous states to detect transitions
    this._lastMainState = null;
    this._lastMaState = null;
    this._lastMainStateByChip = {};
    this._lastMaStateByChip = {};
    this._lastLingerRenderIdx = null;
    // Initialize TemplateController for Jinja WS subscriptions and JS template evaluation
    /** @type {TemplateController} */
    this._templateController = new TemplateController(this);
    /** @type {VolumeHoldController} */
    this._volumeHoldController = new VolumeHoldController(this);
    this._templateSubscriptions = this._templateController.templateSubscriptions;
    this._activeSubscriptionTokens = this._templateController.activeSubscriptionTokens;
    this._maTemplateValues = this._templateController.maTemplateValues;
    this._volTemplateValues = this._templateController.volTemplateValues;
    this._remoteTemplateValues = this._templateController.remoteTemplateValues;
    this._actionInMenuTemplateValues = this._templateController.actionInMenuTemplateValues;
    this._actionInMenuResolveCache = this._templateController.actionInMenuResolveCache;
    this._alwaysCollapsedTemplateValue = this._templateController.alwaysCollapsedTemplateValue;
    this._alwaysCollapsedResolveCache = this._templateController.alwaysCollapsedResolveCache;
    this._hiddenControlsTemplateValues = this._templateController.hiddenControlsTemplateValues;
    this._hiddenControlsResolveCache = this._templateController.hiddenControlsResolveCache;
    this._disableAutoSelectTemplateValues = this._templateController.disableAutoSelectTemplateValues;
    this._disableAutoSelectResolveCache = this._templateController.disableAutoSelectResolveCache;
    this._controlLayoutTemplateValue = this._templateController.controlLayoutTemplateValue;
    this._controlLayoutResolveCache = this._templateController.controlLayoutResolveCache;
    this._cardLayoutTemplateValue = this._templateController.cardLayoutTemplateValue;
    this._cardLayoutResolveCache = this._templateController.cardLayoutResolveCache;
    this._cardHeightTemplateValue = this._templateController.cardHeightTemplateValue;
    this._cardHeightResolveCache = this._templateController.cardHeightResolveCache;
    this._backgroundFadeTemplateValue = this._templateController.backgroundFadeTemplateValue;
    this._backgroundFadeResolveCache = this._templateController.backgroundFadeResolveCache;
    this._lyricsBackgroundFadeTemplateValue = this._backgroundFadeTemplateValue;
    this._lyricsBackgroundFadeResolveCache = this._backgroundFadeResolveCache;
    this._lockScreenControlsTemplateValue = this._templateController.lockScreenControlsTemplateValue;
    this._lockScreenControlsResolveCache = this._templateController.lockScreenControlsResolveCache;
    this._fullScreenTemplateValue = this._templateController.fullScreenTemplateValue;
    this._fullScreenResolveCache = this._templateController.fullScreenResolveCache;
    this._showChipRowTemplateValue = this._templateController.showChipRowTemplateValue;
    this._showChipRowResolveCache = this._templateController.showChipRowResolveCache;
    this._dualPaneTemplateValue = this._templateController.dualPaneTemplateValue;
    this._dualPaneResolveCache = this._templateController.dualPaneResolveCache;
    this._maResolveCache = this._templateController.maResolveCache;
    this._volResolveCache = this._templateController.volResolveCache;
    this._remoteResolveCache = this._templateController.remoteResolveCache;
    this._compiledJsTemplates = this._templateController.compiledJsTemplates;
    this._maResolveTtlMs = 7000; // refresh every ~7s
    // Manual select timeout for hold-to-pin functionality
    this._manualSelectTimeout = null;
    this._lastActionEntityId = null;
    this._volResolveTtlMs = 7000; // Used for static caching now
    // Track the last entity that was playing for better pause/resume behavior
    this._lastPlayingEntityId = null;
    // Control focus lock to prefer most-recently controlled entity in brief paused window
    this._controlFocusEntityId = null;
    // Track the last active entity per chip index for intra-chip persistence
    this._lastActiveEntityIdByChip = {};
    // Cache for detecting entity state transitions (playing -> stopped)
    this._playerStateCache = {};
    this._volumeOverlayActive = false;
    this._volumeOverlayValue = 0;
    this._volumeOverlayTimer = null;
    this._internalVolumeSuppressTimer = null;
    this._lastTrackedVolumeLevel = null;
    this._lastTrackedVolEntityId = null;
    this._volumeOverlayMuted = false;
    this._internalVolumeChangeFlag = false;
    this._showVolumeOverlay = false;
    this._holdTitleForVolume = false;
    this._queueOperationPromise = Promise.resolve();
    this._queueOpsTotal = 0;
    this._queueOpsCompleted = 0;
    this._queueOpsTimeout = null;
    this._lastResolvedMaUsername = null;
    this.isDualPaneSecondary = false;
    this.dualPaneHost = null;
    this.dualPaneConfig = null;
    this.dualPaneSelectedIndex = 0;
    this.dualPanePinnedIndex = null;
    this.dualPaneSessionEntities = [];
    this.dualPaneAutoEntities = [];
    this._dualPaneSecondaryConfigFor = null;
    this._dualPaneSecondaryConfigKey = null;
    this._dualPaneSecondaryConfigCache = null;
    this._lastAppliedDualPaneConfig = null;
    this._lastAppliedDualPaneConfigKey = "";
    this._dualPaneInitialSynced = false;
    this._dualPanePendingSelectionSync = false;
    this._explicitShowChipRow = null;
    this._explicitHideMenuPlayer = false;
  }

  // Idle Controller Delegations & Getters
  _ensureIdleController() {
    if (!this._idleController) {
      this._idleController = new IdleController(this);
    }
    return this._idleController;
  }

  get _isIdle() {
    return this._ensureIdleController().isIdle;
  }

  set _isIdle(val) {
    this._ensureIdleController().isIdle = Boolean(val);
  }

  get _idleTimeout() {
    return this._ensureIdleController().idleTimeout;
  }

  set _idleTimeout(val) {
    this._ensureIdleController().idleTimeout = val;
  }

  get _idleTimeoutMs() {
    return this._ensureIdleController().idleTimeoutMs;
  }

  set _idleTimeoutMs(val) {
    this._ensureIdleController().idleTimeoutMs = val;
  }

  get _idleScreenApplied() {
    return this._ensureIdleController().idleScreenApplied;
  }

  set _idleScreenApplied(val) {
    this._ensureIdleController().idleScreenApplied = Boolean(val);
  }

  get _hasSeenPlayback() {
    return this._ensureIdleController().hasSeenPlayback;
  }

  set _hasSeenPlayback(val) {
    this._ensureIdleController().hasSeenPlayback = Boolean(val);
  }

  // Template Controller Delegations
  _subscribeToTemplate(idx, type, templateString) {
    return this._templateController.subscribeToTemplate(idx, type, templateString);
  }

  _unsubscribeFromTemplate(idx, type) {
    return this._templateController.unsubscribeFromTemplate(idx, type);
  }

  _ensureResolvedTemplateForIndex(idx, typeKey, rawValue, cacheObj, templateValsObj, options = {}) {
    return this._templateController.ensureResolvedTemplateForIndex(
      idx,
      typeKey,
      rawValue,
      options,
      cacheObj,
      templateValsObj
    );
  }

  _ensureResolvedMaForIndex(idx) {
    return this._templateController.ensureResolvedMaForIndex(idx);
  }

  _ensureResolvedVolForIndex(idx) {
    return this._templateController.ensureResolvedVolForIndex(idx);
  }

  _ensureResolvedRemoteForIndex(idx) {
    return this._templateController.ensureResolvedRemoteForIndex(idx);
  }

  _ensureResolvedHiddenControlsForIndex(idx) {
    return this._templateController.ensureResolvedHiddenControlsForIndex(idx);
  }

  _ensureResolvedDisableAutoSelectForIndex(idx) {
    return this._templateController.ensureResolvedDisableAutoSelectForIndex(idx);
  }

  _ensureResolvedMaUsernameForIndex(idx) {
    return this._templateController.ensureResolvedMaUsernameForIndex(idx);
  }

  _normalizeMaUsernameValue(val) {
    if (typeof val !== "string" && (typeof val !== "number" || !Number.isFinite(val))) {
      return null;
    }
    const trimmed = String(val).trim();
    if (!trimmed) return null;
    if (
      trimmed.includes("{{") ||
      trimmed.includes("{%") ||
      (trimmed.startsWith("[[[") && trimmed.endsWith("]]]"))
    ) {
      return null;
    }
    return trimmed;
  }

  _getResolvedMaUsernameFromRawSync(raw, cacheKey, extraContext = null) {
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith("[[[") && trimmed.endsWith("]]]")) {
      return this._normalizeMaUsernameValue(this._evaluateJsTemplate(trimmed, extraContext));
    }

    if (trimmed.includes("{{") || trimmed.includes("{%")) {
      const cache = this._templateController?.maUsernameResolveCache;
      const templateVals = this._templateController?.maUsernameTemplateValues;
      if (
        cache &&
        Object.prototype.hasOwnProperty.call(cache, cacheKey) &&
        (templateVals?.[cacheKey]?.template || "").trim() === trimmed
      ) {
        return this._normalizeMaUsernameValue(cache[cacheKey]?.value);
      }
      return undefined;
    }

    return trimmed;
  }

  _getResolvedMusicAssistantUsernameSync(idx = this._selectedIndex) {
    const obj = this.entityObjs?.[idx];
    const entityRaw = obj?.music_assistant_username;
    if (typeof entityRaw === "string" && entityRaw.trim() !== "") {
      const extraContext = obj?.entity_id ? { entity: obj.entity_id } : null;
      const resolvedEntity = this._getResolvedMaUsernameFromRawSync(entityRaw, idx, extraContext);
      if (resolvedEntity === undefined) return undefined;
      if (resolvedEntity) return resolvedEntity;
    }

    const cardRaw = this.config?.music_assistant_username;
    if (typeof cardRaw === "string" && cardRaw.trim() !== "") {
      return this._getResolvedMaUsernameFromRawSync(cardRaw, "card");
    }
    return null;
  }

  async _resolveMusicAssistantUsername(idx = this._selectedIndex) {
    const obj = this.entityObjs?.[idx];
    const baseContext = this._getTemplateContext?.() || {};

    const entityRaw = obj?.music_assistant_username;
    if (typeof entityRaw === "string" && entityRaw.trim() !== "") {
      const extraContext = obj?.entity_id ? { entity: obj.entity_id } : null;
      let resolvedEntity = this._getResolvedMaUsernameFromRawSync(entityRaw, idx, extraContext);
      if (resolvedEntity === undefined && this.hass) {
        const ctx = extraContext ? { ...baseContext, ...extraContext } : baseContext;
        resolvedEntity = this._normalizeMaUsernameValue(
          await resolveStringTemplate(this.hass, entityRaw, ctx)
        );
      }
      if (resolvedEntity) return resolvedEntity;
    }

    const cardRaw = this.config?.music_assistant_username;
    if (typeof cardRaw === "string" && cardRaw.trim() !== "") {
      let resolvedCard = this._getResolvedMaUsernameFromRawSync(cardRaw, "card");
      if (resolvedCard === undefined && this.hass) {
        resolvedCard = this._normalizeMaUsernameValue(
          await resolveStringTemplate(this.hass, cardRaw, baseContext)
        );
      }
      if (resolvedCard) return resolvedCard;
    }

    return null;
  }

  _evaluateJsTemplate(templateStr, extraContext = null) {
    return this._templateController.evaluateJsTemplate(templateStr, extraContext);
  }

  _syncTemplateSubscriptions(type, currentContext, rawConfigData) {
    return this._templateController.syncTemplateSubscriptions(type, currentContext, rawConfigData);
  }

  _syncEntityTemplateSubscriptions(typeKey, currentContext) {
    return this._templateController.syncEntityTemplateSubscriptions(typeKey, currentContext);
  }

  // Get the resolved playback entity id for a chip index, preferring cache
  _getResolvedPlaybackEntityIdSync(idx) {
    return this._getEntityForPurpose(idx, 'playback_control');
  }

  // Get the resolved volume entity id for a chip index, preferring cache
  _getResolvedVolumeEntityIdSync(idx) {
    const obj = this.entityObjs[idx];
    if (!obj) return null;

    // If follow_active_volume is enabled, return the active playback entity
    if (obj.follow_active_volume) {
      return this._getActivePlaybackEntityId();
    }

    const cached = this._volResolveCache?.[idx]?.id;
    if (cached && typeof cached === 'string') return cached;
    const raw = obj.volume_entity;
    if (raw && typeof raw === 'string') {
      const looksTemplate = raw.includes('{{') || raw.includes('{%') || raw.trim().startsWith('[[[');
      if (!looksTemplate) return raw;
    }
    return obj.entity_id;
  }

  // Get the actual resolved MA entity for state detection (can be unconfigured entities)
  _getActualResolvedMaEntityForState(idx) {
    const obj = this.entityObjs[idx];
    if (!obj) return null;

    let candidateMaId = null;
    const cached = this._maResolveCache?.[idx]?.id;
    if (cached && typeof cached === 'string') {
      candidateMaId = cached;
    } else {
      // No cache - check if we have a static MA entity
      const rawMaEntity = obj.music_assistant_entity;
      if (
        rawMaEntity &&
        typeof rawMaEntity === 'string' &&
        !rawMaEntity.includes('{{') &&
        !rawMaEntity.includes('{%') &&
        !rawMaEntity.trim().startsWith('[[[')
      ) {
        candidateMaId = rawMaEntity;
      }
    }

    const mainId = obj.entity_id;
    if (!candidateMaId || candidateMaId === mainId) {
      return mainId;
    }

    const mainState = mainId ? this.hass?.states?.[mainId] : null;
    const candidateState = candidateMaId ? this.hass?.states?.[candidateMaId] : null;

    const mainIsMa = mainState ? isMusicAssistantEntity(mainState) : false;
    const candidateIsMa = candidateState ? isMusicAssistantEntity(candidateState) : false;

    // If main entity is a Music Assistant player, but configured candidate is NOT,
    // prefer the actual Music Assistant player (mainId).
    if (mainIsMa && !candidateIsMa) {
      return mainId;
    }

    // If both are Music Assistant entities, prioritize the one with an active queue or playing
    if (mainIsMa && candidateIsMa) {
      const mainHasQueue = Boolean(mainState?.attributes?.active_queue);
      const candHasQueue = Boolean(candidateState?.attributes?.active_queue);
      if (mainHasQueue && !candHasQueue) {
        return mainId;
      }
      if (candHasQueue && !mainHasQueue) {
        return candidateMaId;
      }
      if (this._isEntityPlaying?.(mainState) && !this._isEntityPlaying?.(candidateState)) {
        return mainId;
      }
    }

    return candidateMaId;
  }

  _isEntityPlaying(stateObj) {
    if (!stateObj) return false;
    const s = stateObj.state?.toLowerCase();
    return s === "playing" || s === "buffering";
  }

  // Check if the currently selected entity (or its MA equivalent) is playing
  _isCurrentEntityPlaying() {
    const mainId = this.currentEntityId;
    const maId = this._getActualResolvedMaEntityForState(this._selectedIndex);
    const mainState = mainId ? this.hass?.states?.[mainId] : null;
    const maState = maId ? this.hass?.states?.[maId] : null;

    return this._isEntityPlaying(mainState) || this._isEntityPlaying(maState);
  }

  // Resolve template at action time with fallback to main entity (async)
  async _resolveTemplateAtActionTime(templateString, fallbackEntityId) {
    return resolveTemplateAtActionTime(
      this.hass,
      templateString,
      fallbackEntityId,
      this._getTemplateContext?.() || {}
    );
  }

  _attachSearchSwipe() {
    return this._searchController.attachSearchSwipe();
  }

  _getMockItemFromCurrentTrack() {
    return this._searchController.getMockItemFromCurrentTrack();
  }

  _isCurrentlyPlayingRadio() {
    return this._searchController.isCurrentlyPlayingRadio();
  }

  _handlePlaySimilar() {
    return this._searchController.handlePlaySimilar();
  }

  async _handleAddCurrentToPlaylist() {
    return this._searchController.handleAddCurrentToPlaylist();
  }

  async _searchArtistFromNowPlaying() {
    if (!this._isDualPaneSecondary && this._dualPaneCompanionCardType === "search") {
      const secondary = this._getSecondaryPaneElement();
      if (secondary && typeof secondary._searchArtistFromNowPlaying === "function") {
        return secondary._searchArtistFromNowPlaying();
      }
    }
    return this._searchController.searchArtistFromNowPlaying();
  }

  async _resolveMediaUri(mediaType, name, extraParams = {}, entityId) {
    return this._searchController.resolveMediaUri(mediaType, name, extraParams, entityId);
  }

  _resolveAlbumUri(albumName, artistName, entityId) {
    return this._searchController.resolveAlbumUri(albumName, artistName, entityId);
  }

  _resolveArtistUri(artistName, entityId) {
    return this._searchController.resolveArtistUri(artistName, entityId);
  }

  _resolvePlaylistUri(playlistName, entityId) {
    return this._searchController.resolvePlaylistUri(playlistName, entityId);
  }

  async _searchAlbumFromNowPlaying() {
    if (!this._isDualPaneSecondary && this._dualPaneCompanionCardType === "search") {
      const secondary = this._getSecondaryPaneElement();
      if (secondary && typeof secondary._searchAlbumFromNowPlaying === "function") {
        return secondary._searchAlbumFromNowPlaying();
      }
    }
    return this._searchController.searchAlbumFromNowPlaying();
  }

  _showSearchSheetInOptions(mode = "default") {
    return this._searchController.showSearchSheetInOptions(mode);
  }

  _openQuickSearchOverlay(mode = "default") {
    return this._searchController.openQuickSearchOverlay(mode);
  }

  _handleNavigate(path, openInNewTab = false) {
    if (typeof path !== "string" || !path.trim()) {
      return;
    }
    const target = path.trim();

    if (/^(?:ks|app):\/\//i.test(target)) {
      window.location.assign(target);
      return;
    }

    const navEvent = new CustomEvent("hass-navigate", {
      detail: { path: target },
      bubbles: true,
      composed: true
    });
    this.dispatchEvent(navEvent);

    if (navEvent.defaultPrevented) {
      return;
    }

    let handled;
    if (target.startsWith("#")) {
      window.location.hash = target;
      handled = true;
    } else if (/^https?:\/\//i.test(target)) {
      if (openInNewTab) {
        window.open(target, "_blank", "noopener,noreferrer");
        return;
      }
      window.location.assign(target);
      handled = true;
    } else if (this.hass?.navigate) {
      this.hass.navigate(target);
      handled = true;
    } else {
      window.history.pushState(null, "", target);
      handled = true;
    }

    if (handled) {
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    }
  }



  _hideSearchSheetInOptions() {
    return this._searchController.hideSearchSheetInOptions();
  }

  _closeMenuIfOpen() {
    return this._searchController.closeMenuIfOpen();
  }

  _sortSearchResults(results, sortModeOverride = null) {
    return this._searchController.sortSearchResults(results, sortModeOverride);
  }

  _getConfiguredSearchResultsSortMode() {
    return this._searchController.getConfiguredSearchResultsSortMode();
  }

  _mapLegacySortOption(mode) {
    return this._searchController.mapLegacySortOption(mode);
  }

  _isSortableSearchMode(mode) {
    return this._searchController.isSortableSearchMode(mode);
  }

  _getOppositeSearchSortMode(mode) {
    return this._searchController.getOppositeSearchSortMode(mode);
  }

  _shouldShowSearchSortToggle() {
    return this._searchController.shouldShowSearchSortToggle();
  }

  _toggleSearchResultsSortDirection() {
    return this._searchController.toggleSearchResultsSortDirection();
  }

  _getActiveSearchDisplaySortMode() {
    return this._searchController.getActiveSearchDisplaySortMode();
  }

  _getSearchSortToggleIcon() {
    return this._searchController.getSearchSortToggleIcon();
  }

  _getSearchSortToggleTitle() {
    return this._searchController.getSearchSortToggleTitle();
  }

  _getDisplaySearchResults() {
    return this._searchController.getDisplaySearchResults();
  }

  _getSearchResultsLimit() {
    return this._searchController.getSearchResultsLimit();
  }

  _getSearchResultsCount() {
    return this._searchController.getSearchResultsCount();
  }

  _shouldShowSearchResultsCount() {
    return this._searchController.shouldShowSearchResultsCount();
  }

  _getSearchResultsCountLabel() {
    return this._searchController.getSearchResultsCountLabel();
  }








  async _doSearch(mediaType = null, searchParams = {}) {
    return this._searchController.doSearch(mediaType, searchParams);
  }

  async _playCurrentCollection() {
    return this._searchController.playCurrentCollection();
  }

  // Handle explicit search submission from UI (Enter key or Search Button)
  _handleSearchSubmit() {
    return this._searchController.handleSearchSubmit();
  }

  _handleProgressiveSearchResults(chunk, cacheKey, searchToken) {
    return this._searchController.handleProgressiveSearchResults(chunk, cacheKey, searchToken);
  }

  // Derive the list of visible search filter chips based on cached results and entity visibility settings
  _getVisibleSearchFilterClasses() {
    return this._searchController.getVisibleSearchFilterClasses();
  }

  async _playMediaFromSearch(item, event) {
    return this._searchController.playMediaFromSearch(item, event);
  }

  async _performSearchPlayback(item, targetEntityId) {
    return this._searchController.performSearchPlayback(item, targetEntityId);
  }

  _collectPlaybackMonitorIds(targetEntityId) {
    return this._searchController.collectPlaybackMonitorIds(targetEntityId);
  }

  _snapshotPlaybackState(entityIds) {
    return this._searchController.snapshotPlaybackState(entityIds);
  }

  async _waitForPlaybackChange(snapshot, entityIds, timeout = 2500, { requireMediaChange = false } = {}) {
    const controller = this._searchController || new SearchController(this);
    return controller.waitForPlaybackChange(snapshot, entityIds, timeout, { requireMediaChange });
  }

  async _performSearchOptionAction(item, mode) {
    return this._searchController.performSearchOptionAction(item, mode);
  }

  async _invokePlayMedia(targetEntityId, item) {
    return this._searchController.invokePlayMedia(targetEntityId, item);
  }

  _delay(ms) {
    return new Promise(resolve => {
      const timerHost = typeof window !== "undefined" ? window : globalThis;
      timerHost.setTimeout(resolve, ms);
    });
  }

  async _queueMediaFromSearch(item) {
    return this._queueController.queueMediaFromSearch(item);
  }

  // Handle hierarchical search - search for albums by artist
  async _searchArtistAlbums(artistName, artistUri = null) {
    return this._searchController.searchArtistAlbums(artistName, artistUri);
  }

  // Go back in search hierarchy
  _goBackInSearch() {
    return this._searchController.goBackInSearch();
  }

  _scrollToTop() {
    return this._searchController.scrollToTop();
  }

  _getSearchHeaderHeight() {
    return this._searchController.getSearchHeaderHeight();
  }

  _updateSearchHeaderPosition(offset, animated = false) {
    return this._searchController.updateSearchHeaderPosition(offset, animated);
  }

  _getSearchResultsElement() {
    return this._searchController.getSearchResultsElement();
  }

  _applySearchHeaderDelta(delta) {
    return this._searchController.applySearchHeaderDelta(delta);
  }

  _setSearchHeadersRetracted(retracted, animated = true) {
    return this._searchController.setSearchHeadersRetracted(retracted, animated);
  }

  _handleSearchResultsScroll(e, pinSearchHeaders) {
    return this._searchController.handleSearchResultsScroll(e, pinSearchHeaders);
  }

  _handleFilterChipsWheel(e) {
    return this._searchController.handleFilterChipsWheel(e);
  }

  _handleHeaderWheel(e, pinSearchHeaders) {
    return this._searchController.handleHeaderWheel(e, pinSearchHeaders);
  }

  _handleHeaderTouchStart(e) {
    return this._searchController.handleHeaderTouchStart(e);
  }

  _handleHeaderTouchMove(e, pinSearchHeaders) {
    return this._searchController.handleHeaderTouchMove(e, pinSearchHeaders);
  }

  _handleHeaderTouchEnd() {
    return this._searchController.handleHeaderTouchEnd();
  }

  _handleSearchContainerWheel(e, pinSearchHeaders) {
    return this._searchController.handleSearchContainerWheel(e, pinSearchHeaders);
  }

  _handleSearchResultsWheel(e, pinSearchHeaders) {
    return this._searchController.handleSearchResultsWheel(e, pinSearchHeaders);
  }

  _handleResultsTouchStart(e) {
    return this._searchController.handleResultsTouchStart(e);
  }

  _handleResultsTouchMove(e, pinSearchHeaders) {
    return this._searchController.handleResultsTouchMove(e, pinSearchHeaders);
  }

  _handleResultsTouchEnd() {
    return this._searchController.handleResultsTouchEnd();
  }

  // Check if a search result is clickable for hierarchical navigation
  _isClickableSearchResult(item) {
    return this._searchController.isClickableSearchResult(item);
  }

  // Get the tooltip title for clickable search results
  _getSearchResultClickTitle(item) {
    return this._searchController.getSearchResultClickTitle(item);
  }

  // Force-invalidate the "Next Up" results cache
  _invalidateUpcomingCache() {
    return this._searchController.invalidateUpcomingCache();
  }

  _toggleRadioMode() {
    return this._searchController.toggleRadioMode();
  }

  // Toggle favorites filter - use existing _doSearch method with favorites parameter
  async _toggleFavoritesFilter() {
    return this._searchController.toggleFavoritesFilter();
  }

  // Toggle recently played filter
  async _toggleRecentlyPlayedFilter(forceState = null) {
    return this._searchController.toggleRecentlyPlayedFilter(forceState);
  }

  // Toggle upcoming queue filter
  async _toggleUpcomingFilter(forceState = null) {
    return this._searchController.toggleUpcomingFilter(forceState);
  }

  // Toggle recommendations filter (mass_queue)
  async _toggleRecommendationsFilter(forceState = null) {
    return this._searchController.toggleRecommendationsFilter(forceState);
  }

  /**
   * Attempts to restore search results from cache based on the current media type.
   * @param {string} currentMediaType
   * @returns {boolean} True if restored from cache, false otherwise
   */
  _restoreSearchResultsFromCache(currentMediaType) {
    return this._searchController.restoreSearchResultsFromCache(currentMediaType);
  }

  // Get next track from Music Assistant (delegated to QueueController)
  async _getUpcomingQueue(hass, entityId, limit = 250) {
    return this._queueController.getUpcomingQueue(hass, entityId, limit);
  }

  // Get recommendations using mass_queue integration (delegated to QueueController)
  async _getRecommendations(hass, entityId, mediaType = null, limit = 20) {
    return this._queueController.getRecommendations(hass, entityId, mediaType, limit);
  }

  // Check if mass_queue integration is available and enabled (delegated to QueueController)
  async _isMassQueueIntegrationAvailable(hass) {
    return this._queueController.isMassQueueIntegrationAvailable(hass);
  }

  // Check if Music Assistant AI Radio shows are available
  async _checkAiRadioAvailability() {
    return this._searchController.checkAiRadioAvailability();
  }

  // Get queue using mass_queue integration (delegated to QueueController)
  async _getUpcomingQueueWithMassQueue(hass, entityId, limit = 250) {
    return this._queueController.getUpcomingQueueWithMassQueue(hass, entityId, limit);
  }

  // Queue reordering methods (delegated to QueueController)
  _enqueueQueueOperation(operationFn) {
    return this._queueController.enqueueQueueOperation(operationFn);
  }

  async _moveQueueItemUp(queueItemId) {
    return this._queueController.moveQueueItemUp(queueItemId);
  }

  async _moveQueueItemDown(queueItemId) {
    return this._queueController.moveQueueItemDown(queueItemId);
  }

  async _moveQueueItemNext(queueItemId) {
    return this._queueController.moveQueueItemNext(queueItemId);
  }

  async _removeQueueItem(queueItemId) {
    return this._queueController.removeQueueItem(queueItemId);
  }

  async _clearQueueFromHere() {
    return this._queueController.clearQueueFromHere();
  }

  _showQueueError(message) {
    return this._queueController.showQueueError(message);
  }

  _moveQueueItemInUI(queueItemId, direction) {
    return this._queueController.moveQueueItemInUI(queueItemId, direction);
  }

  async _onQueueItemMoved(e) {
    return this._queueController.onQueueItemMoved(e);
  }

  _moveQueueItemInUIByIndex(oldIndex, newIndex) {
    return this._queueController.moveQueueItemInUIByIndex(oldIndex, newIndex);
  }

  _advanceQueueInUI(queueItemId = null, isManual = false) {
    return this._queueController.advanceQueueInUI(queueItemId, isManual);
  }

  _removeQueueItemFromUI(queueItemId) {
    return this._queueController.removeQueueItemFromUI(queueItemId);
  }

  _isMusicAssistantEntity() {
    return this._queueController.isMusicAssistantEntity();
  }

  _looksLikeMusicAssistantState(state) {
    if (!state) return false;
    return isMusicAssistantEntity(state);
  }

  // Check if current entity media content type is music
  _isMusicContentType() {
    const states = [
      this.metadataStateObj,
      this.currentActivePlaybackStateObj,
      this.currentPlaybackStateObj,
      this.currentStateObj,
      this._getMusicAssistantState(),
    ];
    for (const state of states) {
      const type = state?.attributes?.media_content_type;
      if (typeof type === "string" && type.trim().length > 0) {
        return type.trim().toLowerCase() === "music";
      }
    }
    return false;
  }

  _getTransferQueueTargets() {
    return this._queueController.getTransferQueueTargets();
  }

  _hasQueueInState(maState) {
    return this._queueController.hasQueueInState(maState);
  }

  async _updateTransferQueueAvailability({ refresh = false } = {}) {
    return this._queueController.updateTransferQueueAvailability({ refresh });
  }

  _canShowTransferQueueOption() {
    return this._queueController.canShowTransferQueueOption();
  }

  _openTransferQueue() {
    return this._queueController.openTransferQueue();
  }

  _closeTransferQueue() {
    return this._queueController.closeTransferQueue();
  }

  async _transferQueueTo(target) {
    return this._queueController.transferQueueTo(target);
  }

  _buildTransferQueuePayload(sourceId, targetId) {
    return this._queueController.buildTransferQueuePayload(sourceId, targetId);
  }

  _refreshQueue({ delayMs = 50 } = {}) {
    return this._queueController.refreshQueue({ delayMs });
  }

  async _subscribeToQueueUpdates() {
    return this._queueController.subscribeToQueueUpdates();
  }

  _unsubscribeFromQueueUpdates() {
    return this._queueController.unsubscribeFromQueueUpdates();
  }

  async _getUpcomingQueueOriginal(hass, entityId, limit = 20) {
    return this._queueController.getUpcomingQueueOriginal(hass, entityId, limit);
  }

  // Apply favorites filter to current results (called when switching filter chips)
  async _applyLocalFavoritesFilter(results = []) {
    return this._searchController.applyLocalFavoritesFilter(results);
  }

  // Handle clicks on search result titles
  async _handleSearchResultClick(item, event) {
    return this._searchController.handleSearchResultClick(item, event);
  }

  // Stack-safe loader: fetches album tracks without modifying _searchHierarchy
  async _loadAlbumTracks(albumUri, albumName, artistName = null) {
    return this._searchController.loadAlbumTracks(albumUri, albumName, artistName);
  }

  // Handle hierarchical search - search for tracks by album
  async _searchAlbumTracks(albumName, artistName, albumUri = null) {
    return this._searchController.searchAlbumTracks(albumName, artistName, albumUri);
  }

  // Helper to load tracks for a playlist via mass_queue or browse_media
  async _loadPlaylistTracks(playlistUri, playlistName) {
    return this._searchController.loadPlaylistTracks(playlistUri, playlistName);
  }

  // Handle hierarchical search - search for tracks in a playlist
  async _searchPlaylistTracks(playlistName, playlistUri) {
    return this._searchController.searchPlaylistTracks(playlistName, playlistUri);
  }

  async _fetchMassQueueTracks(uri, serviceName) {
    return this._queueController.fetchMassQueueTracks(uri, serviceName);
  }

  _setSearchResultsFromMassQueue(tracks, queryName) {
    return this._queueController.setSearchResultsFromMassQueue(tracks, queryName);
  }



  // Notify Home Assistant to recalculate layout
  _notifyResize() {
    this.dispatchEvent(new Event("iron-resize", { bubbles: true, composed: true }));
  }

  _setupAdaptiveTextObserver() {
    if (!this._adaptiveText || this._textResizeObserver || typeof ResizeObserver === "undefined" || !this.isConnected) {
      return;
    }
    this._textResizeObserver = new ResizeObserver(() => this._updateAdaptiveTextScale());
    this._textResizeObserver.observe(/** @type {Element} */ (/** @type {unknown} */ (this)));
    this._updateAdaptiveTextScale();
  }

  _teardownAdaptiveTextObserver() {
    if (this._textResizeObserver) {
      this._textResizeObserver.disconnect();
      this._textResizeObserver = null;
    }
    this._currentTextScale = null;
    this._setAdaptiveTextVars(1, new Set());
  }

  _setAdaptiveTextVars(scale, overrideTargets, detailsScale) {
    if (!this.style) return;
    const targetSet = overrideTargets || this._adaptiveTextTargets;
    const safeScale = Number.isFinite(scale) ? scale : 1;
    const scaleString = safeScale.toFixed(2);
    this.style.setProperty("--yamp-text-scale", scaleString);
    for (const [target, varName] of Object.entries(ADAPTIVE_TEXT_VAR_MAP)) {
      const isActive = !!targetSet?.has(target);
      this.style.setProperty(varName, isActive ? scaleString : "1");
    }
    const detailActive = !!targetSet?.has("details");
    const safeDetailsScale = Number.isFinite(detailsScale) ? detailsScale : safeScale;
    const detailScaleString = detailActive ? safeDetailsScale.toFixed(2) : "1";
    const detailLineHeight = detailActive ? this._calculateDetailsLineHeight(safeDetailsScale) : 1.2;
    this.style.setProperty("--yamp-details-scale", detailScaleString);
    this.style.setProperty("--yamp-details-line-height", detailLineHeight.toFixed(2));
    const detailMaxLines = detailActive ? 1 : 3;
    this.style.setProperty("--yamp-details-max-lines", detailMaxLines.toString());
    this.style.setProperty("--yamp-details-line-clamp", detailActive ? "unset" : "3");
    this.style.setProperty("--yamp-details-display", detailActive ? "block" : "-webkit-box");
    this.style.setProperty("--yamp-details-white-space", detailActive ? "nowrap" : "normal");
    const lyricsActive = !!targetSet?.has("lyrics");
    this.style.setProperty("--yamp-text-scale-lyrics", lyricsActive ? safeDetailsScale.toFixed(2) : "1");
  }

  _updateAdaptiveTextObserverState() {
    if (this._adaptiveText && this.isConnected) {
      this._setupAdaptiveTextObserver();
    } else {
      this._teardownAdaptiveTextObserver();
    }
  }

  _handleGlobalScroll() {
    if (!this._adaptiveText) return;
    this._suspendAdaptiveScaling = true;
    this._pendingAdaptiveScaleUpdate = true;
    clearTimeout(this._adaptiveScrollTimer);
    this._adaptiveScrollTimer = setTimeout(() => {
      this._suspendAdaptiveScaling = false;
      if (this._pendingAdaptiveScaleUpdate) {
        this._pendingAdaptiveScaleUpdate = false;
        this._updateAdaptiveTextScale(true);
      }
    }, 400);
  }

  _handleViewportResize() {
    this._updateViewportFlags();
  }

  _updateViewportFlags() {
    if (typeof window === "undefined") return;
    const docWidth = typeof document !== "undefined" ? document.documentElement?.clientWidth : 0;
    const viewportWidth = window.innerWidth || docWidth || 0;
    const isNarrow = viewportWidth > 0 ? viewportWidth <= 520 : this._isNarrowViewport;
    const isMobile = this._isMobile;
    let needsUpdate = false;
    if (isNarrow !== this._isNarrowViewport) {
      this._isNarrowViewport = isNarrow;
      needsUpdate = true;
    }
    if (isMobile !== this._lastIsMobile) {
      this._lastIsMobile = isMobile;
      if (this._idleImageTemplate) this._idleImageTemplateNeedsResolve = true;
      if (this._backgroundImageTemplate) this._backgroundImageTemplateNeedsResolve = true;
      if (this._fontColorTemplate) this._fontColorTemplateNeedsResolve = true;
      needsUpdate = true;
    }
    if (needsUpdate) {
      this.requestUpdate();
    }
  }

  _updateAdaptiveTextScale(force = false) {
    if (!this._adaptiveText) return;
    if (this._suspendAdaptiveScaling && !force) {
      this._pendingAdaptiveScaleUpdate = true;
      return;
    }
    const targetEl = (this._isDualPaneEnabled ? this._getPrimaryCardElement() : null) || this;
    const rect = targetEl?.getBoundingClientRect?.() || this.getBoundingClientRect?.() || { width: 0, height: 0 };
    const width = rect?.width || 0;
    if (!width) return;
    const baselineHeight = this._getAdaptiveBaselineHeight(this._lastRenderedCollapsed || false);
    const height = rect?.height && rect.height > 0 ? rect.height : (baselineHeight || width);
    const widthFactor = width / 360;
    const heightFactor = height / 360;
    const blended = (widthFactor * 0.8) + (heightFactor * 0.2);
    const scale = Math.max(0.85, Math.min(1.4, blended));
    const isLandscapeActive =
      this._isLandscapeLayout && !this._lastRenderedCollapsed && width >= 480;
    const rawDetailScale = this._calculateDetailsScale(
      isLandscapeActive ? Math.round(width * 0.8) : width,
      height
    );
    const detailScale = isLandscapeActive ? Math.min(1.85, rawDetailScale) : rawDetailScale;
    const textScaleChanged = this._currentTextScale === null || Math.abs(this._currentTextScale - scale) > 0.01;
    const detailScaleChanged = this._currentDetailsScale === null || Math.abs(this._currentDetailsScale - detailScale) > 0.02;
    if (!this._lyricsActive) {
      const lowerContentEl = this.shadowRoot?.querySelector('.card-lower-content');
      if (lowerContentEl && lowerContentEl.offsetHeight > 50) {
        this._lastNonLyricsLowerContentHeight = lowerContentEl.offsetHeight;
      }
    }
    if (textScaleChanged || detailScaleChanged) {
      this._currentTextScale = scale;
      this._currentDetailsScale = detailScale;
      this._setAdaptiveTextVars(scale, undefined, detailScale);
      this.requestUpdate();
    }
    this._updateMarquee();
  }

  _getTranslateX(element) {
    if (!element) return 0;
    const style = window.getComputedStyle(element);
    const transform = style.transform || style.webkitTransform;
    if (!transform || transform === "none") return 0;
    try {
      return new DOMMatrix(transform).m41;
    } catch {
      const match = transform.match(/matrix\(([^)]+)\)/);
      if (match) {
        const parts = match[1].split(",");
        return parseFloat(parts[4]) || 0;
      }
      return 0;
    }
  }

  _clearMarqueeResetTimer(container) {
    if (this._marqueeManualResetTimers?.has(container)) {
      clearTimeout(this._marqueeManualResetTimers.get(container));
      this._marqueeManualResetTimers.delete(container);
    }
  }

  _resetMarqueeManual(container, inner, resumeMarquee = true) {
    if (!container || !inner) return;
    this._clearMarqueeResetTimer(container);

    if (!container.hasAttribute("data-marquee-manual")) {
      container.removeAttribute("data-marquee-paused");
      container.removeAttribute("data-marquee-dragging");
      return;
    }

    inner.style.transition = "transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)";
    inner.style.transform = "translateX(0px)";

    let finished = false;
    const finishReset = () => {
      if (finished) return;
      finished = true;
      inner.removeEventListener("transitionend", onTransitionEnd);
      inner.style.transition = "";
      inner.style.transform = "";
      inner.style.opacity = "";
      container.removeAttribute("data-marquee-manual");
      container.removeAttribute("data-marquee-paused");
      container.removeAttribute("data-marquee-dragging");
      this._clearMarqueeResetTimer(container);

      if (resumeMarquee && this.isConnected && container.hasAttribute("data-marquee")) {
        if (container.hasAttribute("data-marquee-sequential")) {
          if (container.getAttribute("data-marquee-active") === "true") {
            container.removeAttribute("data-marquee-active");
            void container.offsetWidth;
            container.setAttribute("data-marquee-active", "true");
          } else {
            const activeEl = this.renderRoot?.querySelector(
              ".details [data-marquee-sequential='true'][data-marquee-active='true']"
            );
            if (!activeEl) {
              container.setAttribute("data-marquee-active", "true");
            }
          }
        }
      }
    };

    const onTransitionEnd = (e) => {
      if (e.target !== inner || e.propertyName !== "transform") return;
      finishReset();
    };

    inner.addEventListener("transitionend", onTransitionEnd);
    const fallbackTimer = setTimeout(finishReset, 450);
    this._marqueeManualResetTimers.set(container, fallbackTimer);
  }

  _setupMarqueeManualInteraction(info) {
    const { container, inner, overflow } = info;
    if (!container || !inner || overflow <= 4) return;

    let isPointerDown = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let startTransformX = 0;
    let hasMovedHorizontally = false;
    let isVerticalScroll = false;
    let lastClientX = 0;
    let lastTime = 0;
    let velocityX = 0;

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      this._clearMarqueeResetTimer(container);
      if (inner._clearMomentum) {
        inner._clearMomentum();
      }

      isPointerDown = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastClientX = e.clientX;
      lastTime = Date.now();
      velocityX = 0;
      hasMovedHorizontally = false;
      isVerticalScroll = false;

      if (container.hasAttribute("data-marquee-manual")) {
        inner.style.transition = "";
        startTransformX = this._getTranslateX(inner);
      } else {
        startTransformX = this._getTranslateX(inner);
        container.setAttribute("data-marquee-paused", "true");
      }
      currentX = startTransformX;
    };

    const onPointerMove = (e) => {
      if (!isPointerDown || e.pointerId !== pointerId) return;
      if (isVerticalScroll) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!hasMovedHorizontally) {
        if (Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx)) {
          isVerticalScroll = true;
          container.removeAttribute("data-marquee-paused");
          return;
        }
        if (Math.abs(dx) > 6) {
          hasMovedHorizontally = true;
          container.setAttribute("data-marquee-manual", "true");
          container.setAttribute("data-marquee-dragging", "true");
          inner.style.transition = "";
          inner.style.opacity = "1";
          try {
            if (container.setPointerCapture) {
              container.setPointerCapture(e.pointerId);
            }
          } catch {
            // Ignore capture failures on unsupported elements
          }
        }
      }

      if (hasMovedHorizontally) {
        if (e.cancelable) e.preventDefault();
        const now = Date.now();
        const dt = now - lastTime;
        if (dt > 0) {
          velocityX = (e.clientX - lastClientX) / dt;
          lastClientX = e.clientX;
          lastTime = now;
        }

        const maxScroll = -Math.ceil(overflow);
        const targetX = Math.min(0, Math.max(maxScroll, startTransformX + dx));
        currentX = targetX;
        inner.style.transform = `translateX(${targetX}px)`;
      }
    };

    const onPointerUp = (e) => {
      if (!isPointerDown || e.pointerId !== pointerId) return;
      isPointerDown = false;
      container.removeAttribute("data-marquee-dragging");

      try {
        if (container.hasPointerCapture && container.hasPointerCapture(pointerId)) {
          container.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release failures
      }

      if (hasMovedHorizontally) {
        this._suppressMarqueeClick = true;
        if (this._suppressMarqueeClickTimer) {
          clearTimeout(this._suppressMarqueeClickTimer);
        }
        this._suppressMarqueeClickTimer = setTimeout(() => {
          this._suppressMarqueeClick = false;
        }, 350);

        const maxScroll = -Math.ceil(overflow);
        if (Math.abs(velocityX) > 0.25) {
          const momentumDist = velocityX * 160;
          const finalX = Math.min(0, Math.max(maxScroll, currentX + momentumDist));
          currentX = finalX;
          inner.style.transition = "transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)";
          inner.style.transform = `translateX(${finalX}px)`;
          inner._clearMomentum = () => {
            inner.removeEventListener("transitionend", inner._clearMomentum);
            inner.style.transition = "";
            inner._clearMomentum = null;
          };
          inner.addEventListener("transitionend", inner._clearMomentum);
        }

        if (e.pointerType === "touch") {
          this._clearMarqueeResetTimer(container);
          const timer = setTimeout(() => {
            this._resetMarqueeManual(container, inner);
          }, 3000);
          this._marqueeManualResetTimers.set(container, timer);
        } else {
          // Desktop mouse: check if still hovered. If hovered, wait for mouseleave on .details.
          // Otherwise set a fallback timer in case mouse is already outside.
          const detailsEl = this.renderRoot?.querySelector(".details");
          const isHovered = detailsEl?.matches(":hover") || container.matches(":hover");
          if (!isHovered) {
            this._clearMarqueeResetTimer(container);
            const timer = setTimeout(() => {
              this._resetMarqueeManual(container, inner);
            }, 3000);
            this._marqueeManualResetTimers.set(container, timer);
          }
        }
      } else {
        container.removeAttribute("data-marquee-paused");
      }
    };

    const onWheel = (e) => {
      const isHorizontalScroll = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!isHorizontalScroll) return;

      this._clearMarqueeResetTimer(container);
      const rawDelta = e.deltaX;
      if (rawDelta === 0) return;

      let factor = 1;
      if (e.deltaMode === 1) factor = 20;
      else if (e.deltaMode === 2) factor = 100;
      const delta = rawDelta * factor;

      if (e.cancelable) e.preventDefault();

      if (!container.hasAttribute("data-marquee-manual")) {
        currentX = this._getTranslateX(inner);
        container.setAttribute("data-marquee-manual", "true");
        inner.style.transition = "";
        inner.style.opacity = "1";
        inner.style.transform = `translateX(${currentX}px)`;
      }

      const maxScroll = -Math.ceil(overflow);
      const targetX = Math.min(0, Math.max(maxScroll, currentX - delta));
      currentX = targetX;
      inner.style.transform = `translateX(${targetX}px)`;

      // If mouse is already outside, set an idle fallback timer.
      const detailsEl = this.renderRoot?.querySelector(".details");
      const isHovered = detailsEl?.matches(":hover") || container.matches(":hover");
      if (!isHovered) {
        const timer = setTimeout(() => {
          this._resetMarqueeManual(container, inner);
        }, 3000);
        this._marqueeManualResetTimers.set(container, timer);
      }
    };

    const onClickCapture = (e) => {
      if (this._suppressMarqueeClick) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    };

    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointercancel", onPointerUp);
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("click", onClickCapture, true);

    this._marqueeCleanups.push(() => {
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerUp);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("click", onClickCapture, true);
    });
  }

  _cleanupMarquee() {
    if (this._marqueeSequentialTimer) {
      clearTimeout(this._marqueeSequentialTimer);
      this._marqueeSequentialTimer = null;
    }
    if (this._marqueeAnimationEndHandler && this._marqueeObservedElements) {
      this._marqueeObservedElements.forEach((el) => {
        el.removeEventListener("animationend", this._marqueeAnimationEndHandler);
      });
      this._marqueeObservedElements = null;
    }
    if (this._marqueeCleanups) {
      this._marqueeCleanups.forEach((cleanup) => cleanup());
      this._marqueeCleanups = [];
    }
    if (this._marqueeManualResetTimers) {
      this._marqueeManualResetTimers.forEach((timer) => clearTimeout(timer));
      this._marqueeManualResetTimers.clear();
    }
    if (this._suppressMarqueeClickTimer) {
      clearTimeout(this._suppressMarqueeClickTimer);
      this._suppressMarqueeClickTimer = null;
    }
    this._suppressMarqueeClick = false;

    if (this.renderRoot) {
      const marqueeContainers = this.renderRoot.querySelectorAll(".details [data-marquee='true']");
      marqueeContainers.forEach((container) => {
        container.removeAttribute("data-marquee-manual");
        container.removeAttribute("data-marquee-paused");
        container.removeAttribute("data-marquee-dragging");
        const inner = container.querySelector(".marquee-inner");
        if (inner) {
          inner.style.transform = "";
          inner.style.transition = "";
          inner.style.opacity = "";
        }
      });
    }

    this._lastMarqueeKey = null;
  }

  _updateMarquee() {
    if (!this.isConnected || !this.renderRoot) return;

    const titleContainer = this.renderRoot.querySelector(".details .track-options-title");
    const artistContainer = this.renderRoot.querySelector(".details .artist");

    const getOverflowInfo = (container) => {
      if (!container) return { container: null, inner: null, overflow: 0, text: "" };
      const inner = container.querySelector(".marquee-inner");
      if (!inner) return { container, inner: null, overflow: 0, text: "" };
      const containerWidth = container.clientWidth;
      const contentWidth = inner.scrollWidth;
      const overflow = contentWidth - containerWidth;
      const text = inner.textContent || "";
      return { container, inner, overflow, text };
    };

    const titleInfo = getOverflowInfo(titleContainer);
    const artistInfo = getOverflowInfo(artistContainer);

    const titleOverflows = titleInfo.overflow > 4;
    const artistOverflows = artistInfo.overflow > 4;

    const marqueeKey = `${titleInfo.text}:${Math.round(titleInfo.overflow / 2) * 2}:${titleOverflows}|${artistInfo.text}:${Math.round(artistInfo.overflow / 2) * 2}:${artistOverflows}`;

    if (this._lastMarqueeKey === marqueeKey) {
      return;
    }

    this._cleanupMarquee();
    this._lastMarqueeKey = marqueeKey;

    const speed = 30; // pixels per second

    const applyMarqueeVars = (info) => {
      const scrollDuration = info.overflow / speed;
      const totalDuration = Math.max(5, Math.round((scrollDuration + 4.3) * 10) / 10);
      info.container.style.setProperty("--yamp-marquee-distance", `-${Math.ceil(info.overflow)}px`);
      info.container.style.setProperty("--yamp-marquee-duration", `${totalDuration}s`);
      info.container.setAttribute("data-marquee", "true");
    };

    const clearMarquee = (info) => {
      if (!info.container) return;
      info.container.removeAttribute("data-marquee");
      info.container.removeAttribute("data-marquee-sequential");
      info.container.removeAttribute("data-marquee-active");
      info.container.removeAttribute("data-marquee-manual");
      info.container.removeAttribute("data-marquee-paused");
      info.container.removeAttribute("data-marquee-dragging");
      info.container.style.removeProperty("--yamp-marquee-distance");
      info.container.style.removeProperty("--yamp-marquee-duration");
      if (info.inner) {
        info.inner.style.transform = "";
        info.inner.style.transition = "";
        info.inner.style.opacity = "";
      }
    };

    if (titleOverflows && artistOverflows) {
      // Both overflow: alternating sequential marquee mode
      applyMarqueeVars(titleInfo);
      applyMarqueeVars(artistInfo);
      titleInfo.container.setAttribute("data-marquee-sequential", "true");
      artistInfo.container.setAttribute("data-marquee-sequential", "true");

      // Start sequential animation with title active first
      titleInfo.container.setAttribute("data-marquee-active", "true");
      artistInfo.container.removeAttribute("data-marquee-active");

      this._setupMarqueeManualInteraction(titleInfo);
      this._setupMarqueeManualInteraction(artistInfo);

      const items = [titleInfo, artistInfo];
      let activeIndex = 0;

      this._marqueeAnimationEndHandler = (e) => {
        if (e.animationName !== "yamp-marquee") return;
        if (!this.isConnected || this._lastMarqueeKey !== marqueeKey) return;



        const current = items[activeIndex];
        if (current?.container) {
          current.container.removeAttribute("data-marquee-active");
        }

        activeIndex = (activeIndex + 1) % items.length;
        const next = items[activeIndex];

        this._marqueeSequentialTimer = setTimeout(() => {
          if (!this.isConnected || this._lastMarqueeKey !== marqueeKey) return;
          if (next?.container) {
            next.container.setAttribute("data-marquee-active", "true");
          }
        }, 600);
      };

      this._marqueeObservedElements = [titleInfo.inner, artistInfo.inner].filter(Boolean);
      this._marqueeObservedElements.forEach((innerEl) => {
        innerEl.addEventListener("animationend", this._marqueeAnimationEndHandler);
      });
    } else if (titleOverflows) {
      // Only title overflows: single infinite marquee
      applyMarqueeVars(titleInfo);
      titleInfo.container.removeAttribute("data-marquee-sequential");
      titleInfo.container.removeAttribute("data-marquee-active");
      clearMarquee(artistInfo);
      this._setupMarqueeManualInteraction(titleInfo);
    } else if (artistOverflows) {
      // Only artist overflows: single infinite marquee
      applyMarqueeVars(artistInfo);
      artistInfo.container.removeAttribute("data-marquee-sequential");
      artistInfo.container.removeAttribute("data-marquee-active");
      clearMarquee(titleInfo);
      this._setupMarqueeManualInteraction(artistInfo);
    } else {
      // Neither overflows
      clearMarquee(titleInfo);
      clearMarquee(artistInfo);
    }

    const detailsEl = this.renderRoot.querySelector(".details");
    if (detailsEl && (titleOverflows || artistOverflows)) {
      const onDetailsMouseLeave = () => {
        [titleInfo, artistInfo].forEach((info) => {
          if (info.container?.hasAttribute("data-marquee-manual")) {
            this._resetMarqueeManual(info.container, info.inner);
          }
        });
      };
      detailsEl.addEventListener("mouseleave", onDetailsMouseLeave);
      this._marqueeCleanups.push(() => {
        detailsEl.removeEventListener("mouseleave", onDetailsMouseLeave);
      });
    }
  }

  _calculateDetailsScale(width, height) {
    const targetSet = this._adaptiveTextTargets;
    if (!targetSet?.has("details") && !targetSet?.has("lyrics")) return 1;

    // Width is the primary driver of text size because text expands horizontally.
    const widthFactor = width / 360;
    const desiredScale = Math.min(3.25, Math.max(1, widthFactor * 0.85 + 0.15));

    // Height acts as a physical constraint so the scaled text doesn't push the layout out of bounds.
    // We compute baseline height requirements dynamically based on what is rendered:
    const isSpacerRendered = this._lastSpacerRendered !== false;
    const isVolumeRendered = this._lastVolumeRendered !== false;

    // Exact baseline calculation:
    // Padding: 32px (16px top/bottom on card-lower-content)
    // Controls: 56px
    // Details unscaled baseline: 56px (48px min-height + 8px margin-top)
    let baselineNeeded = 32 + 56 + 56; // 144
    if (!this._alternateProgressBar) {
      const progressHeight = this.config?.progress_bar_height ?? 16;
      baselineNeeded += Number(progressHeight);
    }
    if (isSpacerRendered) baselineNeeded += 48;
    if (isVolumeRendered) baselineNeeded += 72;

    // Scale cost represents extra pixels needed per 1.0 scale factor
    // Details layout (min-height 48px, margin-top 8px) scales by 56px per 1.0 scale
    const scaleCost = 56;

    const maxHeightScale = Math.max(1, 1 + (height - baselineNeeded) / scaleCost);
    const maxScaleByHeight = Math.min(3.25, maxHeightScale);

    // The base scale must satisfy BOTH physical dimensions (width and height)
    let baseScale = Math.min(desiredScale, maxScaleByHeight);

    if (!isSpacerRendered) {
      // If spacer is missing, allow text to grow up to the height constraint to fill the void
      baseScale = maxScaleByHeight;
    }

    return Math.max(1, baseScale);
  }

  _calculateDetailsLineHeight(scale) {
    const clampedScale = Math.max(1, Math.min(scale, 2.6));
    const extra = Math.max(0, clampedScale - 1);
    // Allow line-height to rise gently from 1.2 to 1.55
    return Math.min(1.55, 1.2 + (extra * 0.35));
  }

  _getAdaptiveBaselineHeight(collapsed = false) {
    const raw = this._cardHeight;
    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      return raw;
    }
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (trimmed) {
        const parsed = Number(trimmed);
        if (Number.isFinite(parsed) && parsed > 0) {
          return parsed;
        }
      }
    }
    if (collapsed || this._alwaysCollapsed) {
      return this._collapsedBaselineHeight || 220;
    }
    return 350;
  }

  async _resolveIdleImageTemplate() {
    if (!this._idleImageTemplate || this._resolvingIdleImageTemplate || !this.hass) return;
    this._resolvingIdleImageTemplate = true;
    try {
      const context = this._getTemplateContext();
      const result = await resolveStringTemplate(this.hass, this._idleImageTemplate, context);
      this._idleImageTemplateResult = (result ?? "").toString().trim();
    } catch (error) {
      this._idleImageTemplateResult = "";
    } finally {
      this._resolvingIdleImageTemplate = false;
      this._idleImageTemplateNeedsResolve = false;
      this.requestUpdate();
    }
  }

  async _resolveBackgroundImageTemplate() {
    if (!this._backgroundImageTemplate || this._resolvingBackgroundImageTemplate || !this.hass) return;
    this._resolvingBackgroundImageTemplate = true;
    try {
      const context = this._getTemplateContext();
      const result = await resolveStringTemplate(this.hass, this._backgroundImageTemplate, context);
      this._backgroundImageTemplateResult = (result ?? "").toString().trim();
    } catch (error) {
      this._backgroundImageTemplateResult = "";
    } finally {
      this._resolvingBackgroundImageTemplate = false;
      this._backgroundImageTemplateNeedsResolve = false;
      this.requestUpdate();
    }
  }

  async _resolveFontColorTemplate() {
    if (!this._fontColorTemplate || this._resolvingFontColorTemplate || !this.hass) return;
    this._resolvingFontColorTemplate = true;
    try {
      const context = this._getTemplateContext();
      const result = await resolveStringTemplate(this.hass, this._fontColorTemplate, context);
      this._fontColorTemplateResult = (result ?? "").toString().trim();
    } catch (error) {
      this._fontColorTemplateResult = "";
    } finally {
      this._resolvingFontColorTemplate = false;
      this._fontColorTemplateNeedsResolve = false;
      this.requestUpdate();
    }
  }

  get _isMobile() {
    if (typeof window === "undefined") return false;
    const docWidth = typeof document !== "undefined" ? document.documentElement?.clientWidth : 0;
    const viewportWidth = window.innerWidth || docWidth || 0;
    const isMobileWidth = viewportWidth > 0 ? viewportWidth <= 768 : false;
    const isMobileUserAgent =
      typeof navigator !== "undefined" &&
      (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || "") ||
        (Boolean(navigator.maxTouchPoints && navigator.maxTouchPoints > 1) && /Macintosh/i.test(navigator.userAgent || "")));
    return Boolean(isMobileWidth || isMobileUserAgent);
  }

  _getTemplateContext() {
    const isDarkMode = Boolean(
      this.hass?.themes?.darkMode ??
      (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)")?.matches)
    );
    return {
      entity: this.currentEntityId || '',
      is_idle: this._isIdle,
      is_playing: this._isCurrentEntityPlaying(),
      is_search: this._showSearchInSheet,
      is_grouping: this._showGrouping,
      is_players: this._showGrouping,
      is_group_players: this._showGrouping,
      is_source: this._showSourceList || this._showSourceMenu,
      is_sound_mode: !!this._showSoundModeList,
      is_announce: !!this._showAnnounceSheet,
      is_lyrics: this._lyricsActive,
      is_options: this._showEntityOptions,
      is_transfer_queue: this._showGrouping || this._showTransferQueue,
      is_any_menu_open: this.isAnyMenuOpen,
      is_fullscreen: this._isFullScreen,
      is_full_screen: this._isFullScreen,
      is_dark_mode: isDarkMode,
      is_mobile: this._isMobile,
      is_music_assistant: this._isMusicAssistantEntity(),
      is_music: this._isMusicContentType(),
      is_kiosk: isKioskSatellite(),
      kiosk_name: this._kioskDeviceName || cachedKioskDeviceName || "",
      current: this.currentActivePlaybackEntityId || this.currentEntityId || '',
    };
  }

  /**
   * Centralized idle state setter. Ensures _cardHeightTemplateNeedsResolve
   * is always flagged when the idle state changes, preventing missed
   * template updates.
   */
  _setIdleState(idle) {
    this._ensureIdleController().setIdleState(idle);
  }
  _ensureArtworkOverrideIndexMap() {
    this._artworkController.ensureArtworkOverrideIndexMap();
  }

  _getArtworkOverrideCacheKey(override, type = "image", stateObj = null) {
    return this._artworkController.getArtworkOverrideCacheKey(override, type, stateObj);
  }

  _getResolvedArtworkOverrideSource(override, sourceValue, type = "image", stateObj = null) {
    return this._artworkController.getResolvedArtworkOverrideSource(override, sourceValue, type, stateObj);
  }

  _getCollapsedArtworkStyle() {
    return this._artworkController.getCollapsedArtworkStyle();
  }

  _getArtworkUrl(state, forceIdleImage = false, ignoreIdleImage = false) {
    return this._artworkController.getArtworkUrl(state, forceIdleImage, ignoreIdleImage);
  }

  _resolveSelectedArtwork(options) {
    return this._artworkController.resolveSelectedArtwork(options);
  }

  _getBackgroundSizeForFit(fit) {
    return this._artworkController.getBackgroundSizeForFit(fit);
  }

  _isExternalImageUrl(url) {
    return this._artworkController.isExternalImageUrl(url);
  }

  async _extractDominantColor(imgUrl) {
    return this._artworkController.extractDominantColor(imgUrl);
  }

  _updateArtworkAspectRatios() {
    this._artworkController.updateArtworkAspectRatios();
  }

  _calculateAspectRatio(url) {
    this._artworkController.calculateAspectRatio(url);
  }

  _normalizeAdaptiveTextTargets(config) {
    if (Array.isArray(config?.adaptive_text_targets)) {
      return config.adaptive_text_targets
        .map((item) => typeof item === "string" ? item.trim().toLowerCase() : "")
        .filter((item) => ADAPTIVE_TEXT_TARGETS.includes(item));
    }
    if (config?.adaptive_text === true) {
      return [...DEFAULT_ADAPTIVE_TEXT_TARGETS];
    }
    return [];
  }

  _normalizeImageSourceValue(value) {
    return this._artworkController.normalizeImageSourceValue(value);
  }

  _resolveImageUrlFromInput(input) {
    return this._artworkController.resolveImageUrlFromInput(input);
  }

  setConfig(rawConfig) {
    this._isEditorPreviewCached = undefined;
    this._favoriteButtonCache?.clear();
    this._lastEntitiesRef = null;
    if (!rawConfig.entities || !Array.isArray(rawConfig.entities) || rawConfig.entities.length === 0) {
      throw new Error("You must define at least one media_player entity.");
    }
    this._explicitShowChipRow = rawConfig?.show_chip_row ?? null;
    this._explicitHideMenuPlayer = rawConfig?.hide_menu_player !== undefined;
    const oldConfig = this.config;
    const oldCardType = oldConfig ? this._cardType : null;
    const templateName = rawConfig.template || "custom";
    const templateBase = getTemplatePresetDefaults(templateName);
    const definedRaw = Object.fromEntries(
      Object.entries(rawConfig).filter(([, v]) => v !== undefined)
    );
    const config = /** @type {any} */ ({ ...templateBase, ...definedRaw });
    if (definedRaw.adaptive_text === false && !Array.isArray(definedRaw.adaptive_text_targets)) {
      config.adaptive_text_targets = [];
    }
    if (
      templateBase.card_type &&
      (!rawConfig.card_type ||
        rawConfig.card_type === "default" ||
        rawConfig.card_type === "standard")
    ) {
      config.card_type = templateBase.card_type;
    }
    if (oldConfig?.lock_screen_controls !== config.lock_screen_controls) {
      this._mediaSessionOverride = null;
    }
    if (this._isDualPaneSecondary) {
      config.dual_pane = false;
      config.dual_pane_card_type = "";
      delete config.dual_pane_main_width;
    }
    this.config = config;
    this._dualPaneSecondaryConfigFor = null;
    this._dualPaneSecondaryConfigKey = null;
    this._dualPaneSecondaryConfigCache = null;
    const configuredSet = new Set(
      (config.entities || [])
        .map((e) => (typeof e === "string" ? e : e?.entity_id || e?.entity))
        .filter(Boolean)
    );
    if (this._isDualPaneSecondary && !config._dualPaneIsolatedEntities) {
      this._sessionEntities = Array.isArray(this.dualPaneSessionEntities)
        ? [...this.dualPaneSessionEntities].filter((id) => !configuredSet.has(id))
        : [];
      this._autoEntities = Array.isArray(this.dualPaneAutoEntities)
        ? [...this.dualPaneAutoEntities].filter((id) => !configuredSet.has(id))
        : [];
    } else {
      const storedSession = this._loadStoredSessionEntities();
      const currentSession = this._sessionEntities || [];
      const mergedSession = Array.from(
        new Set([...storedSession, ...currentSession])
      ).filter((id) => !configuredSet.has(id));
      this._sessionEntities = mergedSession;
      if (this.isConnected !== false && !this._isEditorPreview) {
        this._saveStoredSessionEntities(mergedSession);
      }
      if (this._autoEntities?.length) {
        if (!config.auto_add_playing_entities) {
          this._autoEntities = [];
        } else {
          this._autoEntities = this._autoEntities.filter(
            (id) => !configuredSet.has(id)
          );
        }
      }
    }
    if (oldConfig?.auto_add_playing_entities !== config.auto_add_playing_entities) {
      this._initialAutoDiscoveryDone = false;
    }
    this._cachedEffectiveEntities = null;
    this._cachedEntityIds = null;
    this._cachedEntityObjs = null;

    const actionHelpers = [];
    if (Array.isArray(config.actions)) {
      for (const act of config.actions) {
        if (act && typeof act === "object") {
          const helperId = act.entity || act.service_data?.entity_id;
          if (typeof helperId === "string" && helperId.includes(".")) {
            actionHelpers.push(helperId);
          }
        }
      }
    }
    this._actionHelperEntities = actionHelpers;

    const jsEntities = new Set();
    const scanForEntities = (val) => {
      if (typeof val === "string" && val.trim().startsWith("[[[")) {
        const matches = val.match(/[a-z0-9_]+\.[a-z0-9_]+/gi);
        if (matches) {
          for (const m of matches) {
            jsEntities.add(m.toLowerCase());
          }
        }
      } else if (val && typeof val === "object") {
        for (const k in val) {
          scanForEntities(val[k]);
        }
      }
    };
    scanForEntities(config);
    this._jsTemplateEntities = Array.from(jsEntities);
    this._swapPauseForStop = config.swap_pause_for_stop === true;
    this._holdToPin = !!config.hold_to_pin;
    this._disableSearchAutofocus = config.disable_autofocus === true;
    if (this._disableSearchAutofocus) {
      this._searchController?.clearFocusTimers?.();
    }
    if (this._holdToPin) {
      this._holdHandler = createHoldToPinHandler({
        onPin: (idx) => this._pinChip(idx),
        onHoldEnd: () => { },
        holdTime: 650,
        moveThreshold: 8
      });
    }
    const newSelectedIndex = this._selectedIndex || 0;
    this._selectedIndex = (newSelectedIndex < this.entityIds.length) ? newSelectedIndex : 0;
    this._lastPlaying = null;
    this._lastActiveEntityId = null;
    this._lastMainState = null;
    this._lastMaState = null;
    this._lastMainStateByChip = {};
    this._lastMaStateByChip = {};
    this._lastLingerRenderIdx = null;
    const allowedFits = new Set(["cover", "contain", "fill", "scale-down", "none", "scaled-contain", "scaled-contain-alternate", "no_artwork"]);
    this._baseArtworkObjectFit = allowedFits.has(config.artwork_object_fit) ? config.artwork_object_fit : "cover";
    this._extendArtwork = config.extend_artwork === true;
    const prevIdleScreen = this._idleScreen;
    const nextIdleScreen = config.idle_screen || "default";
    if (
      this._idleScreenApplied &&
      prevIdleScreen !== nextIdleScreen &&
      this._cardType !== "search" &&
      this._cardType !== "up_next"
    ) {
      this._hideSearchSheetInOptions?.();
      this._showEntityOptions = false;
    }
    this._idleScreen = nextIdleScreen;
    this._idleScreenApplied = false;
    this._hasSeenPlayback = false;
    this._appearance = config.appearance || "automatic";
    this._ensureIdleController().setConfig(this.config);
    // Volume overlay toggle
    this._showVolumeOverlay = !!config.show_volume_overlay;
    // Hold track title for volume overlay toggle
    this._holdTitleForVolume = !!(config.hold_title_for_volume ?? config.hold_track_title_for_volume);
    // Collapse card when idle
    this._collapseOnIdle = !!config.collapse_on_idle;
    // Expand on search option (only available when always_collapsed is true)
    this._expandOnSearch = !!config.expand_on_search;
    // Alternate progress‑bar mode
    this._alternateProgressBar = !!config.alternate_progress_bar;
    // Display timestamps on progress bar
    this._displayTimestamps = !!config.display_timestamps;
    // Keep search filters on submit
    this._keepFiltersOnSearch = !!config.keep_filters_on_search;
    if (oldCardType && oldCardType !== this._cardType) {
      this._clearMenuFlagsForTinyMode();
      this._tinyChipOverlayOpen = false;
      this._upcomingFilterActive = false;
    }
    if (this._cardType === "tiny") {
      this._clearMenuFlagsForTinyMode();
      this._tinyChipOverlayOpen = false;
    } else if (this._cardType === "group_players") {
      this._showEntityOptions = true;
      this._setIdleState(false);
      this._showGrouping = true;
    } else if (this._cardType === "search") {
      this._showEntityOptions = true;
      this._setIdleState(false);
      this._showSearchSheetInOptions?.();
    } else if (this._cardType === "up_next") {
      this._showEntityOptions = true;
      this._setIdleState(false);
      this._showSearchSheetInOptions?.("next-up");
    } else if (this._cardType === "remote_control") {
      this._showEntityOptions = true;
      this._setIdleState(false);
      this._showRemoteControl = true;
    }
    if (this._isIdle) {
      this._applyIdleScreen();
    }

    this._updateHostAttributes();
    // Allow main controls to grow with available space
    this._adaptiveControls = config.adaptive_controls === true;
    // Allow typography to scale with available space
    const adaptiveTextTargets = this._normalizeAdaptiveTextTargets(config);
    this._adaptiveTextTargets = new Set(adaptiveTextTargets);
    this._adaptiveText = this._adaptiveTextTargets.size > 0;
    this._currentDetailsScale = null;
    this._updateAdaptiveTextObserverState();

    // Set default quick grouping mode based on config
    if (config.always_show_quick_group !== oldConfig?.always_show_quick_group) {
      this._quickGroupingMode = !!config.always_show_quick_group;
    }
    if (this._adaptiveText) {
      const initialScale = this._currentTextScale ?? 1;
      const initialDetailsScale = this._currentDetailsScale ?? 1;
      this._setAdaptiveTextVars(initialScale, undefined, initialDetailsScale);
      this._updateAdaptiveTextScale();
    } else {
      this._setAdaptiveTextVars(1, new Set(), 1);
    }
    this._hideActiveEntityLabel = config.hide_active_entity_label === true;
    this._hideActiveEntityLabelOnIdle = config.hide_active_entity_label_on_idle === true;
    this._artworkController.resetCaches();

    // Pre-compile wildcard regexes for artwork overrides
    if (Array.isArray(config.media_artwork_overrides)) {
      this.config.media_artwork_overrides = this._artworkController.compileArtworkOverrides(
        config.media_artwork_overrides
      );
    }
    // Handle idle image templates
    if (typeof config.idle_image === "string" &&
      (config.idle_image.includes("{{") || config.idle_image.includes("{%"))) {
      this._idleImageTemplate = config.idle_image;
      this._idleImageTemplateResult = "";
      this._idleImageTemplateNeedsResolve = true;
    } else {
      this._idleImageTemplate = null;
      this._idleImageTemplateResult = "";
      this._idleImageTemplateNeedsResolve = false;
    }
    // Handle background image templates
    if (typeof config.background_image === "string" &&
      (config.background_image.includes("{{") || config.background_image.includes("{%"))) {
      this._backgroundImageTemplate = config.background_image;
      this._backgroundImageTemplateResult = "";
      this._backgroundImageTemplateNeedsResolve = true;
    } else {
      this._backgroundImageTemplate = null;
      this._backgroundImageTemplateResult = "";
      this._backgroundImageTemplateNeedsResolve = false;
    }
    // Handle font color templates
    if (typeof config.font_color === "string" &&
      (config.font_color.includes("{{") || config.font_color.includes("{%"))) {
      this._fontColorTemplate = config.font_color;
      this._fontColorTemplateResult = "";
      this._fontColorTemplateNeedsResolve = true;
    } else {
      this._fontColorTemplate = null;
      this._fontColorTemplateResult = "";
      this._fontColorTemplateNeedsResolve = false;
    }
    // Handle card_height templates (similar to idle_image)
    // card_height now uses websocket template subscriptions
    this._volumeStep = typeof config.volume_step === "number" ? config.volume_step : 0.05;
    this._volumeMode = config.volume_mode ?? "slider";
    if (config.always_show_lyrics === true) {
      this._lyricsActive = true;
    }
  }

  // Returns array of entity config objects, including group_volume if present in user config.
  get entityObjs() {
    if (this._cachedEntityObjs) {
      return this._cachedEntityObjs;
    }
    const isReentrant = Boolean(
      this._buildingEntityObjs || this._evaluatingAutoSelectIndices?.size
    );
    const entities = this._effectiveEntities;
    const configEntityIds = this.entityIds;
    const prevBuilding = this._buildingEntityObjs;
    this._buildingEntityObjs = true;
    try {
      const mapped = entities.map((e, index) => {
        const entity_id = typeof e === "string" ? e : e.entity_id || e.entity;
        const name = typeof e === "string" ? "" : (e.name || "");
        const volume_entity = typeof e === "string" ? undefined : e.volume_entity;
        const remote_entity = typeof e === "string" ? undefined : e.remote_entity;
        const music_assistant_entity = typeof e === "string" ? undefined : e.music_assistant_entity;
        const music_assistant_username =
          typeof e === "string" ? undefined : e.music_assistant_username;
        const sync_power = typeof e === "string" ? false : !!e.sync_power;
        const follow_active_volume = typeof e === "string" ? false : !!e.follow_active_volume;
        const hidden_controls = typeof e === "string" ? undefined : e.hidden_controls;
        const transient = typeof e === "string" ? undefined : e.transient;
        let group_volume;

        if (typeof e === "object" && typeof e.group_volume !== "undefined") {
          group_volume = e.group_volume;
        } else {
          // Determine group_volume default
          const state = this.hass?.states?.[entity_id];
          if (state && Array.isArray(state.attributes.group_members) && state.attributes.group_members.length > 0) {
            // Are any group members in entityIds?
            const otherMembers = state.attributes.group_members.filter(id => id !== entity_id);
            const visibleMembers = otherMembers.filter(id => configEntityIds.includes(id));
            group_volume = visibleMembers.length > 0;
          }
        }

        const entity_volume_mode = typeof e === "string" ? undefined : e.entity_volume_mode;
        const entity_volume_step = typeof e === "string" ? undefined : e.entity_volume_step;

        return {
          entity_id,
          name,
          volume_entity,
          remote_entity,
          music_assistant_entity,
          music_assistant_username,
          sync_power,
          follow_active_volume,
          hidden_controls,
          hidden_filter_chips: typeof e === "string" ? undefined : e.hidden_filter_chips,
          hide_remote_buttons: typeof e === "string" ? undefined : e.hide_remote_buttons,
          remote_platform: typeof e === "string" ? undefined : e.remote_platform,
          remote_commands: typeof e === "string" ? undefined : e.remote_commands,
          hidden_menu_options: typeof e === "string" ? undefined : (e.hidden_menu_options ?? e.hide_menu_options),
          hide_menu_options: typeof e === "string" ? undefined : (e.hidden_menu_options ?? e.hide_menu_options),
          disable_auto_select: isReentrant ? false : this._isAutoSelectDisabled(index),
          prefer_ma_metadata: typeof e === "string" ? false : !!e.prefer_ma_metadata,
          ...(transient ? { transient } : {}),
          ...(typeof group_volume !== "undefined" ? { group_volume } : {}),
          ...(entity_volume_mode ? { entity_volume_mode } : {}),
          ...(typeof entity_volume_step === "number" ? { entity_volume_step } : {}),
          ...(typeof e === "object" && typeof (e.hold_title_for_volume ?? e.hold_track_title_for_volume) === "boolean"
            ? { hold_title_for_volume: (e.hold_title_for_volume ?? e.hold_track_title_for_volume) }
            : {}),
        };
      });
      if (!isReentrant) {
        this._cachedEntityObjs = mapped;
      }
      return mapped;
    } finally {
      this._buildingEntityObjs = prevBuilding;
    }
  }


  // Unified entity resolution system
  _getEntityForPurpose(idx, purpose) {
    const obj = this.entityObjs[idx];
    if (!obj) return null;

    switch (purpose) {
      case 'volume_control':
        // For volume control: follow active entity if enabled, otherwise use volume_entity or main entity
        if (obj.follow_active_volume) {
          return this._getActivePlaybackEntityForIndex(idx) || obj.entity_id;
        }
        return this._resolveEntity(obj.volume_entity, obj.entity_id, idx, 'vol') || obj.entity_id;

      case 'playback_control':
        // For playback controls: use the entity that is actually playing
        return this._getActivePlaybackEntityForIndex(idx) || obj.entity_id;

      case 'sorting':
        // For chip sorting: use active playback entity (MA entity if playing, otherwise main entity)
        return this._getActivePlaybackEntityForIndex(idx) || obj.entity_id;

      case 'metadata':
        // For metadata: use MA entity if prefer_ma_metadata is enabled, otherwise use active playback entity
        if (obj.prefer_ma_metadata) {
          return this._resolveEntity(obj.music_assistant_entity, obj.entity_id, idx) || obj.entity_id;
        }
        return this._getActivePlaybackEntityForIndex(idx) || obj.entity_id;

      default:
        return obj.entity_id;
    }
  }

  // Helper to resolve template entities
  _resolveEntity(entityTemplate, fallbackEntityId, idx, cacheType = 'ma') {
    return this._templateController.resolveEntity(entityTemplate, fallbackEntityId, idx, cacheType);
  }

  // Helper to determine if main and paired MA entities are playing the same media
  _areEntitiesPlayingSameMedia(mainState, maState) {
    if (!mainState || !maState) return false;
    if (mainState.state === "unavailable" || maState.state === "unavailable") return false;
    return areEntitiesPlayingSameMedia(mainState, maState);
  }

  // Get active playback entity for a specific index
  _getActivePlaybackEntityForIndex(idx) {
    const obj = this.entityObjs[idx];
    if (!obj) return null;

    const mainId = obj.entity_id;
    const maId = this._resolveEntity(obj.music_assistant_entity, obj.entity_id, idx);
    const mainState = mainId ? this.hass?.states?.[mainId] : null;
    const maState = maId ? this.hass?.states?.[maId] : null;





    if (maId === mainId) return mainId;



    return this._getActivePlaybackEntityForIndexInternal(idx, mainId, maId, mainState, maState);
  }

  // Internal method to avoid recursion
  _getActivePlaybackEntityForIndexInternal(idx, mainId, maId, mainState, maState) {
    const lastResolved = this._lastResolvedEntityIdByChip[idx];

    // Helper to return and track
    const resolve = (id) => {
      this._lastResolvedEntityIdByChip[idx] = id;
      return id;
    };

    // Check for manual override from More Info sheet first
    const manualId = this._manualActiveEntityByChip?.[idx];
    if (manualId) {
      const manualState = this.hass?.states?.[manualId];
      if (manualState && manualState.state !== "unavailable") {
        return resolve(manualId);
      }
      delete this._manualActiveEntityByChip[idx];
    }

    // Prune expired linger
    const linger = this._playbackLingerByIdx?.[idx];
    const now = Date.now();
    if (linger && linger.until <= now) {
      delete this._playbackLingerByIdx[idx];
    }

    if (!maId || maId === mainId) return resolve(mainId);

    // If both entities share media (e.g. Apple TV playing audio to HomePod via AirPlay/tvairplayd),
    // the main entity is ALWAYS the primary source player.
    // It must NEVER switch to the companion speaker, whether playing, paused, or transitioning.
    if (this._areEntitiesPlayingSameMedia(mainState, maState)) {
      return resolve(mainId);
    }

    // Check for linger first - stay on lingering entity unless the other entity is actively playing
    if (linger && linger.until > now) {
      if (linger.entityId === maId && this._isEntityPlaying(mainState)) {
        return resolve(mainId);
      }
      if (linger.entityId === mainId && this._isEntityPlaying(maState)) {
        return resolve(maId);
      }
      if (this.hass?.states?.[linger.entityId]) {
        return resolve(linger.entityId);
      }
    }

    // Prioritize the entity that is actually playing
    const maPlaying = this._isEntityPlaying(maState);
    const mainPlaying = this._isEntityPlaying(mainState);

    // If both are playing, prioritize main entity if they are playing the same thing; otherwise be sticky
    if (maPlaying && mainPlaying) {
      if (lastResolved === mainId) return resolve(mainId);
      if (lastResolved === maId) return resolve(maId);
      return resolve(maId); // Default to MA
    }
    if (maPlaying) {
      return resolve(maId);
    }
    if (mainPlaying) return resolve(mainId);

    // When neither is playing, check if one was recently controlled for this specific chip
    const lastPlayingForChip = this._lastPlayingEntityIdByChip?.[idx];
    if (lastPlayingForChip === maId && maState) return resolve(maId);
    if (lastPlayingForChip === mainId) return resolve(mainId);

    // Default to Music Assistant entity if configured, otherwise main entity
    // Stickiness Fix: Prefer staying on whichever entity we were already showing if it's still "active"
    if (maId && maId !== mainId) {
      const maVisible = maId === lastResolved;
      const mainVisible = mainId === lastResolved;

      // If we were showing main and it's still "active" (on, paused, or has metadata), stick with it
      if (mainVisible && mainState && (mainState.state !== "off" && mainState.state !== "unavailable")) {
        return resolve(mainId);
      }

      // If we were showing MA and it's still "active", stick with it
      if (maVisible && maState && (maState.state !== "off" && maState.state !== "unavailable")) {
        return resolve(maId);
      }

      // Default to MA if it actually exists in HA, otherwise fall back to main entity
      return resolve(maState ? maId : mainId);
    } else {
      return resolve(mainId);
    }
  }

  // Legacy methods for backward compatibility
  _getVolumeEntity(idx) {
    return this._getEntityForPurpose(idx, 'volume_control');
  }

  // Returns the effective volume mode for the active entity, preferring per-entity override
  _getEffectiveVolumeMode() {
    const obj = this.entityObjs?.[this._selectedIndex];
    return obj?.entity_volume_mode || this._volumeMode;
  }

  // Returns whether track title press-and-hold volume overlay is enabled for active entity
  _getEffectiveHoldTitleForVolume() {
    const obj = this.entityObjs?.[this._selectedIndex];
    if (typeof obj?.hold_title_for_volume === "boolean") {
      return obj.hold_title_for_volume;
    }
    if (typeof obj?.hold_track_title_for_volume === "boolean") {
      return obj.hold_track_title_for_volume;
    }
    return this._holdTitleForVolume;
  }

  // Whether the press-and-hold volume overlay is available for the active entity
  _canUseVolumeHold(allowMenuMode = false, isTitle = false, isTiny = false) {
    if (isTitle) {
      if (!this._getEffectiveHoldTitleForVolume()) return false;
    } else {
      if (!allowMenuMode && !isTiny && this._getEffectiveVolumeMode() !== "stepper") return false;
      if (this._getEffectiveVolumeMode() === "hidden") return false;
    }
    const entity = this._getVolumeEntity(this._selectedIndex);
    if (!entity || (typeof entity === "string" && entity.startsWith("remote."))) return false;
    const stateObj = this.currentVolumeStateObj;
    return !!stateObj && this._supportsFeature(stateObj, SUPPORT_VOLUME_SET);
  }

  // Returns the effective volume step for the active entity, preferring per-entity override
  _getEffectiveVolumeStep() {
    const obj = this.entityObjs?.[this._selectedIndex];
    return typeof obj?.entity_volume_step === "number" ? obj.entity_volume_step : this._volumeStep;
  }

  // Resolve a grouping member ID to its configured entity index (synchronous and cache-based)
  _resolveEntityIdxByGroupingId(groupingEntityId) {
    const objs = this.entityObjs;
    for (let i = 0; i < objs.length; i++) {
      if (this._getGroupingEntityId(i) === groupingEntityId) return i;
      const resolvedId = this._resolveMaEntityForObj(objs[i], i);
      if (resolvedId === groupingEntityId || objs[i].entity_id === groupingEntityId) return i;
    }
    return -1;
  }

  // Helper to resolve the Music Assistant entity for a given entityObj (synchronous and cache-based)
  _resolveMaEntityForObj(obj, idx) {
    if (!obj) return null;
    return this._resolveEntity(obj.music_assistant_entity, obj.entity_id, idx) || obj.entity_id;
  }

  // Prefer Music Assistant entity for search/grouping if configured
  _getSearchEntityId(idx) {
    const obj = this.entityObjs[idx];
    if (!obj || !obj.music_assistant_entity) return obj?.entity_id;

    // Check if it's a template
    if (
      typeof obj.music_assistant_entity === 'string' &&
      (obj.music_assistant_entity.includes('{{') ||
        obj.music_assistant_entity.includes('{%') ||
        obj.music_assistant_entity.trim().startsWith('[[['))
    ) {
      // For templates, resolve at action time - return template string for now
      return obj.music_assistant_entity;
    }

    return this._getActualResolvedMaEntityForState(idx);
  }
  // Prefer Music Assistant entity for playback controls (play/pause/seek/etc.) if configured
  _getPlaybackEntityId(idx) {
    return this._getEntityForPurpose(idx, 'playback_control');
  }
  // Choose the active playback target dynamically: prefer the entity that is currently playing
  _getActivePlaybackEntityId(idx = this._selectedIndex) {
    const obj = this.entityObjs?.[idx];
    if (!obj) return null;
    const mainId = obj.entity_id;
    const maId = this._getActualResolvedMaEntityForState(idx);
    const mainState = mainId ? this.hass?.states?.[mainId] : null;
    const maState = maId ? this.hass?.states?.[maId] : null;

    return this._getActivePlaybackEntityIdInternal(idx, mainId, maId, mainState, maState);
  }

  _getActivePlaybackEntityIdInternal(idx, mainId, maId, mainState, maState) {
    // Check for manual override from More Info sheet first
    const manualId = this._manualActiveEntityByChip?.[idx];
    if (manualId) {
      const manualState = this.hass?.states?.[manualId];
      if (manualState && manualState.state !== "unavailable") {
        this._lastActiveEntityIdByChip[idx] = manualId;
        return manualId;
      }
      delete this._manualActiveEntityByChip[idx];
    }

    if (!maId || maId === mainId) return mainId;

    // If both entities share media, main entity is always the primary source player
    if (this._areEntitiesPlayingSameMedia(mainState, maState)) {
      this._lastActiveEntityIdByChip[idx] = mainId;
      return mainId;
    }

    const linger = this._playbackLingerByIdx?.[idx];
    const now = Date.now();
    if (linger && linger.until > now) {
      if (linger.entityId === maId && this._isEntityPlaying(mainState)) {
        this._lastActiveEntityIdByChip[idx] = mainId;
        return mainId;
      }
      if (linger.entityId === mainId && this._isEntityPlaying(maState)) {
        this._lastActiveEntityIdByChip[idx] = maId;
        return maId;
      }
      if (this.hass?.states?.[linger.entityId]) {
        this._lastActiveEntityIdByChip[idx] = linger.entityId;
        return linger.entityId;
      }
    }
    if (linger && linger.until <= now) {
      delete this._playbackLingerByIdx[idx];
    }

    const maPlayTime = this._playTimestamps?.[maId] || 0;
    const mainPlayTime = this._playTimestamps?.[mainId] || 0;

    // A conflict occurs if one entity is playing but the other STOPPED recently (< 5s).
    // Transition detection: check if state changed from "playing" since last updated() run.
    const maWasPlayingUntilNow = this._playerStateCache[maId] === "playing" && maState?.state !== "playing";
    const mainWasPlayingUntilNow = this._playerStateCache[mainId] === "playing" && mainState?.state !== "playing";

    const maWasRecent = maWasPlayingUntilNow || (now - maPlayTime) < 5000;
    const mainWasRecent = mainWasPlayingUntilNow || (now - mainPlayTime) < 5000;

    const maPlaying = this._isEntityPlaying(maState);
    const mainPlaying = this._isEntityPlaying(mainState);

    // Prioritize the Music Assistant entity when it's playing
    if (maPlaying) {
      this._lastActiveEntityIdByChip[idx] = maId;
      return maId;
    }

    // Prioritize the main entity when it's playing
    if (mainPlaying) {
      this._lastActiveEntityIdByChip[idx] = mainId;
      return mainId;
    }

    const lastActive = this._lastActiveEntityIdByChip?.[idx];

    // When checking recent transitions (maWasRecent, mainWasRecent):
    if (maWasRecent && mainWasRecent) {
      if (lastActive === mainId) {
        this._lastActiveEntityIdByChip[idx] = mainId;
        return mainId;
      }
    }

    // Only debounce to MA if !mainPlaying && !mainWasRecent
    if (maWasRecent && !mainPlaying && !mainWasRecent && maState?.state !== "playing") {
      this._lastActiveEntityIdByChip[idx] = maId;
      return maId;
    }

    // Only debounce to Main if !maPlaying && !maWasRecent
    if (mainWasRecent && !maPlaying && !maWasRecent && mainState?.state !== "playing") {
      this._lastActiveEntityIdByChip[idx] = mainId;
      return mainId;
    }

    // Persistence: If no one is playing, stay on the last active entity for this chip indefinitely.
    const lastActiveForChip = this._lastActiveEntityIdByChip?.[idx];
    if (lastActiveForChip && (lastActiveForChip === maId || lastActiveForChip === mainId)) {
      return lastActiveForChip;
    }

    // Fallback to mainId || maId
    return mainId || maId;
  }

  // Get hidden controls configuration for the current entity
  _getHiddenControlsForCurrentEntity() {
    const currentEntityObj = this.entityObjs[this._selectedIndex];
    let rawHiddenControls = currentEntityObj?.hidden_controls;

    const cached = this._hiddenControlsResolveCache?.[this._selectedIndex]?.value;
    if (cached !== undefined) {
      rawHiddenControls = cached;
    }

    if (!rawHiddenControls) {
      return {};
    }

    if (typeof rawHiddenControls === 'string') {
      try {
        rawHiddenControls = JSON.parse(rawHiddenControls.replace(/'/g, '"'));
      } catch (e) {
        rawHiddenControls = rawHiddenControls.split(',').map(s => s.trim());
      }
    }

    // Convert array format to object format for compatibility
    const hiddenControls = {};
    if (Array.isArray(rawHiddenControls)) {
      rawHiddenControls.forEach(control => {
        hiddenControls[control] = true;
      });
    } else if (typeof rawHiddenControls === 'object') {
      // Handle object format as well
      Object.assign(hiddenControls, rawHiddenControls);
    }

    return hiddenControls;
  }

  // Get the active playback entity for a specific entity index (for follow_active_volume)
  _getActivePlaybackEntityIdForIndex(idx) {
    return this._getActivePlaybackEntityId(idx);
  }
  _getGroupingEntityId(idx) {
    const obj = this.entityObjs[idx];
    if (!obj) return null;
    const mainId = obj.entity_id;
    let candidateId = null;
    if (obj.music_assistant_entity) {
      if (
        typeof obj.music_assistant_entity === 'string' &&
        (obj.music_assistant_entity.includes('{{') ||
          obj.music_assistant_entity.includes('{%') ||
          obj.music_assistant_entity.trim().startsWith('[[['))
      ) {
        const cached = this._maResolveCache?.[idx]?.id;
        candidateId = cached || mainId;
      } else {
        candidateId = obj.music_assistant_entity;
      }
    }
    if (!candidateId || candidateId === mainId) {
      return mainId;
    }
    const candidateState = this.hass?.states?.[candidateId];
    const mainState = mainId ? this.hass?.states?.[mainId] : null;
    if (
      mainState &&
      this._isGroupCapable(mainState) &&
      (!candidateState || !this._isGroupCapable(candidateState))
    ) {
      return mainId;
    }
    return candidateId;
  }

  _getGroupingEntityIdByEntityId(entityId) {
    const idx = this.entityIds.indexOf(entityId);
    if (idx < 0) return entityId;
    return this._getGroupingEntityId(idx);
  }
  _findEntityObjByAnyId(anyId) {
    if (!anyId || !Array.isArray(this.entityObjs)) return null;
    return (
      this.entityObjs.find((o) => o.entity_id === anyId) ||
      this.entityObjs.find((o) => o.music_assistant_entity === anyId) ||
      null
    );
  }

  // Resolve Jinja template for music_assistant_entity with fallback to main entity
  _resolveMusicAssistantEntity(idx) {
    const obj = this.entityObjs[idx];
    if (!obj || !obj.music_assistant_entity) return obj?.entity_id;

    try {
      // Check if it's a template (contains Jinja syntax)
      if (typeof obj.music_assistant_entity === 'string' &&
        (obj.music_assistant_entity.includes('{{') || obj.music_assistant_entity.includes('{%'))) {
        // For now, return the template string - it will be resolved at action time
        // This allows dynamic switching based on criteria
        return obj.music_assistant_entity;
      }

      // Not a template, return as-is
      return obj.music_assistant_entity;
    } catch (error) {
      return obj.entity_id; // Fallback to main entity
    }
  }



  // Return grouping key
  _getGroupKey(id) {
    // Use the grouping entity (e.g., Music Assistant) for membership
    const groupingId = this._getGroupingEntityIdByEntityId(id);
    const st = this.hass?.states?.[groupingId];
    if (!st) return id;

    // If this entity isn't group capable (or is a preset group), treat it as its own group
    if (!this._isGroupCapable(st)) {
      return id;
    }

    const membersRaw = Array.isArray(st.attributes.group_members)
      ? st.attributes.group_members
      : [];

    // If no group members or just itself, it's not grouped
    if (membersRaw.length <= 1) return id;

    // First member is the master
    const masterGroupingId = membersRaw[0];

    // Check if the master is group capable (if it's a preset group, it won't be)
    const masterState = this.hass?.states?.[masterGroupingId];
    if (!this._isGroupCapable(masterState)) {
      return id;
    }

    // Find configured entity corresponding to this master grouping ID
    const masterEntityId =
      this.entityIds.find((eId) => eId === masterGroupingId) ||
      this.entityIds.find((eId) => {
        const gId = this._getGroupingEntityIdByEntityId(eId);
        return gId === masterGroupingId;
      });

    // If master is not in our config, return the raw grouping ID so we know it's external/different
    return masterEntityId || masterGroupingId;
  }

  _getCoveredEntityIds() {
    const covered = new Set();
    const configured = this.config?.entities || [];
    for (const e of configured) {
      const id = typeof e === "string" ? e : e?.entity_id || e?.entity;
      if (id) covered.add(id);
    }
    for (const id of this._sessionEntities || []) {
      covered.add(id);
    }
    for (const id of Array.from(covered)) {
      const st = this.hass?.states?.[id];
      if (st?.attributes?.group_members && Array.isArray(st.attributes.group_members)) {
        for (const m of st.attributes.group_members) {
          covered.add(m);
        }
      }
    }
    if (this._cachedEntityObjs) {
      for (const obj of this._cachedEntityObjs) {
        if (obj?.music_assistant_entity) covered.add(obj.music_assistant_entity);
        if (obj?.volume_entity) covered.add(obj.volume_entity);
      }
    }
    return covered;
  }

  _getSessionStorageKey(cfg = this.config) {
    const cardId = cfg?.card_id || cfg?.id;
    if (cardId) {
      return `${SESSION_STORAGE_PREFIX}${cardId}`;
    }
    const entities = cfg?.entities || [];
    const firstEntity = entities[0];
    const primaryId =
      typeof firstEntity === "string"
        ? firstEntity
        : firstEntity?.entity_id || firstEntity?.entity;
    if (primaryId) {
      return `${SESSION_STORAGE_PREFIX}${primaryId}`;
    }
    return `${SESSION_STORAGE_PREFIX}default`;
  }

  _loadStoredSessionEntities(customKey = null) {
    if (typeof window === "undefined" || typeof localStorage === "undefined") {
      return [];
    }
    const canMutateStorage = this.isConnected !== false && !this._isEditorPreview;
    if (canMutateStorage) {
      this._pruneOrphanStorageKeys();
    }
    try {
      const key = customKey || this._getSessionStorageKey();
      let raw = localStorage.getItem(key);

      // Legacy migration: If no data under stable key and not using a custom key,
      // check other configured entities of this card (e.g. if re-ordered) or default key
      if (!raw && !customKey) {
        const otherEntities = (this.config?.entities || []).slice(1);
        for (const e of otherEntities) {
          const id = typeof e === "string" ? e : e?.entity_id || e?.entity;
          if (id) {
            const altKey = `${SESSION_STORAGE_PREFIX}${id}`;
            const candidateRaw = localStorage.getItem(altKey);
            if (candidateRaw) {
              try {
                const candData = JSON.parse(candidateRaw);
                const candEntities = Array.isArray(candData) ? candData : candData?.entities;
                if (Array.isArray(candEntities) && candEntities.length > 0) {
                  raw = candidateRaw;
                  if (canMutateStorage) {
                    localStorage.setItem(key, candidateRaw);
                    localStorage.removeItem(altKey);
                  }
                  break;
                }
              } catch {
                // Ignore parse errors safely
              }
            }
          }
        }
      }

      if (!raw && !customKey) {
        const defaultKey = `${SESSION_STORAGE_PREFIX}default`;
        if (defaultKey !== key) {
          const defaultRaw = localStorage.getItem(defaultKey);
          if (defaultRaw) {
            try {
              const defaultData = JSON.parse(defaultRaw);
              const defaultEntities = Array.isArray(defaultData)
                ? defaultData
                : defaultData?.entities;
              if (Array.isArray(defaultEntities)) {
                const configuredSet = new Set(
                  (this.config?.entities || [])
                    .map((e) => (typeof e === "string" ? e : e?.entity_id || e?.entity))
                    .filter(Boolean)
                );
                const applicable = defaultEntities.filter(
                  (id) => typeof id === "string" && !configuredSet.has(id)
                );
                if (applicable.length > 0) {
                  raw = defaultRaw;
                  if (canMutateStorage) {
                    localStorage.setItem(key, defaultRaw);
                    localStorage.removeItem(defaultKey);
                  }
                }
              }
            } catch {
              // Ignore parse errors safely
            }
          }
        }
      }

      if (!raw) return [];
      const parsed = JSON.parse(raw);
      const entities = Array.isArray(parsed) ? parsed : parsed?.entities;
      if (!Array.isArray(entities)) {
        if (canMutateStorage) {
          localStorage.removeItem(key);
        }
        return [];
      }
      const configuredSet = new Set(
        (this.config?.entities || [])
          .map((e) => (typeof e === "string" ? e : e?.entity_id || e?.entity))
          .filter(Boolean)
      );
      const filtered = entities.filter((id) => typeof id === "string" && !configuredSet.has(id));
      if (filtered.length === 0) {
        if (canMutateStorage) {
          localStorage.removeItem(key);
        }
      } else if (!customKey && canMutateStorage) {
        this._saveStoredSessionEntities(filtered);
      }
      return filtered;
    } catch {
      return [];
    }
  }

  _saveStoredSessionEntities(entities) {
    if (
      this.isConnected === false ||
      this._isEditorPreview ||
      typeof window === "undefined" ||
      typeof localStorage === "undefined"
    ) {
      return;
    }
    try {
      const key = this._getSessionStorageKey();
      if (!entities || entities.length === 0) {
        localStorage.removeItem(key);
      } else {
        const payload = {
          entities,
          updatedAt: Date.now(),
        };
        localStorage.setItem(key, JSON.stringify(payload));
      }
    } catch {
      // Safe containment for private mode/quota exceptions
    }
  }

  _pruneOrphanStorageKeys() {
    if (
      this.isConnected === false ||
      this._isEditorPreview ||
      typeof window === "undefined" ||
      typeof localStorage === "undefined"
    ) {
      return;
    }
    try {
      const now = Date.now();
      const keysToRemove = [];
      const totalKeys = localStorage.length || 0;
      for (let i = 0; i < totalKeys; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(SESSION_STORAGE_PREFIX)) {
          const raw = localStorage.getItem(key);
          if (!raw) {
            keysToRemove.push(key);
            continue;
          }
          try {
            const data = JSON.parse(raw);
            const entities = Array.isArray(data) ? data : data?.entities;
            const updatedAt = typeof data?.updatedAt === "number" ? data.updatedAt : 0;
            if (
              !Array.isArray(entities) ||
              entities.length === 0 ||
              (updatedAt > 0 && now - updatedAt > SESSION_STORAGE_TTL_MS)
            ) {
              keysToRemove.push(key);
            }
          } catch {
            keysToRemove.push(key);
          }
        }
      }
      for (let i = 0; i < keysToRemove.length; i++) {
        localStorage.removeItem(keysToRemove[i]);
      }
    } catch {
      // Safe containment
    }
  }

  _pruneMissingSessionEntities() {
    if (
      this.isConnected === false ||
      this._isEditorPreview ||
      !this.hass?.states ||
      !this._sessionEntities?.length
    ) {
      return;
    }
    const currentStates = this.hass.states;
    const valid = this._sessionEntities.filter((id) => !!currentStates[id]);
    if (valid.length !== this._sessionEntities.length) {
      this._setTransientEntities({ session: valid });
    }
  }

  /**
   * @param {{ session?: string[], auto?: string[], selectedId?: string }} [options]
   */
  _setTransientEntities({ session = undefined, auto = undefined, selectedId = undefined } = {}) {
    const targetSelectedId = selectedId || this.currentEntityId;
    const prevPinnedId =
      this._pinnedIndex !== null ? this.entityIds[this._pinnedIndex] : null;

    if (session !== undefined) {
      this._sessionEntities = session;
      this._saveStoredSessionEntities(session);
    }
    if (auto !== undefined) this._autoEntities = auto;

    this._cachedEffectiveEntities = null;
    this._cachedEntityIds = null;
    this._cachedEntityObjs = null;

    this._pruneTransientIndexState();

    const newIds = this.entityIds;
    if (targetSelectedId && newIds.includes(targetSelectedId)) {
      this._selectedIndex = newIds.indexOf(targetSelectedId);
    } else if (this._selectedIndex >= newIds.length) {
      this._selectedIndex = 0;
    }

    if (prevPinnedId && newIds.includes(prevPinnedId)) {
      this._pinnedIndex = newIds.indexOf(prevPinnedId);
    } else if (this._pinnedIndex !== null && !newIds.includes(prevPinnedId)) {
      this._pinnedIndex = null;
    }

    this.requestUpdate();
  }

  _pruneTransientIndexState() {
    const maxLen = this.entityIds.length;
    const pruneObj = (obj) => {
      if (!obj || typeof obj !== "object") return;
      for (const k of Object.keys(obj)) {
        const idx = Number(k);
        if (!isNaN(idx) && idx >= maxLen) {
          delete obj[k];
        }
      }
    };
    pruneObj(this._playbackLingerByIdx);
    pruneObj(this._lastActiveEntityIdByChip);
    pruneObj(this._manualActiveEntityByChip);
    pruneObj(this._lastResolvedEntityIdByChip);
    pruneObj(this._lastPlayingEntityIdByChip);
  }

  _addSessionEntity(id, makeActive = true) {
    if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
      this.dualPaneHost._addSessionEntity(id, makeActive);
      return;
    }
    if (!id || typeof id !== "string") return;
    const currentSession = this._sessionEntities || [];
    const currentAuto = (this._autoEntities || []).filter((aId) => aId !== id);
    const newSession = currentSession.includes(id) ? currentSession : [...currentSession, id];
    this._setTransientEntities({
      session: newSession,
      auto: currentAuto,
      selectedId: makeActive ? id : undefined,
    });
    if (makeActive) {
      const idx = this.entityIds.indexOf(id);
      if (idx >= 0) {
        if (typeof this._selectEntityFromGrouping === "function") {
          this._selectEntityFromGrouping(idx);
        } else {
          this._onChipClick(idx);
        }
      }
    }
  }

  _removeSessionEntity(id) {
    if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
      this.dualPaneHost._removeSessionEntity(id);
      return;
    }
    if (!id || typeof id !== "string") return;
    const currentSession = (this._sessionEntities || []).filter((sId) => sId !== id);
    const currentAuto = (this._autoEntities || []).filter((aId) => aId !== id);
    this._setTransientEntities({
      session: currentSession,
      auto: currentAuto,
    });
  }

  _promoteAutoToSession(id) {
    if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
      this.dualPaneHost._promoteAutoToSession(id);
      return;
    }
    if (!id || typeof id !== "string") return;
    this._addSessionEntity(id, false);
  }

  _discoverAutoEntities(oldHass) {
    if (this._isDualPaneSecondary || !this.hass?.states) return false;
    const currentStates = this.hass.states;
    const oldStates = oldHass?.states;

    if (oldStates) {
      let anyChanged = false;
      const mediaIds = getMediaPlayerEntityIds(currentStates, this.hass?.entities);
      for (let i = 0; i < mediaIds.length; i++) {
        const id = mediaIds[i];
        if (currentStates[id] !== oldStates[id]) {
          anyChanged = true;
          break;
        }
      }
      if (!anyChanged) {
        for (const autoId of this._autoEntities || []) {
          if (!currentStates[autoId]) {
            anyChanged = true;
            break;
          }
        }
      }
      if (!anyChanged) return false;
    }

    const covered = this._getCoveredEntityIds();
    const excludePatterns = this.config?.auto_add_exclude || [];
    const playingNew = findPlayingUnconfiguredPlayers(
      currentStates,
      covered,
      excludePatterns,
      this.hass?.entities
    );

    let changed = false;
    const currentAuto = [...(this._autoEntities || [])];
    const validAuto = currentAuto.filter((id) => {
      const st = currentStates[id];
      return st && st.state !== "unavailable" && st.state !== "unknown";
    });
    if (validAuto.length !== currentAuto.length) {
      changed = true;
    }

    const autoSet = new Set(validAuto);
    for (const id of playingNew) {
      if (!autoSet.has(id)) {
        validAuto.push(id);
        autoSet.add(id);
        changed = true;
      }
    }

    if (changed) {
      this._setTransientEntities({ auto: validAuto });
      return true;
    }
    return false;
  }

  get _effectiveEntities() {
    if (!this._cachedEffectiveEntities) {
      const configured = this.config?.entities || [];
      const seen = new Set(
        configured
          .map((e) => (typeof e === "string" ? e : e?.entity_id || e?.entity))
          .filter(Boolean)
      );
      const extras = [];
      for (const [list, kind] of [
        [this._sessionEntities, "session"],
        [this._autoEntities, "auto"],
      ]) {
        for (const id of list || []) {
          if (id && !seen.has(id)) {
            seen.add(id);
            extras.push({ entity_id: id, transient: kind });
          }
        }
      }
      this._cachedEffectiveEntities = [...configured, ...extras];
    }
    return this._cachedEffectiveEntities;
  }

  get entityIds() {
    if (!this._cachedEntityIds) {
      this._cachedEntityIds = this._effectiveEntities.map((e) =>
        typeof e === "string" ? e : e.entity_id || e.entity
      );
    }
    return this._cachedEntityIds;
  }

  // Return display name for a chip/entity
  getChipName(entity_id) {
    const obj = this.entityObjs.find(e => e.entity_id === entity_id);
    if (obj && obj.name) return obj.name;
    const state = this.hass?.states?.[entity_id];
    return getEntityName(this.hass, state || entity_id);
  }

  // Return group master (includes all others in group_members)
  _getActualGroupMaster(group) {
    if (!group || !group.length) return null;
    if (!this.hass || group.length === 1) return group[0];
    // If _lastGroupingMasterId is present in this group, prefer it as master
    if (this._lastGroupingMasterId && group.includes(this._lastGroupingMasterId)) {
      return this._lastGroupingMasterId;
    }
    // Build candidate list with resolved grouping entity states
    const candidates = group
      .map(id => {
        const groupingId = this._getGroupingEntityIdByEntityId(id);
        const state = groupingId ? this.hass.states[groupingId] : null;
        return state ? { id, groupingId, state } : null;
      })
      .filter(Boolean);

    if (!candidates.length) {
      return group[0];
    }

    // User requested simplification: First item in group_members is the master.
    // Try to find a valid group definition from any of the candidates
    for (const candidate of candidates) {
      const members = candidate.state?.attributes?.group_members;
      if (Array.isArray(members) && members.length > 0) {
        const masterGroupingId = members[0];
        // Find the entity in our candidates that matches this master grouping ID
        const master = candidates.find(c => c.groupingId === masterGroupingId);
        if (master) {
          return master.id;
        }
      }
    }

    // Last resort, fall back to first entry (keeps legacy behaviour)
    return group[0];
  }

  _getGroupingMasterId() {
    if (!this.entityIds || !this.entityIds.length) return null;
    const groups = this.groupedSortedEntityIds || [];
    const currentId = this.currentEntityId || this.entityIds[0];

    let preferred = currentId;
    if (this._lastGroupingMasterId && this.entityIds.includes(this._lastGroupingMasterId)) {
      const lastGroup = groups.find(g => g.includes(this._lastGroupingMasterId));
      // Only stick to the last group if the *current* entity is actually part of it.
      // Otherwise, we've switched context to a different entity (e.g. ungrouped one).
      if (lastGroup && lastGroup.length > 1 && lastGroup.includes(currentId)) {
        preferred = this._lastGroupingMasterId;
      }
    }

    const group = preferred ? groups.find(g => g.includes(preferred)) : null;
    if (group && group.length > 1) {
      const actual = this._getActualGroupMaster(group);
      if (actual && this.entityIds.includes(actual)) {
        return actual;
      }
    }
    return preferred;
  }

  _getGroupingMasterIndex() {
    const masterId = this._getGroupingMasterId();
    return masterId ? this.entityIds.indexOf(masterId) : -1;
  }

  _getGroupingMasterObj() {
    const idx = this._getGroupingMasterIndex();
    return idx >= 0 ? this.entityObjs[idx] : null;
  }

  _isActiveChipGrouped(idx) {
    if (!this.entityIds || idx < 0 || idx >= this.entityIds.length) return false;
    const currentId = this.entityIds[idx];
    if (!currentId) return false;
    const groups = this.groupedSortedEntityIds || [];
    const activeGroup = groups.find(g => g.includes(currentId));
    return !!(activeGroup && activeGroup.length > 1);
  }

  _resolveGroupingEntityId(obj, fallbackEntityId) {
    let idx = -1;
    if (fallbackEntityId) {
      idx = this.entityIds.indexOf(fallbackEntityId);
    }
    if (idx < 0 && obj) {
      idx = this.entityObjs.indexOf(obj);
    }
    if (idx >= 0) {
      return this._getGroupingEntityId(idx);
    }
    const mainId = fallbackEntityId || obj?.entity_id || null;
    let candidateId = obj?.music_assistant_entity || null;
    if (!candidateId || candidateId === mainId) return mainId;
    const candidateState = this.hass?.states?.[candidateId];
    const mainState = mainId ? this.hass?.states?.[mainId] : null;
    if (
      mainState &&
      this._isGroupCapable(mainState) &&
      (!candidateState || !this._isGroupCapable(candidateState))
    ) {
      return mainId;
    }
    return candidateId;
  }

  get currentEntityId() {
    return this.entityIds[this._selectedIndex];
  }

  get currentStateObj() {
    if (!this.hass || !this.currentEntityId) return null;
    return this.hass.states[this.currentEntityId];
  }

  get currentPlaybackEntityId() {
    return this._getPlaybackEntityId(this._selectedIndex);
  }

  get currentPlaybackStateObj() {
    // Use cached resolved MA ID instead of raw template string
    const resolvedMaId = this._getResolvedPlaybackEntityIdSync(this._selectedIndex);
    if (!this.hass || !resolvedMaId) {
      // Fall back to main entity if no resolved MA ID
      return this.currentStateObj;
    }
    return this.hass.states[resolvedMaId];
  }

  get currentActivePlaybackEntityId() {
    // Cache the result to prevent continuous re-calling during renders
    // Only recalculate if the cache is invalid or if key state has changed
    const cacheKey = `${this._selectedIndex}-${this.hass?.states?.[this.currentEntityId]?.state}-${this.hass?.states?.[this._getSearchEntityId(this._selectedIndex)]?.state}-${this._manualActiveEntityByChip?.[this._selectedIndex] || ""}`;

    if (this._cachedActivePlaybackEntityId === undefined || this._cachedActivePlaybackEntityKey !== cacheKey) {
      this._cachedActivePlaybackEntityId = this._getActivePlaybackEntityId(this._selectedIndex);
      this._cachedActivePlaybackEntityKey = cacheKey;
    }
    return this._cachedActivePlaybackEntityId;
  }

  get metadataStateObj() {
    const id = this._getEntityForPurpose(this._selectedIndex, 'metadata');
    return id ? this.hass?.states?.[id] : null;
  }

  get currentActivePlaybackStateObj() {
    const id = this.currentActivePlaybackEntityId;
    return id ? this.hass?.states?.[id] : null;
  }

  get currentVolumeStateObj() {
    const entityId = this._getVolumeEntity(this._selectedIndex);
    return entityId ? this.hass.states[entityId] : null;
  }

  get isAnyMenuOpen() {
    if (this._isTinyMode) {
      return !!this._tinyChipOverlayOpen;
    }
    return (
      this._showEntityOptions ||
      this._showGrouping ||
      this._showSourceList ||
      this._showSoundModeList ||
      this._showAnnounceSheet ||
      this._showTransferQueue ||
      this._showResolvedEntities ||
      this._showSearchInSheet ||
      this._showSourceMenu ||
      !!this._searchActiveOptionsItem ||
      !!this._activeSearchRowMenuId ||
      !!this._queueActionsMenuOpenId
    );
  }

  get _isSelectionFlow() {
    return !!this._addToPlaylistTarget || !!this._searchHierarchy.some(h => h.type === 'select_track_for_playlist');
  }

  /** Whether the mini grid menu layout is active (always_collapsed + no expand_on_search + mini menus enabled). */
  get _isGridMode() {
    return this._collapsedMode === "mini" && (!this._expandOnSearch || !this._showSearchInSheet) && !this.config.disable_mini_menu;
  }

  _renderMainMenu(
    sourceList,
    menuOnlyActions,
    showChipsInMenu,
    soundModeList = [],
    currentSoundMode = null
  ) {
    return renderMainMenu.call(
      this,
      sourceList,
      menuOnlyActions,
      showChipsInMenu,
      soundModeList,
      currentSoundMode
    );
  }

  _renderOptionsOverlay(props) {
    return renderOptionsOverlay.call(this, props);
  }

  _getChipRowProps() {
    return {
      groupedSortedEntityIds: this.groupedSortedEntityIds,
      entityIds: this.entityIds,
      selectedEntityId: this.currentEntityId,
      pinnedIndex: this._pinnedIndex,
      holdToPin: this._holdToPin,
      getChipName: (id) => this.getChipName(id),
      getActualGroupMaster: (group) => this._getActualGroupMaster(group),
      artworkHostname: this.config?.artwork_hostname || '',
      mediaArtworkOverrides: this.config?.media_artwork_overrides || [],
      fallbackArtwork: this.config?.fallback_artwork || null,
      getIsChipPlaying: (id, isSelected) => {
        const idx = this.entityIds.indexOf(id);
        if (idx < 0) return false;
        const playbackEntityId = this._getEntityForPurpose(idx, 'playback_control');
        const playbackState = this.hass?.states?.[playbackEntityId];
        return this._isEntityPlaying(playbackState);
      },
      getChipArt: (id) => {
        const idx = this.entityIds.indexOf(id);
        if (idx < 0) return null;
        const metadataEntityId = this._getEntityForPurpose(idx, 'metadata');
        const metadataState = this.hass?.states?.[metadataEntityId];
        const playbackEntityId = this._getEntityForPurpose(idx, 'playback_control');
        const playbackState = this.hass?.states?.[playbackEntityId];
        const mainState = this.hass?.states?.[id];
        const metadataArtwork = this._getArtworkUrl(metadataState);
        const playbackArtwork = this._getArtworkUrl(playbackState);
        const mainArtwork = this._getArtworkUrl(mainState);

        const isPlayingSameMedia = this._areEntitiesPlayingSameMedia(mainState, playbackState);

        const metaTitle = metadataState?.attributes?.media_title;
        const isMetaPlaceholder = isPlaceholderMediaTitle(
          metaTitle,
          metadataState?.attributes?.friendly_name,
          mainState?.attributes?.app_name
        );
        const effectiveMetaTitle = (!isMetaPlaceholder && metaTitle) ? metaTitle : null;
        const displayTitle = effectiveMetaTitle || playbackState?.attributes?.media_title || mainState?.attributes?.media_title || metaTitle;

        // Prioritize metadata artwork, then fall back to others only if they match the displayed title or are playing the same media
        return this._resolveSelectedArtwork({
          metadataArtwork,
          playbackArtwork,
          mainArtwork,
          displayTitle,
          playbackStateObj: playbackState,
          mainState,
          isPlayingSameMedia,
        });
      },
      getIsMaActive: (id) => {
        const idx = this.entityIds.indexOf(id);
        if (idx < 0) return false;
        const entityObj = this.entityObjs[idx];
        if (!entityObj?.music_assistant_entity) return false;
        const playbackEntityId = this._getEntityForPurpose(idx, 'playback_control');
        const playbackState = this.hass?.states?.[playbackEntityId];
        return playbackEntityId === this._resolveEntity(entityObj.music_assistant_entity, entityObj.entity_id, idx) &&
          this._isEntityPlaying(playbackState);
      },
      getChipTransient: (id, idx) => {
        return (
          (idx !== undefined && idx >= 0 ? this.entityObjs[idx]?.transient : undefined) ??
          this.entityObjs.find((e) => e.entity_id === id)?.transient
        );
      },
      isIdle: this._isIdle,
      hass: this.hass,
      onChipClick: (idx) => this._onChipClick(idx),
      onIconClick: (idx, e) => {
        if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
          this.dualPaneHost._onChipClick(idx);
          return;
        }
        if (this._dualPaneCompanionCardType === "group_players") {
          this._onChipClick(idx);
          return;
        }
        const entityId = this.entityIds[idx];
        const group = this.groupedSortedEntityIds.find(g => g.includes(entityId));
        if (group && group.length > 1) {
          this._selectedIndex = idx;
          this._showEntityOptions = true;
          this._showGrouping = true;
          this.requestUpdate();
        }
      },
      onPinClick: (idx, e) => { e.stopPropagation(); this._onPinClick(e); },
      onPointerDown: (e, idx) => this._handleChipPointerDown(e, idx),
      onPointerMove: (e, idx) => this._handleChipPointerMove(e, idx),
      onPointerUp: (e, idx) => this._handleChipPointerUp(e, idx),
      quickGroupingMode: this._quickGroupingMode,
      getQuickGroupingState: id => {
        const masterId = this.currentEntityId;
        const masterIdx = this.entityIds.indexOf(masterId);
        const masterGroupId = masterIdx >= 0 ? this._getGroupingEntityId(masterIdx) : masterId;
        const masterState = masterGroupId ? this.hass.states[masterGroupId] : null;
        const myGroupKey = this._getGroupKey(this.currentEntityId);
        return this._getGroupPlayerState(id, masterId, null, masterState, myGroupKey);
      },
      onQuickGroupClick: (idx, e) => {
        const id = this.entityIds[idx];
        if (id) {
          this._toggleGroup(id);
        }
      },
      onDoubleClick: e => this._onChipDoubleClick(e)
    };
  }

  _onChipDoubleClick(e) {
    if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
      this.dualPaneHost._onChipDoubleClick?.(e);
      return;
    }
    e?.stopPropagation?.();
    const now = Date.now();
    // Ignore native dblclick if we just processed a touch double tap
    if (now - this._lastChipDoubleTapTime < GESTURE_DOUBLE_TAP_IGNORE_NATIVE_DELAY) return;
    this._quickGroupingMode = !this._quickGroupingMode;
    this.requestUpdate();
  }

  _renderInlineChipRow(showChipsInline, chipsHiddenInline) {
    if (!showChipsInline) return nothing;
    return html`
      <div class="chip-row" style="${chipsHiddenInline ? "visibility: hidden; pointer-events: none;" : ""}">
        ${renderChipRow(this._getChipRowProps())}
      </div>
    `;
  }

  _renderInlineActionRow(rowActions) {
    if (!rowActions || !rowActions.length) return nothing;
    return html`
      <div style="${this._showEntityOptions ? 'visibility: hidden; pointer-events: none;' : ''}">
        ${renderActionChipRow({
      actions: rowActions.map(({ action }) => action),
      onActionChipClick: (idx) => {
        const target = rowActions[idx];
        if (!target) return;
        this._onActionChipClick(target.idx);
      }
    })}
      </div>
    `;
  }

  _renderGroupingMenuOption(isGridMode = false) {
    return renderGroupingMenuOption.call(this, isGridMode);
  }

  /**
   * Determine the grouping state of a player ID relative to an active ID
   * @param {string} targetId
   * @param {string|null} [activeId]
   * @param {string|null} [activeGroupKey]
   * @param {any} [masterState]
   * @param {string|null} [myGroupKey]
   * @returns {import("./types.d.ts").GroupPlayerState}
   */
  _getGroupPlayerState(targetId, activeId, activeGroupKey, masterState, myGroupKey) {
    const targetIdx = this.entityIds.indexOf(targetId);
    if (targetIdx < 0) {
      return {
        isGroupable: false,
        isBusy: false,
        busyLabel: "",
        grouped: false,
        isPrimary: false,
        disabled: true,
        entityToCheck: null,
        tooltip: "",
      };
    }

    const entityToCheck = this._getGroupingEntityId(targetIdx);
    const st = this.hass.states[entityToCheck];

    if (!st || !this._isGroupCapable(st)) {
      return {
        isGroupable: false,
        isBusy: false,
        busyLabel: "",
        grouped: false,
        isPrimary: false,
        disabled: true,
        entityToCheck,
        tooltip: "",
      };
    }

    const playerGroupKey = this._getGroupKey(targetId);
    let isBusy = false;
    let busyLabel = "";

    // Busy if entity or its grouping entity is unavailable
    if (st.state === "unavailable" || this.hass?.states?.[targetId]?.state === "unavailable") {
      isBusy = true;
      busyLabel = localize('common.unavailable');
    }
    // Check if target belongs to a different group (either as a master or follower)
    else if (playerGroupKey !== myGroupKey) {
      const targetMasterId = playerGroupKey || targetId;
      const targetMasterIdx = this.entityIds.indexOf(targetMasterId);
      const targetMasterGroupId =
        targetMasterIdx >= 0
          ? this._getGroupingEntityId(targetMasterIdx)
          : this._getGroupingEntityIdByEntityId(targetMasterId) || targetMasterId;
      const targetMasterState = targetMasterGroupId
        ? this.hass?.states?.[targetMasterGroupId]
        : null;
      const targetGroupMembers = Array.isArray(targetMasterState?.attributes?.group_members)
        ? targetMasterState.attributes.group_members
        : [];
      const isTargetInEstablishedGroup =
        targetGroupMembers.length > 1 || (playerGroupKey && playerGroupKey !== targetId);

      if (targetMasterState?.state === "unavailable") {
        isBusy = true;
        busyLabel = localize('common.unavailable');
      } else if (isTargetInEstablishedGroup) {
        const activeIdx = activeId ? this.entityIds.indexOf(activeId) : -1;
        const activeGroupId = activeIdx >= 0 ? this._getGroupingEntityId(activeIdx) : activeId;
        const activeEntityState =
          masterState ||
          (activeGroupId ? this.hass?.states?.[activeGroupId] : null) ||
          (activeId ? this.hass?.states?.[activeId] : null);

        const effectiveActiveGroupKey = activeGroupKey || this._getGroupKey(activeId);
        const activeIsFollower = Boolean(
          effectiveActiveGroupKey && effectiveActiveGroupKey !== activeId
        );

        if (activeIsFollower) {
          isBusy = true;
          busyLabel = localize('common.unavailable');
        } else {
          const isActivePlaying = this._isEntityPlaying(activeEntityState);
          const isTargetGroupPlaying =
            this._isEntityPlaying(targetMasterState) ||
            this._isEntityPlaying(st) ||
            (Array.isArray(targetGroupMembers) &&
              targetGroupMembers.some((m) => this._isEntityPlaying(this.hass?.states?.[m])));

          const areBothPlaying = isActivePlaying && isTargetGroupPlaying;
          if (
            areBothPlaying &&
            !this._areEntitiesPlayingSameMedia(activeEntityState, targetMasterState || st)
          ) {
            // Playing two different things -> group button is unavailable
            isBusy = true;
            busyLabel = localize('common.unavailable');
          }
        }
      }
    }

    const filteredMembers = Array.isArray(masterState?.attributes?.group_members) ? masterState.attributes.group_members : [];
    const grouped = filteredMembers.includes(entityToCheck);
    const isPrimary = targetId === myGroupKey;
    const groupedAny = filteredMembers.length > 1;
    const hasMaTransfer = Boolean(this.hass?.services?.music_assistant?.transfer_queue);

    const isGroupActive = isPrimary ? (groupedAny || targetId === activeId) : grouped;
    const isSolePlayer = isGroupActive && !groupedAny;
    const isMasterLocked = isPrimary && (!hasMaTransfer || !groupedAny);
    const isActionDisabled = Boolean(isBusy || isSolePlayer || isMasterLocked);

    let tooltip;
    if (isBusy) {
      tooltip = localize('card.grouping.unavailable') || localize('common.unavailable') || 'Unavailable';
    } else if (isSolePlayer) {
      tooltip = localize('card.grouping.current') || 'Current';
    } else if (isGroupActive) {
      tooltip = localize('card.grouping.unjoin') || 'Unjoin';
    } else {
      tooltip = localize('card.grouping.join') || 'Join';
    }

    return {
      isGroupable: true,
      isBusy,
      busyLabel,
      grouped: isGroupActive,
      isPrimary,
      disabled: isActionDisabled,
      entityToCheck,
      tooltip
    };
  }

  _renderGroupingSheet() {
    return renderGroupingSheet.call(this);
  }

  _renderTransferQueueSheet() {
    return renderTransferQueueSheet.call(this);
  }

  _renderResolvedEntitiesSheet() {
    return renderResolvedEntitiesSheet.call(this);
  }
  /**
   * Universal lyrics fetcher that supports both Music Assistant and LRCLIB.
   * Delegated to LyricsController.
   */
  async _fetchLyrics() {
    return this._lyricsController.fetchLyrics();
  }

  /**
   * Internal helper to fetch lyrics from Music Assistant.
   * Delegated to LyricsController.
   */
  async _getMassLyrics(activeState, fetchToken) {
    return this._lyricsController.getMassLyrics(activeState, fetchToken);
  }

  /**
   * Internal helper to fetch lyrics from LRCLIB.
   * Delegated to LyricsController.
   */
  async _getLrclibLyrics(artist, title, album, duration, fetchToken) {
    return this._lyricsController.getLrclibLyrics(artist, title, album, duration, fetchToken);
  }

  get _fetchingLyrics() {
    return this._lyricsController?.loading ?? false;
  }

  set _fetchingLyrics(val) {
    if (this._lyricsController) {
      this._lyricsController.loading = val;
    }
  }

  get _massLyrics() {
    return this._lyricsController?.lyrics ?? [];
  }

  set _massLyrics(val) {
    if (this._lyricsController) {
      this._lyricsController.lyrics = val;
    }
  }

  get _lyricsError() {
    return this._lyricsController?.error ?? false;
  }

  set _lyricsError(val) {
    if (this._lyricsController) {
      this._lyricsController.error = val;
    }
  }

  get _massQueueAvailable() {
    return this._queueController?.massQueueAvailable ?? false;
  }

  set _massQueueAvailable(val) {
    if (this._queueController) {
      this._queueController.massQueueAvailable = val;
    }
  }

  get _hasMassQueueIntegration() {
    return this._queueController?.hasMassQueueIntegration ?? null;
  }

  set _hasMassQueueIntegration(val) {
    if (this._queueController) {
      this._queueController.hasMassQueueIntegration = val;
    }
  }

  get _checkingMassQueueIntegration() {
    return this._queueController?.checkingMassQueueIntegration ?? false;
  }

  set _checkingMassQueueIntegration(val) {
    if (this._queueController) {
      this._queueController.checkingMassQueueIntegration = val;
    }
  }

  get _showTransferQueue() {
    return this._queueController?.showTransferQueue ?? false;
  }

  set _showTransferQueue(val) {
    if (this._queueController) {
      this._queueController.showTransferQueue = val;
    }
  }

  get _transferQueuePendingTarget() {
    return this._queueController?.transferQueuePendingTarget ?? null;
  }

  set _transferQueuePendingTarget(val) {
    if (this._queueController) {
      this._queueController.transferQueuePendingTarget = val;
    }
  }

  get _transferQueueStatus() {
    return this._queueController?.transferQueueStatus ?? null;
  }

  set _transferQueueStatus(val) {
    if (this._queueController) {
      this._queueController.transferQueueStatus = val;
    }
  }

  get _hasTransferQueueForCurrent() {
    return this._queueController?.hasTransferQueueForCurrent ?? false;
  }

  set _hasTransferQueueForCurrent(val) {
    if (this._queueController) {
      this._queueController.hasTransferQueueForCurrent = val;
    }
  }

  get _queueOpsTotal() {
    return this._queueController?.queueOpsTotal ?? 0;
  }

  set _queueOpsTotal(val) {
    if (this._queueController) {
      this._queueController.queueOpsTotal = val;
    }
  }

  get _queueOpsCompleted() {
    return this._queueController?.queueOpsCompleted ?? 0;
  }

  set _queueOpsCompleted(val) {
    if (this._queueController) {
      this._queueController.queueOpsCompleted = val;
    }
  }

  get _queueOperationPromise() {
    return this._queueController?.queueOperationPromise ?? Promise.resolve();
  }

  set _queueOperationPromise(val) {
    if (this._queueController) {
      this._queueController.queueOperationPromise = val;
    }
  }

  get _queueOpsTimeout() {
    return this._queueController?.queueOpsTimeout ?? null;
  }

  set _queueOpsTimeout(val) {
    if (this._queueController) {
      this._queueController.queueOpsTimeout = val;
    }
  }

  get _queueRefreshTimer() {
    return this._queueController?.queueRefreshTimer ?? null;
  }

  set _queueRefreshTimer(val) {
    if (this._queueController) {
      this._queueController.queueRefreshTimer = val;
    }
  }

  get _queueEventSubscription() {
    return this._queueController?.queueEventSubscription ?? null;
  }

  set _queueEventSubscription(val) {
    if (this._queueController) {
      this._queueController.queueEventSubscription = val;
    }
  }

  get _transferQueueAutoCloseTimer() {
    return this._queueController?.transferQueueAutoCloseTimer ?? null;
  }

  set _transferQueueAutoCloseTimer(val) {
    if (this._queueController) {
      this._queueController.transferQueueAutoCloseTimer = val;
    }
  }


  _updateChipPlaybackLinger(
    idx,
    mainId,
    maId,
    prevMainState,
    mainState,
    prevMaState,
    maState,
    now = Date.now()
  ) {
    const mainStopped = prevMainState === "playing" && mainState !== "playing";
    const maStopped = Boolean(
      maId && maId !== mainId && prevMaState === "playing" && maState !== "playing"
    );

    if (mainStopped || maStopped) {
      const ttl = Math.max(
        Number(this._idleTimeoutMs || this.config?.idle_timeout_ms || 60000),
        500
      );
      let lingerEntityId = null;

      const isSameMedia = this._areEntitiesPlayingSameMedia(
        this.hass?.states?.[mainId],
        maId ? this.hass?.states?.[maId] : null
      );
      const currentLinger = this._playbackLingerByIdx?.[idx];
      const hasActiveMainLinger =
        currentLinger?.entityId === mainId && currentLinger.until > now;

      if (isSameMedia || hasActiveMainLinger) {
        lingerEntityId = mainId;
      } else if (mainStopped) {
        lingerEntityId = mainId;
      } else if (maStopped && mainState !== "playing") {
        lingerEntityId = maId;
      }

      if (lingerEntityId) {
        if (!this._playbackLingerByIdx) this._playbackLingerByIdx = {};
        this._playbackLingerByIdx[idx] = {
          entityId: lingerEntityId,
          until: now + ttl,
        };
        if (!this._lastActiveEntityIdByChip) this._lastActiveEntityIdByChip = {};
        this._lastActiveEntityIdByChip[idx] = lingerEntityId;
        if (!this._lastResolvedEntityIdByChip) this._lastResolvedEntityIdByChip = {};
        this._lastResolvedEntityIdByChip[idx] = lingerEntityId;
      }
    }

    // Symmetrically clear linger if an entity resumes playing
    if (mainState === "playing" && this._playbackLingerByIdx?.[idx]?.entityId === maId) {
      delete this._playbackLingerByIdx[idx];
    }
    const isSameMediaResume = this._areEntitiesPlayingSameMedia(
      this.hass?.states?.[mainId],
      maId ? this.hass?.states?.[maId] : null
    );
    if (
      maState === "playing" &&
      mainState !== "playing" &&
      !isSameMediaResume &&
      this._playbackLingerByIdx?.[idx]?.entityId === mainId
    ) {
      delete this._playbackLingerByIdx[idx];
    }
  }

  updated(changedProps) {
    if (changedProps.has("hass")) {
      this._cachedEntityObjs = null;
    }
    if (this._isDualPaneSecondary) {
      this._syncDualPaneSecondaryProps(changedProps);
      if (this._dualPanePendingSelectionSync) {
        this._dualPanePendingSelectionSync = false;
        this._lastActiveEntityId = null;
        this._lastMediaTitle = null;
        this._searchResultsByType = {};
        this._lastLyricsTrackId = null;
        this._lastLyricsEntityId = null;
        const currentContext = JSON.stringify(this._getTemplateContext());
        this._syncTemplateSubscriptions?.("action_in_menu", currentContext, this.config?.actions);
        this._syncTemplateSubscriptions?.("always_collapsed", currentContext, this.config?.always_collapsed);
        this._syncTemplateSubscriptions?.("card_layout", currentContext, this.config?.card_layout);
        this._syncTemplateSubscriptions?.("control_layout", currentContext, this.config?.control_layout);
        this._syncTemplateSubscriptions?.("card_height", currentContext, this.config?.card_height);
        const bgFadeConfig = this.config?.background_fade ?? this.config?.lyrics_background_fade;
        this._syncTemplateSubscriptions?.("background_fade", currentContext, bgFadeConfig);
        this._syncTemplateSubscriptions?.("lock_screen_controls", currentContext, this.config?.lock_screen_controls);
        this._syncTemplateSubscriptions?.("full_screen", currentContext, this.config?.full_screen);
        this._syncTemplateSubscriptions?.("show_chip_row", currentContext, this.config?.show_chip_row);
        this._syncTemplateSubscriptions?.(
          "music_assistant_username",
          currentContext,
          this.config?.music_assistant_username
        );
        this._syncEntityTemplateSubscriptions?.("ma", currentContext);
        this._syncEntityTemplateSubscriptions?.("vol", currentContext);
        this._syncEntityTemplateSubscriptions?.("remote", currentContext);
        this._syncEntityTemplateSubscriptions?.("hidden_controls", currentContext);
        this._syncEntityTemplateSubscriptions?.("disable_auto_select", currentContext);
        this._syncEntityTemplateSubscriptions?.("music_assistant_username", currentContext);

        if (
          this._cardType === "search" &&
          this._showEntityOptions &&
          this._showSearchInSheet &&
          !this._upcomingFilterActive
        ) {
          if (!this._searchQuery && (!this._searchHierarchy || this._searchHierarchy.length === 0)) {
            this._doSearch?.("");
          }
        } else if (
          (this._cardType === "up_next" || this._cardType === "search") &&
          this._showEntityOptions &&
          this._showSearchInSheet &&
          this._upcomingFilterActive
        ) {
          this._searchResults = [];
          this._refreshQueue({ delayMs: 50 });
        }
      }
    }
    if (changedProps.has("hass") && this.hass) {
      const currentLang = this.hass.selectedLanguage || this.hass.language || this.hass.locale?.language;
      if (currentLang) {
        setHassLanguage(currentLang);
      }
    }
    this._updateHostAttributes();
    if (this._idleImageTemplate && changedProps.has("hass")) {
      this._idleImageTemplateNeedsResolve = true;
    }
    if (this._backgroundImageTemplate && changedProps.has("hass")) {
      this._backgroundImageTemplateNeedsResolve = true;
    }
    if (this._fontColorTemplate && changedProps.has("hass")) {
      this._fontColorTemplateNeedsResolve = true;
    }
    const currentContext = JSON.stringify(this._getTemplateContext());
    this._syncTemplateSubscriptions('action_in_menu', currentContext, this.config?.actions);
    this._syncTemplateSubscriptions('always_collapsed', currentContext, this.config?.always_collapsed);
    this._syncTemplateSubscriptions('card_layout', currentContext, this.config?.card_layout);
    this._syncTemplateSubscriptions('control_layout', currentContext, this.config?.control_layout);
    this._syncTemplateSubscriptions('card_height', currentContext, this.config?.card_height);
    const bgFadeConfig = this.config?.background_fade ?? this.config?.lyrics_background_fade;
    this._syncTemplateSubscriptions('background_fade', currentContext, bgFadeConfig);
    this._syncTemplateSubscriptions('lock_screen_controls', currentContext, this.config?.lock_screen_controls);
    this._syncTemplateSubscriptions('full_screen', currentContext, this.config?.full_screen);
    this._syncTemplateSubscriptions('show_chip_row', currentContext, this.config?.show_chip_row);
    if (!this._isDualPaneSecondary) {
      this._syncTemplateSubscriptions('dual_pane', currentContext, this.config?.dual_pane);
    }
    this._syncTemplateSubscriptions(
      'music_assistant_username',
      currentContext,
      this.config?.music_assistant_username
    );
    this._syncEntityTemplateSubscriptions('ma', currentContext);
    this._syncEntityTemplateSubscriptions('vol', currentContext);
    this._syncEntityTemplateSubscriptions('remote', currentContext);
    this._syncEntityTemplateSubscriptions('hidden_controls', currentContext);
    this._syncEntityTemplateSubscriptions('disable_auto_select', currentContext);
    this._syncEntityTemplateSubscriptions('music_assistant_username', currentContext);
    if (changedProps.has("_selectedIndex")) {
      this._lastMediaTitle = null;
      this._searchResultsByType = {};
      if (this._upcomingFilterActive) {
        this._searchResults = [];
        this._refreshQueue({ delayMs: 50 });
      }
    }
    if (changedProps.has("_selectedIndex") || changedProps.has("hass")) {
      void this._updateTransferQueueAvailability({ refresh: false });
      void this._checkAiRadioAvailability();
    }
    if (changedProps.has("hass") || changedProps.has("config")) {
      this._updateArtworkAspectRatios();
    }

    if (this.hass && this._hasMassQueueIntegration === null && !this._checkingMassQueueIntegration) {
      this._checkingMassQueueIntegration = true;
      this._isMassQueueIntegrationAvailable(this.hass)
        .then(hasIntegration => {
          this._hasMassQueueIntegration = hasIntegration;
          if (hasIntegration) {
            this._massQueueAvailable = this._massQueueAvailable || hasIntegration;
            void this._checkAiRadioAvailability();
          }
        })
        .catch(() => {
          this._hasMassQueueIntegration = false;
        })
        .finally(() => {
          this._checkingMassQueueIntegration = false;
          this.requestUpdate();
        });
    }

    if (this.hass && this.entityIds) {

      // Check if currently playing track has changed and refresh "Next Up" if active
      if (this._upcomingFilterActive) {
        const metadataEntityId = this._getEntityForPurpose(this._selectedIndex, 'metadata');
        if (metadataEntityId) {
          const currentState = this.hass.states[metadataEntityId];
          const currentMediaTitle = currentState?.attributes?.media_title;
          if (currentMediaTitle && currentMediaTitle !== this._lastMediaTitle) {
            const isEntitySwitch = changedProps.has("_selectedIndex");
            this._lastMediaTitle = currentMediaTitle;
            // Shift UI immediately if we're looking at the queue and haven't already
            if (this._upcomingFilterActive && !isEntitySwitch) {
              // Check if we already advanced the UI manually (indicated by _latestManualShiftTime)
              const now = Date.now();
              // Increase tolerance to 4s to handle slow HA updates
              const wasManualShift = this._latestManualShiftTime && (now - this._latestManualShiftTime < 4000);

              if (!wasManualShift) {
                this._advanceQueueInUI(null, false); // Automatic advance
              }

              // Start/Extend heartbeat timer (20s)
              this._refreshQueue({ delayMs: 20000 });
            }
          }
        }
      }

      // Robust state tracking and timestamp updates
      const now = Date.now();
      for (let idx = 0; idx < this.entityIds.length; idx++) {
        const id = this.entityIds[idx];
        const obj = this.entityObjs[idx];
        if (!obj) continue;

        const mainId = obj.entity_id;
        const maId = this._getActualResolvedMaEntityForState(idx);

        // Track main player state
        const mainState = this.hass.states[mainId]?.state;
        const prevMainState = this._playerStateCache[mainId];
        if (mainState === "playing") {
          this._playTimestamps[mainId] = now;
          if (prevMainState !== "playing" && this._manualActiveEntityByChip?.[idx] && this._manualActiveEntityByChip[idx] !== mainId) {
            delete this._manualActiveEntityByChip[idx];
          }
          if (!this._manualActiveEntityByChip?.[idx]) {
            this._lastActiveEntityIdByChip[idx] = mainId;
          }
        } else if (prevMainState === "playing" && mainState !== "playing") {
          this._playTimestamps[mainId] = now;
        }

        // Track Music Assistant player state if different
        let prevMaState;
        let maState;
        if (maId && maId !== mainId) {
          maState = this.hass.states[maId]?.state;
          prevMaState = this._playerStateCache[maId];
          if (maState === "playing") {
            this._playTimestamps[maId] = now;
            if (prevMaState !== "playing" && this._manualActiveEntityByChip?.[idx] && this._manualActiveEntityByChip[idx] !== maId) {
              delete this._manualActiveEntityByChip[idx];
            }
            if (!this._manualActiveEntityByChip?.[idx]) {
              const isSameMedia = this._areEntitiesPlayingSameMedia(this.hass.states[mainId], this.hass.states[maId]);
              if (!isSameMedia) {
                this._lastActiveEntityIdByChip[idx] = maId;
              }
            }
          } else if (prevMaState === "playing" && maState !== "playing") {
            this._playTimestamps[maId] = now;
          }
        }

        this._updateChipPlaybackLinger(
          idx,
          mainId,
          maId,
          prevMainState,
          mainState,
          prevMaState,
          maState,
          now
        );

        this._playerStateCache[mainId] = mainState;
        if (maId && maId !== mainId) {
          this._playerStateCache[maId] = maState;
        }

        // Also maintain chip-level timestamp for sorting
        const activeEntityId = this._getEntityForPurpose(idx, 'sorting');
        if (activeEntityId && this.hass.states[activeEntityId]?.state === "playing") {
          this._playTimestamps[id] = now;
        }
      }

      // If manual‑select is active (no pin) and a *new* entity begins playing,
      // clear manual mode so auto‑switching resumes.
      const skipAutoSwitch = this._isDualPaneSecondary && !this.config?._dualPaneIsolatedEntities;

      if (!skipAutoSwitch) {
        if (this._manualSelect && this._pinnedIndex === null && this._manualSelectPlayingSet) {
          // Remove any entities from the snapshot that are no longer playing.
          for (const id of [...this._manualSelectPlayingSet]) {
            const stSnap = this.hass.states[id];
            if (!this._isEntityPlaying(stSnap)) {
              this._manualSelectPlayingSet.delete(id);
            }
          }
          for (const id of this.entityIds) {
            const st = this.hass.states[id];
            if (this._isEntityPlaying(st) && !this._manualSelectPlayingSet.has(id)) {
              this._manualSelect = false;
              this._manualSelectPlayingSet = null;
              break;
            }
          }
        }

        // Auto-switch unless manually pinned or a menu is open
        // Update idle state before checking for auto-switch
        // This ensures we respect the idle timeout if the current entity just stopped
        this._updateIdleState(changedProps);

        if (!this._manualSelect && !this.isAnyMenuOpen) {
          // Switch to most recent if applicable
          const sortedIds = this.sortedEntityIds;
          if (sortedIds.length > 0) {
            let mostRecentId = sortedIds[0];
            // If the most recent entity is part of a group, prefer the actual master
            const candidateGroup = mostRecentId
              ? (this.groupedSortedEntityIds || []).find(g => g.includes(mostRecentId))
              : null;
            if (candidateGroup && candidateGroup.length > 1) {
              const groupMaster = this._getActualGroupMaster(candidateGroup);
              if (groupMaster) {
                mostRecentId = groupMaster;
              }
            }
            const mostRecentIdx = this.entityIds.indexOf(mostRecentId);
            const mostRecentActiveEntity = mostRecentIdx >= 0
              ? this._getEntityForPurpose(mostRecentIdx, 'sorting')
              : null;
            const mostRecentActiveState = mostRecentActiveEntity
              ? this.hass.states[mostRecentActiveEntity]
              : null;
            const isCurrentPlaying = this._isCurrentEntityPlaying();
            const isCurrentDisabled = this.entityObjs[this._selectedIndex]?.disable_auto_select;
            const isCurrentUnrestrictedPlaying = isCurrentPlaying && !isCurrentDisabled;

            if (
              (this._isEntityPlaying(mostRecentActiveState) || isCurrentDisabled) &&
              this.entityIds[this._selectedIndex] !== mostRecentId &&
              (!this._idleTimeout || !this._hasSeenPlayback) &&
              !isCurrentUnrestrictedPlaying &&
              !this.entityObjs[mostRecentIdx]?.disable_auto_select
            ) {
              this._selectedIndex = mostRecentIdx;
            }
          }
        }
        // Ensure grouped selections always point at the actual master
        const selectedId = this.entityIds[this._selectedIndex];
        const selectedGroup = selectedId
          ? (this.groupedSortedEntityIds || []).find(g => g.includes(selectedId))
          : null;
        if (selectedGroup && selectedGroup.length > 1) {
          const actualMaster = this._getActualGroupMaster(selectedGroup);
          if (actualMaster && actualMaster !== selectedId) {
            const masterIdx = this.entityIds.indexOf(actualMaster);
            if (masterIdx >= 0 && !this.entityObjs[masterIdx]?.disable_auto_select) {
              this._selectedIndex = masterIdx;
              this._lastGroupingMasterId = actualMaster;
            }
          }
        }
      } else {
        this._updateIdleState(changedProps);
      }
      // Warm the resolved MA/Volume caches for the selected chip
      this._ensureResolvedMaForIndex(this._selectedIndex);
      this._ensureResolvedMaUsernameForIndex(this._selectedIndex);
      this._ensureResolvedVolForIndex(this._selectedIndex);
      this._ensureResolvedHiddenControlsForIndex(this._selectedIndex);

      if (!this._isDualPaneSecondary) {
        // Sync selected entity to helper if configured
        this._updateSelectedEntityHelper();
        this._handleSelectEntityFromHelper();
      }
    }
    // Volume overlay detection (Issue #252)
    this._handleVolumeOverlayDetection(changedProps);

    if (changedProps.has("_lyricsActive")) {
      if (this._adaptiveText) {
        this._setAdaptiveTextVars(this._currentTextScale, undefined, this._currentDetailsScale);
        this._updateMarquee();
      }
    }

    const lowerContentEl = this.shadowRoot?.querySelector('.card-lower-content');
    if (!this._lyricsActive) {
      if (lowerContentEl && lowerContentEl.offsetHeight > 50) {
        this._lastNonLyricsLowerContentHeight = lowerContentEl.offsetHeight;
      }
    }
    const detailsEl = this.shadowRoot?.querySelector('.details');
    const firstControlEl = detailsEl || this.shadowRoot?.querySelector('.progress-bar-container:not(.alternate)') || this.shadowRoot?.querySelector('.controls-row') || this.shadowRoot?.querySelector('.volume-row');
    let controlsH = 0;
    if (lowerContentEl && firstControlEl && lowerContentEl.contains(firstControlEl)) {
      controlsH = lowerContentEl.offsetHeight - firstControlEl.offsetTop;
    }
    if (controlsH <= 0) {
      if (detailsEl) controlsH += detailsEl.offsetHeight;
      const progressEl = this.shadowRoot?.querySelector('.progress-bar-container:not(.alternate)');
      if (progressEl) controlsH += progressEl.offsetHeight;
      const controlsRowEl = this.shadowRoot?.querySelector('.controls-row');
      if (controlsRowEl) controlsH += controlsRowEl.offsetHeight;
      const volumeRowEl = this.shadowRoot?.querySelector('.volume-row');
      if (volumeRowEl) controlsH += volumeRowEl.offsetHeight;
    }
    if (controlsH > 30 && this._lowerControlsHeight !== controlsH) {
      this._lowerControlsHeight = controlsH;
      if (this._lyricsActive) {
        this.requestUpdate();
      }
    }

    // Lyrics fetch trigger
    this._lyricsController.checkTrackLyrics();

    // Restart progress timer
    super.updated?.(changedProps);

    if (this._progressTimer) {
      clearInterval(this._progressTimer);
      this._progressTimer = null;
    }
    const playbackState = this.currentActivePlaybackStateObj || this.currentPlaybackStateObj || this.currentStateObj;
    if (this._isEntityPlaying(playbackState) && playbackState.attributes.media_duration) {
      if ((typeof document === "undefined" || !document.hidden) && !this._kioskObscured) {
        this._progressTimer = setInterval(() => {
          this.requestUpdate();
        }, 500);
      }
    }

    // Sync lock screen media controls (Web Media Session API)
    if (this._mediaSessionManager) {
      const activePlaybackEntity = this.currentActivePlaybackEntityId || this.currentEntityId;
      const metadataState = this.metadataStateObj;
      const mainState = this.currentStateObj;

      const metadataArtwork = this._getArtworkUrl(metadataState, false);
      const playbackArtwork = this._getArtworkUrl(playbackState, false);
      const mainArtwork = this._getArtworkUrl(mainState, false);

      const rawArtworkUrl =
        metadataArtwork?.url ||
        playbackArtwork?.url ||
        mainArtwork?.url ||
        metadataState?.attributes?.entity_picture_local ||
        playbackState?.attributes?.entity_picture_local ||
        mainState?.attributes?.entity_picture_local ||
        metadataState?.attributes?.entity_picture ||
        playbackState?.attributes?.entity_picture ||
        mainState?.attributes?.entity_picture ||
        "";

      const artworkUrl = isValidArtworkUrl(rawArtworkUrl) ? rawArtworkUrl : "";

      const title =
        metadataState?.attributes?.media_title ||
        playbackState?.attributes?.media_title ||
        mainState?.attributes?.media_title ||
        getEntityName(this.hass, playbackState) ||
        getEntityName(this.hass, mainState) ||
        "";

      const artist =
        metadataState?.attributes?.media_artist ||
        playbackState?.attributes?.media_artist ||
        mainState?.attributes?.media_artist ||
        "";

      const album =
        metadataState?.attributes?.media_album_name ||
        playbackState?.attributes?.media_album_name ||
        mainState?.attributes?.media_album_name ||
        "";

      if (!this._isEditorPreview) {
        this._mediaSessionManager.update({
          enabled: this._isMediaSessionEnabled,
          stateObj: playbackState,
          targetEntityId: activePlaybackEntity,
          artworkUrl,
          title,
          artist,
          album,
        });
      }
    }

    // Update idle state after all other state checks


    // Notify HA if collapsed state changes
    // If expand on search is enabled and search is open, force expanded state
    if (this._collapsedMode === "mini" && this._expandOnSearch && (this._showSearchInSheet)) {
      const collapsedNow = false;
      if (this._prevCollapsed !== collapsedNow) {
        this._prevCollapsed = collapsedNow;
        // Trigger layout update
        this._notifyResize();
      }
      return;
    }

    // Otherwise use normal collapse logic
    const collapsedNow = this._alwaysCollapsed
      ? true
      : (this._collapseOnIdle ? this._isIdle : false);

    if (this._prevCollapsed !== collapsedNow) {
      this._prevCollapsed = collapsedNow;
      // Trigger layout update
      this._notifyResize();
    }

    // Add grab scroll to chip rows after update/render
    this._addGrabScroll('.chip-row');
    this._addGrabScroll('.action-chip-row');
    this._addGrabScroll('.search-filter-chips');
    this._addVerticalGrabScroll('.floating-source-index');

    if (this._isTinyMode) {
      this._clearMenuFlagsForTinyMode();
    }
    if ((!this._isTinyMode || (this.entityObjs || []).length <= 1) && this._tinyChipOverlayOpen) {
      this._closeTinyChipOverlay();
    }
    if (this._tinyChipOverlayOpen) {
      this._addGrabScroll('.tiny-chip-overlay .chip-row');
    }

    if (this._lastRenderedCollapsed && !this._lastRenderedHideControls) {
      const contentEl = this.renderRoot?.querySelector('.card-lower-content');
      if (contentEl) {
        const measured = contentEl.offsetHeight;
        if (measured && measured > 0) {
          const isCardHeightTemplate = typeof this.config?.card_height === 'string' && (this.config.card_height.includes('{{') || this.config.card_height.includes('{%') || this.config.card_height.trim().startsWith('[[['));
          const customHeightInput = isCardHeightTemplate
            ? this._cardHeightResolveCache?.card?.value
            : this.config?.card_height;
          const customHeight = Number(customHeightInput);
          const hasCustomCardHeight = Number.isFinite(customHeight) && customHeight > 0;
          if (!hasCustomCardHeight) {
            this._collapsedBaselineHeight = measured;
          } else if (!this._collapsedBaselineHeight || measured < this._collapsedBaselineHeight - 1) {
            // Allow the baseline to shrink but never grow when a custom height is applied
            this._collapsedBaselineHeight = measured;
          }
        }
      }
    }

    // Autofocus the in-sheet search box when opening the search in entity options
    if (this._showSearchInSheet) {
      this._searchController?.scheduleSearchInputFocus({ preservePending: true });
      // Use a longer delay when expand on search is enabled to allow for card expansion
      const focusDelay = this._collapsedMode === "mini" && this._expandOnSearch ? 300 : 200;

      setTimeout(() => {
        // Only scroll filter chip row to start if the set of chips has changed
        const classes = this._getVisibleSearchFilterClasses();
        const classStr = classes.join(",");
        const shouldResetChipScroll =
          (!this._searchLoading || classStr) && this._lastSearchChipClasses !== classStr;
        if (shouldResetChipScroll) {
          const chipRow = this.renderRoot.querySelector('.search-filter-chips');
          if (chipRow) chipRow.scrollLeft = 0;
          // Reset scroll only when the result set (and chip classes) actually changes
          const overlayEl = this.renderRoot.querySelector('.entity-options-overlay');
          if (overlayEl) overlayEl.scrollTop = 0;
          const sheetEl = this.renderRoot.querySelector('.entity-options-sheet');
          if (sheetEl) sheetEl.scrollTop = 0;
          this._lastSearchChipClasses = classStr;
        }
        // Responsive alignment for search filter chips: center if no overflow, flex-start if overflow
        const chipRowEl = this.renderRoot.querySelector('#search-filter-chip-row');
        if (chipRowEl) {
          if (chipRowEl.scrollWidth > chipRowEl.clientWidth + 2) {
            chipRowEl.style.justifyContent = 'flex-start';
          } else {
            chipRowEl.style.justifyContent = 'center';
          }
        }
        // attach swipe gesture once
        // this._attachSearchSwipe(); // Disabled on mobile due to false positives
      }, focusDelay);
    }
    // When the source-list, sound-mode, or announce sheet opens, make sure the overlay scrolls to the top
    if (this._showSourceList || this._showSoundModeList || this._showAnnounceSheet) {
      setTimeout(() => {
        const overlayEl = this.renderRoot.querySelector('.entity-options-overlay');
        if (overlayEl) overlayEl.scrollTop = 0;
      }, 0);
    }
    this.updateComplete.then(() => this._updateMarquee());
  }

  _toggleSourceMenu() {
    this._showSourceMenu = !this._showSourceMenu;
    if (this._showSourceMenu) {
      this._manualSelect = true;
      setTimeout(() => {
        this._shouldDropdownOpenUp = true;
        this.requestUpdate();
        // Setup outside click handler
        this._addSourceDropdownOutsideHandler();
      }, 0);
    } else {
      this._manualSelect = false;
      this._removeSourceDropdownOutsideHandler();
    }
  }

  _addSourceDropdownOutsideHandler() {
    if (this._sourceDropdownOutsideHandler) return;
    // Use arrow fn to preserve 'this'
    this._sourceDropdownOutsideHandler = (evt) => {
      // Find dropdown and button in shadow DOM
      const dropdown = this.renderRoot.querySelector('.source-dropdown');
      const btn = this.renderRoot.querySelector('.source-menu-btn');
      // If click/tap is not inside dropdown or button, close, evt.composedPath() includes shadow DOM path
      const path = evt.composedPath ? evt.composedPath() : [];
      if (
        (dropdown && path.includes(dropdown)) ||
        (btn && path.includes(btn))
      ) {
        return;
      }
      // Otherwise, close the dropdown and remove handler
      this._showSourceMenu = false;
      this._manualSelect = false;
      this._removeSourceDropdownOutsideHandler();
      this.requestUpdate();
    };
    window.addEventListener('mousedown', this._sourceDropdownOutsideHandler, true);
    window.addEventListener('touchstart', this._sourceDropdownOutsideHandler, true);
  }

  _removeSourceDropdownOutsideHandler() {
    if (!this._sourceDropdownOutsideHandler) return;
    window.removeEventListener('mousedown', this._sourceDropdownOutsideHandler, true);
    window.removeEventListener('touchstart', this._sourceDropdownOutsideHandler, true);
    this._sourceDropdownOutsideHandler = null;
  }

  _selectSource(src) {
    const entity = this.currentEntityId;
    if (!entity || !src) return;
    selectSource(this.hass, entity, src);
    // Close the source list sheet after selection
    this._closeEntityOptions();
  }

  _clearMenuFlagsForTinyMode() {
    if (this._showEntityOptions) this._showEntityOptions = false;
    if (this._showGrouping) this._showGrouping = false;
    if (this._showRemoteControl) this._showRemoteControl = false;
    if (this._showSearchInSheet) this._showSearchInSheet = false;
    if (this._showSourceList) this._showSourceList = false;
    if (this._showSoundModeList) this._showSoundModeList = false;
    if (this._showAnnounceSheet) this._showAnnounceSheet = false;
    if (this._showTransferQueue) this._showTransferQueue = false;
    if (this._showResolvedEntities) this._showResolvedEntities = false;
    if (this._showSourceMenu) this._showSourceMenu = false;
    if (this._lyricsActive) this._lyricsActive = false;
    if (this._activeSearchRowMenuId) this._activeSearchRowMenuId = null;
    if (this._searchActiveOptionsItem) this._searchActiveOptionsItem = null;
    if (this._idleScreenApplied) this._idleScreenApplied = false;
    this._removeSourceDropdownOutsideHandler?.();
    this._searchController?.clearFocusTimers?.();
    this._removeSearchSwipeHandlers?.();
  }

  _toggleTinyChipOverlay() {
    if (this._tinyChipOverlayOpen) {
      this._closeTinyChipOverlay();
    } else {
      this._openTinyChipOverlay();
    }
  }

  _openTinyChipOverlay() {
    if ((this.entityObjs || []).length <= 1) return;
    this._tinyChipOverlayOpen = true;
    this._addTinyChipOverlayOutsideHandler();
    this.requestUpdate();
  }

  _closeTinyChipOverlay() {
    this._removeTinyChipOverlayOutsideHandler();
    this._tinyChipOverlayOpen = false;
    this.requestUpdate();
  }

  _addTinyChipOverlayOutsideHandler() {
    if (this._tinyChipOverlayOutsideHandler) return;
    this._tinyChipOverlayOutsideHandler = (evt) => {
      const overlay = this.renderRoot?.querySelector('.tiny-chip-overlay');
      const btn = this.renderRoot?.querySelector('.tiny-players-btn');
      const path = evt.composedPath ? evt.composedPath() : [];
      if ((overlay && path.includes(overlay)) || (btn && path.includes(btn))) {
        return;
      }
      this._closeTinyChipOverlay();
    };
    this._tinyChipOverlayKeyHandler = (evt) => {
      if (evt.key === "Escape") {
        this._closeTinyChipOverlay();
      }
    };
    window.addEventListener('pointerdown', this._tinyChipOverlayOutsideHandler, true);
    window.addEventListener('keydown', this._tinyChipOverlayKeyHandler);
  }

  _removeTinyChipOverlayOutsideHandler() {
    if (this._tinyChipOverlayOutsideHandler) {
      window.removeEventListener('pointerdown', this._tinyChipOverlayOutsideHandler, true);
      this._tinyChipOverlayOutsideHandler = null;
    }
    if (this._tinyChipOverlayKeyHandler) {
      window.removeEventListener('keydown', this._tinyChipOverlayKeyHandler);
      this._tinyChipOverlayKeyHandler = null;
    }
  }

  _onPinClick(e) {
    if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
      this.dualPaneHost._onPinClick(e);
      return;
    }
    e.stopPropagation();
    this._manualSelect = false;
    this._pinnedIndex = null;
    this._manualSelectPlayingSet = null;
  }

  _onChipClick(idx) {
    if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
      this.dualPaneHost._onChipClick(idx);
      return;
    }
    this._mediaSessionManager?.resumeFromUserGesture();
    // Ignore the synthetic click that fires immediately after a long‑press pin.
    if (this._holdToPin && this._justPinned) {
      this._justPinned = false;
      return;
    }

    if (this._tinyChipOverlayOpen) {
      this._closeTinyChipOverlay();
    }

    // Select the tapped chip immediately
    this._volumeHoldController?.cancel();
    this._selectedIndex = idx;
    this._showMediaTitleOptions = false;
    this._searchController?.clearSimilarStatus?.();
    this._similarTracksStatus = null;

    // Wake from idle if the selected entity is actually playing
    if (this._isIdle) {
      const entityId = this.entityIds[idx];
      const activeId = this._getEntityForPurpose(idx, 'sorting');
      const state = this.hass?.states?.[activeId] || this.hass?.states?.[entityId];
      if (this._isEntityPlaying(state)) {
        this._setIdleState(false);
        this._hasSeenPlayback = true;
        if (this._idleTimeout) {
          clearTimeout(this._idleTimeout);
          this._idleTimeout = null;
        }
        this._resetIdleScreen();
      }
    }

    // Reset last active entity when switching chips
    this._lastActiveEntityId = null;

    clearTimeout(this._manualSelectTimeout);

    if (this._holdToPin) {
      if (this._pinnedIndex !== null) {
        // A chip is already pinned – keep manual mode active.
        this._manualSelect = true;
      } else {
        // No chip is pinned. Pause auto‑switching until any *new* player starts.
        this._manualSelect = true;
        // Take a snapshot of who is currently playing.
        this._manualSelectPlayingSet = new Set();
        for (const id of this.entityIds) {
          const st = this.hass?.states?.[id];
          if (this._isEntityPlaying(st)) {
            this._manualSelectPlayingSet.add(id);
          }
        }
      }
      // Never change _pinnedIndex on a simple tap in hold_to_pin mode.
    } else {
      // --- default MODE ---
      this._manualSelect = true;
      this._pinnedIndex = idx;
    }
    this.requestUpdate();
  }


  _pinChip(idx) {
    if (this._isDualPaneSecondary && this.dualPaneHost && !this.config?._dualPaneIsolatedEntities) {
      this.dualPaneHost._pinChip(idx);
      return;
    }
    // Mark that this chip was just pinned via long‑press so the
    // click event that follows the pointer‑up can be ignored.
    this._justPinned = true;

    // Cancel any pending auto‑switch re‑enable timer.
    clearTimeout(this._manualSelectTimeout);
    // Clear the manual‑select snapshot; a long‑press establishes a pin.
    this._manualSelectPlayingSet = null;

    const id = this.entityIds[idx];
    if (id && this._autoEntities?.includes(id)) {
      this._promoteAutoToSession(id);
    }

    this._pinnedIndex = idx;
    this._manualSelect = true;
    this.requestUpdate();
  }

  async _onActionChipClick(idx) {
    const action = this.config.actions[idx];
    if (!action) return;
    await this._handleAction(action);
  }

  async _handleAction(action) {
    if (!action) return;
    if (action.menu_item) {
      // Enable quick-dismiss mode for menu_item actions
      this._quickMenuInvoke = true;
      switch (action.menu_item) {
        case "more-info":
          this._openMoreInfo();
          this._showEntityOptions = false;
          this.requestUpdate();
          break;
        case "group-players":
        case "group_players":
        case "players":
        case "player":
        case "transfer-queue":
        case "transfer_queue":
          this._openGrouping();
          break;
        case "search":
          this._openQuickSearchOverlay();
          break;
        case "search-recently-played":
          this._idleScreenApplied = false;
          this._showEntityOptions = true;
          this._showSearchSheetInOptions("recently-played");
          setTimeout(() => {
            this._notifyResize();
          }, 0);
          break;
        case "search-next-up":
          this._idleScreenApplied = false;
          this._showEntityOptions = true;
          this._showSearchSheetInOptions("next-up");
          setTimeout(() => {
            this._notifyResize();
          }, 0);
          break;
        case "source":
          this._idleScreenApplied = false;
          this._showEntityOptions = true;
          this._showSourceList = true;
          this._showSoundModeList = false;
          this._showAnnounceSheet = false;
          this._showGrouping = false;
          this.requestUpdate();
          break;
        case "sound-mode":
        case "sound_mode":
          this._idleScreenApplied = false;
          this._showEntityOptions = true;
          this._showSoundModeList = true;
          this._showSourceList = false;
          this._showAnnounceSheet = false;
          this._showGrouping = false;
          this.requestUpdate();
          break;
        case "announce":
        case "announcement":
          this._openAnnounceSheet();
          break;
        case "main-menu":
          this._showGrouping = false;
          this._showSourceList = false;
          this._showSoundModeList = false;
          this._showAnnounceSheet = false;
          this._showSearchInSheet = false;
          this._showResolvedEntities = false;
          this._showTransferQueue = false;
          await this._openEntityOptions();
          break;
        case "full-screen":
        case "full_screen":
        case "fullscreen":
          this._toggleFullScreen();
          this._showEntityOptions = false;
          this.requestUpdate();
          break;
        default:
          // Do nothing for unknown menu_item
          break;
      }
      return;
    }
    if (
      (typeof action.navigation_path === "string" && action.navigation_path.trim() !== "") ||
      action.action === "navigate"
    ) {
      let path = (typeof action.navigation_path === "string" ? action.navigation_path : action.path || "").trim();
      const openInNewTab = action.navigation_new_tab === true;

      // Create context for template resolution
      const context = this._getTemplateContext();

      // For new tabs in mobile WebViews, we MUST resolve synchronously to preserve user-activation tokens.
      let syncResolved = null;
      if (openInNewTab) {
        syncResolved = resolveStringTemplateSync(this.hass, path, context);
      }

      if (syncResolved !== null && syncResolved !== undefined) {
        this._handleNavigate(syncResolved, openInNewTab);
      } else {
        path = await resolveStringTemplate(this.hass, path, context);
        this._handleNavigate(path, openInNewTab);
      }
      return;
    }

    if (action.action === "full_screen" || action.action === "toggle_full_screen") {
      this._toggleFullScreen();
      return;
    }

    if (action.action === "toggle_lyrics") {
      this._lyricsController.toggle();
      return;
    }

    if (
      action.action === "group_players" ||
      action.action === "group-players" ||
      action.action === "players" ||
      action.action === "player" ||
      action.action === "transfer_queue" ||
      action.action === "transfer-queue"
    ) {
      this._openGrouping();
      return;
    }

    if (action.action === "remote_control") {
      this._openRemoteControl();
      return;
    }

    if (
      action.action === "toggle_media_session" ||
      action.action === "toggle_lock_screen_controls"
    ) {
      const currentlyEnabled = this._isMediaSessionEnabled;
      this._mediaSessionOverride = !currentlyEnabled;
      if (this._mediaSessionOverride) {
        this._mediaSessionManager?.startPlaybackGesture(this.currentEntityId);
      } else {
        this._mediaSessionManager?.reset();
      }
      this.requestUpdate();
      return;
    }

    if (action.action === "prev_entity" || action.action === "next_entity") {
      const sortedIds = this.sortedEntityIds;
      if (sortedIds && sortedIds.length > 0) {
        const currentId = this.entityIds[this._selectedIndex];
        const currentIndex = sortedIds.indexOf(currentId);

        if (currentIndex !== -1) {
          let newIndex;
          if (action.action === "prev_entity") {
            newIndex = Math.max(0, currentIndex - 1);
          } else {
            newIndex = Math.min(sortedIds.length - 1, currentIndex + 1);
          }

          if (newIndex !== currentIndex) {
            const nextId = sortedIds[newIndex];
            const originalIndex = this.entityIds.indexOf(nextId);
            if (originalIndex !== -1 && originalIndex !== this._selectedIndex) {
              this._onChipClick(originalIndex);
            }
          }
        }
      }
      return;
    }

    if (!action.service) return;
    const [domain, service] = action.service.split(".");
    let data = { ...(action.service_data || {}) };
    if (domain === "script" && action.script_variable === true) {
      const currentMainId = this.currentEntityId;
      const currentMaIdTemplate = this._getSearchEntityId(this._selectedIndex);
      const currentMaId = await this._resolveTemplateAtActionTime(currentMaIdTemplate, currentMainId);
      const currentPlaybackIdTemplate = this.currentActivePlaybackEntityId || this._getPlaybackEntityId(this._selectedIndex);
      const currentPlaybackId = await this._resolveTemplateAtActionTime(currentPlaybackIdTemplate, currentMainId);
      if (
        data.entity_id === "current" ||
        data.entity_id === "$current" ||
        data.entity_id === "this"
      ) {
        delete data.entity_id;
      }
      // Prefer MA entity when available for script consumers
      data.yamp_entity = currentMaId || currentMainId;
      // Also expose main and active playback for advanced scripts
      data.yamp_main_entity = currentMainId;
      data.yamp_playback_entity = currentPlaybackId;
    } else if (
      !(domain === "script" && action.script_variable === true) &&
      (
        data.entity_id === "current" ||
        data.entity_id === "$current" ||
        data.entity_id === "this" ||
        !data.entity_id
      )
    ) {
      // Resolve 'current' placeholder differently by domain
      if (domain === "music_assistant") {
        const maTemplate = this._getSearchEntityId(this._selectedIndex);
        data.entity_id = await this._resolveTemplateAtActionTime(maTemplate, this.currentEntityId);
      } else if (domain === "media_player") {
        const playbackTemplate = this.currentActivePlaybackEntityId || this._getPlaybackEntityId(this._selectedIndex);
        data.entity_id = await this._resolveTemplateAtActionTime(playbackTemplate, this.currentEntityId);
      } else {
        data.entity_id = this.currentEntityId;
      }
    }

    if (domain === "media_player" && (service === "media_play" || service === "media_play_pause")) {
      this._mediaSessionManager?.startPlaybackGesture(data.entity_id || this.currentEntityId);
    }

    this.hass.callService(domain, service, data);
  }
  _onTapAreaPointerDown(e) {
    if (this.isAnyMenuOpen) return;

    // Check if we clicked on something interactive
    const path = e.composedPath();
    const isInteractive = path.some(el =>
      el.tagName === 'BUTTON' ||
      el.tagName === 'HA-ICON' ||
      el.tagName === 'INPUT' ||
      (el.classList && el.classList.contains('clickable-artist')) ||
      (el.classList && el.classList.contains('details') && !this._isIdle)
    );
    if (isInteractive) return;

    this._gestureActive = true;
    this._gestureStartTime = Date.now();
    this._gestureStartX = e.clientX;
    this._gestureStartY = e.clientY;
    this._gestureHoldTriggered = false;

    // Store the target tap area for positioning feedback
    this._gestureTapArea = e.currentTarget;

    if (this._cardTriggers?.hold) {
      this._gestureHoldTimer = setTimeout(() => {
        if (this._gestureActive) {
          this._gestureHoldTriggered = true;
          this._showGestureFeedback('hold', this._gestureStartX, this._gestureStartY);
          this._handleAction(this._cardTriggers.hold);
        }
      }, GESTURE_HOLD_TIMEOUT);
    }
  }

  _onTapAreaPointerMove(e) {
    if (this.isAnyMenuOpen) return;
    if (!this._gestureActive) return;
    const diffX = Math.abs(e.clientX - this._gestureStartX);
    const diffY = Math.abs(e.clientY - this._gestureStartY);
    // Cancel hold timer on any significant movement, but keep gesture active for swipe detection
    if (diffX > GESTURE_MOVE_THRESHOLD || diffY > GESTURE_MOVE_THRESHOLD) {
      clearTimeout(this._gestureHoldTimer);
    }
  }

  _onTapAreaPointerUp(e) {
    if (this.isAnyMenuOpen) return;
    if (!this._gestureActive) return;
    this._gestureActive = false;
    clearTimeout(this._gestureHoldTimer);

    if (this._gestureHoldTriggered) return;

    // Reject taps that were actually holds (long presses)
    if (Date.now() - this._gestureStartTime > GESTURE_HOLD_TIMEOUT) return;

    // Calculate movement
    const diffX = e.clientX - this._gestureStartX;
    const diffY = e.clientY - this._gestureStartY;
    const absDiffX = Math.abs(diffX);
    const absDiffY = Math.abs(diffY);

    // Check for swipe gestures (horizontal movement > threshold, vertical movement < threshold)
    if (absDiffX >= GESTURE_SWIPE_THRESHOLD && absDiffY < GESTURE_SWIPE_THRESHOLD) {
      clearTimeout(this._tapTimer);
      const tapX = e.clientX;
      const tapY = e.clientY;

      if (diffX < 0 && this._cardTriggers?.swipe_left) {
        // Swipe Left
        this._showGestureFeedback('swipe_left', tapX, tapY);
        this._handleAction(this._cardTriggers.swipe_left);
        return;
      } else if (diffX > 0 && this._cardTriggers?.swipe_right) {
        // Swipe Right
        this._showGestureFeedback('swipe_right', tapX, tapY);
        this._handleAction(this._cardTriggers.swipe_right);
        return;
      }
    }

    // Movement threshold check for tap gestures
    if (absDiffX > GESTURE_MOVE_THRESHOLD || absDiffY > GESTURE_MOVE_THRESHOLD) return;

    const now = Date.now();
    const timeSinceLastTap = now - (this._lastTapTime || 0);
    this._lastTapTime = now;

    // Store position for delayed tap feedback
    const tapX = e.clientX;
    const tapY = e.clientY;

    if (timeSinceLastTap < GESTURE_DOUBLE_TAP_MAX_DELAY) {
      // Double Tap
      clearTimeout(this._tapTimer);
      if (this._cardTriggers?.double_tap) {
        this._showGestureFeedback('double_tap', tapX, tapY);
        this._handleAction(this._cardTriggers.double_tap);
      }
    } else {
      // Tap (delayed to see if it's a double tap)
      this._tapTimer = setTimeout(() => {
        if (this._cardTriggers?.tap) {
          this._showGestureFeedback('tap', tapX, tapY);
          this._handleAction(this._cardTriggers.tap);
        }
      }, GESTURE_TAP_DELAY);
    }
  }

  /**
   * Cancel gesture handling.
   */
  _onTapAreaPointerCancel(e) {
    this._gestureActive = false;
    clearTimeout(this._gestureHoldTimer);
  }

  /**
   * Delegators for idle-only gesture area (details text container).
   */
  _onIdleTapAreaPointerDown(e) { if (this._isIdle) this._onTapAreaPointerDown(e); }
  _onIdleTapAreaPointerMove(e) { if (this._isIdle) this._onTapAreaPointerMove(e); }
  _onIdleTapAreaPointerUp(e) { if (this._isIdle) this._onTapAreaPointerUp(e); }
  _onIdleTapAreaPointerCancel(e) { if (this._isIdle) this._onTapAreaPointerCancel(e); }

  _hasGestureTriggers() {
    return !!(this._cardTriggers?.tap || this._cardTriggers?.hold || this._cardTriggers?.double_tap || this._cardTriggers?.swipe_left || this._cardTriggers?.swipe_right);
  }

  _getGestureStyles(condition = true) {
    return (condition && this._hasGestureTriggers()) ? 'cursor:pointer; pointer-events:auto;' : '';
  }

  /**
   * Show visual feedback for card trigger gestures
   * @param {string} type - 'tap' | 'double_tap' | 'hold' | 'swipe_left' | 'swipe_right'
   * @param {number} clientX - Client X coordinate of the gesture
   * @param {number} clientY - Client Y coordinate of the gesture
   */
  _showGestureFeedback(type, clientX, clientY) {
    // Find the gesture feedback container in the shadow DOM
    const cardInner = this.shadowRoot?.querySelector('.yamp-card-inner');
    const tapArea = this._gestureTapArea || this.shadowRoot?.querySelector('.card-artwork-spacer') || this.shadowRoot?.querySelector('.collapsed-artwork-container') || this.shadowRoot?.querySelector('.media-artwork-placeholder') || cardInner;
    if (!tapArea) return;

    const feedbackHost = (tapArea.shadowRoot || tapArea.tagName === 'YAMP-LYRICS-VIEW')
      ? (cardInner || tapArea)
      : tapArea;

    // Get the bounding rect of the tap area to calculate relative position
    const rect = feedbackHost.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Create ripple element
    const ripple = document.createElement('div');
    ripple.className = `gesture-ripple ${type}`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    // Find or create the feedback container
    let container = feedbackHost.querySelector('.gesture-feedback-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'gesture-feedback-container';
      feedbackHost.appendChild(container);
    }

    // Remove the ripple when the animation ends
    ripple.addEventListener('animationend', () => ripple.remove());
    container.appendChild(ripple);
  }

  _onMenuActionClick(idx) {
    const action = this.config.actions?.[idx];
    if (!action) return;
    if (!action.menu_item) {
      this._quickMenuInvoke = true;
    }
    this._onActionChipClick(idx);
    if (!action.menu_item) {
      this._dismissWithAnimation();
    }
  }

  _getActionLabel(action) {
    if (!action) return "";
    const hasName = typeof action.name === "string" && action.name.trim() !== "";
    if (hasName) return action.name.trim();
    const iconOnly = !!action.icon;
    if (action.menu_item) {
      if (iconOnly) return "";
      const menuLabels = {
        "search": localize("card.menu.search"),
        "search-recently-played": localize("search.recently_played"),
        "search-next-up": localize("search.next_up"),
        "source": localize("card.menu.source"),
        "more-info": localize("card.menu.more_info"),
        "group-players": localize("card.menu.players") || localize("card.menu.group_players") || "Players",
        "group_players": localize("card.menu.players") || localize("card.menu.group_players") || "Players",
        "players": localize("card.menu.players") || localize("card.menu.group_players") || "Players",
        "player": localize("card.menu.players") || localize("card.menu.group_players") || "Players",
        "transfer-queue": localize("card.menu.players") || localize("card.menu.group_players") || "Players",
        "transfer_queue": localize("card.menu.players") || localize("card.menu.group_players") || "Players",
        "main-menu": localize("card.menu.main_menu"),
        "full-screen": localize(this._isFullScreen ? "card.menu.exit_full_screen" : "card.menu.full_screen"),
        "full_screen": localize(this._isFullScreen ? "card.menu.exit_full_screen" : "card.menu.full_screen"),
        "fullscreen": localize(this._isFullScreen ? "card.menu.exit_full_screen" : "card.menu.full_screen"),
      };
      return menuLabels[action.menu_item] ?? action.menu_item;
    }
    if (
      (typeof action.navigation_path === "string" && action.navigation_path.trim() !== "") ||
      action.action === "navigate"
    ) {
      return iconOnly ? "" : "Navigate";
    }
    if (action.action === "full_screen" || action.action === "toggle_full_screen") {
      return iconOnly ? "" : localize(this._isFullScreen ? "card.menu.exit_full_screen" : "card.menu.full_screen");
    }
    if (action.action === "toggle_lyrics") {
      return iconOnly ? "" : localize("editor.action_types.toggle_lyrics") || "Toggle Lyrics Overlay";
    }
    if (
      action.action === "group_players" ||
      action.action === "group-players" ||
      action.action === "players" ||
      action.action === "player" ||
      action.action === "transfer_queue" ||
      action.action === "transfer-queue"
    ) {
      return iconOnly
        ? ""
        : localize("card.menu.players") ||
            localize("card.menu.group_players") ||
            "Players";
    }
    if (action.action === "remote_control") {
      return iconOnly ? "" : localize("editor.action_types.remote_control") || "Open Remote Controls Overlay";
    }
    if (
      action.action === "toggle_media_session" ||
      action.action === "toggle_lock_screen_controls"
    ) {
      return iconOnly ? "" : localize("editor.action_types.toggle_media_session") || "Toggle Media Session Controls";
    }
    if (action.service) return iconOnly ? "" : action.service;
    return iconOnly ? "" : "Action";
  }

  async _onControlClick(action) {
    this._mediaSessionManager?.resumeFromUserGesture();
    // Use the unified entity resolution system for control actions
    const targetEntity = this._getEntityForPurpose(this._selectedIndex, 'playback_control');
    if (!targetEntity) return;

    const stateObj = this.hass?.states?.[targetEntity] || this.currentStateObj;



    switch (action) {
      case "play_pause":
        if (this._isEntityPlaying(stateObj)) {
          mediaPause(this.hass, targetEntity);
          // When pausing, set the last playing entity to the one we just paused (per-chip)
          if (!this._lastPlayingEntityIdByChip) this._lastPlayingEntityIdByChip = {};
          this._lastPlayingEntityIdByChip[this._selectedIndex] = targetEntity;
          // Track when we paused to prevent immediate clearing due to state delay
          if (!this._pauseTimestamps) this._pauseTimestamps = {};
          this._pauseTimestamps[this._selectedIndex] = Date.now();
          // Lock controls to this entity during the paused window
          this._controlFocusEntityId = targetEntity;
          // Optimistic toggle to reduce flicker
          this._optimisticPlayback = { entity_id: targetEntity, state: "paused", ts: Date.now() };
          this.requestUpdate();
          setTimeout(() => { this._optimisticPlayback = null; this.requestUpdate(); }, 1200);
        } else {
          this._mediaSessionManager?.startPlaybackGesture(targetEntity);
          mediaPlay(this.hass, targetEntity);
          // On resume, clear the paused entity tracking since we're now playing
          if (this._lastPlayingEntityIdByChip) {
            delete this._lastPlayingEntityIdByChip[this._selectedIndex];
          }
          if (this._pauseTimestamps) {
            delete this._pauseTimestamps[this._selectedIndex];
          }
          // Lock to the target entity immediately (per-chip)
          this._controlFocusEntityId = targetEntity;
          // Optimistic toggle to reduce flicker
          this._optimisticPlayback = { entity_id: targetEntity, state: "playing", ts: Date.now() };
          this.requestUpdate();
          setTimeout(() => { this._optimisticPlayback = null; this.requestUpdate(); }, 1200);
        }
        break;
      case "next":
        this._mediaSessionManager?.startPlaybackGesture(targetEntity);
        this._advanceQueueInUI(null, true); // Manual advance
        mediaNextTrack(this.hass, targetEntity);
        break;
      case "prev":
        this._mediaSessionManager?.startPlaybackGesture(targetEntity);
        mediaPreviousTrack(this.hass, targetEntity);
        break;
      case "skip_back":
      case "skip_forward": {
        const delta = action === "skip_forward" ? DEFAULT_SKIP_SECONDS : -DEFAULT_SKIP_SECONDS;
        const metaState = this.metadataStateObj;
        const useMetaTrackId =
          metaState &&
          (metaState.entity_id === targetEntity ||
            this._areEntitiesPlayingSameMedia(stateObj, metaState));
        const trackId =
          (useMetaTrackId &&
            (metaState.attributes?.media_content_id || metaState.attributes?.media_title)) ||
          stateObj?.attributes?.media_content_id ||
          stateObj?.attributes?.media_title;
        let currentPos;
        if (this._seekAnchor && this._seekAnchor.trackId === trackId) {
          currentPos = Number(this._seekAnchor.position) || 0;
          if (stateObj?.state === "playing") {
            currentPos += Math.max(0, (Date.now() - this._seekAnchor.timestamp) / 1000);
          }
        } else {
          currentPos = Number(stateObj?.attributes?.media_position) || 0;
          if (stateObj?.state === "playing" && stateObj?.attributes?.media_position_updated_at) {
            const updatedAt = Date.parse(stateObj.attributes.media_position_updated_at);
            if (Number.isFinite(updatedAt)) {
              currentPos += Math.max(0, (Date.now() - updatedAt) / 1000);
            }
          }
        }
        const duration = Number(stateObj?.attributes?.media_duration) || 0;
        const rawTargetPos = Math.round(currentPos + delta);
        const targetPos =
          duration > 0 ? Math.min(duration, Math.max(0, rawTargetPos)) : Math.max(0, rawTargetPos);

        this._seekAnchor = {
          position: targetPos,
          timestamp: Date.now(),
          trackId,
        };
        this._seekConvergenceLock = Date.now() + 2000;
        this._seekOffset = null;
        this.requestUpdate();

        const maState = this._getMusicAssistantState();
        const maEntityId = maState?.entity_id;
        const isMaActive = this._isActiveCompanionMaState(stateObj, maState);
        const useMassQueue =
          this._massQueueAvailable && isMaActive && this.config?.disable_mass_queue !== true;
        if (useMassQueue) {
          try {
            await this.hass.callService("mass_queue", "skip", {
              entity: maEntityId,
              skip_seconds: delta,
            });
          } catch (_err) {
            if (this._supportsFeature(stateObj, SUPPORT_SEEK)) {
              mediaSeek(this.hass, targetEntity, targetPos);
            } else {
              this._seekAnchor = null;
              this._seekConvergenceLock = 0;
              this.requestUpdate();
            }
          }
        } else if (this._supportsFeature(stateObj, SUPPORT_SEEK)) {
          mediaSeek(this.hass, targetEntity, targetPos);
        }
        break;
      }
      case "stop":
        mediaStop(this.hass, targetEntity);
        if (stateObj) {
          // Set optimistic state for the entity we're actually controlling
          const targetEntityId = targetEntity;
          this._optimisticPlayback = { entity_id: targetEntityId, state: "idle", ts: Date.now() };
          // Don't clear debounce on action - let it handle state transitions naturally
          this.requestUpdate();
          setTimeout(() => { this._optimisticPlayback = null; this.requestUpdate(); }, 1200);
        }
        break;
      case "shuffle": {
        // Toggle shuffle based on current state
        const curr = !!stateObj.attributes.shuffle;
        setShuffle(this.hass, targetEntity, !curr);
        break;
      }
      case "repeat": {
        // Cycle: off → all → one → off
        let curr = stateObj.attributes.repeat || "off";
        let next;
        if (curr === "off") next = "all";
        else if (curr === "all") next = "one";
        else next = "off";
        setRepeat(this.hass, targetEntity, next);
        break;
      }
      case "power": {
        // Toggle main entity power (physical power behavior)
        const mainId = this.currentEntityId;
        const mainState = this.hass?.states?.[mainId] || stateObj;
        togglePower(this.hass, mainId, mainState?.state);

        // Also toggle volume_entity if sync_power is enabled for this entity
        const obj = this.entityObjs[this._selectedIndex];
        if (obj && obj.sync_power) {
          const volEntityId = this._getVolumeEntity(this._selectedIndex);
          if (volEntityId && volEntityId !== obj.entity_id) {
            togglePower(this.hass, volEntityId, mainState?.state);
          }
        }
        break;
      }
      case "favorite": {
        // Press the associated favorite button entity OR unfavorite if already favorited
        const favoriteButtonEntity = this._getFavoriteButtonEntity();
        const maState = this.hass?.states?.[targetEntity];
        const mediaContentId = maState?.attributes?.media_content_id;

        // Check if track is already favorited
        const isCurrentlyFavorited = this._isCurrentTrackFavorited();

        // Check if mass_queue is available for unfavorite functionality
        const hasMassQueue = await this._isMassQueueIntegrationAvailable(this.hass);

        if (isCurrentlyFavorited && hasMassQueue) {
          // Unfavorite using mass_queue
          const maEntityId = this._getMusicAssistantState()?.entity_id;
          if (maEntityId) {
            try {
              const message = {
                type: "call_service",
                domain: "mass_queue",
                service: "unfavorite_current_item",
                service_data: {
                  entity: maEntityId
                },
              };
              await this.hass.connection.sendMessagePromise(message);

              // Update cache to reflect unfavorited state
              if (mediaContentId) {
                if (!this._favoriteStatusCache) {
                  this._favoriteStatusCache = {};
                }
                this._favoriteStatusCache[mediaContentId] = {
                  isFavorited: false
                };
              }

              // Clear favorites cache
              if (this._searchResultsByType) {
                Object.keys(this._searchResultsByType).forEach(key => {
                  if (key.includes('_favorites') || key === 'favorites') {
                    delete this._searchResultsByType[key];
                  }
                });
              }

              this._checkingFavorites = null;
              this.requestUpdate();
            } catch (error) {
              console.error("yamp: Failed to unfavorite current item:", error);
            }
          }
        } else if (favoriteButtonEntity) {
          // Favorite using button.press (original behavior)
          this.hass.callService("button", "press", { entity_id: favoriteButtonEntity });

          // Immediately mark as favorited when button is pressed
          if (mediaContentId) {
            // Initialize cache if needed
            if (!this._favoriteStatusCache) {
              this._favoriteStatusCache = {};
            }

            // Immediately set as favorited
            this._favoriteStatusCache[mediaContentId] = {
              isFavorited: true
            };

            // Clear the checking flag
            this._checkingFavorites = null;

            // Clear search results cache to ensure favorites filter reflects changes
            if (this._searchResultsByType) {
              // Clear favorites-related cache entries
              Object.keys(this._searchResultsByType).forEach(key => {
                if (key.includes('_favorites') || key === 'favorites') {
                  delete this._searchResultsByType[key];
                }
              });
            }

            // Trigger immediate re-render to update UI
            this.requestUpdate();
          }
        }
        break;
      }
    }
  }

  /**
   * Handles volume change events.
   * With group_volume: false, always sets only the single volume entity, never the group.
   * With group_volume: true/undefined, applies group logic.
   */
  _onVolumeChange(e) {
    this._applyVolumeLevel(Number(e.target.value));
  }

  /**
   * Applies an absolute volume level to the active entity, honoring group_volume logic.
   * Shared by the slider and the stepper press-and-hold overlay.
   * @param {number} newVol 0..1
   */
  _applyVolumeLevel(newVol) {
    this._suppressVolumeOverlay();
    const idx = this._selectedIndex;
    const groupingEntity = this._getGroupingEntityId(idx) || this.currentEntityId;
    const state = this.hass.states[groupingEntity];
    const obj = this.entityObjs[idx];

    // Always use group_volume directly from obj
    const groupVolume = (typeof obj.group_volume === "boolean") ? obj.group_volume : true;
    const isChipGrouped = this._isActiveChipGrouped(idx);

    if (!groupVolume || !isChipGrouped) {
      setVolume(this.hass, this._getVolumeEntity(idx), newVol);
      return;
    }

    // Group volume logic: ONLY runs if group_volume is true/undefined
    // AND it's a group-capable entity (preset groups are excluded via _isGroupCapable)
    if (this._isCurrentlyGrouped(state)) {
      // Get the main entity and all grouped members (deduplicated)
      const mainEntity = this.entityObjs[idx].entity_id;
      const targets = [...new Set([mainEntity, ...state.attributes.group_members])];
      const base = typeof this._groupBaseVolume === "number"
        ? this._groupBaseVolume
        : Number(this.currentVolumeStateObj?.attributes.volume_level || 0);
      const delta = newVol - base;

      // Deduplicate resolved volume targets to prevent redundant service calls
      const seen = new Set();
      for (const t of targets) {
        const foundIdx = this._resolveEntityIdxByGroupingId(t);
        // Skip targets whose configured entity has group_volume: false (but never skip the current entity)
        if (foundIdx >= 0 && foundIdx !== idx) {
          const targetObj = this.entityObjs[foundIdx];
          if (targetObj && targetObj.group_volume === false) continue;
        }
        // Use the physical volume entity when a configured entity is found, otherwise fall back to the grouping entity
        const volTarget = (foundIdx >= 0) ? this._getVolumeEntity(foundIdx) : t;
        if (seen.has(volTarget)) continue;
        seen.add(volTarget);
        const st = this.hass.states[volTarget];
        if (!st) continue;
        let v = Number(st.attributes.volume_level || 0) + delta;
        setVolume(this.hass, volTarget, v);
      }
      this._groupBaseVolume = newVol;
    } else {
      const volumeEntity = this._getVolumeEntity(idx);
      setVolume(this.hass, volumeEntity, newVol);
    }
  }

  _onVolumeStep(direction) {
    this._suppressVolumeOverlay();
    const idx = this._selectedIndex;
    const entity = this._getVolumeEntity(idx);
    if (!entity) return;
    const isRemoteVolumeEntity = entity.startsWith && entity.startsWith("remote.");
    const stateObj = this.currentVolumeStateObj;
    if (!stateObj) return;

    if (isRemoteVolumeEntity) {
      sendRemoteVolumeStep(this.hass, entity, direction);
      return;
    }

    const groupingEntity = this._getGroupingEntityId(idx) || this.currentEntityId;
    const state = this.hass.states[groupingEntity];

    const obj = this.entityObjs[idx];
    const groupVolume = (typeof obj.group_volume === "boolean") ? obj.group_volume : true;
    const isChipGrouped = this._isActiveChipGrouped(idx);

    if (groupVolume && isChipGrouped && this._isCurrentlyGrouped(state)) {
      // Grouped: apply group gain step (deduplicated targets)
      const mainEntity = this.entityObjs[idx].entity_id;
      const targets = [...new Set([mainEntity, ...state.attributes.group_members])];
      // Use configurable step size
      const step = this._getEffectiveVolumeStep() * direction;
      // Deduplicate resolved volume targets to prevent redundant service calls
      const seen = new Set();
      for (const t of targets) {
        const foundIdx = this._resolveEntityIdxByGroupingId(t);
        // Skip targets whose configured entity has group_volume: false (but never skip the current entity)
        if (foundIdx >= 0 && foundIdx !== idx) {
          const targetObj = this.entityObjs[foundIdx];
          if (targetObj && targetObj.group_volume === false) continue;
        }
        // Use the physical volume entity when a configured entity is found, otherwise fall back to the grouping entity
        const volTarget = (foundIdx >= 0) ? this._getVolumeEntity(foundIdx) : t;
        if (seen.has(volTarget)) continue;
        seen.add(volTarget);
        const st = this.hass.states[volTarget];
        if (!st) continue;
        let v = Number(st.attributes.volume_level || 0) + step;
        setVolume(this.hass, volTarget, v);
      }
    } else {
      // Not grouped, set directly
      let current = Number(stateObj.attributes.volume_level || 0);
      current += this._getEffectiveVolumeStep() * direction;
      setVolume(this.hass, entity, current);
    }
  }

  _onMuteToggle() {
    this._suppressVolumeOverlay();
    const idx = this._selectedIndex;
    const entity = this._getVolumeEntity(idx);
    if (!entity) return;
    const isRemoteVolumeEntity = entity.startsWith && entity.startsWith("remote.");
    const stateObj = this.currentVolumeStateObj;
    if (!stateObj) return;

    const isMuted = stateObj.attributes.is_volume_muted ?? false;
    const currentVolume = stateObj.attributes.volume_level ?? 0;

    if (isRemoteVolumeEntity) {
      // For remote entities, we can't easily toggle mute, so just set volume to 0 or restore
      setVolume(this.hass, entity, isMuted ? 0.5 : 0);
      return;
    }

    // Check if mute is supported
    const supportsMute = this._supportsFeature(stateObj, SUPPORT_VOLUME_MUTE);

    if (!supportsMute) {
      // If mute is not supported, implement mute by setting volume to 0 and storing previous volume
      if (currentVolume > 0) {
        // Store current volume and mute
        this._previousVolume = currentVolume;
        setVolume(this.hass, entity, 0);
      } else {
        // Restore previous volume
        const restoreVolume = this._previousVolume ?? 0.5;
        setVolume(this.hass, entity, restoreVolume);
        this._previousVolume = null;
      }
      return;
    }

    const groupingEntity = this._getGroupingEntityId(idx) || this.currentEntityId;
    const state = this.hass.states[groupingEntity];

    const obj = this.entityObjs[idx];
    const groupVolume = (typeof obj.group_volume === "boolean") ? obj.group_volume : true;
    const isChipGrouped = this._isActiveChipGrouped(idx);

    if (groupVolume && isChipGrouped && this._isCurrentlyGrouped(state)) {
      // Grouped: apply mute to all group members (deduplicated)
      const mainEntity = this.entityObjs[idx].entity_id;
      const targets = [...new Set([mainEntity, ...state.attributes.group_members])];

      // Deduplicate resolved volume targets to prevent redundant service calls
      const seen = new Set();
      for (const t of targets) {
        const foundIdx = this._resolveEntityIdxByGroupingId(t);
        // Skip targets whose configured entity has group_volume: false (but never skip the current entity)
        if (foundIdx >= 0 && foundIdx !== idx) {
          const targetObj = this.entityObjs[foundIdx];
          if (targetObj && targetObj.group_volume === false) continue;
        }
        // Use the physical volume entity when a configured entity is found, otherwise fall back to the grouping entity
        const volTarget = (foundIdx >= 0) ? this._getVolumeEntity(foundIdx) : t;
        if (seen.has(volTarget)) continue;
        seen.add(volTarget);
        const targetState = this.hass.states[volTarget];
        const targetSupportsMute = targetState ? this._supportsFeature(targetState, SUPPORT_VOLUME_MUTE) : false;

        if (targetSupportsMute) {
          setMute(this.hass, volTarget, !isMuted);
        } else {
          // For entities that don't support mute, set volume to 0 or restore
          const targetVolume = targetState?.attributes?.volume_level ?? 0;
          setVolume(this.hass, volTarget, targetVolume > 0 ? 0 : 0.5);
        }
      }
    } else {
      // Not grouped, toggle mute directly
      setMute(this.hass, entity, !isMuted);
    }
  }

  _onVolumeDragStart(e, entityId = 'main') {
    // Store base group volume at drag start
    if (!this.hass) return;
    const state = this.currentVolumeStateObj;
    this._groupBaseVolume = state ? Number(state.attributes.volume_level || 0) : 0;
    this._volumeDraggingEntity = entityId;
    this._dragVolume = Number(e.target.value);
  }
  _onVolumeDragEnd(e) {
    this._groupBaseVolume = null;
    this._volumeDraggingEntity = null;
  }

  _onVolumeInput(e) {
    this._dragVolume = Number(e.target.value);
  }

  _handleVolumeOverlayDetection(changedProps) {
    if (this._showVolumeOverlay && changedProps.has("hass") && this.hass && !this.isAnyMenuOpen) {
      const volEntity = this._getVolumeEntity(this._selectedIndex);
      const volState = volEntity ? this.hass.states[volEntity] : null;
      const newLevel = volState?.attributes?.volume_level ?? null;
      const isMuted = volState?.attributes?.is_volume_muted ?? false;

      // Reset tracking when volume entity changes (e.g. chip switch)
      if (volEntity !== this._lastTrackedVolEntityId) {
        this._lastTrackedVolumeLevel = newLevel;
        this._lastTrackedVolEntityId = volEntity;
      } else if (
        newLevel !== null &&
        this._lastTrackedVolumeLevel !== null &&
        newLevel !== this._lastTrackedVolumeLevel &&
        !this._internalVolumeChangeFlag &&
        !this._volumeDraggingEntity
      ) {
        this._showVolumeOverlayBriefly(newLevel, isMuted);
      }
      this._lastTrackedVolumeLevel = newLevel;
    }
  }

  /**
   * Show the volume overlay briefly, then auto-dismiss.
   */
  _showVolumeOverlayBriefly(level, isMuted) {
    this._volumeOverlayValue = Math.round(level * 100);
    this._volumeOverlayMuted = isMuted;
    this._volumeOverlayActive = true;
    if (this._volumeOverlayTimer) clearTimeout(this._volumeOverlayTimer);
    this._volumeOverlayTimer = setTimeout(() => {
      this._volumeOverlayActive = false;
      this._volumeOverlayTimer = null;
      this.requestUpdate();
    }, 3000);
    this.requestUpdate();
  }

  /**
   * Suppress the volume overlay briefly after an internal volume action.
   * The HA state update from our own service call arrives async, so we need
   * a timed window to ignore the resulting hass change.
   */
  _suppressVolumeOverlay() {
    this._internalVolumeChangeFlag = true;
    if (this._internalVolumeSuppressTimer) clearTimeout(this._internalVolumeSuppressTimer);
    this._internalVolumeSuppressTimer = setTimeout(() => {
      this._internalVolumeChangeFlag = false;
      this._internalVolumeSuppressTimer = null;
    }, 1500);
  }

  _getVolumeOverlayIcon() {
    return getVolumeIconForPercent(this._volumeOverlayValue, this._volumeOverlayMuted);
  }

  _dismissVolumeOverlay() {
    this._volumeOverlayActive = false;
    if (this._volumeOverlayTimer) {
      clearTimeout(this._volumeOverlayTimer);
      this._volumeOverlayTimer = null;
    }
    this.requestUpdate();
  }

  _onGroupVolumeChange(entityId, volumeEntity, e) {
    this._suppressVolumeOverlay();
    const vol = Number(e.target.value);
    setVolume(this.hass, volumeEntity, vol);
    this.requestUpdate();
  }
  _onGroupVolumeStep(volumeEntity, direction) {
    this._suppressVolumeOverlay();
    sendRemoteVolumeStep(this.hass, volumeEntity, direction);
    this.requestUpdate();
  }

  _onSourceChange(e) {
    const entity = this.currentEntityId;
    const source = e.target.value;
    if (!entity || !source) return;
    selectSource(this.hass, entity, source);
  }

  _openMoreInfo() {
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      detail: { entityId: this.currentEntityId },
      bubbles: true,
      composed: true,
    }));
  }

  async _onProgressBarClick(e) {
    try {
      e.stopPropagation();
      // For seeking, we want to target the entity that is actually playing
      const mainId = this.currentEntityId;
      const maId = this._getActualResolvedMaEntityForState(this._selectedIndex);
      const mainState = mainId ? this.hass?.states?.[mainId] : null;
      const maState = maId ? this.hass?.states?.[maId] : null;

      let targetEntity;
      if (this._controlFocusEntityId && (this._controlFocusEntityId === maId || this._controlFocusEntityId === mainId)) {
        targetEntity = this._controlFocusEntityId;
      } else if (this._isEntityPlaying(maState) && this._isEntityPlaying(mainState) && this._areEntitiesPlayingSameMedia(mainState, maState)) {
        targetEntity = mainId;
      } else if (this._isEntityPlaying(maState)) {
        targetEntity = maId;
      } else if (this._isEntityPlaying(mainState)) {
        targetEntity = mainId;
      } else {
        // When neither is playing, prefer the last playing entity for better resume behavior
        const lastPlayingForChip = this._lastPlayingEntityIdByChip?.[this._selectedIndex];
        if (lastPlayingForChip &&
          (lastPlayingForChip === maId || lastPlayingForChip === mainId)) {
          targetEntity = lastPlayingForChip;
        } else {
          // Fallback to the configured playback entity
          const entityTemplate = this._getPlaybackEntityId(this._selectedIndex);
          targetEntity = await this._resolveTemplateAtActionTime(entityTemplate, this.currentEntityId);
        }
      }

      const stateObj = this.hass?.states?.[targetEntity] || this.currentStateObj;
      if (!targetEntity || !stateObj || !stateObj.attributes) {
        console.warn("YAMP: Cannot seek - invalid target or state", targetEntity, stateObj);
        return;
      }

      const duration = stateObj.attributes.media_duration;
      if (!duration) return;

      const rect = e.target.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      const seekTime = Math.floor(percent * duration);

      // Optimistically update local progress position via offset strategy




      // Optimistically update local progress position via Simulated Playback
      // We ignore backend position entirely and simulate playback from the seek point
      this._seekAnchor = {
        position: seekTime,
        timestamp: Date.now(),
        trackId: stateObj.attributes.media_content_id || stateObj.attributes.media_title
      };
      // Lock convergence check for 2 seconds to avoid accidental sync with lagging backend
      this._seekConvergenceLock = Date.now() + 2000;
      this._seekOffset = null; // Clear old offset if any

      // Force immediate update
      this.requestUpdate();

      mediaSeek(this.hass, targetEntity, seekTime);
    } catch (err) {
      console.error("YAMP: Error in _onProgressBarClick", err);
    }
  }

  _resetSearchContext() {
    return this._searchController.resetSearchContext();
  }

  _showSearchSuccessToast(menuId = null, type = null) {
    return this._searchController.showSearchSuccessToast(menuId, type);
  }

  render() {
    if (!this.hass || !this.config) return nothing;

    const currentLang = this.hass.selectedLanguage || this.hass.language || this.hass.locale?.language;
    if (currentLang) {
      setHassLanguage(currentLang);
    }



    const isCardHeightTemplate = typeof this.config.card_height === 'string' && (this.config.card_height.includes('{{') || this.config.card_height.includes('{%') || this.config.card_height.trim().startsWith('[[['));
    const customCardHeightInput = isCardHeightTemplate
      ? this._cardHeightResolveCache?.card?.value
      : this.config.card_height;
    const customCardHeight = typeof customCardHeightInput === "string"
      ? (customCardHeightInput.includes('px') ? parseFloat(customCardHeightInput) : Number(customCardHeightInput))
      : Number(customCardHeightInput);
    const isValidCardHeightNumber = typeof customCardHeight === "number" && Number.isFinite(customCardHeight) && customCardHeight > 0;
    const hasCustomCardHeight =
      !this._isFullScreen &&
      !this._isDualPaneSecondary &&
      (isValidCardHeightNumber ||
        (typeof customCardHeightInput === "string" &&
          customCardHeightInput.trim() !== "" &&
          customCardHeightInput !== "auto"));

    const collapsedBaselineHeight = this._collapsedBaselineHeight || 220;

    const hasSingleEntity = this.entityObjs.length === 1;
    const isMinHeight = hasSingleEntity && this._collapsedMode === "mini" && this.config.expand_on_search !== true;
    const effectivePinHeaders = this.config.pin_search_headers === true && !isMinHeight;
    const showSearchHeaders = !(this.config.hide_search_headers_on_idle === true && this._isIdle);



    const showChipRow = this._getEffectiveShowChipRow();
    const hasMultipleEntities = this.entityObjs.length > 1;
    // Show chips in menu if explicitly set to in_menu, or if in_menu_on_idle and currently idle
    const showChipsInMenu =
      showChipRow !== "hidden" &&
      (showChipRow === "in_menu" || (showChipRow === "in_menu_on_idle" && this._isIdle)) &&
      hasMultipleEntities;
    // Always render chip row for in_menu_on_idle to preserve height, but hide visually when idle
    const showChipsInline =
      showChipRow !== "in_menu" &&
      showChipRow !== "hidden" &&
      (hasMultipleEntities || showChipRow === "always");
    // Hide chips visually (but keep space) when in_menu_on_idle mode is active and card is idle
    const chipsHiddenInline = showChipRow === "in_menu_on_idle" && this._isIdle && hasMultipleEntities;
    // Always reserve space in menu for chips when in_menu_on_idle, even when playing (to prevent menu jump)
    const reserveChipSpaceInMenu = showChipRow === "in_menu_on_idle" && hasMultipleEntities && !this._showSearchInSheet;
    const allActions = (this.config.actions ?? []).map((action, idx) => ({ action, idx }));
    // Filter out sync_selected_entity / select_entity actions entirely - they don't render as chips
    const visibleActions = allActions.filter(({ action }) => action?.action !== "sync_selected_entity" && action?.action !== "select_entity");

    // Shared context for synchronous template fallback
    let actionTemplateFallbackContext = null;

    // Action placement logic
    const localPlacement = (act, actIdx) => {
      let inMenuVal = getActionPlacement(act, actIdx);
      if (typeof inMenuVal === "string" && (inMenuVal.includes("{{") || inMenuVal.includes("{%") || inMenuVal.trim().startsWith("[[["))) {
        const cached = this._actionInMenuResolveCache?.[actIdx]?.value;
        if (cached !== undefined) {
          inMenuVal = cached;
        } else {
          // Fallback for initial render before subscription resolves
          if (inMenuVal.trim().startsWith("[[[")) {
            const evaluated = this._evaluateJsTemplate(inMenuVal);
            if (evaluated !== undefined) {
              inMenuVal = evaluated;
            }
          } else {
            if (!actionTemplateFallbackContext) {
              actionTemplateFallbackContext = {
                ...this._getTemplateContext(),
                state: this.hass?.states[this.currentEntityId]?.state || "unknown",
                attributes: this.hass?.states[this.currentEntityId]?.attributes || {}
              };
            }
            const resolved = resolveStringTemplateSync(this.hass, inMenuVal, actionTemplateFallbackContext);
            if (resolved !== null) {
              inMenuVal = resolved;
            }
          }
        }
      }

      if (typeof inMenuVal === "string") {
        inMenuVal = inMenuVal.trim();
        const validPlacements = ["chip", "menu", "hidden", "replace_search", "replace_power", "replace_mute", "replace_favorite"];
        if (validPlacements.includes(inMenuVal)) return inMenuVal;
        return inMenuVal;
      }
      if (inMenuVal === true) return "menu";
      return "chip";
    };

    const rowActions = visibleActions.filter(({ action, idx }) => localPlacement(action, idx) === "chip");
    const menuOnlyActions = visibleActions.filter(({ action, idx }) => localPlacement(action, idx) === "menu");

    // Gesture trigger logic
    const tapAction = visibleActions.find(({ action }) => action?.card_trigger === "tap");
    const holdAction = visibleActions.find(({ action }) => action?.card_trigger === "hold");
    const doubleTapAction = visibleActions.find(({ action }) => action?.card_trigger === "double_tap");
    const swipeLeftAction = visibleActions.find(({ action }) => action?.card_trigger === "swipe_left");
    const swipeRightAction = visibleActions.find(({ action }) => action?.card_trigger === "swipe_right");

    this._cardTriggers = {
      tap: tapAction?.action,
      hold: holdAction?.action,
      double_tap: doubleTapAction?.action,
      swipe_left: swipeLeftAction?.action,
      swipe_right: swipeRightAction?.action
    };
    const stateObj = this.currentActivePlaybackStateObj || this.currentPlaybackStateObj || this.currentStateObj;
    const activeChipName = this.getChipName(this.currentEntityId);
    if (!stateObj) return html`<div class="details">${localize('common.not_found')}</div>`;

    const currentHiddenControls = this._getHiddenControlsForCurrentEntity();
    const showFavoriteButton = !currentHiddenControls.favorite && !!this._getFavoriteButtonEntity();
    const favoriteActive = showFavoriteButton ? this._isCurrentTrackFavorited() : false;
    const powerSupported = !currentHiddenControls.power && (this._supportsFeature(stateObj, SUPPORT_TURN_OFF) || this._supportsFeature(stateObj, SUPPORT_TURN_ON));
    const showModernPowerButton = this._controlLayout === "modern" && powerSupported;
    const showModernFavoriteButton = this._controlLayout === "modern" && showFavoriteButton;
    const replaceSearchAction = visibleActions.find(({ action, idx }) => localPlacement(action, idx) === "replace_search");
    const replacePowerAction = visibleActions.find(({ action, idx }) => localPlacement(action, idx) === "replace_power");
    const replaceMuteAction = visibleActions.find(({ action, idx }) => localPlacement(action, idx) === "replace_mute");
    const replaceFavoriteAction = visibleActions.find(({ action, idx }) => localPlacement(action, idx) === "replace_favorite");

    const renderCustomBottomAction = ({ action, idx }) => {
      if (!action) return nothing;
      const label = this._getActionLabel(action);
      let iconColor = action.icon_color || "";
      if (typeof iconColor === "string" && (iconColor.includes("{{") || iconColor.includes("{%") || iconColor.trim().startsWith("[[["))) {
        iconColor = resolveStringTemplateSync(this.hass, iconColor, this._getTemplateContext()) || "";
      }
      let icon = action.icon;
      if (!icon) {
        if (action.action === "toggle_media_session" || action.action === "toggle_lock_screen_controls") {
          icon = this._isMediaSessionEnabled ? "mdi:cellphone-lock" : "mdi:cellphone-wireless";
        } else if (action.action === "full_screen" || action.action === "toggle_full_screen") {
          icon = this._isFullScreen ? "mdi:fullscreen-exit" : "mdi:fullscreen";
        } else if (action.action === "toggle_lyrics") {
          icon = "mdi:script-text-outline";
        } else if (action.action === "remote_control") {
          icon = "mdi:remote";
        } else {
          icon = "mdi:rhombus-outline";
        }
      }
      if (!iconColor && (action.action === "toggle_media_session" || action.action === "toggle_lock_screen_controls") && this._isMediaSessionEnabled) {
        iconColor = "var(--custom-accent, var(--accent-color, #ff9800))";
      } else if (!iconColor && (action.action === "full_screen" || action.action === "toggle_full_screen") && this._isFullScreen) {
        iconColor = "var(--custom-accent, var(--accent-color, #ff9800))";
      }
      return html`
        <button
          class="volume-icon-btn favorite-volume-btn custom-bottom-action"
          @click=${(e) => { e.stopPropagation(); this._onActionChipClick(idx); }}
          title="${label}"
        >
          <ha-icon style=${styleMap({ color: iconColor || undefined })} .icon=${icon}></ha-icon>
        </button>
      `;
    };

    /** @type {import('lit').TemplateResult | typeof nothing} */
    let leadingVolumeControl = nothing;
    if (showModernPowerButton) {
      if (replacePowerAction) {
        leadingVolumeControl = renderCustomBottomAction(replacePowerAction);
      } else {
        leadingVolumeControl = html`
          <button
            class="volume-icon-btn favorite-volume-btn${stateObj?.state !== "off" ? " active" : ""}"
            @click=${() => this._onControlClick("power")}
            title="${localize('common.power')}"
          >
            <ha-icon .icon=${"mdi:power"}></ha-icon>
          </button>
        `;
      }
    } else if (this._controlLayout === "modern") {
      if (replaceSearchAction) {
        leadingVolumeControl = renderCustomBottomAction(replaceSearchAction);
      } else if (this._dualPaneCompanionCardType !== "search") {
        leadingVolumeControl = html`
          <button
            class="volume-icon-btn favorite-volume-btn"
            @click=${() => this._openQuickSearchOverlay()}
            title="${localize('common.search')}"
          >
            <ha-icon .icon=${"mdi:magnify"}></ha-icon>
          </button>
        `;
      }
    }

    /** @type {import('lit').TemplateResult | typeof nothing} */
    let rightSlotTemplate = nothing;
    if (replaceFavoriteAction) {
      rightSlotTemplate = renderCustomBottomAction(replaceFavoriteAction);
    } else if (showModernFavoriteButton) {
      rightSlotTemplate = html`
        <button
          class="volume-icon-btn favorite-volume-btn${favoriteActive ? " active" : ""}"
          @click=${() => this._onControlClick("favorite")}
          title="${localize('common.favorite')}"
        >
          <ha-icon
            style=${favoriteActive ? "color: var(--custom-accent);" : nothing}
            .icon=${favoriteActive ? "mdi:heart" : "mdi:heart-outline"}
          ></ha-icon>
        </button>
      `;
    }

    /** @type {import('lit').TemplateResult | typeof nothing} */
    let muteSlotTemplate = nothing;
    if (replaceMuteAction) {
      muteSlotTemplate = renderCustomBottomAction(replaceMuteAction);
    }

    // Collect unique, sorted first letters of source names
    const sourceList = stateObj.attributes.source_list || [];
    const availableSourceFirstLetters = new Set(sourceList.map(s => (s && s[0] ? s[0].toUpperCase() : "")));
    const sourceLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const { soundModeList, currentSoundMode } = this._getSoundModeInfo();

    if (this._idleImageTemplate && this._idleImageTemplateNeedsResolve && !this._resolvingIdleImageTemplate && this._isIdle) {
      void this._resolveIdleImageTemplate();
    }
    if (this._backgroundImageTemplate && this._backgroundImageTemplateNeedsResolve && !this._resolvingBackgroundImageTemplate) {
      void this._resolveBackgroundImageTemplate();
    }
    if (this._fontColorTemplate && this._fontColorTemplateNeedsResolve && !this._resolvingFontColorTemplate) {
      void this._resolveFontColorTemplate();
    }
    // Idle image "picture frame" mode when idle
    const isJsTemplate = typeof this.config.idle_image === "string" && this.config.idle_image.trim().startsWith("[[[");
    const rawIdleImageInput = isJsTemplate
      ? this._evaluateJsTemplate(this.config.idle_image)
      : (this._idleImageTemplate ? this._idleImageTemplateResult : this.config.idle_image);
    const normalizedIdleImageInput = this._normalizeImageSourceValue(rawIdleImageInput);

    // Persistent card background image
    const isBgJsTemplate = typeof this.config.background_image === "string" && this.config.background_image.trim().startsWith("[[[");
    const rawBgImageInput = isBgJsTemplate
      ? this._evaluateJsTemplate(this.config.background_image)
      : (this._backgroundImageTemplate ? this._backgroundImageTemplateResult : this.config.background_image);
    const cardBackgroundImageUrl = this._resolveImageUrlFromInput(rawBgImageInput);
    const trimmedBgInput = (typeof rawBgImageInput === "string" && rawBgImageInput.trim().length > 0) ? rawBgImageInput.trim() : "";
    const isDirectColorOrGradient = !cardBackgroundImageUrl && trimmedBgInput.length > 0 && (
      trimmedBgInput.startsWith("#") ||
      trimmedBgInput.startsWith("rgb") ||
      trimmedBgInput.startsWith("hsl") ||
      trimmedBgInput.startsWith("linear-gradient") ||
      trimmedBgInput.startsWith("radial-gradient") ||
      /^[a-zA-Z]+$/.test(trimmedBgInput)
    );
    const hasCardBg = !!(cardBackgroundImageUrl || isDirectColorOrGradient);

    const isFcJsTemplate = typeof this.config.font_color === "string" && this.config.font_color.trim().startsWith("[[[");
    const rawFontColorInput = isFcJsTemplate
      ? this._evaluateJsTemplate(this.config.font_color)
      : (this._fontColorTemplate ? this._fontColorTemplateResult : this.config.font_color);
    const cardFontColor = (typeof rawFontColorInput === "string" && rawFontColorInput.trim().length > 0) ? rawFontColorInput.trim() : null;
    const hasFontColor = !!cardFontColor;

    // Update state tracking for optimistic playback and set/clear MA linger window
    const idx = this._selectedIndex;
    const mainStateForPlayback = this.currentStateObj;
    const actualResolvedMaId = this._getActualResolvedMaEntityForState(idx);
    const actualMaState = actualResolvedMaId ? this.hass?.states?.[actualResolvedMaId] : null;

    const mainId = mainStateForPlayback?.entity_id || this.entityIds[idx];
    const maId = actualResolvedMaId;

    const sameChipAsLastRender =
      this._lastLingerRenderIdx === null ||
      this._lastLingerRenderIdx === undefined ||
      this._lastLingerRenderIdx === idx;

    const prevMain =
      sameChipAsLastRender && this._lastMainState !== null && this._lastMainState !== undefined
        ? this._lastMainState
        : this._lastMainStateByChip?.[idx];

    const prevMa =
      sameChipAsLastRender && this._lastMaState !== null && this._lastMaState !== undefined
        ? this._lastMaState
        : this._lastMaStateByChip?.[idx];

    this._lastMainState = mainStateForPlayback?.state;
    this._lastMaState = actualMaState?.state;
    this._lastLingerRenderIdx = idx;

    if (!this._lastMainStateByChip) this._lastMainStateByChip = {};
    if (!this._lastMaStateByChip) this._lastMaStateByChip = {};
    this._lastMainStateByChip[idx] = this._lastMainState;
    this._lastMaStateByChip[idx] = this._lastMaState;

    this._updateChipPlaybackLinger(
      idx,
      mainId,
      maId,
      prevMain,
      this._lastMainState,
      prevMa,
      this._lastMaState
    );

    // Use the unified entity resolution system for playback state.
    // (Note: resolved here at the top of render to support show_idle_artwork_when_not_playing detection)
    const playbackEntityId = this._getEntityForPurpose(this._selectedIndex, 'playback_control');
    const playbackStateObj = this.hass?.states?.[playbackEntityId];
    const isCurrentPlayingForIdle = this._isEntityPlaying(playbackStateObj);
    const forceIdleImage = !!(
      this.config.show_idle_artwork_when_not_playing === true &&
      !isCurrentPlayingForIdle &&
      normalizedIdleImageInput
    );

    let idleImageUrl = null;
    if (normalizedIdleImageInput && (this._isIdle || forceIdleImage)) {
      idleImageUrl = this._resolveImageUrlFromInput(normalizedIdleImageInput);
    }
    const dimIdleFrame = !!idleImageUrl;
    const hideControlsNow = this._idleTimeoutMs === 0 ? false : this._isIdle;
    const shouldDimIdle = this._idleTimeoutMs === 0 ? false : this._isIdle;
    // Calculate useInsetArtwork early for artworkFullBleed unification
    // Note: collapsed and _alwaysCollapsed will be defined/checked later, so we can't use them here.
    // We'll set useInsetArtwork again later with full collapsed context for rendering.
    const preCalcInsetArtwork = this._artworkObjectFit === "scaled-contain" || this._artworkObjectFit === "scaled-contain-alternate";
    // Extend artwork when configured, when chips are hidden inline (in_menu_on_idle + idle), or when using scaled-contain
    const artworkFullBleed = this.config.extend_artwork === true || chipsHiddenInline || preCalcInsetArtwork;

    // Use the unified entity resolution system for playback state
    const finalPlaybackStateObj = playbackStateObj;

    const shuffleActive = !!finalPlaybackStateObj?.attributes?.shuffle;
    const repeatActive = finalPlaybackStateObj?.attributes?.repeat && finalPlaybackStateObj?.attributes?.repeat !== "off";

    // Metadata and Details Source
    const metadataStateObj = this.metadataStateObj;

    // Artwork and idle logic
    // When idle_timeout_ms=0, always show content regardless of idle state
    const isPlaying = this._idleTimeoutMs === 0 ? this._isEntityPlaying(playbackStateObj) : (!this._isIdle && this._isEntityPlaying(playbackStateObj));
    // Artwork keeps using the visible main entity's artwork when available; fallback to playback entity if main has none
    const mainState = this.currentStateObj;
    const metadataArtwork = this._getArtworkUrl(metadataStateObj, forceIdleImage);
    const playbackArtwork = this._getArtworkUrl(playbackStateObj, forceIdleImage);
    const mainArtwork = this._getArtworkUrl(mainState, forceIdleImage);

    const isPlayingSameMedia = this._areEntitiesPlayingSameMedia(mainState, playbackStateObj);

    // If metadataStateObj only has a placeholder title (like 'AirPlay' or the entity name)
    // while mainState or playbackState has real media metadata, fall back to the real metadata
    const metaTitle = metadataStateObj?.attributes?.media_title;
    const isMetaPlaceholder = isPlaceholderMediaTitle(
      metaTitle,
      metadataStateObj?.attributes?.friendly_name,
      mainState?.attributes?.app_name
    );
    const effectiveMetaTitle = (!isMetaPlaceholder && metaTitle) ? metaTitle : null;

    const displayTitle = effectiveMetaTitle || finalPlaybackStateObj?.attributes?.media_title || mainState?.attributes?.media_title || metaTitle || "";

    // Intelligent artwork fallback: 
    // 1. Always prefer the explicit metadata source
    // 2. Fall back to active/main playback if they are playing the exact same track title or same media
    const selectedArt = this._resolveSelectedArtwork({
      metadataArtwork,
      playbackArtwork,
      mainArtwork,
      displayTitle,
      playbackStateObj,
      mainState,
      isPlayingSameMedia,
    });

    // Persistent media controls track artwork:
    // Always show the track's album artwork if available (ignoring idle image mode),
    // falling back to placeholder icon if no track artwork is available.
    const persistentArt = this._resolveSelectedArtwork({
      metadataArtwork: this._getArtworkUrl(metadataStateObj, false, true),
      playbackArtwork: this._getArtworkUrl(playbackStateObj, false, true),
      mainArtwork: this._getArtworkUrl(mainState, false, true),
      displayTitle,
      playbackStateObj,
      mainState,
      isPlayingSameMedia,
    });



    // Details
    // When idle_timeout_ms=0, always show title/artist if available, regardless of playing state
    const shouldShowDetails = this._idleTimeoutMs === 0 ? true : isPlaying;
    // For display-only fields, fall back to the state object that actually provides the title we matched
    const displaySource =
      (effectiveMetaTitle && metadataStateObj?.attributes?.media_title) ? metadataStateObj :
        (finalPlaybackStateObj?.attributes?.media_title) ? finalPlaybackStateObj :
          (mainState?.attributes?.media_title) ? mainState :
            (metadataStateObj || finalPlaybackStateObj || mainState);
    const title = shouldShowDetails ? ((displaySource?.attributes?.media_title || "")) : "";
    const artist = shouldShowDetails
      ? (
        displaySource?.attributes?.media_artist ||
        displaySource?.attributes?.media_series_title ||
        displaySource?.attributes?.app_name ||
        ""
      )
      : "";
    const showAlbum = this.config.show_album !== false;
    const album = shouldShowDetails && showAlbum
      ? (displaySource?.attributes?.media_album_name || "")
      : "";
    const hasSearchableArtist = !!(displaySource?.attributes?.media_artist || stateObj?.attributes?.media_artist);
    const searchAlbumTitle = localize("search.search_album") || localize("search.browse_album", { "{album}": album });
    const searchArtistTitle = hasSearchableArtist
      ? localize("search.browse_artist", { "{artist}": artist }) || localize("search.search_artist")
      : "";
    if (this._adaptiveText) {
      this._updateAdaptiveTextScale(true);
    }
    let pos = displaySource?.attributes?.media_position || 0;
    const duration = displaySource?.attributes?.media_duration || 0;

    // Calculate raw backend position
    let rawBackendPos = pos;
    if (isPlaying && displaySource) {
      const updatedAt = displaySource.attributes?.media_position_updated_at
        ? Date.parse(displaySource.attributes.media_position_updated_at)
        : (displaySource.last_changed ? Date.parse(displaySource.last_changed) : Date.now());
      const elapsed = (Date.now() - updatedAt) / 1000;
      rawBackendPos += elapsed;
    }

    // Apply persistent seek simulation if valid
    const currentTrackId = displaySource?.attributes?.media_content_id || displaySource?.attributes?.media_title;
    const now = Date.now();

    if (this._seekAnchor && this._seekAnchor.trackId === currentTrackId) {
      // Calculated simulated position
      let simulatedPos = this._seekAnchor.position;
      if (isPlaying) {
        simulatedPos += (now - this._seekAnchor.timestamp) / 1000;
      }

      // Check for convergence
      const lockedOut = this._seekConvergenceLock && now < this._seekConvergenceLock;
      const diff = Math.abs(rawBackendPos - simulatedPos);

      // If backend is close to simulated pos, we are synced
      if (!lockedOut && diff < 2) {
        // Backend caught up! Clear anchor.
        this._seekAnchor = null;
        this._seekConvergenceLock = null;
        pos = rawBackendPos;
      } else {
        // Use simulated pos
        pos = simulatedPos;
      }
    } else {
      // No anchor or track changed
      this._seekAnchor = null;
      this._seekConvergenceLock = null;
      pos = rawBackendPos;
    }


    const progress = duration ? Math.min(1, pos / duration) : 0;

    // Volume entity determination
    const entity = this._getVolumeEntity(idx);
    const isRemoteVolumeEntity = entity && entity.startsWith && entity.startsWith("remote.");

    // Volume
    const vol = Number(this.currentVolumeStateObj?.attributes.volume_level || 0);
    const showSlider = this._getEffectiveVolumeMode() !== "stepper";

    // Collapse artwork/details on idle if configured and/or always_collapsed
    // If expand on search is enabled and search is open, force expanded state
    let collapsed;
    if (this._collapsedMode === "mini" && this._expandOnSearch && (this._showSearchInSheet)) {
      collapsed = false;
    } else {
      collapsed = this._alwaysCollapsed
        ? true
        : (this._collapseOnIdle ? this._isIdle : false);
    }
    const collapsedExtraSpace = collapsed && this._alwaysCollapsed && hasCustomCardHeight
      ? customCardHeight - collapsedBaselineHeight
      : 0;
    const chipRowReserve = collapsed && showChipsInline ? 48 : 0;
    const actionRowReserve = collapsed && rowActions.length > 0 ? 40 : 0;
    const reservedTopSpace = chipRowReserve + actionRowReserve;

    const activeTopChipReserve = (showChipsInline && !chipsHiddenInline) ? (collapsed ? 48 : 58) : 0;
    const activeActionReserve = (rowActions.length > 0) ? (collapsed ? 40 : 42) : 0;
    const totalTopReserve = activeTopChipReserve + activeActionReserve;
    const effectiveCustomLowerHeight = hasCustomCardHeight ? Math.max(0, customCardHeight - totalTopReserve) : null;

    // Calculate available height for lower content
    const lowerContentAvailableHeight = hasCustomCardHeight
      ? Math.max(100, customCardHeight - reservedTopSpace)
      : (this._collapsedBaselineHeight || 220);

    // Visual artwork size for inline styles — uses 48% of available height
    // as the base, then clamps to a width-safe maximum (see _getMaxCollapsedArtworkWidth).
    let collapsedArtworkSize = Math.round(lowerContentAvailableHeight * 0.48);
    if (this.config.hide_collapsed_artwork === true) {
      collapsedArtworkSize = 0;
    }

    const cardWidth =
      (this._isDualPaneEnabled ? this._getPrimaryCardElement()?.offsetWidth : null) ||
      this.offsetWidth ||
      0;

    // Clamping logic
    if (hasCustomCardHeight && collapsedArtworkSize > 0) {
      if (customCardHeight < 230) {
        collapsedArtworkSize = 0; // Hide if extremely small
      } else {
        const maxSize = this._getMaxCollapsedArtworkWidth(cardWidth);
        collapsedArtworkSize = Math.max(40, Math.min(maxSize, collapsedArtworkSize));
        // If we have decent room, don't go below the classic 102px
        if (customCardHeight >= 320) {
          collapsedArtworkSize = Math.max(102, collapsedArtworkSize);
        }
      }
    } else if (!hasCustomCardHeight && collapsedArtworkSize > 0) {
      collapsedArtworkSize = 102; // Default
    }

    const effectiveExtraSpace = Math.max(-60, collapsedExtraSpace - reservedTopSpace);

    const baseDetailsMinHeight = 48;

    const detailGrowth = effectiveExtraSpace > 0
      ? Math.min(effectiveExtraSpace * 0.45, 96)
      : 0;
    const collapsedDetailsMinHeight = effectiveExtraSpace > 0
      ? Math.round(baseDetailsMinHeight + detailGrowth)
      : (effectiveExtraSpace < -20 ? 36 : baseDetailsMinHeight);
    const detailsScale = this._adaptiveTextTargets?.has("details") ? (this._currentDetailsScale || 1) : 1;
    const detailsMinHeight = Math.round((collapsed ? collapsedDetailsMinHeight : baseDetailsMinHeight) * detailsScale);
    let showCollapsedPlaceholder;
    const expandedHeightBaseline = 350;
    const resolvedCollapsedHeight = collapsed
      ? (hasCustomCardHeight ? customCardHeight : (this._collapsedBaselineHeight || 220))
      : expandedHeightBaseline;
    const meetsPersistentHeight = resolvedCollapsedHeight >= expandedHeightBaseline;
    const shouldShowPersistentControls =
      this.config.hide_menu_player === true || this._shouldSuppressMenuPlayerForDualPane
        ? false
        : (!collapsed || meetsPersistentHeight);

    // Adjust offsets for compact layout
    const isLandscape = this._isLandscapeLayout && !collapsed;
    const isCompact = hasCustomCardHeight && customCardHeight < 280;
    const isCompactVolume =
      hasCustomCardHeight && customCardHeight < 320 && !this._alwaysCollapsed && !isLandscape;
    const shouldHideVolumeControls = hideControlsNow || this._showEntityOptions || isCompactVolume;


    // Use null if idle or no artwork available
    let artworkUrl = null;
    let artworkSizePercentage = null;
    let artworkObjectFit = this._artworkObjectFit;
    let artworkObjectPosition = undefined;
    if (!this._isIdle && !forceIdleImage) {
      // Use the unified entity resolution system for artwork
      const artwork = selectedArt;
      artworkUrl = artwork?.url || null;
      artworkSizePercentage = artwork?.sizePercentage;
      if (artwork?.objectFit) {
        artworkObjectFit = artwork.objectFit;
      }
      if (artwork?.objectPosition) {
        artworkObjectPosition = artwork.objectPosition;
      }

    } else {
      // Even if idle, we apply layout properties from selectedArt, 
      // because _getArtworkUrl correctly finds idle_image overrides for us.
      if (selectedArt?.url) {
        idleImageUrl = selectedArt.url;
      }
      if (selectedArt?.objectFit) {
        artworkObjectFit = selectedArt.objectFit;
      }
      if (selectedArt?.objectPosition) {
        artworkObjectPosition = selectedArt.objectPosition;
      }
      if (selectedArt?.sizePercentage !== undefined) {
        artworkSizePercentage = selectedArt.sizePercentage;
      }
    }

    showCollapsedPlaceholder = collapsed && !artworkUrl && !idleImageUrl && effectiveExtraSpace >= 40;

    // Dominant color extraction for collapsed artwork
    if (collapsed && artworkUrl && artworkUrl !== this._lastArtworkUrl) {
      this._extractDominantColor(artworkUrl).then(color => {
        this._collapsedArtDominantColor = color;
        this.requestUpdate();
      });
      this._lastArtworkUrl = artworkUrl;
    }

    const idleMinHeight = hideControlsNow
      ? (collapsed
          ? (this._collapsedBaselineHeight || 220)
          : (hasCustomCardHeight ? effectiveCustomLowerHeight : 325))
      : null;

    if (!this._isTinyMode) {
      this._lastRenderedCollapsed = collapsed;
      this._lastRenderedHideControls = hideControlsNow;
    }

    const activeArtworkFit = artworkObjectFit || this._artworkObjectFit;
    const isAlternateFit = activeArtworkFit === "scaled-contain-alternate";
    const useInsetArtwork = (activeArtworkFit === "scaled-contain" || isAlternateFit) && !collapsed && !this._alwaysCollapsed;
    const hasSpacerContent =
      (useInsetArtwork && artworkUrl) ||
      (!useInsetArtwork && !artworkUrl && !idleImageUrl);
    // Add top padding to artwork spacer when scaled-contain and chips are not shown inline
    const needsArtworkTopPadding = (activeArtworkFit === "scaled-contain" || isAlternateFit) &&
      (showChipRow === "in_menu" || (hasSingleEntity && showChipRow !== "always"));
    const fitBehavior = this._getBackgroundSizeForFit(activeArtworkFit);
    let backgroundSize = fitBehavior;

    if (artworkSizePercentage) {
      backgroundSize = `${artworkSizePercentage}%`;
    }

    const rawArtworkBgValue = (activeArtworkFit === "no_artwork")
      ? "none"
      : (idleImageUrl || isAlternateFit)
        ? (idleImageUrl ? `url('${idleImageUrl}')` : "none")
        : artworkUrl
          ? `url('${artworkUrl}')`
          : "none";
    const useLandscapeBlurBg =
      isLandscape &&
      !isAlternateFit &&
      activeArtworkFit !== "no_artwork" &&
      this.config.blurred_artwork !== false;
    const landscapeArtUrl = artworkUrl || idleImageUrl;
    const backgroundImageValue = isLandscape
      ? (useLandscapeBlurBg && landscapeArtUrl ? `url('${landscapeArtUrl}')` : "none")
      : rawArtworkBgValue;
    const hasBackgroundImage = backgroundImageValue !== "none";
    const isLandscapePlainBg = isLandscape && !hasCardBg && !hasBackgroundImage;
    const backgroundFilter = isLandscape
      ? (useLandscapeBlurBg && landscapeArtUrl
          ? "blur(20px) brightness(0.62) saturate(1.2)"
          : "none")
      : (artworkUrl && (this.config.blurred_artwork === true || (this.config.blurred_artwork !== false && (collapsed || (useInsetArtwork && activeArtworkFit === "scaled-contain")))))
        ? "blur(18px) brightness(0.7) saturate(1.15)"
        : "none";
    const landscapeArtworkPos =
      (typeof artworkObjectPosition !== "undefined" ? artworkObjectPosition : null) ||
      this.config.artwork_position ||
      "center center";
    let artworkPos = (typeof artworkObjectPosition !== 'undefined' ? artworkObjectPosition : null) || this.config.artwork_position || "top center";
    if (artworkFullBleed) {
      // Offset artwork away from edges to account for the chip row / controls that overlay the artwork
      if (artworkPos === "top center" || artworkPos === "center top") artworkPos = "center 50px";
      else if (artworkPos === "bottom center" || artworkPos === "center bottom") artworkPos = "center calc(100% - 50px)";
    }

    const sharedBackgroundStyle = [
      `background-image: ${backgroundImageValue}`,
      `background-size: ${(useInsetArtwork || (isLandscape && useLandscapeBlurBg)) ? "cover" : backgroundSize}`,
      `background-position: ${artworkPos}`,
      "background-repeat: no-repeat",
      `filter: ${backgroundFilter}`
    ].join('; ');

    const bgFit = this.config.background_fit || "cover";
    const bgPosition = this.config.background_position || "center center";
    const bgSize = this._getBackgroundSizeForFit(bgFit);
    const cardBgStyle = cardBackgroundImageUrl ? [
      `background-image: url('${cardBackgroundImageUrl}')`,
      `background-size: ${bgSize}`,
      `background-position: ${bgPosition}`,
      "background-repeat: no-repeat"
    ].join('; ') : (isDirectColorOrGradient ? [
      trimmedBgInput.startsWith("linear-gradient") || trimmedBgInput.startsWith("radial-gradient")
        ? `background-image: ${trimmedBgInput}`
        : `background-color: ${trimmedBgInput}`,
      "background-repeat: no-repeat"
    ].join('; ') : '');



    const backgroundFade = this._getBackgroundFade();
    if (this._isTinyMode) {
      return this._wrapWithDualPane(
        this._renderTinyCard({
          customCardHeight,
          hasCustomCardHeight,
          backgroundFade,
          hasFontColor,
          cardFontColor,
          activeArtworkFit,
          hasCardBg,
          cardBgStyle,
          isDirectColorOrGradient,
          artworkUrl,
          idleImageUrl,
          sharedBackgroundStyle,
          shouldDimIdle,
          playbackStateObj,
          isPlaying,
          shouldShowDetails,
          title,
          artist,
          showAlbum,
          album,
          activeChipName,
          currentHiddenControls,
          progress,
          duration,
          hasMultipleEntities,
          tapAction,
        })
      );
    }

    const isVolumeHiddenByConfig =
      hideControlsNow ||
      this._getEffectiveVolumeMode() === "hidden" ||
      isCompactVolume ||
      (hasCustomCardHeight && customCardHeight < 260 && collapsed);

    const isVolumeHidden =
      shouldHideVolumeControls ||
      isVolumeHiddenByConfig;

    const hasRightPlaceholder = this._controlLayout === "modern";
    const hasLeadingControl = leadingVolumeControl !== nothing && leadingVolumeControl !== undefined && leadingVolumeControl !== null;
    const hasMuteAction = muteSlotTemplate !== nothing && muteSlotTemplate !== undefined && muteSlotTemplate !== null;

    const volumeRowWillCollapse = isVolumeHiddenByConfig && !hasLeadingControl && !hasRightPlaceholder && !hasMuteAction;

    const detailsHasAdaptiveText = !!this._adaptiveTextTargets?.has("details");
    this._lastSpacerRendered = !!(showCollapsedPlaceholder || (!collapsed && (!detailsHasAdaptiveText || hasSpacerContent)));
    this._lastVolumeRendered = !volumeRowWillCollapse;

    const lowerControlsH = this._lowerControlsHeight || (
      72 + // average unscaled details height
      (!this._alternateProgressBar ? 24 : 0) +
      (hideControlsNow ? 0 : 56) +
      (volumeRowWillCollapse ? 0 : 56)
    );
    const lyricsBottomOffset = lowerControlsH;
    const lyricsFade = backgroundFade;
    const lyricsBlurPx = lyricsFade === 0 ? 0 : Math.min(5, Number(((lyricsFade / 80) * 5).toFixed(1)));
    const lyricsBackdropFilter = lyricsBlurPx === 0 ? "none" : `blur(${lyricsBlurPx}px)`;

    const shouldAdaptMenuIconColor =
      this._artworkGradientDisabled ||
      isLandscapePlainBg ||
      (this._isIdle && !hasBackgroundImage && !artworkUrl && !idleImageUrl);
    const menuIconStyle = shouldAdaptMenuIconColor ? 'color: var(--yamp-icon-color, var(--primary-text, #444));' : '';

    const renderLyricsView = (topOffset, bottomOffset) => html`
      <yamp-lyrics-view
        data-match-theme="${String(this.config.match_theme === true)}"
        data-artwork-fit="${activeArtworkFit}"
        data-playing="${String(this._isCurrentEntityPlaying())}"
        .hass=${this.hass}
        .lyrics=${this._lyricsController.lyrics}
        .position=${pos}
        .loading=${this._lyricsController.loading}
        .error=${this._lyricsController.error}
        .playing=${this._isCurrentEntityPlaying()}
        .activeThemeColor=${this.config.match_theme === true ? "var(--custom-accent, var(--state-media_player-active-color, var(--primary-color, #ffffff)))" : "var(--custom-accent, #ffffff)"}
        .mode=${this._isCurrentlyPlayingRadio() ? 'text' : (this.config.lyrics_mode || 'default')}
        .preRoll=${this.config.lyrics_pre_roll ?? 0}
        @pointerdown=${this._onTapAreaPointerDown}
        @pointermove=${this._onTapAreaPointerMove}
        @pointerup=${this._onTapAreaPointerUp}
        @pointercancel=${this._onTapAreaPointerCancel}
        style="${[
          `--yamp-lyrics-top-offset: ${topOffset}px`,
          `--yamp-lyrics-bottom-offset: ${bottomOffset}px`,
          `--yamp-background-fade: ${backgroundFade}%`,
          `--yamp-lyrics-fade: ${lyricsFade}%`,
          `--yamp-lyrics-backdrop-filter: ${lyricsBackdropFilter}`,
          this._getGestureStyles()
        ].filter(Boolean).join('; ')}"
      ></yamp-lyrics-view>
    `;

    const detailsBlock = this.config.details_alignment !== 'none' ? html`
      <div class="details" 
        @pointerdown=${this._onIdleTapAreaPointerDown}
        @pointermove=${this._onIdleTapAreaPointerMove}
        @pointerup=${this._onIdleTapAreaPointerUp}
        @pointercancel=${this._onIdleTapAreaPointerCancel}
        style="${isCompact && collapsed ? 'margin-top: -12px; padding-bottom: 2px; min-height: 0; gap: 1px;' : ''} ${(() => {
          const detailStyleParts = [];
          if (this._showEntityOptions) {
            detailStyleParts.push('opacity:0');
            detailStyleParts.push('pointer-events:none');
          }
          detailStyleParts.push(`min-height:${detailsMinHeight}px`);
          if (!shouldShowDetails) detailStyleParts.push('opacity:0');
          if (!isLandscape && !this._lastSpacerRendered) {
            if (!this._lyricsActive) {
              detailStyleParts.push('flex: 1');
            } else {
              detailStyleParts.push('margin-top: auto');
            }
            detailStyleParts.push('justify-content: flex-end');
          }
          const gestureStyles = this._getGestureStyles(this._isIdle);
          if (gestureStyles && !this._showEntityOptions) {
            detailStyleParts.push(gestureStyles);
          }
          return detailStyleParts.join(';');
        })()}">
        ${this._showMediaTitleOptions ? (() => {
          const similarStatus = this._similarTracksStatus;
          const similarIcon =
            similarStatus === "loading"
              ? "mdi:loading"
              : similarStatus === "success"
                ? "mdi:check"
                : "mdi:radio";
          const similarIconClass = similarStatus === "loading" ? "spin" : "";
          const similarLabel =
            similarStatus === "loading"
              ? localize("search.similar_loading") || "Finding similar songs..."
              : similarStatus === "success"
                ? localize("search.similar_queued") || "Queued similar songs"
                : localize("search.play_similar");
          return html`
          <div class="title track-options-row" style="display: flex; gap: 16px; align-items: center; cursor: pointer;">
            ${this._massQueueAvailable ? html`
              <div class="track-options-btn" @click=${(e) => { e.stopPropagation(); this._handleAddCurrentToPlaylist(); }} title="${localize('search.labels.add_to_playlist')}">
                <ha-icon icon="mdi:playlist-plus"></ha-icon>
                <span>${localize('search.add_to_playlist')}</span>
              </div>
            ` : nothing}
            <div
              class="track-options-btn"
              @click=${(e) => {
                e.stopPropagation();
                if (this._similarTracksStatus === "loading") return;
                this._handlePlaySimilar();
              }}
              title="${similarLabel}"
            >
              <ha-icon icon="${similarIcon}" class="${similarIconClass}"></ha-icon>
              <span>${similarLabel}</span>
            </div>
            <div
              class="track-options-btn track-options-close"
              @click=${(e) => {
                e.stopPropagation();
                this._showMediaTitleOptions = false;
                this._searchController?.clearSimilarStatus?.();
                this._similarTracksStatus = null;
              }}
              title="${localize('common.close')}"
            >
              <ha-icon icon="mdi:close"></ha-icon>
            </div>
          </div>
        `;
        })() : (() => {
          const canHoldTitle = shouldShowDetails && !!title && this._canUseVolumeHold(false, true);
          const titleHoldHandlers = canHoldTitle ? this._volumeHoldController : null;
          return html`
            <div
              class="title track-options-title ${titleHoldHandlers ? "track-title-holdable" : ""}"
              @pointerdown=${(e) => {
                if (titleHoldHandlers) {
                  e.stopPropagation();
                  titleHoldHandlers.onPointerDown(e);
                }
              }}
              @pointermove=${titleHoldHandlers?.onPointerMove}
              @pointerup=${(e) => {
                if (titleHoldHandlers) {
                  e.stopPropagation();
                  titleHoldHandlers.onPointerUp(e);
                }
              }}
              @pointercancel=${titleHoldHandlers?.onPointerCancel}
              @lostpointercapture=${titleHoldHandlers?.onLostPointerCapture}
              @contextmenu=${titleHoldHandlers?.onContextMenu}
              @click=${(e) => {
                if (titleHoldHandlers) {
                  titleHoldHandlers.clickCapture.handleEvent(e);
                  if (e.defaultPrevented) return;
                }
                if (!this._suppressMarqueeClick && shouldShowDetails && title) {
                  e.stopPropagation();
                  this._showMediaTitleOptions = true;
                }
              }}
              style="${shouldShowDetails && title ? "cursor: pointer;" : ""}"
              title="${shouldShowDetails && title ? localize("search.show_track_options") : ""}"
            >
              <span class="marquee-inner">${shouldShowDetails && title ? title : html`&nbsp;`}</span>
            </div>
          `;
        })()}
        <div class="artist">
          <span class="marquee-inner">${shouldShowDetails ? (
            artist && album ? html`
              <span
                class="artist-name ${hasSearchableArtist ? "clickable-artist" : ""}"
                @click=${(e) => {
                  if (this._suppressMarqueeClick) return;
                  if (hasSearchableArtist) {
                    e.stopPropagation();
                    this._searchArtistFromNowPlaying();
                  }
                }}
                title=${searchArtistTitle}
              >${artist}</span><span class="artist-album-separator"> - </span><span
                class="album-name clickable-album"
                @click=${(e) => {
                  if (this._suppressMarqueeClick) return;
                  e.stopPropagation();
                  this._searchAlbumFromNowPlaying();
                }}
                title=${searchAlbumTitle}
              >${album}</span>
            ` : artist ? html`
              <span
                class="artist-name ${hasSearchableArtist ? "clickable-artist" : ""}"
                @click=${(e) => {
                  if (this._suppressMarqueeClick) return;
                  if (hasSearchableArtist) {
                    e.stopPropagation();
                    this._searchArtistFromNowPlaying();
                  }
                }}
                title=${searchArtistTitle}
              >${artist}</span>
            ` : album ? html`
              <span
                class="album-name clickable-album"
                @click=${(e) => {
                  if (this._suppressMarqueeClick) return;
                  e.stopPropagation();
                  this._searchAlbumFromNowPlaying();
                }}
                title=${searchAlbumTitle}
              >${album}</span>
            ` : html`&nbsp;`
          ) : html`&nbsp;`}</span>
        </div>
      </div>
    ` : nothing;

    const standardProgressBlock = (!collapsed && !this._alternateProgressBar)
      ? (isPlaying && duration
        ? renderProgressBar({
          progress,
          seekEnabled: true,
          onSeek: (e) => this._onProgressBarClick(e),
          collapsed: false,
          style: this._showEntityOptions ? "visibility:hidden; opacity:0" : "",
          displayTimestamps: this._displayTimestamps,
          currentTime: pos,
          duration: duration,
          customHeight: this.config.progress_bar_height ?? DEFAULT_PROGRESS_BAR_HEIGHT
        })
        : renderProgressBar({
          progress: 0,
          seekEnabled: false,
          collapsed: false,
          style: "visibility:hidden; opacity:0",
          displayTimestamps: this._displayTimestamps,
          currentTime: 0,
          duration: 0,
          customHeight: this.config.progress_bar_height ?? DEFAULT_PROGRESS_BAR_HEIGHT
        })
      )
      : nothing;

    const alternateProgressBlock = (collapsed || this._alternateProgressBar)
      ? (isPlaying && duration
        ? renderProgressBar({
          progress,
          collapsed: true,
          style: this._showEntityOptions ? "visibility:hidden; opacity:0" : "",
          customHeight: this.config.progress_bar_height ?? DEFAULT_PROGRESS_BAR_HEIGHT
        })
        : renderProgressBar({
          progress: 0,
          collapsed: true,
          style: "visibility:hidden; opacity:0",
          customHeight: this.config.progress_bar_height ?? DEFAULT_PROGRESS_BAR_HEIGHT
        })
      )
      : nothing;

    const controlsBlock = html`
      <div style="${hideControlsNow || this._showEntityOptions ? 'visibility:hidden; opacity:0; pointer-events:none;' : ''}">
        ${renderControlsRow({
          stateObj: playbackStateObj,
          showStop: this._shouldShowStopButton(playbackStateObj),
          showSkip: this._isPodcastOrAudiobookPlaying(playbackStateObj) && this._canSkipPlayback(playbackStateObj),
          shuffleActive,
          repeatActive,
          onControlClick: (action) => this._onControlClick(action),
          supportsFeature: (state, feature) => this._supportsFeature(state, feature),
          showFavorite: showFavoriteButton,
          favoriteActive,
          hiddenControls: currentHiddenControls,
          adaptiveControls: this._adaptiveControls,
          controlLayout: this._controlLayout,
          swapPauseForStop: this._controlLayout === "modern" && this._swapPauseForStop,
          lockScreenState: this._isMediaSessionEnabled ? this._mediaSessionManager?.lockScreenState : null,
        })}
      </div>
    `;

    const volumeBlock = renderVolumeRow({
      isRemoteVolumeEntity,
      showSlider,
      vol: this._volumeHoldController?.active ? this._volumeHoldController.value : vol,
      isDragging: this._volumeDraggingEntity === 'main',
      dragVol: this._dragVolume,
      holdHandlers: this._canUseVolumeHold() ? this._volumeHoldController : null,
      isMuted: this.currentVolumeStateObj?.attributes?.is_volume_muted ?? false,
      supportsMute: this.currentVolumeStateObj ? this._supportsFeature(this.currentVolumeStateObj, SUPPORT_VOLUME_MUTE) : false,
      onVolumeDragStart: (e) => this._onVolumeDragStart(e),
      onVolumeDragEnd: (e) => this._onVolumeDragEnd(e),
      onVolumeInput: (e) => this._onVolumeInput(e),
      onVolumeChange: (e) => this._onVolumeChange(e),
      onVolumeStep: (dir) => this._onVolumeStep(dir),
      onMuteToggle: () => this._onMuteToggle(),
      leadingControlTemplate: shouldHideVolumeControls ? (leadingVolumeControl !== nothing ? html`<div style="visibility:hidden; opacity:0; pointer-events:none;">${leadingVolumeControl}</div>` : nothing) : leadingVolumeControl,
      reserveLeadingControlSpace: this._controlLayout === "modern",
      showRightPlaceholder: this._controlLayout === "modern",
      rightSlotTemplate: shouldHideVolumeControls ? (rightSlotTemplate !== nothing ? html`<div style="visibility:hidden; opacity:0; pointer-events:none;">${rightSlotTemplate}</div>` : nothing) : rightSlotTemplate,
      muteSlotTemplate: shouldHideVolumeControls ? (muteSlotTemplate !== nothing ? html`<div style="visibility:hidden; opacity:0; pointer-events:none;">${muteSlotTemplate}</div>` : nothing) : muteSlotTemplate,
      hideVolume: isVolumeHidden,
      collapseRow: volumeRowWillCollapse,
      moreInfoMenu: (!this._showEntityOptions && !volumeRowWillCollapse) ? html`
        <div class="more-info-menu">
          <button class="volume-icon-btn more-info-btn" @click=${async () => await this._openEntityOptions()}>
            <ha-icon class="more-info-icon" style="${menuIconStyle}" .icon=${"mdi:menu"}></ha-icon>
          </button>
        </div>
      ` : nothing,
    });

    const collapsedMoreInfoBlock = (volumeRowWillCollapse && !this._showEntityOptions) ? html`
      <div class="more-info-menu volume-collapsed">
        <button class="volume-icon-btn more-info-btn" @click=${async () => await this._openEntityOptions()}>
          <ha-icon class="more-info-icon" style="${menuIconStyle}" .icon=${"mdi:menu"}></ha-icon>
        </button>
      </div>
    ` : nothing;

    const bottomDynamicLabelBlock = this._renderBottomDynamicLabel({
      showChipsInMenu,
      activeChipName,
    });

    const landscapeImgFit =
      activeArtworkFit === "contain" ||
      activeArtworkFit === "scale-down" ||
      activeArtworkFit === "scaled-contain" ||
      activeArtworkFit === "scaled-contain-alternate"
        ? "contain"
        : activeArtworkFit === "fill"
          ? "fill"
          : activeArtworkFit === "none"
            ? "none"
            : "cover";

    const landscapePlaceholderColor = isLandscapePlainBg
      ? "color: var(--custom-accent, var(--primary-text, #ff9800));"
      : (this.config.match_theme === true ? "color:#fff;" : "color: var(--custom-accent, #ff9800);");

    return this._wrapWithDualPane(html`
        <ha-card class="yamp-card" 
          style=${[
            (hasCustomCardHeight && (!collapsed || this._alwaysCollapsed)) ? `height:${customCardHeight}px;` : null,
            `--yamp-background-fade: ${backgroundFade}%`
          ].filter(Boolean).join('; ') || nothing}>
          <div
            data-match-theme="${String(this.config.match_theme === true)}"
            data-has-font-color="${String(hasFontColor)}"
            data-artwork-fit="${activeArtworkFit}"
            data-card-layout="${isLandscape ? "landscape" : "standard"}"
            data-landscape-plain-bg="${String(isLandscapePlainBg)}"
            data-has-background-image="${String(hasCardBg)}"
            data-lyrics-active="${String(this._lyricsActive === true)}"
            data-options-active="${String(this._showEntityOptions === true)}"
            style=${[
              (hasCustomCardHeight && (!collapsed || this._alwaysCollapsed)) ? `height:${customCardHeight}px;` : null,
              `--yamp-background-fade: ${backgroundFade}%`,
              `--yamp-overlay-bg: color-mix(in srgb, var(--yamp-overlay-base, #000) ${backgroundFade}%, transparent)`,
              this._lyricsActive ? `--yamp-lyrics-fade: ${lyricsFade}%; --yamp-lyrics-backdrop-filter: ${lyricsBackdropFilter}` : null,
              hasFontColor ? buildFontColorCssVars(cardFontColor) : null
            ].filter(Boolean).join('; ') || nothing}
            class=${classMap({
      "yamp-card-inner": true,
      "compact-collapsed": isCompact && collapsed,
      "dim-idle": shouldDimIdle,
      "no-chip-dim": this.config.dim_chips_on_idle === false,
      "collapsed": collapsed,
      "landscape": isLandscape
    })}
          >
            ${hasCardBg ? html`
              <div class="card-background-image-layer" style="${cardBgStyle}"></div>
              ${!this._artworkGradientDisabled && !isDirectColorOrGradient && !this._showEntityOptions ? html`<div class="card-background-image-overlay"></div>` : nothing}
            ` : nothing}
            ${artworkFullBleed && hasBackgroundImage ? html`
              <div class="full-bleed-artwork-bg" style="${sharedBackgroundStyle}"></div>
              ${!isLandscape && !this._artworkGradientDisabled && !(dimIdleFrame || this._isIdle || this._lyricsActive || this._showEntityOptions) ? html`<div class="full-bleed-artwork-fade"></div>` : nothing}
            ` : nothing}
            ${(!isLandscape && !useInsetArtwork && !artworkUrl && !idleImageUrl && !hasCardBg) ? html`
              <div class="media-artwork-placeholder"
                @pointerdown=${this._onTapAreaPointerDown}
                @pointermove=${this._onTapAreaPointerMove}
                @pointerup=${this._onTapAreaPointerUp}
                @pointercancel=${this._onTapAreaPointerCancel}
                style="${this._getGestureStyles()}"
              >
                <svg
                  viewBox="0 0 184 184"
                  style="${this.config.match_theme === true ? 'color:#fff;' : 'color: var(--custom-accent, #ff9800);'}"
                  xmlns="http://www.w3.org/2000/svg">
                  <rect x="36" y="86" width="22" height="62" rx="8" fill="currentColor"></rect>
                  <rect x="68" y="58" width="22" height="90" rx="8" fill="currentColor"></rect>
                  <rect x="100" y="34" width="22" height="114" rx="8" fill="currentColor"></rect>
                  <rect x="132" y="74" width="22" height="74" rx="8" fill="currentColor"></rect>
                </svg>
              </div>
            ` : nothing}
            ${(!isLandscape && this._lyricsActive && !this._isIdle) ? renderLyricsView(showChipsInline ? 48 : 0, lyricsBottomOffset) : nothing}
            ${chipsHiddenInline
        ? html`${this._renderInlineActionRow(rowActions)}${this._renderInlineChipRow(showChipsInline, chipsHiddenInline)}`
        : html`${this._renderInlineChipRow(showChipsInline, chipsHiddenInline)}${this._renderInlineActionRow(rowActions)}`}
            ${this._volumeOverlayActive ? html`
              <div class="volume-overlay" @click=${() => this._dismissVolumeOverlay()}>
                <ha-icon icon=${this._getVolumeOverlayIcon()}></ha-icon>
                <span class="volume-overlay-text">${this._volumeOverlayValue}%</span>
              </div>
            ` : nothing}
            ${(this._volumeHoldController?.active || this._volumeHoldController?.releasing) ? (() => {
              const pct = Math.round(this._volumeHoldController.value * 100);
              const muted = this.currentVolumeStateObj?.attributes?.is_volume_muted === true;
              return html`
                <div
                  class="volume-overlay volume-hold-overlay ${this._volumeHoldController.releasing ? "releasing" : ""}"
                  style="--yamp-volume-hold-level: ${pct}%"
                >
                  <div class="volume-hold-fill"></div>
                  <ha-icon icon=${getVolumeIconForPercent(pct, muted)}></ha-icon>
                  <span class="volume-overlay-text">${pct}%</span>
                </div>`;
            })() : nothing}
            <div class="card-lower-content-container" style="${idleMinHeight ? `min-height:${idleMinHeight}px;` : ''}">
              <div class="card-lower-content-bg"
                style="${(() => {
        const styles = [];
        if (!(artworkFullBleed && hasBackgroundImage)) {
          styles.push(sharedBackgroundStyle);
        } else {
          styles.push('background-image: none', 'filter: none');
        }
        styles.push(`min-height: ${collapsed
          ? (hideControlsNow ? `${this._collapsedBaselineHeight || 220}px` : '0px')
          : (hasCustomCardHeight ? `${effectiveCustomLowerHeight}px` : (isLandscape ? '220px' : '350px'))}`);
        styles.push('transition: min-height 0.4s cubic-bezier(0.6,0,0.4,1), background 0.4s');
        return styles.join('; ');
      })()}"
              ></div>
              ${!isLandscape && !this._artworkGradientDisabled && !(dimIdleFrame || this._isIdle || this._lyricsActive || this._showEntityOptions || (!artworkUrl && hasCardBg)) && (!useInsetArtwork || activeArtworkFit === "scaled-contain") ? html`<div class="card-lower-fade" style="--yamp-lyrics-bottom-offset: ${lyricsBottomOffset}px;"></div>` : nothing}
              <div class="card-lower-content${collapsed ? ' collapsed transitioning' : ' transitioning'}${collapsed && artworkUrl && collapsedArtworkSize > 0 ? ' has-artwork' : ''}${isLandscape ? ' landscape' : ''}" style="${(() => {
        if (!hideControlsNow) return '';
        return collapsed
          ? `min-height: ${this._collapsedBaselineHeight || 220}px;`
          : `min-height: ${hasCustomCardHeight ? `${effectiveCustomLowerHeight}px` : `${this._lastNonLyricsLowerContentHeight || (isLandscape ? 220 : 350)}px`};`;
      })()}">
                ${isLandscape ? html`
                  ${(activeArtworkFit !== "no_artwork" || (this._lyricsActive && !this._isIdle)) ? html`
                    <div
                      class="landscape-artwork-pane"
                      @pointerdown=${!this._lyricsActive ? this._onTapAreaPointerDown : nothing}
                      @pointermove=${!this._lyricsActive ? this._onTapAreaPointerMove : nothing}
                      @pointerup=${!this._lyricsActive ? this._onTapAreaPointerUp : nothing}
                      @pointercancel=${!this._lyricsActive ? this._onTapAreaPointerCancel : nothing}
                      style="${this._getGestureStyles(!this._lyricsActive)}"
                    >
                      <div class="landscape-artwork-frame">
                        ${(landscapeArtUrl && isValidArtworkUrl(landscapeArtUrl) && activeArtworkFit !== "no_artwork") ? html`
                          <img
                            class="landscape-artwork"
                            src="${landscapeArtUrl}"
                            style="object-fit: ${landscapeImgFit}; object-position: ${landscapeArtworkPos};"
                            onload="this.style.display='block'"
                            onerror="this.style.display='none'"
                          />
                        ` : html`
                          <div class="landscape-artwork-placeholder">
                            <svg
                              viewBox="0 0 184 184"
                              style="${landscapePlaceholderColor}"
                              xmlns="http://www.w3.org/2000/svg">
                              <rect x="36" y="86" width="22" height="62" rx="8" fill="currentColor"></rect>
                              <rect x="68" y="58" width="22" height="90" rx="8" fill="currentColor"></rect>
                              <rect x="100" y="34" width="22" height="114" rx="8" fill="currentColor"></rect>
                              <rect x="132" y="74" width="22" height="74" rx="8" fill="currentColor"></rect>
                            </svg>
                          </div>
                        `}
                      </div>
                      ${(this._lyricsActive && !this._isIdle) ? renderLyricsView(0, 0) : nothing}
                    </div>
                  ` : nothing}
                  <div class="landscape-controls-pane">
                    ${detailsBlock}
                    ${standardProgressBlock}
                    ${controlsBlock}
                    ${volumeBlock}
                    ${collapsedMoreInfoBlock}
                    ${bottomDynamicLabelBlock}
                  </div>
                  ${alternateProgressBlock}
                ` : html`
                  ${collapsed && artworkUrl && collapsedArtworkSize > 0 && isValidArtworkUrl(artworkUrl) ? html`
                    <div
                      class="collapsed-artwork-container"
                      @pointerdown=${this._onTapAreaPointerDown}
                      @pointermove=${this._onTapAreaPointerMove}
                      @pointerup=${this._onTapAreaPointerUp}
                      @pointercancel=${this._onTapAreaPointerCancel}
                      style="${[
            `background: linear-gradient(120deg, ${this._collapsedArtDominantColor}bb 60%, transparent 100%)`,
            collapsedExtraSpace > 0 ? `width:${Math.round(collapsedArtworkSize + 8)}px` : '',
            isCompact && collapsed ? 'top: -2px; height: auto !important; overflow: visible !important;' : '',
            this._getGestureStyles()
          ].filter(Boolean).join('; ')}"
                    >
                      <img
                        class="collapsed-artwork"
                        src="${artworkUrl}" 
                        style="${[
            this._getCollapsedArtworkStyle(),
            collapsedExtraSpace > 0 ? `width:${Math.round(collapsedArtworkSize)}px; height:${Math.round(collapsedArtworkSize)}px;` : ''
          ].filter(Boolean).join(' ')}" 
                        onload="this.style.display='block'"
                        onerror="this.style.display='none'" />
                    </div>
                  ` : nothing}
                  ${this._lastSpacerRendered ? html`
                    <div class="card-artwork-spacer${showCollapsedPlaceholder ? ' show-placeholder' : ''}"
                      @pointerdown=${!this._lyricsActive ? this._onTapAreaPointerDown : nothing}
                      @pointermove=${!this._lyricsActive ? this._onTapAreaPointerMove : nothing}
                      @pointerup=${!this._lyricsActive ? this._onTapAreaPointerUp : nothing}
                      @pointercancel=${!this._lyricsActive ? this._onTapAreaPointerCancel : nothing}
                      style="${[
                        this._lyricsActive ? 'pointer-events: none;' : '',
                        this._getGestureStyles(!this._lyricsActive)
                      ].filter(Boolean).join('; ')}"
                    >
                      ${useInsetArtwork && artworkUrl ? html`
                        <div style="position: absolute; ${needsArtworkTopPadding ? 'top: 20px; right: 0; bottom: 0; left: 0;' : 'inset: 0;'} display: flex; align-items: center; justify-content: center; pointer-events: none; box-sizing: border-box; padding: 0 5px;">
                          <img 
                            class="inset-artwork"
                            src="${artworkUrl}" 
                            style="max-width: 100%; max-height: 100%; object-fit: contain; pointer-events: none;" 
                            onload="this.style.display='block'"
                            onerror="this.style.display='none'"
                          />
                        </div>
                      ` : nothing}
                    </div>
                  ` : nothing}
                  ${detailsBlock}
                  ${standardProgressBlock}
                  ${alternateProgressBlock}
                  ${controlsBlock}
                  ${volumeBlock}
                  ${collapsedMoreInfoBlock}
                  ${bottomDynamicLabelBlock}
                `}
              </div>
            </div>


      ${this._showEntityOptions ? this._renderOptionsOverlay({
        showChipsInMenu,
        reserveChipSpaceInMenu,
        effectivePinHeaders,
        sourceList,
        soundModeList,
        currentSoundMode,
        menuOnlyActions,
        showSearchHeaders,
        sourceLetters,
        availableSourceFirstLetters,
        shouldShowPersistentControls,
        persistentArt,
        selectedArt,
        backgroundFade,
      }) : nothing}
          ${this._searchActiveOptionsItem ? renderSearchOptionsOverlay({
        item: this._searchActiveOptionsItem,
        onClose: () => {
          this._searchActiveOptionsItem = null;
          this.requestUpdate();
        },
        onPlayOption: (item, mode) => this._performSearchOptionAction(item, mode),
        massQueueAvailable: this._massQueueAvailable,
        backgroundFade,
      }) : nothing
      }
          </div>
    </ha-card>
  `);
  }

  /**
   * Determine the content and type of the consolidated bottom dynamic label.
   * Priority:
   * 1. Queue re-ordering progress (transient operational progress)
   * 2. Finding lyrics status (transient fetch status)
   * 3. Active entity label (default persistent label when chips are in menu)
   *
   * @param {Object} options
   * @param {boolean} options.showChipsInMenu
   * @param {string} [options.activeChipName]
   * @returns {{ text: string, type: string } | null}
   */
  _getBottomDynamicLabel({ showChipsInMenu, activeChipName }) {
    if (this._showEntityOptions) {
      return null;
    }

    const showQueueOps =
      !this.config.hide_reorder_progress &&
      !this.config.hide_menu_player &&
      this._queueOpsTotal > 0;

    if (showQueueOps) {
      return {
        text: `Re-ordering ${this._queueOpsCompleted} / ${this._queueOpsTotal}`,
        type: "queue-progress",
      };
    }

    const showLyricsFinding =
      this._lyricsActive &&
      !this._isIdle &&
      this._fetchingLyrics;

    if (showLyricsFinding) {
      return {
        text: localize("lyrics.finding") || "Finding Lyrics...",
        type: "lyrics-finding",
      };
    }

    const chipsSuppressedByDualPane =
      this._dualPaneCompanionCardType === "group_players" &&
      this._explicitShowChipRow !== "always" &&
      (this.entityObjs?.length || 0) > 1;

    const showEntityLabel =
      (showChipsInMenu || chipsSuppressedByDualPane) &&
      !this._hideActiveEntityLabel &&
      !(this._hideActiveEntityLabelOnIdle && this._isIdle) &&
      Boolean(activeChipName);

    if (showEntityLabel) {
      return {
        text: activeChipName,
        type: "entity",
      };
    }

    return null;
  }

  /**
   * Render the consolidated bottom dynamic label.
   *
   * @param {Object} options
   * @param {boolean} options.showChipsInMenu
   * @param {string} [options.activeChipName]
   * @returns {import("lit").TemplateResult | typeof nothing}
   */
  _renderBottomDynamicLabel(options) {
    const labelInfo = this._getBottomDynamicLabel(options);
    if (!labelInfo) {
      return nothing;
    }

    return html`
      <div
        class="in-menu-active-label bottom-dynamic-label"
        data-label-type="${labelInfo.type}"
      >
        ${labelInfo.text}
      </div>
    `;
  }

  _getCardHeightMetrics(config) {
    const customCardHeightInput = this._cardHeight;
    const customCardHeight = typeof customCardHeightInput === "string"
      ? parseFloat(customCardHeightInput)
      : Number(customCardHeightInput);
    const isValidCardHeightNumber = typeof customCardHeight === "number" && Number.isFinite(customCardHeight) && customCardHeight > 0;
    const hasCustomCardHeight = !this._isFullScreen && !this._isDualPaneSecondary && isValidCardHeightNumber;
    return { customCardHeight, hasCustomCardHeight };
  }

  _wrapWithDualPane(primaryContent) {
    if (!this._isDualPaneEnabled) {
      return primaryContent;
    }
    const secondaryConfig = this._getSecondaryPaneConfig();
    if (!secondaryConfig) {
      return primaryContent;
    }
    const resolved = this._dualPaneResolved;
    const mainWidth = resolved.mainWidth ?? DEFAULT_DUAL_PANE_MAIN_WIDTH;
    const secondaryWidth = Math.round((100 - mainWidth) * 100) / 100;
    const containerStyle =
      mainWidth !== DEFAULT_DUAL_PANE_MAIN_WIDTH
        ? `--yamp-dual-pane-primary-fr: ${mainWidth}fr; --yamp-dual-pane-secondary-fr: ${secondaryWidth}fr;`
        : nothing;
    return html`
      <ha-card class="yamp-dual-pane-shell">
        <div class="yamp-dual-pane-container" style=${containerStyle}>
          <div class="yamp-dual-pane-primary">
            ${primaryContent}
          </div>
          <div class="yamp-dual-pane-secondary">
            <yet-another-media-player
              dual-pane-secondary
              .isDualPaneSecondary=${true}
              .hass=${this.hass}
              .dualPaneHost=${this}
              .dualPaneConfig=${secondaryConfig}
              .dualPaneSelectedIndex=${this._selectedIndex}
              .dualPanePinnedIndex=${this._pinnedIndex}
              .dualPaneSessionEntities=${this._sessionEntities}
              .dualPaneAutoEntities=${this._autoEntities}
            ></yet-another-media-player>
          </div>
        </div>
      </ha-card>
    `;
  }

  _renderTinyCard(params) {
    return renderTinyCard({
      ...params,
      config: this.config,
      artworkGradientDisabled: this._artworkGradientDisabled,
      isIdle: this._isIdle,
      controlLayout: this._controlLayout,
      swapPauseForStop: this._swapPauseForStop,
      tinyChipOverlayOpen: this._tinyChipOverlayOpen,
      supportsFeature: (stateObj, feature) => this._supportsFeature(stateObj, feature),
      chipRowProps: this._tinyChipOverlayOpen && params.hasMultipleEntities ? this._getChipRowProps() : null,
      volumeOverlayActive: this._volumeOverlayActive,
      volumeOverlayIcon: this._volumeOverlayActive ? this._getVolumeOverlayIcon() : "",
      volumeOverlayValue: this._volumeOverlayValue,
      dismissVolumeOverlay: () => this._dismissVolumeOverlay(),
      volumeHoldController: this._volumeHoldController,
      volumeHoldHandlers: this._canUseVolumeHold(false, false, true)
        ? this._volumeHoldController
        : null,
      currentVolumeStateObj: this.currentVolumeStateObj,
      gestureHandlers: {
        onPointerDown: this._onTapAreaPointerDown,
        onPointerMove: this._onTapAreaPointerMove,
        onPointerUp: this._onTapAreaPointerUp,
        onPointerCancel: this._onTapAreaPointerCancel,
      },
      gestureStyles: this._getGestureStyles(),
      onToggleChipOverlay: () => this._toggleTinyChipOverlay(),
      onCloseChipOverlay: () => this._closeTinyChipOverlay(),
      onControlClick: (action) => this._onControlClick(action),
    });
  }

  /**
   * Compute the maximum allowed collapsed artwork width based on the card's
   * rendered width. The 220px clearance reserves horizontal space for the
   * details/controls to the left of the artwork. The absolute cap of 160px
   * prevents artwork from dominating the card, and 64px is the minimum so
   * artwork remains recognisable even on narrow cards.
   */
  _getMaxCollapsedArtworkWidth(cardWidth) {
    return this._artworkController.getMaxCollapsedArtworkWidth(cardWidth);
  }

  _setHostDataAttributes(host, config, hasCustomCardHeight) {
    if (typeof host?.setAttribute === "function") {
      host.setAttribute("data-dual-pane", String(this._isDualPaneEnabled));
    }
    if (typeof this?.setAttribute === "function" && this !== host) {
      this.setAttribute("data-dual-pane", String(this._isDualPaneEnabled));
    }
    const appearance = this._appearance || "automatic";
    host.setAttribute("data-match-theme", String(config.match_theme === true));
    host.setAttribute("data-appearance", appearance);
    host.setAttribute("data-always-collapsed", String(this._alwaysCollapsed));
    host.setAttribute("data-collapsed-mode", this._collapsedMode);
    host.setAttribute("data-tiny-mode", String(this._isTinyMode));
    host.setAttribute("data-card-type", this._cardType);

    if (this._isFullScreen) {
      host.setAttribute("fullscreen", "");
    } else {
      host.removeAttribute("fullscreen");
    }

    // Force hide menu player if always collapsed and no multiple entities/grouping mode
    const hasMultipleEntities = (this.entityObjs || []).length > 1;
    const forceHideMenuPlayer = this._alwaysCollapsed &&
      !hasMultipleEntities &&
      !this._showGrouping;

    host.setAttribute(
      "data-hide-menu-player",
      String(
        config.hide_menu_player === true ||
          forceHideMenuPlayer ||
          this._shouldSuppressMenuPlayerForDualPane
      )
    );
    host.setAttribute("data-extend-artwork", String(this._extendArtwork));
    host.setAttribute("data-disable-artwork-gradient", String(this._artworkGradientDisabled));
    host.setAttribute("data-menu-artwork-gradient", String(this._menuArtworkGradient));
    host.setAttribute("data-card-layout", this._cardLayout || "standard");
    host.setAttribute("data-control-layout", this._controlLayout || "classic");
    host.setAttribute("data-details-alignment", config.details_alignment || "left");

    // Calculate if we're in absolute minimum height mode (64px)
    const hasSingleEntity = (this.entityObjs || []).length === 1;
    const isMinHeight = hasSingleEntity && this._collapsedMode === "mini" && config.expand_on_search !== true;
    const effectivePinHeaders = config.pin_search_headers === true && !isMinHeight;
    host.setAttribute("data-pin-search-headers", String(effectivePinHeaders));
    host.setAttribute("data-in-search", String(this._showSearchInSheet));

    if (hasCustomCardHeight && !this._isFullScreen) {
      host.setAttribute("data-has-custom-height", "true");
    } else {
      host.removeAttribute("data-has-custom-height");
    }
  }

  _getPlaybackAndCollapseState(config) {
    const playbackEntityId = this._getEntityForPurpose(this._selectedIndex, 'playback_control');
    const playbackStateObj = (this.hass && this.hass.states && playbackEntityId) ? this.hass.states[playbackEntityId] : undefined;
    const isCurrentPlayingForIdle = playbackStateObj ? this._isEntityPlaying(playbackStateObj) : false;
    const isJsTemplate = typeof config.idle_image === "string" && config.idle_image.trim().startsWith("[[[");
    const rawIdleImageInput = isJsTemplate
      ? this._evaluateJsTemplate(config.idle_image)
      : (this._idleImageTemplate ? this._idleImageTemplateResult : (config.idle_image ? resolveStringTemplateSync(this.hass, config.idle_image, this._getTemplateContext()) : null));
    const normalizedIdleImageInput = this._normalizeImageSourceValue(rawIdleImageInput);
    const forceIdleImage = !!(
      config.show_idle_artwork_when_not_playing === true &&
      !isCurrentPlayingForIdle &&
      normalizedIdleImageInput
    );

    const isActuallyPlaying = this._isCurrentEntityPlaying();

    const collapsed = this._alwaysCollapsed ||
      (this._isIdle && config.collapse_on_idle === true && !isActuallyPlaying);

    return { playbackStateObj, collapsed, forceIdleImage };
  }

  _updatePersistentControlsVisibility(host, config, collapsed, customCardHeight, hasCustomCardHeight) {
    const expandedHeightBaseline = 350;
    const resolvedCollapsedHeight = collapsed
      ? (hasCustomCardHeight ? customCardHeight : (this._collapsedBaselineHeight || 220))
      : expandedHeightBaseline;
    const meetsPersistentHeight = resolvedCollapsedHeight >= expandedHeightBaseline;
    const shouldShowPersistentControls =
      config.hide_menu_player === true || this._shouldSuppressMenuPlayerForDualPane
        ? false
        : (!collapsed || meetsPersistentHeight);

    if (shouldShowPersistentControls) {
      host.removeAttribute('data-hide-persistent-controls');
    } else {
      host.setAttribute('data-hide-persistent-controls', 'true');
    }
  }

  _updateHostLayoutStyles(host, config, collapsed, customCardHeight, hasCustomCardHeight) {
    const isCompact = hasCustomCardHeight && customCardHeight < 280;
    const showChipRow = this._getEffectiveShowChipRow();
    const hasMultipleEntities = (this.entityObjs || []).length > 1;
    const showChipsInMenu =
      showChipRow !== "hidden" &&
      (showChipRow === "in_menu" || (showChipRow === "in_menu_on_idle" && this._isIdle)) &&
      hasMultipleEntities;
    const renderChipRowSeparately = showChipRow !== "hidden" && !showChipsInMenu && hasMultipleEntities;
    const renderActionChipRow = config.action_chips && config.action_chips.length > 0;

    const cardWidth =
      (this._isDualPaneEnabled ? this._getPrimaryCardElement()?.offsetWidth : null) ||
      this.offsetWidth ||
      0;
    const topChipReserve = renderChipRowSeparately ? 58 : 0;
    const topActionReserve = renderActionChipRow ? 42 : 0;
    const totalTopReserve = topChipReserve + topActionReserve;
    const effectiveHeight = hasCustomCardHeight ? Math.max(0, customCardHeight - totalTopReserve) : 0;

    const layoutStateKey = [
      cardWidth,
      customCardHeight,
      collapsed,
      showChipRow,
      hasMultipleEntities,
      this._isIdle,
      renderActionChipRow,
      this._artworkObjectFit,
      this._collapsedBaselineHeight,
      this._alwaysCollapsed,
      this._getEffectiveVolumeMode(),
      this._showEntityOptions
    ].join('_');

    if (this._lastLayoutStateKey === layoutStateKey) {
      return;
    }
    this._lastLayoutStateKey = layoutStateKey;

    if (collapsed) {
      let collapsedArtworkSize;
      if (hasCustomCardHeight) {
        const maxSize = this._getMaxCollapsedArtworkWidth(cardWidth);
        collapsedArtworkSize = Math.max(0, Math.min(maxSize, Math.round((customCardHeight - (isCompact ? 90 : 130)) * 0.95)));
      } else {
        collapsedArtworkSize = (this._artworkObjectFit === "no_artwork") ? 0 : 64;
      }

      const collapsedBaselineHeight = this._collapsedBaselineHeight || 220;
      const collapsedExtraSpace = hasCustomCardHeight ? (customCardHeight - collapsedBaselineHeight) : 0;

      const collapsedDetailsOffset = (collapsedArtworkSize > 0)
        ? Math.round(collapsedArtworkSize + (isCompact ? 12 : 24) + Math.min(40, Math.max(0, collapsedExtraSpace) * 0.12))
        : 0;

      const baseExtraSpace = hasCustomCardHeight ? (customCardHeight - 240) : 0;
      const effectiveExtraSpace = Math.max(0, baseExtraSpace - topChipReserve);
      const detailGrowth = Math.min(90, effectiveExtraSpace * 0.45);
      const controlSpacerSize = effectiveExtraSpace > 0 ? Math.max(0, effectiveExtraSpace - detailGrowth) : 0;
      const releaseControlsRow = controlSpacerSize >= 48;
      const collapsedControlsOffset = releaseControlsRow ? 0 : collapsedDetailsOffset;

      const widthScale = cardWidth > 380 ? Math.min(1.6, 1 + (cardWidth - 380) / 520) : 1;
      const heightScale = collapsedExtraSpace > 0
        ? Math.min(1.45, 1 + effectiveExtraSpace / 180)
        : (isCompact ? 0.9 : 1);
      const titleScale = (heightScale > 1 || widthScale > 1)
        ? Math.min(1.6, Math.max(heightScale, widthScale))
        : (isCompact ? 0.95 : 1);
      const artistScale = isCompact ? 0.85 : Math.min(1.5, Math.max(heightScale * 0.92, widthScale * 0.92));

      const isCompactVolume = hasCustomCardHeight && customCardHeight < 320 && !this._alwaysCollapsed;
      const hideVolume = this._getEffectiveVolumeMode() === "hidden" || isCompactVolume || (hasCustomCardHeight && customCardHeight < 260 && !this._showEntityOptions);
      const artworkClearance = hideVolume ? 54 : 100;

      if (collapsedExtraSpace !== 0 || isCompact) {
        host.style.setProperty('--yamp-collapsed-details-offset', `${collapsedDetailsOffset}px`);
        host.style.setProperty('--yamp-collapsed-controls-offset', `${collapsedControlsOffset}px`);
        host.style.setProperty('--yamp-collapsed-title-scale', titleScale.toFixed(3));
        host.style.setProperty('--yamp-collapsed-artist-scale', artistScale.toFixed(3));
        host.style.setProperty('--yamp-collapsed-artwork-size', `${collapsedArtworkSize}px`);
        host.style.setProperty('--yamp-collapsed-artwork-clearance', `${artworkClearance}px`);
      } else {
        host.style.removeProperty('--yamp-collapsed-controls-offset');
        host.style.removeProperty('--yamp-collapsed-details-offset');
        host.style.removeProperty('--yamp-collapsed-artwork-size');
        host.style.removeProperty('--yamp-collapsed-title-scale');
        host.style.removeProperty('--yamp-collapsed-artist-scale');
        host.style.removeProperty('--yamp-collapsed-artwork-clearance');
      }
    } else {
      // Expanded mode scaling
      if (hasCustomCardHeight) {
        // Adjust button sizes and padding based on available height
        // Base expanded stack minimums: spacer 180 + details 60 + controls 82 + volume 64 = 386px
        let primarySize = 70;
        let mediumSize = 50;
        let smallSize = 42;
        let primaryIcon = 36;
        let mediumIcon = 28;
        let smallIcon = 24;
        let controlsPadding = "16px";
        let controlsGap = "20px";
        let volumePaddingTop = "10px";
        let volumePaddingBottom = "14px";
        let volumePadding = "10px 16px 14px 16px";

        if (effectiveHeight < 380) {
          const heightRatio = Math.max(0.6, effectiveHeight / 380);
          
          primarySize = Math.max(48, Math.round(70 * heightRatio));
          mediumSize = Math.max(36, Math.round(50 * heightRatio));
          smallSize = Math.max(32, Math.round(42 * heightRatio));
          
          primaryIcon = Math.max(24, Math.round(36 * heightRatio));
          mediumIcon = Math.max(20, Math.round(28 * heightRatio));
          smallIcon = Math.max(18, Math.round(24 * heightRatio));
          
          controlsPadding = `${Math.max(4, Math.round(16 * heightRatio))}px 16px`;
          controlsGap = `${Math.max(8, Math.round(20 * heightRatio))}px`;
          volumePaddingTop = `${Math.max(4, Math.round(10 * heightRatio))}px`;
          volumePaddingBottom = `${Math.max(8, Math.round(14 * heightRatio))}px`;
          volumePadding = `${volumePaddingTop} 16px ${volumePaddingBottom} 16px`;
        }

        host.style.setProperty('--yamp-modern-primary-size', `${primarySize}px`);
        host.style.setProperty('--yamp-modern-medium-size', `${mediumSize}px`);
        host.style.setProperty('--yamp-modern-small-size', `${smallSize}px`);
        host.style.setProperty('--yamp-modern-primary-icon-size', `${primaryIcon}px`);
        host.style.setProperty('--yamp-modern-medium-icon-size', `${mediumIcon}px`);
        host.style.setProperty('--yamp-modern-small-icon-size', `${smallIcon}px`);
        host.style.setProperty('--yamp-modern-padding', controlsPadding);
        host.style.setProperty('--yamp-modern-gap', controlsGap);
        host.style.setProperty('--yamp-volume-row-padding', volumePadding);
        host.style.setProperty('--yamp-volume-row-padding-top', volumePaddingTop);
        host.style.setProperty('--yamp-volume-row-padding-bottom', volumePaddingBottom);
      } else {
        host.style.removeProperty('--yamp-modern-primary-size');
        host.style.removeProperty('--yamp-modern-medium-size');
        host.style.removeProperty('--yamp-modern-small-size');
        host.style.removeProperty('--yamp-modern-primary-icon-size');
        host.style.removeProperty('--yamp-modern-medium-icon-size');
        host.style.removeProperty('--yamp-modern-small-icon-size');
        host.style.removeProperty('--yamp-modern-padding');
        host.style.removeProperty('--yamp-modern-gap');
        host.style.removeProperty('--yamp-volume-row-padding');
        host.style.removeProperty('--yamp-volume-row-padding-top');
        host.style.removeProperty('--yamp-volume-row-padding-bottom');
      }

      host.style.removeProperty('--yamp-collapsed-controls-offset');
      host.style.removeProperty('--yamp-collapsed-details-offset');
      host.style.removeProperty('--yamp-collapsed-artwork-size');
      host.style.removeProperty('--yamp-collapsed-title-scale');
      host.style.removeProperty('--yamp-collapsed-artist-scale');
      host.style.removeProperty('--yamp-collapsed-artwork-clearance');
    }
  }

  _updateHostArtworkStyles(host, playbackStateObj, forceIdleImage) {
    this._artworkController.updateHostArtworkStyles(host, playbackStateObj, forceIdleImage);
  }

  _updateHostAttributes() {
    if (!this.shadowRoot || !this.shadowRoot.host || !this.hass || !this.config) return;

    const host = this.shadowRoot.host;
    const config = this.config;

    const backgroundFade = this._getBackgroundFade();
    host.style.setProperty("--yamp-background-fade", `${backgroundFade}%`);
    this.style.setProperty("--yamp-background-fade", `${backgroundFade}%`);

    const { customCardHeight, hasCustomCardHeight } = this._getCardHeightMetrics(config);

    this._setHostDataAttributes(host, config, hasCustomCardHeight);

    const { playbackStateObj, collapsed, forceIdleImage } = this._getPlaybackAndCollapseState(config);

    this._updatePersistentControlsVisibility(host, config, collapsed, customCardHeight, hasCustomCardHeight);

    this._updateHostLayoutStyles(host, config, collapsed, customCardHeight, hasCustomCardHeight);

    this._updateHostArtworkStyles(host, playbackStateObj, forceIdleImage);
  }

  _renderSearchSubFilters(showSearchHeaders) {
    return renderSearchSubFilters.call(this, showSearchHeaders);
  }

  _renderSearchInOptions(showSearchHeaders, pinSearchHeaders = false) {
    return renderSearchInOptions.call(this, showSearchHeaders, pinSearchHeaders);
  }

  _renderSourceListSheet(sourceList, sourceLetters, availableSourceFirstLetters) {
    return renderSourceListSheet.call(this, sourceList, sourceLetters, availableSourceFirstLetters);
  }

  _renderSoundModeSheet(soundModeList, currentSoundMode) {
    return renderSoundModeSheet.call(this, soundModeList, currentSoundMode);
  }

  _renderAnnounceSheet() {
    return renderAnnounceSheet.call(this);
  }

  _updateIdleState(changedProps) {
    this._ensureIdleController().updateIdleState(changedProps);
  }

  _handleIdleTimeoutCallback() {
    this._ensureIdleController().handleIdleTimeoutCallback();
  }

  // Home assistant layout options
  getGridOptions() {
    let base;
    if (this._isTinyMode) {
      base = {
        min_rows: 1,
        columns: 12,
      };
    } else {
      // Use the same logic as in render() to know if the card is collapsed.
      let collapsed;
      if (this._collapsedMode === "mini" && this._expandOnSearch && (this._showSearchInSheet)) {
        collapsed = false;
      } else {
        collapsed = this._alwaysCollapsed
          ? true
          : (this._collapseOnIdle ? this._isIdle : false);
      }

      const minRows = collapsed ? 2 : 4;

      if (this._isLandscapeLayout && !collapsed) {
        base = {
          min_rows: 4,
          columns: 24,
        };
      } else {
        base = {
          min_rows: minRows,
          // Keep the default full‑width behaviour explicit.
          columns: 12,
        };
      }
    }

    if (this._isDualPaneEnabled) {
      return {
        ...base,
        columns: Math.min(24, (base.columns || 12) * 2),
      };
    }
    return base;
  }

  // Configuration editor schema for Home Assistant UI editors
  static get _schema() {
    return [
      {
        name: "entities",
        selector: {
          entity: {
            multiple: true,
            domain: "media_player"
          }
        },
        required: true
      },
      {
        name: "show_chip_row",
        selector: {
          select: {
            options: [
              { value: "auto", label: "Auto" },
              { value: "always", label: "Always" },
              { value: "in_menu", label: "In Menu" },
              { value: "in_menu_on_idle", label: "In Menu on Idle" }
            ]
          }
        },
        required: false
      },
      {
        name: "idle_screen",
        selector: {
          select: {
            options: [
              { value: "default", label: "Default" },
              { value: "search", label: "Search" },
              { value: "source", label: "Source" },
              { value: "more-info", label: "More Info" },
              { value: "group-players", label: "Players" },
              { value: "transfer-queue", label: "Players (Legacy)" }
            ]
          }
        },
        required: false
      },
      {
        name: "hold_to_pin",
        selector: {
          boolean: {}
        },
        required: false
      },
      {
        name: "disable_autofocus",
        selector: {
          boolean: {}
        },
        required: false
      },
      {
        name: "idle_image",
        selector: {
          entity: {
            domain: "",
            multiple: false
          }
        },
        required: false
      },
      {
        name: "background_image",
        selector: {
          text: {}
        },
        required: false
      },
      {
        name: "match_theme",
        selector: {
          boolean: {}
        },
        required: false
      },
      {
        name: "collapse_on_idle",
        selector: {
          boolean: {}
        },
        required: false
      },
      {
        name: "always_collapsed",
        selector: {
          select: {
            options: [
              { value: "standard", label: "Standard" },
              { value: "mini", label: "Mini" },
              { value: "tiny", label: "Tiny" }
            ]
          }
        },
        required: false
      },
      {
        name: "expand_on_search",
        selector: {
          boolean: {}
        },
        required: false
      },
      {
        name: "alternate_progress_bar",
        selector: {
          boolean: {}
        },
        required: false
      },
      {
        name: "idle_timeout_ms",
        selector: {
          number: {
            min: 0,
            step: 1000,
            unit_of_measurement: "ms",
            mode: "box"
          }
        },
        required: false
      },
      {
        name: "volume_step",
        selector: {
          number: {
            min: 0.01,
            max: 1,
            step: 0.01,
            unit_of_measurement: "",
            mode: "box"
          }
        },
        required: false
      },
      {
        name: "volume_mode",
        selector: {
          select: {
            options: [
              { value: "slider", label: "Slider" },
              { value: "stepper", label: "Stepper" }
            ]
          }
        },
        required: false
      },
      {
        name: "actions",
        selector: {
          object: {}
        },
        required: false
      },
      {
        name: "dim_chips_on_idle",
        selector: {
          boolean: {}
        },
        required: false
      },
      {
        name: "pin_search_headers",
        selector: {
          boolean: {}
        },
        required: false
      }
    ];
  }

  firstUpdated() {
    super.firstUpdated?.();
    if (this._cardType === "group_players") {
      this._showEntityOptions = true;
      this._setIdleState(false);
      this._showGrouping = true;
      this.requestUpdate();
    }
    // Trap scroll events inside floating index so they don't scroll the page
    const index = this.renderRoot.querySelector('.floating-source-index');
    if (index) {
      index.addEventListener('wheel', function (e) {
        const { scrollTop, scrollHeight, clientHeight } = index;
        const delta = e.deltaY;
        if (
          (delta < 0 && scrollTop === 0) ||
          (delta > 0 && scrollTop + clientHeight >= scrollHeight)
        ) {
          e.preventDefault();
          e.stopPropagation();
        }
        // Otherwise, allow scroll
      }, { passive: false });
    }
  }

  _addGrabScroll(selector) {
    const row = this.renderRoot.querySelector(selector);
    if (!row || row._grabScrollAttached) return;
    let isDown = false;
    let startX, scrollLeft;
    // Track drag state to suppress clicks

    const mousedownHandler = (e) => {
      isDown = true;
      row._dragged = false;
      row.classList.add('grab-scroll-active');
      startX = e.pageX - row.offsetLeft;
      scrollLeft = row.scrollLeft;
      e.preventDefault();
    };
    const mouseleaveHandler = () => {
      isDown = false;
      row.classList.remove('grab-scroll-active');
    };
    const mouseupHandler = () => {
      isDown = false;
      row.classList.remove('grab-scroll-active');
    };
    const mousemoveHandler = (e) => {
      if (!isDown) return;
      const x = e.pageX - row.offsetLeft;
      const walk = (x - startX);
      // Mark as dragged if moved > 5px
      if (Math.abs(walk) > 5) {
        row._dragged = true;
      }
      e.preventDefault();
      row.scrollLeft = scrollLeft - walk;
    };
    const clickHandler = (e) => {
      if (row._dragged) {
        e.stopPropagation();
        e.preventDefault();
        row._dragged = false;
      }
    };

    row.addEventListener('mousedown', mousedownHandler);
    row.addEventListener('mouseleave', mouseleaveHandler);
    row.addEventListener('mouseup', mouseupHandler);
    row.addEventListener('mousemove', mousemoveHandler);
    row.addEventListener('click', clickHandler, true);

    // Store handlers for cleanup
    row._grabScrollHandlers = {
      mousedown: mousedownHandler,
      mouseleave: mouseleaveHandler,
      mouseup: mouseupHandler,
      mousemove: mousemoveHandler,
      click: clickHandler
    };
    row._grabScrollAttached = true;
  }

  _addVerticalGrabScroll(selector) {
    const col = this.renderRoot.querySelector(selector);
    if (!col || col._grabScrollAttached) return;
    let isDown = false;
    let startY, scrollTop;

    const mousedownHandler = (e) => {
      isDown = true;
      col._dragged = false;
      col.classList.add('grab-scroll-active');
      startY = e.pageY - col.getBoundingClientRect().top;
      scrollTop = col.scrollTop;
      e.preventDefault();
    };
    const mouseleaveHandler = () => {
      isDown = false;
      col.classList.remove('grab-scroll-active');
    };
    const mouseupHandler = () => {
      isDown = false;
      col.classList.remove('grab-scroll-active');
    };
    const mousemoveHandler = (e) => {
      if (!isDown) return;
      const y = e.pageY - col.getBoundingClientRect().top;
      const walk = (y - startY);
      if (Math.abs(walk) > 5) col._dragged = true;
      e.preventDefault();
      col.scrollTop = scrollTop - walk;
    };
    const clickHandler = (e) => {
      if (col._dragged) {
        e.stopPropagation();
        e.preventDefault();
        col._dragged = false;
      }
    };

    col.addEventListener('mousedown', mousedownHandler);
    col.addEventListener('mouseleave', mouseleaveHandler);
    col.addEventListener('mouseup', mouseupHandler);
    col.addEventListener('mousemove', mousemoveHandler);
    col.addEventListener('click', clickHandler, true);

    // Store handlers for cleanup
    col._grabScrollHandlers = {
      mousedown: mousedownHandler,
      mouseleave: mouseleaveHandler,
      mouseup: mouseupHandler,
      mousemove: mousemoveHandler,
      click: clickHandler
    };
    col._grabScrollAttached = true;
  }


  _removeGrabScrollHandlers() {
    // Remove grab scroll handlers from all elements
    const elements = this.renderRoot.querySelectorAll(
      '.chip-row, .action-chip-row, .floating-source-index, .search-filter-chips'
    );

    elements.forEach(el => {
      if (el._grabScrollHandlers) {
        const handlers = el._grabScrollHandlers;
        el.removeEventListener('mousedown', handlers.mousedown);
        el.removeEventListener('mouseleave', handlers.mouseleave);
        el.removeEventListener('mouseup', handlers.mouseup);
        el.removeEventListener('mousemove', handlers.mousemove);
        el.removeEventListener('click', handlers.click, true);
        delete el._grabScrollHandlers;
        el._grabScrollAttached = false;
      }
    });
  }

  _removeSearchSwipeHandlers() {
    this._searchController.removeSearchSwipeHandlers();
  }

  disconnectedCallback() {
    this._removeTinyChipOverlayOutsideHandler();
    this._tinyChipOverlayOpen = false;
    this._cleanupKioskSatellite();
    this._isEditorPreviewCached = undefined;
    if (this._activeDragCleanup) {
      this._activeDragCleanup();
    }
    if (this._idleController) {
      this._idleController.hostDisconnected();
    } else if (this._idleTimeout) {
      clearTimeout(this._idleTimeout);
      this._idleTimeout = null;
    }
    if (this._justSelectedGroupingTimeout) {
      clearTimeout(this._justSelectedGroupingTimeout);
      this._justSelectedGroupingTimeout = null;
    }
    if (this._announceStatusTimeout) {
      clearTimeout(this._announceStatusTimeout);
      this._announceStatusTimeout = null;
    }
    this._announceRequestToken = (this._announceRequestToken || 0) + 1;
    if (this._dragClickCaptureTimeout) {
      clearTimeout(this._dragClickCaptureTimeout);
      this._dragClickCaptureTimeout = null;
    }
    if (this._dragClickCaptureFn) {
      window.removeEventListener("click", this._dragClickCaptureFn, true);
      this._dragClickCaptureFn = null;
    }
    if (this._handleKeyDownBound) {
      window.removeEventListener("keydown", this._handleKeyDownBound);
    }
    if (this._handleVisibilityChangeBound) {
      document.removeEventListener("visibilitychange", this._handleVisibilityChangeBound);
    }
    // Unsubscribe from queue update events
    this._unsubscribeFromQueueUpdates();
    if (this._lyricsController) {
      this._lyricsController.hostDisconnected();
    }
    if (this._queueController) {
      this._queueController.hostDisconnected();
    }
    if (this._searchController) {
      this._searchController.hostDisconnected();
    }
    if (this._mediaSessionManager) {
      this._mediaSessionManager.destroy();
    }
    if (this._mediaSessionUpdateTimer) {
      clearTimeout(this._mediaSessionUpdateTimer);
      this._mediaSessionUpdateTimer = null;
    }
    if (this._searchHeaderTransitionTimer) {
      clearTimeout(this._searchHeaderTransitionTimer);
      this._searchHeaderTransitionTimer = null;
    }
    super.disconnectedCallback?.();
    if (this._progressTimer) {
      clearInterval(this._progressTimer);
      this._progressTimer = null;
    }
    if (this._debouncedVolumeTimer) {
      clearTimeout(this._debouncedVolumeTimer);
      this._debouncedVolumeTimer = null;
    }
    if (this._volumeOverlayTimer) {
      clearTimeout(this._volumeOverlayTimer);
      this._volumeOverlayTimer = null;
    }
    if (this._internalVolumeSuppressTimer) {
      clearTimeout(this._internalVolumeSuppressTimer);
      this._internalVolumeSuppressTimer = null;
    }

    if (this._manualSelectTimeout) {
      clearTimeout(this._manualSelectTimeout);
      this._manualSelectTimeout = null;
    }
    if (this._searchTimeoutHandle && !this._searchLoading) {
      clearTimeout(this._searchTimeoutHandle);
      this._searchTimeoutHandle = null;
    }

    if (this._queueRefreshTimer) {
      clearTimeout(this._queueRefreshTimer);
      this._queueRefreshTimer = null;
    }

    if (this._gestureHoldTimer) {
      clearTimeout(this._gestureHoldTimer);
      this._gestureHoldTimer = null;
    }

    if (this._tapTimer) {
      clearTimeout(this._tapTimer);
      this._tapTimer = null;
    }

    if (this._successToastHandle) {
      clearTimeout(this._successToastHandle);
      this._successToastHandle = null;
    }

    if (this._transferQueueAutoCloseTimer) {
      clearTimeout(this._transferQueueAutoCloseTimer);
      this._transferQueueAutoCloseTimer = null;
    }

    if (this._queueOpsTimeout) {
      clearTimeout(this._queueOpsTimeout);
      this._queueOpsTimeout = null;
    }

    this._removeSourceDropdownOutsideHandler();
    this._removeGrabScrollHandlers();
    this._removeSearchSwipeHandlers();
    window.removeEventListener("scroll", this._handleGlobalScroll);
    window.removeEventListener("resize", this._handleViewportResize);
    if (typeof this._teardownAdaptiveTextObserver === 'function') this._teardownAdaptiveTextObserver();

    // Cleanup all websocket subscriptions via TemplateController
    this._templateController.unsubscribeAll();

    if (this._adaptiveScrollTimer) {
      clearTimeout(this._adaptiveScrollTimer);
      this._adaptiveScrollTimer = null;
    }
    this._cleanupMarquee();
    // Clear tracking properties
    this._lastPlayingEntityId = null;
    this._controlFocusEntityId = null;
  }

  _initKioskSatellite() {
    this._kioskObscured = false;

    if (!isKioskSatellite()) return;

    if (cachedKioskDeviceName) {
      this._kioskDeviceName = cachedKioskDeviceName;
    } else {
      const ks = /** @type {any} */ (window).kioskSatellite;
      if (!kioskDeviceInfoPromise && typeof ks?.getDeviceInfo === "function") {
        kioskDeviceInfoPromise = Promise.resolve()
          .then(() => ks.getDeviceInfo())
          .catch((err) => {
            kioskDeviceInfoPromise = null;
            throw err;
          });
      }
      if (kioskDeviceInfoPromise) {
        kioskDeviceInfoPromise
          .then((info) => {
            if (info?.name) {
              cachedKioskDeviceName = String(info.name).trim();
              if (this.isConnected === false) return;
              this._kioskDeviceName = cachedKioskDeviceName;
              this.requestUpdate();
            }
          })
          .catch(() => {});
      }
    }

    const ks = /** @type {any} */ (window).kioskSatellite;
    if (typeof ks?.getKioskState === "function") {
      try {
        const state = ks.getKioskState();
        if (state && typeof state.then === "function") {
          state
            .then((s) => {
              if (this.isConnected === false) return;
              this._applyKioskState(s);
            })
            .catch(() => {});
        } else {
          this._applyKioskState(state);
        }
      } catch {
        // Ignore errors during initial state probe
      }
    }

    if (!this._kioskListenersAttached && typeof window !== "undefined") {
      this._handleKioskScreensaverStart = () => this._setKioskObscured(true);
      this._handleKioskScreensaverStop = () => this._setKioskObscured(false);
      this._handleKioskScreenOff = () => this._setKioskObscured(true);
      this._handleKioskScreenOn = () => this._setKioskObscured(false);
      this._handleKioskState = (e) => this._applyKioskState(/** @type {CustomEvent} */ (e)?.detail);

      window.addEventListener("kiosksatellite:screensaverstart", this._handleKioskScreensaverStart);
      window.addEventListener("kiosksatellite:screensaverstop", this._handleKioskScreensaverStop);
      window.addEventListener("kiosksatellite:screenoff", this._handleKioskScreenOff);
      window.addEventListener("kiosksatellite:screenon", this._handleKioskScreenOn);
      window.addEventListener("kiosksatellite:kiosk-state", this._handleKioskState);
      this._kioskListenersAttached = true;
    }
  }

  _applyKioskState(state) {
    if (!state || typeof state !== "object") return;
    const isScreenOff = state.screenOn === false;
    const isOpaqueScreensaver = Boolean(state.screensaver?.active && state.screensaver?.view !== "dim");
    const isCameraOrNowPlaying = Boolean(state.cameraView || state.mediaPlayer?.nowPlayingShown);
    this._setKioskObscured(isScreenOff || isOpaqueScreensaver || isCameraOrNowPlaying);
  }

  _setKioskObscured(obscured) {
    const next = Boolean(obscured);
    if (this._kioskObscured === next) return;
    this._kioskObscured = next;
    if (next) {
      if (this._progressTimer) {
        clearInterval(this._progressTimer);
        this._progressTimer = null;
      }
    } else {
      this.requestUpdate();
    }
  }

  _cleanupKioskSatellite() {
    if (this._kioskListenersAttached && typeof window !== "undefined") {
      window.removeEventListener("kiosksatellite:screensaverstart", this._handleKioskScreensaverStart);
      window.removeEventListener("kiosksatellite:screensaverstop", this._handleKioskScreensaverStop);
      window.removeEventListener("kiosksatellite:screenoff", this._handleKioskScreenOff);
      window.removeEventListener("kiosksatellite:screenon", this._handleKioskScreenOn);
      window.removeEventListener("kiosksatellite:kiosk-state", this._handleKioskState);
      this._kioskListenersAttached = false;
    }
  }

  // Helper method to apply closing animations
  _applyClosingAnimations() {
    const overlay = this.renderRoot.querySelector('.entity-options-overlay');
    const container = this.renderRoot.querySelector('.entity-options-container');
    const sheet = this.renderRoot.querySelector('.entity-options-sheet');

    if (overlay) {
      overlay.classList.remove('entity-options-overlay-opening');
      overlay.classList.add('entity-options-overlay-closing');
    }
    if (container) {
      container.classList.remove('entity-options-container-opening');
      container.classList.add('entity-options-container-closing');
    }
    if (sheet) {
      sheet.classList.remove('entity-options-sheet-opening');
      sheet.classList.add('entity-options-sheet-closing');
    }
  }

  // Helper method for immediate dismissals with animation
  _resetDedicatedOverlaySheet({ resetQuickMenu = false } = {}) {
    if (
      this._cardType !== "search" &&
      this._cardType !== "up_next" &&
      this._cardType !== "group_players" &&
      this._cardType !== "remote_control"
    ) {
      return false;
    }
    if (this._transferQueueAutoCloseTimer) {
      clearTimeout(this._transferQueueAutoCloseTimer);
      this._transferQueueAutoCloseTimer = null;
    }
    if (this._announceStatusTimeout) {
      clearTimeout(this._announceStatusTimeout);
      this._announceStatusTimeout = null;
    }
    this._announceRequestToken = (this._announceRequestToken || 0) + 1;

    this._showSourceList = false;
    this._showSoundModeList = false;
    this._showAnnounceSheet = false;
    this._showResolvedEntities = false;
    this._showTransferQueue = false;
    this._activeSearchRowMenuId = null;
    this._searchActiveOptionsItem = null;
    this._transferQueuePendingTarget = null;
    this._transferQueueStatus = null;
    this._showEntityOptions = true;

    if (this._cardType === "search" || this._cardType === "up_next") {
      this._showGrouping = false;
      this._showRemoteControl = false;
      this._showSearchInSheet = true;
      if (this._cardType === "up_next" && !this._searchHierarchy?.length) {
        this._upcomingFilterActive = true;
      }
    } else if (this._cardType === "group_players") {
      this._showSearchInSheet = false;
      this._showRemoteControl = false;
      this._showGrouping = true;
    } else if (this._cardType === "remote_control") {
      this._showGrouping = false;
      this._showSearchInSheet = false;
      this._showRemoteControl = true;
    }

    if (resetQuickMenu) {
      this._quickMenuInvoke = false;
    }
    this.requestUpdate();
    return true;
  }

  _dismissWithAnimation() {
    if (this._resetDedicatedOverlaySheet({ resetQuickMenu: true })) {
      return;
    }
    this._applyClosingAnimations();
    if (this._transferQueueAutoCloseTimer) {
      clearTimeout(this._transferQueueAutoCloseTimer);
      this._transferQueueAutoCloseTimer = null;
    }
    if (this._announceStatusTimeout) {
      clearTimeout(this._announceStatusTimeout);
      this._announceStatusTimeout = null;
    }
    this._announceRequestToken = (this._announceRequestToken || 0) + 1;
    setTimeout(() => {
      this._showEntityOptions = false;
      this._showGrouping = false;
      this._showSourceList = false;
      this._showSoundModeList = false;
      this._showAnnounceSheet = false;
      this._showSearchInSheet = false;
      this._showResolvedEntities = false;
      this._showTransferQueue = false;
      this._transferQueuePendingTarget = null;
      this._transferQueueStatus = null;
      this._activeSearchRowMenuId = null;
      this._searchActiveOptionsItem = null;
      this._idleScreenApplied = false;
      this._quickMenuInvoke = false;
      this.requestUpdate();
    }, 200);
  }

  // Entity options overlay handlers
  _closeEntityOptions(e) {
    if (this._isDragging) {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      return;
    }
    if (this._resetDedicatedOverlaySheet()) {
      return;
    }
    // Apply closing animations
    this._applyClosingAnimations();
    if (this._transferQueueAutoCloseTimer) {
      clearTimeout(this._transferQueueAutoCloseTimer);
      this._transferQueueAutoCloseTimer = null;
    }
    if (this._announceStatusTimeout) {
      clearTimeout(this._announceStatusTimeout);
      this._announceStatusTimeout = null;
    }
    this._announceRequestToken = (this._announceRequestToken || 0) + 1;

    // Wait for animation to complete before hiding
    setTimeout(() => {
      this._showTransferQueue = false;
      this._transferQueuePendingTarget = null;
      this._transferQueueStatus = null;
      this._activeSearchRowMenuId = null;
      this._searchActiveOptionsItem = null;
      this._idleScreenApplied = false;
      if (this._showGrouping) {
        // Close the grouping sheet and the overlay
        this._showGrouping = false;
        this._showEntityOptions = false;
        // Auto-select the chip for the group just created (same as _closeGrouping logic)
        const groups = this.groupedSortedEntityIds;
        const curId = this.currentEntityId;
        const group = groups.find(g => g.includes(curId));
        if (group && group.length > 1) {
          const master = this._getActualGroupMaster(group);
          const idx = this.entityIds.indexOf(master);
          if (idx >= 0) this._selectedIndex = idx;
        }
        this.requestUpdate();
      } else {
        this._showEntityOptions = false;
        this._showGrouping = false;
        this._showSourceList = false;
        this._showSoundModeList = false;
        this._showAnnounceSheet = false;
        this._showSearchInSheet = false;
        this._showResolvedEntities = false;
        if (this._cardType !== "remote_control") {
          this._showRemoteControl = false;
        }
        this._openedSearchFromNowPlaying = false;
        this._searchInputAutoFocused = false;
        this._searchHierarchy = [];
        this._searchBreadcrumb = "";
        this._addToPlaylistTarget = null;
        this._lastSearchUsedServerFavorites = false;
        this.requestUpdate();
      }
      // Clear quick menu flag on any overlay close
      this._quickMenuInvoke = false;
    }, 200); // Match the longest animation duration
  }

  async _openEntityOptions() {
    if (this._isTinyMode) {
      if (this.entityObjs.length > 1) {
        this._toggleTinyChipOverlay();
      }
      return;
    }

    // Resolve all templates before opening the menu so feature checking works correctly
    for (let i = 0; i < this.entityObjs.length; i++) {
      await this._ensureResolvedMaForIndex(i);
      await this._ensureResolvedMaUsernameForIndex(i);
      await this._ensureResolvedVolForIndex(i);
      await this._ensureResolvedRemoteForIndex(i);
      await this._ensureResolvedHiddenControlsForIndex(i);
    }

    await this._updateTransferQueueAvailability({ refresh: true });

    if (this.config?.disable_mass_queue !== true && this._massQueueAvailable) {
      const maEntityId = this._queueController?.resolveMassQueueTargetEntityId?.();
      if (maEntityId) {
        this._queueController?.getEntityInfo?.(maEntityId);
        this._queueController?.getQueueInfo?.(maEntityId);
      }
    }

    this._idleScreenApplied = false;
    this._showEntityOptions = true;
    this.requestUpdate();
    this.updateComplete.then(() => {
      const strip = this.renderRoot?.querySelector('.entity-options-chips-strip');
      if (strip) {
        strip.scrollLeft = 0;
      }
    });
  }

  // Deprecated: _triggerMoreInfo is replaced by _openMoreInfo for clarity.


  // Grouping Helper Methods 
  _openGrouping() {
    this._idleScreenApplied = false;
    this._showEntityOptions = true;  // ensure the overlay is visible
    this._showGrouping = true;       // show grouping sheet immediately
    this._showAnnounceSheet = false;
    // Remember the actual group master for the current selection
    const currentId = this.currentEntityId;
    let masterId = currentId;
    if (currentId) {
      const groups = this.groupedSortedEntityIds || [];
      const group = groups.find(g => g.includes(currentId));
      if (group && group.length) {
        const actual = this._getActualGroupMaster(group);
        if (actual) {
          masterId = actual;
        }
      }
    }
    if (!masterId && this.entityIds && this.entityIds.length) {
      masterId = this.entityIds[0];
    }
    this._lastGroupingMasterId = masterId;
    this.requestUpdate();
  }

  // Remote Controls Overlay Helper Methods
  _hasRemoteControlSupport() {
    const idx = this._selectedIndex;
    const obj = (this.entityObjs || [])[idx];

    if (obj?.remote_entity === false) return false;

    return !!this._getRemoteControlEntity(true);
  }

  _getRemoteControlEntity(strict = true) {
    const idx = this._selectedIndex;
    const obj = (this.entityObjs || [])[idx];

    if (obj?.remote_entity) {
      const resolved = this._resolveEntity(obj.remote_entity, null, idx, 'remote') || resolveStringTemplateSync(this.hass, obj.remote_entity, this._getTemplateContext());
      if (resolved && typeof resolved === "string" && resolved.trim() !== "") return resolved.trim();
    }

    const currentId = this.currentEntityId;
    if (!currentId) return null;

    if (currentId.startsWith("remote.")) return currentId;

    if (currentId.startsWith("media_player.")) {
      const name = currentId.replace("media_player.", "");
      const candidate = `remote.${name}`;
      if (this.hass?.states?.[candidate]) {
        return candidate;
      }
    }

    return strict ? null : currentId;
  }

  _resolveRemoteValueSync(raw, context, allowObject = false) {
    if (typeof raw !== "string") return { value: raw, needsAsync: false };
    const trimmed = raw.trim();
    if (trimmed.startsWith("[[[") && trimmed.endsWith("]]]")) {
      const evaluated = evaluateJsTemplate(
        raw,
        this.hass,
        context,
        this._templateController?.compiledJsTemplates
      );
      if (allowObject && evaluated && typeof evaluated === "object" && !Array.isArray(evaluated)) {
        return { value: evaluated, needsAsync: false };
      }
      return {
        value: evaluated !== undefined && evaluated !== null ? String(evaluated).trim() : "",
        needsAsync: false,
      };
    }
    if (raw.includes("{{") || raw.includes("{%")) {
      const syncVal = resolveStringTemplateSync(this.hass, raw, context);
      if (syncVal !== null) return { value: syncVal, needsAsync: false };
      return { value: raw, needsAsync: true };
    }
    return { value: raw, needsAsync: false };
  }

  async _resolveRemoteValueAsync(raw, context, allowObject = false) {
    const syncRes = this._resolveRemoteValueSync(raw, context, allowObject);
    if (!syncRes.needsAsync) return syncRes.value;
    return await resolveStringTemplate(this.hass, raw, context);
  }

  _sendRemoteCommand(command) {
    const targetEntity = this._getRemoteControlEntity();
    if (!targetEntity) return;

    const obj = this.entityObjs?.[this._selectedIndex];
    const rawCustom = obj?.remote_commands ?? this.config?.remote_commands;
    const rawPlatform = obj?.remote_platform ?? this.config?.remote_platform;
    const context = this._getTemplateContext();

    const customRes = this._resolveRemoteValueSync(rawCustom, context, true);
    const platformRes = this._resolveRemoteValueSync(rawPlatform, context, false);

    let customMap = !customRes.needsAsync ? parseRemoteCommandsMap(customRes.value) : null;
    let perKeyRes = { value: undefined, needsAsync: false };
    if (customMap && typeof customMap[command] === "string") {
      perKeyRes = this._resolveRemoteValueSync(customMap[command], context, false);
      if (!perKeyRes.needsAsync) {
        customMap = { ...customMap, [command]: perKeyRes.value };
      }
    }

    if (customRes.needsAsync || platformRes.needsAsync || perKeyRes.needsAsync) {
      this._sendRemoteCommandAsync(command, targetEntity, rawCustom, rawPlatform, context);
      return;
    }

    const resolvedCommand = resolveRemoteCommand(command, targetEntity, this.hass, {
      customCommands: customMap ?? customRes.value,
      platform: platformRes.value,
      currentEntityId: this.currentEntityId,
    });
    sendRemoteCommand(this.hass, targetEntity, resolvedCommand);
  }

  async _sendRemoteCommandAsync(command, targetEntity, rawCustom, rawPlatform, context) {
    try {
      const [resolvedCustom, resolvedPlatform] = await Promise.all([
        this._resolveRemoteValueAsync(rawCustom, context, true),
        this._resolveRemoteValueAsync(rawPlatform, context, false),
      ]);

      let customMap = parseRemoteCommandsMap(resolvedCustom);
      if (customMap && typeof customMap[command] === "string") {
        const resolvedKey = await this._resolveRemoteValueAsync(customMap[command], context, false);
        customMap = { ...customMap, [command]: resolvedKey };
      }

      const resolvedCommand = resolveRemoteCommand(command, targetEntity, this.hass, {
        customCommands: customMap ?? resolvedCustom,
        platform: resolvedPlatform,
        currentEntityId: this.currentEntityId,
      });
      await sendRemoteCommand(this.hass, targetEntity, resolvedCommand);
    } catch (err) {
      console.error(`YAMP: Error resolving remote command '${command}' for ${targetEntity}:`, err);
    }
  }

  _openRemoteControl() {
    this._idleScreenApplied = false;
    this._showEntityOptions = true;
    this._showRemoteControl = true;
    this._showGrouping = false;
    this._showSourceList = false;
    this._showSoundModeList = false;
    this._showAnnounceSheet = false;
    this._showTransferQueue = false;
    this._showSearchInSheet = false;
    this._showResolvedEntities = false;
    this.requestUpdate();
  }

  _closeRemoteControl() {
    if (this._cardType === "remote_control") return;
    this._showRemoteControl = false;
    this.requestUpdate();
  }

  _toggleFullScreen() {
    if (this._isDualPaneSecondary && this.dualPaneHost) {
      this.dualPaneHost._toggleFullScreen();
      return;
    }
    this._fullScreenOverride = !this._isFullScreen;
    this._updateHostAttributes();
    this.requestUpdate();
  }

  _enterFullScreen() {
    if (this._isDualPaneSecondary && this.dualPaneHost) {
      this.dualPaneHost._enterFullScreen();
      return;
    }
    this._fullScreenOverride = true;
    this._updateHostAttributes();
    this.requestUpdate();
  }

  _exitFullScreen() {
    if (this._isDualPaneSecondary && this.dualPaneHost) {
      this.dualPaneHost._exitFullScreen();
      return;
    }
    this._fullScreenOverride = false;
    this._updateHostAttributes();
    this.requestUpdate();
  }

  _handleKeyDown(e) {
    if (e.key === "Escape" && this._isFullScreen) {
      if (this._showEntityOptions) {
        this._closeEntityOptions();
        return;
      }
      if (this._showSearchInSheet) {
        this._hideSearchSheetInOptions();
        return;
      }
      this._exitFullScreen();
    }
  }

  _getHiddenRemoteButtons() {
    const idx = this._selectedIndex;
    const obj = (this.entityObjs || [])[idx];
    let raw = obj?.hide_remote_buttons ?? this.config.hide_remote_buttons;

    if (typeof raw === "string" && (raw.includes("{{") || raw.includes("{%") || raw.includes("[[["))) {
      raw = resolveStringTemplateSync(this.hass, raw, this._getTemplateContext());
    }

    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw.replace(/'/g, '"'));
      } catch (e) {
        raw = raw.split(",").map(s => s.trim()).filter(s => s !== "");
      }
    }
    return Array.isArray(raw) ? raw : [];
  }

  _getHiddenMenuOptions(idx = this._selectedIndex) {
    const obj = (this.entityObjs || [])[idx];
    let raw = obj?.hidden_menu_options ?? obj?.hide_menu_options ?? this.config?.hidden_menu_options ?? this.config?.hide_menu_options;

    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw.replace(/'/g, '"'));
      } catch (e) {
        raw = raw.split(",").map(s => s.trim()).filter(s => s !== "");
      }
    }
    return Array.isArray(raw) ? raw : [];
  }

  _isMenuOptionHidden(optionKey, idx = this._selectedIndex) {
    if (!optionKey) return false;
    const normKey = String(optionKey).toLowerCase().replace(/[-\s]+/g, "_");
    const canonicalTarget = CANONICAL_MENU_OPTION_MAP[normKey] || normKey;
    const companionHidden = getDualPaneHiddenMenuOptions(this._dualPaneCompanionCardType);
    if (companionHidden.includes(canonicalTarget)) {
      return true;
    }
    const hidden = this._getHiddenMenuOptions(idx);
    if (!hidden || hidden.length === 0) return false;
    return hidden.some((opt) => {
      if (typeof opt !== "string") return false;
      const normOpt = opt.toLowerCase().replace(/[-\s]+/g, "_");
      const canonicalOpt = CANONICAL_MENU_OPTION_MAP[normOpt] || normOpt;
      return canonicalTarget === canonicalOpt;
    });
  }

  _isMenuActionHidden(action, idx = this._selectedIndex) {
    if (!action) return false;
    const label = this._getActionLabel ? this._getActionLabel(action) : "";
    const candidates = [action.id, action.name, action.action, label].filter(Boolean);
    return candidates.some(cand => this._isMenuOptionHidden(cand, idx));
  }

  _renderRemoteControlSheet() {
    return renderRemoteControlSheet.call(this);
  }

  // Source List Helper Methods
  _openSourceList() {
    this._idleScreenApplied = false;
    this._showEntityOptions = true;
    this._showSourceList = true;
    this._showSoundModeList = false;
    this._showAnnounceSheet = false;
    this._showGrouping = false;
    this.requestUpdate();
  }

  _closeSourceList() {
    this._showSourceList = false;
    this.requestUpdate();
  }

  // Sound Mode List Helper Methods
  _getSoundModeInfo() {
    const volumeEntityId = this._getEntityForPurpose(this._selectedIndex, "volume_control");
    return resolveSoundModeSource(this.hass, this.currentEntityId, volumeEntityId);
  }

  _openSoundModeList() {
    this._idleScreenApplied = false;
    this._showEntityOptions = true;
    this._showSoundModeList = true;
    this._showSourceList = false;
    this._showAnnounceSheet = false;
    this._showGrouping = false;
    this.requestUpdate();
  }

  _closeSoundModeList() {
    this._showSoundModeList = false;
    this.requestUpdate();
  }

  _selectSoundMode(mode) {
    const targetEntity = this._getSoundModeInfo().entityId || this.currentEntityId;
    if (!targetEntity || !mode) return;
    selectSoundMode(this.hass, targetEntity, mode);
    this._closeEntityOptions();
  }

  // Announcement Sheet Helper Methods
  _getTtsEntity() {
    return resolveTtsEntity(this.hass, this.config?.tts_entity);
  }

  _openAnnounceSheet() {
    if (this._announceStatusTimeout) {
      clearTimeout(this._announceStatusTimeout);
      this._announceStatusTimeout = null;
    }
    this._announceRequestToken = (this._announceRequestToken || 0) + 1;
    this._idleScreenApplied = false;
    this._showEntityOptions = true;
    this._showAnnounceSheet = true;
    this._showGrouping = false;
    this._showSourceList = false;
    this._showSoundModeList = false;
    this._showSearchInSheet = false;
    this._showResolvedEntities = false;
    this._showTransferQueue = false;
    this._showRemoteControl = false;
    this._announceMessage = "";
    this._announceStatus = "idle";
    this._announceError = null;
    const defaultTarget = this.currentEntityId || this.entityIds?.[0];
    this._announceTargets = defaultTarget ? [defaultTarget] : [];
    this.requestUpdate();
  }

  _closeAnnounceSheet() {
    if (this._announceStatusTimeout) {
      clearTimeout(this._announceStatusTimeout);
      this._announceStatusTimeout = null;
    }
    this._announceRequestToken = (this._announceRequestToken || 0) + 1;
    this._showAnnounceSheet = false;
    this._announceStatus = "idle";
    this._announceError = null;
    this.requestUpdate();
  }

  _toggleAnnounceTarget(entityId) {
    if (!entityId) return;
    const current = Array.isArray(this._announceTargets) ? this._announceTargets : [];
    if (current.includes(entityId)) {
      this._announceTargets = current.filter((id) => id !== entityId);
    } else {
      this._announceTargets = [...current, entityId];
    }
  }

  _toggleAllAnnounceTargets() {
    const allIds = Array.isArray(this.entityIds) ? this.entityIds : [];
    const currentSet = new Set(Array.isArray(this._announceTargets) ? this._announceTargets : []);
    const allSelected = allIds.length > 0 && allIds.every((id) => currentSet.has(id));
    if (allSelected) {
      const defaultTarget = this.currentEntityId || allIds[0];
      this._announceTargets = defaultTarget ? [defaultTarget] : [];
    } else {
      this._announceTargets = [...allIds];
    }
  }

  async _sendAnnouncement(presetMessage) {
    if (this._announceStatus === "sending") return;
    const isPreset = typeof presetMessage === "string";
    const rawText = isPreset ? presetMessage : this._announceMessage;
    const trimmed = typeof rawText === "string" ? rawText.trim() : "";
    const validIds = new Set(Array.isArray(this.entityIds) ? this.entityIds : []);
    const targets = (Array.isArray(this._announceTargets) ? this._announceTargets : []).filter(
      (id) => validIds.has(id)
    );
    const ttsEntity = this._getTtsEntity();
    if (!trimmed || targets.length === 0 || !ttsEntity) return;

    if (this._announceStatusTimeout) {
      clearTimeout(this._announceStatusTimeout);
      this._announceStatusTimeout = null;
    }
    const reqToken = (this._announceRequestToken || 0) + 1;
    this._announceRequestToken = reqToken;
    this._announceStatus = "sending";
    this._announceError = null;
    const result = await sendTtsAnnouncement(this.hass, ttsEntity, targets, trimmed);
    if (reqToken !== this._announceRequestToken || !this._showAnnounceSheet) {
      return;
    }
    if (result?.ok) {
      this._announceStatus = "sent";
      if (!isPreset) {
        this._announceMessage = "";
      }
    } else {
      this._announceStatus = "error";
      this._announceError = result?.error || null;
    }
    this._announceStatusTimeout = setTimeout(() => {
      this._announceStatusTimeout = null;
      this._announceStatus = "idle";
      this._announceError = null;
    }, 2500);
    if (typeof this._announceStatusTimeout?.unref === "function") {
      this._announceStatusTimeout.unref();
    }
  }
  _closeGrouping() {
    if (this._cardType === "group_players") return;
    this._showGrouping = false;
    this._playerSearchQuery = "";
    this._transferQueuePendingTarget = null;
    this._transferQueueStatus = null;
    this._justSelectedGroupingEntityId = null;
    if (this._justSelectedGroupingTimeout) {
      clearTimeout(this._justSelectedGroupingTimeout);
      this._justSelectedGroupingTimeout = null;
    }
    // No requestUpdate here; overlay close will handle it.
  }
  _scrollGroupingListToTop() {
    const root = this.renderRoot || this;
    if (!root || typeof root.querySelector !== "function") return;
    const containers = [
      root.querySelector(".group-list-scroll"),
      root.querySelector(".entity-options-sheet"),
      root.querySelector(".entity-options-overlay"),
      root.querySelector(".entity-options-container"),
    ].filter(Boolean);

    for (const el of containers) {
      if (typeof el.scrollTo === "function") {
        try {
          el.scrollTo({ top: 0, behavior: "smooth" });
        } catch {
          el.scrollTop = 0;
        }
      } else {
        el.scrollTop = 0;
      }
    }
  }
  _selectEntityFromGrouping(idx) {
    if (idx === undefined || idx < 0) return;
    const targetEntityId = this.entityIds?.[idx];
    if (targetEntityId) {
      if (this._justSelectedGroupingTimeout) {
        clearTimeout(this._justSelectedGroupingTimeout);
      }
      this._justSelectedGroupingEntityId = targetEntityId;
      this._justSelectedGroupingTimeout = setTimeout(() => {
        this._justSelectedGroupingEntityId = null;
        this._justSelectedGroupingTimeout = null;
        this.requestUpdate();
      }, GROUP_SELECTION_FEEDBACK_DURATION_MS);
    }
    this._onChipClick(idx);
    this._scrollGroupingListToTop();
    if (this.updateComplete?.then) {
      this.updateComplete.then(() => {
        this._scrollGroupingListToTop();
      });
    }
  }
  async _toggleGroup(targetId) {
    const masterId = this._getGroupingMasterId();
    const masterIdx = masterId ? this.entityIds.indexOf(masterId) : -1;
    const masterObj = masterIdx >= 0 ? this.entityObjs[masterIdx] : null;
    if (!masterObj) return;

    const masterGroupId = await this._resolveGroupingEntityId(masterObj, masterId);
    if (!masterGroupId) return;

    const targetObj = this._findEntityObjByAnyId(targetId) || this.entityObjs.find(e => e.entity_id === targetId);
    if (!targetObj) return;

    const targetGroupId = await this._resolveGroupingEntityId(targetObj, targetId);
    if (!targetGroupId) return;

    const masterState = masterGroupId ? this.hass.states[masterGroupId] : null;
    const members = Array.isArray(masterState?.attributes?.group_members)
      ? masterState.attributes.group_members
      : [];
    const grouped = members.includes(targetGroupId);

    // If unjoining the active master:
    if (targetId === masterId || targetGroupId === masterGroupId) {
      const remainingMembers = members.filter(
        (m) => m !== masterGroupId && m !== masterId && m !== targetId
      );
      if (remainingMembers.length === 0) {
        const groupMembersInConfig = this.entityIds.filter((eId) => {
          if (eId === targetId || eId === masterId) return false;
          return this._getGroupKey(eId) === masterId;
        });
        remainingMembers.push(...groupMembersInConfig);
      }
      const hasMaTransferService = Boolean(this.hass?.services?.music_assistant?.transfer_queue);

      const activeMaState = this._getMusicAssistantState?.();
      const sourceMaId =
        (activeMaState &&
          this._looksLikeMusicAssistantState?.(activeMaState) &&
          activeMaState.entity_id) ||
        this._getActualResolvedMaEntityForState?.(masterIdx) ||
        masterGroupId;
      const sourceState = this.hass?.states?.[sourceMaId] || masterState;
      const isSourceMa = this._queueController?.isTargetMusicAssistant
        ? this._queueController.isTargetMusicAssistant({
            maEntityId: sourceMaId,
            entityId: masterId,
            mainEntityId: masterId,
          })
        : Boolean(
            (sourceState && this._looksLikeMusicAssistantState?.(sourceState)) ||
            isMusicAssistantEntity(sourceState)
          );

      // Only unjoin master if multiple members are playing and transfer_queue is supported
      if (remainingMembers.length === 0 || !hasMaTransferService || !isSourceMa) {
        return;
      }

      await this._handoffCoordinator({
        remainingMembers,
        sourceMaId,
        preventAutoSelect: false,
      });
      return;
    }

    if (grouped) {
      await unjoinPlayer(this.hass, targetGroupId);
      this._lastGroupingMasterId = masterId || targetId;
    } else {
      const targetGroupKey = this._getGroupKey(targetId);
      const targetMasterId = targetGroupKey || targetId;
      const targetMasterIdx = this.entityIds.indexOf(targetMasterId);
      const targetMasterObj = targetMasterIdx >= 0 ? this.entityObjs[targetMasterIdx] : null;
      const targetMasterGroupId =
        (targetMasterObj ? await this._resolveGroupingEntityId(targetMasterObj, targetMasterId) : null) ||
        this._getGroupingEntityIdByEntityId(targetMasterId) ||
        targetMasterId;
      const targetMasterState = targetMasterGroupId ? this.hass?.states?.[targetMasterGroupId] : null;
      let targetGroupMembers = Array.isArray(targetMasterState?.attributes?.group_members)
        ? targetMasterState.attributes.group_members
        : [];
      if (targetGroupMembers.length === 0 && targetGroupKey !== targetId) {
        targetGroupMembers = [targetMasterGroupId, targetGroupId];
      }
      const isTargetInEstablishedGroup =
        targetGroupMembers.length > 1 || (targetGroupKey && targetGroupKey !== targetId);

      if (isTargetInEstablishedGroup && !targetGroupMembers.includes(masterGroupId)) {
        const isActivePlaying = this._isEntityPlaying(masterState);
        const isTargetGroupPlaying =
          this._isEntityPlaying(targetMasterState) ||
          targetGroupMembers.some((m) => this._isEntityPlaying(this.hass?.states?.[m]));
        const areBothPlaying = isActivePlaying && isTargetGroupPlaying;

        if (areBothPlaying && !this._areEntitiesPlayingSameMedia(masterState, targetMasterState)) {
          // Playback conflict: both playing different things
          return;
        }

        if (isActivePlaying && !isTargetGroupPlaying) {
          // Active player is playing on its own, target group is not playing.
          // Start playing what's in active player on the whole group.
          const toJoin = [...new Set(targetGroupMembers.filter((m) => m && m !== masterGroupId))];
          if (toJoin.length > 0) {
            await joinPlayers(this.hass, masterGroupId, toJoin);
          }
          this._lastGroupingMasterId = masterId;
        } else {
          // Group is playing (or neither is playing, or both playing same media).
          // Active player starts playing what the group is playing by joining into the group.
          await joinPlayers(this.hass, targetMasterGroupId, [masterGroupId]);
          this._lastGroupingMasterId = targetMasterId;
        }
      } else {
        await joinPlayers(this.hass, masterGroupId, [targetGroupId]);
        this._lastGroupingMasterId = masterId || targetId;
      }
    }
    if (this.triggerRender) {
      this.triggerRender();
    } else {
      this.requestUpdate?.();
    }
  }

  /**
   * Performs coordinator handoff and regroups followers when unjoining a master player.
   * @param {Object} options
   * @param {string[]} options.remainingMembers
   * @param {string} options.sourceMaId
   * @param {boolean} [options.preventAutoSelect=false]
   * @returns {Promise<void>}
   */
  async _handoffCoordinator({ remainingMembers, sourceMaId, preventAutoSelect = false }) {
    if (!remainingMembers || remainingMembers.length === 0) return;

    // Elect successor from remaining members
    const successorGroupId = remainingMembers[0];
    const successorEntityId =
      this.entityIds.find((eId) => eId === successorGroupId) ||
      this.entityIds.find((eId) => {
        const gId = this._getGroupingEntityIdByEntityId(eId);
        return gId === successorGroupId;
      }) ||
      successorGroupId;
    const successorIdx = this.entityIds.indexOf(successorEntityId);
    const successorMaId =
      (successorIdx >= 0 ? this._getActualResolvedMaEntityForState?.(successorIdx) : null) ||
      successorGroupId;
    const successorName =
      (successorEntityId && this.getChipName(successorEntityId)) ||
      (successorGroupId && this.getChipName(successorGroupId)) ||
      getEntityName(this.hass, successorEntityId || successorGroupId) ||
      successorEntityId ||
      successorGroupId ||
      "player";

    const otherMembers = remainingMembers.slice(1);
    const hasOtherMembers = otherMembers.length > 0;

    const pendingTemplate =
      localize("card.grouping.transferring_coordinator") ||
      "Transferring playback to {player}...";
    const pendingMessage = pendingTemplate.includes("{player}")
      ? pendingTemplate.replace("{player}", successorName)
      : `${pendingTemplate} ${successorName}`;
    const successTemplate =
      localize("card.grouping.transfer_success") || "Queue sent to {player}.";
    const successMessage = successTemplate.includes("{player}")
      ? successTemplate.replace("{player}", successorName)
      : `${successTemplate} ${successorName}`;

    const targetPayload = {
      index: successorIdx,
      entityId: successorEntityId,
      maEntityId: successorMaId,
      sourceMaId,
      name: successorName,
      preventAutoSelect,
      pendingMessage,
      deferSuccess: hasOtherMembers,
    };

    await this._transferQueueTo(targetPayload);

    // If transfer succeeded, keep other members grouped with the new master
    if (this._transferQueueStatus?.type !== "error") {
      if (hasOtherMembers) {
        this._transferQueueStatus = {
          type: "pending",
          message: (
            localize("card.grouping.regrouping") ||
            "Regrouping speakers with {player}..."
          ).replace("{player}", successorName),
        };
        if (this.triggerRender) {
          this.triggerRender();
        } else {
          this.requestUpdate?.();
        }
        try {
          await joinPlayers(this.hass, successorGroupId, otherMembers);
          this._transferQueueStatus = {
            type: "success",
            message: successMessage,
          };
          this._queueController?.scheduleTransferQueueAutoClose?.(2000);
        } catch (err) {
          this._transferQueueStatus = {
            type: "error",
            message: err?.message || "Failed to regroup speakers.",
          };
          this._queueController?.scheduleTransferQueueAutoClose?.(4000);
        }
      } else {
        this._transferQueueStatus = {
          type: "success",
          message: successMessage,
        };
        this._queueController?.scheduleTransferQueueAutoClose?.(2000);
      }
      this._lastGroupingMasterId = successorEntityId;
      if (this.triggerRender) {
        this.triggerRender();
      } else {
        this.requestUpdate?.();
      }
    }
  }

  // Remove an individual group member from its group, regardless of what entity is active
  async _unjoinGroupMember(targetId) {
    const targetObj =
      this._findEntityObjByAnyId(targetId) || this.entityObjs.find((e) => e.entity_id === targetId);
    if (!targetObj) return;

    const targetGroupId = await this._resolveGroupingEntityId(targetObj, targetId);
    if (!targetGroupId) return;

    const targetGroupKey = this._getGroupKey(targetId);
    const targetMasterId = targetGroupKey || targetId;
    const isMasterOfGroup = targetId === targetMasterId || targetGroupId === targetMasterId;

    if (isMasterOfGroup) {
      const targetMasterIdx = this.entityIds.indexOf(targetMasterId);
      const targetMasterObj = targetMasterIdx >= 0 ? this.entityObjs[targetMasterIdx] : null;
      const targetMasterGroupId =
        (targetMasterObj ? await this._resolveGroupingEntityId(targetMasterObj, targetMasterId) : null) ||
        this._getGroupingEntityIdByEntityId(targetMasterId) ||
        targetMasterId;
      const masterState =
        (targetMasterGroupId ? this.hass?.states?.[targetMasterGroupId] : null) ||
        (targetMasterId ? this.hass?.states?.[targetMasterId] : null);
      const members = Array.isArray(masterState?.attributes?.group_members)
        ? masterState.attributes.group_members
        : [];
      const remainingMembers = members.filter(
        (m) => m !== targetMasterGroupId && m !== targetMasterId && m !== targetId
      );
      if (remainingMembers.length === 0) {
        const groupMembersInConfig = this.entityIds.filter((eId) => {
          if (eId === targetId || eId === targetMasterId) return false;
          return this._getGroupKey(eId) === targetMasterId;
        });
        remainingMembers.push(...groupMembersInConfig);
      }
      const hasMaTransferService = Boolean(this.hass?.services?.music_assistant?.transfer_queue);

      const targetMaId =
        (targetMasterIdx >= 0 ? this._getActualResolvedMaEntityForState?.(targetMasterIdx) : null) ||
        targetMasterGroupId;
      const targetState = this.hass?.states?.[targetMaId] || masterState;
      const isTargetMa = this._queueController?.isTargetMusicAssistant
        ? this._queueController.isTargetMusicAssistant({
            maEntityId: targetMaId,
            entityId: targetMasterId,
            mainEntityId: targetMasterId,
          })
        : Boolean(
            (targetState && this._looksLikeMusicAssistantState?.(targetState)) ||
            isMusicAssistantEntity(targetState)
          );

      if (remainingMembers.length > 0 && hasMaTransferService && isTargetMa) {
        await this._handoffCoordinator({
          remainingMembers,
          sourceMaId: targetMaId,
          preventAutoSelect: targetId !== this.currentEntityId,
        });
      } else {
        await unjoinPlayer(this.hass, targetGroupId);
      }
    } else {
      await unjoinPlayer(this.hass, targetGroupId);
    }

    if (this.triggerRender) {
      this.triggerRender();
    } else {
      this.requestUpdate?.();
    }
  }


  // Card editor support 
  static getConfigElement() {
    return document.createElement("yet-another-media-player-editor");
  }
  static getStubConfig(hass, entities) {
    return {
      entities: (entities || []).filter(e => e.startsWith("media_player.")).slice(0, 2),
      disable_mass_queue: false,
    };
  }

  // Group all supported entities to current master
  async _groupAll() {
    let masterId = this._getGroupingMasterId();
    let masterIdx = masterId ? this.entityIds.indexOf(masterId) : -1;
    let masterObj = masterIdx >= 0 ? this.entityObjs[masterIdx] : null;

    let masterGroupId = masterObj ? await this._resolveGroupingEntityId(masterObj, masterId) : null;
    let masterState = masterGroupId ? this.hass.states[masterGroupId] : null;

    // If current master is not group capable or unavailable, fallback to first available group-capable player
    if (!masterState || !this._isGroupCapable(masterState) || masterState.state === "unavailable") {
      const fallbackIdx = this.entityIds.findIndex((id, idx) => {
        const gId = this._getGroupingEntityId(idx);
        const st = this.hass?.states?.[gId] || this.hass?.states?.[id];
        return st && st.state !== "unavailable" && this._isGroupCapable(st);
      });
      if (fallbackIdx >= 0) {
        masterId = this.entityIds[fallbackIdx];
        masterObj = this.entityObjs[fallbackIdx];
        masterGroupId = await this._resolveGroupingEntityId(masterObj, masterId);
        masterState = masterGroupId ? this.hass.states[masterGroupId] : null;
      }
    }

    if (!masterState || !this._isGroupCapable(masterState) || masterState.state === "unavailable") return;

    // Get all other entities that support grouping and are not already grouped with master
    const alreadyGrouped = Array.isArray(masterState.attributes?.group_members)
      ? masterState.attributes.group_members
      : [];

    // Build list of resolved MA entities to join
    const toJoin = [];
    for (const id of this.entityIds) {
      if (id === masterId) continue;

      const obj = this.entityObjs.find(e => e.entity_id === id);
      if (!obj) continue;

      const resolvedGroupId = await this._resolveGroupingEntityId(obj, id);
      if (!resolvedGroupId) continue;

      const st = this.hass.states[resolvedGroupId];
      const mainSt = id !== resolvedGroupId ? this.hass?.states?.[id] : null;
      const isUnavailable =
        st?.state === "unavailable" ||
        (mainSt && mainSt.state === "unavailable");

      if (
        st &&
        !isUnavailable &&
        this._isGroupCapable(st) &&
        !alreadyGrouped.includes(resolvedGroupId)
      ) {
        toJoin.push(resolvedGroupId);
      }
    }
    if (toJoin.length > 0) {
      await joinPlayers(this.hass, masterGroupId, toJoin);
    }
    // After grouping, keep the master set if still valid
    this._lastGroupingMasterId = masterId || this.currentEntityId;
    if (this.triggerRender) {
      this.triggerRender();
    } else {
      this.requestUpdate?.();
    }
    // Remain in grouping sheet
  }

  // Ungroup all members from specified master (or all entities across all groups if not provided)
  async _ungroupAll(targetMasterId = null) {
    if (targetMasterId) {
      const masterIdx = this.entityIds.indexOf(targetMasterId);
      const masterObj = masterIdx >= 0 ? this.entityObjs[masterIdx] : null;

      const masterGroupId =
        (masterObj && (await this._resolveGroupingEntityId(masterObj, targetMasterId))) ||
        this._getGroupingEntityIdByEntityId(targetMasterId) ||
        targetMasterId;
      if (!masterGroupId) return;
      const masterState = this.hass?.states?.[masterGroupId];
      if (!this._isGroupCapable(masterState)) return;

      const members = Array.isArray(masterState.attributes?.group_members)
        ? masterState.attributes.group_members
        : [];
      // Only unjoin follower members (exclude the coordinator itself to avoid invalid coordinator unjoin errors)
      const toUnjoin = members.filter(id => {
        if (id === masterGroupId) return false;
        const st = this.hass?.states?.[id];
        return !st || this._isGroupCapable(st);
      });
      // Unjoin each follower individually
      for (const id of toUnjoin) {
        await unjoinPlayer(this.hass, id);
      }
      // After ungrouping, keep the master set if still valid (may now be solo)
      if (targetMasterId === this.currentEntityId) {
        this._lastGroupingMasterId = targetMasterId;
      }
      if (this.triggerRender) {
        this.triggerRender();
      } else {
        this.requestUpdate?.();
      }
      return;
    }

    // Ungroup all entities in the list across all groups
    const followersToUnjoin = new Set();
    const entityList = this.entityIds || [];

    for (let idx = 0; idx < entityList.length; idx++) {
      const id = entityList[idx];
      const obj = this.entityObjs?.[idx] || null;
      const groupId =
        (obj && (await this._resolveGroupingEntityId(obj, id))) ||
        this._getGroupingEntityIdByEntityId(id) ||
        id;
      const state = this.hass?.states?.[groupId];
      if (!state) continue;

      const members = Array.isArray(state.attributes?.group_members)
        ? state.attributes.group_members
        : [];

      if (members.length > 1) {
        // Coordinator is the first member in group_members
        const coordinator = members[0];
        for (const m of members) {
          if (m !== coordinator) {
            const memberState = this.hass?.states?.[m];
            if (!memberState || this._isGroupCapable(memberState)) {
              followersToUnjoin.add(m);
            }
          }
        }
      }

      // If this entity itself is a follower of another group
      const groupKey = this._getGroupKey(id);
      if (groupKey && groupKey !== id) {
        if (this._isGroupCapable(state)) {
          followersToUnjoin.add(groupId);
        }
      }
    }

    // Unjoin each follower individually
    for (const id of followersToUnjoin) {
      await unjoinPlayer(this.hass, id);
    }

    this._lastGroupingMasterId = this.currentEntityId;
    if (this.triggerRender) {
      this.triggerRender();
    } else {
      this.requestUpdate?.();
    }
    // Remain in grouping sheet
  }

  // Synchronize all group member volumes to match the master
  _syncGroupVolume() {
    const masterId = this._getGroupingMasterId();
    if (!masterId) return;

    const masterIdx = this.entityIds.indexOf(masterId);
    if (masterIdx === -1) return;

    const masterGroupId = this._getGroupingEntityId(masterIdx);
    const masterState = masterGroupId ? this.hass.states[masterGroupId] : null;

    if (!masterState || !this._isGroupCapable(masterState)) return;

    // Get master volume logic matching the renderer
    const masterVolEntity = this._getVolumeEntity(masterIdx) || masterGroupId;
    const masterVolState = this.hass.states[masterVolEntity];
    const masterVol = Number(masterVolState?.attributes?.volume_level);

    if (isNaN(masterVol)) return;

    const members = Array.isArray(masterState.attributes.group_members)
      ? masterState.attributes.group_members
      : [];

    const groupingIdToIdx = new Map();
    this.entityObjs.forEach((obj, i) => {
      groupingIdToIdx.set(this._getGroupingEntityId(i), i);
    });

    for (const memberGroupId of members) {
      if (memberGroupId === masterGroupId) continue;

      const foundIdx = groupingIdToIdx.get(memberGroupId);

      if (foundIdx !== undefined) {
        const targetVolEntity = this._getVolumeEntity(foundIdx) || memberGroupId;
        setVolume(this.hass, targetVolEntity, masterVol);
      } else {
        // Fallback: if we can't find a configured entity, just try setting volume on the group member ID acting as an entity
        setVolume(this.hass, memberGroupId, masterVol);
      }
    }
  }

  // Get all resolved entities for the current chip (main, MA, volume)
  _getResolvedEntitiesForCurrentChip() {
    const entities = new Set();
    const idx = this._selectedIndex;
    const obj = this.entityObjs[idx];

    if (!obj) return [];

    // Add main entity
    entities.add(obj.entity_id);

    // Add resolved MA entity if different from main
    const maEntity = this._getActualResolvedMaEntityForState(idx);
    if (maEntity && maEntity !== obj.entity_id) {
      entities.add(maEntity);
    }

    // Add resolved volume entity if different from main and MA
    const volEntity = this._getVolumeEntity(idx);
    if (volEntity && volEntity !== obj.entity_id && volEntity !== maEntity) {
      entities.add(volEntity);
    }

    return Array.from(entities);
  }

  // Open more-info for a specific entity
  _openMoreInfoForEntity(entityId) {
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      detail: { entityId },
      bubbles: true,
      composed: true,
    }));
  }

  // Set the active entity override on demand for the current chip
  _setActiveEntityForCurrentChip(entityId) {
    const idx = this._selectedIndex;
    if (idx === undefined || idx < 0) return;

    if (!this._manualActiveEntityByChip) {
      this._manualActiveEntityByChip = {};
    }
    this._manualActiveEntityByChip[idx] = entityId;
    this._lastActiveEntityIdByChip[idx] = entityId;
    this._lastResolvedEntityIdByChip[idx] = entityId;

    // Reset playback linger for this chip
    if (this._playbackLingerByIdx?.[idx]) {
      delete this._playbackLingerByIdx[idx];
    }

    // Invalidate cached active playback entity
    this._cachedActivePlaybackEntityId = undefined;
    this._cachedActivePlaybackEntityKey = undefined;

    // Sync any sync_selected_entity actions with new active entity
    this._updateSelectedEntityHelper();

    this.requestUpdate();
  }

  // Read helper and select matching entity chip via select_entity actions
  _handleSelectEntityFromHelper() {
    if (this._isDualPaneSecondary || !this.hass || !this.config?.actions) return;

    if (!this._lastSelectEntityValues) {
      this._lastSelectEntityValues = new Map();
    }

    const selectActions = this.config.actions.filter(
      a => a.action === "select_entity" && a.sync_entity_helper
    );

    if (selectActions.length === 0) return;

    for (const action of selectActions) {
      const helperId = action.sync_entity_helper;
      const syncType = action.sync_entity_type || "yamp_entity";
      const helperValue = this.hass.states[helperId]?.state;

      if (!helperValue || helperValue === "unknown" || helperValue === "unavailable") continue;

      // Dedup: skip if we already processed this exact value
      const cacheKey = `${helperId}-${syncType}`;
      if (this._lastSelectEntityValues.get(cacheKey) === helperValue) continue;
      this._lastSelectEntityValues.set(cacheKey, helperValue);

      // Find the matching entity index
      let matchIdx = -1;
      for (let i = 0; i < this.entityIds.length; i++) {
        let candidateId;
        if (syncType === "yamp_main_entity") {
          candidateId = this.entityIds[i];
        } else if (syncType === "yamp_playback_entity") {
          candidateId = this._getActivePlaybackEntityId(i);
        } else {
          // yamp_entity: MA entity if configured, otherwise main entity
          candidateId = this._getActualResolvedMaEntityForState(i) || this.entityIds[i];
        }
        if (candidateId === helperValue) {
          matchIdx = i;
          break;
        }
      }

      if (matchIdx >= 0 && matchIdx !== this._selectedIndex) {
        this._onChipClick(matchIdx);
      }
    }
  }

  // Sync selected entity to configured helpers via actions
  _updateSelectedEntityHelper() {
    if (this._isDualPaneSecondary || !this.hass || !this.config?.actions) return;

    const idx = this._selectedIndex;
    if (idx === undefined || idx === null || !this.entityObjs[idx]) return;

    // Use a map to track last synced values per helper and sync type
    if (!this._lastSyncedActionValues) {
      this._lastSyncedActionValues = new Map();
    }

    // Find all sync_selected_entity actions
    const syncActions = this.config.actions.filter(
      a => a.action === "sync_selected_entity" && a.sync_entity_helper
    );

    if (syncActions.length === 0) return;

    for (const action of syncActions) {
      const helperId = action.sync_entity_helper;
      const syncType = action.sync_entity_type || "yamp_entity";

      let targetId;
      if (syncType === "yamp_main_entity") {
        targetId = this.entityIds[idx];
      } else if (syncType === "yamp_playback_entity") {
        targetId = this._getActivePlaybackEntityId(idx);
      } else {
        // yamp_entity (default): MA entity if configured, otherwise main entity
        targetId = this._getActualResolvedMaEntityForState(idx) || this.entityIds[idx];
      }

      if (!targetId) continue;

      // Check if we already synced this value for this helper/action combination
      const cacheKey = `${helperId}-${syncType}`;
      if (this._lastSyncedActionValues.get(cacheKey) === targetId) continue;

      // Check if the current state of the helper is already correct to avoid redundant calls
      const currentState = this.hass.states[helperId]?.state;
      if (currentState !== targetId) {
        this.hass.callService("input_text", "set_value", {
          entity_id: helperId,
          value: targetId
        });
      }
      this._lastSyncedActionValues.set(cacheKey, targetId);
    }
  }

}

customElements.define(
  "yet-another-media-player",
  /** @type {CustomElementConstructor} */ (/** @type {unknown} */ (YetAnotherMediaPlayerCard))
);
