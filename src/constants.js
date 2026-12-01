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

export const CANONICAL_MENU_OPTION_MAP = Object.freeze({
  more_info: "more_info",
  moreinfo: "more_info",
  search: "search",
  source: "source",
  sound_mode: "sound_mode",
  soundmode: "sound_mode",
  transfer_queue: "transfer_queue",
  queue: "transfer_queue",
  group_players: "group_players",
  group: "group_players",
  grouping: "group_players",
  players: "group_players",
  player: "group_players",
  remote_controls: "remote_controls",
  remote_control: "remote_controls",
  remote: "remote_controls",
  lyrics: "lyrics",
  show_lyrics: "lyrics",
  hide_lyrics: "lyrics",
  full_screen: "full_screen",
  fullscreen: "full_screen",
  announce: "announce",
  announcement: "announce",
  announcements: "announce",
});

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
  DEFAULT_ADAPTIVE_TEXT_TARGETS,
  TEMPLATE_CONFIGS,
  CARD_CONFIG_DEFAULTS,
  ENTITY_CONFIG_DEFAULTS,
  TEMPLATE_SUPPORTED_FIELDS,
  isFieldTemplateSupported,
  getTemplatePresetDefaults,
  normalizeCardConfig,
  normalizeEntityConfig,
  normalizeCollapsedMode,
} from "./config-schema.js";
