import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Setup minimal browser globals before importing Lit component
const g = /** @type {any} */ (globalThis);
if (!g.window) g.window = globalThis;
if (!g.customElements) g.customElements = { define() {} };
if (!g.HTMLElement) {
  class MockHTMLElement {
    attachShadow() {
      return {};
    }
  }
  g.HTMLElement = MockHTMLElement;
}
if (!g.__VERSION__) g.__VERSION__ = "1.0.0-test";

const { YetAnotherMediaPlayerCard } = await import("../src/yet-another-media-player.js");
import {
  searchMedia,
  getFavorites,
  getRecentlyPlayed,
  isTrackFavorited,
  playSearchedMedia,
} from "../src/search-sheet.js";
import { SearchController } from "../src/controllers/search-controller.js";
import { QueueController } from "../src/controllers/queue-controller.js";

/**
 * Builds a mock Home Assistant object recording WS and service calls.
 * @param {Record<string, any>} [overrides]
 * @returns {{ hass: any, wsCalls: any[], serviceCalls: any[], apiCalls: any[] }}
 */
function createMockHass(overrides = {}) {
  /** @type {any[]} */
  const wsCalls = [];
  /** @type {any[]} */
  const serviceCalls = [];
  /** @type {any[]} */
  const apiCalls = [];

  /** @type {any} */
  const hass = {
    user: { id: "user-1", name: "Alice", is_admin: true },
    services: {
      music_assistant: {
        search: {},
        get_library: {},
        play_media: {},
        get_queue: {},
      },
    },
    entities: {
      "media_player.living_room_ma": {
        entity_id: "media_player.living_room_ma",
        platform: "music_assistant",
        config_entry_id: "ma_entry_1",
      },
      "media_player.sonos_bedroom": {
        entity_id: "media_player.sonos_bedroom",
        platform: "sonos",
        config_entry_id: "sonos_entry_1",
      },
    },
    states: {
      "media_player.living_room_ma": {
        entity_id: "media_player.living_room_ma",
        state: "playing",
        attributes: {
          friendly_name: "Living Room MA",
          app_id: "music_assistant",
          mass_player_id: "ma_player_1",
          media_title: "Current Song",
          media_artist: "Current Artist",
          media_album_name: "Current Album",
          media_content_id: "library://track/42",
        },
      },
      "media_player.sonos_bedroom": {
        entity_id: "media_player.sonos_bedroom",
        state: "idle",
        attributes: {
          friendly_name: "Bedroom Sonos",
        },
      },
    },
    connection: {
      async sendMessagePromise(msg) {
        wsCalls.push(msg);
        if (msg.domain === "music_assistant" && msg.service === "search") {
          return {
            response: {
              tracks: [
                {
                  name: "Test Track",
                  uri: "library://track/1",
                  media_type: "track",
                  artists: [{ name: "Test Artist" }],
                },
              ],
            },
          };
        }
        if (msg.domain === "music_assistant" && msg.service === "get_library") {
          return {
            response: {
              items: [
                {
                  name: "Fav Track",
                  uri: "library://track/99",
                  media_type: "track",
                  artists: [{ name: "Fav Artist" }],
                },
              ],
            },
          };
        }
        if (msg.domain === "music_assistant" && msg.service === "get_queue") {
          return {
            response: {
              [msg.service_data.entity_id]: {
                next_item: null,
              },
            },
          };
        }
        return { response: {} };
      },
      async subscribeMessage(_callback, _params) {
        return () => {};
      },
    },
    async callService(domain, service, data) {
      serviceCalls.push({ domain, service, data });
      return {};
    },
    async callApi(method, path, body) {
      apiCalls.push({ method, path, body });
      return "";
    },
    ...overrides,
  };

  return { hass, wsCalls, serviceCalls, apiCalls };
}

