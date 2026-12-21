import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

// Setup mock browser globals before importing Lit component
const g = /** @type {any} */ (globalThis);
g.window = globalThis;
if (!g.customElements) {
  g.customElements = { define() {} };
}
if (!g.HTMLElement) {
  class MockHTMLElement {
    attachShadow() {
      return {};
    }
  }
  g.HTMLElement = MockHTMLElement;
}
g.__VERSION__ = "1.0.0-test";

const { YetAnotherMediaPlayerCard } = await import("../src/yet-another-media-player.js");
const { renderMainMenu } = await import("../src/sheets/options-sheet.js");
const { renderSearchSubFilters, renderSearchInOptions } =
  await import("../src/sheets/options-search-sheet.js");
const {
  getMassQueueProxyImageUrl,
  resolveSecureThumbnailUrl,
  getCachedSecureThumbnail,
  clearSecureThumbnailCache,
  parseMusicAssistantUri,
} = await import("../src/yamp-utils.js");
const {
  QueueController,
  extractMassQueueControlEntities,
  normalizeMassQueueArtistAlbums,
  normalizeMassQueueArtistTracks,
  resetMassQueueCapabilityFlagsForTests,
} = await import("../src/controllers/queue-controller.js");
const { SearchController } = await import("../src/controllers/search-controller.js");
const { getMassQueueConfigEntryId } = await import("../src/search-sheet.js");

/**
 * Recursively extracts text and stringified attributes/values from a Lit TemplateResult.
 * @param {any} tpl
 * @returns {string}
 */
function flattenTemplateText(tpl) {
  if (tpl == null || typeof tpl === "symbol") return "";
  if (typeof tpl === "string" || typeof tpl === "number" || typeof tpl === "boolean") {
    return String(tpl);
  }
  if (Array.isArray(tpl)) {
    return tpl.map(flattenTemplateText).join(" ");
  }
  if (typeof tpl === "object") {
    const strings = Array.isArray(tpl.strings) ? tpl.strings.join(" ") : "";
    const values = Array.isArray(tpl.values) ? tpl.values.map(flattenTemplateText).join(" ") : "";
    return `${strings} ${values}`;
  }
  return "";
}

