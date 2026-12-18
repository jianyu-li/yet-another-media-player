/**
 * Configuration schema and defaults for Yet Another Media Player (YAMP)
 *
 * Single source of truth for all card-level and entity-level configuration options,
 * default values, preset templates, and validation/normalization helpers.
 */

export const DEFAULT_PROGRESS_BAR_HEIGHT = 6;
export const DEFAULT_IDLE_TIMEOUT_MS = 60000;
export const DEFAULT_VOLUME_STEP = 0.05;
export const DEFAULT_BACKGROUND_FADE = 75;
export const DEFAULT_LYRICS_BACKGROUND_FADE = DEFAULT_BACKGROUND_FADE;
export const DEFAULT_DUAL_PANE_MAIN_WIDTH = 50;
export const MIN_DUAL_PANE_MAIN_WIDTH = 20;
export const MAX_DUAL_PANE_MAIN_WIDTH = 80;
export const DEFAULT_ADAPTIVE_TEXT_TARGETS = Object.freeze([
  "details",
  "menu",
  "action_chips",
  "lyrics",
]);
export const DEFAULT_MENU_QUICK_BAR = Object.freeze(["more_info", "search", "group_players"]);

/**
 * Predefined card configuration presets
 */
export const TEMPLATE_CONFIGS = Object.freeze({
  custom: {},
  large_modern: {
    match_theme: true,
    appearance: "automatic",
    control_layout: "modern",
    adaptive_controls: true,
    adaptive_text: true,
    adaptive_text_targets: DEFAULT_ADAPTIVE_TEXT_TARGETS,
    artwork_object_fit: "cover",
    extend_artwork: true,
    show_chip_row: "in_menu_on_idle",
    hold_to_pin: true,
    pin_search_headers: true,
    progress_bar_height: 16,
    search_view: "card",
    search_card_columns: 3,
    display_timestamps: true,
    details_alignment: "left",
  },
  crisp_clean: {
    match_theme: true,
    volume_mode: "stepper",
    hold_to_pin: true,
    volume_step: 0.05,
    show_chip_row: "in_menu",
    extend_artwork: true,
    search_results_sort: "play_count_desc",
    control_layout: "modern",
    dismiss_search_on_play: true,
    keep_filters_on_search: false,
    display_timestamps: true,
    search_view: "list",
    default_search_filter: "all",
    default_search_favorites: true,
    appearance: "automatic",
    details_alignment: "center",
    artwork_object_fit: "scaled-contain-alternate",
    progress_bar_height: 2,
  },
  minimal_mini: {
    match_theme: true,
    appearance: "automatic",
    always_collapsed: "mini",
    show_chip_row: "in_menu",
    details_alignment: "left",
    hold_to_pin: true,
    progress_bar_height: 2,
    volume_mode: "stepper",
    extend_artwork: true,
    blurred_artwork: true,
    hide_collapsed_artwork: true,
  },
  normal_mini: {
    match_theme: true,
    appearance: "automatic",
    always_collapsed: "mini",
    show_chip_row: "auto",
    details_alignment: "left",
    hold_to_pin: true,
    progress_bar_height: 2,
    volume_mode: "slider",
    extend_artwork: true,
    blurred_artwork: true,
  },
  tiny: {
    match_theme: true,
    appearance: "automatic",
    card_type: "tiny",
    always_collapsed: "tiny",
    blurred_artwork: true,
    progress_bar_height: 2,
  },
  dedicated_search: {
    match_theme: true,
    appearance: "automatic",
    card_type: "search",
    search_view: "card",
    hide_menu_player: true,
    hold_to_pin: true,
    show_chip_row: "in_menu",
    disable_autofocus: true,
  },
  dedicated_grouping: {
    match_theme: true,
    appearance: "automatic",
    card_type: "group_players",
    hide_menu_player: true,
    show_chip_row: "in_menu",
  },
  dedicated_players: {
    match_theme: true,
    appearance: "automatic",
    card_type: "group_players",
    hide_menu_player: true,
    show_chip_row: "in_menu",
  },
  players: {
    match_theme: true,
    appearance: "automatic",
    card_type: "group_players",
    hide_menu_player: true,
    show_chip_row: "in_menu",
  },
  group_players: {
    match_theme: true,
    appearance: "automatic",
    card_type: "group_players",
    hide_menu_player: true,
    show_chip_row: "in_menu",
  },
  quick_and_easy: {
    match_theme: true,
    appearance: "automatic",
    always_show_quick_group: true,
    show_chip_row: "always",
    dismiss_search_on_play: true,
    extend_artwork: true,
    show_volume_overlay: true,
    hold_to_pin: true,
  },
  huge_yamp: {
    match_theme: true,
    appearance: "automatic",
    control_layout: "modern",
    adaptive_controls: true,
    adaptive_text: true,
    adaptive_text_targets: DEFAULT_ADAPTIVE_TEXT_TARGETS,
    progress_bar_height: 48,
    display_timestamps: true,
    artwork_object_fit: "cover",
    extend_artwork: true,
    search_view: "card",
    search_card_columns: 2,
    show_volume_overlay: true,
  },
  landscape: {
    card_layout: "landscape",
    control_layout: "modern",
    extend_artwork: true,
    adaptive_text: true,
    adaptive_text_targets: ["details"],
    display_timestamps: true,
    disable_mass_queue: false,
  },
  i_challenge_you_to: {
    disable_mass_queue: false,
    dual_pane: "search",
    background_fade: 75,
    extend_artwork: true,
    hold_to_pin: true,
    appearance: "automatic",
    control_layout: "modern",
    alternate_progress_bar: true,
    search_view: "card",
    show_chip_row: "in_menu",
    artwork_object_fit: "scaled-contain",
    disable_autofocus: true,
    menu_artwork_gradient: false,
    disable_artwork_gradient: false,
    details_alignment: "center",
    card_type: "default",
    match_theme: true,
    card_layout: "standard",
    search_card_columns: 4,
    always_collapsed: "standard",
    card_height: 500,
  },
});

