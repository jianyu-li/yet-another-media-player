// Utility functions for Yet Another Media Player (YAMP)
import { localize } from "./localize/localize.js";
import { ARTWORK_OVERRIDE_MATCH_KEYS, ANDROIDTV_REMOTE_COMMAND_MAP } from "./constants.js";

// WeakMap cache for compiled override regexes to avoid mutating config objects
const overrideRegexCache = new WeakMap();

/**
 * Check if running inside Kiosk Satellite runtime environment.
 * @returns {boolean}
 */
export function isKioskSatellite() {
  return Boolean(
    typeof window !== "undefined" &&
    /** @type {any} */ (window).kioskSatellite?.platform === "kiosksatellite"
  );
}

/**
 * Return entity IDs for a domain prefix without enumerating hass.states if entitiesRegistry is provided.
 * Keeps Kiosk Satellite's 'Filter dashboard updates' optimization active.
 * @param {Record<string, any>|null|undefined} states - hass.states object
 * @param {string} domainPrefix - Entity domain prefix including dot (e.g. "media_player.", "tts.")
 * @param {Record<string, any>|null} [entitiesRegistry=null] - hass.entities registry
 * @returns {string[]} Array of matching entity IDs
 */
export function getDomainEntityIds(states, domainPrefix, entitiesRegistry = null) {
  if (entitiesRegistry && typeof entitiesRegistry === "object") {
    const registryKeys = Object.keys(entitiesRegistry);
    if (registryKeys.length > 0) {
      const ids = [];
      for (let i = 0; i < registryKeys.length; i++) {
        const id = registryKeys[i];
        if (id.startsWith(domainPrefix) && !entitiesRegistry[id]?.disabled_by) {
          ids.push(id);
        }
      }
      return ids;
    }
  }

  if (states && typeof states === "object") {
    return Object.keys(states).filter((id) => id.startsWith(domainPrefix));
  }

  return [];
}

/**
 * Return media player entity IDs without enumerating hass.states if entitiesRegistry is provided.
 * Keeps Kiosk Satellite's 'Filter dashboard updates' optimization active.
 * @param {Record<string, any>|null|undefined} states - hass.states object
 * @param {Record<string, any>|null} [entitiesRegistry=null] - hass.entities registry
 * @returns {string[]} Array of media_player entity IDs
 */
export function getMediaPlayerEntityIds(states, entitiesRegistry = null) {
  return getDomainEntityIds(states, "media_player.", entitiesRegistry);
}

/**
 * Return TTS entity IDs without enumerating hass.states if entitiesRegistry is provided.
 * Keeps Kiosk Satellite's 'Filter dashboard updates' optimization active.
 * @param {Record<string, any>|null|undefined} states - hass.states object
 * @param {Record<string, any>|null} [entitiesRegistry=null] - hass.entities registry
 * @returns {string[]} Array of tts entity IDs
 */
export function getTtsEntityIds(states, entitiesRegistry = null) {
  return getDomainEntityIds(states, "tts.", entitiesRegistry);
}

/**
 * Get a valid artwork attribute value (non-empty string with content)
 * @param {Object} attrs - Entity attributes object
 * @param {string} key - Attribute key to check
 * @returns {string|null} The attribute value if valid, null otherwise
 */
export function getValidArtworkAttr(attrs, key) {
  const val = attrs?.[key];
  // Must be a non-empty string with actual content
  if (typeof val === "string" && val.trim() !== "") {
    return val;
  }
  return null;
}

/**
 * Safely resolves the display name for an entity or state object, adhering to
 * Home Assistant's formatEntityName helper when available, falling back
 * to friendly_name or entity_id.
 *
 * @param {import("./types").HomeAssistant|null|undefined} hass - The Home Assistant instance
 * @param {import("./types").HassEntity|string|null|undefined} stateOrEntityId - Entity state object or entity ID
 * @returns {string} Formatted entity name
 */
export function getEntityName(hass, stateOrEntityId) {
  if (!stateOrEntityId) return "";
  const stateObj =
    typeof stateOrEntityId === "string" ? hass?.states?.[stateOrEntityId] : stateOrEntityId;

  if (!stateObj) {
    return typeof stateOrEntityId === "string" ? stateOrEntityId : "";
  }

  if (typeof hass?.formatEntityName === "function") {
    try {
      const formatted = hass.formatEntityName(stateObj);
      if (formatted) return formatted;
    } catch {
      // Gracefully fall back if unsupported arguments or error
    }
  }

  return stateObj.attributes?.friendly_name || stateObj.entity_id || "";
}

/**
 * Resolve a Jinja or JS template string at runtime
 * @param {Object} hass - Home Assistant object
 * @param {string} templateString - The template string to resolve
 * @param {string} fallbackEntityId - Fallback entity ID if template resolution fails
 * @param {Record<string, any>} [context] - Optional context variables to inject into the template
 * @returns {Promise<string>} Resolved entity ID
 */
export async function resolveTemplateAtActionTime(
  hass,
  templateString,
  fallbackEntityId,
  context = {}
) {
  if (!templateString || typeof templateString !== "string") return fallbackEntityId;

  if (templateString.trim().startsWith("[[[") && templateString.trim().endsWith("]]]")) {
    try {
      const res = evaluateJsTemplate(templateString, /** @type {any} */ (hass), context);
      const out = (res ?? "").toString().trim();
      if (out && /^([a-z_]+)\.[A-Za-z0-9_]+$/.test(out)) return out;
      return fallbackEntityId;
    } catch {
      return fallbackEntityId;
    }
  }

  // Not a template — return as-is
  if (!templateString.includes("{{") && !templateString.includes("{%")) {
    return templateString;
  }

  try {
    const res = await hass.callApi("POST", "template", { template: templateString });
    const out = (res || "").toString().trim();
    // Basic validation: must look like an entity_id
    if (out && /^([a-z_]+)\.[A-Za-z0-9_]+$/.test(out)) return out;
    return fallbackEntityId;
  } catch (error) {
    return fallbackEntityId; // Fallback to main entity
  }
}

/**
 * Resolve a generic Jinja or JS template string at runtime (no entity validation)
 * @param {Object} hass - Home Assistant object
 * @param {string} templateString - The template string to resolve
 * @param {Object} context - Optional context variables to inject into the template
 * @returns {Promise<string>} Resolved string
 */
export async function resolveStringTemplate(hass, templateString, context = {}) {
  if (!templateString || typeof templateString !== "string") return templateString;

  let decoded = templateString;
  if (/%7B%7B|%7B%25|%5B%5B%5B/i.test(decoded)) {
    try {
      decoded = decodeURIComponent(decoded);
    } catch (e) {
      // Ignore decode error
    }
  }

  if (decoded.trim().startsWith("[[[") && decoded.trim().endsWith("]]]")) {
    const res = evaluateJsTemplate(decoded, /** @type {any} */ (hass), context);
    return res !== undefined && res !== null ? String(res).trim() : "";
  }

  // Not a template — return as-is
  if (!decoded.includes("{{") && !decoded.includes("{%")) {
    return decoded;
  }

  // Inject context variables
  let finalTemplate = decoded;
  if (context && Object.keys(context).length > 0) {
    const setStatements = Object.entries(context)
      .map(([key, value]) => `{% set ${key} = ${JSON.stringify(value)} %}`)
      .join(" ");
    finalTemplate = `${setStatements} ${decoded}`;
  }

  try {
    const res = await hass.callApi("POST", "template", { template: finalTemplate });
    return (res || "").toString().trim();
  } catch (error) {
    console.warn("yamp: Error resolving template:", templateString, error);
    return templateString; // Return original string on error
  }
}

/**
 * Attempt to resolve a simple Jinja or JS template string synchronously to bypass mobile WebView popup blockers.
 * Supports basic {{ state_attr(entity, attr) }}, {{ states(entity) }} and {{ variable }} patterns.
 * @param {Object} hass - Home Assistant object
 * @param {string} templateString - The template string to resolve
 * @param {Object} context - Optional context variables to inject into the template
 * @returns {string|null} Resolved string, or null if it cannot be resolved synchronously
 */
