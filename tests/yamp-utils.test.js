import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { formatTime } from "../src/progress-bar.js";
import {
  getValidArtworkAttr,
  isValidArtworkUrl,
  isInsecureHttpUrlOnHttps,
  getCachedSecureThumbnail,
  clearSecureThumbnailCache,
  resolveSecureThumbnailUrl,
  unwrapMassQueueCommandResponse,
  applyHostnameToUrl,
  registerArtworkHostname,
  clearConfiguredArtworkHostnames,
  isCastReceiver,
  getEntityName,
  isPlaceholderMediaTitle,
  areEntitiesPlayingSameMedia,
  isMusicAssistantEntity,
  isMusicAssistantMediaUri,
  getMusicAssistantState,
  getActionPlacement,
  findAssociatedButtonEntities,
  resolveTemplateAtActionTime,
  resolveStringTemplate,
  resolveStringTemplateSync,
} from "../src/yamp-utils.js";
/**
 * Helper to create a partial HassEntity mock.
 * @param {Record<string, any>} [partial]
 * @returns {import("../src/types.d.ts").HassEntity}
 */
const mockEntity = (partial = {}) =>
  /** @type {any} */ ({
    entity_id: "media_player.test",
    state: "idle",
    attributes: {},
    last_changed: "",
    last_updated: "",
    context: { id: "1", parent_id: null, user_id: null },
    ...partial,
  });

/**
 * Helper to create a partial HomeAssistant mock.
 * @param {Record<string, any>} [partial]
 * @returns {import("../src/types.d.ts").HomeAssistant}
 */
const mockHass = (partial = {}) =>
  /** @type {any} */ ({
    states: {},
    services: {},
    user: { id: "1", is_owner: true, name: "Admin" },
    language: "en",
    locale: { language: "en" },
    ...partial,
  });