/**
 * Card-level default values
 */
export const CARD_CONFIG_DEFAULTS = Object.freeze({
  card_id: "",
  template: "custom",
  appearance: "automatic",
  card_type: "standard",
  card_layout: "standard",
  dual_pane: false,
  dual_pane_card_type: "",
  dual_pane_main_width: DEFAULT_DUAL_PANE_MAIN_WIDTH,
  control_layout: "classic",
  volume_mode: "slider",
  volume_step: DEFAULT_VOLUME_STEP,
  hold_to_pin: false,
  show_chip_row: "always",
  idle_timeout_ms: DEFAULT_IDLE_TIMEOUT_MS,
  idle_screen: "default",
  idle_image: "",
  background_image: "",
  font_color: "",
  background_position: "center center",
  background_fit: "cover",
  artwork_position: "top center",
  artwork_object_fit: "cover",
  extend_artwork: false,
  blurred_artwork: false,
  hide_collapsed_artwork: false,
  disable_artwork_gradient: false,
  match_theme: false,
  search_view: "card",
  search_card_columns: 2,
  search_results_sort: "play_count_desc",
  default_search_filter: "all",
  default_search_favorites: false,
  pin_search_headers: false,
  progress_bar_height: DEFAULT_PROGRESS_BAR_HEIGHT,
  display_timestamps: false,
  adaptive_controls: false,
  adaptive_text: false,
  details_alignment: "left",
  keep_filters_on_search: false,
  dismiss_search_on_play: false,
  disable_autofocus: false,
  show_volume_overlay: false,
  hold_title_for_volume: false,
  always_show_quick_group: false,
  always_collapsed: "standard",
  menu_style: "hybrid",
  menu_quick_bar: DEFAULT_MENU_QUICK_BAR,
  hide_menu_player: false,
  hide_active_entity_label: false,
  hide_active_entity_label_on_idle: false,
  swap_pause_for_stop: false,
  show_album: true,
  background_fade: DEFAULT_BACKGROUND_FADE,
  lyrics_background_fade: DEFAULT_LYRICS_BACKGROUND_FADE,
  menu_artwork_gradient: false,
  lock_screen_controls: false,
  full_screen: false,
  show_player_search: true,
  auto_add_playing_entities: false,
  auto_add_exclude: [],
  lrclib_url: "",
  music_assistant_username: "",
  tts_entity: "",
  announcement_presets: [],
});

/**
 * Entity-level default values
 */
export const ENTITY_CONFIG_DEFAULTS = Object.freeze({
  name: "",
  icon: "",
  prefer_ma_metadata: "",
  show_idle_artwork_when_not_playing: false,
  volume_mode: "slider",
  volume_step: DEFAULT_VOLUME_STEP,
  control_layout: "classic",
  progress_bar_height: DEFAULT_PROGRESS_BAR_HEIGHT,
});