describe("mass_queue v1.0.0 Enhancements & Backwards Compatibility", () => {
  beforeEach(async () => {
    clearSecureThumbnailCache();
    resetMassQueueCapabilityFlagsForTests();
    await getMassQueueConfigEntryId({ services: {} });
  });

  afterEach(async () => {
    clearSecureThumbnailCache();
    resetMassQueueCapabilityFlagsForTests();
    await getMassQueueConfigEntryId({ services: {} });
  });

  describe("1. Browser-cached proxy image URLs (mass_queue/get_access_token)", () => {
    it("fetches token once and builds /api/mass_queue_proxy/image/... URLs for MA URIs", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const hass = /** @type {any} */ ({
        callWS: async (/** @type {any} */ msg) => {
          wsCalls.push(msg);
          if (msg.type === "mass_queue/get_access_token") {
            return { status: true, token: "tok_abc_123" };
          }
          return null;
        },
      });

      const url1 = await resolveSecureThumbnailUrl(
        hass,
        "http://192.168.6.90:8095/imageproxy/item1?size=0",
        {
          mediaUri: "library://track/101",
          entityId: "media_player.white_echo_8",
          configEntryId: "mq_entry_1",
        }
      );
      const url2 = await resolveSecureThumbnailUrl(
        hass,
        "http://192.168.6.90:8095/imageproxy/item2?size=0",
        {
          mediaUri: "library://track/102",
          entityId: "media_player.white_echo_8",
          configEntryId: "mq_entry_1",
        }
      );

      assert.equal(
        url1,
        "/api/mass_queue_proxy/image/mq_entry_1/library%3A%2F%2Ftrack%2F101?token=tok_abc_123"
      );
      assert.equal(
        url2,
        "/api/mass_queue_proxy/image/mq_entry_1/library%3A%2F%2Ftrack%2F102?token=tok_abc_123"
      );
      // Token fetched only once across multiple tracks
      assert.equal(wsCalls.length, 1);
      assert.deepEqual(wsCalls[0], {
        type: "mass_queue/get_access_token",
        config_entry_id: "mq_entry_1",
      });
      assert.equal(
        getCachedSecureThumbnail("http://192.168.6.90:8095/imageproxy/item1?size=0"),
        url1
      );
    });

    it("falls back cleanly from get_access_token -> get_image -> download_and_encode_image on pre-1.0.0", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const hass = /** @type {any} */ ({
        callWS: async (/** @type {any} */ msg) => {
          wsCalls.push(msg);
          if (msg.type === "mass_queue/get_access_token" || msg.type === "mass_queue/get_image") {
            const err = /** @type {any} */ (new Error("Unknown command."));
            err.code = "unknown_command";
            throw err;
          }
          if (msg.type === "mass_queue/download_and_encode_image") {
            return { image: "data:image/jpeg;base64,LEGACY_FALLBACK" };
          }
          return null;
        },
      });

      const result = await resolveSecureThumbnailUrl(
        hass,
        "http://192.168.6.90:8095/imageproxy/legacy?size=0",
        {
          mediaUri: "library://track/55",
          entityId: "media_player.white_echo_8",
          configEntryId: "mq_entry_1",
        }
      );

      assert.equal(result, "data:image/jpeg;base64,LEGACY_FALLBACK");
      assert.deepEqual(
        wsCalls.map((c) => c.type),
        [
          "mass_queue/get_access_token",
          "mass_queue/get_image",
          "mass_queue/download_and_encode_image",
        ]
      );
    });

    it("returns null from getMassQueueProxyImageUrl for non-MA URIs or missing configEntryId", async () => {
      const hass = /** @type {any} */ ({
        callWS: async () => ({ status: true, token: "tok" }),
      });
      assert.equal(
        await getMassQueueProxyImageUrl(hass, "https://example.com/a.jpg", {
          configEntryId: "mq_1",
        }),
        null
      );
      assert.equal(
        await getMassQueueProxyImageUrl(hass, "library://track/1", { configEntryId: "auto" }),
        null
      );
      assert.equal(await getMassQueueProxyImageUrl(hass, "library://track/1", {}), null);
    });
  });

  describe("2. Entity info, control_entities & queue_info helpers", () => {
    it("extractMassQueueControlEntities filters invalid and nonexistent entities", () => {
      const states = /** @type {Record<string, any>} */ ({
        "button.echo_fav": { state: "unknown" },
        "switch.echo_crossfade": { state: "on" },
        "switch.echo_autoplay": { state: "off" },
      });
      const extracted = extractMassQueueControlEntities(
        {
          control_entities: {
            favorite: "button.echo_fav",
            crossfade: "switch.echo_crossfade",
            autoplay: "switch.echo_autoplay",
            night_mode: "switch.missing_entity",
            speech_enhancement: null,
            loudness: "",
          },
        },
        states
      );
      assert.deepEqual(extracted, {
        favorite: "button.echo_fav",
        crossfade: "switch.echo_crossfade",
        autoplay: "switch.echo_autoplay",
      });
    });

    it("respects disable_mass_queue: true and missing mass_queue service in getEntityInfo/getQueueInfo", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: true },
        hass: {
          services: { mass_queue: {} },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              return { status: true, control_entities: { favorite: "button.x" } };
            },
          },
        },
      });
      const qc = new QueueController(host);

      assert.equal(await qc.getEntityInfo("media_player.white_echo_8"), null);
      assert.equal(await qc.getQueueInfo("media_player.white_echo_8"), null);
      assert.equal(wsCalls.length, 0);

      host.config.disable_mass_queue = false;
      host.hass.services = {};
      assert.equal(await qc.getEntityInfo("media_player.white_echo_8"), null);
      assert.equal(await qc.getQueueInfo("media_player.white_echo_8"), null);
      assert.equal(wsCalls.length, 0);
    });

    it("caches getEntityInfo/getQueueInfo and remembers unknown_command on pre-1.0.0 get_queue_info", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        hass: {
          services: { mass_queue: {} },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "mass_queue/get_info") {
                return {
                  status: true,
                  control_entities: { favorite: "button.echo_fav" },
                };
              }
              if (msg.type === "mass_queue/get_queue_info") {
                const err = /** @type {any} */ (new Error("Unknown command."));
                err.code = "unknown_command";
                throw err;
              }
              return null;
            },
          },
        },
      });
      const qc = new QueueController(host);

      const info1 = await qc.getEntityInfo("media_player.white_echo_8");
      const info2 = await qc.getEntityInfo("media_player.white_echo_8");
      assert.equal(info1?.control_entities?.favorite, "button.echo_fav");
      assert.equal(info2?.control_entities?.favorite, "button.echo_fav");
      assert.equal(wsCalls.filter((c) => c.type === "mass_queue/get_info").length, 1);

      assert.equal(await qc.getQueueInfo("media_player.white_echo_8"), null);
      assert.equal(await qc.getQueueInfo("media_player.white_echo_8"), null);
      assert.equal(wsCalls.filter((c) => c.type === "mass_queue/get_queue_info").length, 1);
    });

    it("negative-caches failed or rejected getEntityInfo lookups and reports hasFreshEntityInfo", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      let shouldReject = false;
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        hass: {
          services: { mass_queue: {} },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (shouldReject) {
                throw new Error("boom");
              }
              return { status: false };
            },
          },
        },
      });
      const qc = new QueueController(host);

      assert.equal(qc.hasFreshEntityInfo("media_player.white_echo_8"), false);
      assert.equal(await qc.getEntityInfo("media_player.white_echo_8"), null);
      assert.equal(qc.hasFreshEntityInfo("media_player.white_echo_8"), true);
      assert.equal(await qc.getEntityInfo("media_player.white_echo_8"), null);
      assert.equal(wsCalls.filter((c) => c.type === "mass_queue/get_info").length, 1);

      shouldReject = true;
      assert.equal(qc.hasFreshEntityInfo("media_player.other_player"), false);
      assert.equal(await qc.getEntityInfo("media_player.other_player"), null);
      assert.equal(qc.hasFreshEntityInfo("media_player.other_player"), true);
      assert.equal(await qc.getEntityInfo("media_player.other_player"), null);
      assert.equal(wsCalls.filter((c) => c.entity_id === "media_player.other_player").length, 1);
    });
  });

  describe("3. Favorite button discovery & menu toggles via control_entities", () => {
    it("_getFavoriteButtonEntity prefers control_entities.favorite when mass_queue is active, and falls back when disabled", () => {
      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.white_echo_8"],
      });
      card._selectedIndex = 0;
      card._massQueueAvailable = true;
      card.hass = {
        services: { mass_queue: {} },
        entities: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            platform: "music_assistant",
            device_id: "dev_echo_8",
          },
          "button.white_echo_8_favorite_heuristic": {
            entity_id: "button.white_echo_8_favorite_heuristic",
            platform: "music_assistant",
            device_id: "dev_echo_8",
          },
        },
        states: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            state: "playing",
            attributes: { app_id: "music_assistant", active_queue: "q1" },
          },
          "button.white_echo_8_favorite_current_song_2": {
            entity_id: "button.white_echo_8_favorite_current_song_2",
            state: "unknown",
            attributes: { friendly_name: "White Echo 8 Favorite" },
          },
          "button.white_echo_8_favorite_heuristic": {
            entity_id: "button.white_echo_8_favorite_heuristic",
            state: "unknown",
            attributes: { friendly_name: "Favorite Heuristic" },
          },
        },
      };
      card._queueController.entityInfoCache.set("media_player.white_echo_8", {
        ts: Date.now(),
        data: {
          status: true,
          control_entities: {
            favorite: "button.white_echo_8_favorite_current_song_2",
          },
        },
      });

      assert.equal(card._getFavoriteButtonEntity(), "button.white_echo_8_favorite_current_song_2");

      // When disable_mass_queue is true, falls back to heuristic entity
      card.setConfig({
        type: "custom:yet-another-media-player",
        disable_mass_queue: true,
        entities: ["media_player.white_echo_8"],
      });
      assert.equal(card._getFavoriteButtonEntity(), "button.white_echo_8_favorite_heuristic");
    });

    it("renderMainMenu surfaces control_entities switches only when mass_queue is enabled and not hidden", () => {
      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.white_echo_8"],
      });
      card._selectedIndex = 0;
      card._massQueueAvailable = true;
      card.hass = {
        services: { mass_queue: {} },
        states: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            state: "playing",
            attributes: {
              friendly_name: "White Echo 8",
              app_id: "music_assistant",
              active_queue: "q1",
            },
          },
          "switch.white_echo_8_crossfade": {
            entity_id: "switch.white_echo_8_crossfade",
            state: "on",
          },
          "switch.white_echo_8_autoplay": {
            entity_id: "switch.white_echo_8_autoplay",
            state: "off",
          },
          "switch.white_echo_8_night_mode": {
            entity_id: "switch.white_echo_8_night_mode",
            state: "off",
          },
        },
      };
      card._queueController.entityInfoCache.set("media_player.white_echo_8", {
        ts: Date.now(),
        data: {
          status: true,
          control_entities: {
            crossfade: "switch.white_echo_8_crossfade",
            autoplay: "switch.white_echo_8_autoplay",
            night_mode: "switch.white_echo_8_night_mode",
          },
        },
      });

      const rendered = flattenTemplateText(renderMainMenu.call(card, [], [], false, [], null));
      assert.ok(rendered.includes("Crossfade"));
      assert.ok(rendered.includes("Autoplay"));
      assert.ok(rendered.includes("Night Mode"));
      assert.ok(!rendered.includes("Speech Enhancement"));

      // Hidden via hidden_menu_options
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: [
          { entity: "media_player.white_echo_8", hidden_menu_options: ["crossfade", "night_mode"] },
        ],
      });
      const hiddenRendered = flattenTemplateText(
        renderMainMenu.call(card, [], [], false, [], null)
      );
      assert.ok(!hiddenRendered.includes("Crossfade"));
      assert.ok(hiddenRendered.includes("Autoplay"));
      assert.ok(!hiddenRendered.includes("Night Mode"));

      // Disabled via disable_mass_queue
      card.setConfig({
        type: "custom:yet-another-media-player",
        disable_mass_queue: true,
        entities: ["media_player.white_echo_8"],
      });
      const disabledRendered = flattenTemplateText(
        renderMainMenu.call(card, [], [], false, [], null)
      );
      assert.ok(!disabledRendered.includes("Autoplay"));
    });
  });

  describe("4. Artist discography & top tracks (get_artist_albums / get_artist_top_tracks)", () => {
    it("normalizes get_artist_albums and get_artist_top_tracks payloads", () => {
      const albums = normalizeMassQueueArtistAlbums(
        [
          {
            item_id: "1",
            name: "Legend",
            uri: "apple_music://album/1",
            year: 1984,
            artists: [{ name: "Bob Marley" }],
            metadata: { images: [{ type: "thumb", path: "https://example.com/legend.jpg" }] },
          },
        ],
        "Bob Marley"
      );
      assert.equal(albums.length, 1);
      assert.equal(albums[0].title, "Legend");
      assert.equal(albums[0].media_class, "album");
      assert.equal(albums[0].is_browsable, true);
      assert.equal(albums[0].thumbnail, "https://example.com/legend.jpg");

      const tracks = normalizeMassQueueArtistTracks(
        [
          {
            media_title: "Three Little Birds",
            media_content_id: "library://track/46598",
            media_artist: "Bob Marley",
            media_album_name: "Legend",
            media_image: "https://example.com/bird.jpg",
            duration: 181,
            favorite: true,
          },
        ],
        "Bob Marley"
      );
      assert.equal(tracks.length, 1);
      assert.equal(tracks[0].title, "Three Little Birds");
      assert.equal(tracks[0].media_class, "track");
      assert.equal(tracks[0].is_browsable, false);
      assert.equal(tracks[0].favorite, true);
    });

    it("SearchController.loadArtistAlbums uses mass_queue.get_artist_albums when available, and falls back to browse_media when absent", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        _selectedIndex: 0,
        currentEntityId: "media_player.white_echo_8",
        _massQueueAvailable: true,
        _searchQuery: "",
        _searchResults: [],
        _searchHierarchy: [],
        _isMusicAssistantEntity: () => true,
        _getMusicAssistantState: () => ({ entity_id: "media_player.white_echo_8" }),
        _getSearchEntityId: () => "media_player.white_echo_8",
        _resolveTemplateAtActionTime: async (/** @type {any} */ id) => id,
        hass: {
          user: { is_admin: true },
          services: {
            mass_queue: {
              get_artist_albums: {},
              get_artist_top_tracks: {},
            },
          },
          callWS: async () => ({ mass_queue: { get_artist_albums: {} } }),
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_artist" }];
              }
              if (msg.type === "call_service" && msg.service === "get_artist_albums") {
                return {
                  response: {
                    albums: [
                      {
                        item_id: "1469575763",
                        name: "Legend (MQ)",
                        uri: "apple_music://album/1469575763",
                        artists: [{ name: "Bob Marley" }],
                      },
                    ],
                  },
                };
              }
              if (msg.type === "call_service" && msg.service === "get_artist_top_tracks") {
                return {
                  response: {
                    tracks: [
                      {
                        media_title: "Could You Be Loved",
                        media_content_id: "apple_music://track/1469575893",
                        media_artist: "Bob Marley",
                      },
                    ],
                  },
                };
              }
              if (msg.type === "call_service" && msg.service === "browse_media") {
                return {
                  response: {
                    "media_player.white_echo_8": {
                      result: {
                        children: [
                          {
                            title: "Legend (Browse)",
                            media_content_id: "apple_music://album/1469575763",
                            media_class: "album",
                            media_content_type: "album",
                          },
                        ],
                      },
                    },
                  },
                };
              }
              return {};
            },
          },
        },
      });
      host._queueController = new QueueController(host);
      const sc = new SearchController(host);

      await sc.loadArtistAlbums("apple_music://artist/3174628", "Bob Marley");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Legend (MQ)");

      // Top tracks via artist hierarchy + doSearch("track"), then toggle back to doSearch("album")
      host._searchHierarchy = [
        { type: "artist", name: "Bob Marley", uri: "apple_music://artist/3174628" },
      ];
      await sc.doSearch("track");
      assert.equal(host._searchMediaClassFilter, "track");
      assert.ok(host._searchBreadcrumb.includes("Bob Marley"));
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Could You Be Loved");

      await sc.doSearch("album");
      assert.equal(host._searchMediaClassFilter, "album");
      assert.equal(host._searchBreadcrumb, "Albums by Bob Marley");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Legend (MQ)");

      // When get_artist_albums is absent (pre-1.0.0), falls back to browse_media
      host.hass.services = { mass_queue: {} };
      await sc.loadArtistAlbums("apple_music://artist/3174628", "Bob Marley");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Legend (Browse)");
    });

    it("renders Albums and Top Tracks chips inside artist hierarchy only when get_artist_top_tracks is available and enabled", () => {
      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.white_echo_8"],
      });
      card._selectedIndex = 0;
      card._massQueueAvailable = true;
      card._usingMusicAssistant = true;
      card._searchAttempted = true;
      card._searchMediaClassFilter = "album";
      card._searchBreadcrumb = "Albums by Bob Marley";
      card._searchResults = [{ title: "Legend", media_class: "album" }];
      card._searchHierarchy = [
        { type: "artist", name: "Bob Marley", uri: "apple_music://artist/3174628" },
      ];
      card.hass = {
        services: {
          mass_queue: {
            get_artist_top_tracks: {},
          },
        },
        states: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            state: "playing",
            attributes: { app_id: "music_assistant", active_queue: "q1" },
          },
        },
      };

      const artistHtml = flattenTemplateText(renderSearchInOptions.call(card, true));
      assert.ok(artistHtml.includes("search-filter-chip-row"));
      assert.ok(artistHtml.includes("Albums"));
      assert.ok(artistHtml.includes("Top Tracks"));

      // Hidden when get_artist_top_tracks service is absent (pre-1.0.0)
      card.hass.services = { mass_queue: {} };
      const preV1Html = flattenTemplateText(renderSearchInOptions.call(card, true));
      assert.ok(!preV1Html.includes("Top Tracks"));

      // Hidden when disable_mass_queue is true
      card.hass.services = { mass_queue: { get_artist_top_tracks: {} } };
      card.setConfig({
        type: "custom:yet-another-media-player",
        disable_mass_queue: true,
        entities: ["media_player.white_echo_8"],
      });
      const disabledHtml = flattenTemplateText(renderSearchInOptions.call(card, true));
      assert.ok(!disabledHtml.includes("Top Tracks"));
    });

    it("hides top-level Favorites/Recents/Next Up/Recommendations sub-filters inside browse hierarchy while keeping Radio Mode", () => {
      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.white_echo_8"],
      });
      card._selectedIndex = 0;
      card._massQueueAvailable = true;
      card._hasMassQueueIntegration = true;
      card._usingMusicAssistant = true;
      card._searchAttempted = true;
      card._searchResults = [{ title: "Legend", media_class: "album" }];
      card.hass = {
        services: { mass_queue: {} },
        states: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            state: "playing",
            attributes: { app_id: "music_assistant", active_queue: "q1" },
          },
        },
      };

      // Top-level search view shows sub-filters
      card._searchHierarchy = [];
      const topHtml = flattenTemplateText(renderSearchSubFilters.call(card, true));
      assert.ok(topHtml.includes("Favorites"));
      assert.ok(topHtml.includes("Recently Played"));
      assert.ok(topHtml.includes("Next Up"));
      assert.ok(topHtml.includes("Recommendations"));
      assert.ok(topHtml.includes("Radio Mode"));

      // Inside artist hierarchy hides top-level filters while preserving Radio Mode and count
      card._searchHierarchy = [
        { type: "artist", name: "Bob Marley", uri: "apple_music://artist/3174628" },
      ];
      const hierarchyHtml = flattenTemplateText(renderSearchSubFilters.call(card, true));
      assert.ok(!hierarchyHtml.includes("Favorites"));
      assert.ok(!hierarchyHtml.includes("Recently Played"));
      assert.ok(!hierarchyHtml.includes("Next Up"));
      assert.ok(!hierarchyHtml.includes("Recommendations"));
      assert.ok(hierarchyHtml.includes("Radio Mode"));
      assert.ok(hierarchyHtml.includes("1 result"));
    });

    it("falls back from empty get_artist_top_tracks to get_artist_tracks, then to music_assistant track search", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      let artistTracksResult = /** @type {any[]} */ ([
        {
          media_title: "Californication",
          media_content_id: "apple_music://track/945575413",
          media_artist: "Red Hot Chili Peppers",
        },
      ]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        _selectedIndex: 0,
        currentEntityId: "media_player.white_echo_8",
        _massQueueAvailable: true,
        _searchQuery: "",
        _currentSearchQuery: "",
        _searchResults: [],
        _searchResultsByType: {},
        _searchHierarchy: [
          {
            type: "artist",
            name: "Red Hot Chili Peppers",
            uri: "library://artist/7858",
          },
        ],
        _isMusicAssistantEntity: () => true,
        _getMusicAssistantState: () => ({ entity_id: "media_player.white_echo_8" }),
        _getSearchEntityId: () => "media_player.white_echo_8",
        _resolveTemplateAtActionTime: async (/** @type {any} */ id) => id,
        _getSearchResultsLimit: () => 20,
        hass: {
          user: { is_admin: true },
          services: {
            mass_queue: {
              get_artist_top_tracks: {},
              get_artist_tracks: {},
            },
            music_assistant: {
              search: {},
            },
          },
          callWS: async () => ({
            mass_queue: {
              get_artist_top_tracks: {},
              get_artist_tracks: {},
            },
          }),
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_rhcp" }];
              }
              if (msg.type === "config_entries/get" && msg.domain === "music_assistant") {
                return [{ entry_id: "ma_entry_rhcp" }];
              }
              if (msg.type === "call_service" && msg.service === "get_artist_top_tracks") {
                return { response: { tracks: [] } };
              }
              if (msg.type === "call_service" && msg.service === "get_artist_tracks") {
                return { response: { tracks: artistTracksResult } };
              }
              if (
                msg.type === "call_service" &&
                msg.domain === "music_assistant" &&
                msg.service === "search"
              ) {
                return {
                  response: {
                    tracks: [
                      {
                        media_type: "track",
                        uri: "soundcloud://track/999",
                        name: "Snakepit Tool",
                        artists: [{ name: "The Dispatcher" }],
                        album: { name: "Tools" },
                      },
                      {
                        media_type: "track",
                        uri: "apple_music://track/948446131",
                        name: "Scar Tissue",
                        artists: [{ name: "Red Hot Chili Peppers" }],
                        album: { name: "Californication" },
                      },
                      {
                        media_type: "track",
                        uri: "apple_music://track/948446132",
                        name: "Under the Bridge",
                        artists: [{ name: "Red Hot Chili Peppers" }, { name: "Guest" }],
                        album: { name: "Blood Sugar Sex Magik" },
                      },
                    ],
                  },
                };
              }
              return {};
            },
          },
        },
      });
      host._queueController = new QueueController(host);
      const sc = new SearchController(host);

      // Tier 2 fallback: get_artist_top_tracks [] -> get_artist_tracks
      await sc.doSearch("track");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Californication");
      assert.equal(host._searchMediaClassFilter, "track");
      assert.ok(host._searchBreadcrumb.includes("Red Hot Chili Peppers"));

      // Tier 3 fallback: get_artist_top_tracks [] + get_artist_tracks [] -> music_assistant.search
      // Must filter out non-matching artists while keeping single and featured matches
      artistTracksResult = [];
      await sc.doSearch("track");
      const searchCall = wsCalls.find(
        (c) => c.type === "call_service" && c.domain === "music_assistant" && c.service === "search"
      );
      assert.ok(searchCall, "Expected fallback to music_assistant.search");
      assert.equal(searchCall.service_data.artist, "Red Hot Chili Peppers");
      assert.equal(host._searchResults.length, 2);
      assert.deepEqual(
        host._searchResults.map((/** @type {any} */ r) => r.title),
        ["Scar Tissue", "Under the Bridge"]
      );
      assert.equal(host._searchHierarchy.length, 1);
      assert.ok(host._searchBreadcrumb.includes("Red Hot Chili Peppers"));
    });

    it("discards stale in-flight artist Top Tracks responses when switching to Album before completion", async () => {
      /** @type {(val: any) => void} */
      let resolveTopTracks = () => {};
      const topTracksPromise = new Promise((resolve) => {
        resolveTopTracks = resolve;
      });
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        _selectedIndex: 0,
        currentEntityId: "media_player.white_echo_8",
        _massQueueAvailable: true,
        _searchQuery: "",
        _currentSearchQuery: "",
        _searchResults: [],
        _searchResultsByType: {},
        _searchHierarchy: [{ type: "artist", name: "TOOL", uri: "library://artist/42" }],
        _isMusicAssistantEntity: () => true,
        _getMusicAssistantState: () => ({ entity_id: "media_player.white_echo_8" }),
        _getSearchEntityId: () => "media_player.white_echo_8",
        _resolveTemplateAtActionTime: async (/** @type {any} */ id) => id,
        hass: {
          user: { is_admin: true },
          services: {
            mass_queue: {
              get_artist_top_tracks: {},
              get_artist_albums: {},
            },
          },
          callWS: async () => ({
            mass_queue: {
              get_artist_top_tracks: {},
              get_artist_albums: {},
            },
          }),
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_tool" }];
              }
              if (msg.type === "call_service" && msg.service === "get_artist_top_tracks") {
                return await topTracksPromise;
              }
              if (msg.type === "call_service" && msg.service === "get_artist_albums") {
                return {
                  response: {
                    albums: [
                      {
                        item_id: "100",
                        name: "Lateralus",
                        uri: "apple_music://album/100",
                        artists: [{ name: "TOOL" }],
                      },
                    ],
                  },
                };
              }
              return {};
            },
          },
        },
      });
      host._queueController = new QueueController(host);
      const sc = new SearchController(host);

      const pendingTopTracks = sc.doSearch("track");
      // Immediately switch to Album before Top Tracks resolves
      await sc.doSearch("album");
      assert.equal(host._searchMediaClassFilter, "album");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Lateralus");

      // Now resolve the stale Top Tracks request — results must remain Lateralus
      resolveTopTracks({
        response: {
          tracks: [
            {
              media_title: "Schism",
              media_content_id: "apple_music://track/1",
              media_artist: "TOOL",
            },
          ],
        },
      });
      await pendingTopTracks;
      assert.equal(host._searchMediaClassFilter, "album");
      assert.equal(host._searchBreadcrumb, "Albums by TOOL");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Lateralus");
    });

    it("filters non-matching artists when loadArtistAlbums falls back to music_assistant album search", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        _selectedIndex: 0,
        currentEntityId: "media_player.white_echo_8",
        _massQueueAvailable: true,
        _searchQuery: "",
        _currentSearchQuery: "",
        _searchResults: [],
        _searchResultsByType: {},
        _searchHierarchy: [{ type: "artist", name: "TOOL", uri: "library://artist/8279" }],
        _isMusicAssistantEntity: () => true,
        _getMusicAssistantState: () => ({ entity_id: "media_player.white_echo_8" }),
        _getSearchEntityId: () => "media_player.white_echo_8",
        _resolveTemplateAtActionTime: async (/** @type {any} */ id) => id,
        _getSearchResultsLimit: () => 25,
        hass: {
          user: { is_admin: true },
          services: {
            mass_queue: { get_artist_albums: {} },
            music_assistant: { search: {} },
          },
          callWS: async () => ({ mass_queue: { get_artist_albums: {} } }),
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_tool_albums" }];
              }
              if (msg.type === "config_entries/get" && msg.domain === "music_assistant") {
                return [{ entry_id: "ma_entry_tool_albums" }];
              }
              if (msg.type === "call_service" && msg.service === "get_artist_albums") {
                return { response: { albums: [] } };
              }
              if (msg.type === "call_service" && msg.service === "browse_media") {
                return { response: { "media_player.white_echo_8": { result: { children: [] } } } };
              }
              if (
                msg.type === "call_service" &&
                msg.domain === "music_assistant" &&
                msg.service === "search"
              ) {
                return {
                  response: {
                    albums: [
                      {
                        media_type: "album",
                        uri: "apple_music://album/6843557070",
                        name: "Tool",
                        artists: [{ name: "Jojomber" }],
                      },
                      {
                        media_type: "album",
                        uri: "apple_music://album/1437681103",
                        name: "Tool",
                        artists: [{ name: "Last Breath" }],
                      },
                      {
                        media_type: "album",
                        uri: "library://album/16717",
                        name: "10,000 Days",
                        artists: [{ name: "TOOL" }],
                      },
                      {
                        media_type: "album",
                        uri: "library://album/12551",
                        name: "Lateralus",
                        artists: [{ name: "TOOL" }],
                      },
                    ],
                  },
                };
              }
              return {};
            },
          },
        },
      });
      host._queueController = new QueueController(host);
      const sc = new SearchController(host);

      await sc.loadArtistAlbums("library://artist/8279", "TOOL");
      const searchCall = wsCalls.find(
        (c) => c.type === "call_service" && c.domain === "music_assistant" && c.service === "search"
      );
      assert.ok(searchCall, "Expected fallback to music_assistant.search");
      assert.equal(searchCall.service_data.artist, "TOOL");
      assert.equal(host._searchResults.length, 2);
      assert.deepEqual(
        host._searchResults.map((/** @type {any} */ r) => r.title),
        ["10,000 Days", "Lateralus"]
      );
    });

    it("parseMusicAssistantUri preserves provider case and slash-containing item IDs", () => {
      assert.deepEqual(parseMusicAssistantUri("library://artist/8279"), {
        provider: "library",
        mediaType: "artist",
        itemId: "8279",
      });
      assert.deepEqual(parseMusicAssistantUri("apple_music--oJ7y23gg://artist/140870416"), {
        provider: "apple_music--oJ7y23gg",
        mediaType: "artist",
        itemId: "140870416",
      });
      assert.deepEqual(parseMusicAssistantUri("filesystem_local--1://artist/Rock/TOOL"), {
        provider: "filesystem_local--1",
        mediaType: "artist",
        itemId: "Rock/TOOL",
      });
      assert.equal(parseMusicAssistantUri("https://example.com/artist/1"), null);
      assert.equal(parseMusicAssistantUri("apple-device://artist/1"), null);
      assert.equal(parseMusicAssistantUri(null), null);
    });

    it("normalizes native Music Assistant artist albums and tracks with image objects and nested album objects", () => {
      const albums = normalizeMassQueueArtistAlbums(
        [
          {
            item_id: "12551",
            uri: "library://album/12551",
            name: "Lateralus",
            year: 2001,
            artists: [{ name: "TOOL" }],
            metadata: {
              images: [
                {
                  type: "thumb",
                  path: "/local/cache/lateralus.jpg",
                  remotely_accessible: false,
                },
                {
                  type: "thumb",
                  path: "https://cdn.example.com/lateralus.jpg",
                  remotely_accessible: true,
                },
              ],
            },
          },
        ],
        "Fallback"
      );
      assert.equal(albums.length, 1);
      assert.equal(albums[0].title, "Lateralus");
      assert.equal(albums[0].artist, "TOOL");
      assert.equal(albums[0].thumbnail, "https://cdn.example.com/lateralus.jpg");

      const tracks = normalizeMassQueueArtistTracks(
        [
          {
            item_id: "44244",
            uri: "library://track/44244",
            name: "Schism",
            duration: 407,
            favorite: true,
            artists: [{ name: "TOOL" }],
            album: {
              name: "Lateralus",
              uri: "library://album/12551",
              image: {
                type: "thumb",
                path: "https://cdn.example.com/schism.jpg",
                remotely_accessible: true,
              },
            },
          },
        ],
        "Fallback"
      );
      assert.equal(tracks.length, 1);
      assert.equal(tracks[0].title, "Schism");
      assert.equal(tracks[0].artist, "TOOL");
      assert.equal(tracks[0].album, "Lateralus");
      assert.equal(tracks[0].thumbnail, "https://cdn.example.com/schism.jpg");
    });

    it("uses mass_queue.send_command for library artist albums and top tracks without calling get_artist_albums/get_artist_top_tracks", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        _selectedIndex: 0,
        currentEntityId: "media_player.white_echo_8",
        _massQueueAvailable: true,
        _searchQuery: "",
        _currentSearchQuery: "",
        _searchResults: [],
        _searchResultsByType: {},
        _searchHierarchy: [{ type: "artist", name: "TOOL", uri: "library://artist/8279" }],
        _isMusicAssistantEntity: () => true,
        _getMusicAssistantState: () => ({ entity_id: "media_player.white_echo_8" }),
        _getSearchEntityId: () => "media_player.white_echo_8",
        _resolveTemplateAtActionTime: async (/** @type {any} */ id) => id,
        hass: {
          user: { is_admin: true },
          services: {
            mass_queue: {
              send_command: {},
              get_artist_albums: {},
              get_artist_top_tracks: {},
            },
          },
          callWS: async () => ({
            mass_queue: {
              send_command: {},
              get_artist_albums: {},
              get_artist_top_tracks: {},
            },
          }),
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_tool_native" }];
              }
              if (
                msg.type === "call_service" &&
                msg.domain === "mass_queue" &&
                msg.service === "send_command" &&
                msg.service_data?.command === "music/artists/artist_albums"
              ) {
                return {
                  response: {
                    result: [
                      {
                        uri: "library://album/16717",
                        name: "10,000 Days",
                        year: 2006,
                        artists: [{ name: "TOOL" }],
                      },
                      {
                        uri: "library://album/12551",
                        name: "Lateralus",
                        year: 2001,
                        artists: [{ name: "TOOL" }],
                      },
                    ],
                  },
                };
              }
              if (
                msg.type === "call_service" &&
                msg.domain === "mass_queue" &&
                msg.service === "send_command" &&
                msg.service_data?.command === "music/artists/top_tracks"
              ) {
                return {
                  response: {
                    result: [
                      {
                        uri: "library://track/44244",
                        name: "Schism",
                        duration: 407,
                        artists: [{ name: "TOOL" }],
                        album: { name: "Lateralus" },
                      },
                    ],
                  },
                };
              }
              return {};
            },
          },
        },
      });
      host._queueController = new QueueController(host);
      const sc = new SearchController(host);

      await sc.loadArtistAlbums("library://artist/8279", "TOOL");
      assert.deepEqual(
        host._searchResults.map((/** @type {any} */ r) => r.title),
        ["10,000 Days", "Lateralus"]
      );

      await sc.loadArtistTopTracks("library://artist/8279", "TOOL");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Schism");
      assert.equal(host._searchResults[0].artist, "TOOL");
      assert.equal(host._searchResults[0].album, "Lateralus");

      const albumCmd = wsCalls.find(
        (c) =>
          c.type === "call_service" &&
          c.service === "send_command" &&
          c.service_data?.command === "music/artists/artist_albums"
      );
      assert.deepEqual(albumCmd?.service_data?.data, {
        item_id: "8279",
        provider_instance_id_or_domain: "library",
      });
      assert.equal(albumCmd?.service_data?.username, undefined);

      const topTracksCmd = wsCalls.find(
        (c) =>
          c.type === "call_service" &&
          c.service === "send_command" &&
          c.service_data?.command === "music/artists/top_tracks"
      );
      assert.deepEqual(topTracksCmd?.service_data?.data, {
        item_id: "8279",
        provider_instance_id_or_domain: "library",
      });
      assert.equal(topTracksCmd?.service_data?.username, undefined);

      assert.equal(
        wsCalls.some(
          (c) =>
            c.type === "call_service" &&
            (c.service === "get_artist_albums" || c.service === "get_artist_top_tracks")
        ),
        false
      );
    });

    it("does not fall back to get_artist_albums/get_artist_top_tracks when send_command throws NoneType for a library artist", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        _selectedIndex: 0,
        currentEntityId: "media_player.white_echo_8",
        _massQueueAvailable: true,
        _searchQuery: "",
        _currentSearchQuery: "",
        _searchResults: [],
        _searchResultsByType: {},
        _searchHierarchy: [{ type: "artist", name: "TOOL", uri: "library://artist/8279" }],
        _isMusicAssistantEntity: () => true,
        _getMusicAssistantState: () => ({ entity_id: "media_player.white_echo_8" }),
        _getSearchEntityId: () => "media_player.white_echo_8",
        _resolveTemplateAtActionTime: async (/** @type {any} */ id) => id,
        _getSearchResultsLimit: () => 25,
        hass: {
          user: { is_admin: true },
          services: {
            mass_queue: {
              send_command: {},
              get_artist_albums: {},
              get_artist_top_tracks: {},
              get_artist_tracks: {},
            },
            music_assistant: { search: {} },
          },
          callWS: async () => ({
            mass_queue: {
              send_command: {},
              get_artist_albums: {},
              get_artist_top_tracks: {},
              get_artist_tracks: {},
            },
          }),
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_tool_none" }];
              }
              if (
                msg.type === "call_service" &&
                msg.domain === "mass_queue" &&
                msg.service === "send_command"
              ) {
                throw new Error("expected a dictionary, but got <class 'NoneType'>");
              }
              if (msg.type === "call_service" && msg.service === "browse_media") {
                return {
                  response: {
                    "media_player.white_echo_8": {
                      title: "TOOL",
                      media_class: "artist",
                      children: [
                        {
                          title: "TOOL - Lateralus",
                          media_class: "album",
                          media_content_id: "library://album/12551",
                          can_expand: true,
                        },
                      ],
                    },
                  },
                };
              }
              if (
                msg.type === "call_service" &&
                msg.domain === "music_assistant" &&
                msg.service === "search"
              ) {
                return {
                  response: {
                    tracks: [
                      {
                        media_type: "track",
                        uri: "library://track/44244",
                        name: "Schism",
                        artists: [{ name: "TOOL" }],
                        album: { name: "Lateralus" },
                      },
                    ],
                  },
                };
              }
              return {};
            },
          },
        },
      });
      host._queueController = new QueueController(host);
      const sc = new SearchController(host);

      await sc.loadArtistAlbums("library://artist/8279", "TOOL");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Lateralus");
      assert.equal(host._searchResults[0].artist, "TOOL");

      await sc.loadArtistTopTracks("library://artist/8279", "TOOL");
      assert.equal(host._searchResults.length, 1);
      assert.equal(host._searchResults[0].title, "Schism");

      assert.equal(
        wsCalls.some(
          (c) =>
            c.type === "call_service" &&
            (c.service === "get_artist_albums" ||
              c.service === "get_artist_top_tracks" ||
              c.service === "get_artist_tracks")
        ),
        false
      );
    });

    it("shows Albums and Top Tracks chips when mass_queue.send_command is present without get_artist_top_tracks", () => {
      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.white_echo_8"],
      });
      card._selectedIndex = 0;
      card._massQueueAvailable = true;
      card._usingMusicAssistant = true;
      card._searchAttempted = true;
      card._searchMediaClassFilter = "album";
      card._searchBreadcrumb = "Albums by TOOL";
      card._searchResults = [{ title: "Lateralus", media_class: "album" }];
      card._searchHierarchy = [{ type: "artist", name: "TOOL", uri: "library://artist/8279" }];
      card.hass = {
        services: {
          mass_queue: {
            send_command: {},
          },
        },
        states: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            state: "playing",
            attributes: { app_id: "music_assistant", active_queue: "q1" },
          },
        },
      };

      const artistHtml = flattenTemplateText(renderSearchInOptions.call(card, true));
      assert.ok(artistHtml.includes("Albums"));
      assert.ok(artistHtml.includes("Top Tracks"));
    });
  });

  describe("5. Safe optional username forwarding & Clear Up Next", () => {
    it("forwards username only when advertised in schema, and retries without it if rejected", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const host = /** @type {any} */ ({
        addController() {},
        requestUpdate() {},
        config: { disable_mass_queue: false },
        _selectedIndex: 0,
        _resolveMusicAssistantUsername: async () => "jason",
        _getMusicAssistantState: () => ({ entity_id: "media_player.white_echo_8" }),
        _getSearchResultsLimit: () => 20,
        hass: {
          services: {
            mass_queue: {
              get_recommendations: { fields: { entity: {}, username: {} } },
            },
          },
          callWS: async () => ({
            mass_queue: { get_recommendations: { fields: { entity: {}, username: {} } } },
          }),
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.service === "get_recommendations") {
                if (msg.service_data?.username) {
                  throw new Error("extra keys not allowed @ data['username']");
                }
                return { response: [] };
              }
              return {};
            },
          },
        },
      });
      const qc = new QueueController(host);

      await qc.getRecommendations(host.hass, "media_player.white_echo_8");
      const recCalls = wsCalls.filter((c) => c.service === "get_recommendations");
      assert.equal(recCalls.length, 2);
      assert.equal(recCalls[0].service_data.username, "jason");
      assert.equal(recCalls[1].service_data.username, undefined);

      // Subsequent call suppresses username cleanly
      await qc.getRecommendations(host.hass, "media_player.white_echo_8");
      const recCallsAfter = wsCalls.filter((c) => c.service === "get_recommendations");
      assert.equal(recCallsAfter.length, 3);
      assert.equal(recCallsAfter[2].service_data.username, undefined);
    });

    it("clearQueueFromHere passes return_response: true when SupportsResponse.ONLY, optimistically clears, and hides when disabled", async () => {
      const wsCalls = /** @type {any[]} */ ([]);
      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.white_echo_8"],
      });
      card._selectedIndex = 0;
      card._massQueueAvailable = true;
      card._usingMusicAssistant = true;
      card._upcomingFilterActive = true;
      card._searchMediaClassFilter = "all";
      card._searchResults = [{ queue_item_id: "q2", title: "Next Song" }];
      card._searchResultsByType = {
        all_upcoming_sort_default: [{ queue_item_id: "q2", title: "Next Song" }],
      };
      card.hass = {
        services: {
          mass_queue: {
            clear_queue_from_here: { response: { optional: false } },
          },
        },
        states: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            state: "playing",
            attributes: { app_id: "music_assistant", active_queue: "q1" },
          },
        },
        connection: {
          sendMessagePromise: async (/** @type {any} */ msg) => {
            wsCalls.push(msg);
            return { response: {} };
          },
        },
      };
      card._queueController.queueInfoCache.set("media_player.white_echo_8", {
        ts: Date.now(),
        data: { status: true, playback_speed: 1.5 },
      });

      const toolbarHtml = flattenTemplateText(renderSearchSubFilters.call(card, true));
      assert.ok(toolbarHtml.includes("Clear Up Next"));
      assert.ok(toolbarHtml.includes("1.5x"));

      await card._clearQueueFromHere();
      await card._queueController.queueOperationPromise;
      assert.equal(card._searchResults.length, 0);
      assert.equal(wsCalls.length, 1);
      assert.equal(wsCalls[0].domain, "mass_queue");
      assert.equal(wsCalls[0].service, "clear_queue_from_here");
      assert.equal(wsCalls[0].return_response, true);

      // Hidden when disable_mass_queue is true
      card.setConfig({
        type: "custom:yet-another-media-player",
        disable_mass_queue: true,
        entities: ["media_player.white_echo_8"],
      });
      card._searchResults = [{ queue_item_id: "q2", title: "Next Song" }];
      const disabledToolbar = flattenTemplateText(renderSearchSubFilters.call(card, true));
      assert.ok(!disabledToolbar.includes("Clear Up Next"));
      assert.ok(!disabledToolbar.includes("1.5x"));
    });
  });
});
