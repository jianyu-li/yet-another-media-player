import { describe, it, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import {
  LyricsController,
  cleanTrackMetadata,
  getActiveLyricIndex,
  getLrclibBaseUrl,
  MAX_LYRICS_CACHE_SIZE,
  sharedLyricsCache,
  clearSharedLyricsCacheForTests,
  inFlightLrclibRequests,
  clearInFlightLrclibRequestsForTests,
} from "../src/controllers/lyrics-controller.js";

describe("LyricsController & Lyric Helpers", () => {
  describe("cleanTrackMetadata", () => {
    it("handles null, undefined, or non-string inputs safely", () => {
      assert.strictEqual(cleanTrackMetadata(null), "");
      assert.strictEqual(cleanTrackMetadata(undefined), "");
      assert.strictEqual(cleanTrackMetadata(""), "");
      assert.strictEqual(cleanTrackMetadata(123), "");
      assert.strictEqual(cleanTrackMetadata({}), "");
    });

    it("strips feat. and with annotations", () => {
      assert.strictEqual(cleanTrackMetadata("Song Title (feat. Artist B)"), "Song Title");
      assert.strictEqual(cleanTrackMetadata("Song Title (with Artist C)"), "Song Title");
    });

    it("strips brackets and parentheses annotations", () => {
      assert.strictEqual(cleanTrackMetadata("Song Title [Live in Tokyo]"), "Song Title");
      assert.strictEqual(cleanTrackMetadata("Song Title (Deluxe Edition)"), "Song Title");
    });

    it("strips remaster and single suffixes", () => {
      assert.strictEqual(cleanTrackMetadata("Song Title - 2024 Remaster"), "Song Title");
      assert.strictEqual(cleanTrackMetadata("Song Title - Remastered 2021"), "Song Title");
      assert.strictEqual(cleanTrackMetadata("Song Title - Single Version"), "Song Title");
    });

    it("splits on dash for extra info suffix", () => {
      assert.strictEqual(cleanTrackMetadata("Bohemian Rhapsody - Radio Edit"), "Bohemian Rhapsody");
    });

    it("preserves clean titles untouched", () => {
      assert.strictEqual(cleanTrackMetadata("Hotel California"), "Hotel California");
    });
  });

  describe("getActiveLyricIndex", () => {
    const sampleLyrics = [
      { time: 10, text: "First line" },
      { time: 20, text: "Second line" },
      { time: 30, text: "Third line" },
      { time: 40, text: "Fourth line" },
    ];

    it("returns -1 for empty, null, or undefined lyrics", () => {
      assert.strictEqual(getActiveLyricIndex(null, 15), -1);
      assert.strictEqual(getActiveLyricIndex(undefined, 15), -1);
      assert.strictEqual(getActiveLyricIndex([], 15), -1);
    });

    it("returns 0 for single instrumental track lyric", () => {
      const instrumental = [{ time: 0, text: "Instrumental Track", isInstrumental: true }];
      assert.strictEqual(getActiveLyricIndex(instrumental, 0), 0);
      assert.strictEqual(getActiveLyricIndex(instrumental, 50), 0);
    });

    it("returns -1 when mode is 'text'", () => {
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 25, 0, "text"), -1);
    });

    it("returns -1 for unsynced plain-text lyrics (time is null)", () => {
      const unsynced = [
        { time: null, text: "Line 1" },
        { time: null, text: "Line 2" },
      ];
      assert.strictEqual(getActiveLyricIndex(unsynced, 25), -1);
    });

    it("identifies current active line based on playback position", () => {
      // Position before first line
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 5), -1);
      // Exactly on first line
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 10), 0);
      // Between first and second line
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 15), 0);
      // Exactly on second line
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 20), 1);
      // Between second and third line
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 25), 1);
      // Past the last line
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 50), 3);
    });

    it("applies preRoll offset correctly", () => {
      // At position 8s with 3s preRoll, adjusted pos is 11s -> should match line 0 (starts at 10s)
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 8, 3), 0);
      // At position 18s with 2.5s preRoll, adjusted pos is 20.5s -> should match line 1 (starts at 20s)
      assert.strictEqual(getActiveLyricIndex(sampleLyrics, 18, 2.5), 1);
    });
  });

  describe("getLrclibBaseUrl", () => {
    it("returns 'https://lrclib.net/api' for null, undefined, or empty string", () => {
      assert.strictEqual(getLrclibBaseUrl(null), "https://lrclib.net/api");
      assert.strictEqual(getLrclibBaseUrl(undefined), "https://lrclib.net/api");
      assert.strictEqual(getLrclibBaseUrl(""), "https://lrclib.net/api");
      assert.strictEqual(getLrclibBaseUrl("   "), "https://lrclib.net/api");
    });

    it("normalizes domain without /api", () => {
      assert.strictEqual(getLrclibBaseUrl("https://lrclib.net"), "https://lrclib.net/api");
    });

    it("normalizes domain with trailing slash", () => {
      assert.strictEqual(getLrclibBaseUrl("https://lrclib.net/"), "https://lrclib.net/api");
      assert.strictEqual(getLrclibBaseUrl("https://lrclib.net///"), "https://lrclib.net/api");
    });

    it("preserves /api", () => {
      assert.strictEqual(getLrclibBaseUrl("https://lrclib.net/api"), "https://lrclib.net/api");
    });

    it("preserves /api/", () => {
      assert.strictEqual(getLrclibBaseUrl("https://lrclib.net/api/"), "https://lrclib.net/api");
    });

    it("handles custom host and port", () => {
      assert.strictEqual(
        getLrclibBaseUrl("http://10.200.204.1:3300"),
        "http://10.200.204.1:3300/api"
      );
    });

    it("handles custom host with /api", () => {
      assert.strictEqual(
        getLrclibBaseUrl("http://10.200.204.1:3300/api"),
        "http://10.200.204.1:3300/api"
      );
    });

    it("strips trailing /get or /search", () => {
      assert.strictEqual(
        getLrclibBaseUrl("http://10.200.204.1:3300/api/get"),
        "http://10.200.204.1:3300/api"
      );
      assert.strictEqual(
        getLrclibBaseUrl("http://10.200.204.1:3300/api/search"),
        "http://10.200.204.1:3300/api"
      );
      assert.strictEqual(
        getLrclibBaseUrl("http://10.200.204.1:3300/get"),
        "http://10.200.204.1:3300/api"
      );
      assert.strictEqual(
        getLrclibBaseUrl("http://10.200.204.1:3300/search"),
        "http://10.200.204.1:3300/api"
      );
    });
  });

  describe("LyricsController (Lit Reactive Controller)", () => {
    let mockHost;

    beforeEach(() => {
      clearSharedLyricsCacheForTests();
      clearInFlightLrclibRequestsForTests();
      mockHost = {
        addController: mock.fn(),
        requestUpdate: mock.fn(),
        dispatchEvent: mock.fn(),
        config: { lyrics_source: "lrclib" },
        hass: {
          user: { is_admin: true },
          connection: {
            sendMessagePromise: mock.fn(),
          },
        },
        _lyricsActive: false,
        _massLyrics: [],
        _fetchingLyrics: false,
        _lyricsError: false,
        metadataStateObj: {
          attributes: {
            media_artist: "Queen",
            media_title: "Bohemian Rhapsody",
            media_album_name: "A Night at the Opera",
            media_duration: 354,
            media_content_id: "spotify://track/123",
          },
        },
      };
    });

    afterEach(() => {
      clearSharedLyricsCacheForTests();
      clearInFlightLrclibRequestsForTests();
    });

    it("registers with host element and initializes default state", () => {
      const controller = new LyricsController(mockHost);
      assert.strictEqual(mockHost.addController.mock.callCount(), 1);
      assert.strictEqual(controller.active, false);
      assert.strictEqual(controller.loading, false);
      assert.strictEqual(controller.error, false);
      assert.deepStrictEqual(controller.lyrics, []);
      assert.strictEqual(controller.cache.size, 0);
      assert.strictEqual(controller.fetching, false);
    });

    it("toggles active state and syncs with host", () => {
      const controller = new LyricsController(mockHost);
      assert.strictEqual(controller.active, false);

      const active1 = controller.toggle();
      assert.strictEqual(active1, true);
      assert.strictEqual(controller.active, true);
      assert.strictEqual(mockHost._lyricsActive, true);
      assert.strictEqual(mockHost.requestUpdate.mock.callCount(), 1);

      const active2 = controller.toggle();
      assert.strictEqual(active2, false);
      assert.strictEqual(controller.active, false);
      assert.strictEqual(mockHost._lyricsActive, false);

      // Force explicit state
      controller.toggle(true);
      assert.strictEqual(controller.active, true);
    });

    it("stores and evicts cache entries according to MAX_LYRICS_CACHE_SIZE", () => {
      const controller = new LyricsController(mockHost);

      // Add entries up to limit
      for (let i = 0; i < MAX_LYRICS_CACHE_SIZE; i++) {
        controller.cache.set(`track_${i}:artist:title`, [{ time: 0, text: `Lyric ${i}` }]);
      }
      assert.strictEqual(controller.cache.size, MAX_LYRICS_CACHE_SIZE);

      // Verify first key
      const firstKey = controller.cache.keys().next().value;
      assert.strictEqual(firstKey, "track_0:artist:title");

      // Adding one more when reaching limit evicts the oldest key
      const oldestKey = controller.cache.keys().next().value;
      controller.cache.delete(oldestKey);
      controller.cache.set("new_track:artist:title", [{ time: 0, text: "New" }]);

      assert.strictEqual(controller.cache.size, MAX_LYRICS_CACHE_SIZE);
      assert.strictEqual(controller.cache.has("track_0:artist:title"), false);
      assert.strictEqual(controller.cache.has("new_track:artist:title"), true);
    });

    it("retrieves lyrics from cache directly on fetchLyrics()", async () => {
      const controller = new LyricsController(mockHost);
      controller.active = true;
      mockHost._lyricsActive = true;

      const cacheKey = "spotify://track/123:Queen:Bohemian Rhapsody";
      const cachedLyrics = [{ time: 10, text: "Mama, just killed a man" }];
      controller.cache.set(cacheKey, cachedLyrics);

      await controller.fetchLyrics();

      assert.deepStrictEqual(controller.lyrics, cachedLyrics);
      assert.strictEqual(controller.loading, false);
      assert.strictEqual(mockHost._fetchingLyrics, false);
      assert.deepStrictEqual(mockHost._massLyrics, cachedLyrics);
    });

    it("handles hostDisconnected by clearing timers and fetch tokens", () => {
      const controller = new LyricsController(mockHost);
      controller.fetchTimeout = setTimeout(() => {}, 10000);
      controller.currentFetchToken = Symbol();
      controller.fetchingCacheKey = "test_key";

      controller.hostDisconnected();

      assert.strictEqual(controller.fetchTimeout, null);
      assert.strictEqual(controller.currentFetchToken, null);
      assert.strictEqual(controller.fetchingCacheKey, null);
    });

    it("detects metadata changes in checkTrackLyrics and schedules debounced fetch", (context) => {
      const clock = context.mock.timers;
      clock.enable({ apis: ["setTimeout"] });

      const controller = new LyricsController(mockHost);
      controller.active = true;
      mockHost._lyricsActive = true;

      controller.checkTrackLyrics();

      assert.strictEqual(controller.loading, true);
      assert.strictEqual(mockHost._fetchingLyrics, true);
      assert.notStrictEqual(controller.fetchTimeout, null);
      assert.strictEqual(controller.lastTrackId, "spotify://track/123");
      assert.strictEqual(controller.lastArtist, "Queen");
      assert.strictEqual(controller.lastTitle, "Bohemian Rhapsody");

      // Advance clock to trigger debounced fetch
      clock.tick(500);
      assert.strictEqual(controller.fetchTimeout, null);
    });

    it("resets lyrics when metadata is removed in checkTrackLyrics", () => {
      const controller = new LyricsController(mockHost);
      controller.active = true;
      mockHost._lyricsActive = true;
      controller.lastTrackId = "previous_track";
      controller.lyrics = [{ time: 0, text: "Old lyric" }];
      mockHost._massLyrics = controller.lyrics;

      // Metadata cleared
      mockHost.metadataStateObj = null;
      mockHost.currentActivePlaybackStateObj = null;
      mockHost.currentPlaybackStateObj = null;
      mockHost.currentStateObj = null;

      controller.checkTrackLyrics();

      assert.strictEqual(controller.lastTrackId, null);
      assert.deepStrictEqual(controller.lyrics, []);
      assert.strictEqual(controller.loading, false);
      assert.strictEqual(controller.error, false);
      assert.deepStrictEqual(mockHost._massLyrics, []);
      assert.strictEqual(mockHost._fetchingLyrics, false);
    });

    it("fetches synced lyrics via getLrclibLyrics with global fetch mock", async () => {
      const controller = new LyricsController(mockHost);
      const originalFetch = globalThis.fetch;

      const mockLrcResponse = {
        id: 12345,
        trackName: "Bohemian Rhapsody",
        artistName: "Queen",
        syncedLyrics: "[00:02.00] Mama, just killed a man\n[00:05.00] Put a gun against his head",
      };

      globalThis.fetch = /** @type {any} */ (
        async () => ({
          ok: true,
          status: 200,
          json: async () => mockLrcResponse,
        })
      );

      try {
        const lyrics = await controller.getLrclibLyrics(
          "Queen",
          "Bohemian Rhapsody",
          "A Night at the Opera",
          354
        );

        assert.strictEqual(lyrics.length, 2);
        assert.strictEqual(lyrics[0].time, 2);
        assert.strictEqual(lyrics[0].text, "Mama, just killed a man");
        assert.strictEqual(lyrics[1].time, 5);
        assert.strictEqual(lyrics[1].text, "Put a gun against his head");
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("falls back to search when exact get returns 404 in getLrclibLyrics", async () => {
      const controller = new LyricsController(mockHost);
      const originalFetch = globalThis.fetch;

      const searchResults = [
        {
          id: 54321,
          trackName: "Bohemian Rhapsody",
          artistName: "Queen",
          syncedLyrics: "[00:03.00] Mama, life had just begun",
        },
      ];

      globalThis.fetch = /** @type {any} */ (
        async (url) => {
          if (url.includes("/api/get")) {
            return { ok: false, status: 404 };
          }
          if (url.includes("/api/search")) {
            return {
              ok: true,
              status: 200,
              json: async () => searchResults,
            };
          }
          return { ok: false, status: 500 };
        }
      );

      try {
        const lyrics = await controller.getLrclibLyrics("Queen", "Bohemian Rhapsody");
        assert.strictEqual(lyrics.length, 1);
        assert.strictEqual(lyrics[0].time, 3);
        assert.strictEqual(lyrics[0].text, "Mama, life had just begun");
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("handles instrumental track responses in getLrclibLyrics", async () => {
      const controller = new LyricsController(mockHost);
      const originalFetch = globalThis.fetch;

      globalThis.fetch = /** @type {any} */ (
        async () => ({
          ok: true,
          status: 200,
          json: async () => ({ instrumental: true }),
        })
      );

      try {
        const lyrics = await controller.getLrclibLyrics("Artist", "Instrumental Song");
        assert.strictEqual(lyrics.length, 1);
        assert.strictEqual(lyrics[0].isInstrumental, true);
        assert.strictEqual(lyrics[0].time, 0);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("honors custom host.config.lrclib_url in getLrclibLyrics and falls back to search", async () => {
      mockHost.config = { lyrics_source: "lrclib", lrclib_url: "http://my-lrclib:3300" };
      const controller = new LyricsController(mockHost);
      const originalFetch = globalThis.fetch;
      /** @type {string[]} */
      const requestedUrls = [];

      globalThis.fetch = /** @type {any} */ (
        async (url) => {
          requestedUrls.push(url.toString());
          if (url.toString().includes("/api/get")) {
            return { ok: false, status: 404 };
          }
          if (url.toString().includes("/api/search")) {
            return {
              ok: true,
              status: 200,
              json: async () => [
                {
                  id: 88,
                  trackName: "Bohemian Rhapsody",
                  artistName: "Queen",
                  syncedLyrics: "[00:01.00] Is this the real life?",
                },
              ],
            };
          }
          return { ok: false, status: 500 };
        }
      );

      try {
        const lyrics = await controller.getLrclibLyrics("Queen", "Bohemian Rhapsody");
        assert.strictEqual(requestedUrls.length, 2);
        assert.ok(
          requestedUrls[0].startsWith(
            "http://my-lrclib:3300/api/get?artist_name=Queen&track_name=Bohemian%20Rhapsody"
          ),
          `Expected get URL with custom lrclib_url, got: ${requestedUrls[0]}`
        );
        assert.ok(
          requestedUrls[1].startsWith(
            "http://my-lrclib:3300/api/search?artist_name=Queen&track_name=Bohemian%20Rhapsody"
          ),
          `Expected search URL with custom lrclib_url, got: ${requestedUrls[1]}`
        );
        assert.strictEqual(lyrics.length, 1);
        assert.strictEqual(lyrics[0].text, "Is this the real life?");
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("resolves template in lrclib_url dynamically before fetching", async () => {
      mockHost.config = {
        lyrics_source: "lrclib",
        lrclib_url: "{{ 'http://dynamic-lrclib:3300' }}",
      };
      mockHost.currentEntityId = "media_player.kitchen";
      mockHost._resolveTemplateAtActionTime = mock.fn(async (template) =>
        template.replace(/[{ }']/g, "")
      );
      const controller = new LyricsController(mockHost);
      const originalFetch = globalThis.fetch;
      /** @type {string[]} */
      const requestedUrls = [];

      globalThis.fetch = /** @type {any} */ (
        async (url) => {
          requestedUrls.push(url.toString());
          return {
            ok: true,
            status: 200,
            json: async () => ({
              id: 77,
              trackName: "Song",
              artistName: "Artist",
              plainLyrics: "Sample text",
            }),
          };
        }
      );

      try {
        await controller.getLrclibLyrics("Artist", "Song");
        assert.strictEqual(mockHost._resolveTemplateAtActionTime.mock.callCount(), 1);
        assert.ok(requestedUrls[0].startsWith("http://dynamic-lrclib:3300/api/get"));
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it("omits album name and duration for radio streams in fetchLyrics()", async () => {
      mockHost.metadataStateObj = {
        attributes: {
          media_artist: "Queen",
          media_title: "Bohemian Rhapsody",
          media_album_name: "Antenne Bayern", // station name in album attribute
          media_duration: 7200, // stream duration
          media_content_type: "radio",
        },
      };

      const controller = new LyricsController(mockHost);
      controller.active = true;
      mockHost._lyricsActive = true;

      const getLrclibSpy = mock.fn(
        async (
          /** @type {any} */ _artist,
          /** @type {any} */ _title,
          /** @type {any} */ _album,
          /** @type {any} */ _duration
        ) => []
      );
      controller.getLrclibLyrics = /** @type {any} */ (getLrclibSpy);

      await controller.fetchLyrics();

      assert.strictEqual(getLrclibSpy.mock.callCount(), 1);
      const args = /** @type {any[]} */ (getLrclibSpy.mock.calls[0].arguments);
      assert.strictEqual(args[0], "Queen");
      assert.strictEqual(args[1], "Bohemian Rhapsody");
      assert.strictEqual(args[2], ""); // Album omitted for radio
      assert.strictEqual(args[3], null); // Duration omitted for radio
    });

    it("includes album name and duration for non-radio music tracks in fetchLyrics()", async () => {
      mockHost.metadataStateObj = {
        attributes: {
          media_artist: "Queen",
          media_title: "Bohemian Rhapsody",
          media_album_name: "A Night at the Opera",
          media_duration: 354,
          media_content_type: "music",
        },
      };

      const controller = new LyricsController(mockHost);
      controller.active = true;
      mockHost._lyricsActive = true;

      const getLrclibSpy = mock.fn(
        async (
          /** @type {any} */ _artist,
          /** @type {any} */ _title,
          /** @type {any} */ _album,
          /** @type {any} */ _duration
        ) => []
      );
      controller.getLrclibLyrics = /** @type {any} */ (getLrclibSpy);

      await controller.fetchLyrics();

      assert.strictEqual(getLrclibSpy.mock.callCount(), 1);
      const args = /** @type {any[]} */ (getLrclibSpy.mock.calls[0].arguments);
      assert.strictEqual(args[0], "Queen");
      assert.strictEqual(args[1], "Bohemian Rhapsody");
      assert.strictEqual(args[2], "A Night at the Opera");
      assert.strictEqual(args[3], 354);
    });

    it("recognizes various radio stream formats in isCurrentlyPlayingRadio", () => {
      const controller = new LyricsController(mockHost);

      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: { media_content_type: "radio" },
          })
        ),
        true
      );
      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: { media_content_type: "channel" },
          })
        ),
        true
      );
      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: { media_content_id: "library://radio/123" },
          })
        ),
        true
      );
      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: { media_content_id: "radiobrowser://station-id" },
          })
        ),
        true
      );
      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: { media_content_id: "tunein:station:123" },
          })
        ),
        true
      );
      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: { media_content_id: "radioparadise:main" },
          })
        ),
        true
      );
      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: { mass_item_type: "radio" },
          })
        ),
        true
      );
      assert.strictEqual(
        controller.isCurrentlyPlayingRadio(
          /** @type {any} */ ({
            entity_id: "media_player.test",
            state: "playing",
            attributes: {
              media_content_type: "music",
              media_content_id: "spotify://track/123",
            },
          })
        ),
        false
      );
      assert.strictEqual(controller.isCurrentlyPlayingRadio(null), false);
    });

    describe("LRCLIB deduplication & retry with backoff", () => {
      beforeEach(() => {
        clearSharedLyricsCacheForTests();
        clearInFlightLrclibRequestsForTests();
      });

      afterEach(() => {
        clearSharedLyricsCacheForTests();
        clearInFlightLrclibRequestsForTests();
      });

      it("deduplicates concurrent in-flight LRCLIB requests for identical tracks and supports clearing", async () => {
        const controller = new LyricsController(mockHost);
        const originalFetch = globalThis.fetch;
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            return {
              ok: true,
              status: 200,
              json: async () => ({
                syncedLyrics: "[00:01.00] Shared lyrics",
              }),
            };
          }
        );

        try {
          clearInFlightLrclibRequestsForTests();
          assert.strictEqual(inFlightLrclibRequests.size, 0);

          const promise1 = controller.getLrclibLyrics("Artist A", "Track 1");
          const promise2 = controller.getLrclibLyrics("Artist A", "Track 1");

          const [lyrics1, lyrics2] = await Promise.all([promise1, promise2]);

          assert.strictEqual(fetchCallCount, 1);
          assert.deepStrictEqual(lyrics1, lyrics2);
          assert.strictEqual(lyrics1.length, 1);
          assert.strictEqual(lyrics1[0].text, "Shared lyrics");
          assert.strictEqual(inFlightLrclibRequests.size, 0);

          // Verify clearInFlightLrclibRequestsForTests clears active map
          inFlightLrclibRequests.set("manual_key", /** @type {any} */ (Promise.resolve([])));
          assert.strictEqual(inFlightLrclibRequests.size, 1);
          clearInFlightLrclibRequestsForTests();
          assert.strictEqual(inFlightLrclibRequests.size, 0);
        } finally {
          globalThis.fetch = originalFetch;
        }
      });

      it("retries on HTTP 503 with backoff and returns lyrics when retry succeeds", async (context) => {
        const clock = context.mock.timers;
        clock.enable({ apis: ["setTimeout"] });
        const controller = new LyricsController(mockHost);
        const originalFetch = globalThis.fetch;
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            if (fetchCallCount === 1) {
              return {
                ok: false,
                status: 503,
                headers: new Headers({ "Retry-After": "1" }),
              };
            }
            return {
              ok: true,
              status: 200,
              json: async () => ({
                syncedLyrics: "[00:02.00] 503 retry success",
              }),
            };
          }
        );

        try {
          const fetchPromise = controller.getLrclibLyrics("Artist 503", "Track 503");
          await new Promise((resolve) => setImmediate(resolve));
          clock.tick(3500);

          const lyrics = await fetchPromise;
          assert.strictEqual(fetchCallCount, 2);
          assert.strictEqual(lyrics.length, 1);
          assert.strictEqual(lyrics[0].time, 2);
          assert.strictEqual(lyrics[0].text, "503 retry success");
        } finally {
          globalThis.fetch = originalFetch;
        }
      });

      it("catches error and returns null when HTTP 503 persists after retry", async (context) => {
        const clock = context.mock.timers;
        clock.enable({ apis: ["setTimeout"] });
        const controller = new LyricsController(mockHost);
        const originalFetch = globalThis.fetch;
        const originalWarn = console.warn;
        console.warn = () => {};
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            return {
              ok: false,
              status: 503,
              headers: new Headers({ "Retry-After": "1" }),
            };
          }
        );

        try {
          const fetchPromise = controller.getLrclibLyrics(
            "Artist 503 Persist",
            "Track 503 Persist"
          );
          await new Promise((resolve) => setImmediate(resolve));
          clock.tick(3500);

          const lyrics = await fetchPromise;
          assert.strictEqual(fetchCallCount, 2);
          assert.strictEqual(lyrics, null);
        } finally {
          console.warn = originalWarn;
          globalThis.fetch = originalFetch;
        }
      });

      it("retries on HTTP 429 rate limit with backoff and succeeds on subsequent 200 response", async (context) => {
        const clock = context.mock.timers;
        clock.enable({ apis: ["setTimeout"] });
        const controller = new LyricsController(mockHost);
        const originalFetch = globalThis.fetch;
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            if (fetchCallCount === 1) {
              return {
                ok: false,
                status: 429,
                headers: { "Retry-After": "2" },
              };
            }
            return {
              ok: true,
              status: 200,
              json: async () => ({
                plainLyrics: "Plain text after 429 rate limit",
              }),
            };
          }
        );

        try {
          const fetchPromise = controller.getLrclibLyrics("Artist 429", "Track 429");
          await new Promise((resolve) => setImmediate(resolve));
          clock.tick(3500);

          const lyrics = await fetchPromise;
          assert.strictEqual(fetchCallCount, 2);
          assert.strictEqual(lyrics.length, 1);
          assert.strictEqual(lyrics[0].text, "Plain text after 429 rate limit");
        } finally {
          globalThis.fetch = originalFetch;
        }
      });

      it("aborts retry and returns empty array when fetchToken changes during backoff delay", async (context) => {
        const clock = context.mock.timers;
        clock.enable({ apis: ["setTimeout"] });
        const controller = new LyricsController(mockHost);
        const originalFetch = globalThis.fetch;
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            return {
              ok: false,
              status: 503,
              headers: { "Retry-After": "1" },
            };
          }
        );

        try {
          const token1 = Symbol("initialToken");
          controller.currentFetchToken = token1;

          const fetchPromise = controller.getLrclibLyrics(
            "Artist Abort",
            "Track Abort",
            "",
            null,
            token1
          );

          await new Promise((resolve) => setImmediate(resolve));

          // Invalidate token while waiting in backoff setTimeout
          controller.currentFetchToken = Symbol("newToken");

          clock.tick(3500);

          const lyrics = await fetchPromise;
          assert.strictEqual(fetchCallCount, 1);
          assert.deepStrictEqual(lyrics, []);
        } finally {
          globalThis.fetch = originalFetch;
        }
      });
    });

    describe("Shared lyrics cache & negative caching", () => {
      beforeEach(() => {
        clearSharedLyricsCacheForTests();
        clearInFlightLrclibRequestsForTests();
      });

      afterEach(() => {
        clearSharedLyricsCacheForTests();
        clearInFlightLrclibRequestsForTests();
      });

      it("shares completed lyrics cache between multiple controller instances", async () => {
        const originalFetch = globalThis.fetch;
        let fetchCallCount = 0;

        const mockLrcResponse = {
          id: 999,
          trackName: "Bohemian Rhapsody",
          artistName: "Queen",
          syncedLyrics: "[00:02.00] Mama, just killed a man\n[00:05.00] Put a gun against his head",
        };

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            return {
              ok: true,
              status: 200,
              json: async () => mockLrcResponse,
            };
          }
        );

        try {
          const c1 = new LyricsController(/** @type {any} */ (mockHost));
          c1.active = true;
          mockHost._lyricsActive = true;

          const mockHost2 = /** @type {any} */ ({
            ...mockHost,
            _massLyrics: [],
            _lyricsActive: true,
            requestUpdate: mock.fn(),
          });
          const c2 = new LyricsController(/** @type {any} */ (mockHost2));
          c2.active = true;

          await c1.fetchLyrics();

          assert.strictEqual(fetchCallCount, 1);
          assert.strictEqual(c1.lyrics.length, 2);
          assert.strictEqual(c1.lyrics[0].text, "Mama, just killed a man");

          await c2.fetchLyrics();

          assert.strictEqual(
            fetchCallCount,
            1,
            "fetch must not be called again when lyrics are cached in shared cache"
          );
          assert.deepStrictEqual(c2.lyrics, c1.lyrics);
          assert.deepStrictEqual(mockHost2._massLyrics, c1.lyrics);
          assert.strictEqual(mockHost2.requestUpdate.mock.callCount(), 1);
        } finally {
          globalThis.fetch = originalFetch;
        }
      });

      it("negatively caches when no lyrics are found and skips subsequent fetches", async () => {
        const originalFetch = globalThis.fetch;
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            return {
              ok: false,
              status: 404,
            };
          }
        );

        try {
          const c1 = new LyricsController(/** @type {any} */ (mockHost));
          c1.active = true;
          mockHost._lyricsActive = true;

          const mockHost2 = /** @type {any} */ ({
            ...mockHost,
            _massLyrics: [],
            _lyricsActive: true,
            requestUpdate: mock.fn(),
          });
          const c2 = new LyricsController(/** @type {any} */ (mockHost2));
          c2.active = true;

          await c1.fetchLyrics();

          const callsAfterFirstFetch = fetchCallCount;
          assert.ok(callsAfterFirstFetch > 0, "Network fetch was performed initially");
          assert.deepStrictEqual(c1.lyrics, []);
          assert.deepStrictEqual(mockHost._massLyrics, []);
          assert.strictEqual(c1.error, false);

          // Second fetch from distinct instance c2 for the same track metadata
          await c2.fetchLyrics();

          assert.strictEqual(
            fetchCallCount,
            callsAfterFirstFetch,
            "Subsequent fetch for missing lyrics should hit negative cache and not trigger network requests"
          );
          assert.deepStrictEqual(c2.lyrics, []);
          assert.deepStrictEqual(mockHost2._massLyrics, []);
        } finally {
          globalThis.fetch = originalFetch;
        }
      });

      it("clears shared lyrics cache using clearSharedLyricsCacheForTests()", () => {
        const controller = new LyricsController(/** @type {any} */ (mockHost));
        assert.strictEqual(sharedLyricsCache.size, 0);

        sharedLyricsCache.set("key_1", [{ time: 0, text: "Line 1" }]);
        sharedLyricsCache.set("key_2", []);
        assert.strictEqual(sharedLyricsCache.size, 2);
        assert.strictEqual(controller.cache.size, 2);

        clearSharedLyricsCacheForTests();

        assert.strictEqual(sharedLyricsCache.size, 0);
        assert.strictEqual(controller.cache.size, 0);
      });

      it("supports custom cache instance injection isolated from sharedLyricsCache", () => {
        const customCache = new Map();
        const customController = new LyricsController(/** @type {any} */ (mockHost), customCache);

        assert.strictEqual(customController.cache, customCache);
        assert.notStrictEqual(customController.cache, sharedLyricsCache);

        customController.cache.set("custom_key", [{ time: 10, text: "Custom Line" }]);
        assert.strictEqual(customCache.size, 1);
        assert.strictEqual(sharedLyricsCache.size, 0);
      });

      it("does not abort or poison shared cache for a second waiter when the first waiter cancels mid-flight", async (context) => {
        const clock = context.mock.timers;
        clock.enable({ apis: ["setTimeout"] });
        const originalFetch = globalThis.fetch;
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            if (fetchCallCount === 1) {
              return {
                ok: false,
                status: 503,
                headers: new Headers({ "Retry-After": "1" }),
              };
            }
            return {
              ok: true,
              status: 200,
              json: async () => ({
                syncedLyrics: "[00:01.00] Shared survivor line",
              }),
            };
          }
        );

        try {
          const c1 = new LyricsController(/** @type {any} */ (mockHost));
          c1.active = true;
          mockHost._lyricsActive = true;

          const mockHost2 = /** @type {any} */ ({
            ...mockHost,
            _massLyrics: [],
            _lyricsActive: true,
            requestUpdate: mock.fn(),
          });
          const c2 = new LyricsController(/** @type {any} */ (mockHost2));
          c2.active = true;

          const p1 = c1.fetchLyrics();
          const p2 = c2.fetchLyrics();

          await new Promise((resolve) => setImmediate(resolve));

          // First controller switches tracks / disconnects while backoff is pending
          c1.currentFetchToken = Symbol("cancelledToken");

          clock.tick(3500);
          await Promise.all([p1, p2]);

          assert.strictEqual(fetchCallCount, 2);
          assert.strictEqual(c2.lyrics.length, 1);
          assert.strictEqual(c2.lyrics[0].text, "Shared survivor line");
          const cacheKey = "spotify://track/123:Queen:Bohemian Rhapsody";
          assert.strictEqual(sharedLyricsCache.get(cacheKey)?.[0]?.text, "Shared survivor line");
        } finally {
          globalThis.fetch = originalFetch;
        }
      });

      it("sets error=true and does not cache [] on persistent 503 so subsequent fetchLyrics() retries and succeeds", async (context) => {
        const clock = context.mock.timers;
        clock.enable({ apis: ["setTimeout"] });
        const originalFetch = globalThis.fetch;
        const originalWarn = console.warn;
        console.warn = () => {};
        let fetchCallCount = 0;

        globalThis.fetch = /** @type {any} */ (
          async () => {
            fetchCallCount++;
            if (fetchCallCount <= 2) {
              return {
                ok: false,
                status: 503,
                headers: new Headers({ "Retry-After": "1" }),
              };
            }
            return {
              ok: true,
              status: 200,
              json: async () => ({
                syncedLyrics: "[00:03.00] Recovered after outage",
              }),
            };
          }
        );

        try {
          const controller = new LyricsController(/** @type {any} */ (mockHost));
          controller.active = true;
          mockHost._lyricsActive = true;

          const p1 = controller.fetchLyrics();
          await new Promise((resolve) => setImmediate(resolve));
          clock.tick(3500);
          await p1;

          assert.strictEqual(fetchCallCount, 2);
          assert.strictEqual(controller.error, true);
          assert.strictEqual(mockHost._lyricsError, true);
          assert.strictEqual(sharedLyricsCache.size, 0);

          const p2 = controller.fetchLyrics();
          await new Promise((resolve) => setImmediate(resolve));
          await p2;

          assert.strictEqual(fetchCallCount, 3);
          assert.strictEqual(controller.error, false);
          assert.strictEqual(mockHost._lyricsError, false);
          assert.strictEqual(controller.lyrics.length, 1);
          assert.strictEqual(controller.lyrics[0].text, "Recovered after outage");
        } finally {
          console.warn = originalWarn;
          globalThis.fetch = originalFetch;
        }
      });
    });

    describe("getMassLyrics URI & disable_mass_queue guards", () => {
      it("does not call mass_queue.send_command for AirPlay apple-device://, HTTPS, or media-source:// URIs", async () => {
        const wsCalls = /** @type {any[]} */ ([]);
        const isMassQueueSpy = mock.fn(async () => true);
        mockHost.hass = {
          user: { is_admin: true },
          services: { mass_queue: {} },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              return {};
            },
          },
        };
        mockHost._isMassQueueIntegrationAvailable = isMassQueueSpy;
        mockHost.config = { lyrics_source: "mass" };

        const controller = new LyricsController(/** @type {any} */ (mockHost));
        const token = Symbol("token");
        controller.currentFetchToken = token;

        for (const badUri of [
          "apple-device://ap4a6d5fd3ac22/KLdaMIAXo:200:32fMnPyoJ",
          "https://stream.example.com/a.mp3",
          "media-source://tts/cloud",
        ]) {
          const result = await controller.getMassLyrics(
            /** @type {any} */ ({ attributes: { media_content_id: badUri } }),
            token
          );
          assert.deepStrictEqual(result, []);
        }

        assert.strictEqual(isMassQueueSpy.mock.callCount(), 0);
        assert.strictEqual(wsCalls.length, 0);
      });

      it("does not call mass_queue.send_command when disable_mass_queue is true", async () => {
        const wsCalls = /** @type {any[]} */ ([]);
        const isMassQueueSpy = mock.fn(async () => true);
        mockHost.hass = {
          user: { is_admin: true },
          services: { mass_queue: {} },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              return {};
            },
          },
        };
        mockHost._isMassQueueIntegrationAvailable = isMassQueueSpy;
        mockHost.config = { lyrics_source: "mass", disable_mass_queue: true };

        const controller = new LyricsController(/** @type {any} */ (mockHost));
        const token = Symbol("token");
        controller.currentFetchToken = token;

        const result = await controller.getMassLyrics(
          /** @type {any} */ ({ attributes: { media_content_id: "library://track/28560" } }),
          token
        );

        assert.deepStrictEqual(result, []);
        assert.strictEqual(isMassQueueSpy.mock.callCount(), 0);
        assert.strictEqual(wsCalls.length, 0);
      });

      it("sends music/item_by_uri and metadata/get_track_lyrics and parses lyrics for valid MA URI", async () => {
        const { getMassQueueConfigEntryId } = await import("../src/search-sheet.js");
        let fakeNow = Date.now() + 120_000;
        const dateMock = mock.method(Date, "now", () => fakeNow);
        await getMassQueueConfigEntryId({ services: {} });

        const wsCalls = /** @type {any[]} */ ([]);
        mockHost.hass = {
          user: { is_admin: true },
          services: { mass_queue: {} },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_lyrics_test" }];
              }
              if (msg.type === "call_service" && msg.service === "send_command") {
                if (msg.service_data?.command === "music/item_by_uri") {
                  return { response: { item_id: "28560", uri: "library://track/28560" } };
                }
                if (msg.service_data?.command === "metadata/get_track_lyrics") {
                  return { response: ["", "[00:01.00] First MA lyric line"] };
                }
              }
              return {};
            },
          },
        };
        mockHost._isMassQueueIntegrationAvailable = async () => true;
        mockHost.config = { lyrics_source: "mass" };
        mockHost.currentEntityId = "media_player.ma_bedroom";

        try {
          const controller = new LyricsController(/** @type {any} */ (mockHost));
          const token = Symbol("token");
          controller.currentFetchToken = token;

          const result = await controller.getMassLyrics(
            /** @type {any} */ ({ attributes: { media_content_id: "library://track/28560" } }),
            token
          );

          assert.strictEqual(result?.length, 1);
          assert.strictEqual(result?.[0]?.text, "First MA lyric line");
          const commands = wsCalls
            .filter((c) => c.type === "call_service" && c.service === "send_command")
            .map((c) => c.service_data?.command);
          assert.deepStrictEqual(commands, ["music/item_by_uri", "metadata/get_track_lyrics"]);
        } finally {
          fakeNow += 60_000;
          await getMassQueueConfigEntryId({ services: {} });
          dateMock.mock.restore();
        }
      });

      it("unwraps mass_queue v1.0.0 { response: { result: ... } } payloads in getMassLyrics", async () => {
        const { getMassQueueConfigEntryId } = await import("../src/search-sheet.js");
        let fakeNow = Date.now() + 240_000;
        const dateMock = mock.method(Date, "now", () => fakeNow);
        await getMassQueueConfigEntryId({ services: {} });

        const wsCalls = /** @type {any[]} */ ([]);
        mockHost.hass = {
          user: { is_admin: true },
          services: { mass_queue: {} },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_v1_lyrics" }];
              }
              if (msg.type === "call_service" && msg.service === "send_command") {
                if (msg.service_data?.command === "music/item_by_uri") {
                  return {
                    response: { result: { item_id: "28561", uri: "library://track/28561" } },
                  };
                }
                if (msg.service_data?.command === "metadata/get_track_lyrics") {
                  return { response: { result: ["", "[00:02.00] v1.0.0 MA lyric line"] } };
                }
              }
              return {};
            },
          },
        };
        mockHost._isMassQueueIntegrationAvailable = async () => true;
        mockHost.config = { lyrics_source: "mass" };
        mockHost.currentEntityId = "media_player.ma_bedroom";

        try {
          const controller = new LyricsController(/** @type {any} */ (mockHost));
          const token = Symbol("token_v1");
          controller.currentFetchToken = token;

          const result = await controller.getMassLyrics(
            /** @type {any} */ ({ attributes: { media_content_id: "library://track/28561" } }),
            token
          );

          assert.strictEqual(result?.length, 1);
          assert.strictEqual(result?.[0]?.text, "v1.0.0 MA lyric line");
          const lyricsCall = wsCalls.find(
            (c) =>
              c.type === "call_service" && c.service_data?.command === "metadata/get_track_lyrics"
          );
          assert.deepStrictEqual(lyricsCall?.service_data?.data?.track, {
            item_id: "28561",
            uri: "library://track/28561",
          });
        } finally {
          fakeNow += 60_000;
          await getMassQueueConfigEntryId({ services: {} });
          dateMock.mock.restore();
        }
      });

      it("prefers mass_queue.get_track_lyrics (v1.1.0+) with lyrics_type='all' and forwards username when supported", async () => {
        const { getMassQueueConfigEntryId } = await import("../src/search-sheet.js");
        let fakeNow = Date.now() + 360_000;
        const dateMock = mock.method(Date, "now", () => fakeNow);
        await getMassQueueConfigEntryId({ services: {} });

        const wsCalls = /** @type {any[]} */ ([]);
        mockHost.hass = {
          user: { is_admin: true },
          services: {
            mass_queue: {
              get_track_lyrics: {
                fields: {
                  config_entry_id: {},
                  uri: {},
                  lyrics_type: {},
                  username: {},
                },
              },
            },
          },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_v110" }];
              }
              if (msg.type === "call_service" && msg.service === "get_track_lyrics") {
                return {
                  response: {
                    lyrics: "Plain line 1\nPlain line 2",
                    lrc_lyrics: "[00:05.50] Synced v1.1.0 line",
                    parsed_lrc_lyrics: { 5.5: "Synced v1.1.0 line" },
                  },
                };
              }
              return {};
            },
          },
        };
        mockHost._isMassQueueIntegrationAvailable = async () => true;
        mockHost._resolveMusicAssistantUsername = async () => "alice";
        mockHost.config = { lyrics_source: "mass" };
        mockHost.currentEntityId = "media_player.ma_bedroom";

        try {
          const controller = new LyricsController(/** @type {any} */ (mockHost));
          const token = Symbol("token_v110");
          controller.currentFetchToken = token;

          const result = await controller.getMassLyrics(
            /** @type {any} */ ({ attributes: { media_content_id: "library://track/999" } }),
            token
          );

          assert.strictEqual(result?.length, 1);
          assert.strictEqual(result?.[0]?.text, "Synced v1.1.0 line");
          assert.strictEqual(result?.[0]?.time, 5.5);
          const serviceCalls = wsCalls.filter((c) => c.type === "call_service");
          assert.strictEqual(serviceCalls.length, 1);
          assert.strictEqual(serviceCalls[0].service, "get_track_lyrics");
          assert.deepStrictEqual(serviceCalls[0].service_data, {
            config_entry_id: "mq_entry_v110",
            uri: "library://track/999",
            lyrics_type: "all",
            username: "alice",
          });
        } finally {
          fakeNow += 60_000;
          await getMassQueueConfigEntryId({ services: {} });
          dateMock.mock.restore();
        }
      });

      it("falls back to plain lyrics when mass_queue.get_track_lyrics has no lrc_lyrics and returns [] when empty", async () => {
        const { getMassQueueConfigEntryId } = await import("../src/search-sheet.js");
        let fakeNow = Date.now() + 480_000;
        const dateMock = mock.method(Date, "now", () => fakeNow);
        await getMassQueueConfigEntryId({ services: {} });

        let nextResponse = /** @type {any} */ ({
          response: { lyrics: "Plain lyric line", lrc_lyrics: "   \n  ", parsed_lrc_lyrics: null },
        });
        const wsCalls = /** @type {any[]} */ ([]);
        mockHost.hass = {
          user: { is_admin: true },
          services: { mass_queue: { get_track_lyrics: { fields: {} } } },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_v110_plain" }];
              }
              if (msg.type === "call_service" && msg.service === "get_track_lyrics") {
                return nextResponse;
              }
              return {};
            },
          },
        };
        mockHost._isMassQueueIntegrationAvailable = async () => true;
        mockHost.config = { lyrics_source: "mass" };
        mockHost.currentEntityId = "media_player.ma_bedroom";

        try {
          const controller = new LyricsController(/** @type {any} */ (mockHost));
          const token1 = Symbol("token_plain");
          controller.currentFetchToken = token1;
          const plainRes = await controller.getMassLyrics(
            /** @type {any} */ ({ attributes: { media_content_id: "library://track/1001" } }),
            token1
          );
          assert.strictEqual(plainRes?.length, 1);
          assert.strictEqual(plainRes?.[0]?.text, "Plain lyric line");
          assert.strictEqual(plainRes?.[0]?.time, null);

          nextResponse = { response: { lyrics: null, lrc_lyrics: null, parsed_lrc_lyrics: null } };
          const token2 = Symbol("token_empty");
          controller.currentFetchToken = token2;
          const emptyRes = await controller.getMassLyrics(
            /** @type {any} */ ({ attributes: { media_content_id: "library://track/1002" } }),
            token2
          );
          assert.deepStrictEqual(emptyRes, []);
          // Must not fall back to send_command when get_track_lyrics succeeded with empty lyrics
          assert.strictEqual(
            wsCalls.filter((c) => c.type === "call_service" && c.service === "send_command").length,
            0
          );
        } finally {
          fakeNow += 60_000;
          await getMassQueueConfigEntryId({ services: {} });
          dateMock.mock.restore();
        }
      });

      it("falls back to legacy send_command flow if mass_queue.get_track_lyrics throws", async () => {
        const { getMassQueueConfigEntryId } = await import("../src/search-sheet.js");
        let fakeNow = Date.now() + 600_000;
        const dateMock = mock.method(Date, "now", () => fakeNow);
        await getMassQueueConfigEntryId({ services: {} });

        const wsCalls = /** @type {any[]} */ ([]);
        mockHost.hass = {
          user: { is_admin: true },
          services: { mass_queue: { get_track_lyrics: { fields: {} } } },
          connection: {
            sendMessagePromise: async (/** @type {any} */ msg) => {
              wsCalls.push(msg);
              if (msg.type === "config_entries/get" && msg.domain === "mass_queue") {
                return [{ entry_id: "mq_entry_v110_fallback" }];
              }
              if (msg.type === "call_service" && msg.service === "get_track_lyrics") {
                throw new Error("Service validation failed");
              }
              if (msg.type === "call_service" && msg.service === "send_command") {
                if (msg.service_data?.command === "music/item_by_uri") {
                  return { response: { result: { item_id: "1003", uri: "library://track/1003" } } };
                }
                if (msg.service_data?.command === "metadata/get_track_lyrics") {
                  return { response: { result: ["", "[00:03.00] Fallback lyric line"] } };
                }
              }
              return {};
            },
          },
        };
        mockHost._isMassQueueIntegrationAvailable = async () => true;
        mockHost.config = { lyrics_source: "mass" };
        mockHost.currentEntityId = "media_player.ma_bedroom";

        try {
          const controller = new LyricsController(/** @type {any} */ (mockHost));
          const token = Symbol("token_fallback");
          controller.currentFetchToken = token;

          const result = await controller.getMassLyrics(
            /** @type {any} */ ({ attributes: { media_content_id: "library://track/1003" } }),
            token
          );

          assert.strictEqual(result?.length, 1);
          assert.strictEqual(result?.[0]?.text, "Fallback lyric line");
          const servicesCalled = wsCalls
            .filter((c) => c.type === "call_service")
            .map((c) => c.service);
          assert.deepStrictEqual(servicesCalled, [
            "get_track_lyrics",
            "send_command",
            "send_command",
          ]);
        } finally {
          fakeNow += 60_000;
          await getMassQueueConfigEntryId({ services: {} });
          dateMock.mock.restore();
        }
      });
    });
  });
});