/**
 * Set of configuration field names that support Jinja and JS templates
 */
export const TEMPLATE_SUPPORTED_FIELDS = Object.freeze(
  new Set([
    "card_height",
    "artwork_override",
    "name",
    "icon",
    "action_in_menu",
    "placement",
    "hide_controls",
    "lyrics",
    "title",
    "subtitle",
    "idle_artwork",
    "idle_image",
    "background_image",
    "font_color",
    "background_fade",
    "lyrics_background_fade",
    "lock_screen_controls",
    "full_screen",
    "show_chip_row",
    "always_collapsed",
    "card_layout",
    "control_layout",
    "music_assistant_entity",
    "music_assistant_username",
    "volume_entity",
    "remote_entity",
    "remote_platform",
    "remote_commands",
    "disable_auto_select",
    "dual_pane",
    "lrclib_url",
  ])
);

/**
 * Check if a configuration key supports templating
 * @param {string} fieldName
 * @returns {boolean}
 */
export function isFieldTemplateSupported(fieldName) {
  return TEMPLATE_SUPPORTED_FIELDS.has(fieldName);
}

/**
 * Normalize collapsed mode value to "standard" | "mini" | "tiny"
 * @param {any} value
 * @returns {"standard" | "mini" | "tiny"}
 */
export function normalizeCollapsedMode(value) {
  if (value === true) return "mini";
  if (value === false || value === undefined || value === null || value === "") return "standard";
  if (typeof value === "string") {
    const s = value.trim().toLowerCase();
    if (s === "tiny" || s === "tiny_player" || s === "tiny-player") {
      return "tiny";
    }
    if (
      s === "mini" ||
      s === "collapsed" ||
      s === "true" ||
      s === "1" ||
      s === "on" ||
      s === "yes"
    ) {
      return "mini";
    }
    if (
      s === "standard" ||
      s === "default" ||
      s === "false" ||
      s === "0" ||
      s === "off" ||
      s === "no"
    ) {
      return "standard";
    }
    return "standard";
  }
  return "standard";
}

const VALID_LANDSCAPE_LAYOUTS = new Set([
  "landscape",
  "horizontal",
  "side_by_side",
  "side-by-side",
]);

/**
 * Normalize card_layout value to "standard" | "landscape"
 * @param {any} value
 * @returns {"standard" | "landscape"}
 */
export function normalizeCardLayout(value) {
  if (typeof value !== "string") return "standard";
  const normalized = value.trim().toLowerCase();
  if (VALID_LANDSCAPE_LAYOUTS.has(normalized)) {
    return "landscape";
  }
  return "standard";
}

const VALID_MENU_STYLES = new Set(["hybrid", "grid", "grouped", "list"]);

/**
 * Normalize menu_style value to "hybrid" | "grid" | "grouped" | "list"
 * @param {any} value
 * @returns {"hybrid" | "grid" | "grouped" | "list"}
 */
export function normalizeMenuStyle(value) {
  if (typeof value !== "string") return "hybrid";
  const normalized = value.trim().toLowerCase();
  if (VALID_MENU_STYLES.has(normalized)) {
    return /** @type {"hybrid" | "grid" | "grouped" | "list"} */ (normalized);
  }
  return "hybrid";
}

/**
 * Single source of truth for all built-in options menu items.
 * Drives `CANONICAL_MENU_OPTION_MAP`, editor dropdowns (`menu_quick_bar` & `hidden_menu_options`),
 * editor search keywords, and unit-test parity guards against `collectBuiltInMenuItems`.
 * @type {ReadonlyArray<{
 *   id: string,
 *   labelKey: string,
 *   secondaryLabelKey?: string,
 *   fallbackLabel: string,
 *   aliases?: readonly string[],
 * }>}
 */