describe("yamp-utils & progress-bar helpers", () => {
  afterEach(() => {
    clearConfiguredArtworkHostnames();
  });
  describe("formatTime", () => {
    it("formats standard durations under 1 hour in m:ss format", () => {
      assert.equal(formatTime(0), "0:00");
      assert.equal(formatTime(9), "0:09");
      assert.equal(formatTime(45), "0:45");
      assert.equal(formatTime(65), "1:05");
      assert.equal(formatTime(599), "9:59");
      assert.equal(formatTime(3599), "59:59");
    });

    it("formats durations of 1 hour or more in h:mm:ss format", () => {
      assert.equal(formatTime(3600), "1:00:00");
      assert.equal(formatTime(3665), "1:01:05");
      assert.equal(formatTime(7325), "2:02:05");
      assert.equal(formatTime(36000), "10:00:00");
    });

    it("forces h:mm:ss format when showHoursOrDuration is boolean true", () => {
      assert.equal(formatTime(0, true), "0:00:00");
      assert.equal(formatTime(45, true), "0:00:45");
      assert.equal(formatTime(125, true), "0:02:05");
    });

    it("forces h:mm:ss format when showHoursOrDuration is >= 3600", () => {
      assert.equal(formatTime(125, 3600), "0:02:05");
      assert.equal(formatTime(125, 7200), "0:02:05");
      // < 3600 does not force hours
      assert.equal(formatTime(125, 1800), "2:05");
    });

    it("handles null, undefined, NaN, and negative values safely", () => {
      assert.equal(formatTime(/** @type {any} */ (null)), "0:00");
      assert.equal(formatTime(/** @type {any} */ (undefined)), "0:00");
      assert.equal(formatTime(/** @type {any} */ (undefined), true), "0:00:00");
      assert.equal(formatTime(NaN), "0:00");
      assert.equal(formatTime(-10), "0:00");
    });
  });

  describe("getValidArtworkAttr", () => {
    it("returns the attribute value when it is a non-empty string", () => {
      const attrs = { entity_picture: "https://example.com/pic.jpg", other: "valid" };
      assert.equal(getValidArtworkAttr(attrs, "entity_picture"), "https://example.com/pic.jpg");
      assert.equal(getValidArtworkAttr(attrs, "other"), "valid");
    });

    it("returns null for empty, whitespace, null, or missing attributes", () => {
      const attrs = { empty: "", whitespace: "   ", nullVal: null, number: 123 };
      assert.equal(getValidArtworkAttr(attrs, "empty"), null);
      assert.equal(getValidArtworkAttr(attrs, "whitespace"), null);
      assert.equal(getValidArtworkAttr(attrs, "nullVal"), null);
      assert.equal(getValidArtworkAttr(attrs, "number"), null);
      assert.equal(getValidArtworkAttr(attrs, "missing"), null);
      assert.equal(getValidArtworkAttr(null, "any"), null);
    });
  });

  describe("isValidArtworkUrl", () => {
    it("validates absolute http and https URLs", () => {
      assert.equal(isValidArtworkUrl("http://example.com/art.png"), true);
      assert.equal(isValidArtworkUrl("https://example.com/path/to/pic.jpg?w=500"), true);
    });

    it("validates relative and local URLs", () => {
      assert.equal(isValidArtworkUrl("/api/media_player_proxy/media_player.kitchen"), true);
      assert.equal(isValidArtworkUrl("./local/image.png"), true);
      assert.equal(isValidArtworkUrl("../image.png"), true);
    });

    it("validates data URLs", () => {
      assert.equal(isValidArtworkUrl("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA"), true);
    });

    it("rejects invalid, null, undefined, or placeholder error URLs", () => {
      assert.equal(isValidArtworkUrl(""), false);
      assert.equal(isValidArtworkUrl("   "), false);
      assert.equal(isValidArtworkUrl(/** @type {any} */ (null)), false);
      assert.equal(isValidArtworkUrl(/** @type {any} */ (undefined)), false);
      assert.equal(isValidArtworkUrl("/api/proxy/undefined/art"), false);
      assert.equal(isValidArtworkUrl("/api/proxy/null/art"), false);
      assert.equal(isValidArtworkUrl("not a url"), false);
    });

    it("rejects http URLs when running on an https page", () => {
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ ({ location: { protocol: "https:" } });
        assert.equal(isValidArtworkUrl("http://192.168.6.90:8095/imageproxy/abc?size=0"), false);
        assert.equal(isValidArtworkUrl("http://example.com/art.png"), false);
        assert.equal(isValidArtworkUrl("https://example.com/art.png"), true);
        assert.equal(isValidArtworkUrl("/api/media_player_proxy/media_player.kitchen"), true);
        assert.equal(isValidArtworkUrl("data:image/png;base64,abc"), true);
      } finally {
        globalThis.window = origWindow;
      }
    });
  });

  describe("isInsecureHttpUrlOnHttps", () => {
    it("returns false in Node/SSR environment without window", () => {
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ (undefined);
        assert.equal(isInsecureHttpUrlOnHttps("http://example.com/art.png"), false);
      } finally {
        globalThis.window = origWindow;
      }
    });

    it("returns false when window.location.protocol is http:", () => {
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ ({ location: { protocol: "http:" } });
        assert.equal(isInsecureHttpUrlOnHttps("http://example.com/art.png"), false);
      } finally {
        globalThis.window = origWindow;
      }
    });

    it("returns true for http URLs when window.location.protocol is https:", () => {
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ ({ location: { protocol: "https:" } });
        assert.equal(
          isInsecureHttpUrlOnHttps("http://192.168.6.90:8095/imageproxy/abc?size=0"),
          true
        );
        assert.equal(isInsecureHttpUrlOnHttps("http://example.com/art.png"), true);
        assert.equal(isInsecureHttpUrlOnHttps("https://example.com/art.png"), false);
        assert.equal(isInsecureHttpUrlOnHttps("/api/media_player_proxy/art.png"), false);
        assert.equal(isInsecureHttpUrlOnHttps("data:image/png;base64,abc"), false);
        assert.equal(isInsecureHttpUrlOnHttps(null), false);
      } finally {
        globalThis.window = origWindow;
      }
    });

    it("recognizes Cast receiver environment and allows http URLs on https:", () => {
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ ({
          location: { protocol: "https:", hostname: "cast.home-assistant.io" },
        });
        assert.equal(isCastReceiver(), true);
        assert.equal(isInsecureHttpUrlOnHttps("http://192.168.1.50:8123/api/image.png"), false);

        globalThis.window = /** @type {any} */ ({
          location: { protocol: "https:", hostname: "dashboard.example.com" },
          cast: { framework: {} },
        });
        assert.equal(isCastReceiver(), true);
        assert.equal(isInsecureHttpUrlOnHttps("http://192.168.1.50:8123/api/image.png"), false);
      } finally {
        globalThis.window = origWindow;
      }
    });

    it("exempts registered artwork hostnames and restores rejection upon clearConfiguredArtworkHostnames", () => {
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ ({
          location: { protocol: "https:", hostname: "ha.remote.com" },
        });
        clearConfiguredArtworkHostnames();
        assert.equal(
          isInsecureHttpUrlOnHttps("http://192.168.1.50:8123/api/media_player_proxy/1"),
          true
        );

        registerArtworkHostname("http://192.168.1.50:8123/");
        assert.equal(
          isInsecureHttpUrlOnHttps("http://192.168.1.50:8123/api/media_player_proxy/1"),
          false
        );

        clearConfiguredArtworkHostnames();
        assert.equal(
          isInsecureHttpUrlOnHttps("http://192.168.1.50:8123/api/media_player_proxy/1"),
          true
        );
      } finally {
        clearConfiguredArtworkHostnames();
        globalThis.window = origWindow;
      }
    });
  });

  describe("resolveSecureThumbnailUrl & getCachedSecureThumbnail", () => {
    it("returns null for invalid inputs or missing callWS", async () => {
      assert.equal(await resolveSecureThumbnailUrl(null, "http://example.com/art.png"), null);
      assert.equal(
        await resolveSecureThumbnailUrl({ callWS: null }, "http://example.com/art.png"),
        null
      );
      assert.equal(await resolveSecureThumbnailUrl({ callWS: async () => ({}) }, null), null);
    });

    it("resolves and caches base64 thumbnail, converting size=0 to size=256", async () => {
      clearSecureThumbnailCache();
      const calls = [];
      const mockHass = {
        callWS: async (msg) => {
          calls.push(msg);
          return { image: "data:image/jpeg;base64,TESTBASE64DATA", success: true };
        },
      };

      const testUrl = "http://192.168.6.90:8095/imageproxy/12345?size=0";
      assert.equal(getCachedSecureThumbnail(testUrl), null);

      const result = await resolveSecureThumbnailUrl(mockHass, testUrl);
      assert.equal(result, "data:image/jpeg;base64,TESTBASE64DATA");
      assert.equal(calls.length, 1);
      assert.equal(calls[0].type, "mass_queue/download_and_encode_image");
      assert.equal(calls[0].url, "http://192.168.6.90:8095/imageproxy/12345?size=256");

      // Synchronous cache lookup now returns the result
      assert.equal(getCachedSecureThumbnail(testUrl), "data:image/jpeg;base64,TESTBASE64DATA");

      // Repeated call uses cache without calling WebSocket again
      const cachedResult = await resolveSecureThumbnailUrl(mockHass, testUrl);
      assert.equal(cachedResult, "data:image/jpeg;base64,TESTBASE64DATA");
      assert.equal(calls.length, 1);

      clearSecureThumbnailCache();
    });

    it("handles WebSocket errors gracefully and returns null", async () => {
      clearSecureThumbnailCache();
      const mockHass = {
        callWS: async () => {
          throw new Error("Connection failed");
        },
      };

      const testUrl = "http://192.168.6.90:8095/imageproxy/fail?size=0";
      const result = await resolveSecureThumbnailUrl(mockHass, testUrl);
      assert.equal(result, null);
      assert.equal(getCachedSecureThumbnail(testUrl), null);
      clearSecureThumbnailCache();
    });

    it("refreshes LRU position on getCachedSecureThumbnail hits", async () => {
      clearSecureThumbnailCache();
      const mockHass = {
        callWS: async (msg) => ({ image: `data:${msg.url}`, success: true }),
      };

      await resolveSecureThumbnailUrl(mockHass, "http://example.com/1");
      await resolveSecureThumbnailUrl(mockHass, "http://example.com/2");

      // Reading "1" moves it to the back (most recently used)
      assert.equal(getCachedSecureThumbnail("http://example.com/1"), "data:http://example.com/1");

      clearSecureThumbnailCache();
    });

    it("prefers mass_queue/get_image (v1.0.0+) when mediaUri and entityId are provided", async () => {
      clearSecureThumbnailCache();
      const calls = [];
      const mockHass = {
        callWS: async (msg) => {
          calls.push(msg);
          if (msg.type === "mass_queue/get_image") {
            return { status: true, image: "data:image/png;base64,V1_IMAGE" };
          }
          return null;
        },
      };

      const testUrl = "http://192.168.6.90:8095/imageproxy/v1?size=0";
      const result = await resolveSecureThumbnailUrl(mockHass, testUrl, {
        mediaUri: "library://track/123",
        entityId: "media_player.white_echo_8",
      });
      assert.equal(result, "data:image/png;base64,V1_IMAGE");
      assert.equal(calls.length, 1);
      assert.deepEqual(calls[0], {
        type: "mass_queue/get_image",
        media_uri: "library://track/123",
        force_download: true,
        entity_id: "media_player.white_echo_8",
      });
      assert.equal(getCachedSecureThumbnail(testUrl), "data:image/png;base64,V1_IMAGE");
      clearSecureThumbnailCache();
    });

    it("falls back to mass_queue/download_and_encode_image on pre-1.0.0 and remembers unknown_command", async () => {
      clearSecureThumbnailCache();
      const calls = [];
      const mockHass = {
        callWS: async (msg) => {
          calls.push(msg);
          if (msg.type === "mass_queue/get_image") {
            const err = /** @type {any} */ (new Error("Unknown command."));
            err.code = "unknown_command";
            throw err;
          }
          if (msg.type === "mass_queue/download_and_encode_image") {
            return { image: "data:image/jpeg;base64,LEGACY_IMAGE" };
          }
          return null;
        },
      };

      const res1 = await resolveSecureThumbnailUrl(
        mockHass,
        "http://192.168.6.90:8095/imageproxy/1?size=0",
        { mediaUri: "library://track/1", entityId: "media_player.ma" }
      );
      assert.equal(res1, "data:image/jpeg;base64,LEGACY_IMAGE");
      assert.deepEqual(
        calls.map((c) => c.type),
        ["mass_queue/get_image", "mass_queue/download_and_encode_image"]
      );

      // Subsequent call should skip mass_queue/get_image directly
      const res2 = await resolveSecureThumbnailUrl(
        mockHass,
        "http://192.168.6.90:8095/imageproxy/2?size=0",
        { mediaUri: "library://track/2", entityId: "media_player.ma" }
      );
      assert.equal(res2, "data:image/jpeg;base64,LEGACY_IMAGE");
      assert.deepEqual(
        calls.map((c) => c.type),
        [
          "mass_queue/get_image",
          "mass_queue/download_and_encode_image",
          "mass_queue/download_and_encode_image",
        ]
      );
      clearSecureThumbnailCache();
    });

    it("suppresses repeated mass_queue/download_and_encode_image calls on v1.0.0 after unknown_command", async () => {
      clearSecureThumbnailCache();
      const calls = [];
      const mockHass = {
        callWS: async (msg) => {
          calls.push(msg);
          if (msg.type === "mass_queue/download_and_encode_image") {
            const err = /** @type {any} */ (new Error("Unknown command."));
            err.code = "unknown_command";
            throw err;
          }
          return null;
        },
      };

      const res1 = await resolveSecureThumbnailUrl(mockHass, "http://example.com/a.jpg");
      assert.equal(res1, null);
      assert.equal(calls.length, 1);

      const res2 = await resolveSecureThumbnailUrl(mockHass, "http://example.com/b.jpg");
      assert.equal(res2, null);
      assert.equal(calls.length, 1);
      clearSecureThumbnailCache();
    });

    it("does not fall back to download_and_encode_image when mass_queue/get_image reports status: false", async () => {
      clearSecureThumbnailCache();
      const calls = [];
      const mockHass = {
        callWS: async (msg) => {
          calls.push(msg);
          if (msg.type === "mass_queue/get_image") {
            return { status: false, message: "No images found" };
          }
          return null;
        },
      };

      const res = await resolveSecureThumbnailUrl(
        mockHass,
        "http://192.168.6.90:8095/imageproxy/missing?size=0",
        { mediaUri: "library://track/404", entityId: "media_player.white_echo_8" }
      );
      assert.equal(res, null);
      assert.deepEqual(
        calls.map((c) => c.type),
        ["mass_queue/get_image"]
      );
      clearSecureThumbnailCache();
    });

    it("does not cache or return insecure http:// URLs from mass_queue/get_image on https: origins", async () => {
      clearSecureThumbnailCache();
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ ({ location: { protocol: "https:" } });
        const mockHass = {
          callWS: async (msg) => {
            if (msg.type === "mass_queue/get_image") {
              return { status: true, image: "http://192.168.6.90:8095/imageproxy/raw.jpg" };
            }
            return null;
          },
        };

        const testUrl = "http://192.168.6.90:8095/imageproxy/raw.jpg";
        const res = await resolveSecureThumbnailUrl(mockHass, testUrl, {
          mediaUri: "library://track/99",
          entityId: "media_player.white_echo_8",
        });
        assert.equal(res, null);
        assert.equal(getCachedSecureThumbnail(testUrl), null);
      } finally {
        globalThis.window = origWindow;
        clearSecureThumbnailCache();
      }
    });
  });

  describe("unwrapMassQueueCommandResponse", () => {
    it("unwraps v1.0.0, pre-1.0.0, flat, and direct result payloads", () => {
      assert.deepEqual(unwrapMassQueueCommandResponse({ response: { result: { id: 1 } } }), {
        id: 1,
      });
      assert.deepEqual(unwrapMassQueueCommandResponse({ response: { response: { id: 2 } } }), {
        id: 2,
      });
      assert.deepEqual(unwrapMassQueueCommandResponse({ response: [1, 2] }), [1, 2]);
      assert.deepEqual(unwrapMassQueueCommandResponse({ result: "ok" }), "ok");
      assert.equal(unwrapMassQueueCommandResponse({ response: { result: false } }), false);
      assert.equal(unwrapMassQueueCommandResponse({ response: { result: "" } }), "");
      assert.deepEqual(unwrapMassQueueCommandResponse({ response: { result: [] } }), []);
      assert.equal(unwrapMassQueueCommandResponse(null), undefined);
      assert.equal(unwrapMassQueueCommandResponse(undefined), undefined);
    });
  });

  describe("applyHostnameToUrl", () => {
    it("prepends hostname to relative URLs", () => {
      const res = applyHostnameToUrl("/api/image.png", "http://192.168.1.100:8123");
      assert.equal(res, "http://192.168.1.100:8123/api/image.png");
    });

    it("normalizes trailing slash on hostname and leading slash on URL", () => {
      const res1 = applyHostnameToUrl("/api/image.png", "http://192.168.1.100:8123/");
      assert.equal(res1, "http://192.168.1.100:8123/api/image.png");

      const res2 = applyHostnameToUrl("api/image.png", "http://192.168.1.100:8123");
      assert.equal(res2, "http://192.168.1.100:8123/api/image.png");
    });

    it("leaves absolute URLs and data URLs untouched", () => {
      const abs = "https://external.cdn.com/album.jpg";
      assert.equal(applyHostnameToUrl(abs, "http://192.168.1.100:8123"), abs);

      const dataUrl = "data:image/png;base64,abc";
      assert.equal(applyHostnameToUrl(dataUrl, "http://192.168.1.100:8123"), dataUrl);
    });

    it("returns null if the resulting URL contains invalid patterns", () => {
      const bad = "/api/image/undefined/art.png";
      assert.equal(applyHostnameToUrl(bad, "http://192.168.1.100:8123"), null);
    });

    it("resolves relative URLs with http hostname on https: origins and validates without leaking unrelated hostnames", () => {
      const origWindow = globalThis.window;
      try {
        globalThis.window = /** @type {any} */ ({
          location: { protocol: "https:", hostname: "cast.home-assistant.io" },
        });
        clearConfiguredArtworkHostnames();

        const castRes = applyHostnameToUrl(
          "/api/media_player_proxy/media_player.nest?token=abc",
          "http://192.168.1.100:8123"
        );
        assert.equal(
          castRes,
          "http://192.168.1.100:8123/api/media_player_proxy/media_player.nest?token=abc"
        );
        assert.equal(isValidArtworkUrl(castRes), true);

        // Also test general https origin like https://example.com
        globalThis.window = /** @type {any} */ ({
          location: { protocol: "https:", hostname: "example.com" },
        });
        clearConfiguredArtworkHostnames();

        const res = applyHostnameToUrl(
          "/api/media_player_proxy/media_player.nest?token=abc",
          "http://192.168.1.100:8123"
        );
        assert.equal(
          res,
          "http://192.168.1.100:8123/api/media_player_proxy/media_player.nest?token=abc"
        );
        assert.equal(isValidArtworkUrl(res), true);

        // Unrelated http URLs still rejected on https:
        assert.equal(isValidArtworkUrl("http://other-host:8095/imageproxy/1"), false);

        // Invalid patterns still return null on https:
        assert.equal(
          applyHostnameToUrl("/api/image/undefined/art.png", "http://192.168.1.100:8123"),
          null
        );
      } finally {
        clearConfiguredArtworkHostnames();
        globalThis.window = origWindow;
      }
    });
  });

  describe("getEntityName", () => {
    it("returns friendly_name if present on the state object", () => {
      const stateObj = mockEntity({
        entity_id: "media_player.living_room",
        attributes: { friendly_name: "Living Room Speaker" },
      });
      assert.equal(getEntityName(null, stateObj), "Living Room Speaker");
    });

    it("falls back to entity_id if friendly_name is missing", () => {
      const stateObj = mockEntity({
        entity_id: "media_player.bedroom",
        attributes: {},
      });
      assert.equal(getEntityName(null, stateObj), "media_player.bedroom");
    });

    it("resolves from hass.states when given a string entity_id", () => {
      const hass = mockHass({
        states: {
          "media_player.office": mockEntity({
            entity_id: "media_player.office",
            attributes: { friendly_name: "Office Echo" },
          }),
        },
      });
      assert.equal(getEntityName(hass, "media_player.office"), "Office Echo");
      assert.equal(getEntityName(hass, "media_player.unknown"), "media_player.unknown");
    });

    it("uses hass.formatEntityName when available", () => {
      const stateObj = mockEntity({
        entity_id: "media_player.patio",
        attributes: { friendly_name: "Patio" },
      });
      const hass = mockHass({
        formatEntityName: (s) => `Formatted ${s.attributes.friendly_name}`,
      });
      assert.equal(getEntityName(hass, stateObj), "Formatted Patio");
    });

    it("returns empty string for null, undefined, or missing entity inputs", () => {
      assert.equal(getEntityName(null, null), "");
      assert.equal(getEntityName(null, undefined), "");
    });
  });

  describe("isPlaceholderMediaTitle", () => {
    it("detects empty, null, or whitespace-only titles as placeholders", () => {
      assert.equal(isPlaceholderMediaTitle(null), true);
      assert.equal(isPlaceholderMediaTitle(undefined), true);
      assert.equal(isPlaceholderMediaTitle(""), true);
      assert.equal(isPlaceholderMediaTitle("   "), true);
    });

    it("detects 'AirPlay' (case-insensitive) as a placeholder title", () => {
      assert.equal(isPlaceholderMediaTitle("AirPlay"), true);
      assert.equal(isPlaceholderMediaTitle("airplay"), true);
      assert.equal(isPlaceholderMediaTitle(" AIRPLAY "), true);
    });

    it("detects title matching entity friendly_name as a placeholder", () => {
      assert.equal(isPlaceholderMediaTitle("Living Room Apple TV", "Living Room Apple TV"), true);
      assert.equal(isPlaceholderMediaTitle("living room apple tv", "Living Room Apple TV"), true);
    });

    it("detects title matching active app name as a placeholder", () => {
      assert.equal(isPlaceholderMediaTitle("Infuse", "Loft HomePod Right", "Infuse"), true);
      assert.equal(isPlaceholderMediaTitle("infuse", "Loft HomePod Right", "Infuse"), true);
    });

    it("returns false for genuine track titles", () => {
      assert.equal(isPlaceholderMediaTitle("Bohemian Rhapsody", "Living Room Apple TV"), false);
      assert.equal(isPlaceholderMediaTitle("Hotel California"), false);
    });
  });

  describe("areEntitiesPlayingSameMedia", () => {
    it("returns true when both entities have matching media_title (case-insensitive)", () => {
      const main = mockEntity({ attributes: { media_title: "Bohemian Rhapsody" } });
      const ma = mockEntity({ attributes: { media_title: "bohemian rhapsody" } });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);
    });

    it("returns true when both entities have matching media_content_id", () => {
      const main = mockEntity({ attributes: { media_content_id: "spotify:track:123" } });
      const ma = mockEntity({ attributes: { media_content_id: "spotify:track:123" } });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);
    });

    it("returns true when AirPlay indicator is present on either entity", () => {
      const main = mockEntity({ attributes: { app_name: "AirPlay" } });
      const ma = mockEntity({ attributes: { media_title: "Some Song" } });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);

      const main2 = mockEntity({ attributes: { media_title: "AirPlay" } });
      const ma2 = mockEntity({ attributes: { source: "Default" } });
      assert.equal(areEntitiesPlayingSameMedia(main2, ma2), true);
    });

    it("returns true when paired entity has tvairplayd in app_id (Apple TV audio routing)", () => {
      const main = mockEntity({ attributes: { media_title: "Movie" } });
      const ma = mockEntity({
        attributes: { media_title: "Track", app_id: "com.apple.tvairplayd" },
      });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);
    });

    it("returns true when main entity app_name matches paired entity title or source (e.g. Infuse, Disney+)", () => {
      const main = mockEntity({
        attributes: {
          media_title: "Jurassic World Rebirth",
          app_name: "Infuse",
          app_id: "com.firecore.infuse",
        },
      });
      const ma = mockEntity({
        attributes: {
          media_title: "Infuse",
          source: "Infuse",
          app_id: "com.apple.tvairplayd",
        },
      });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);

      const mainDisney = mockEntity({
        attributes: { app_name: "Disney+", media_title: "Iron Man" },
      });
      const maDisney = mockEntity({ attributes: { source: "Disney+", media_title: "Episode" } });
      assert.equal(areEntitiesPlayingSameMedia(mainDisney, maDisney), true);
    });

    it("returns true when main entity app_id suffix matches paired entity media_title or source", () => {
      const main = mockEntity({
        attributes: { app_id: "com.firecore.infuse", media_title: "Movie" },
      });
      const ma = mockEntity({ attributes: { media_title: "Infuse" } });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);
    });

    it("returns true when one entity's title/source cross-references the other's friendly_name", () => {
      const main = mockEntity({
        attributes: { friendly_name: "Apple TV", media_title: "HomePod" },
      });
      const ma = mockEntity({
        attributes: { friendly_name: "HomePod", media_title: "Track" },
      });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);
    });

    it("returns true when main entity has title but paired MA entity has no title (AirPlay audio routing)", () => {
      const main = mockEntity({ attributes: { media_title: "YouTube Video" } });
      const ma = mockEntity({ attributes: { media_title: "" } });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);
    });

    it("returns true when neither entity has a media_title (system sounds, gaming)", () => {
      const main = mockEntity({ attributes: {} });
      const ma = mockEntity({ attributes: {} });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), true);
    });

    it("returns false when entities are playing completely different titles without AirPlay", () => {
      const main = mockEntity({ attributes: { media_title: "Song A" } });
      const ma = mockEntity({ attributes: { media_title: "Song B" } });
      assert.equal(areEntitiesPlayingSameMedia(main, ma), false);
    });

    it("returns false if either entity state is missing", () => {
      const main = mockEntity({ attributes: { media_title: "Song A" } });
      assert.equal(areEntitiesPlayingSameMedia(main, null), false);
      assert.equal(areEntitiesPlayingSameMedia(null, main), false);
    });
  });

  describe("isMusicAssistantEntity & getMusicAssistantState", () => {
    it("identifies Music Assistant entities by app_id, mass_player_id, or active_queue", () => {
      assert.equal(
        isMusicAssistantEntity(mockEntity({ attributes: { app_id: "music_assistant" } })),
        true
      );
      assert.equal(
        isMusicAssistantEntity(mockEntity({ attributes: { mass_player_id: "12345" } })),
        true
      );
      assert.equal(
        isMusicAssistantEntity(mockEntity({ attributes: { mass_player_type: "player" } })),
        true
      );
      assert.equal(
        isMusicAssistantEntity(mockEntity({ attributes: { active_queue: "queue_1" } })),
        true
      );
      assert.equal(
        isMusicAssistantEntity(mockEntity({ attributes: { friendly_name: "Standard Speaker" } })),
        false
      );
      assert.equal(isMusicAssistantEntity(null), false);
    });

    it("retrieves Music Assistant state when MA media attributes are present", () => {
      const hass = mockHass({
        states: {
          "media_player.ma_speaker": mockEntity({
            attributes: { media_title: "MA Song", media_artist: "MA Artist" },
          }),
          "media_player.idle_speaker": mockEntity({
            attributes: {},
          }),
        },
      });
      assert.ok(getMusicAssistantState(hass, "media_player.ma_speaker") !== null);
      assert.equal(getMusicAssistantState(hass, "media_player.idle_speaker"), null);
      assert.equal(getMusicAssistantState(hass, "media_player.nonexistent"), null);
      assert.equal(getMusicAssistantState(null, "media_player.ma_speaker"), null);
    });
  });

  describe("getActionPlacement", () => {
    it("returns explicit placement when defined", () => {
      assert.equal(getActionPlacement({ placement: "menu" }, 0), "menu");
      assert.equal(getActionPlacement({ placement: "chip" }, 0), "chip");
      assert.equal(getActionPlacement({ placement: "hidden" }, 0), "hidden");
    });

    it("falls back to legacy in_menu values", () => {
      assert.equal(getActionPlacement({ in_menu: true }, 0), "menu");
      assert.equal(getActionPlacement({ in_menu: "hidden" }, 0), "hidden");
      assert.equal(getActionPlacement({ in_menu: "menu" }, 0), "menu");
      assert.equal(getActionPlacement({ in_menu: false }, 0), "chip");
      assert.equal(getActionPlacement({}, 0), "chip");
    });
  });

  describe("findAssociatedButtonEntities", () => {
    it("returns empty array for invalid inputs", () => {
      assert.deepEqual(findAssociatedButtonEntities(null, "media_player.test"), []);
      assert.deepEqual(findAssociatedButtonEntities({}, "media_player.test"), []);
      assert.deepEqual(findAssociatedButtonEntities({ states: {} }, ""), []);
      assert.deepEqual(
        findAssociatedButtonEntities({ states: {} }, "media_player.nonexistent"),
        []
      );
    });

    it("matches associated button by same_device using hass.entities registry", () => {
      const hass = mockHass({
        states: {
          "media_player.living_room": mockEntity({
            entity_id: "media_player.living_room",
            attributes: { friendly_name: "Living Room Speaker" },
          }),
          "button.living_room_favorite_current_song": mockEntity({
            entity_id: "button.living_room_favorite_current_song",
            attributes: { friendly_name: "Favorite Current Song" },
          }),
        },
        entities: {
          "media_player.living_room": { device_id: "dev_123" },
          "button.living_room_favorite_current_song": { device_id: "dev_123" },
        },
      });

      const result = findAssociatedButtonEntities(hass, "media_player.living_room");
      assert.equal(result.length, 1);
      assert.equal(result[0].entity_id, "button.living_room_favorite_current_song");
      assert.equal(result[0].reason, "same_device");
    });

    it("matches button by entity_id_match when device_id is not shared", () => {
      const hass = mockHass({
        states: {
          "media_player.bedroom_speaker": mockEntity({
            entity_id: "media_player.bedroom_speaker",
            attributes: { friendly_name: "Bedroom" },
          }),
          "button.bedroom_speaker_favorite": mockEntity({
            entity_id: "button.bedroom_speaker_favorite",
            attributes: { friendly_name: "Favorite" },
          }),
        },
        entities: {
          "media_player.bedroom_speaker": { device_id: "dev_bed" },
          "button.bedroom_speaker_favorite": { device_id: "dev_other" },
        },
      });

      const result = findAssociatedButtonEntities(hass, "media_player.bedroom_speaker");
      assert.equal(result.length, 1);
      assert.equal(result[0].entity_id, "button.bedroom_speaker_favorite");
      assert.equal(result[0].reason, "entity_id_match");
    });

    it("matches button by name_similarity when entity_id differs (including has_entity_name original_name)", () => {
      const hass = mockHass({
        states: {
          "media_player.den": mockEntity({
            entity_id: "media_player.den",
            attributes: { friendly_name: "Den Speaker" },
          }),
          "button.custom_fav": mockEntity({
            entity_id: "button.custom_fav",
            attributes: { friendly_name: "Den Speaker Favorite" },
          }),
        },
        entities: {
          "media_player.den": { device_id: "dev_den" },
          "button.custom_fav": { device_id: "dev_virtual", original_name: "Favorite" },
        },
      });

      const result = findAssociatedButtonEntities(hass, "media_player.den");
      assert.equal(result.length, 1);
      assert.equal(result[0].entity_id, "button.custom_fav");
      assert.equal(result[0].reason, "name_similarity");
    });

    it("prioritizes same_device match over entity_id or name matches", () => {
      const hass = mockHass({
        states: {
          "media_player.patio": mockEntity({
            entity_id: "media_player.patio",
            attributes: { friendly_name: "Patio" },
          }),
          "button.patio_same_device": mockEntity({
            entity_id: "button.patio_same_device",
            attributes: { friendly_name: "Patio Favorite (Device)" },
          }),
          "button.patio_external": mockEntity({
            entity_id: "button.patio_external",
            attributes: { friendly_name: "Patio Favorite (External)" },
          }),
        },
        entities: {
          "media_player.patio": { device_id: "dev_patio" },
          "button.patio_same_device": { device_id: "dev_patio" },
          "button.patio_external": { device_id: "dev_external" },
        },
      });

      const result = findAssociatedButtonEntities(hass, "media_player.patio");
      assert.ok(result.length >= 2);
      assert.equal(result[0].entity_id, "button.patio_same_device");
      assert.equal(result[0].reason, "same_device");
    });

    it("does not enumerate hass.states (protecting Kiosk Satellite proxy) when hass.entities is present", () => {
      let ownKeysTrapTriggered = false;
      const rawStates = {
        "media_player.kiosk_speaker": mockEntity({
          entity_id: "media_player.kiosk_speaker",
          attributes: { friendly_name: "Kiosk Speaker" },
        }),
        "button.kiosk_speaker_fav": mockEntity({
          entity_id: "button.kiosk_speaker_fav",
          attributes: { friendly_name: "Kiosk Speaker Favorite" },
        }),
        "sensor.temp": mockEntity({ entity_id: "sensor.temp" }),
        "light.kitchen": mockEntity({ entity_id: "light.kitchen" }),
      };

      // Wrap states in Proxy mimicking Kiosk Satellite's update filter proxy
      const proxiedStates = new Proxy(rawStates, {
        ownKeys(target) {
          ownKeysTrapTriggered = true;
          return Reflect.ownKeys(target);
        },
      });

      const hass = mockHass({
        states: proxiedStates,
        entities: {
          "media_player.kiosk_speaker": { device_id: "dev_kiosk" },
          "button.kiosk_speaker_fav": { device_id: "dev_kiosk" },
        },
      });

      const result = findAssociatedButtonEntities(hass, "media_player.kiosk_speaker");
      assert.equal(result.length, 1);
      assert.equal(result[0].entity_id, "button.kiosk_speaker_fav");
      assert.equal(ownKeysTrapTriggered, false, "Kiosk Satellite proxy ownKeys trap was tripped!");
    });

    it("caches result for identical hass.entities reference", () => {
      const hass = mockHass({
        states: {
          "media_player.cached_speaker": mockEntity({
            entity_id: "media_player.cached_speaker",
            attributes: { friendly_name: "Cached Speaker" },
          }),
          "button.cached_speaker_fav": mockEntity({
            entity_id: "button.cached_speaker_fav",
            attributes: { friendly_name: "Favorite" },
          }),
        },
        entities: {
          "media_player.cached_speaker": { device_id: "dev_cache" },
          "button.cached_speaker_fav": { device_id: "dev_cache" },
        },
      });

      const firstCall = findAssociatedButtonEntities(hass, "media_player.cached_speaker");
      const secondCall = findAssociatedButtonEntities(hass, "media_player.cached_speaker");
      assert.equal(
        firstCall,
        secondCall,
        "Second call should return the exact cached array instance"
      );
    });

    it("falls back to probing candidates or hass.states when hass.entities is undefined", () => {
      const hass = mockHass({
        states: {
          "media_player.kitchen": mockEntity({
            entity_id: "media_player.kitchen",
            attributes: { friendly_name: "Kitchen", device_id: "dev_fallback" },
          }),
          "button.kitchen_favorite_current_song": mockEntity({
            entity_id: "button.kitchen_favorite_current_song",
            attributes: {
              friendly_name: "Kitchen Favorite Current Song",
              device_id: "dev_fallback",
            },
          }),
        },
        // No entities registry
      });

      const result = findAssociatedButtonEntities(hass, "media_player.kitchen");
      assert.equal(result.length, 1);
      assert.equal(result[0].entity_id, "button.kitchen_favorite_current_song");
    });

    it("ignores disabled or missing-state button entries in hass.entities and resolves once state arrives", () => {
      const hass = mockHass({
        states: {
          "media_player.office": mockEntity({
            entity_id: "media_player.office",
            attributes: { friendly_name: "Office Speaker" },
          }),
        },
        entities: {
          "media_player.office": { device_id: "dev_office" },
          "button.office_disabled_favorite": {
            device_id: "dev_office",
            disabled_by: "user",
          },
          "button.office_active_favorite": {
            device_id: "dev_office",
          },
        },
      });

      // Before button state arrives in hass.states, returns empty array marked _incomplete
      const initialResult = findAssociatedButtonEntities(hass, "media_player.office");
      assert.equal(initialResult.length, 0);
      assert.equal(/** @type {any} */ (initialResult)._incomplete, true);

      // Once state arrives in hass.states (with same hass.entities reference), resolves and caches
      hass.states["button.office_active_favorite"] = mockEntity({
        entity_id: "button.office_active_favorite",
        attributes: { friendly_name: "Favorite Current Song" },
      });

      const resolvedResult = findAssociatedButtonEntities(hass, "media_player.office");
      assert.equal(resolvedResult.length, 1);
      assert.equal(resolvedResult[0].entity_id, "button.office_active_favorite");
    });
  });

  describe("resolveTemplateAtActionTime, resolveStringTemplate & resolveStringTemplateSync with JS templates", () => {
    it("resolves a valid entity ID from a JS template without calling hass.callApi", async () => {
      let callApiCalled = false;
      const hass = mockHass({
        callApi: async () => {
          callApiCalled = true;
          return "media_player.api";
        },
      });

      const template = "[[[ return 'media_player.ma_kitchen'; ]]]";
      const result = await resolveTemplateAtActionTime(hass, template, "media_player.fallback");
      assert.equal(result, "media_player.ma_kitchen");
      assert.equal(callApiCalled, false, "hass.callApi should not be called for JS templates");
    });

    it("accesses context variables (4th argument) in a JS template and falls back when returning invalid entity string or throwing error", async () => {
      const hass = mockHass({
        states: {
          "media_player.living_room": mockEntity({
            entity_id: "media_player.living_room",
            state: "playing",
          }),
        },
      });
      const context = { speakerName: "living_room" };

      // Access context variable successfully
      const templateWithContext = "[[[ return 'media_player.' + context.speakerName; ]]]";
      const resultWithContext = await resolveTemplateAtActionTime(
        hass,
        templateWithContext,
        "media_player.fallback",
        context
      );
      assert.equal(resultWithContext, "media_player.living_room");

      // Falls back when JS template returns an invalid entity string (e.g. not a valid entity_id format)
      const invalidTemplate = "[[[ return 'invalid entity id with spaces'; ]]]";
      const resultInvalid = await resolveTemplateAtActionTime(
        hass,
        invalidTemplate,
        "media_player.fallback",
        context
      );
      assert.equal(resultInvalid, "media_player.fallback");

      // Falls back when JS template returns a non-string or empty string
      const nonStringTemplate = "[[[ return 12345; ]]]";
      const resultNonString = await resolveTemplateAtActionTime(
        hass,
        nonStringTemplate,
        "media_player.fallback",
        context
      );
      assert.equal(resultNonString, "media_player.fallback");

      // Falls back when JS template throws an error
      const throwingTemplate = "[[[ throw new Error('boom'); ]]]";
      const resultError = await resolveTemplateAtActionTime(
        hass,
        throwingTemplate,
        "media_player.fallback",
        context
      );
      assert.equal(resultError, "media_player.fallback");
    });

    it("evaluates JS templates synchronously in resolveStringTemplate using hass and context", async () => {
      let callApiCalled = false;
      const hass = mockHass({
        states: {
          "media_player.kitchen": mockEntity({
            entity_id: "media_player.kitchen",
            state: "playing",
            attributes: { friendly_name: "Kitchen Speaker" },
          }),
        },
        callApi: async () => {
          callApiCalled = true;
          return "from_api";
        },
      });
      const context = { prefix: "Playing:" };

      const template =
        "[[[ return `${context.prefix} ${hass.states['media_player.kitchen'].attributes.friendly_name}`; ]]]";
      const result = await resolveStringTemplate(hass, template, context);
      assert.equal(result, "Playing: Kitchen Speaker");
      assert.equal(callApiCalled, false, "hass.callApi should not be called for JS templates");
    });

    it("evaluates JS templates synchronously in resolveStringTemplateSync using hass and context", () => {
      const hass = mockHass({
        states: {
          "media_player.kitchen": mockEntity({
            entity_id: "media_player.kitchen",
            state: "paused",
            attributes: { friendly_name: "Kitchen Speaker" },
          }),
        },
      });
      const context = { room: "kitchen" };

      const template =
        "[[[ return `${hass.states['media_player.' + context.room].attributes.friendly_name} is ${hass.states['media_player.' + context.room].state}`; ]]]";
      const result = resolveStringTemplateSync(hass, template, context);
      assert.equal(result, "Kitchen Speaker is paused");
    });
  });

  describe("isMusicAssistantMediaUri", () => {
    it("accepts valid Music Assistant provider://media_type/item_id URIs", () => {
      const validUris = [
        "library://track/28560",
        "apple_music://track/300983131",
        "spotify--aB12cD34://track/abc",
        "filesystem_local--abc://track/Artist/Album/01 Song.flac",
        "radiobrowser://radio/123",
        "library://podcast_episode/42",
        "library://audiobook/9",
        "  library://album/55  ",
      ];
      for (const uri of validUris) {
        assert.equal(isMusicAssistantMediaUri(uri), true, `Expected valid MA URI: ${uri}`);
      }
    });

    it("rejects AirPlay apple-device://, HTTP(S), media-source://, and malformed URIs", () => {
      const invalidUris = [
        "apple-device://ap4a6d5fd3ac22/KLdaMIAXo:200:32fMnPyoJ",
        "https://stream.example.com/track.mp3",
        "https://track/123",
        "http://192.168.1.5:8123/api/tts_proxy/a.mp3",
        "media-source://tts/cloud",
        "media-source://track/123",
        "ai_radio://station/abc",
        "95e7b2ce-5f45-4923-976d-b7e9968a7357",
        "spotify://track/",
        "spotify://unknown/123",
        "library://folder/123",
        "",
        "   ",
        null,
        undefined,
        123,
      ];
      for (const uri of invalidUris) {
        assert.equal(isMusicAssistantMediaUri(uri), false, `Expected rejected URI: ${String(uri)}`);
      }
    });
  });
});
