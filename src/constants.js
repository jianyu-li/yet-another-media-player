// Supported feature flags
export const SUPPORT_PAUSE = 1;
export const SUPPORT_SEEK = 2;
export const SUPPORT_VOLUME_SET = 4;
export const SUPPORT_VOLUME_MUTE = 8;
export const SUPPORT_PREVIOUS_TRACK = 16;
export const SUPPORT_NEXT_TRACK = 32;
export const SUPPORT_TURN_ON = 128;
export const SUPPORT_TURN_OFF = 256;
export const SUPPORT_PLAY_MEDIA = 512;
export const SUPPORT_STOP = 4096;
export const SUPPORT_PLAY = 16384;
export const SUPPORT_SHUFFLE = 32768;
export const SUPPORT_GROUPING = 524288;
export const SUPPORT_REPEAT_SET = 262144;

export const GROUP_SELECTION_FEEDBACK_DURATION_MS = 1200;

export const DEFAULT_SKIP_SECONDS = 15;

export const SESSION_STORAGE_PREFIX = "yamp_session_players_";
export const SESSION_STORAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const ARTWORK_OVERRIDE_MATCH_KEYS = Object.freeze([
  "aspect_ratio",
  "media_title",
  "media_artist",
  "media_album_name",
  "media_content_id",
  "media_channel",
  "app_name",
  "media_content_type",
  "entity_id",
  "entity_state",
]);

export const ANDROIDTV_REMOTE_COMMAND_MAP = Object.freeze({
  up: "DPAD_UP",
  down: "DPAD_DOWN",
  left: "DPAD_LEFT",
  right: "DPAD_RIGHT",
  select: "DPAD_CENTER",
  back: "BACK",
  home: "HOME",
  menu: "MENU",
});

export {
  DEFAULT_PROGRESS_BAR_HEIGHT,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_VOLUME_STEP,
  DEFAULT_BACKGROUND_FADE,
  DEFAULT_LYRICS_BACKGROUND_FADE,
  DEFAULT_DUAL_PANE_MAIN_WIDTH,
  MIN_DUAL_PANE_MAIN_WIDTH,
  MAX_DUAL_PANE_MAIN_WIDTH,
  DEFAULT_ADAPTIVE_TEXT_TARGETS,
  DEFAULT_MENU_QUICK_BAR,
  BUILT_IN_MENU_OPTIONS,
  BUILT_IN_MENU_OPTION_SEARCH_KEYS,
  CANONICAL_MENU_OPTION_MAP,
  getBuiltInMenuEditorOptions,
  TEMPLATE_CONFIGS,
  CARD_CONFIG_DEFAULTS,
  ENTITY_CONFIG_DEFAULTS,
  TEMPLATE_SUPPORTED_FIELDS,
  isFieldTemplateSupported,
  getTemplatePresetDefaults,
  normalizeCardConfig,
  normalizeEntityConfig,
  normalizeCollapsedMode,
  normalizeCardLayout,
  normalizeMenuStyle,
  normalizeMenuQuickBar,
  normalizeCardType,
  normalizeDualPaneMainWidth,
  isOverlayCardType,
  isPlayerCardType,
  getDualPaneHiddenMenuOptions,
  resolveDualPaneConfig,
  buildSecondaryPaneConfig,
} from "./config-schema.js";