export const BUILT_IN_MENU_OPTIONS = Object.freeze([
  Object.freeze({
    id: "more_info",
    labelKey: "card.menu.more_info",
    fallbackLabel: "More Info",
  }),
  Object.freeze({
    id: "search",
    labelKey: "common.search",
    fallbackLabel: "Search",
  }),
  Object.freeze({
    id: "source",
    labelKey: "card.menu.source",
    fallbackLabel: "Source",
  }),
  Object.freeze({
    id: "sound_mode",
    labelKey: "card.menu.sound_mode",
    fallbackLabel: "Sound Mode",
  }),
  Object.freeze({
    id: "group_players",
    labelKey: "card.menu.players",
    secondaryLabelKey: "card.menu.group_players",
    fallbackLabel: "Players",
    aliases: Object.freeze(["players", "group", "grouping", "player"]),
  }),
  Object.freeze({
    id: "remote_controls",
    labelKey: "card.menu.remote_controls",
    fallbackLabel: "Remote",
    aliases: Object.freeze(["remote_control", "remote"]),
  }),
  Object.freeze({
    id: "announce",
    labelKey: "card.menu.announce",
    fallbackLabel: "Announce",
    aliases: Object.freeze(["announcement", "announcements", "tts"]),
  }),
  Object.freeze({
    id: "lyrics",
    labelKey: "card.sections.lyrics",
    fallbackLabel: "Lyrics",
    aliases: Object.freeze(["show_lyrics", "hide_lyrics"]),
  }),
  Object.freeze({
    id: "full_screen",
    labelKey: "card.menu.full_screen",
    fallbackLabel: "Full Screen",
  }),
  Object.freeze({
    id: "crossfade",
    labelKey: "card.menu.crossfade",
    fallbackLabel: "Crossfade",
    aliases: Object.freeze(["cross-fade", "cross fade"]),
  }),
  Object.freeze({
    id: "autoplay",
    labelKey: "card.menu.autoplay",
    fallbackLabel: "Autoplay",
    aliases: Object.freeze(["auto-play", "auto play"]),
  }),
  Object.freeze({
    id: "night_mode",
    labelKey: "card.menu.night_mode",
    fallbackLabel: "Night Mode",
  }),
  Object.freeze({
    id: "speech_enhancement",
    labelKey: "card.menu.speech_enhancement",
    fallbackLabel: "Speech Enhancement",
  }),
  Object.freeze({
    id: "loudness",
    labelKey: "card.menu.loudness",
    fallbackLabel: "Loudness",
  }),
]);

/** @type {Record<string, string>} */
const canonicalMenuOptionMap = {
  // Legacy option kept for backwards compatibility with existing user configs
  transfer_queue: "transfer_queue",
  queue: "transfer_queue",
};
for (const opt of BUILT_IN_MENU_OPTIONS) {
  canonicalMenuOptionMap[opt.id] = opt.id;
  canonicalMenuOptionMap[opt.id.replace(/_/g, "-")] = opt.id;
  canonicalMenuOptionMap[opt.id.replace(/_/g, " ")] = opt.id;
  canonicalMenuOptionMap[opt.id.replace(/_/g, "")] = opt.id;
  if (Array.isArray(opt.aliases)) {
    for (const alias of opt.aliases) {
      canonicalMenuOptionMap[alias.toLowerCase()] = opt.id;
    }
  }
}

export const CANONICAL_MENU_OPTION_MAP = Object.freeze(canonicalMenuOptionMap);

/**
 * Space-joined search keywords covering all built-in menu options and single-token aliases.
 * @type {string}
 */
export const BUILT_IN_MENU_OPTION_SEARCH_KEYS = (() => {
  const keys = new Set(["transfer_queue"]);
  for (const opt of BUILT_IN_MENU_OPTIONS) {
    keys.add(opt.id);
    if (Array.isArray(opt.aliases)) {
      for (const alias of opt.aliases) {
        if (!alias.includes(" ")) {
          keys.add(alias.toLowerCase());
        }
      }
    }
  }
  return Array.from(keys).join(" ");
})();

/**
 * Build localized selector options for editor dropdowns (`menu_quick_bar` and `hidden_menu_options`).
 * @param {(key: string) => string} localizeFn
 * @returns {Array<{ value: string, label: string }>}
 */
export function getBuiltInMenuEditorOptions(localizeFn) {
  return BUILT_IN_MENU_OPTIONS.map((opt) => ({
    value: opt.id,
    label:
      localizeFn(opt.labelKey) ||
      (opt.secondaryLabelKey ? localizeFn(opt.secondaryLabelKey) : "") ||
      opt.fallbackLabel,
  }));
}

/**
 * Normalize menu_quick_bar favorites list while preserving user order.
 * @param {any} value
 * @returns {string[]}
 */
export function normalizeMenuQuickBar(value) {
  if (value === undefined || value === null) {
    return [...DEFAULT_MENU_QUICK_BAR];
  }

  /** @type {string[]} */
  let rawItems;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    rawItems = trimmed
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  } else if (Array.isArray(value)) {
    rawItems = value
      .filter((item) => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  } else {
    return [...DEFAULT_MENU_QUICK_BAR];
  }

  const seen = new Set();
  /** @type {string[]} */
  const result = [];
  for (const item of rawItems) {
    const canonical = CANONICAL_MENU_OPTION_MAP[item.toLowerCase()] || item;
    const dedupeKey = canonical.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(canonical);
  }
  return result;
}

