import { describe, it, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";

// Setup mock browser globals before importing Lit component
const g = /** @type {any} */ (globalThis);
g.window = globalThis;
/** @type {EventTarget} */
let windowEventTarget = new EventTarget();

g.window.addEventListener = (
  /** @type {string} */ type,
  /** @type {EventListenerOrEventListenerObject} */ listener,
  /** @type {boolean | AddEventListenerOptions} */ options
) => windowEventTarget.addEventListener(type, listener, options);

g.window.removeEventListener = (
  /** @type {string} */ type,
  /** @type {EventListenerOrEventListenerObject} */ listener,
  /** @type {boolean | EventListenerOptions} */ options
) => windowEventTarget.removeEventListener(type, listener, options);

g.window.dispatchEvent = (/** @type {Event} */ event) => windowEventTarget.dispatchEvent(event);

if (!g.customElements) {
  g.customElements = { define() {} };
}
if (!g.HTMLElement) {
  class MockHTMLElement {
    constructor() {
      /** @type {Map<string, string>} */
      this._mockAttrs = new Map();
    }
    attachShadow() {
      return {};
    }
    dispatchEvent(_event) {
      return true;
    }
    /**
     * @param {string} name
     * @param {any} value
     */
    setAttribute(name, value) {
      this._mockAttrs.set(name, String(value));
    }
    /**
     * @param {string} name
     */
    getAttribute(name) {
      return this._mockAttrs.get(name) ?? null;
    }
    /**
     * @param {string} name
     */
    hasAttribute(name) {
      return this._mockAttrs.has(name);
    }
    /**
     * @param {string} name
     */
    removeAttribute(name) {
      this._mockAttrs.delete(name);
    }
    get renderRoot() {
      return {
        querySelector: () => null,
        querySelectorAll: () => [],
      };
    }
  }
  g.HTMLElement = MockHTMLElement;
}
if (!g.HTMLElement.prototype.dispatchEvent) {
  g.HTMLElement.prototype.dispatchEvent = function (_event) {
    return true;
  };
}
if (!g.HTMLElement.prototype.setAttribute) {
  g.HTMLElement.prototype.setAttribute = function (name, value) {
    if (!this._mockAttrs) this._mockAttrs = new Map();
    this._mockAttrs.set(name, String(value));
  };
  g.HTMLElement.prototype.getAttribute = function (name) {
    return this._mockAttrs?.get(name) ?? null;
  };
  g.HTMLElement.prototype.hasAttribute = function (name) {
    return Boolean(this._mockAttrs?.has(name));
  };
  g.HTMLElement.prototype.removeAttribute = function (name) {
    this._mockAttrs?.delete(name);
  };
}
if (!Object.getOwnPropertyDescriptor(g.HTMLElement.prototype, "renderRoot")) {
  Object.defineProperty(g.HTMLElement.prototype, "renderRoot", {
    get() {
      return {
        querySelector: () => null,
        querySelectorAll: () => [],
      };
    },
    configurable: true,
  });
}
g.__VERSION__ = "1.0.0-test";

const { YetAnotherMediaPlayerCard, _resetKioskSatelliteCacheForTests } =
  await import("../src/yet-another-media-player.js");
const { IdleController } = await import("../src/controllers/idle-controller.js");
const {
  normalizeCardType,
  normalizeDualPaneMainWidth,
  isOverlayCardType,
  isPlayerCardType,
  getDualPaneHiddenMenuOptions,
  resolveDualPaneConfig,
  buildSecondaryPaneConfig,
} = await import("../src/config-schema.js");

/**
 * Creates a mock Home Assistant instance for dual pane testing.
 * @param {Record<string, any>} [customStates]
 * @returns {any}
 */
function createMockHass(customStates = {}) {
  return {
    states: {
      "media_player.living_room": {
        entity_id: "media_player.living_room",
        state: "idle",
        attributes: { friendly_name: "Living Room", supported_features: 0 },
      },
      "media_player.kitchen": {
        entity_id: "media_player.kitchen",
        state: "idle",
        attributes: { friendly_name: "Kitchen", supported_features: 0 },
      },
      "media_player.patio": {
        entity_id: "media_player.patio",
        state: "idle",
        attributes: { friendly_name: "Patio", supported_features: 0 },
      },
      ...customStates,
    },
    callService: mock.fn(),
  };
}

describe("True Dual Pane Mode", () => {
  beforeEach(() => {
    windowEventTarget = new EventTarget();
    delete g.window.kioskSatellite;
    _resetKioskSatelliteCacheForTests();
  });

  afterEach(() => {
    delete g.window.kioskSatellite;
    _resetKioskSatelliteCacheForTests();
  });

  // =========================================================================
  // Group 1: normalizeCardType
  // =========================================================================
  describe("Group 1: normalizeCardType", () => {
    it("returns 'default' for non-string, empty, or whitespace-only inputs", () => {
      assert.equal(normalizeCardType(undefined), "default");
      assert.equal(normalizeCardType(null), "default");
      assert.equal(normalizeCardType(123), "default");
      assert.equal(normalizeCardType(true), "default");
      assert.equal(normalizeCardType(false), "default");
      assert.equal(normalizeCardType({}), "default");
      assert.equal(normalizeCardType([]), "default");
      assert.equal(normalizeCardType(""), "default");
      assert.equal(normalizeCardType("   "), "default");
      assert.equal(normalizeCardType("\t\n"), "default");
    });

    it("normalizes 'standard' and 'default' to 'default'", () => {
      assert.equal(normalizeCardType("standard"), "default");
      assert.equal(normalizeCardType("Standard"), "default");
      assert.equal(normalizeCardType("STANDARD"), "default");
      assert.equal(normalizeCardType("default"), "default");
      assert.equal(normalizeCardType("Default"), "default");
      assert.equal(normalizeCardType(" DEFAULT "), "default");
    });

    it("normalizes player and grouping aliases to 'group_players'", () => {
      const groupingAliases = [
        "players",
        "player",
        "group_players",
        "grouping",
        "dedicated_players",
        "dedicated_grouping",
        "group-players",
        "group players",
        "PLAYERS",
        " Group-Players ",
      ];
      for (const alias of groupingAliases) {
        assert.equal(
          normalizeCardType(alias),
          "group_players",
          `Expected '${alias}' to normalize to 'group_players'`
        );
      }
    });

    it("normalizes queue and up_next aliases to 'up_next'", () => {
      const upNextAliases = [
        "up_next",
        "queue",
        "transfer_queue",
        "dedicated_transfer_queue",
        "up-next",
        "up next",
        "transfer-queue",
        "QUEUE",
        " Up-Next ",
      ];
      for (const alias of upNextAliases) {
        assert.equal(
          normalizeCardType(alias),
          "up_next",
          `Expected '${alias}' to normalize to 'up_next'`
        );
      }
    });

    it("normalizes remote control aliases to 'remote_control'", () => {
      const remoteAliases = [
        "remote_control",
        "remote",
        "remote_controls",
        "remote-control",
        "remote control",
        "REMOTE",
        " Remote-Control ",
      ];
      for (const alias of remoteAliases) {
        assert.equal(
          normalizeCardType(alias),
          "remote_control",
          `Expected '${alias}' to normalize to 'remote_control'`
        );
      }
    });

    it("normalizes tiny aliases to 'tiny'", () => {
      const tinyAliases = [
        "tiny",
        "tiny_player",
        "tiny-player",
        "tiny player",
        "TINY",
        " Tiny-Player ",
      ];
      for (const alias of tinyAliases) {
        assert.equal(
          normalizeCardType(alias),
          "tiny",
          `Expected '${alias}' to normalize to 'tiny'`
        );
      }
    });

    it("normalizes search aliases to 'search'", () => {
      const searchAliases = [
        "search",
        "dedicated_search",
        "dedicated-search",
        "SEARCH",
        " Dedicated-Search ",
      ];
      for (const alias of searchAliases) {
        assert.equal(
          normalizeCardType(alias),
          "search",
          `Expected '${alias}' to normalize to 'search'`
        );
      }
    });

    it("passes through unrecognized custom card types with hyphen normalization", () => {
      assert.equal(normalizeCardType("custom_overlay"), "custom_overlay");
      assert.equal(normalizeCardType("custom-overlay-view"), "custom_overlay_view");
      assert.equal(normalizeCardType(" custom view "), "custom_view");
    });

    it("identifies overlay and player card types accurately", () => {
      assert.equal(isOverlayCardType("search"), true);
      assert.equal(isOverlayCardType("dedicated_search"), true);
      assert.equal(isOverlayCardType("players"), true);
      assert.equal(isOverlayCardType("up_next"), true);
      assert.equal(isOverlayCardType("remote_control"), true);
      assert.equal(isOverlayCardType("default"), false);
      assert.equal(isOverlayCardType("tiny"), false);

      assert.equal(isPlayerCardType("default"), true);
      assert.equal(isPlayerCardType("standard"), true);
      assert.equal(isPlayerCardType("tiny"), true);
      assert.equal(isPlayerCardType("tiny_player"), true);
      assert.equal(isPlayerCardType("search"), false);
      assert.equal(isPlayerCardType("group_players"), false);
    });

    it("maps companion card types to hidden menu options", () => {
      assert.deepEqual(getDualPaneHiddenMenuOptions("search"), ["search"]);
      assert.deepEqual(getDualPaneHiddenMenuOptions("dedicated_search"), ["search"]);
      assert.deepEqual(getDualPaneHiddenMenuOptions("group_players"), ["group_players"]);
      assert.deepEqual(getDualPaneHiddenMenuOptions("players"), ["group_players"]);
      assert.deepEqual(getDualPaneHiddenMenuOptions("remote_control"), ["remote_controls"]);
      assert.deepEqual(getDualPaneHiddenMenuOptions("up_next"), []);
      assert.deepEqual(getDualPaneHiddenMenuOptions("default"), []);
      assert.deepEqual(getDualPaneHiddenMenuOptions(null), []);
    });
  });

  // =========================================================================
  // Group 2: resolveDualPaneConfig
  // =========================================================================
  describe("Group 2: resolveDualPaneConfig", () => {
    describe("Disabled states", () => {
      it("returns disabled when config is undefined, empty, or dual_pane is false", () => {
        assert.deepEqual(resolveDualPaneConfig(), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({}), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: false }), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
      });

      it("returns disabled for string disabled values", () => {
        const disabledStrings = ["none", "off", "disabled", "false", "0", "no", " None ", " OFF "];
        for (const val of disabledStrings) {
          assert.deepEqual(
            resolveDualPaneConfig({ dual_pane: val }),
            { enabled: false, cardType: null, mainWidth: 50, overrides: {} },
            `Expected dual_pane: '${val}' to resolve as disabled`
          );
        }
      });

      it("returns disabled when object config specifies enabled: false", () => {
        assert.deepEqual(
          resolveDualPaneConfig({
            dual_pane: { enabled: false, card_type: "search" },
          }),
          { enabled: false, cardType: null, mainWidth: 50, overrides: {} }
        );
      });

      it("returns disabled when object config has an empty, null, or disabled card_type", () => {
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: { card_type: "" } }), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: { card_type: null } }), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: { card_type: false } }), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: { card_type: "none" } }), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: { card_type: "off" } }), {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
      });

      it("prioritizes explicit false or disabled strings over dual_pane_card_type", () => {
        assert.deepEqual(
          resolveDualPaneConfig({
            dual_pane: false,
            dual_pane_card_type: "search",
          }),
          { enabled: false, cardType: null, mainWidth: 50, overrides: {} }
        );
        assert.deepEqual(
          resolveDualPaneConfig({
            dual_pane: "off",
            dual_pane_card_type: "search",
          }),
          { enabled: false, cardType: null, mainWidth: 50, overrides: {} }
        );
      });
    });

    describe("Enabled formats", () => {
      it("resolves dual_pane string card types directly", () => {
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: "search" }), {
          enabled: true,
          cardType: "search",
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: "players" }), {
          enabled: true,
          cardType: "group_players",
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: "queue" }), {
          enabled: true,
          cardType: "up_next",
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: "remote" }), {
          enabled: true,
          cardType: "remote_control",
          mainWidth: 50,
          overrides: {},
        });
      });

      it("resolves dual_pane: true + dual_pane_card_type", () => {
        assert.deepEqual(
          resolveDualPaneConfig({
            dual_pane: true,
            dual_pane_card_type: "up_next",
          }),
          { enabled: true, cardType: "up_next", mainWidth: 50, overrides: {} }
        );
        assert.deepEqual(
          resolveDualPaneConfig({
            dual_pane: "true",
            dual_pane_card_type: "search",
          }),
          { enabled: true, cardType: "search", mainWidth: 50, overrides: {} }
        );
      });

      it("resolves standalone dual_pane_card_type when dual_pane is omitted or null", () => {
        assert.deepEqual(resolveDualPaneConfig({ dual_pane_card_type: "remote_control" }), {
          enabled: true,
          cardType: "remote_control",
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(
          resolveDualPaneConfig({
            dual_pane: null,
            dual_pane_card_type: "group_players",
          }),
          { enabled: true, cardType: "group_players", mainWidth: 50, overrides: {} }
        );
      });

      it("defaults cardType to 'default' when dual_pane is true but card_type is unspecified", () => {
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: true }), {
          enabled: true,
          cardType: "default",
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: "1" }), {
          enabled: true,
          cardType: "default",
          mainWidth: 50,
          overrides: {},
        });
        assert.deepEqual(resolveDualPaneConfig({ dual_pane: "yes" }), {
          enabled: true,
          cardType: "default",
          mainWidth: 50,
          overrides: {},
        });
      });
    });

    describe("Object configuration and overrides", () => {
      it("extracts cardType, preserves overrides, and strips reserved keys", () => {
        const input = {
          dual_pane: {
            card_type: "search",
            search_view: "list",
            hide_menu_player: false,
            enabled: true,
            card_id: "test-card-id",
            id: "test-id",
            type: "search",
            dual_pane: true,
            dual_pane_card_type: "up_next",
          },
        };
        const resolved = resolveDualPaneConfig(input);
        assert.equal(resolved.enabled, true);
        assert.equal(resolved.cardType, "search");
        const overrides = /** @type {Record<string, any>} */ (resolved.overrides);
        assert.deepEqual(overrides, {
          card_type: "search",
          search_view: "list",
          hide_menu_player: false,
        });
        assert.equal("enabled" in overrides, false);
        assert.equal("card_id" in overrides, false);
        assert.equal("id" in overrides, false);
        assert.equal("type" in overrides, false);
        assert.equal("dual_pane" in overrides, false);
        assert.equal("dual_pane_card_type" in overrides, false);
      });

      it("supports 'type' in object when 'card_type' is omitted", () => {
        const input = {
          dual_pane: {
            type: "queue",
            search_card_columns: 3,
          },
        };
        const resolved = resolveDualPaneConfig(input);
        assert.equal(resolved.enabled, true);
        assert.equal(resolved.cardType, "up_next");
        assert.deepEqual(resolved.overrides, {
          search_card_columns: 3,
        });
      });

      it("falls back to root dual_pane_card_type or 'default' when object enabled is true without card_type", () => {
        const withRootType = resolveDualPaneConfig({
          dual_pane: { enabled: true },
          dual_pane_card_type: "remote",
        });
        assert.equal(withRootType.enabled, true);
        assert.equal(withRootType.cardType, "remote_control");

        const withoutRootType = resolveDualPaneConfig({
          dual_pane: { enabled: true },
        });
        assert.equal(withoutRootType.enabled, true);
        assert.equal(withoutRootType.cardType, "default");
      });

      it("normalizes dual_pane_main_width and dual_pane.main_width while omitting width keys from overrides", () => {
        assert.equal(normalizeDualPaneMainWidth(undefined), 50);
        assert.equal(normalizeDualPaneMainWidth(null), 50);
        assert.equal(normalizeDualPaneMainWidth(""), 50);
        assert.equal(normalizeDualPaneMainWidth("invalid"), 50);
        assert.equal(normalizeDualPaneMainWidth(true), 50);
        assert.equal(normalizeDualPaneMainWidth(75), 75);
        assert.equal(normalizeDualPaneMainWidth("75%"), 75);
        assert.equal(normalizeDualPaneMainWidth(" 33.33% "), 33.33);
        assert.equal(normalizeDualPaneMainWidth(10), 20);
        assert.equal(normalizeDualPaneMainWidth(95), 80);

        const fromTopLevel = resolveDualPaneConfig({
          dual_pane: "search",
          dual_pane_main_width: 75,
        });
        assert.equal(fromTopLevel.mainWidth, 75);

        const fromObjectOverride = resolveDualPaneConfig({
          dual_pane: {
            card_type: "search",
            main_width: 65,
            dual_pane_main_width: 70,
          },
          dual_pane_main_width: 40,
        });
        assert.equal(fromObjectOverride.mainWidth, 65);
        assert.equal("main_width" in fromObjectOverride.overrides, false);
        assert.equal("dual_pane_main_width" in fromObjectOverride.overrides, false);
      });
    });
  });

  // =========================================================================
  // Group 3: buildSecondaryPaneConfig
  // =========================================================================
  describe("Group 3: buildSecondaryPaneConfig", () => {
    it("returns null when dual pane is disabled or cardType is null", () => {
      assert.equal(buildSecondaryPaneConfig({ dual_pane: false }), null);
      assert.equal(
        buildSecondaryPaneConfig({}, { enabled: false, cardType: null, overrides: {} }),
        null
      );
      assert.equal(
        buildSecondaryPaneConfig(
          { dual_pane: "search" },
          { enabled: false, cardType: "search", overrides: {} }
        ),
        null
      );
    });

    it("applies default secondary overrides for overlay card types", () => {
      const overlayTypes = ["search", "up_next", "group_players", "remote_control"];
      for (const cardType of overlayTypes) {
        const secondary = buildSecondaryPaneConfig({
          entities: ["media_player.kitchen"],
          dual_pane: cardType,
        });
        assert.ok(secondary, `Expected secondary config for ${cardType}`);
        assert.equal(secondary.card_type, cardType);
        assert.equal(secondary.hide_menu_player, true);
        assert.equal(secondary.disable_autofocus, true);
        assert.equal(secondary.always_collapsed, "standard");
        if (cardType === "search" || cardType === "up_next") {
          assert.equal(secondary.dismiss_search_on_play, false);
        }
      }
    });

    it("respects explicit user overrides for overlay card types", () => {
      const secondary = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: {
          card_type: "search",
          hide_menu_player: false,
          disable_autofocus: false,
          dismiss_search_on_play: true,
          always_collapsed: "mini",
        },
      });
      assert.ok(secondary);
      assert.equal(secondary.card_type, "search");
      assert.equal(secondary.hide_menu_player, false);
      assert.equal(secondary.disable_autofocus, false);
      assert.equal(secondary.dismiss_search_on_play, true);
      assert.equal(secondary.always_collapsed, "mini");
    });

    it("enforces always_collapsed: 'tiny' when secondary card type is tiny", () => {
      const secondary = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: "tiny",
      });
      assert.ok(secondary);
      assert.equal(secondary.card_type, "tiny");
      assert.equal(secondary.always_collapsed, "tiny");
    });

    it("resets primary's tiny collapsed mode back to standard on non-tiny secondary", () => {
      const secondary = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        always_collapsed: "tiny",
        dual_pane: "search",
      });
      assert.ok(secondary);
      assert.equal(secondary.always_collapsed, "standard");

      const secondaryDefault = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        always_collapsed: "tiny",
        dual_pane: true,
      });
      assert.ok(secondaryDefault);
      assert.equal(secondaryDefault.always_collapsed, "standard");
    });

    it("enforces non-recursion and security overrides on secondary config", () => {
      const secondary = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: "search",
        dual_pane_card_type: "search",
        dual_pane_main_width: 75,
        full_screen: true,
        lock_screen_controls: true,
        auto_add_playing_entities: true,
        card_id: "primary-card-123",
        id: "id-456",
        selected_entity: "media_player.kitchen",
      });
      assert.ok(secondary);
      assert.equal(secondary.dual_pane, false);
      assert.equal(secondary.dual_pane_card_type, "");
      assert.equal("dual_pane_main_width" in secondary, false);
      assert.equal(secondary.full_screen, false);
      assert.equal(secondary.lock_screen_controls, false);
      assert.equal(secondary.auto_add_playing_entities, false);
      assert.equal(secondary.card_id, undefined);
      assert.equal(secondary.id, undefined);
      assert.equal(secondary.selected_entity, undefined);
    });

    it("clears inherited actions for shared entities, filters sync actions when isolated, and honors overrides.actions", () => {
      const primaryActions = [
        { action: "sync_selected_entity", sync_entity_helper: "input_text.helper" },
        { action_type: "select_entity", sync_entity_helper: "input_text.helper2" },
        { action: "custom_service_call", service: "homeassistant.turn_on" },
      ];
      const secondaryShared = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: "search",
        actions: primaryActions,
      });
      assert.ok(secondaryShared);
      assert.deepEqual(secondaryShared.actions, []);

      // When entities are isolated, retain non-sync actions
      const secondaryIsolated = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: {
          card_type: "search",
          entities: ["media_player.patio"],
        },
        actions: primaryActions,
      });
      assert.ok(secondaryIsolated);
      assert.equal(secondaryIsolated.actions.length, 1);
      assert.equal(secondaryIsolated.actions[0].action, "custom_service_call");

      // When overrides.actions is explicitly specified, use overrides without filtering
      const explicitActions = [
        { action: "sync_selected_entity", sync_entity_helper: "input_text.custom" },
      ];
      const secondaryWithOverride = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: {
          card_type: "search",
          actions: explicitActions,
        },
      });
      assert.ok(secondaryWithOverride);
      assert.deepEqual(secondaryWithOverride.actions, explicitActions);
    });

    it("applies cross-pane deduplication defaults for shared entities and respects explicit overrides", () => {
      const secondary = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen", "media_player.living_room"],
        card_layout: "landscape",
        show_chip_row: "always",
        hide_menu_player: false,
        show_volume_overlay: true,
        always_show_lyrics: true,
        idle_screen: "search",
        dual_pane: "default",
      });
      assert.ok(secondary);
      assert.equal(secondary.card_layout, "standard");
      assert.equal(secondary.show_chip_row, "hidden");
      assert.equal(secondary.hide_menu_player, true);
      assert.equal(secondary.show_volume_overlay, false);
      assert.equal(secondary.always_show_lyrics, false);
      assert.equal(secondary.idle_screen, "default");

      // Explicit overrides win
      const overridden = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: {
          card_type: "default",
          card_layout: "landscape",
          show_chip_row: "in_menu",
          hide_menu_player: false,
          show_volume_overlay: true,
          always_show_lyrics: true,
          idle_screen: "search-next-up",
        },
      });
      assert.ok(overridden);
      assert.equal(overridden.card_layout, "landscape");
      assert.equal(overridden.show_chip_row, "in_menu");
      assert.equal(overridden.hide_menu_player, false);
      assert.equal(overridden.show_volume_overlay, true);
      assert.equal(overridden.always_show_lyrics, true);
      assert.equal(overridden.idle_screen, "search-next-up");
    });

    it("skips shared-entity deduplication defaults when entities are isolated", () => {
      const isolatedDefault = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        show_chip_row: "always",
        hide_menu_player: false,
        show_volume_overlay: true,
        always_show_lyrics: true,
        idle_screen: "search",
        dual_pane: {
          card_type: "default",
          entities: ["media_player.patio"],
        },
      });
      assert.ok(isolatedDefault);
      assert.equal(isolatedDefault.show_chip_row, "always");
      assert.equal(isolatedDefault.hide_menu_player, false);
      assert.equal(isolatedDefault.show_volume_overlay, true);
      assert.equal(isolatedDefault.always_show_lyrics, true);
      assert.equal(isolatedDefault.idle_screen, "search");
      assert.equal(isolatedDefault.card_layout, "standard");
    });

    it("enables ambient blurred_artwork and extend_artwork on shared overlay secondary panes unless overridden or isolated", () => {
      for (const overlayType of ["search", "up_next", "group_players", "remote_control"]) {
        const secondary = buildSecondaryPaneConfig({
          entities: ["media_player.kitchen"],
          blurred_artwork: false,
          extend_artwork: false,
          dual_pane: overlayType,
        });
        assert.ok(secondary);
        assert.equal(secondary.blurred_artwork, true);
        assert.equal(secondary.extend_artwork, true);
      }

      // Explicit false override wins
      const overridden = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        dual_pane: {
          card_type: "up_next",
          blurred_artwork: false,
          extend_artwork: false,
        },
      });
      assert.ok(overridden);
      assert.equal(overridden.blurred_artwork, false);
      assert.equal(overridden.extend_artwork, false);

      // Non-overlay secondary preserves primary values
      const playerSecondary = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        blurred_artwork: false,
        extend_artwork: false,
        dual_pane: "default",
      });
      assert.ok(playerSecondary);
      assert.equal(playerSecondary.blurred_artwork, false);
      assert.equal(playerSecondary.extend_artwork, false);

      // Isolated overlay preserves primary values
      const isolatedOverlay = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen"],
        blurred_artwork: false,
        extend_artwork: false,
        dual_pane: {
          card_type: "search",
          entities: ["media_player.patio"],
        },
      });
      assert.ok(isolatedOverlay);
      assert.equal(isolatedOverlay.blurred_artwork, false);
      assert.equal(isolatedOverlay.extend_artwork, false);
    });

    it("sets _dualPaneIsolatedEntities: true when overrides.entities is provided", () => {
      const secondary = buildSecondaryPaneConfig({
        entities: ["media_player.kitchen", "media_player.living_room"],
        selected_entity: "media_player.kitchen",
        dual_pane: {
          card_type: "search",
          entities: ["media_player.patio"],
          selected_entity: "media_player.patio",
        },
      });
      assert.ok(secondary);
      assert.equal(secondary._dualPaneIsolatedEntities, true);
      assert.deepEqual(secondary.entities, ["media_player.patio"]);
      assert.equal(secondary.selected_entity, "media_player.patio");
    });
  });

  // =========================================================================
  // Group 4: YetAnotherMediaPlayerCard Dual Pane Runtime
  // =========================================================================
  describe("Group 4: YetAnotherMediaPlayerCard Dual Pane Runtime", () => {
    /** @type {any} */
    let card;

    beforeEach(() => {
      card = new YetAnotherMediaPlayerCard();
      card._selectedIndex = 0;
      card.hass = createMockHass();
      card.config = {
        entities: ["media_player.living_room", "media_player.kitchen"],
      };
    });

    describe("Properties and initialization", () => {
      it("evaluates _isDualPaneSecondary cleanly", () => {
        assert.equal(card._isDualPaneSecondary, false);

        card.isDualPaneSecondary = true;
        assert.equal(card._isDualPaneSecondary, true);

        card.isDualPaneSecondary = false;
        card.setAttribute("dual-pane-secondary", "");
        assert.equal(card._isDualPaneSecondary, true);

        card.removeAttribute("dual-pane-secondary");
        assert.equal(card._isDualPaneSecondary, false);
      });

      it("evaluates _dualPaneResolved on primary vs secondary", () => {
        card.config = {
          ...card.config,
          dual_pane: "search",
        };
        assert.deepEqual(card._dualPaneResolved, {
          enabled: true,
          cardType: "search",
          mainWidth: 50,
          overrides: {},
        });
        assert.equal(card._isDualPaneEnabled, true);

        // On secondary instance, dual pane is always resolved as disabled
        card.isDualPaneSecondary = true;
        assert.deepEqual(card._dualPaneResolved, {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.equal(card._isDualPaneEnabled, false);
      });

      it("normalizes _cardType from explicit config and template presets", () => {
        card.config = { ...card.config, card_type: "tiny_player" };
        assert.equal(card._cardType, "tiny");

        card.config = { ...card.config, card_type: "players" };
        assert.equal(card._cardType, "group_players");

        card.config = { ...card.config, card_type: "queue" };
        assert.equal(card._cardType, "up_next");

        card.config = { ...card.config, card_type: "remote" };
        assert.equal(card._cardType, "remote_control");

        // When card_type is default or omitted, falls back to template presets
        card.config = { ...card.config, card_type: "default", template: "dedicated_search" };
        assert.equal(card._cardType, "search");

        card.config = { ...card.config, card_type: "standard", template: "tiny" };
        assert.equal(card._cardType, "tiny");

        card.config = { ...card.config, card_type: undefined, template: "dedicated_grouping" };
        assert.equal(card._cardType, "group_players");
      });
    });

    describe("Secondary non-recursion in setConfig", () => {
      it("strips dual_pane, dual_pane_card_type, and dual_pane_main_width when setConfig runs on a secondary card", () => {
        card.isDualPaneSecondary = true;
        card.setConfig({
          entities: ["media_player.kitchen"],
          dual_pane: "search",
          dual_pane_card_type: "search",
          dual_pane_main_width: 75,
        });
        assert.equal(card.config.dual_pane, false);
        assert.equal(card.config.dual_pane_card_type, "");
        assert.equal("dual_pane_main_width" in card.config, false);
      });
    });

    describe("willUpdate / updated on secondary", () => {
      it("ingests dualPaneConfig in willUpdate and updated", () => {
        card.isDualPaneSecondary = true;
        const newSecondaryConfig = {
          entities: ["media_player.patio"],
          card_type: "search",
          dual_pane: false,
        };
        card.dualPaneConfig = newSecondaryConfig;

        // Ingest in willUpdate
        card.willUpdate(new Map([["dualPaneConfig", null]]));
        assert.equal(card.config.card_type, "search");
        assert.deepEqual(card.entityIds, ["media_player.patio"]);

        // Ingest in updated
        const updatedConfig = {
          entities: ["media_player.patio", "media_player.kitchen"],
          card_type: "group_players",
          dual_pane: false,
        };
        card.dualPaneConfig = updatedConfig;
        card.updated(new Map([["dualPaneConfig", newSecondaryConfig]]));
        assert.equal(card.config.card_type, "group_players");
        assert.deepEqual(card.entityIds, ["media_player.patio", "media_player.kitchen"]);
      });

      it("syncs session, auto entities, pinned index, and clamps selectedIndex from host", () => {
        card.isDualPaneSecondary = true;
        card.config = {
          entities: ["media_player.living_room", "media_player.kitchen"],
        };
        card.dualPaneSessionEntities = ["media_player.patio"];
        card.dualPaneAutoEntities = ["media_player.kitchen"];
        card.dualPanePinnedIndex = 1;
        card.dualPaneSelectedIndex = 99; // Index greater than entity list size

        const changedProps = new Map(
          /** @type {Array<[string, any]>} */ ([
            ["dualPaneSessionEntities", []],
            ["dualPaneAutoEntities", []],
            ["dualPanePinnedIndex", null],
            ["dualPaneSelectedIndex", 0],
          ])
        );
        card.updated(changedProps);

        assert.deepEqual(card._sessionEntities, ["media_player.patio"]);
        assert.deepEqual(card._autoEntities, ["media_player.kitchen"]);
        assert.equal(card._pinnedIndex, 1);
        // Entity count is 3 (living_room, patio session, kitchen auto) -> max index is 2
        assert.equal(card._selectedIndex, card.entityIds.length - 1);
      });

      it("does not sync transient entities or selectedIndex when _dualPaneIsolatedEntities is true", () => {
        card.isDualPaneSecondary = true;
        card.config = {
          entities: ["media_player.living_room"],
          _dualPaneIsolatedEntities: true,
        };
        card._sessionEntities = ["media_player.isolated"];
        card._selectedIndex = 0;

        card.dualPaneSessionEntities = ["media_player.host_session"];
        card.dualPaneSelectedIndex = 1;

        card.updated(
          new Map(
            /** @type {Array<[string, any]>} */ ([
              ["dualPaneSessionEntities", []],
              ["dualPaneSelectedIndex", 0],
            ])
          )
        );

        assert.deepEqual(card._sessionEntities, ["media_player.isolated"]);
        assert.equal(card._selectedIndex, 0);
      });
    });

    describe("Side-effect guards on secondary", () => {
      it("_updateSelectedEntityHelper no-ops cleanly on secondary", () => {
        card.isDualPaneSecondary = true;
        card.config = {
          entities: ["media_player.living_room"],
          actions: [
            {
              action: "sync_selected_entity",
              sync_entity_helper: "input_text.current_player",
            },
          ],
        };
        card._lastSyncedActionValues = new Map();

        // Should return early and not invoke callService or update last synced map
        card._updateSelectedEntityHelper();
        assert.equal(card.hass.callService.mock.callCount(), 0);
        assert.equal(card._lastSyncedActionValues.size, 0);
      });

      it("_handleSelectEntityFromHelper no-ops cleanly on secondary", () => {
        card.isDualPaneSecondary = true;
        card.config = {
          entities: ["media_player.living_room", "media_player.kitchen"],
          actions: [
            {
              action: "select_entity",
              sync_entity_helper: "input_text.current_player",
            },
          ],
        };
        card.hass.states["input_text.current_player"] = {
          state: "media_player.kitchen",
        };
        card._selectedIndex = 0;

        card._handleSelectEntityFromHelper();
        assert.equal(card._selectedIndex, 0);
      });

      it("_discoverAutoEntities returns false cleanly on secondary", () => {
        card.isDualPaneSecondary = true;
        assert.equal(card._discoverAutoEntities(null), false);
      });

      it("disables media session lock-screen controls on secondary even when configured", () => {
        card.config = {
          entities: ["media_player.living_room"],
          lock_screen_controls: true,
        };
        // On primary, media session is enabled
        assert.equal(card._isMediaSessionEnabled, true);

        // On secondary, media session is strictly disabled
        card.isDualPaneSecondary = true;
        assert.equal(card._isMediaSessionEnabled, false);
      });
    });

    describe("Interactive delegation from secondary -> dualPaneHost", () => {
      /** @type {any} */
      let mockHost;

      beforeEach(() => {
        mockHost = {
          _onChipClick: mock.fn(),
          _addSessionEntity: mock.fn(),
          _removeSessionEntity: mock.fn(),
          _toggleFullScreen: mock.fn(),
          _enterFullScreen: mock.fn(),
          _exitFullScreen: mock.fn(),
        };
        card.isDualPaneSecondary = true;
        card.dualPaneHost = mockHost;
      });

      it("delegates _onChipClick, _addSessionEntity, _removeSessionEntity, and full screen to host when not isolated", () => {
        card.config = {
          entities: ["media_player.living_room", "media_player.kitchen"],
        };

        card._onChipClick(1);
        assert.equal(mockHost._onChipClick.mock.callCount(), 1);
        assert.equal(mockHost._onChipClick.mock.calls[0].arguments[0], 1);

        card._addSessionEntity("media_player.patio", true);
        assert.equal(mockHost._addSessionEntity.mock.callCount(), 1);
        assert.deepEqual(mockHost._addSessionEntity.mock.calls[0].arguments, [
          "media_player.patio",
          true,
        ]);

        card._removeSessionEntity("media_player.patio");
        assert.equal(mockHost._removeSessionEntity.mock.callCount(), 1);
        assert.equal(
          mockHost._removeSessionEntity.mock.calls[0].arguments[0],
          "media_player.patio"
        );

        card._toggleFullScreen();
        assert.equal(mockHost._toggleFullScreen.mock.callCount(), 1);
      });

      it("handles entity interactions locally on secondary when _dualPaneIsolatedEntities is true", () => {
        card.config = {
          entities: ["media_player.living_room", "media_player.kitchen"],
          _dualPaneIsolatedEntities: true,
        };

        card._onChipClick(1);
        assert.equal(mockHost._onChipClick.mock.callCount(), 0);
        assert.equal(card._selectedIndex, 1);

        card._addSessionEntity("media_player.patio", false);
        assert.equal(mockHost._addSessionEntity.mock.callCount(), 0);
        assert.ok(card._sessionEntities.includes("media_player.patio"));

        card._removeSessionEntity("media_player.patio");
        assert.equal(mockHost._removeSessionEntity.mock.callCount(), 0);
        assert.ok(!card._sessionEntities.includes("media_player.patio"));

        // Full screen still delegates to host as full screen is a dashboard layout action
        card._toggleFullScreen();
        assert.equal(mockHost._toggleFullScreen.mock.callCount(), 1);
      });
    });

    describe("_getCardHeightMetrics", () => {
      it("returns hasCustomCardHeight: false on secondary even when card_height is configured", () => {
        card.config = {
          entities: ["media_player.living_room"],
          card_height: 340,
        };
        // Primary honors card_height
        const primaryMetrics = card._getCardHeightMetrics();
        assert.equal(primaryMetrics.customCardHeight, 340);
        assert.equal(primaryMetrics.hasCustomCardHeight, true);

        // Secondary disables customCardHeight override
        card.isDualPaneSecondary = true;
        const secondaryMetrics = card._getCardHeightMetrics();
        assert.equal(secondaryMetrics.customCardHeight, 340);
        assert.equal(secondaryMetrics.hasCustomCardHeight, false);
      });

      it("disables customCardHeight when full screen is active on primary", () => {
        card.config = {
          entities: ["media_player.living_room"],
          card_height: 300,
        };
        card._fullScreenOverride = true;
        const metrics = card._getCardHeightMetrics();
        assert.equal(metrics.hasCustomCardHeight, false);
      });
    });

    describe("getGridOptions()", () => {
      it("returns standard 12 columns when dual pane is disabled", () => {
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: false,
        };

        // Standard expanded
        assert.deepEqual(card.getGridOptions(), { min_rows: 4, columns: 12 });

        // Standard collapsed
        card.config = { ...card.config, always_collapsed: "mini" };
        assert.deepEqual(card.getGridOptions(), { min_rows: 2, columns: 12 });

        // Tiny mode
        card.config = { ...card.config, card_type: "tiny", always_collapsed: "tiny" };
        assert.deepEqual(card.getGridOptions(), { min_rows: 1, columns: 12 });
      });

      it("doubles columns to 24 when dual pane is enabled", () => {
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "search",
        };

        // Standard expanded
        assert.deepEqual(card.getGridOptions(), { min_rows: 4, columns: 24 });

        // Standard collapsed
        card.config = { ...card.config, always_collapsed: "mini" };
        assert.deepEqual(card.getGridOptions(), { min_rows: 2, columns: 24 });

        // Tiny mode
        card.config = { ...card.config, card_type: "tiny", always_collapsed: "tiny" };
        assert.deepEqual(card.getGridOptions(), { min_rows: 1, columns: 24 });

        // Landscape mode caps at 24 columns
        card.config = {
          entities: ["media_player.living_room"],
          card_layout: "landscape",
          dual_pane: "search",
        };
        assert.deepEqual(card.getGridOptions(), { min_rows: 4, columns: 24 });
      });
    });

    describe("Cross-pane deduplication runtime", () => {
      it("resolves _dualPaneCompanionCardType symmetrically when shared and returns null when isolated", () => {
        card.setConfig({
          entities: ["media_player.living_room", "media_player.kitchen"],
          dual_pane: "search",
        });
        assert.equal(card._dualPaneCompanionCardType, "search");

        /** @type {any} */
        const secondary = new YetAnotherMediaPlayerCard();
        secondary.isDualPaneSecondary = true;
        secondary.dualPaneHost = card;
        secondary.setConfig(card._getSecondaryPaneConfig());
        assert.equal(secondary._dualPaneCompanionCardType, "default");

        // Isolated entities disable cross-pane companion deduplication
        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: {
            card_type: "search",
            entities: ["media_player.patio"],
          },
        });
        assert.equal(card._dualPaneCompanionCardType, null);

        /** @type {any} */
        const isolatedSecondary = new YetAnotherMediaPlayerCard();
        isolatedSecondary.isDualPaneSecondary = true;
        isolatedSecondary.dualPaneHost = card;
        isolatedSecondary.setConfig(card._getSecondaryPaneConfig());
        assert.equal(isolatedSecondary._dualPaneCompanionCardType, null);
      });

      it("auto-hides menu options duplicated by companion pane across primary and secondary", () => {
        card.setConfig({
          entities: ["media_player.living_room", "media_player.kitchen"],
          dual_pane: "search",
        });
        assert.equal(card._isMenuOptionHidden("search"), true);
        assert.equal(card._isMenuOptionHidden("group_players"), false);

        card.setConfig({
          entities: ["media_player.living_room", "media_player.kitchen"],
          dual_pane: "group_players",
        });
        assert.equal(card._isMenuOptionHidden("group_players"), true);
        assert.equal(card._isMenuOptionHidden("players"), true);
        assert.equal(card._isMenuOptionHidden("search"), false);

        card.setConfig({
          entities: ["media_player.living_room", "media_player.kitchen"],
          dual_pane: "remote_control",
        });
        assert.equal(card._isMenuOptionHidden("remote_controls"), true);

        // Isolated entities keep menu options visible
        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: {
            card_type: "search",
            entities: ["media_player.patio"],
          },
        });
        assert.equal(card._isMenuOptionHidden("search"), false);
      });

      it("suppresses primary chip row for group_players companion unless show_chip_row is always and shows active label", () => {
        card.setConfig({
          entities: ["media_player.living_room", "media_player.kitchen"],
          dual_pane: "group_players",
        });
        assert.equal(card._getEffectiveShowChipRow(), "hidden");
        const labelInfo = card._getBottomDynamicLabel({
          showChipsInMenu: false,
          activeChipName: "Living Room",
        });
        assert.deepEqual(labelInfo, { text: "Living Room", type: "entity" });

        // Explicit show_chip_row: always overrides suppression
        card.setConfig({
          entities: ["media_player.living_room", "media_player.kitchen"],
          show_chip_row: "always",
          dual_pane: "group_players",
        });
        assert.equal(card._getEffectiveShowChipRow(), "always");
      });

      it("suppresses primary menu player bar when primary is an overlay and companion is a player", () => {
        card.setConfig({
          entities: ["media_player.living_room"],
          card_type: "search",
          dual_pane: "default",
        });
        assert.equal(card._shouldSuppressMenuPlayerForDualPane, true);

        card.setConfig({
          entities: ["media_player.living_room"],
          card_type: "search",
          hide_menu_player: false,
          dual_pane: "tiny",
        });
        assert.equal(card._shouldSuppressMenuPlayerForDualPane, false);

        card.setConfig({
          entities: ["media_player.living_room"],
          card_type: "search",
          dual_pane: "up_next",
        });
        assert.equal(card._shouldSuppressMenuPlayerForDualPane, false);
      });

      it("suppresses redundant IdleController idle screens already shown in companion pane", () => {
        /** @type {any} */
        const mockHost = {
          _cardType: "default",
          _isTinyMode: false,
          _idleScreen: "search",
          _dualPaneCompanionCardType: "search",
          _showSearchSheetInOptions: mock.fn(),
        };
        const idleCtrl = new IdleController(mockHost);
        idleCtrl.applyIdleScreen();
        assert.equal(mockHost._showSearchSheetInOptions.mock.callCount(), 0);
        assert.equal(idleCtrl.idleScreenApplied, false);

        mockHost._idleScreen = "search-next-up";
        mockHost._dualPaneCompanionCardType = "up_next";
        idleCtrl.applyIdleScreen();
        assert.equal(mockHost._showSearchSheetInOptions.mock.callCount(), 0);

        mockHost._idleScreen = "search";
        mockHost._dualPaneCompanionCardType = "up_next";
        idleCtrl.applyIdleScreen();
        assert.equal(mockHost._showSearchSheetInOptions.mock.callCount(), 1);
      });

      it("keeps secondary up_next pane open in upcoming queue when playing a track", async () => {
        /** @type {any} */
        const secondary = new YetAnotherMediaPlayerCard();
        secondary.isDualPaneSecondary = true;
        secondary.hass = createMockHass({
          "media_player.living_room": {
            entity_id: "media_player.living_room",
            state: "playing",
            attributes: { friendly_name: "Living Room", supported_features: 0 },
          },
        });
        secondary.setConfig(
          buildSecondaryPaneConfig({
            entities: ["media_player.living_room"],
            dual_pane: "up_next",
          })
        );
        secondary._showEntityOptions = true;
        secondary._showSearchInSheet = true;
        secondary._upcomingFilterActive = true;
        secondary._searchController.performSearchPlayback = mock.fn(async () => true);

        await secondary._searchController.playMediaFromSearch({
          title: "Next Track",
          media_content_id: "library://track/1",
          media_content_type: "track",
          queue_item_id: "q-1",
        });

        assert.equal(secondary._showEntityOptions, true);
        assert.equal(secondary._showSearchInSheet, true);
        assert.equal(secondary._upcomingFilterActive, true);
      });

      it("restores upcoming filter when goBackInSearch empties hierarchy on up_next", () => {
        /** @type {any} */
        const secondary = new YetAnotherMediaPlayerCard();
        secondary.isDualPaneSecondary = true;
        secondary.hass = createMockHass();
        secondary.setConfig(
          buildSecondaryPaneConfig({
            entities: ["media_player.living_room"],
            dual_pane: "up_next",
          })
        );
        secondary._searchHierarchy = [{ type: "artist", name: "Artist", query: "", filter: "all" }];
        secondary._searchController.toggleUpcomingFilter = mock.fn();

        secondary._searchController.goBackInSearch();

        assert.equal(secondary._searchHierarchy.length, 0);
        assert.equal(secondary._searchController.toggleUpcomingFilter.mock.callCount(), 1);
        assert.deepEqual(secondary._searchController.toggleUpcomingFilter.mock.calls[0].arguments, [
          true,
        ]);
      });

      it("keeps up_next, search, and remote_control overlays open on _closeEntityOptions and _dismissWithAnimation", () => {
        for (const cardType of ["up_next", "search", "remote_control"]) {
          /** @type {any} */
          const pane = new YetAnotherMediaPlayerCard();
          pane.isDualPaneSecondary = true;
          pane.hass = createMockHass();
          pane.setConfig(
            buildSecondaryPaneConfig({
              entities: ["media_player.living_room"],
              dual_pane: cardType,
            })
          );
          pane._showEntityOptions = false;
          pane._showSearchInSheet = false;
          pane._showRemoteControl = false;
          pane._showGrouping = true;

          pane._closeEntityOptions();
          assert.equal(pane._showEntityOptions, true);
          assert.equal(pane._showGrouping, false);
          if (cardType === "remote_control") {
            assert.equal(pane._showRemoteControl, true);
            assert.equal(pane._showSearchInSheet, false);
          } else {
            assert.equal(pane._showSearchInSheet, true);
          }
          if (cardType === "up_next") {
            assert.equal(pane._upcomingFilterActive, true);
          }

          pane._showEntityOptions = false;
          pane._showSearchInSheet = false;
          pane._showRemoteControl = false;
          pane._dismissWithAnimation();
          assert.equal(pane._showEntityOptions, true);
          if (cardType === "remote_control") {
            assert.equal(pane._showRemoteControl, true);
          } else {
            assert.equal(pane._showSearchInSheet, true);
          }
          if (cardType === "up_next") {
            assert.equal(pane._upcomingFilterActive, true);
          }
        }
      });

      it("routes Now Playing artist/album searches to companion search pane and refreshes companion up_next queue", async () => {
        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: "search",
        });
        /** @type {any} */
        const mockSecondarySearch = {
          _searchArtistFromNowPlaying: mock.fn(async () => "routed-artist"),
          _searchAlbumFromNowPlaying: mock.fn(async () => "routed-album"),
        };
        card._getSecondaryPaneElement = () => mockSecondarySearch;

        assert.equal(await card._searchArtistFromNowPlaying(), "routed-artist");
        assert.equal(await card._searchAlbumFromNowPlaying(), "routed-album");
        assert.equal(mockSecondarySearch._searchArtistFromNowPlaying.mock.callCount(), 1);
        assert.equal(mockSecondarySearch._searchAlbumFromNowPlaying.mock.callCount(), 1);

        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: "up_next",
        });
        /** @type {any} */
        const mockSecondaryUpNext = {
          _queueController: {
            refreshQueue: mock.fn(),
          },
        };
        card._getSecondaryPaneElement = () => mockSecondaryUpNext;
        card._notifyCompanionQueueChanged(150);
        assert.equal(mockSecondaryUpNext._queueController.refreshQueue.mock.callCount(), 1);
        assert.deepEqual(
          mockSecondaryUpNext._queueController.refreshQueue.mock.calls[0].arguments,
          [{ delayMs: 150 }]
        );
      });
    });

    describe("render() container wrapping", () => {
      it("forwards hass to secondary element when primary shouldUpdate skips isolated secondary entity updates", () => {
        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: {
            card_type: "default",
            entities: ["media_player.patio"],
          },
        });
        const oldHass = createMockHass({
          "media_player.living_room": { state: "playing", attributes: { friendly_name: "LR" } },
          "media_player.patio": { state: "idle", attributes: { friendly_name: "Patio" } },
        });
        const newHass = {
          ...oldHass,
          states: {
            ...oldHass.states,
            "media_player.patio": { state: "playing", attributes: { friendly_name: "Patio" } },
          },
        };
        /** @type {any} */
        const mockSecondary = { hass: oldHass };
        card.hass = newHass;
        Object.defineProperty(card, "renderRoot", {
          value: {
            querySelector: (/** @type {string} */ sel) =>
              sel === ".yamp-dual-pane-secondary > yet-another-media-player" ? mockSecondary : null,
            querySelectorAll: () => [],
          },
          configurable: true,
        });

        const shouldRender = card.shouldUpdate(new Map([["hass", oldHass]]));
        assert.equal(shouldRender, false);
        assert.equal(mockSecondary.hass, newHass);
      });

      it("ingests templated dualPaneConfig once across willUpdate + updated and refreshes search Next Up on selection change", () => {
        /** @type {any} */
        const secondary = new YetAnotherMediaPlayerCard();
        secondary.isDualPaneSecondary = true;
        secondary.hass = createMockHass();

        const origSetConfig = secondary.setConfig.bind(secondary);
        const setConfigSpy = mock.fn((/** @type {any} */ cfg) => origSetConfig(cfg));
        secondary.setConfig = setConfigSpy;

        const secondaryConfig = buildSecondaryPaneConfig({
          entities: ["media_player.living_room", "media_player.kitchen"],
          dual_pane: {
            card_type: "search",
            template: "large_modern",
          },
        });
        secondary.dualPaneConfig = secondaryConfig;
        secondary.dualPaneSelectedIndex = 0;

        const initialProps = new Map(
          /** @type {Array<[string, any]>} */ ([
            ["dualPaneConfig", null],
            ["dualPaneSelectedIndex", undefined],
          ])
        );
        secondary.willUpdate(initialProps);
        secondary.updated(initialProps);

        // Template preset defaults were merged into this.config, yet updated() must NOT call setConfig again
        assert.equal(setConfigSpy.mock.callCount(), 1);
        assert.equal(secondary.config.control_layout, "modern");

        // Activate Next Up sub-filter inside the search card, then change host selection
        secondary._showEntityOptions = true;
        secondary._showSearchInSheet = true;
        secondary._upcomingFilterActive = true;
        secondary._refreshQueue = mock.fn();
        secondary.dualPaneSelectedIndex = 1;

        const selChanged = new Map([["dualPaneSelectedIndex", 0]]);
        secondary.willUpdate(selChanged);
        // Immediate selection update prior to render
        assert.equal(secondary._selectedIndex, 1);
        secondary.updated(selChanged);
        assert.equal(secondary._refreshQueue.mock.callCount(), 1);
        assert.deepEqual(secondary._refreshQueue.mock.calls[0].arguments, [{ delayMs: 50 }]);
      });

      it("notifies companion search pane queue refresh when Next Up filter is active", () => {
        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: "search",
        });
        /** @type {any} */
        const mockSecondarySearch = {
          _upcomingFilterActive: true,
          _queueController: {
            refreshQueue: mock.fn(),
          },
        };
        card._getSecondaryPaneElement = () => mockSecondarySearch;

        card._notifyCompanionQueueChanged(200);
        assert.equal(mockSecondarySearch._queueController.refreshQueue.mock.callCount(), 1);
        assert.deepEqual(
          mockSecondarySearch._queueController.refreshQueue.mock.calls[0].arguments,
          [{ delayMs: 200 }]
        );

        mockSecondarySearch._upcomingFilterActive = false;
        card._notifyCompanionQueueChanged(200);
        assert.equal(mockSecondarySearch._queueController.refreshQueue.mock.callCount(), 1);
      });

      it("caches _getSecondaryPaneConfig per config object reference and invalidates on setConfig", () => {
        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: "search",
        });
        const first = card._getSecondaryPaneConfig();
        const second = card._getSecondaryPaneConfig();
        assert.ok(first);
        assert.equal(first, second);

        card.setConfig({
          entities: ["media_player.living_room"],
          dual_pane: "up_next",
        });
        const third = card._getSecondaryPaneConfig();
        assert.notEqual(third, first);
        assert.equal(third.card_type, "up_next");
      });

      it("cancels overlay timers and increments announce token when resetting dedicated overlay sheets", () => {
        /** @type {any} */
        const pane = new YetAnotherMediaPlayerCard();
        pane.isDualPaneSecondary = true;
        pane.hass = createMockHass();
        pane.setConfig(
          buildSecondaryPaneConfig({
            entities: ["media_player.living_room"],
            dual_pane: "search",
          })
        );

        let clearedTransfer = false;
        let clearedAnnounce = false;
        pane._transferQueueAutoCloseTimer = setTimeout(() => {
          clearedTransfer = false;
        }, 5000);
        pane._announceStatusTimeout = setTimeout(() => {
          clearedAnnounce = false;
        }, 5000);
        pane._announceRequestToken = 3;
        pane._showTransferQueue = true;
        pane._showAnnounceSheet = true;

        pane._closeEntityOptions();
        assert.equal(pane._transferQueueAutoCloseTimer, null);
        assert.equal(pane._announceStatusTimeout, null);
        assert.equal(pane._announceRequestToken, 4);
        assert.equal(pane._showTransferQueue, false);
        assert.equal(pane._showAnnounceSheet, false);
        assert.equal(clearedTransfer, false);
        assert.equal(clearedAnnounce, false);

        pane._transferQueueAutoCloseTimer = setTimeout(() => {}, 5000);
        pane._announceStatusTimeout = setTimeout(() => {}, 5000);
        pane._dismissWithAnimation();
        assert.equal(pane._transferQueueAutoCloseTimer, null);
        assert.equal(pane._announceStatusTimeout, null);
        assert.equal(pane._announceRequestToken, 5);
      });

      it("renders single-pane ha-card directly without dual-pane container when dual pane is disabled", () => {
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: false,
        };
        const templateResult = card.render();
        const htmlText = templateResult?.strings ? templateResult.strings.join("") : "";
        assert.ok(!htmlText.includes("yamp-dual-pane-shell"));
        assert.ok(!htmlText.includes("yamp-dual-pane-container"));
        assert.ok(!htmlText.includes("yamp-dual-pane-primary"));
        assert.ok(!htmlText.includes("yamp-dual-pane-secondary"));
      });

      it("wraps primary card in .yamp-dual-pane-shell and .yamp-dual-pane-container when dual pane is active", () => {
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "search",
        };
        const templateResult = card.render();
        const htmlText = templateResult?.strings ? templateResult.strings.join("") : "";
        assert.ok(htmlText.includes("yamp-dual-pane-shell"));
        assert.ok(htmlText.includes("yamp-dual-pane-container"));
        assert.ok(htmlText.includes("yamp-dual-pane-primary"));
        assert.ok(htmlText.includes("yamp-dual-pane-secondary"));
        assert.ok(htmlText.includes("dual-pane-secondary"));
      });

      it("applies custom pane width CSS custom properties only when dual_pane_main_width differs from 50", () => {
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "search",
        };
        const defaultWrap = card._wrapWithDualPane("content");
        assert.equal(typeof defaultWrap.values?.[0], "symbol");

        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "search",
          dual_pane_main_width: 75,
        };
        const customWrap = card._wrapWithDualPane("content");
        assert.equal(
          customWrap.values?.[0],
          "--yamp-dual-pane-primary-fr: 75fr; --yamp-dual-pane-secondary-fr: 25fr;"
        );

        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: { card_type: "search", main_width: 33.33 },
        };
        const decimalWrap = card._wrapWithDualPane("content");
        assert.equal(
          decimalWrap.values?.[0],
          "--yamp-dual-pane-primary-fr: 33.33fr; --yamp-dual-pane-secondary-fr: 66.67fr;"
        );
      });

      it("treats un-evaluated Jinja2 and JS template strings as disabled in resolveDualPaneConfig", () => {
        for (const tpl of [
          "{{ 'search' if is_playing else 'none' }}",
          "{% if is_playing %}up_next{% else %}none{% endif %}",
          "[[[ return is_playing ? 'search' : false; ]]]",
        ]) {
          assert.deepEqual(resolveDualPaneConfig({ dual_pane: tpl }), {
            enabled: false,
            cardType: null,
            mainWidth: 50,
            overrides: {},
          });
        }
      });

      it("resolves Jinja2 dual_pane template from _dualPaneResolveCache once populated", () => {
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "{{ 'up_next' if is_playing else 'search' }}",
        };
        assert.deepEqual(card._dualPaneResolved, {
          enabled: false,
          cardType: null,
          mainWidth: 50,
          overrides: {},
        });
        assert.equal(card._isDualPaneEnabled, false);

        card._dualPaneResolveCache["card"] = { value: "up_next", ts: Date.now() };
        assert.equal(card._isDualPaneEnabled, true);
        assert.equal(card._dualPaneResolved.cardType, "up_next");
      });

      it("synchronously evaluates JS dual_pane templates returning strings, booleans, and override objects", () => {
        card.hass = {
          states: {
            "media_player.living_room": { state: "playing", attributes: {} },
          },
        };
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "[[[ return is_playing ? 'search' : false; ]]]",
        };
        assert.equal(card._isDualPaneEnabled, true);
        assert.equal(card._dualPaneResolved.cardType, "search");

        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "[[[ return false; ]]]",
        };
        assert.equal(card._isDualPaneEnabled, false);
        assert.equal(card._dualPaneResolved.cardType, null);

        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "[[[ return null; ]]]",
          dual_pane_card_type: "group_players",
        };
        assert.equal(card._isDualPaneEnabled, false);
        assert.equal(card._dualPaneResolved.cardType, null);

        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "[[[ return { card_type: 'up_next', main_width: 65 }; ]]]",
        };
        assert.equal(card._isDualPaneEnabled, true);
        assert.equal(card._dualPaneResolved.cardType, "up_next");
        assert.equal(card._dualPaneResolved.mainWidth, 65);
      });

      it("invalidates _getSecondaryPaneConfig when resolved dual_pane template value changes without config ref change", () => {
        card.config = {
          entities: ["media_player.living_room"],
          dual_pane: "{{ 'search' }}",
        };
        card._dualPaneResolveCache["card"] = { value: "search", ts: Date.now() };
        const firstSecondary = card._getSecondaryPaneConfig();
        assert.equal(firstSecondary?.card_type, "search");

        // Same resolved value keeps cached object identity
        assert.equal(card._getSecondaryPaneConfig(), firstSecondary);

        // Changing resolved template value invalidates and rebuilds without replacing card.config
        card._dualPaneResolveCache["card"] = { value: "up_next", ts: Date.now() };
        const secondSecondary = card._getSecondaryPaneConfig();
        assert.notEqual(secondSecondary, firstSecondary);
        assert.equal(secondSecondary?.card_type, "up_next");
      });

      it("clears stale overlay flags when a secondary pane card_type changes dynamically via setConfig", () => {
        card.isDualPaneSecondary = true;
        card.setConfig({
          entities: ["media_player.living_room"],
          card_type: "search",
        });
        card._upcomingFilterActive = true;
        assert.equal(card._showEntityOptions, true);
        assert.equal(card._showSearchInSheet, true);

        card.setConfig({
          entities: ["media_player.living_room"],
          card_type: "group_players",
        });
        assert.equal(card._showSearchInSheet, false);
        assert.equal(card._upcomingFilterActive, false);
        assert.equal(card._showGrouping, true);
        assert.equal(card._showEntityOptions, true);

        card.setConfig({
          entities: ["media_player.living_room"],
          card_type: "default",
        });
        assert.equal(card._showGrouping, false);
        assert.equal(card._showRemoteControl, false);
        assert.equal(card._showEntityOptions, false);
      });
    });
  });
});