export function resolveStringTemplateSync(hass, templateString, context = {}) {
  if (!templateString || typeof templateString !== "string") return templateString;

  let decoded = templateString;
  if (/%7B%7B|%7B%25|%5B%5B%5B/i.test(decoded)) {
    try {
      decoded = decodeURIComponent(decoded);
    } catch (e) {
      // Ignore
    }
  }

  if (decoded.trim().startsWith("[[[") && decoded.trim().endsWith("]]]")) {
    const res = evaluateJsTemplate(decoded, /** @type {any} */ (hass), context);
    return res !== undefined && res !== null ? String(res).trim() : null;
  }

  if (!decoded.includes("{{") && !decoded.includes("{%")) {
    return decoded;
  }

  let result = decoded;
  let success = true;

  result = result.replace(/\{\{\s*(.*?)\s*\}\}/g, (match, expression) => {
    let expr = expression.trim();

    // Check for urlencode filter
    let useUrlEncode = false;
    if (expr.endsWith("| urlencode")) {
      useUrlEncode = true;
      expr = expr.replace(/\|\s*urlencode$/, "").trim();
    } else if (expr.endsWith("|urlencode")) {
      useUrlEncode = true;
      expr = expr.replace(/\|urlencode$/, "").trim();
    }

    // 1. Check for state_attr(...)
    let stateAttrMatch = expr.match(
      /^state_attr\(\s*(['"]?)([\w.]+)\1\s*,\s*(['"]?)([\w_]+)\3\s*\)$/
    );
    if (stateAttrMatch) {
      let entityArg = stateAttrMatch[2];
      let entityId =
        context[entityArg] !== undefined && !stateAttrMatch[1] ? context[entityArg] : entityArg;
      let attrName = stateAttrMatch[4];

      const state = hass?.states?.[entityId];
      if (state && state.attributes && state.attributes[attrName] !== undefined) {
        let val = String(state.attributes[attrName]);
        return useUrlEncode ? encodeURIComponent(val) : val;
      }
      return "";
    }

    // 2. Check for states(...) with optional equality check
    let statesMatch = expr.match(
      /^states\(\s*(['"]?)([\w.]+)\1\s*\)(?:\s*(==|!=)\s*(['"])(.*?)\4)?$/
    );
    if (statesMatch) {
      let entityArg = statesMatch[2];
      let entityId =
        context[entityArg] !== undefined && !statesMatch[1] ? context[entityArg] : entityArg;
      let operator = statesMatch[3];
      let compareVal = statesMatch[5];

      const state = hass?.states?.[entityId];
      let val = "unknown";
      if (state && state.state !== undefined) {
        val = String(state.state);
      }

      if (operator) {
        let isMatch = operator === "==" ? val === compareVal : val !== compareVal;
        let boolStr = isMatch ? "true" : "false";
        return useUrlEncode ? encodeURIComponent(boolStr) : boolStr;
      }

      return useUrlEncode ? encodeURIComponent(val) : val;
    }

    // 2.5 Check for is_state(...)
    let isStateMatch = expr.match(/^is_state\(\s*(['"]?)([\w.]+)\1\s*,\s*(['"])(.*?)\3\s*\)$/);
    if (isStateMatch) {
      let entityArg = isStateMatch[2];
      let entityId =
        context[entityArg] !== undefined && !isStateMatch[1] ? context[entityArg] : entityArg;
      let compareVal = isStateMatch[4];

      const state = hass?.states?.[entityId];
      let val = "unknown";
      if (state && state.state !== undefined) {
        val = String(state.state);
      }
      let boolStr = val === compareVal ? "true" : "false";
      return useUrlEncode ? encodeURIComponent(boolStr) : boolStr;
    }

    // 3. direct context variable matching
    if (/^[\w_]+$/.test(expr) && context[expr] !== undefined) {
      let val = String(context[expr]);
      return useUrlEncode ? encodeURIComponent(val) : val;
    }

    // If it's something complex we can't parse synchronously
    success = false;
    return match;
  });

  if (!success || result.includes("{%")) {
    return null;
  }

  return result;
}

/**
 * Evaluates a client-side JavaScript template string enclosed within [[[ ... ]]].
 *
 * @param {string} templateStr - The template string to evaluate.
 * @param {import('./types.d.ts').HomeAssistant} hass - Home Assistant object.
 * @param {Record<string, any>} [context] - Context variables (e.g. from _getTemplateContext()).
 * @param {Record<string, any>} [compiledCache] - Optional cache dictionary for compiled functions.
 * @returns {any} Evaluated result, or undefined on error / when hass is not available, or original input if not a JS template.
 */
export function evaluateJsTemplate(templateStr, hass, context = {}, compiledCache = {}) {
  if (typeof templateStr !== "string") return templateStr;

  const trimmed = templateStr.trim();
  if (!trimmed.startsWith("[[[") || !trimmed.endsWith("]]]")) {
    return templateStr;
  }

  // Extract the JS code block
  const code = trimmed.substring(3, trimmed.length - 3).trim();

  try {
    if (!hass) return undefined;

    const states = hass.states;
    const user = hass.user;
    const is_state = (entity, state) => states?.[entity]?.state === state;
    const state_attr = (entity, attr) => states?.[entity]?.attributes?.[attr];

    // Compile and execute in context
    if (!compiledCache[code]) {
      const body = code.includes("return") ? code : `return (${code});`;
      compiledCache[code] = new Function(
        "hass",
        "states",
        "user",
        "is_state",
        "state_attr",
        "context",
        "entity",
        "current",
        "is_idle",
        "is_playing",
        "is_search",
        "is_grouping",
        "is_players",
        "is_group_players",
        "is_source",
        "is_sound_mode",
        "is_announce",
        "is_lyrics",
        "is_options",
        "is_transfer_queue",
        "is_any_menu_open",
        "is_fullscreen",
        "is_full_screen",
        "is_dark_mode",
        "is_mobile",
        "is_music_assistant",
        "is_music",
        "is_kiosk",
        "kiosk_name",
        body
      );
    }
    return compiledCache[code](
      hass,
      states,
      user,
      is_state,
      state_attr,
      context,
      context?.entity,
      context?.current,
      context?.is_idle,
      context?.is_playing,
      context?.is_search,
      context?.is_grouping,
      context?.is_players ?? context?.is_grouping,
      context?.is_group_players ?? context?.is_grouping,
      context?.is_source,
      context?.is_sound_mode,
      context?.is_announce,
      context?.is_lyrics,
      context?.is_options,
      context?.is_transfer_queue ?? context?.is_grouping,
      context?.is_any_menu_open,
      context?.is_fullscreen ?? context?.is_full_screen,
      context?.is_full_screen ?? context?.is_fullscreen,
      context?.is_dark_mode,
      context?.is_mobile,
      context?.is_music_assistant,
      context?.is_music,
      context?.is_kiosk,
      context?.kiosk_name
    );
  } catch (err) {
    console.warn("yamp: failed to evaluate JS template:", templateStr, err);
    return undefined;
  }
}

// WeakMap cache keyed by hass.entities to avoid recomputing for identical registry snapshots
const associatedButtonsRegistryCache = new WeakMap();

/**
 * Probe deterministic favorite button candidate entity IDs directly on hass.states
 * without enumerating all keys on hass.states.
 * @param {Object} hass - Home Assistant object
 * @param {string} maSuffix - Lowercase object_id suffix of the media player entity
 * @param {Record<string, any>|null} [reg] - Optional entity registry map
 * @returns {Array} Matching button descriptors
 */
function probeDirectButtonCandidates(hass, maSuffix, reg = null) {
  if (!maSuffix) return [];
  const directCandidates = [
    `button.${maSuffix}_favorite_current_song`,
    `button.${maSuffix}_favorite`,
    `button.${maSuffix}_preset_favorite`,
  ];
  const matches = [];
  for (const candidateId of directCandidates) {
    if (reg?.[candidateId]?.disabled_by) continue;
    const state = hass.states[candidateId];
    if (state?.attributes) {
      const buttonDisplayName = getEntityName(hass, state) || candidateId;
      matches.push({
        entity_id: candidateId,
        friendly_name: buttonDisplayName,
        device_class: state.attributes.device_class,
        reason: "entity_id_match",
      });
    }
  }
  return matches;
}

/**
 * Find button entities associated with a Music Assistant or media player entity
 * @param {Object} hass - Home Assistant object
 * @param {string} maEntityId - Music Assistant entity ID
 * @returns {Array} Array of associated button entities
 */
export function findAssociatedButtonEntities(hass, maEntityId) {
  if (!hass?.states || !maEntityId) return [];

  const maEntity = hass.states[maEntityId];
  if (!maEntity) return [];

  const maSuffix = maEntityId.includes(".") ? maEntityId.split(".")[1].toLowerCase() : "";
  const reg = hass.entities;
  if (reg && typeof reg === "object") {
    let cacheForRegistry = associatedButtonsRegistryCache.get(reg);
    if (cacheForRegistry?.has(maEntityId)) {
      return cacheForRegistry.get(maEntityId);
    }

    let hasRegistryEntries = false;
    for (const _k in reg) {
      hasRegistryEntries = true;
      break;
    }

    if (hasRegistryEntries) {
      if (!cacheForRegistry) {
        cacheForRegistry = new Map();
        associatedButtonsRegistryCache.set(reg, cacheForRegistry);
      }

      const sameDeviceButtons = [];
      const entityIdMatchButtons = [];
      const nameMatchButtons = [];
      let skippedMissingState = false;

      const maDeviceId = reg[maEntityId]?.device_id || maEntity.attributes?.device_id || null;
      const maDisplayName = getEntityName(hass, maEntity) || maEntityId;
      const maDisplayNameLower = maDisplayName.toLowerCase();

      for (const entityId in reg) {
        if (!entityId.startsWith("button.")) continue;

        const regEntry = reg[entityId];
        if (regEntry?.disabled_by) continue;
        const buttonDeviceId = regEntry?.device_id;

        // 1. Same device matching (most reliable & precise)
        if (maDeviceId && buttonDeviceId && buttonDeviceId === maDeviceId) {
          const state = hass.states[entityId];
          if (!state) {
            skippedMissingState = true;
            continue;
          }
          const buttonDisplayName = getEntityName(hass, state) || regEntry?.name || entityId;
          sameDeviceButtons.push({
            entity_id: entityId,
            friendly_name: buttonDisplayName,
            device_class: state.attributes?.device_class || regEntry?.device_class,
            reason: "same_device",
          });
          continue;
        }

        // 2. Entity ID match (e.g., button.amzn_echo_show_5_favorite for media_player.amzn_echo_show_5)
        if (maSuffix && entityId.toLowerCase().includes(maSuffix)) {
          const state = hass.states[entityId];
          if (!state) {
            skippedMissingState = true;
            continue;
          }
          const buttonDisplayName = getEntityName(hass, state) || regEntry?.name || entityId;
          entityIdMatchButtons.push({
            entity_id: entityId,
            friendly_name: buttonDisplayName,
            device_class: state.attributes?.device_class || regEntry?.device_class,
            reason: "entity_id_match",
          });
          continue;
        }

        // 3. Name similarity match
        if (regEntry?.name) {
          const customNameLower = regEntry.name.toLowerCase();
          if (
            !customNameLower.includes(maDisplayNameLower) &&
            !maDisplayNameLower.includes(customNameLower)
          ) {
            continue;
          }
        }
        const state = hass.states[entityId];
        if (!state) continue;
        const buttonDisplayName =
          getEntityName(hass, state) || regEntry?.name || regEntry?.original_name || "";
        if (buttonDisplayName) {
          const btnNameLower = buttonDisplayName.toLowerCase();
          if (
            btnNameLower.includes(maDisplayNameLower) ||
            maDisplayNameLower.includes(btnNameLower)
          ) {
            nameMatchButtons.push({
              entity_id: entityId,
              friendly_name: buttonDisplayName,
              device_class: state.attributes?.device_class || regEntry?.device_class,
              reason: "name_similarity",
            });
          }
        }
      }

      let buttonEntities = [...sameDeviceButtons, ...entityIdMatchButtons, ...nameMatchButtons];
      if (buttonEntities.length === 0) {
        buttonEntities = probeDirectButtonCandidates(hass, maSuffix, reg);
      }

      if (buttonEntities.length > 0 || !skippedMissingState) {
        cacheForRegistry.set(maEntityId, buttonEntities);
      } else {
        Object.defineProperty(buttonEntities, "_incomplete", { value: true });
      }
      return buttonEntities;
    }
  }

  // Fallback when hass.entities is not available (e.g. test environments without registry)
  // First probe deterministic button candidate IDs directly on hass.states to avoid enumerating keys
  const directMatches = probeDirectButtonCandidates(hass, maSuffix);
  if (directMatches.length > 0) {
    return directMatches;
  }

  // Final fallback: scan hass.states
  const buttonEntities = [];
  const maDeviceId = maEntity.attributes?.device_id;
  const maDisplayName = getEntityName(hass, maEntity) || maEntityId;
  const maDisplayNameLower = maDisplayName.toLowerCase();

  for (const [entityId, state] of Object.entries(hass.states)) {
    if (entityId.startsWith("button.") && state?.attributes) {
      const buttonDeviceId = state.attributes.device_id;
      const buttonDisplayName = getEntityName(hass, state) || entityId;

      if (maDeviceId && buttonDeviceId === maDeviceId) {
        buttonEntities.push({
          entity_id: entityId,
          friendly_name: buttonDisplayName,
          device_class: state.attributes.device_class,
          reason: "same_device",
        });
      } else if (maSuffix && entityId.toLowerCase().includes(maSuffix)) {
        buttonEntities.push({
          entity_id: entityId,
          friendly_name: buttonDisplayName,
          device_class: state.attributes.device_class,
          reason: "entity_id_match",
        });
      } else if (
        buttonDisplayName.toLowerCase().includes(maDisplayNameLower) ||
        maDisplayNameLower.includes(buttonDisplayName.toLowerCase())
      ) {
        buttonEntities.push({
          entity_id: entityId,
          friendly_name: buttonDisplayName,
          device_class: state.attributes.device_class,
          reason: "name_similarity",
        });
      }
    }
  }

  return buttonEntities;
}

/**
 * Get Music Assistant state for a given entity
 * @param {Object} hass - Home Assistant object
 * @param {string} entityId - Entity ID to get MA state for
 * @returns {Object|null} Music Assistant state object or null
 */
export function getMusicAssistantState(hass, entityId) {
  if (!hass?.states || !entityId) return null;

  const state = hass.states[entityId];
  if (!state) return null;

  // Check if this entity has Music Assistant attributes
  const hasMaAttributes =
    state.attributes &&
    (state.attributes.media_content_id ||
      state.attributes.media_content_type ||
      state.attributes.media_album_name ||
      state.attributes.media_artist ||
      state.attributes.media_title);

  return hasMaAttributes ? state : null;
}

/**
 * Check if an entity state belongs to a Music Assistant player
 * @param {Object} state - Home Assistant state object
 * @returns {boolean} True if it's a Music Assistant player
 */
export function isMusicAssistantEntity(state) {
  if (!state || !state.attributes) return false;
  return (
    state.attributes.app_id === "music_assistant" ||
    state.attributes.mass_player_type !== undefined ||
    Boolean(state.attributes.mass_player_id) ||
    Boolean(state.attributes.active_queue)
  );
}

const NON_MA_URI_SCHEMES = new Set([
  "http",
  "https",
  "media-source",
  "apple-device",
  "file",
  "ftp",
  "rtsp",
  "rtmp",
  "data",
  "blob",
]);

const MA_MEDIA_TYPES = new Set([
  "track",
  "album",
  "artist",
  "playlist",
  "radio",
  "audiobook",
  "podcast",
  "podcast_episode",
  "genre",
]);

/**
 * Validate whether a string matches Music Assistant's `<provider>://<media_type>/<item_id>` URI format.
 * Rejects external/synthetic URIs (such as AirPlay `apple-device://...`, `http(s)://...`, or `media-source://...`)
 * that cause `music/item_by_uri` to throw `No media controller available for media type: unknown`.
 * @param {unknown} uri
 * @returns {boolean}
 */
export function isMusicAssistantMediaUri(uri) {
  if (typeof uri !== "string") return false;
  const trimmed = uri.trim();
  const sepIdx = trimmed.indexOf("://");
  if (sepIdx <= 0) return false;

  const scheme = trimmed.slice(0, sepIdx).toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(scheme) || NON_MA_URI_SCHEMES.has(scheme)) {
    return false;
  }

  const rest = trimmed.slice(sepIdx + 3);
  const slashIdx = rest.indexOf("/");
  if (slashIdx <= 0) return false;

  const mediaType = rest.slice(0, slashIdx).toLowerCase();
  const itemId = rest.slice(slashIdx + 1);
  return Boolean(itemId) && MA_MEDIA_TYPES.has(mediaType);
}

/**
 * Parses a Music Assistant URI (`<provider>://<media_type>/<item_id>`) into its components.
 * Preserves original case of `provider` (e.g. `apple_music--oJ7y23gg`) and `itemId` (including `/`).
 * @param {unknown} uri
 * @returns {{ provider: string, mediaType: string, itemId: string } | null}
 */
export function parseMusicAssistantUri(uri) {
  if (!isMusicAssistantMediaUri(uri)) return null;
  const trimmed = String(uri).trim();
  const sepIdx = trimmed.indexOf("://");
  const provider = trimmed.slice(0, sepIdx);
  const rest = trimmed.slice(sepIdx + 3);
  const slashIdx = rest.indexOf("/");
  const mediaType = rest.slice(0, slashIdx).toLowerCase();
  const itemId = rest.slice(slashIdx + 1);
  return { provider, mediaType, itemId };
}

/**
 * Get search result click title for an item
 * @param {Object} item - Search result item
 * @returns {string} Title to display
 */
export function getSearchResultClickTitle(item) {
  if (!item) return "";

  // Normalize properties
  const mediaType = item.media_type || item.media_class || item.media_content_type;
  const title = item.name || item.title || item.media_title || "Unknown Title";

  // Handle artist normalization
  const firstArtist = item.artists?.[0];
  const artist =
    item.artist ||
    firstArtist?.name ||
    (typeof firstArtist === "string" ? firstArtist : undefined) ||
    item.media_artist ||
    "Unknown Artist";

  // For tracks, show "Browse tracks from [Album]"
  if (mediaType === "track") {
    const albumName = item.album || item.media_album_name;
    if (albumName) {
      return localize("search.browse_album", "{album}", albumName);
    }
    return `${title} - ${artist}`;
  }

  // For albums, show "Album Name - Artist"
  if (mediaType === "album") {
    return localize("search.browse_album", "{album}", title);
  }

  // For artists, just show the name
  if (mediaType === "artist") {
    return title;
  }

  // For playlists, show "Browse tracks from [Playlist]"
  if (mediaType === "playlist") {
    return localize("search.browse_playlist", "{playlist}", title) || title;
  }

  // Default fallback
  return title;
}

/**
 * Find and resolve artwork override from overrides list.
 * @param {Object} state - Home Assistant state object
 * @param {Array} overrides - Media artwork overrides configuration
 * @param {Function} [resolveOverrideSource] - Callback for template override resolution
 * @param {Object} [options] - Additional options like aspectRatioCache
 * @returns {Object|null} Resolved artwork override details, or null if none resolved
 */
function _findArtworkOverride(state, overrides, resolveOverrideSource, options = {}) {
  if (!overrides || !Array.isArray(overrides) || !overrides.length) return null;

  const attrs = state?.attributes || {};
  const entityId = state?.entity_id;

  if (options.isIdleImageActive) {
    // When idle image is active, match idle_image overrides only (specific entity_id first, then general)
    const idleOverride = overrides.find(
      (item) =>
        (item?.idle_image === true ||
          item?.idle_image_url !== undefined ||
          item?.match_type === "idle_image") &&
        (!item?.entity_id || item.entity_id === entityId || item.entity_id === "*")
    );
    if (idleOverride) {
      const overrideSource = idleOverride.idle_image_url || idleOverride.image_url || null;
      let resolvedOverride = null;
      if (overrideSource) {
        resolvedOverride =
          typeof resolveOverrideSource === "function"
            ? resolveOverrideSource(idleOverride, overrideSource, "idle", state)
            : overrideSource;
      }
      return {
        url: resolvedOverride,
        sizePercentage: idleOverride?.size_percentage,
        objectFit: idleOverride?.object_fit ?? null,
        objectPosition: idleOverride?.object_position ?? null,
      };
    }
    return null;
  }

  const findSpecificMatch = () =>
    overrides.find((override) => {
      // Don't match idle_image rules when not in idle image mode
      if (override?.idle_image === true || override?.match_type === "idle_image") return false;
      // Don't match missing_art rules here (they are handled when hasExistingArtwork is false)
      if (
        override?.missing_art === true ||
        override?.missing_art_url !== undefined ||
        override?.match_type === "missing_art"
      ) {
        return false;
      }

      return ARTWORK_OVERRIDE_MATCH_KEYS.some((key) => {
        const expected = override[key];
        if (expected === undefined || expected === null || expected === "") return false;

        if (key === "aspect_ratio") {
          const originalArtworkUrl =
            getValidArtworkAttr(attrs, "entity_picture_local") ||
            getValidArtworkAttr(attrs, "entity_picture") ||
            getValidArtworkAttr(attrs, "album_art") ||
            null;
          // Normalize url since cache keys might be normalized, but here we might just have the raw string.
          // In yet-another-media-player.js we normalized it. But let's check exact match.
          // Actually, we can check the cache directly.
          if (!originalArtworkUrl) return false;
          // Remove wrapping quotes/url() for cache lookup to match what _getArtworkUrl does
          let cacheKey = originalArtworkUrl.trim();
          const quoted =
            (cacheKey.startsWith("'") && cacheKey.endsWith("'")) ||
            (cacheKey.startsWith('"') && cacheKey.endsWith('"'));
          if (quoted && cacheKey.length >= 2) cacheKey = cacheKey.slice(1, -1).trim();
          const urlMatch = cacheKey.match(/^url\((.*)\)$/i);
          if (urlMatch && urlMatch[1] !== undefined) {
            cacheKey = urlMatch[1].trim();
            if (
              (cacheKey.startsWith("'") && cacheKey.endsWith("'")) ||
              (cacheKey.startsWith('"') && cacheKey.endsWith('"'))
            ) {
              cacheKey = cacheKey.slice(1, -1).trim();
            }
          }

          const actualRatio = options.aspectRatioCache
            ? options.aspectRatioCache[cacheKey]
            : undefined;
          if (actualRatio === undefined || actualRatio === null) return false;

          let targetRatio = parseFloat(expected);
          if (typeof expected === "string" && expected.includes(":")) {
            const parts = expected.split(":");
            if (
              parts.length === 2 &&
              !isNaN(Number(parts[0])) &&
              !isNaN(Number(parts[1])) &&
              parseFloat(parts[1]) !== 0
            ) {
              targetRatio = parseFloat(parts[0]) / parseFloat(parts[1]);
            }
          }

          if (isNaN(targetRatio)) return false;
          // Allow 0.1 tolerance (e.g., 16:9 is 1.77, 16:10 is 1.6 - if users aren't exact, or pixel rounding)
          return Math.abs(actualRatio - targetRatio) <= 0.1;
        }

        const value =
          key === "entity_id" ? entityId : key === "entity_state" ? state?.state : attrs[key];
        if (expected === "*") return true;
        let cached = overrideRegexCache.get(override);
        if (!cached) {
          cached = {};
          overrideRegexCache.set(override, cached);
        }

        let regex = cached[key];
        if (regex === undefined) {
          if (typeof expected === "string" && expected.includes("*") && expected !== "*") {
            try {
              // Collapse consecutive asterisks to prevent ReDoS (e.g. **** -> *)
              const cleanExpected = expected.replace(/\*+/g, "*");
              // Limit maximum active wildcards to 5 to protect regex matching complexity
              const asteriskCount = (cleanExpected.match(/\*/g) || []).length;
              if (asteriskCount <= 5) {
                const regexPattern = cleanExpected
                  .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
                  .replace(/\\\*/g, ".*");
                regex = new RegExp(`^${regexPattern}$`, "i");
                cached[key] = regex;
              } else {
                cached[key] = null;
                regex = null;
              }
            } catch (e) {
              cached[key] = null; // Cache compilation failure
              regex = null;
            }
          } else {
            cached[key] = null;
            regex = null;
          }
        }

        if (regex) {
          return regex.test(String(value || ""));
        }
        return value === expected;
      });
    });

  const hasExistingArtwork =
    getValidArtworkAttr(attrs, "entity_picture_local") ||
    getValidArtworkAttr(attrs, "entity_picture") ||
    getValidArtworkAttr(attrs, "album_art");

  let override = findSpecificMatch();
  let overrideSource = null;
  let overrideType = "image";

  if (override?.image_url) {
    overrideSource = override.image_url;
  } else if (
    (override?.missing_art === true ||
      override?.missing_art_url !== undefined ||
      override?.match_type === "missing_art") &&
    !hasExistingArtwork
  ) {
    overrideSource = override.missing_art_url || override.image_url || null;
    overrideType = "missing";
  } else if (override && hasExistingArtwork) {
    overrideSource =
      getValidArtworkAttr(attrs, "entity_picture_local") ||
      getValidArtworkAttr(attrs, "entity_picture") ||
      getValidArtworkAttr(attrs, "album_art");
  }

  if (!override && !hasExistingArtwork) {
    const missingOverride = overrides.find(
      (item) =>
        (item?.missing_art === true ||
          item?.missing_art_url !== undefined ||
          item?.match_type === "missing_art") &&
        (!item?.entity_id || item.entity_id === entityId || item.entity_id === "*")
    );
    if (missingOverride) {
      override = missingOverride;
      overrideSource = missingOverride.missing_art_url || missingOverride.image_url || null;
      overrideType = "missing";
    }
  }

  if (override) {
    let resolvedOverride = null;
    if (overrideSource) {
      resolvedOverride =
        typeof resolveOverrideSource === "function"
          ? resolveOverrideSource(override, overrideSource, overrideType, state)
          : overrideSource;
    }

    return {
      url: resolvedOverride,
      sizePercentage: override?.size_percentage,
      objectFit: override?.object_fit ?? null,
      objectPosition: override?.object_position ?? null,
    };
  }

  return null;
}

/**
 * Get artwork URL from entity state, supporting entity_picture_local and overrides.
 * Consolidates wildcard/regex overrides, fallback SVGs, and hostname prefixes.
 *
 * @param {Object} state - Home Assistant state object
 * @param {Object} [options] - Configuration options
 * @param {string} [options.hostname] - Hostname prefix for relative URLs
 * @param {Array} [options.overrides] - Media artwork overrides configuration
 * @param {string} [options.fallbackArtwork] - Fallback artwork strategy ('smart' or direct URL)
 * @param {string} [options.artworkObjectFit] - Fit strategy; if "no_artwork", returns null URL
 * @param {Function} [options.resolveOverrideSource] - Callback for template override resolution
 * @param {Record<string, number>} [options.aspectRatioCache] - Cache of aspect ratios
 * @param {boolean} [options.isIdleImageActive] - Whether an idle image is actively displayed
 * @returns {Object} { url: string|null, sizePercentage: number|null, objectFit: string|null }
 */
export function getArtworkUrl(
  state,
  {
    hostname = "",
    overrides = [],
    fallbackArtwork = null,
    artworkObjectFit = null,
    resolveOverrideSource = null,
    aspectRatioCache = {},
    isIdleImageActive = false,
  } = {}
) {
  if (!state || !state.attributes) return null;

  const attrs = state.attributes;

  let artworkUrl = null;
  let sizePercentage = null;
  let objectFit = null;

  if (artworkObjectFit === "no_artwork") {
    return { url: null, sizePercentage: null, objectFit: "no_artwork" };
  }

  // Check for media artwork overrides first
  const resolvedOverride = _findArtworkOverride(state, overrides, resolveOverrideSource, {
    aspectRatioCache: aspectRatioCache || {},
    isIdleImageActive,
  });
  let objectPosition = null;

  if (resolvedOverride) {
    artworkUrl = resolvedOverride.url;
    sizePercentage = resolvedOverride.sizePercentage;
    objectFit = resolvedOverride.objectFit;
    objectPosition = resolvedOverride.objectPosition;
  }

  if (objectFit === "no_artwork") {
    return { url: null, sizePercentage, objectFit: "no_artwork", objectPosition };
  }

  // If no override found, use standard artwork (only when not in idle image mode)
  if (!artworkUrl && !isIdleImageActive) {
    artworkUrl =
      getValidArtworkAttr(attrs, "entity_picture_local") ||
      getValidArtworkAttr(attrs, "entity_picture") ||
      getValidArtworkAttr(attrs, "album_art") ||
      null;
  }

  // If still no artwork, check for configured fallback artwork (only when not in idle image mode)
  if (!artworkUrl && fallbackArtwork && !isIdleImageActive) {
    if (fallbackArtwork === "smart") {
      const isTV =
        attrs.media_title === "TV" ||
        attrs.media_channel ||
        attrs.app_id === "tv" ||
        attrs.app_id === "androidtv";
      if (isTV) {
        artworkUrl =
          "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTg0IiBoZWlnaHQ9IjE4NCIgdmlld0JveD0iMCAwIDE4NCAxODQiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjQwIiB5PSI0MCIgd2lkdGg9IjEwNCIgaGVpZ2h0PSI3OCIgcng9IjgiIGZpbGw9ImN1cnJlbnRDb2xvciIvcj4KPHJlY3QgeD0iNjgiIHk9IjEyMCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjgiIHJ4PSI0IiBmaWxsPSJjdXJyZW50Q29sb3IiLz4KPHJlY3QgeD0iODAiIHk9IjEzMCIgd2lkdGg9IjI0IiBoZWlnaHQ9IjgiIHJ4PSI0IiBmaWxsPSJjdXJyZW50Q29sb3IiLz4KPC9zdmc+Cg==";
      } else {
        artworkUrl =
          "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTg0IiBoZWlnaHQ9IjE4NCIgdmlld0JveD0iMCAwIDE4NCAxODQiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHg9IjM2IiB5PSI4NiIgd2lkdGg9IjIyIiBoZWlnaHQ9IjYyIiByeD0iOCIgZmlsbD0iY3VycmVudENvbG9yIi8+CjxyZWN0IHg9IjY4IiB5PSI5OCIgd2lkdGg9IjIyIiBoZWlnaHQ9IjkwIiByeD0iOCIgZmlsbD0iY3VycmVudENvbG9yIi8+CjxyZWN0IHg9IjEwMCIgeT0iNzAiIHdpZHRoPSIyMiIgaGVpZ2h0PSI3OCIgcng9IjgiIGZpbGw9ImN1cnJlbnRDb2xvciIvPgo8cmVjdCB4PSIxMzIiIHk9IjQyIiB3aWR0aD0iMjIiIGhlaWdodD0iMTA2IiByeD0iOCIgZmlsbD0iY3VycmVudENvbG9yIi8+Cjwvc3ZnPgo=";
      }
    } else if (typeof fallbackArtwork === "string") {
      artworkUrl = fallbackArtwork;
    }
  }

  artworkUrl = applyHostnameToUrl(artworkUrl, hostname);

  return { url: artworkUrl, sizePercentage, objectFit, objectPosition };
}

const configuredArtworkHostnames = new Set();

/**
 * Register a configured artwork hostname to bypass mixed-content rejection.
 * @param {string | null | undefined} hostname
 */
export function registerArtworkHostname(hostname) {
  if (!hostname || typeof hostname !== "string") return;
  const cleanHost = hostname.trim().replace(/\/+$/, "").toLowerCase();
  if (cleanHost && /^https?:\/\//i.test(cleanHost)) {
    configuredArtworkHostnames.add(cleanHost);
  }
}

/**
 * Clear all registered artwork hostnames (primarily for test isolation).
 */
export function clearConfiguredArtworkHostnames() {
  configuredArtworkHostnames.clear();
}

/**
 * Check if running inside Google Cast receiver environment (e.g., Nest Hub, Chromecast).
 * @returns {boolean}
 */
export function isCastReceiver() {
  return Boolean(
    typeof window !== "undefined" &&
    (window.location?.hostname === "cast.home-assistant.io" ||
      /** @type {any} */ (window).cast?.framework ||
      /** @type {any} */ (window).__onGCastApiAvailable)
  );
}

/**
 * Applies a hostname prefix to a relative URL.
 * @param {string} url - The artwork URL
 * @param {string} hostname - The hostname to prepend
 * @returns {string|null} The modified URL or null if invalid
 */
export function applyHostnameToUrl(url, hostname) {
  let finalUrl = url;

  if (hostname && typeof hostname === "string" && hostname.trim() !== "") {
    registerArtworkHostname(hostname);
    const cleanHost = hostname.trim().replace(/\/+$/, "");
    if (finalUrl && !/^https?:\/\//i.test(finalUrl) && !finalUrl.startsWith("data:")) {
      const cleanUrl = finalUrl.startsWith("/") ? finalUrl : `/${finalUrl}`;
      finalUrl = cleanHost + cleanUrl;
    }
    if (finalUrl && !isValidArtworkUrl(finalUrl, { allowHttp: true, hostname: cleanHost })) {
      return null;
    }
  } else {
    if (finalUrl && !isValidArtworkUrl(finalUrl)) {
      return null;
    }
  }

  return finalUrl;
}

const secureThumbnailCache = new Map();
const inFlightThumbnailRequests = new Map();
const MAX_SECURE_THUMBNAIL_CACHE_SIZE = 500;
const massQueueProxyTokenCache = new Map();
const inFlightProxyTokenRequests = new Map();
const MASS_QUEUE_TOKEN_TTL_MS = 300000;
/** @type {boolean | null} */
let massQueueAccessTokenSupported = null;
/** @type {boolean | null} */
let massQueueGetImageSupported = null;
/** @type {boolean | null} */
let massQueueDownloadEncodeSupported = null;

/**
 * Unwraps the inner payload from a `mass_queue.send_command` Home Assistant service response.
 * Supports v1.0.0 (`{ response: { result: payload } }`), pre-1.0.0 (`{ response: { response: payload } }`),
 * flat `{ response: payload }`, and `{ result: payload }`.
 *
 * @param {any} res
 * @returns {any}
 */
export function unwrapMassQueueCommandResponse(res) {
  if (res == null) return undefined;
  const inner = res.response;
  if (inner !== undefined && inner !== null) {
    if (typeof inner === "object" && !Array.isArray(inner)) {
      if ("result" in inner && inner.result !== undefined) {
        return inner.result;
      }
      if ("response" in inner && inner.response !== undefined) {
        return inner.response;
      }
    }
    return inner;
  }
  return res.result;
}

/**
 * Checks whether a WebSocket error indicates an unregistered/unknown command.
 * @param {any} err
 * @returns {boolean}
 */
function isUnknownWsCommandError(err) {
  return err?.code === "unknown_command" || /unknown command/i.test(String(err?.message || ""));
}

/**
 * Stores a resolved thumbnail URI in the LRU-capped cache.
 * @param {string} url
 * @param {string} resolvedImage
 */
function cacheSecureThumbnail(url, resolvedImage) {
  if (secureThumbnailCache.size >= MAX_SECURE_THUMBNAIL_CACHE_SIZE) {
    const oldestKey = secureThumbnailCache.keys().next().value;
    secureThumbnailCache.delete(oldestKey);
  }
  secureThumbnailCache.set(url, resolvedImage);
}

/**
 * Checks if a URL is an insecure http:// URL while running in an https: browser context.
 * Returns false in SSR/Node environments (when window is undefined) or when window.location.protocol is not "https:".
 * @param {string | null | undefined} [url]
 * @returns {boolean}
 */
export function isInsecureHttpUrlOnHttps(url) {
  if (!url || typeof url !== "string") return false;
  if (typeof window === "undefined" || window.location?.protocol !== "https:") {
    return false;
  }
  if (isCastReceiver()) return false;
  const trimmed = url.trim();
  if (!/^http:\/\//i.test(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  for (const host of configuredArtworkHostnames) {
    if (lower === host || lower.startsWith(host + "/") || lower.startsWith(host + "?")) {
      return false;
    }
  }
  return true;
}

/**
 * Retrieves a cached base64/secure data URI for a given thumbnail URL if available.
 * Refreshes the entry's position in the LRU cache on hit.
 * @param {string | null | undefined} [url]
 * @returns {string | null}
 */
export function getCachedSecureThumbnail(url) {
  if (!url || typeof url !== "string") return null;
  const cached = secureThumbnailCache.get(url);
  if (cached) {
    // Refresh LRU order on hit
    secureThumbnailCache.delete(url);
    secureThumbnailCache.set(url, cached);
    return cached;
  }
  return null;
}

/**
 * Clears or modifies the secure thumbnail cache (primarily for testing).
 * @param {string} [url]
 */
export function clearSecureThumbnailCache(url) {
  if (url) {
    secureThumbnailCache.delete(url);
    inFlightThumbnailRequests.delete(url);
  } else {
    secureThumbnailCache.clear();
    inFlightThumbnailRequests.clear();
    massQueueProxyTokenCache.clear();
    inFlightProxyTokenRequests.clear();
    massQueueAccessTokenSupported = null;
    massQueueGetImageSupported = null;
    massQueueDownloadEncodeSupported = null;
  }
}

/**
 * Resolves a browser-cached `/api/mass_queue_proxy/image/...` URL for a Music Assistant
 * media URI using `mass_queue/get_access_token` (v1.0.0+). Returns `null` when unavailable
 * or unsupported (e.g., pre-1.0.0 `mass_queue`, missing `configEntryId`).
 *
 * @param {any} hass
 * @param {string | null | undefined} mediaUri
 * @param {{ configEntryId?: string | null, entityId?: string | null }} [options={}]
 * @returns {Promise<string | null>}
 */
export async function getMassQueueProxyImageUrl(hass, mediaUri, options = {}) {
  if (
    massQueueAccessTokenSupported === false ||
    !hass?.callWS ||
    !mediaUri ||
    typeof mediaUri !== "string"
  ) {
    return null;
  }
  const trimmedUri = mediaUri.trim();
  if (!isMusicAssistantMediaUri(trimmedUri)) {
    return null;
  }
  const configEntryId =
    typeof options?.configEntryId === "string" && options.configEntryId.trim() !== ""
      ? options.configEntryId.trim()
      : null;
  if (!configEntryId || configEntryId === "auto") {
    return null;
  }

  const now = Date.now();
  const cachedEntry = massQueueProxyTokenCache.get(configEntryId);
  let token =
    cachedEntry && now - cachedEntry.ts < MASS_QUEUE_TOKEN_TTL_MS ? cachedEntry.token : null;

  if (!token) {
    if (inFlightProxyTokenRequests.has(configEntryId)) {
      token = await inFlightProxyTokenRequests.get(configEntryId);
    } else {
      const tokenPromise = (async () => {
        try {
          const response = await hass.callWS({
            type: "mass_queue/get_access_token",
            config_entry_id: configEntryId,
          });
          if (typeof response?.status === "boolean") {
            massQueueAccessTokenSupported = true;
          }
          if (response?.status === true && typeof response?.token === "string" && response.token) {
            massQueueProxyTokenCache.set(configEntryId, {
              token: response.token,
              ts: Date.now(),
            });
            return response.token;
          }
          return null;
        } catch (err) {
          if (isUnknownWsCommandError(err)) {
            massQueueAccessTokenSupported = false;
          }
          return null;
        } finally {
          inFlightProxyTokenRequests.delete(configEntryId);
        }
      })();
      inFlightProxyTokenRequests.set(configEntryId, tokenPromise);
      token = await tokenPromise;
    }
  }

  if (!token) {
    return null;
  }
  return `/api/mass_queue_proxy/image/${encodeURIComponent(configEntryId)}/${encodeURIComponent(
    trimmedUri
  )}?token=${encodeURIComponent(token)}`;
}

/**
 * Asynchronously resolves an insecure http:// thumbnail URL to a browser-cached proxy URL
 * (`mass_queue/get_access_token`, v1.0.0+) or data:image;base64 URI using `mass_queue/get_image`
 * (v1.0.0+), falling back to `mass_queue/download_and_encode_image` (pre-1.0.0).
 * Caches resolved images in memory with an LRU cap.
 *
 * @param {any} hass - Home Assistant connection object with callWS
 * @param {string | null | undefined} [url] - Insecure artwork URL
 * @param {{ mediaUri?: string | null, entityId?: string | null, configEntryId?: string | null }} [options={}]
 * @returns {Promise<string | null>} Secure/proxied URL or base64 data URI, or null if resolution fails
 */
export async function resolveSecureThumbnailUrl(hass, url, options = {}) {
  if (!url || typeof url !== "string" || !hass?.callWS) {
    return null;
  }

  // If already cached, return immediately and refresh LRU order
  const cached = getCachedSecureThumbnail(url);
  if (cached) {
    return cached;
  }

  // Deduplicate concurrent in-flight requests for the same URL
  if (inFlightThumbnailRequests.has(url)) {
    return inFlightThumbnailRequests.get(url);
  }

  // Normalize /imageproxy/ URLs: change size=0 to size=256 to avoid downloading massive raw images
  let fetchUrl = url;
  if (fetchUrl.includes("/imageproxy/") && /[?&]size=0\b/.test(fetchUrl)) {
    fetchUrl = fetchUrl.replace(/([?&]size=)0\b/, "$1256");
  }

  const fetchPromise = (async () => {
    try {
      const mediaUri = typeof options?.mediaUri === "string" ? options.mediaUri.trim() : "";
      const entityId = options?.entityId || null;
      const configEntryId = options?.configEntryId || null;

      if (
        mediaUri &&
        isMusicAssistantMediaUri(mediaUri) &&
        configEntryId &&
        massQueueAccessTokenSupported !== false
      ) {
        const proxyUrl = await getMassQueueProxyImageUrl(hass, mediaUri, {
          configEntryId,
          entityId,
        });
        if (proxyUrl && !isInsecureHttpUrlOnHttps(proxyUrl)) {
          cacheSecureThumbnail(url, proxyUrl);
          return proxyUrl;
        }
      }

      if (
        mediaUri &&
        isMusicAssistantMediaUri(mediaUri) &&
        (entityId || configEntryId) &&
        massQueueGetImageSupported !== false
      ) {
        try {
          const response = await hass.callWS({
            type: "mass_queue/get_image",
            media_uri: mediaUri,
            force_download: true,
            ...(entityId ? { entity_id: entityId } : { config_entry_id: configEntryId }),
          });
          if (typeof response?.status === "boolean") {
            massQueueGetImageSupported = true;
          }
          if (
            response?.image &&
            typeof response.image === "string" &&
            !isInsecureHttpUrlOnHttps(response.image)
          ) {
            massQueueGetImageSupported = true;
            cacheSecureThumbnail(url, response.image);
            return response.image;
          }
        } catch (err) {
          if (isUnknownWsCommandError(err)) {
            massQueueGetImageSupported = false;
          }
        }
      }

      if (
        massQueueAccessTokenSupported !== true &&
        massQueueGetImageSupported !== true &&
        massQueueDownloadEncodeSupported !== false
      ) {
        try {
          const response = await hass.callWS({
            type: "mass_queue/download_and_encode_image",
            url: fetchUrl,
          });
          if (
            response?.image &&
            typeof response.image === "string" &&
            !isInsecureHttpUrlOnHttps(response.image)
          ) {
            massQueueDownloadEncodeSupported = true;
            cacheSecureThumbnail(url, response.image);
            return response.image;
          }
        } catch (err) {
          if (isUnknownWsCommandError(err)) {
            massQueueDownloadEncodeSupported = false;
          }
        }
      }

      return null;
    } catch (_error) {
      return null;
    } finally {
      inFlightThumbnailRequests.delete(url);
    }
  })();

  inFlightThumbnailRequests.set(url, fetchPromise);
  return fetchPromise;
}

/**
 * Validate artwork URL to prevent proxy errors
 * @param {string | null | undefined} [url] - Artwork URL to validate
 * @param {{ allowHttp?: boolean, hostname?: string }} [options={}] - Validation options
 * @returns {boolean} True if valid
 */
export function isValidArtworkUrl(url, options = {}) {
  if (!url || typeof url !== "string") return false;

  // Check for obviously invalid URLs
  if (url.includes("undefined") || url.includes("null") || url.trim() === "") return false;

  let allowInsecure = Boolean(options?.allowHttp);
  if (!allowInsecure && options?.hostname && typeof options.hostname === "string") {
    const cleanHost = options.hostname.trim().replace(/\/+$/, "").toLowerCase();
    if (cleanHost && url.trim().toLowerCase().startsWith(cleanHost)) {
      allowInsecure = true;
    }
  }

  // Reject insecure HTTP URLs on HTTPS pages to prevent browser Mixed Content warnings
  if (!allowInsecure && isInsecureHttpUrlOnHttps(url)) return false;

  // Skip validation for data URLs and base64 images
  if (url.startsWith("data:")) return true;

  // Skip validation for localhost and relative URLs
  if (url.startsWith("/") || url.startsWith("./") || url.startsWith("../")) return true;

  // Check for valid URL format
  try {
    new URL(url);
    return true;
  } catch (e) {
    return false;
  }
}

export function getActionPlacement(action, index) {
  if (action?.placement !== undefined) {
    return action.placement;
  }
  // Legacy fallback
  if (typeof action?.in_menu === "string") return action.in_menu;
  if (action?.in_menu === "hidden") return "hidden";
  if (action?.in_menu === true) return "menu";
  return "chip";
}

/**
 * Checks if a given media title is a generic placeholder (such as "AirPlay", the entity's friendly name,
 * or the active app name) rather than genuine track/media metadata.
 *
 * @param {string|null|undefined} title - The media title to test
 * @param {string|null|undefined} [friendlyName] - The entity's friendly name
 * @param {string|null|undefined} [appName] - The active application name (e.g. "Infuse", "YouTube")
 * @returns {boolean} True if the title is considered a placeholder
 */
export function isPlaceholderMediaTitle(title, friendlyName, appName) {
  if (!title || typeof title !== "string") return true;
  const trimmed = title.trim().toLowerCase();
  if (trimmed === "" || trimmed === "airplay") return true;
  if (
    friendlyName &&
    typeof friendlyName === "string" &&
    trimmed === friendlyName.trim().toLowerCase()
  ) {
    return true;
  }
  if (appName && typeof appName === "string" && trimmed === appName.trim().toLowerCase()) {
    return true;
  }
  return false;
}

/**
 * Determines whether two paired media player entities are playing the same media/content.
 * Used when both the main entity and its paired Music Assistant entity are reporting playing state,
 * allowing the card to prioritize the main entity (e.g. Apple TV outputting audio to a HomePod).
 *
 * @param {import("./types").HassEntity|null|undefined} mainState - Main entity state object
 * @param {import("./types").HassEntity|null|undefined} maState - Music Assistant entity state object
 * @returns {boolean} True if both entities are determined to be playing the same media
 */
export function areEntitiesPlayingSameMedia(mainState, maState) {
  if (!mainState || !maState) return false;

  const mainAttrs = mainState.attributes || {};
  const maAttrs = maState.attributes || {};

  const mainTitle =
    typeof mainAttrs.media_title === "string" ? mainAttrs.media_title.trim().toLowerCase() : "";
  const maTitle =
    typeof maAttrs.media_title === "string" ? maAttrs.media_title.trim().toLowerCase() : "";

  // 1. Both entities have media_title and they match (case-insensitive)
  if (mainTitle && maTitle && mainTitle === maTitle) {
    return true;
  }

  // 2. Both entities have matching media_content_id
  const mainContentId = mainAttrs.media_content_id;
  const maContentId = maAttrs.media_content_id;
  if (mainContentId && maContentId && mainContentId === maContentId) {
    return true;
  }

  // 3. AirPlay receiver / sender indicators
  const mainName =
    typeof mainAttrs.friendly_name === "string" ? mainAttrs.friendly_name.trim().toLowerCase() : "";
  const maName =
    typeof maAttrs.friendly_name === "string" ? maAttrs.friendly_name.trim().toLowerCase() : "";
  const mainApp =
    typeof mainAttrs.app_name === "string" ? mainAttrs.app_name.trim().toLowerCase() : "";
  const maApp = typeof maAttrs.app_name === "string" ? maAttrs.app_name.trim().toLowerCase() : "";
  const mainAppId =
    typeof mainAttrs.app_id === "string" ? mainAttrs.app_id.trim().toLowerCase() : "";
  const maAppId = typeof maAttrs.app_id === "string" ? maAttrs.app_id.trim().toLowerCase() : "";
  const mainSource =
    typeof mainAttrs.source === "string" ? mainAttrs.source.trim().toLowerCase() : "";
  const maSource = typeof maAttrs.source === "string" ? maAttrs.source.trim().toLowerCase() : "";

  // Helper to test if a string signifies an AirPlay daemon or receiver
  const isAirPlayIndicator = (val) =>
    typeof val === "string" && (val === "airplay" || val.includes("tvairplay"));

  if (
    isAirPlayIndicator(maTitle) ||
    isAirPlayIndicator(maApp) ||
    isAirPlayIndicator(maSource) ||
    isAirPlayIndicator(maAppId)
  ) {
    return true;
  }
  if (
    isAirPlayIndicator(mainTitle) ||
    isAirPlayIndicator(mainApp) ||
    isAirPlayIndicator(mainSource) ||
    isAirPlayIndicator(mainAppId)
  ) {
    return true;
  }

  // 3b. App match: main entity app matches paired entity title, source, or app
  // (Common when Apple TV routes audio to HomePod/AirPlay: HomePod title or source is the tvOS app name like "Infuse" or "Disney+")
  if (mainApp && (maTitle === mainApp || maSource === mainApp || maApp === mainApp)) {
    return true;
  }
  if (maApp && (mainTitle === maApp || mainSource === maApp)) {
    return true;
  }
  if (mainAppId && maTitle && (mainAppId === maTitle || mainAppId.endsWith("." + maTitle))) {
    return true;
  }
  if (mainAppId && maSource && (mainAppId === maSource || mainAppId.endsWith("." + maSource))) {
    return true;
  }

  // 4. Cross-reference: one entity's title or source is the other's friendly_name
  if (mainName && (maTitle === mainName || maSource === mainName)) {
    return true;
  }
  if (maName && (mainTitle === maName || mainSource === maName)) {
    return true;
  }

  // 5. Main entity is playing with a title, but MA entity has no title
  // (Common when Apple TV AirPlays video/app audio to HomePod, which lacks track metadata)
  if (mainTitle && !maTitle) {
    return true;
  }

  // 6. Neither entity has a media_title (e.g. system sounds, video games, live streams)
  if (!mainTitle && !maTitle) {
    return true;
  }

  return false;
}

/**
 * @typedef {Object} ArtworkObject
 * @property {string|null} [url]
 * @property {number|null} [sizePercentage]
 * @property {string|null} [objectFit]
 * @property {string|null} [objectPosition]
 */

/**
 * Resolves artwork among metadata, playback, and main sources with intelligent fallbacks.
 * Prevents stale artwork from leaking when track titles mismatch.
 *
 * @param {Object} options
 * @param {ArtworkObject|null} [options.metadataArtwork] - Artwork object from the metadata entity.
 * @param {ArtworkObject|null} [options.playbackArtwork] - Artwork object from the playback control entity.
 * @param {ArtworkObject|null} [options.mainArtwork] - Artwork object from the main entity.
 * @param {string|null} [options.displayTitle] - The currently displayed track title.
 * @param {import("./types").HassEntity|null} [options.playbackStateObj] - State of playback entity.
 * @param {import("./types").HassEntity|null} [options.mainState] - State of main entity.
 * @param {boolean} [options.isPlayingSameMedia=false] - Whether entities are playing the same media.
 * @returns {ArtworkObject|null} Resolved artwork object or null.
 */
export function resolveSelectedArtwork({
  metadataArtwork = null,
  playbackArtwork = null,
  mainArtwork = null,
  displayTitle = null,
  playbackStateObj = null,
  mainState = null,
  isPlayingSameMedia = false,
}) {
  const isArtValid = (art) => Boolean(art?.url || art?.objectFit === "no_artwork");
  let selectedArt = isArtValid(metadataArtwork) ? metadataArtwork : null;

  const matchesTitle = (titleA, titleB) =>
    typeof titleA === "string" &&
    typeof titleB === "string" &&
    titleA.trim().toLowerCase() === titleB.trim().toLowerCase();

  // If a track title is actively displayed and metadata artwork is missing,
  // allow fallback to playback/main entity ONLY if they match the displayed title or are verified to play the same media.
  if (displayTitle && !selectedArt) {
    if (
      isArtValid(playbackArtwork) &&
      (matchesTitle(playbackStateObj?.attributes?.media_title, displayTitle) || isPlayingSameMedia)
    ) {
      selectedArt = playbackArtwork;
    } else if (
      isArtValid(mainArtwork) &&
      (matchesTitle(mainState?.attributes?.media_title, displayTitle) || isPlayingSameMedia)
    ) {
      selectedArt = mainArtwork;
    }
  }

  // When no display title is present (e.g. system sounds, gaming, idle), fall back to any available artwork.
  if (!displayTitle && !selectedArt) {
    if (isArtValid(playbackArtwork)) {
      selectedArt = playbackArtwork;
    } else if (isArtValid(mainArtwork)) {
      selectedArt = mainArtwork;
    } else {
      selectedArt = playbackArtwork || mainArtwork || null;
    }
  }

  return selectedArt || (isArtValid(metadataArtwork) ? metadataArtwork : null);
}

const _globRegexCache = new Map();

function getCachedGlobRegex(globStr) {
  let re = _globRegexCache.get(globStr);
  if (!re) {
    const escaped = globStr
      .split("*")
      .map((s) => s.replace(/[-[\]{}()+?.,\\^$|#\s]/g, "\\$&"))
      .join(".*");
    re = new RegExp("^" + escaped + "$");
    if (_globRegexCache.size > 200) {
      _globRegexCache.clear();
    }
    _globRegexCache.set(globStr, re);
  }
  return re;
}

/**
 * Test whether an entity ID or its friendly name matches any pattern in a list of glob patterns or exact IDs.
 * Supports '*' wildcard, case-insensitive, and matches against entityId and friendlyName.
 * @param {string} entityId
 * @param {string[] | string} [patterns]
 * @param {string} [friendlyName=""]
 * @returns {boolean}
 */
export function matchesEntityPattern(entityId, patterns, friendlyName = "") {
  if (!entityId || !patterns) return false;
  const list = Array.isArray(patterns)
    ? patterns
    : typeof patterns === "string"
      ? patterns.split(",").map((s) => s.trim())
      : [];
  if (list.length === 0) return false;

  const targetId = entityId.trim().toLowerCase();
  const targetName = (friendlyName || "").trim().toLowerCase();

  for (const raw of list) {
    if (!raw || typeof raw !== "string") continue;
    const p = raw.trim().toLowerCase();
    if (!p) continue;

    // 1. Direct equality against entity ID or friendly name
    if (p === targetId || (targetName && p === targetName)) return true;

    const pNoDomain = p.startsWith("media_player.") ? p.slice("media_player.".length) : p;

    if (targetName && pNoDomain && pNoDomain === targetName) return true;

    // 2. Wildcard glob matching
    if (p.includes("*")) {
      try {
        const re = getCachedGlobRegex(p);
        // Test entity ID
        if (re.test(targetId)) return true;

        // Test friendly name
        if (targetName) {
          if (re.test(targetName)) return true;
          if (pNoDomain && getCachedGlobRegex(pNoDomain).test(targetName)) return true;
          // If the pattern has a wildcard (e.g. media_player.*frame or *frame*),
          // also match if the friendly name contains the token (e.g. "Bedroom Frame TV" contains "frame")
          if (pNoDomain && pNoDomain.includes("*")) {
            const token = pNoDomain.replace(/\*/g, "").trim();
            if (token && targetName.includes(token)) return true;
          }
        }
      } catch {
        // Ignore invalid regex
      }
    } else {
      // 3. Keyword / substring match when pattern has no domain or wildcards (e.g. "frame")
      if (!p.includes(".")) {
        if (targetId.includes(p)) return true;
        if (targetName && targetName.includes(p)) return true;
      }
    }
  }
  return false;
}

/**
 * Find playing media_player entities that are not covered on the card and not excluded.
 * Implements MA duplicate deduplication: if an MA player and its physical counterpart
 * are playing the exact same track title + artist, only the MA entity is returned.
 * @param {Record<string, any>} states - hass.states object
 * @param {Set<string> | string[]} coveredIds - IDs already configured, resolved, or grouped
 * @param {string[] | string} [excludePatterns] - IDs or wildcard patterns to exclude
 * @param {Record<string, any>|null} [entitiesRegistry=null] - Optional entity registry map
 * @returns {string[]} Array of playing entity IDs
 */
export function findPlayingUnconfiguredPlayers(
  states,
  coveredIds,
  excludePatterns,
  entitiesRegistry = null
) {
  if (!states || typeof states !== "object") return [];
  const coveredSet = coveredIds instanceof Set ? coveredIds : new Set(coveredIds || []);

  const candidates = [];
  for (const id of getMediaPlayerEntityIds(states, entitiesRegistry)) {
    if (coveredSet.has(id)) continue;
    const st = states[id];
    if (!st || st.state !== "playing") continue;
    if (matchesEntityPattern(id, excludePatterns, st.attributes?.friendly_name)) continue;
    candidates.push({ id, st });
  }

  if (candidates.length === 0) return [];

  // Check if any candidate duplicates an already covered playing entity
  const coveredPlayingTracks = [];
  for (const id of coveredSet) {
    const st = states[id];
    if (st && st.state === "playing") {
      const title = (st.attributes?.media_title || "").trim().toLowerCase();
      const artist = (st.attributes?.media_artist || "").trim().toLowerCase();
      if (title && artist) {
        coveredPlayingTracks.push({
          id,
          title,
          artist,
          isMa: isMusicAssistantEntity(st),
        });
      }
    }
  }

  const filtered = [];
  for (const c of candidates) {
    const title = (c.st.attributes?.media_title || "").trim().toLowerCase();
    const artist = (c.st.attributes?.media_artist || "").trim().toLowerCase();

    if (title && artist && coveredPlayingTracks.length > 0) {
      const match = coveredPlayingTracks.find((cp) => cp.title === title && cp.artist === artist);
      if (match) {
        continue;
      }
    }
    filtered.push(c);
  }

  // Deduplicate between candidates themselves by title + artist
  const groups = new Map();
  const result = [];

  for (const c of filtered) {
    const title = (c.st.attributes?.media_title || "").trim().toLowerCase();
    const artist = (c.st.attributes?.media_artist || "").trim().toLowerCase();
    if (!title || !artist) {
      result.push(c.id);
      continue;
    }
    const key = `${title}:::${artist}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(c);
  }

  for (const [, group] of groups.entries()) {
    if (group.length === 1) {
      result.push(group[0].id);
      continue;
    }
    const maItem = group.find((c) => isMusicAssistantEntity(c.st));
    const nonMaItem = group.find((c) => !isMusicAssistantEntity(c.st));
    if (maItem && nonMaItem) {
      result.push(maItem.id);
      for (const item of group) {
        if (item !== maItem && item !== nonMaItem && isMusicAssistantEntity(item.st)) {
          result.push(item.id);
        }
      }
    } else {
      for (const item of group) {
        result.push(item.id);
      }
    }
  }

  return result;
}

/**
 * Search media_player entities across Home Assistant states.
 * @param {Record<string, any>} states
 * @param {string} query
 * @param {Set<string> | string[]} coveredIds
 * @param {string[] | string} [excludePatterns]
 * @param {number} [limit=8]
 * @param {Record<string, any>|null} [entitiesRegistry=null]
 * @returns {Array<{ id: string, name: string, state: string, icon: string, isPlaying: boolean }>}
 */
export function searchMediaPlayers(
  states,
  query,
  coveredIds,
  excludePatterns,
  limit = 8,
  entitiesRegistry = null
) {
  if (!states || typeof states !== "object") return [];
  const coveredSet = coveredIds instanceof Set ? coveredIds : new Set(coveredIds || []);
  const q = (query || "").trim().toLowerCase();

  const results = [];
  for (const id of getMediaPlayerEntityIds(states, entitiesRegistry)) {
    if (coveredSet.has(id)) continue;
    const st = states[id];
    if (!st || st.state === "unavailable" || st.state === "unknown") continue;

    const friendlyName = st.attributes?.friendly_name || id;
    if (matchesEntityPattern(id, excludePatterns, friendlyName)) continue;
    const nameLower = friendlyName.toLowerCase();
    const idLower = id.toLowerCase();

    if (q) {
      if (!nameLower.includes(q) && !idLower.includes(q)) continue;
    }

    results.push({
      id,
      name: friendlyName,
      state: st.state,
      icon: st.attributes?.icon || "mdi:cast",
      isPlaying: st.state === "playing",
    });
  }

  results.sort((a, b) => {
    if (a.isPlaying !== b.isPlaying) return a.isPlaying ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return results.slice(0, limit);
}

/**
 * Parses a remote_commands configuration value (object or JSON string) into a key-to-command map.
 *
 * @param {any} raw - Object map or JSON string (supports single-quoted fallback)
 * @returns {Record<string, string>|null} Parsed command map or null
 */
export function parseRemoteCommandsMap(raw) {
  let parsed = raw;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch (_) {
      try {
        parsed = JSON.parse(parsed.replace(/'/g, '"'));
      } catch (_ignored) {
        return null;
      }
    }
  }
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
}

/**
 * Resolves the appropriate command string to send to a remote entity,
 * accounting for custom command overrides and platform-specific mappings
 * (such as androidtv_remote requiring DPAD keycodes).
 *
 * @param {string} command - Generic command name (e.g. 'up', 'down', 'select')
 * @param {string} [targetEntity] - Target remote entity ID
 * @param {import("./types.d.ts").HomeAssistant|any} [hass] - Home Assistant instance
 * @param {object} [options]
 * @param {Record<string, string>|string} [options.customCommands] - Custom remote_commands map or JSON string
 * @param {string} [options.platform] - Explicit remote platform override
 * @param {string} [options.currentEntityId] - Associated media player entity ID
 * @returns {string} The resolved command string to dispatch
 */
export function resolveRemoteCommand(command, targetEntity, hass = null, options = {}) {
  if (!command) return command;

  // 1. Custom command override takes highest precedence
  const custom = parseRemoteCommandsMap(options.customCommands);
  if (custom && typeof custom[command] === "string" && custom[command].trim() !== "") {
    return custom[command].trim();
  }

  // 2. Platform detection (e.g., androidtv_remote)
  const rawPlatform =
    options.platform ||
    (targetEntity && hass?.entities?.[targetEntity]?.platform) ||
    (options.currentEntityId && hass?.entities?.[options.currentEntityId]?.platform);
  const platform = typeof rawPlatform === "string" ? rawPlatform.trim().toLowerCase() : "";

  if (platform === "androidtv_remote") {
    if (ANDROIDTV_REMOTE_COMMAND_MAP[command]) {
      return ANDROIDTV_REMOTE_COMMAND_MAP[command];
    }
  }

  return command;
}

/**
 * Checks whether the given media player state represents an active podcast or audiobook playback.
 * @param {import("./types.d.ts").HassEntity|null|undefined} stateObj
 * @returns {boolean}
 */
export function isPodcastOrAudiobook(stateObj) {
  if (!stateObj?.attributes || !["playing", "paused", "buffering"].includes(stateObj.state)) {
    return false;
  }
  const attrs = stateObj.attributes;
  const contentType =
    typeof attrs.media_content_type === "string"
      ? attrs.media_content_type.trim().toLowerCase()
      : "";
  const massItemType =
    typeof attrs.mass_item_type === "string" ? attrs.mass_item_type.trim().toLowerCase() : "";
  const contentId =
    typeof attrs.media_content_id === "string" ? attrs.media_content_id.trim().toLowerCase() : "";

  if (
    contentType === "podcast" ||
    contentType === "podcast_episode" ||
    contentType === "audiobook"
  ) {
    return true;
  }
  if (
    massItemType === "podcast" ||
    massItemType === "podcast_episode" ||
    massItemType === "audiobook"
  ) {
    return true;
  }
  if (
    contentId.startsWith("library://podcast") ||
    contentId.startsWith("library://audiobook") ||
    contentId.startsWith("podcast://") ||
    contentId.startsWith("audiobook://") ||
    contentId.startsWith("spotify:episode:") ||
    contentId.startsWith("spotify://episode/")
  ) {
    return true;
  }
  return false;
}

/**
 * Resolve the entity and sound mode list/current mode for a selected player,
 * checking the main entity first and falling back to a linked media_player volume_entity.
 *
 * @param {import("./types.d.ts").HomeAssistant|null|undefined} hass
 * @param {string|null|undefined} mainEntityId
 * @param {string|null|undefined} volumeEntityId
 * @returns {{ entityId: string|null, soundModeList: string[], currentSoundMode: string|null }}
 */
export function resolveSoundModeSource(hass, mainEntityId, volumeEntityId) {
  const states = hass?.states;
  if (states && mainEntityId) {
    const mainState = states[mainEntityId];
    const mainList = mainState?.attributes?.sound_mode_list;
    if (Array.isArray(mainList) && mainList.length > 0) {
      return {
        entityId: mainEntityId,
        soundModeList: mainList,
        currentSoundMode: mainState?.attributes?.sound_mode ?? null,
      };
    }
  }

  if (
    states &&
    volumeEntityId &&
    volumeEntityId !== mainEntityId &&
    typeof volumeEntityId === "string" &&
    volumeEntityId.startsWith("media_player.")
  ) {
    const volState = states[volumeEntityId];
    const volList = volState?.attributes?.sound_mode_list;
    if (Array.isArray(volList) && volList.length > 0) {
      return {
        entityId: volumeEntityId,
        soundModeList: volList,
        currentSoundMode: volState?.attributes?.sound_mode ?? null,
      };
    }
  }

  return {
    entityId: null,
    soundModeList: [],
    currentSoundMode: null,
  };
}

/**
 * Resolves the TTS entity ID to use for announcements, honoring any configured override
 * or falling back to an available HA `tts.*` entity.
 *
 * @param {import("./types.d.ts").HomeAssistant|null|undefined} hass
 * @param {string} [configuredTtsEntity=""]
 * @returns {string|null}
 */
export function resolveTtsEntity(hass, configuredTtsEntity = "") {
  if (typeof configuredTtsEntity === "string" && configuredTtsEntity.trim() !== "") {
    return configuredTtsEntity.trim();
  }
  const ids = getTtsEntityIds(hass?.states, hass?.entities);
  if (ids.length === 0) return null;
  const availableId = ids.find((id) => hass?.states?.[id]?.state !== "unavailable");
  return availableId || ids[0];
}

/**
 * Build inline CSS custom property declarations for a custom card font color.
 * Ensures both main card elements and overlay/search/sheet elements honor `font_color`.
 * @param {string | null | undefined} cardFontColor
 * @returns {string | null}
 */
export function buildFontColorCssVars(cardFontColor) {
  if (typeof cardFontColor !== "string" || cardFontColor.trim().length === 0) {
    return null;
  }
  const color = cardFontColor.trim();
  const secondaryColor = `color-mix(in srgb, ${color} 72%, transparent)`;
  const placeholderIconColor = `color-mix(in srgb, ${color} 65%, transparent)`;
  return (
    [
      `--primary-text: ${color}`,
      `--primary-text-color: ${color}`,
      `--secondary-text: ${color}`,
      `--secondary-text-color: ${color}`,
      `--yamp-icon-color: ${color}`,
      `--yamp-overlay-text: ${color}`,
      `--yamp-overlay-text-secondary: ${secondaryColor}`,
      `--search-text: ${color}`,
      `--search-text-secondary: ${secondaryColor}`,
      `--search-input-text: ${color}`,
      `--search-thumb-placeholder-icon: ${placeholderIconColor}`,
    ].join("; ") + ";"
  );
}