/**
 * Get defaults for a specific template preset
 * @param {string} [templateName]
 * @returns {Record<string, any>}
 */
export function getTemplatePresetDefaults(templateName = "custom") {
  if (!templateName || typeof templateName !== "string") return {};
  const norm = templateName
    .toLowerCase()
    .trim()
    .replace(/[-\s]+/g, "_");
  if (
    norm === "players" ||
    norm === "player" ||
    norm === "dedicated_players" ||
    norm === "group_players" ||
    norm === "dedicated_grouping" ||
    norm === "transfer_queue" ||
    norm === "dedicated_transfer_queue"
  ) {
    return TEMPLATE_CONFIGS.dedicated_grouping;
  }
  if (norm === "search" || norm === "dedicated_search") {
    return TEMPLATE_CONFIGS.dedicated_search;
  }
  if (norm === "tiny" || norm === "tiny_player" || norm === "tiny-player") {
    return TEMPLATE_CONFIGS.tiny;
  }
  if (norm === "land_ho" || norm === "landscape") {
    return TEMPLATE_CONFIGS.landscape;
  }
  const normNoEllipsis = norm.replace(/\.+$/, "");
  if (
    normNoEllipsis === "i_challenge_you_to" ||
    normNoEllipsis === "i_challenge_you" ||
    norm === "dual_pane"
  ) {
    return TEMPLATE_CONFIGS.i_challenge_you_to;
  }
  return TEMPLATE_CONFIGS[norm] || TEMPLATE_CONFIGS[templateName] || {};
}

/**
 * Normalize and apply template presets & defaults to a raw card config
 * @param {Record<string, any>} rawConfig
 * @returns {Record<string, any>}
 */