describe("Music Assistant username support (Discussion #614)", () => {
  describe("search-sheet.js service payload builders", () => {
    it("passes username to music_assistant.search, favorites get_library, and browse get_library", async () => {
      const { hass, wsCalls } = createMockHass();

      await searchMedia(
        hass,
        "media_player.living_room_ma",
        "Daft Punk",
        "track",
        { username: "alice" },
        20
      );
      await searchMedia(
        hass,
        "media_player.living_room_ma",
        "Daft Punk",
        "track",
        { favorites: true, username: "alice" },
        20
      );
      await searchMedia(
        hass,
        "media_player.living_room_ma",
        "",
        "album",
        { username: "alice" },
        20
      );

      assert.equal(wsCalls.length, 3);
      assert.equal(wsCalls[0].service, "search");
      assert.equal(wsCalls[0].service_data.username, "alice");
      assert.equal(wsCalls[1].service, "get_library");
      assert.equal(wsCalls[1].service_data.favorite, true);
      assert.equal(wsCalls[1].service_data.username, "alice");
      assert.equal(wsCalls[2].service, "get_library");
      assert.equal(wsCalls[2].service_data.username, "alice");
    });

    it("omits username when empty or unset across searchMedia, getFavorites, getRecentlyPlayed, and isTrackFavorited", async () => {
      const { hass, wsCalls } = createMockHass();

      await searchMedia(hass, "media_player.living_room_ma", "Test", "track", {}, 20);
      await searchMedia(
        hass,
        "media_player.living_room_ma",
        "Test",
        "track",
        { username: "   " },
        20
      );
      await getFavorites(hass, "media_player.living_room_ma", "track", 20, {});
      await getRecentlyPlayed(hass, "media_player.living_room_ma", "track", 20, { username: "" });
      await isTrackFavorited(
        hass,
        "library://track/99",
        "media_player.living_room_ma",
        "Fav Track",
        "Fav Artist",
        10,
        { disableMassQueue: true }
      );

      assert.equal(wsCalls.length, 5);
      for (const call of wsCalls) {
        assert.equal("username" in call.service_data, false);
      }
    });

    it("passes username to getFavorites, getRecentlyPlayed, and isTrackFavorited when set", async () => {
      const { hass, wsCalls } = createMockHass();

      await getFavorites(hass, "media_player.living_room_ma", "track", 20, { username: "bob" });
      await getRecentlyPlayed(hass, "media_player.living_room_ma", "track", 20, {
        username: "bob",
      });
      const favorited = await isTrackFavorited(
        hass,
        "library://track/99",
        "media_player.living_room_ma",
        "Fav Track",
        "Fav Artist",
        10,
        { disableMassQueue: true, username: "bob" }
      );

      assert.equal(favorited, true);
      assert.equal(wsCalls.length, 3);
      for (const call of wsCalls) {
        assert.equal(call.service, "get_library");
        assert.equal(call.service_data.username, "bob");
      }
    });

    it("routes playSearchedMedia through music_assistant.play_media with username for MA targets and omits for non-MA or unset", async () => {
      const { hass, serviceCalls } = createMockHass();

      await playSearchedMedia(
        hass,
        "media_player.living_room_ma",
        {
          media_content_id: "library://track/1",
          media_content_type: "track",
        },
        { username: "alice", isMusicAssistant: true }
      );

      await playSearchedMedia(
        hass,
        "media_player.living_room_ma",
        {
          media_content_id: "library://track/2",
          media_content_type: "music",
        },
        { username: "alice", isMusicAssistant: true }
      );

      await playSearchedMedia(
        hass,
        "media_player.living_room_ma",
        {
          media_content_id: "library://track/3",
          media_content_type: "track",
        },
        {}
      );

      await playSearchedMedia(
        hass,
        "media_player.sonos_bedroom",
        {
          media_content_id: "spotify:track:123",
          media_content_type: "music",
        },
        { username: "alice", isMusicAssistant: false }
      );

      assert.equal(serviceCalls.length, 4);

      assert.equal(serviceCalls[0].domain, "music_assistant");
      assert.equal(serviceCalls[0].service, "play_media");
      assert.deepEqual(serviceCalls[0].data, {
        entity_id: "media_player.living_room_ma",
        media_id: "library://track/1",
        media_type: "track",
        username: "alice",
      });

      assert.equal(serviceCalls[1].domain, "music_assistant");
      assert.equal(serviceCalls[1].service, "play_media");
      assert.deepEqual(serviceCalls[1].data, {
        entity_id: "media_player.living_room_ma",
        media_id: "library://track/2",
        username: "alice",
      });

      assert.equal(serviceCalls[2].domain, "media_player");
      assert.equal(serviceCalls[2].service, "play_media");
      assert.equal("username" in serviceCalls[2].data, false);

      assert.equal(serviceCalls[3].domain, "media_player");
      assert.equal(serviceCalls[3].service, "play_media");
      assert.equal("username" in serviceCalls[3].data, false);
    });

    it("preserves AI radio playback path in playSearchedMedia even when username is set", async () => {
      const { hass, serviceCalls } = createMockHass({
        services: {
          music_assistant: { search: {}, get_library: {}, play_media: {} },
          mass_queue: { send_command: {} },
        },
        entities: {
          "media_player.living_room_ma": {
            entity_id: "media_player.living_room_ma",
            platform: "music_assistant",
            config_entry_id: "ma_entry_1",
          },
          "sensor.mass_queue": {
            entity_id: "sensor.mass_queue",
            platform: "mass_queue",
            config_entry_id: "mq_entry_1",
          },
        },
      });

      await playSearchedMedia(
        hass,
        "media_player.living_room_ma",
        {
          is_ai_radio: true,
          media_content_type: "show",
          station_id: "station_7",
        },
        { username: "alice", isMusicAssistant: true }
      );

      assert.equal(serviceCalls.length, 1);
      assert.equal(serviceCalls[0].domain, "mass_queue");
      assert.equal(serviceCalls[0].service, "send_command");
      assert.equal(serviceCalls[0].data.command, "ai_radio/start");
    });

    it("passes enqueue option through playSearchedMedia for music_assistant.play_media", async () => {
      const { hass, serviceCalls } = createMockHass();

      await playSearchedMedia(
        hass,
        "media_player.living_room_ma",
        {
          media_content_id: "library://track/10",
          media_content_type: "track",
        },
        { username: "alice", isMusicAssistant: true, enqueue: "next" }
      );

      assert.equal(serviceCalls.length, 1);
      assert.equal(serviceCalls[0].domain, "music_assistant");
      assert.equal(serviceCalls[0].service, "play_media");
      assert.deepEqual(serviceCalls[0].data, {
        entity_id: "media_player.living_room_ma",
        media_id: "library://track/10",
        media_type: "track",
        enqueue: "next",
        username: "alice",
      });
    });
  });

  describe("SearchController username propagation & cache invalidation", () => {
    /** @type {any} */
    let host;
    /** @type {SearchController} */
    let controller;
    /** @type {any[]} */
    let wsCalls;
    /** @type {any[]} */
    let serviceCalls;

    beforeEach(() => {
      const mock = createMockHass();
      wsCalls = mock.wsCalls;
      serviceCalls = mock.serviceCalls;
      let resolvedUsername = "alice";
      host = {
        hass: mock.hass,
        config: { search_results_limit: 20 },
        currentEntityId: "media_player.living_room_ma",
        currentStateObj: mock.hass.states["media_player.living_room_ma"],
        _selectedIndex: 0,
        _searchQuery: "Beatles",
        _currentSearchQuery: "Beatles",
        _searchMediaClassFilter: "track",
        _searchHierarchy: [],
        _searchResults: [],
        _searchResultsByType: {},
        _favoritesFilterActive: false,
        _recentlyPlayedFilterActive: false,
        _upcomingFilterActive: false,
        _recommendationsFilterActive: false,
        _radioModeActive: false,
        _usingMusicAssistant: true,
        _lastResolvedMaUsername: null,
        _getSearchEntityId: () => "media_player.living_room_ma",
        _getPlaybackEntityId: () => "media_player.living_room_ma",
        _getActualResolvedMaEntityForState: () => "media_player.living_room_ma",
        _getMusicAssistantState: () => mock.hass.states["media_player.living_room_ma"],
        _isMusicAssistantEntity: () => true,
        _resolveTemplateAtActionTime: async (val) => val,
        _getResolvedMusicAssistantUsernameSync: () => resolvedUsername,
        _resolveMusicAssistantUsername: async () => resolvedUsername,
        _setResolvedUsername(next) {
          resolvedUsername = next;
        },
        _mediaSessionManager: { startPlaybackGesture() {} },
        _getSearchDismissBehavior: () => ({ shouldDismiss: false, shouldReset: false }),
        requestUpdate() {},
      };
      controller = new SearchController(host);
    });

    it("passes username in doSearch and invalidates cached results when username changes", async () => {
      await controller.doSearch("track");
      assert.equal(wsCalls.length, 1);
      assert.equal(wsCalls[0].service_data.username, "alice");
      assert.equal(host._lastResolvedMaUsername, "alice");

      // Second call with same user hits cache
      await controller.doSearch("track");
      assert.equal(wsCalls.length, 1);

      // Switching username invalidates cache and re-fetches with new user
      host._setResolvedUsername("bob");
      await controller.doSearch("track");
      assert.equal(wsCalls.length, 2);
      assert.equal(wsCalls[1].service_data.username, "bob");
      assert.equal(host._lastResolvedMaUsername, "bob");
    });

    it("awaits async username when sync helper returns undefined before serving search cache", async () => {
      host._searchResultsByType = {
        track_sort_default: [{ title: "Stale Result", media_content_id: "library://track/old" }],
      };
      host._lastResolvedMaUsername = "alice";
      host._getResolvedMusicAssistantUsernameSync = () => undefined;
      host._resolveMusicAssistantUsername = async () => "bob";

      await controller.doSearch("track");

      assert.equal(wsCalls.length, 1);
      assert.equal(wsCalls[0].service_data.username, "bob");
      assert.equal(host._lastResolvedMaUsername, "bob");
    });

    it("passes username to resolveMediaUri, invokePlayMedia, performSearchOptionAction, handlePlaySimilar, and applyLocalFavoritesFilter", async () => {
      await controller.resolveMediaUri("artist", "Daft Punk", {}, "media_player.living_room_ma");
      assert.equal(wsCalls[0].service, "search");
      assert.equal(wsCalls[0].service_data.username, "alice");

      await controller.invokePlayMedia("media_player.living_room_ma", {
        media_content_id: "library://track/1",
        media_content_type: "track",
      });
      assert.equal(serviceCalls[0].domain, "music_assistant");
      assert.equal(serviceCalls[0].service, "play_media");
      assert.equal(serviceCalls[0].data.username, "alice");

      host._radioModeActive = true;
      await controller.invokePlayMedia("media_player.living_room_ma", {
        media_content_id: "library://track/2",
        media_content_type: "track",
      });
      assert.equal(serviceCalls[1].data.radio_mode, true);
      assert.equal(serviceCalls[1].data.username, "alice");

      await controller.performSearchOptionAction(
        { media_content_id: "library://track/3", media_content_type: "track", title: "Track 3" },
        "add"
      );
      assert.equal(serviceCalls[2].domain, "music_assistant");
      assert.equal(serviceCalls[2].data.enqueue, "add");
      assert.equal(serviceCalls[2].data.username, "alice");

      await controller.handlePlaySimilar();
      assert.equal(serviceCalls[3].domain, "music_assistant");
      assert.equal(serviceCalls[3].data.enqueue, "replace_next");
      assert.equal(serviceCalls[3].data.radio_mode, true);
      assert.equal(serviceCalls[3].data.username, "alice");

      host._favoritesFilterActive = true;
      const filtered = await controller.applyLocalFavoritesFilter([
        { media_content_id: "library://track/99", title: "Fav Track" },
        { media_content_id: "library://track/100", title: "Non Fav" },
      ]);
      assert.equal(filtered.length, 1);
      assert.equal(wsCalls[1].service, "get_library");
      assert.equal(wsCalls[1].service_data.username, "alice");
    });
  });

  describe("QueueController username propagation", () => {
    it("passes username to music_assistant.get_queue and music_assistant.play_media when set", async () => {
      const { hass, wsCalls, serviceCalls } = createMockHass();
      /** @type {any} */
      const host = {
        hass,
        _selectedIndex: 0,
        currentEntityId: "media_player.living_room_ma",
        _radioModeActive: false,
        _usingMusicAssistant: true,
        _getSearchEntityId: () => "media_player.living_room_ma",
        _resolveTemplateAtActionTime: async (val) => val,
        _isMusicAssistantEntity: () => true,
        _resolveMusicAssistantUsername: async () => "alice",
        _invalidateUpcomingCache() {},
        _showSearchSuccessToast() {},
      };
      const queueCtrl = new QueueController(host);

      await queueCtrl.getUpcomingQueueOriginal(hass, "media_player.living_room_ma", 20);
      assert.equal(wsCalls[0].service, "get_queue");
      assert.equal(wsCalls[0].service_data.username, "alice");

      await queueCtrl.queueMediaFromSearch({
        media_content_id: "library://track/55",
        media_content_type: "track",
      });
      assert.equal(serviceCalls[0].domain, "music_assistant");
      assert.equal(serviceCalls[0].service, "play_media");
      assert.deepEqual(serviceCalls[0].data, {
        entity_id: "media_player.living_room_ma",
        media_id: "library://track/55",
        media_type: "track",
        enqueue: "next",
        username: "alice",
      });

      host._radioModeActive = true;
      await queueCtrl.queueMediaFromSearch({
        media_content_id: "library://track/56",
        media_content_type: "track",
      });
      assert.equal(serviceCalls[1].domain, "music_assistant");
      assert.equal(serviceCalls[1].service, "play_media");
      assert.equal(serviceCalls[1].data.enqueue, "add");
      assert.equal(serviceCalls[1].data.radio_mode, true);
      assert.equal(serviceCalls[1].data.username, "alice");
    });

    it("falls back to media_player.play_media when username is unset or target is non-MA", async () => {
      const { hass, wsCalls, serviceCalls } = createMockHass();
      let username = /** @type {string | null} */ (null);
      /** @type {any} */
      const host = {
        hass,
        _selectedIndex: 0,
        currentEntityId: "media_player.sonos_bedroom",
        _radioModeActive: false,
        _usingMusicAssistant: false,
        _getSearchEntityId: () => "media_player.sonos_bedroom",
        _resolveTemplateAtActionTime: async (val) => val,
        _isMusicAssistantEntity: () => false,
        _resolveMusicAssistantUsername: async () => username,
        _invalidateUpcomingCache() {},
        _showSearchSuccessToast() {},
      };
      const queueCtrl = new QueueController(host);

      await queueCtrl.getUpcomingQueueOriginal(hass, "media_player.living_room_ma", 20);
      assert.equal("username" in wsCalls[0].service_data, false);

      await queueCtrl.queueMediaFromSearch({
        media_content_id: "spotify:track:777",
        media_content_type: "music",
      });
      assert.equal(serviceCalls[0].domain, "media_player");
      assert.equal(serviceCalls[0].service, "play_media");

      username = "alice";
      await queueCtrl.queueMediaFromSearch({
        media_content_id: "spotify:track:778",
        media_content_type: "music",
      });
      assert.equal(serviceCalls[1].domain, "media_player");
      assert.equal(serviceCalls[1].service, "play_media");
    });

    it("handles rejected music_assistant.play_media without unhandled rejection or success toast", async () => {
      const { hass } = createMockHass();
      hass.callService = async () => {
        throw new Error("Queue failure");
      };
      let toastShown = false;
      let cacheInvalidated = false;
      /** @type {any} */
      const host = {
        hass,
        _selectedIndex: 0,
        currentEntityId: "media_player.living_room_ma",
        _radioModeActive: false,
        _usingMusicAssistant: true,
        _getSearchEntityId: () => "media_player.living_room_ma",
        _resolveTemplateAtActionTime: async (val) => val,
        _isMusicAssistantEntity: () => true,
        _resolveMusicAssistantUsername: async () => "alice",
        _invalidateUpcomingCache() {
          cacheInvalidated = true;
        },
        _showSearchSuccessToast() {
          toastShown = true;
        },
      };
      const queueCtrl = new QueueController(host);

      await queueCtrl.queueMediaFromSearch({
        media_content_id: "library://track/999",
        media_content_type: "track",
      });

      assert.equal(toastShown, false);
      assert.equal(cacheInvalidated, false);
    });
  });

  describe("Card & TemplateController username resolution", () => {
    it("resolves card-level static, entity-level override, JS templates, Jinja subscriptions, and fallback", async () => {
      const { hass, apiCalls } = createMockHass();
      let subscribeCallback = null;
      hass.connection.subscribeMessage = async (cb) => {
        subscribeCallback = cb;
        return () => {};
      };
      hass.callApi = async (method, path, body) => {
        apiCalls.push({ method, path, body });
        if (String(body?.template || "").includes("input_text.entity_ma_user")) {
          return "jinja_entity_user";
        }
        return "jinja_card_user";
      };

      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.hass = hass;
      card.setConfig({
        type: "custom:yet-another-media-player",
        music_assistant_username: "[[[ return user.name.toLowerCase(); ]]]",
        entities: [
          {
            entity_id: "media_player.living_room_ma",
            music_assistant_username:
              "[[[ return entity.endsWith('_ma') ? 'override_user' : ''; ]]]",
          },
          {
            entity_id: "media_player.sonos_bedroom",
            music_assistant_username: "[[[ return ''; ]]]",
          },
        ],
      });

      // Entity 0 overrides card-level via JS template
      assert.equal(card._getResolvedMusicAssistantUsernameSync(0), "override_user");
      assert.equal(await card._resolveMusicAssistantUsername(0), "override_user");

      // Entity 1 evaluates to empty string -> falls back to card-level JS template
      assert.equal(card._getResolvedMusicAssistantUsernameSync(1), "alice");
      assert.equal(await card._resolveMusicAssistantUsername(1), "alice");

      // Test Jinja subscription invalidating search & favorites caches
      const ctrl = /** @type {import("../src/types.d.ts").TemplateController} */ (
        card._templateController
      );
      card._searchResultsByType = { all_sort_default: [{ title: "Cached" }] };
      card._favoriteStatusCache = { "library://track/1": { isFavorited: true } };

      card.setConfig({
        type: "custom:yet-another-media-player",
        music_assistant_username: "{{ states('input_text.ma_user') }}",
        entities: ["media_player.living_room_ma"],
      });

      // Uncached Jinja template returns undefined synchronously and resolves via callApi asynchronously
      assert.equal(card._getResolvedMusicAssistantUsernameSync(0), undefined);
      assert.equal(await card._resolveMusicAssistantUsername(0), "jinja_card_user");
      assert.equal(apiCalls.length, 1);

      // Subscription updates cache and clears search/favorite caches
      ctrl.subscribeToTemplate(
        "card",
        "music_assistant_username",
        "{{ states('input_text.ma_user') }}"
      );
      assert.equal(typeof subscribeCallback, "function");
      subscribeCallback({ result: "bob" });
      assert.equal(card._getResolvedMusicAssistantUsernameSync(0), "bob");
      assert.deepEqual(card._searchResultsByType, {});
      assert.deepEqual(card._favoriteStatusCache, {});
    });

    it("rejects unrendered template strings if callApi fails", async () => {
      const { hass } = createMockHass();
      hass.callApi = async () => {
        throw new Error("Template render error");
      };

      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.hass = hass;
      card.setConfig({
        type: "custom:yet-another-media-player",
        music_assistant_username: "{{ broken_template(",
        entities: ["media_player.living_room_ma"],
      });

      const resolved = await card._resolveMusicAssistantUsername(0);
      assert.equal(resolved, null);
    });

    it("hits WS subscription cache synchronously for multiline YAML Jinja templates with trailing newline", async () => {
      const { hass, apiCalls } = createMockHass();
      let subscribeCallback = null;
      hass.connection.subscribeMessage = async (cb) => {
        subscribeCallback = cb;
        return () => {};
      };

      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.hass = hass;
      card.setConfig({
        type: "custom:yet-another-media-player",
        music_assistant_username: "{{ states('input_text.ma_user') }}\n",
        entities: ["media_player.living_room_ma"],
      });

      const ctrl = /** @type {import("../src/types.d.ts").TemplateController} */ (
        card._templateController
      );
      ctrl.syncTemplateSubscriptions(
        "music_assistant_username",
        "ctx1",
        "{{ states('input_text.ma_user') }}\n"
      );
      assert.equal(typeof subscribeCallback, "function");
      subscribeCallback({ result: "alice" });

      assert.equal(card._getResolvedMusicAssistantUsernameSync(0), "alice");
      assert.equal(await card._resolveMusicAssistantUsername(0), "alice");
      assert.equal(apiCalls.length, 0);
    });

    it("preserves search and favorite caches on context resubscribe when username is unchanged, and clears when changed", async () => {
      const { hass } = createMockHass();
      let subscribeCallback = null;
      hass.connection.subscribeMessage = async (cb) => {
        subscribeCallback = cb;
        return () => {};
      };

      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.hass = hass;
      card.setConfig({
        type: "custom:yet-another-media-player",
        music_assistant_username: "{{ states('input_text.ma_user') }}",
        entities: ["media_player.living_room_ma"],
      });

      const ctrl = /** @type {import("../src/types.d.ts").TemplateController} */ (
        card._templateController
      );
      ctrl.syncTemplateSubscriptions(
        "music_assistant_username",
        "ctx1",
        "{{ states('input_text.ma_user') }}"
      );
      subscribeCallback({ result: "alice" });

      card._searchResultsByType = { all_sort_default: [{ title: "Alice Track" }] };
      card._favoriteStatusCache = { "alice::library://track/1": { isFavorited: true } };

      // Simulate template context change (e.g. is_playing toggles) returning same username
      ctrl.syncTemplateSubscriptions(
        "music_assistant_username",
        "ctx2",
        "{{ states('input_text.ma_user') }}"
      );
      subscribeCallback({ result: "alice" });

      assert.deepEqual(card._searchResultsByType, {
        all_sort_default: [{ title: "Alice Track" }],
      });
      assert.deepEqual(card._favoriteStatusCache, {
        "alice::library://track/1": { isFavorited: true },
      });

      // Now simulate HA pushing a different username -> caches must clear
      subscribeCallback({ result: "bob" });
      assert.deepEqual(card._searchResultsByType, {});
      assert.deepEqual(card._favoriteStatusCache, {});
    });

    it("rejects non-string/non-number JS template results such as objects", async () => {
      const { hass } = createMockHass();
      const card = /** @type {any} */ (new YetAnotherMediaPlayerCard());
      card.hass = hass;
      card.setConfig({
        type: "custom:yet-another-media-player",
        music_assistant_username: "[[[ return user; ]]]",
        entities: ["media_player.living_room_ma"],
      });

      assert.equal(card._getResolvedMusicAssistantUsernameSync(0), null);
      assert.equal(await card._resolveMusicAssistantUsername(0), null);
    });
  });
});