export function normalizeCardConfig(rawConfig = {}) {
  const templateName = rawConfig.template || "custom";
  const templateBase = getTemplatePresetDefaults(templateName);
  const definedRaw = Object.fromEntries(
    Object.entries(rawConfig).filter(([, v]) => v !== undefined)
  );
  const normalized = /** @type {Record<string, any>} */ ({
    ...CARD_CONFIG_DEFAULTS,
    ...templateBase,
    ...definedRaw,
  });
  if (definedRaw.lyrics_background_fade !== undefined && definedRaw.background_fade === undefined) {
    normalized.background_fade = definedRaw.lyrics_background_fade;
  } else if (
    definedRaw.background_fade !== undefined &&
    definedRaw.lyrics_background_fade === undefined
  ) {
    normalized.lyrics_background_fade = definedRaw.background_fade;
  }
  if (
    templateBase.card_type &&
    (!definedRaw.card_type ||
      definedRaw.card_type === "default" ||
      definedRaw.card_type === "standard")
  ) {
    normalized.card_type = templateBase.card_type;
  }
  if (normalized.card_type === "tiny_player" || normalized.card_type === "tiny-player") {
    normalized.card_type = "tiny";
  }
  const collapsedVal = normalized.always_collapsed;
  const isCollapsedTemplate =
    typeof collapsedVal === "string" &&
    (collapsedVal.includes("{{") ||
      collapsedVal.includes("{%") ||
      collapsedVal.trim().startsWith("[[["));
  if (!isCollapsedTemplate) {
    normalized.always_collapsed = normalizeCollapsedMode(collapsedVal);
  }
  const cardLayoutVal = normalized.card_layout;
  const isCardLayoutTemplate =
    typeof cardLayoutVal === "string" &&
    (cardLayoutVal.includes("{{") ||
      cardLayoutVal.includes("{%") ||
      cardLayoutVal.trim().startsWith("[[["));
  if (!isCardLayoutTemplate) {
    normalized.card_layout = normalizeCardLayout(cardLayoutVal);
  }
  normalized.menu_style = normalizeMenuStyle(normalized.menu_style);
  normalized.dual_pane_main_width = normalizeDualPaneMainWidth(normalized.dual_pane_main_width);
  normalized.menu_quick_bar =
    definedRaw.menu_quick_bar !== undefined
      ? normalizeMenuQuickBar(definedRaw.menu_quick_bar)
      : [...DEFAULT_MENU_QUICK_BAR];
  if (definedRaw.adaptive_text === false && !Array.isArray(definedRaw.adaptive_text_targets)) {
    normalized.adaptive_text_targets = [];
  } else if (!Array.isArray(definedRaw.adaptive_text_targets)) {
    normalized.adaptive_text_targets = Array.isArray(templateBase.adaptive_text_targets)
      ? [...templateBase.adaptive_text_targets]
      : normalized.adaptive_text === true
        ? [...DEFAULT_ADAPTIVE_TEXT_TARGETS]
        : [];
  }
  if (typeof normalized.lrclib_url === "string") {
    normalized.lrclib_url = normalized.lrclib_url.trim();
  } else {
    normalized.lrclib_url = "";
  }
  if (typeof normalized.music_assistant_username === "string") {
    normalized.music_assistant_username = normalized.music_assistant_username.trim();
  } else {
    normalized.music_assistant_username = "";
  }
  if (typeof normalized.tts_entity === "string") {
    normalized.tts_entity = normalized.tts_entity.trim();
  } else {
    normalized.tts_entity = "";
  }
  if (Array.isArray(normalized.announcement_presets)) {
    normalized.announcement_presets = normalized.announcement_presets
      .filter((item) => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  } else {
    normalized.announcement_presets = [];
  }
  return normalized;
}

/**
 * Normalize an entity config entry (converts string ID to object with defaults)
 * @param {string | Record<string, any>} entry
 * @returns {Record<string, any>}
 */
export function normalizeEntityConfig(entry) {
  if (typeof entry === "string") {
    return {
      entity: entry,
      ...ENTITY_CONFIG_DEFAULTS,
    };
  }
  const normalized = /** @type {Record<string, any>} */ ({
    ...ENTITY_CONFIG_DEFAULTS,
    ...entry,
  });
  if (typeof normalized.music_assistant_username === "string") {
    normalized.music_assistant_username = normalized.music_assistant_username.trim();
  }
  return normalized;
}

const DUAL_PANE_DISABLED_VALUES = new Set(["none", "off", "false", "0", "no", "disabled"]);
const DUAL_PANE_BOOLEAN_TRUE_VALUES = new Set(["true", "1", "on", "yes"]);

/**
 * Normalize dual_pane_main_width percentage to a number within [20, 80], defaulting to 50.
 * @param {any} value
 * @returns {number}
 */
export function normalizeDualPaneMainWidth(value) {
  if (value === undefined || value === null || typeof value === "boolean") {
    return DEFAULT_DUAL_PANE_MAIN_WIDTH;
  }
  let num;
  if (typeof value === "number") {
    num = value;
  } else if (typeof value === "string") {
    const trimmed = value.trim().replace(/%$/, "").trim();
    if (!trimmed) {
      return DEFAULT_DUAL_PANE_MAIN_WIDTH;
    }
    num = Number(trimmed);
  } else {
    return DEFAULT_DUAL_PANE_MAIN_WIDTH;
  }
  if (!Number.isFinite(num)) {
    return DEFAULT_DUAL_PANE_MAIN_WIDTH;
  }
  const clamped = Math.min(MAX_DUAL_PANE_MAIN_WIDTH, Math.max(MIN_DUAL_PANE_MAIN_WIDTH, num));
  return Math.round(clamped * 100) / 100;
}

/**
 * Normalize card_type / secondary pane card type.
 * @param {any} type
 * @returns {string}
 */
export function normalizeCardType(type) {
  if (typeof type !== "string") return "default";
  const s = type
    .toLowerCase()
    .trim()
    .replace(/[-\s]+/g, "_");
  if (!s) return "default";
  if (s === "standard" || s === "default") {
    return "default";
  }
  if (
    s === "players" ||
    s === "player" ||
    s === "group_players" ||
    s === "grouping" ||
    s === "dedicated_players" ||
    s === "dedicated_grouping"
  ) {
    return "group_players";
  }
  if (
    s === "up_next" ||
    s === "queue" ||
    s === "transfer_queue" ||
    s === "dedicated_transfer_queue"
  ) {
    return "up_next";
  }
  if (s === "remote_control" || s === "remote" || s === "remote_controls") {
    return "remote_control";
  }
  if (s === "tiny" || s === "tiny_player" || s === "tiny-player") {
    return "tiny";
  }
  if (s === "search" || s === "dedicated_search") {
    return "search";
  }
  return s;
}

const OVERLAY_CARD_TYPES = new Set(["search", "up_next", "group_players", "remote_control"]);
const PLAYER_CARD_TYPES = new Set(["default", "tiny"]);

/**
 * Return true if the normalized card type is a dedicated overlay interface.
 * @param {any} cardType
 * @returns {boolean}
 */
export function isOverlayCardType(cardType) {
  return OVERLAY_CARD_TYPES.has(normalizeCardType(cardType));
}

/**
 * Return true if the normalized card type is a player interface ("default" or "tiny").
 * @param {any} cardType
 * @returns {boolean}
 */
export function isPlayerCardType(cardType) {
  return PLAYER_CARD_TYPES.has(normalizeCardType(cardType));
}

/**
 * Return canonical menu option IDs duplicated by a companion dual-pane card type.
 * @param {any} companionCardType
 * @returns {string[]}
 */
export function getDualPaneHiddenMenuOptions(companionCardType) {
  if (!companionCardType) return [];
  const normalized = normalizeCardType(companionCardType);
  if (normalized === "search") return ["search"];
  if (normalized === "group_players") return ["group_players"];
  if (normalized === "remote_control") return ["remote_controls"];
  return [];
}

/**
 * Resolve dual pane configuration options to a canonical structure.
 * @param {Record<string, any>} [config]
 * @returns {{ enabled: boolean, cardType: string | null, mainWidth: number, overrides: Record<string, any> }}
 */
export function resolveDualPaneConfig(config = {}) {
  const isDualPaneDisabledString = (val) =>
    typeof val === "string" && DUAL_PANE_DISABLED_VALUES.has(val.toLowerCase().trim());
  const isDualPaneTrueString = (val) =>
    typeof val === "string" && DUAL_PANE_BOOLEAN_TRUE_VALUES.has(val.toLowerCase().trim());

  const resolveDpCardType = (rawType) => {
    if (
      typeof rawType === "string" &&
      rawType.trim() !== "" &&
      !isDualPaneDisabledString(rawType)
    ) {
      return normalizeCardType(rawType);
    }
    return null;
  };

  const dp = config?.dual_pane;
  const disabledResult = {
    enabled: false,
    cardType: null,
    mainWidth: DEFAULT_DUAL_PANE_MAIN_WIDTH,
    overrides: {},
  };

  // Case 1: Object config.dual_pane (non-null, non-array)
  if (dp && typeof dp === "object" && !Array.isArray(dp)) {
    if (dp.enabled === false) {
      return disabledResult;
    }
    const rawType =
      dp.card_type ??
      dp.type ??
      config?.dual_pane_card_type ??
      (dp.enabled === true ? "default" : null);
    if (rawType === undefined || rawType === null || rawType === false || rawType === "") {
      return disabledResult;
    }
    if (typeof rawType === "string" && isDualPaneDisabledString(rawType)) {
      return disabledResult;
    }

    const omitKeys = new Set([
      "enabled",
      "type",
      "dual_pane",
      "dual_pane_card_type",
      "dual_pane_main_width",
      "main_width",
      "card_id",
      "id",
    ]);
    const overrides = /** @type {Record<string, any>} */ ({});
    for (const [key, val] of Object.entries(dp)) {
      if (!omitKeys.has(key) && val !== undefined) {
        overrides[key] = val;
      }
    }
    return {
      enabled: true,
      cardType: normalizeCardType(String(rawType)),
      mainWidth: normalizeDualPaneMainWidth(
        dp.main_width ?? dp.dual_pane_main_width ?? config?.dual_pane_main_width
      ),
      overrides,
    };
  }

  const mainWidth = normalizeDualPaneMainWidth(config?.dual_pane_main_width);

  // Case 2: String config.dual_pane
  if (typeof dp === "string") {
    const trimmed = dp.trim();
    if (
      !trimmed ||
      isDualPaneDisabledString(trimmed) ||
      trimmed.includes("{{") ||
      trimmed.includes("{%") ||
      trimmed.startsWith("[[[")
    ) {
      return disabledResult;
    }
    if (isDualPaneTrueString(trimmed)) {
      const typeFromProp = resolveDpCardType(config?.dual_pane_card_type);
      return {
        enabled: true,
        cardType: typeFromProp ?? "default",
        mainWidth,
        overrides: {},
      };
    }
    return {
      enabled: true,
      cardType: normalizeCardType(trimmed),
      mainWidth,
      overrides: {},
    };
  }

  // Case 3: Boolean config.dual_pane === true
  if (dp === true) {
    const typeFromProp = resolveDpCardType(config?.dual_pane_card_type);
    return {
      enabled: true,
      cardType: typeFromProp ?? "default",
      mainWidth,
      overrides: {},
    };
  }

  // Case 4: Boolean config.dual_pane === false
  if (dp === false) {
    return disabledResult;
  }

  // Case 5: config.dual_pane === undefined || config.dual_pane === null
  if (dp === undefined || dp === null) {
    const typeFromProp = resolveDpCardType(config?.dual_pane_card_type);
    if (typeFromProp !== null) {
      return {
        enabled: true,
        cardType: typeFromProp,
        mainWidth,
        overrides: {},
      };
    }
    return disabledResult;
  }

  return disabledResult;
}

/**
 * Build configuration for the secondary dual pane player instance.
 * @param {Record<string, any>} [primaryConfig]
 * @param {{ enabled: boolean, cardType: string | null, mainWidth?: number, overrides: Record<string, any> }} [resolvedDualPane]
 * @returns {Record<string, any> | null}
 */
export function buildSecondaryPaneConfig(
  primaryConfig = {},
  resolvedDualPane = resolveDualPaneConfig(primaryConfig)
) {
  if (!resolvedDualPane?.enabled || !resolvedDualPane.cardType) {
    return null;
  }

  const overrides = resolvedDualPane.overrides || {};
  const isIsolated = overrides.entities !== undefined;
  const result = /** @type {Record<string, any>} */ ({});

  for (const [key, val] of Object.entries(primaryConfig || {})) {
    if (val !== undefined) {
      result[key] = val;
    }
  }
  for (const [key, val] of Object.entries(overrides)) {
    if (val !== undefined) {
      result[key] = val;
    }
  }

  if (isIsolated) {
    result._dualPaneIsolatedEntities = true;
  } else if (overrides.selected_entity === undefined) {
    delete result.selected_entity;
  }

  result.template = overrides.template || "custom";
  result.card_type = resolvedDualPane.cardType;
  result.dual_pane = false;
  result.dual_pane_card_type = "";
  delete result.dual_pane_main_width;
  result.full_screen = false;
  result.lock_screen_controls = false;
  result.auto_add_playing_entities = false;

  if (overrides.card_layout === undefined) {
    result.card_layout = "standard";
  }

  delete result.card_id;
  delete result.id;

  const isOverlay = isOverlayCardType(resolvedDualPane.cardType);

  if (resolvedDualPane.cardType === "tiny") {
    result.always_collapsed = "tiny";
  } else if (isOverlay && overrides.always_collapsed === undefined) {
    result.always_collapsed = "standard";
  } else if (
    normalizeCollapsedMode(primaryConfig.always_collapsed) === "tiny" &&
    overrides.always_collapsed === undefined
  ) {
    result.always_collapsed = "standard";
  }

  if (isOverlay && overrides.disable_autofocus === undefined) {
    result.disable_autofocus = true;
  }

  if (
    (resolvedDualPane.cardType === "search" || resolvedDualPane.cardType === "up_next") &&
    overrides.dismiss_search_on_play === undefined
  ) {
    result.dismiss_search_on_play = false;
  }

  if (!isIsolated) {
    if (overrides.show_chip_row === undefined) {
      result.show_chip_row = "hidden";
    }
    if (overrides.actions === undefined) {
      result.actions = [];
    }
    if (overrides.hide_menu_player === undefined) {
      result.hide_menu_player = true;
    }
    if (overrides.show_volume_overlay === undefined) {
      result.show_volume_overlay = false;
    }
    if (overrides.always_show_lyrics === undefined) {
      result.always_show_lyrics = false;
    }
    if (overrides.idle_screen === undefined) {
      result.idle_screen = "default";
    }
    if (isOverlay) {
      if (overrides.blurred_artwork === undefined) {
        result.blurred_artwork = true;
      }
      if (overrides.extend_artwork === undefined) {
        result.extend_artwork = true;
      }
    }
  } else {
    if (isOverlay && overrides.hide_menu_player === undefined) {
      result.hide_menu_player = true;
    }
    if (Array.isArray(result.actions) && overrides.actions === undefined) {
      result.actions = result.actions.filter((a) => {
        if (!a || typeof a !== "object") return true;
        const act = a.action || a.action_type;
        return act !== "sync_selected_entity" && act !== "select_entity";
      });
    }
  }

  return result;
}
