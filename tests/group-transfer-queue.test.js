import { describe, it, beforeEach } from "node:test";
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
const { renderGroupingSheet } = await import("../src/sheets/device-group-sheet.js");
const { GROUP_SELECTION_FEEDBACK_DURATION_MS } = await import("../src/constants.js");

describe("Group Players Menu - Transfer Queue Button", () => {
  /** @type {any} */
  let card;

  beforeEach(() => {
    card = new YetAnotherMediaPlayerCard();
    card._selectedIndex = 0;
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room", "media_player.kitchen", "media_player.bedroom"],
    });
    card.hass = {
      states: {
        "media_player.living_room": {
          entity_id: "media_player.living_room",
          state: "playing",
          attributes: {
            friendly_name: "Living Room",
            group_members: ["media_player.living_room", "media_player.kitchen"],
            supported_features: 512,
            app_id: "music_assistant",
          },
        },
        "media_player.kitchen": {
          entity_id: "media_player.kitchen",
          state: "playing",
          attributes: {
            friendly_name: "Kitchen",
            supported_features: 512,
            app_id: "music_assistant",
          },
        },
        "media_player.bedroom": {
          entity_id: "media_player.bedroom",
          state: "idle",
          attributes: {
            friendly_name: "Bedroom",
            supported_features: 512,
            app_id: "music_assistant",
          },
        },
      },
      services: {
        music_assistant: {
          transfer_queue: {},
        },
      },
    };
    card._isGroupCapable = () => true;
    card._getGroupingMasterId = () => "media_player.living_room";
    card._getGroupingEntityId = (idx) => card.entityIds[idx];
    card._getGroupKey = (id) => id;
    card._getGroupPlayerState = (id) => ({
      isGroupable: true,
      entityToCheck: id,
      isBusy: false,
      busyLabel: "",
      grouped: false,
      isPrimary: false,
      disabled: false,
      tooltip: "",
    });
    card.getChipName = (id) => card.hass.states[id]?.attributes?.friendly_name || id;
    card._getVolumeEntity = () => null;
    card._hasTransferQueueForCurrent = true;
    card._getActualResolvedMaEntityForState = (idx) => card.entityIds[idx];
  });

  function extractTemplateHtml(val) {
    if (!val) return "";
    if (typeof val === "string") return val;
    if (Array.isArray(val)) return val.map(extractTemplateHtml).join("");
    if (val.strings && Array.isArray(val.values)) {
      let result = "";
      val.strings.forEach((str, i) => {
        result += str;
        if (i < val.values.length) {
          result += extractTemplateHtml(val.values[i]);
        }
      });
      return result;
    }
    return "";
  }

  it("renders group-transfer-btn in list mode when MA transfer_queue is supported", () => {
    Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    const htmlContent = extractTemplateHtml(template);
    assert.ok(
      htmlContent.includes("group-transfer-btn"),
      "Template should contain group-transfer-btn class"
    );
  });

  it("renders spaced out vol-stepper aligned with sliders when volume entity is a remote", () => {
    Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
    card._getVolumeEntity = (idx) => (idx === 2 ? "remote.bedroom_remote" : null);
    card.hass.states["remote.bedroom_remote"] = {
      entity_id: "remote.bedroom_remote",
      state: "on",
      attributes: { volume_level: 0 },
    };

    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    const htmlContent = extractTemplateHtml(template);
    assert.ok(htmlContent.includes("vol-stepper"), "Template should contain vol-stepper class");
    assert.ok(
      htmlContent.includes("justify-content:space-between"),
      "vol-stepper should have justify-content:space-between to space out minus and plus"
    );
    assert.ok(
      htmlContent.includes("flex:1"),
      "vol-stepper should have flex:1 to match slider container width"
    );
  });

  it("renders grid-menu-transfer-btn in grid mode when MA transfer_queue is supported", () => {
    Object.defineProperty(card, "_isGridMode", { value: true, configurable: true });
    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    const htmlContent = extractTemplateHtml(template);
    assert.ok(
      htmlContent.includes("grid-menu-transfer-btn"),
      "Template should contain grid-menu-transfer-btn class in grid mode"
    );
  });

  it("omits transfer buttons when music_assistant.transfer_queue service is not present", () => {
    card.hass.services = {};
    Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    const htmlContent = extractTemplateHtml(template);
    assert.strictEqual(
      htmlContent.includes("group-transfer-btn"),
      false,
      "Template should not contain group-transfer-btn when service is missing"
    );
  });

  it("renders status banner when _transferQueueStatus is set", () => {
    card._transferQueueStatus = {
      type: "success",
      message: "Queue sent to Living Room Group.",
    };
    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    // Check that status message is in the values or rendered output
    assert.ok(
      template.values.some(
        (v) =>
          v &&
          typeof v === "object" &&
          "values" in v &&
          Array.isArray(v.values) &&
          v.values.includes("Queue sent to Living Room Group.")
      ) || JSON.stringify(template.values).includes("Queue sent to Living Room Group.")
    );
  });

  it("renders pending status banner with spinner icon when transfer is in progress", () => {
    card._transferQueueStatus = {
      type: "pending",
      message: "Transferring playback to Kitchen...",
    };
    const template = renderGroupingSheet.call(card);
    assert.ok(template);
    const htmlContent = extractTemplateHtml(template);
    assert.ok(
      htmlContent.includes("transfer-status-banner pending"),
      "Should include pending class"
    );
    assert.ok(htmlContent.includes("mdi:loading"), "Should render loading icon for pending status");
    assert.ok(
      htmlContent.includes("Transferring playback to Kitchen..."),
      "Should render pending message"
    );
  });

  it("enables transfer button and routes to group master when target belongs to an external group", () => {
    // Current entity is bedroom (solo)
    card._selectedIndex = 2; // media_player.bedroom
    Object.defineProperty(card, "currentEntityId", {
      get: () => "media_player.bedroom",
      configurable: true,
    });
    card._getGroupingMasterId = () => "media_player.bedroom";

    // Living Room and Kitchen are grouped together in their own group
    card.hass.states["media_player.living_room"].attributes.group_members = [
      "media_player.living_room",
      "media_player.kitchen",
    ];
    card.hass.states["media_player.kitchen"].attributes.group_members = [
      "media_player.living_room",
      "media_player.kitchen",
    ];
    card.hass.states["media_player.bedroom"].attributes.group_members = ["media_player.bedroom"];

    card._getGroupKey = (id) => {
      if (id === "media_player.kitchen") return "media_player.living_room";
      return id;
    };

    // Both Living Room and Kitchen are considered busy for grouping with Bedroom
    card._getGroupPlayerState = (id) => ({
      isGroupable: true,
      entityToCheck: id,
      isBusy: id !== "media_player.bedroom",
      busyLabel: id !== "media_player.bedroom" ? "Unavailable" : "",
      grouped: false,
      isPrimary: id === "media_player.bedroom",
      disabled: id !== "media_player.bedroom",
      tooltip: "",
    });

    const transferState = {
      /** @type {any} */
      target: null,
    };
    card._transferQueueTo = (payload) => {
      transferState.target = payload;
    };

    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    // Find click handlers in template values that correspond to transferQueueTo
    // We can simulate clicking the transfer button on kitchen row
    // In template.values, search for functions that call _transferQueueTo
    const clickFns = [];
    function findFunctions(obj) {
      if (!obj) return;
      if (typeof obj === "function") {
        clickFns.push(obj);
      } else if (Array.isArray(obj)) {
        obj.forEach(findFunctions);
      } else if (typeof obj === "object" && obj.values) {
        findFunctions(obj.values);
      }
    }
    findFunctions(template.values);

    // Call each function and check if _transferQueueTo was invoked with living_room as target
    for (const fn of clickFns) {
      transferState.target = null;
      try {
        fn();
        if (
          transferState.target &&
          transferState.target.entityId === "media_player.living_room" &&
          transferState.target.name.includes("Living Room")
        ) {
          break;
        }
      } catch (_e) {
        // ignore other handlers
      }
    }

    assert.ok(
      transferState.target,
      "Expected transferQueueTo to be called when invoking transfer handler"
    );
    assert.strictEqual(transferState.target.entityId, "media_player.living_room");
    assert.ok(transferState.target.name.includes("Living Room"));
  });

  it("greys out both transfer and group toggle buttons when an entity is unavailable", () => {
    // Living room is current
    card._selectedIndex = 0;
    Object.defineProperty(card, "currentEntityId", {
      get: () => "media_player.living_room",
      configurable: true,
    });
    card._getGroupingMasterId = () => "media_player.living_room";

    // Bedroom is unavailable
    card.hass.states["media_player.bedroom"] = {
      entity_id: "media_player.bedroom",
      state: "unavailable",
      attributes: {
        friendly_name: "Bedroom",
      },
    };

    let transferredCalled = false;
    card._transferQueueTo = () => {
      transferredCalled = true;
    };

    let toggledCalled = false;
    card._toggleGroup = () => {
      toggledCalled = true;
    };

    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    // Extract rendered HTML and verify disabled states are present
    const htmlContent = extractTemplateHtml(template);
    assert.ok(htmlContent.includes("Player is unavailable") || htmlContent.includes("Unavailable"));

    // Find the row for bedroom
    // Find click functions specifically within bedroom's template result
    function findBedroomRow(obj) {
      if (!obj) return null;
      if (typeof obj === "object" && obj.strings && Array.isArray(obj.values)) {
        if (obj.values.some((v) => typeof v === "string" && v.includes("Bedroom"))) {
          return obj;
        }
      }
      if (Array.isArray(obj)) {
        for (const item of obj) {
          const res = findBedroomRow(item);
          if (res) return res;
        }
      } else if (typeof obj === "object" && obj.values) {
        return findBedroomRow(obj.values);
      }
      return null;
    }
    /** @type {any} */
    const bedroomTemplate = findBedroomRow(template.values);

    assert.ok(bedroomTemplate, "Expected to find template row for Bedroom");

    const bedroomClickFns = [];
    function findFunctions(obj) {
      if (!obj) return;
      if (typeof obj === "function") {
        bedroomClickFns.push(obj);
      } else if (Array.isArray(obj)) {
        obj.forEach(findFunctions);
      } else if (typeof obj === "object" && obj.values) {
        findFunctions(obj.values);
      }
    }
    findFunctions(bedroomTemplate.values);

    for (const fn of bedroomClickFns) {
      try {
        fn();
      } catch (_e) {
        // ignore
      }
    }

    // Bedroom transfer queue should not have executed because it is disabled
    assert.strictEqual(
      transferredCalled,
      false,
      "transferQueueTo should not be invoked for unavailable player"
    );
    assert.strictEqual(
      toggledCalled,
      false,
      "toggleGroup should not be invoked for unavailable player"
    );
  });

  it("resolves to main entity when main entity is MA player and music_assistant_entity is non-MA", () => {
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: [
        {
          entity_id: "media_player.kitchen_homepod_2",
          name: "Kitchen",
          music_assistant_entity: "media_player.kitchen_homepod",
        },
        {
          entity_id: "media_player.white_echo_8",
          name: "Office",
        },
      ],
    });
    card.hass = {
      states: {
        "media_player.kitchen_homepod_2": {
          entity_id: "media_player.kitchen_homepod_2",
          state: "playing",
          attributes: {
            app_id: "music_assistant",
            mass_player_type: "player",
            active_queue: "queue_123",
            group_members: [],
          },
        },
        "media_player.kitchen_homepod": {
          entity_id: "media_player.kitchen_homepod",
          state: "playing",
          attributes: {
            app_id: "com.apple.tvairplayd",
          },
        },
        "media_player.white_echo_8": {
          entity_id: "media_player.white_echo_8",
          state: "idle",
          attributes: {
            app_id: "music_assistant",
            mass_player_type: "player",
            active_queue: "queue_456",
            group_members: [],
          },
        },
      },
    };

    // Test _getActualResolvedMaEntityForState directly
    assert.strictEqual(
      card._getActualResolvedMaEntityForState(0),
      "media_player.kitchen_homepod_2",
      "Should resolve to kitchen_homepod_2 because it is the actual MA entity"
    );
    assert.strictEqual(
      card._getActualResolvedMaEntityForState(1),
      "media_player.white_echo_8",
      "Should resolve to white_echo_8"
    );

    // Test _getGroupingEntityId directly
    assert.strictEqual(
      card._getGroupingEntityId(0),
      "media_player.kitchen_homepod_2",
      "Should resolve grouping entity to kitchen_homepod_2 because kitchen_homepod is not group capable"
    );
  });

  it("correctly routes sourceMaId in transferQueueTo when main entity is the active MA player", async () => {
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: [
        {
          entity_id: "media_player.kitchen_homepod_2",
          name: "Kitchen",
          music_assistant_entity: "media_player.kitchen_homepod",
        },
        {
          entity_id: "media_player.white_echo_8",
          name: "Office",
        },
      ],
    });
    let serviceCalled = false;
    /** @type {any} */
    let servicePayload = null;
    card.hass = {
      states: {
        "media_player.kitchen_homepod_2": {
          entity_id: "media_player.kitchen_homepod_2",
          state: "playing",
          attributes: {
            app_id: "music_assistant",
            mass_player_type: "player",
            active_queue: "queue_123",
          },
        },
        "media_player.kitchen_homepod": {
          entity_id: "media_player.kitchen_homepod",
          state: "playing",
          attributes: {
            app_id: "com.apple.tvairplayd",
          },
        },
        "media_player.white_echo_8": {
          entity_id: "media_player.white_echo_8",
          state: "idle",
          attributes: {
            app_id: "music_assistant",
            mass_player_type: "player",
            active_queue: "queue_456",
          },
        },
      },
      services: {
        music_assistant: {
          transfer_queue: {
            fields: {
              source_player: {},
            },
          },
        },
      },
      callService: async (domain, service, data) => {
        serviceCalled = true;
        servicePayload = data;
        return { success: true };
      },
    };

    card._selectedIndex = 0;
    const target = {
      index: 1,
      entityId: "media_player.white_echo_8",
      maEntityId: "media_player.white_echo_8",
      name: "Office",
    };

    await card._queueController.transferQueueTo(target);

    assert.strictEqual(serviceCalled, true, "transfer_queue service should be called");
    assert.ok(servicePayload, "servicePayload should not be null");
    assert.strictEqual(
      servicePayload?.source_player,
      "media_player.kitchen_homepod_2",
      "source_player must be kitchen_homepod_2 (the MA player), not kitchen_homepod"
    );
    assert.strictEqual(
      servicePayload?.entity_id,
      "media_player.white_echo_8",
      "target player entity_id must be white_echo_8"
    );
  });

  it("disables transfer button and labels non-MA entity as Standalone when not groupable", () => {
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: [
        {
          entity_id: "media_player.white_echo_8",
          name: "Office",
        },
        {
          entity_id: "media_player.playstation_5_2",
          name: "PlayStation 5",
        },
      ],
    });
    card.hass = {
      states: {
        "media_player.white_echo_8": {
          entity_id: "media_player.white_echo_8",
          state: "playing",
          attributes: {
            app_id: "music_assistant",
            mass_player_type: "player",
            active_queue: "queue_456",
            group_members: [],
          },
        },
        "media_player.playstation_5_2": {
          entity_id: "media_player.playstation_5_2",
          state: "off",
          attributes: {
            device_class: "receiver",
            friendly_name: "PlayStation 5",
            supported_features: 0,
          },
        },
      },
      services: {
        music_assistant: {
          transfer_queue: {},
        },
      },
    };

    card._selectedIndex = 0; // Office is selected/active
    card._hasTransferQueueForCurrent = true;
    card._isGroupCapable = (st) => Array.isArray(st?.attributes?.group_members);
    card._getGroupingMasterId = () => "media_player.white_echo_8";
    card._getGroupPlayerState = (id) => ({
      isGroupable: id === "media_player.white_echo_8",
      entityToCheck: id,
      isBusy: false,
      busyLabel: "",
      grouped: false,
      isPrimary: id === "media_player.white_echo_8",
      disabled: false,
      tooltip: "",
    });

    const template = renderGroupingSheet.call(card);
    assert.ok(template);

    // Verify PlayStation row rendered with Standalone and disabled transfer button
    function extractTemplateHtml(val) {
      if (!val) return "";
      if (typeof val === "string") return val;
      if (Array.isArray(val)) return val.map(extractTemplateHtml).join("");
      if (val.strings && Array.isArray(val.values)) {
        let result = "";
        val.strings.forEach((str, i) => {
          result += str;
          if (i < val.values.length) {
            result += extractTemplateHtml(val.values[i]);
          }
        });
        return result;
      }
      return "";
    }

    const htmlContent = extractTemplateHtml(template);
    assert.ok(htmlContent.includes("PlayStation 5"), "Should render PlayStation 5 row");
    assert.ok(
      htmlContent.includes("Standalone"),
      "Should display Standalone label for non-MA, non-groupable entity"
    );
    assert.ok(
      htmlContent.includes("Music Assistant player required"),
      "Should have tooltip explaining Music Assistant player required"
    );
  });

  describe("Dedicated Group Players Mode Locking and Navigation", () => {
    it("locks to grouping menu with template: players", () => {
      const dedicatedCard = new YetAnotherMediaPlayerCard();
      dedicatedCard.setConfig({
        type: "custom:yet-another-media-player",
        template: "players",
        entities: ["media_player.kitchen", "media_player.office"],
      });

      assert.equal(dedicatedCard._cardType, "group_players");
      assert.equal(dedicatedCard._showEntityOptions, true);
      assert.equal(dedicatedCard._showGrouping, true);
      assert.equal(dedicatedCard._isIdle, false);
    });

    it("locks to grouping menu with template: group_players", () => {
      const dedicatedCard = new YetAnotherMediaPlayerCard();
      dedicatedCard.setConfig({
        type: "custom:yet-another-media-player",
        template: "group_players",
        entities: ["media_player.kitchen", "media_player.office"],
      });

      assert.equal(dedicatedCard._cardType, "group_players");
      assert.equal(dedicatedCard._showEntityOptions, true);
      assert.equal(dedicatedCard._showGrouping, true);
      assert.equal(dedicatedCard._isIdle, false);
    });

    it("preserves backward compatibility with template: dedicated_grouping", () => {
      const dedicatedCard = new YetAnotherMediaPlayerCard();
      dedicatedCard.setConfig({
        type: "custom:yet-another-media-player",
        template: "dedicated_grouping",
        entities: ["media_player.kitchen", "media_player.office"],
      });

      assert.equal(dedicatedCard._cardType, "group_players");
      assert.equal(dedicatedCard._showEntityOptions, true);
      assert.equal(dedicatedCard._showGrouping, true);
      assert.equal(dedicatedCard._isIdle, false);
    });

    it("locks to grouping menu with card_type: players", () => {
      const dedicatedCard = new YetAnotherMediaPlayerCard();
      dedicatedCard.setConfig({
        type: "custom:yet-another-media-player",
        card_type: "players",
        entities: ["media_player.kitchen", "media_player.office"],
      });

      assert.equal(dedicatedCard._cardType, "group_players");
      assert.equal(dedicatedCard._showEntityOptions, true);
      assert.equal(dedicatedCard._showGrouping, true);
      assert.equal(dedicatedCard._isIdle, false);
    });

    it("prevents closing grouping menu via _closeGrouping or _closeEntityOptions", () => {
      const dedicatedCard = new YetAnotherMediaPlayerCard();
      dedicatedCard.setConfig({
        type: "custom:yet-another-media-player",
        template: "players",
        entities: ["media_player.kitchen", "media_player.office"],
      });

      dedicatedCard._closeGrouping();
      assert.equal(dedicatedCard._showGrouping, true);
      assert.equal(dedicatedCard._showEntityOptions, true);

      dedicatedCard._closeEntityOptions();
      assert.equal(dedicatedCard._showGrouping, true);
      assert.equal(dedicatedCard._showEntityOptions, true);

      dedicatedCard._dismissWithAnimation();
      assert.equal(dedicatedCard._showGrouping, true);
      assert.equal(dedicatedCard._showEntityOptions, true);
    });

    it("bypasses idle timeout and maintains grouping view in group_players mode", () => {
      const dedicatedCard = new YetAnotherMediaPlayerCard();
      dedicatedCard.setConfig({
        type: "custom:yet-another-media-player",
        template: "players",
        entities: ["media_player.kitchen", "media_player.office"],
      });

      dedicatedCard._updateIdleState();
      assert.equal(dedicatedCard._isIdle, false);
      assert.equal(dedicatedCard._showGrouping, true);

      dedicatedCard._handleIdleTimeoutCallback();
      assert.equal(dedicatedCard._isIdle, false);
      assert.equal(dedicatedCard._showGrouping, true);
    });

    it("activates grouping mode when card_type is default or standard with template: players, dedicated_grouping, or group_players", () => {
      const templates = ["players", "dedicated_grouping", "group_players"];
      for (const tmpl of templates) {
        for (const defaultType of ["default", "standard"]) {
          const card = new YetAnotherMediaPlayerCard();
          card.setConfig({
            type: "custom:yet-another-media-player",
            card_type: defaultType,
            template: tmpl,
            entities: ["media_player.kitchen", "media_player.office"],
          });

          assert.equal(
            card._cardType,
            "group_players",
            `Expected _cardType to be group_players for template: ${tmpl} and card_type: ${defaultType}`
          );
          assert.equal(card._showEntityOptions, true);
          assert.equal(card._showGrouping, true);
          assert.equal(card._isIdle, false);
        }
      }
    });
  });

  describe("Seamless Master Unjoin & Coordinator Handoff", () => {
    /** @type {any} */
    let testCard;
    let servicesCalled;

    beforeEach(() => {
      testCard = new YetAnotherMediaPlayerCard();
      servicesCalled = [];
      testCard.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.living_room", "media_player.kitchen", "media_player.bedroom"],
      });
      testCard.hass = {
        states: {
          "media_player.living_room": {
            entity_id: "media_player.living_room",
            state: "playing",
            attributes: {
              friendly_name: "Living Room",
              group_members: [
                "media_player.living_room",
                "media_player.kitchen",
                "media_player.bedroom",
              ],
              supported_features: 512,
              app_id: "music_assistant",
            },
          },
          "media_player.kitchen": {
            entity_id: "media_player.kitchen",
            state: "playing",
            attributes: {
              friendly_name: "Kitchen",
              group_members: [
                "media_player.living_room",
                "media_player.kitchen",
                "media_player.bedroom",
              ],
              supported_features: 512,
              app_id: "music_assistant",
            },
          },
          "media_player.bedroom": {
            entity_id: "media_player.bedroom",
            state: "playing",
            attributes: {
              friendly_name: "Bedroom",
              group_members: [
                "media_player.living_room",
                "media_player.kitchen",
                "media_player.bedroom",
              ],
              supported_features: 512,
              app_id: "music_assistant",
            },
          },
        },
        services: {
          music_assistant: {
            transfer_queue: {},
          },
          media_player: {
            join: {},
            unjoin: {},
          },
        },
        callService: async (domain, service, data) => {
          servicesCalled.push({ domain, service, data });
          return { success: true };
        },
      };
      testCard._selectedIndex = 0;
      testCard._getGroupingMasterId = () => "media_player.living_room";
      testCard._getGroupingEntityId = (idx) => testCard.entityIds[idx];
      testCard._getGroupKey = (id) => id;
      testCard._hasTransferQueueForCurrent = true;
      testCard._getActualResolvedMaEntityForState = (idx) => testCard.entityIds[idx];
      testCard._isGroupCapable = () => true;
      testCard.getChipName = (id) => testCard.hass.states[id]?.attributes?.friendly_name || id;
    });

    it("unjoins master by transferring queue to successor, unjoining master, and joining remaining members", async () => {
      /** @type {any} */
      let transferPayload = null;
      testCard._transferQueueTo = async (payload) => {
        transferPayload = payload;
        testCard._transferQueueStatus = { type: "success" };
      };

      await testCard._toggleGroup("media_player.living_room");

      // Verify queue was transferred to Kitchen (the first follower)
      assert.ok(transferPayload, "transferQueueTo should be called");
      assert.strictEqual(transferPayload.entityId, "media_player.kitchen");
      assert.strictEqual(
        transferPayload.deferSuccess,
        true,
        "Should defer success when remaining members exist"
      );
      assert.ok(
        transferPayload.pendingMessage.includes("Kitchen"),
        "Pending message should name Kitchen"
      );

      // Verify former master coordinator was not unjoined via service call (not supported / unnecessary)
      const unjoinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "unjoin"
      );
      assert.strictEqual(unjoinCalls.length, 0, "Former coordinator should not have unjoin called");

      // Verify remaining member (Bedroom) was joined to new master (Kitchen)
      const joinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "join"
      );
      assert.strictEqual(joinCalls.length, 1);
      assert.strictEqual(joinCalls[0].data.entity_id, "media_player.kitchen");
      assert.deepStrictEqual(joinCalls[0].data.group_members, ["media_player.bedroom"]);

      // Verify new master is tracked and final status is success
      assert.strictEqual(testCard._lastGroupingMasterId, "media_player.kitchen");
      assert.strictEqual(testCard._transferQueueStatus?.type, "success");
      assert.ok(testCard._transferQueueStatus?.message.includes("Kitchen"));
    });

    it("does not unjoin master when music_assistant.transfer_queue service is unavailable (native HA/Sonos fallback)", async () => {
      delete testCard.hass.services.music_assistant.transfer_queue;
      let transferCalled = false;
      testCard._transferQueueTo = async () => {
        transferCalled = true;
      };

      await testCard._toggleGroup("media_player.living_room");

      assert.strictEqual(transferCalled, false, "Should not transfer queue without service");
      const unjoinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "unjoin"
      );
      assert.strictEqual(unjoinCalls.length, 0, "Should not unjoin master without transfer_queue");
    });

    it("does not unjoin master when only one speaker is playing (sole player)", async () => {
      testCard.hass.states["media_player.living_room"].attributes.group_members = [
        "media_player.living_room",
      ];
      let transferCalled = false;
      testCard._transferQueueTo = async () => {
        transferCalled = true;
      };

      await testCard._toggleGroup("media_player.living_room");

      assert.strictEqual(transferCalled, false, "Should not transfer queue when sole player");
      assert.strictEqual(servicesCalled.length, 0, "No services should be called");
    });

    it("_ungroupAll unjoins followers only and excludes the master coordinator", async () => {
      let renderTriggered = false;
      testCard.triggerRender = () => {
        renderTriggered = true;
      };
      await testCard._ungroupAll();
      const unjoinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "unjoin"
      );
      assert.strictEqual(unjoinCalls.length, 2);
      assert.deepStrictEqual(
        unjoinCalls.map((c) => c.data.entity_id),
        ["media_player.kitchen", "media_player.bedroom"]
      );
      assert.strictEqual(renderTriggered, true, "Should trigger render after ungrouping");
    });

    it("greys out button for sole playing player and enables join for other players", () => {
      testCard.hass.states["media_player.living_room"].attributes.group_members = [
        "media_player.living_room",
      ];
      Object.defineProperty(testCard, "_isGridMode", { value: false, configurable: true });

      const template = renderGroupingSheet.call(testCard);
      assert.ok(template);
      const htmlContent = extractTemplateHtml(template);

      // Living Room toggle button should be disabled
      assert.ok(htmlContent.includes("opacity: 0.35"));
    });

    it("removes Master vs Joined distinction in multi-speaker group state labels", () => {
      Object.defineProperty(testCard, "_isGridMode", { value: false, configurable: true });

      const template = renderGroupingSheet.call(testCard);
      assert.ok(template);
      const htmlContent = extractTemplateHtml(template);

      // State label should say "Joined", not "Master"
      assert.strictEqual(htmlContent.includes("Master"), false, "Should not render Master label");
      assert.ok(htmlContent.includes("Joined"), "Should render Joined label");
    });

    it("uses mdi:speaker-multiple in grid mode without mdi:star", () => {
      Object.defineProperty(testCard, "_isGridMode", { value: true, configurable: true });

      const template = renderGroupingSheet.call(testCard);
      assert.ok(template);
      const htmlContent = extractTemplateHtml(template);

      assert.strictEqual(htmlContent.includes("mdi:star"), false, "Should not render mdi:star");
      assert.ok(
        htmlContent.includes("mdi:speaker-multiple"),
        "Should render mdi:speaker-multiple for grouped players"
      );
    });

    it("computes disabled and seamless unjoin states in _getGroupPlayerState", () => {
      // Living Room (master) with Kitchen in group
      const masterState = testCard.hass.states["media_player.living_room"];
      const stateLiving = testCard._getGroupPlayerState(
        "media_player.living_room",
        "media_player.living_room",
        "media_player.living_room",
        masterState,
        "media_player.living_room"
      );
      assert.strictEqual(stateLiving.disabled, false, "Master can unjoin when grouped with MA");
      assert.strictEqual(stateLiving.grouped, true, "Master is active in group");

      // Now test solo player
      masterState.attributes.group_members = ["media_player.living_room"];
      const stateSolo = testCard._getGroupPlayerState(
        "media_player.living_room",
        "media_player.living_room",
        "media_player.living_room",
        masterState,
        "media_player.living_room"
      );
      assert.strictEqual(stateSolo.disabled, true, "Sole player button must be disabled");
    });

    it("resolves group-capable main entity when candidate music_assistant_entity lacks group support", async () => {
      const card = new YetAnotherMediaPlayerCard();
      const calls = [];
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: [
          { entity_id: "media_player.white_echo_8", name: "Office" },
          {
            entity_id: "media_player.kitchen_homepod_2",
            name: "Kitchen",
            music_assistant_entity: "media_player.kitchen_homepod",
          },
        ],
      });
      card.hass = {
        states: {
          "media_player.white_echo_8": {
            entity_id: "media_player.white_echo_8",
            state: "idle",
            attributes: {
              friendly_name: "White Echo 8",
              group_members: [],
              supported_features: 8320575,
              app_id: "music_assistant",
            },
          },
          "media_player.kitchen_homepod_2": {
            entity_id: "media_player.kitchen_homepod_2",
            state: "idle",
            attributes: {
              friendly_name: "Kitchen Homepod",
              group_members: [],
              supported_features: 8320575,
              app_id: "music_assistant",
            },
          },
          "media_player.kitchen_homepod": {
            entity_id: "media_player.kitchen_homepod",
            state: "idle",
            attributes: {
              friendly_name: "Kitchen Homepod Apple TV",
              supported_features: 448439, // No group support
            },
          },
        },
        services: {
          music_assistant: { transfer_queue: {} },
          media_player: { join: {}, unjoin: {} },
        },
        callService: (domain, service, data) => {
          calls.push({ domain, service, data });
          return Promise.resolve();
        },
      };

      // Office is active master
      assert.strictEqual(card._getGroupingMasterId(), "media_player.white_echo_8");

      // Verify _resolveGroupingEntityId returns media_player.kitchen_homepod_2 (not kitchen_homepod)
      const kitchenObj = card.entityObjs?.[1];
      const resolved = card._resolveGroupingEntityId(kitchenObj, "media_player.kitchen_homepod_2");
      assert.strictEqual(resolved, "media_player.kitchen_homepod_2");

      // Clicking toggle on Kitchen from Office should call join with kitchen_homepod_2
      await card._toggleGroup("media_player.kitchen_homepod_2");
      assert.strictEqual(calls.length, 1);
      assert.strictEqual(calls[0].domain, "media_player");
      assert.strictEqual(calls[0].service, "join");
      assert.strictEqual(calls[0].data.entity_id, "media_player.white_echo_8");
      assert.deepStrictEqual(calls[0].data.group_members, ["media_player.kitchen_homepod_2"]);
    });

    describe("Grouped Players Visual Card Containers", () => {
      it("renders grouped-players-card enclosing grouped players in list mode with no header actions on current group and hides row transfer buttons", () => {
        Object.defineProperty(testCard, "_isGridMode", { value: false, configurable: true });
        // Living Room & Kitchen are grouped together, Bedroom is standalone
        testCard.hass.states["media_player.living_room"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.kitchen"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.bedroom"].attributes.group_members = [];

        testCard._getGroupKey = (id) =>
          id === "media_player.kitchen" ? "media_player.living_room" : id;

        const template = renderGroupingSheet.call(testCard);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);

        assert.ok(
          htmlContent.includes("grouped-players-card"),
          "Should render grouped-players-card container"
        );
        assert.ok(
          htmlContent.includes("is-current-group"),
          "Active group should have is-current-group class"
        );
        assert.ok(htmlContent.includes("grouped-card-header"), "Should render grouped-card-header");
        assert.ok(
          htmlContent.includes("Living Room Group"),
          "Should render group label based on master entity name"
        );
        assert.strictEqual(
          htmlContent.includes("grouped-card-badge"),
          false,
          "Should not render badge for current group"
        );
        assert.strictEqual(
          htmlContent.includes("grouped-card-transfer-btn"),
          false,
          "Current group should not render transfer queue button"
        );
        assert.ok(
          htmlContent.includes("grouped-card-ungroup-btn"),
          "Current group should still render ungroup all button"
        );
        // Bedroom is standalone and should have a group-transfer-btn, but Living Room & Kitchen inside group should not
        const transferBtnMatches = htmlContent.match(/class="group-transfer-btn"/g);
        assert.strictEqual(
          transferBtnMatches?.length,
          1,
          "Only standalone bedroom player should have individual group-transfer-btn"
        );
      });

      it("renders grid-group-card enclosing grouped players in grid mode", () => {
        Object.defineProperty(testCard, "_isGridMode", { value: true, configurable: true });
        testCard.hass.states["media_player.living_room"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.kitchen"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.bedroom"].attributes.group_members = [];

        testCard._getGroupKey = (id) =>
          id === "media_player.kitchen" ? "media_player.living_room" : id;

        const template = renderGroupingSheet.call(testCard);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);

        assert.ok(
          htmlContent.includes("grid-group-card"),
          "Should render grid-group-card container in grid mode"
        );
        assert.ok(
          htmlContent.includes("grid-group-card-items"),
          "Should render grid-group-card-items subgrid"
        );
        assert.ok(
          htmlContent.includes("grid-menu-items"),
          "Should render grid-menu-items for standalone players"
        );
      });

      it("does not render grouped card boxes when no players are grouped", () => {
        Object.defineProperty(testCard, "_isGridMode", { value: false, configurable: true });
        testCard.hass.states["media_player.living_room"].attributes.group_members = [
          "media_player.living_room",
        ];
        testCard.hass.states["media_player.kitchen"].attributes.group_members = [];
        testCard.hass.states["media_player.bedroom"].attributes.group_members = [];

        testCard._getGroupKey = (id) => id;

        const template = renderGroupingSheet.call(testCard);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);

        assert.strictEqual(
          htmlContent.includes("grouped-players-card"),
          false,
          "Should not render grouped-players-card when all players are solo"
        );
        assert.strictEqual(
          htmlContent.includes("grid-group-card"),
          false,
          "Should not render grid-group-card when all players are solo"
        );
        assert.strictEqual(
          htmlContent.includes("grouped-card-header"),
          false,
          "Should not render grouped-card-header when all players are solo"
        );
      });

      it("renders multiple distinct group card boxes when multiple groups exist in the house", () => {
        const multiCard = new YetAnotherMediaPlayerCard();
        multiCard.setConfig({
          type: "custom:yet-another-media-player",
          entities: [
            "media_player.living_room",
            "media_player.kitchen",
            "media_player.bedroom",
            "media_player.office",
          ],
        });
        multiCard._selectedIndex = 0; // Living Room is current
        multiCard.hass = {
          states: {
            "media_player.living_room": {
              entity_id: "media_player.living_room",
              state: "playing",
              attributes: {
                friendly_name: "Living Room",
                group_members: ["media_player.living_room", "media_player.kitchen"],
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.kitchen": {
              entity_id: "media_player.kitchen",
              state: "playing",
              attributes: {
                friendly_name: "Kitchen",
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "playing",
              attributes: {
                friendly_name: "Bedroom",
                group_members: ["media_player.bedroom", "media_player.office"],
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.office": {
              entity_id: "media_player.office",
              state: "playing",
              attributes: {
                friendly_name: "Office",
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
          },
          services: {
            music_assistant: { transfer_queue: {} },
          },
        };
        multiCard._isGroupCapable = () => true;
        multiCard._getGroupingMasterId = () => "media_player.living_room";
        multiCard._getGroupingEntityId = (idx) => multiCard.entityIds[idx];
        multiCard._getGroupKey = (id) => {
          if (id === "media_player.kitchen") return "media_player.living_room";
          if (id === "media_player.office") return "media_player.bedroom";
          return id;
        };
        multiCard._getGroupPlayerState = (id) => ({
          isGroupable: true,
          entityToCheck: id,
          isBusy: id === "media_player.bedroom" || id === "media_player.office",
          busyLabel: id === "media_player.bedroom" || id === "media_player.office" ? "Joined" : "",
          grouped: id === "media_player.kitchen" || id === "media_player.living_room",
          isPrimary: id === "media_player.living_room",
          disabled: false,
          tooltip: "",
        });
        multiCard.getChipName = (id) => multiCard.hass.states[id]?.attributes?.friendly_name || id;
        multiCard._getVolumeEntity = () => null;
        multiCard._hasTransferQueueForCurrent = true;
        multiCard._getActualResolvedMaEntityForState = (idx) => multiCard.entityIds[idx];
        Object.defineProperty(multiCard, "_isGridMode", { value: false, configurable: true });

        const template = renderGroupingSheet.call(multiCard);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);

        // Verify both group cards are rendered
        assert.ok(
          htmlContent.includes("Living Room Group"),
          "Should render Living Room Group card"
        );
        assert.ok(htmlContent.includes("Bedroom Group"), "Should render Bedroom Group card");

        // Verify Living Room Group has is-current-group while Bedroom Group does not
        const livingRoomGroupIdx = htmlContent.indexOf("Living Room Group");
        const bedroomGroupIdx = htmlContent.indexOf("Bedroom Group");
        assert.ok(
          livingRoomGroupIdx < bedroomGroupIdx,
          "Active group (Living Room Group) should be rendered before Bedroom Group"
        );
      });

      it("renders ungroup all and transfer buttons in the top right corner of non-current grouped cards", () => {
        Object.defineProperty(testCard, "_isGridMode", { value: false, configurable: true });
        testCard._selectedIndex = 2; // Bedroom is current, Living Room Group is non-current
        Object.defineProperty(testCard, "currentEntityId", {
          get: () => "media_player.bedroom",
          configurable: true,
        });
        testCard._getGroupingMasterId = () => "media_player.bedroom";
        testCard.hass.states["media_player.living_room"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.kitchen"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.bedroom"].attributes.group_members = [
          "media_player.bedroom",
        ];
        testCard._getGroupKey = (id) =>
          id === "media_player.kitchen" ? "media_player.living_room" : id;

        const template = renderGroupingSheet.call(testCard);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);

        assert.ok(
          htmlContent.includes("grouped-card-ungroup-btn"),
          "Should render grouped-card-ungroup-btn on non-current group"
        );
        assert.ok(htmlContent.includes("Ungroup All"), "Should render Ungroup All text on button");
        assert.ok(
          htmlContent.includes("grouped-card-transfer-btn"),
          "Should render grouped-card-transfer-btn on non-current group"
        );
      });

      it("hides individual transfer buttons on grouped rows in grid mode while showing on standalone", () => {
        Object.defineProperty(testCard, "_isGridMode", { value: true, configurable: true });
        testCard.hass.states["media_player.living_room"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.kitchen"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.bedroom"].attributes.group_members = [];
        testCard._getGroupKey = (id) =>
          id === "media_player.kitchen" ? "media_player.living_room" : id;

        const template = renderGroupingSheet.call(testCard);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);

        // grid-menu-transfer-btn should only appear for standalone bedroom, not inside the grid group card
        const gridTransferMatches = htmlContent.match(/class="grid-menu-transfer-btn"/g);
        assert.strictEqual(
          gridTransferMatches?.length,
          1,
          "Only standalone bedroom item should have grid-menu-transfer-btn"
        );
      });

      it("invokes _transferQueueTo with group coordinator payload when clicking group card transfer button", () => {
        Object.defineProperty(testCard, "_isGridMode", { value: false, configurable: true });
        testCard._selectedIndex = 2; // Bedroom is current
        Object.defineProperty(testCard, "currentEntityId", {
          get: () => "media_player.bedroom",
          configurable: true,
        });
        testCard._getGroupingMasterId = () => "media_player.bedroom";
        testCard.hass.states["media_player.living_room"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.kitchen"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.bedroom"].attributes.group_members = [
          "media_player.bedroom",
        ];
        testCard._getGroupKey = (id) =>
          id === "media_player.kitchen" ? "media_player.living_room" : id;

        const transferState = {
          /** @type {any} */
          target: null,
        };
        testCard._transferQueueTo = (payload) => {
          transferState.target = payload;
        };

        const template = renderGroupingSheet.call(testCard);
        assert.ok(template);

        // Find all functions in template values and execute
        const clickFns = [];
        function findFunctions(obj) {
          if (!obj) return;
          if (typeof obj === "function") {
            clickFns.push(obj);
          } else if (Array.isArray(obj)) {
            obj.forEach(findFunctions);
          } else if (typeof obj === "object" && obj.values) {
            findFunctions(obj.values);
          }
        }
        findFunctions(template.values);

        for (const fn of clickFns) {
          try {
            fn({ stopPropagation() {} });
            if (
              transferState.target &&
              transferState.target.entityId === "media_player.living_room"
            ) {
              break;
            }
          } catch (_e) {
            // ignore
          }
        }

        assert.ok(transferState.target, "Expected _transferQueueTo to be called");
        assert.strictEqual(transferState.target.entityId, "media_player.living_room");
        assert.ok(transferState.target.name.includes("Living Room"));
        assert.strictEqual(transferState.target.icon, "mdi:speaker-multiple");
      });

      it("disables group header transfer button when there is no active queue to transfer", () => {
        Object.defineProperty(testCard, "_isGridMode", { value: false, configurable: true });
        testCard._selectedIndex = 2; // Bedroom is current
        Object.defineProperty(testCard, "currentEntityId", {
          get: () => "media_player.bedroom",
          configurable: true,
        });
        testCard._getGroupingMasterId = () => "media_player.bedroom";
        testCard._hasTransferQueueForCurrent = false; // No queue to transfer
        testCard.hass.states["media_player.living_room"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.kitchen"].attributes.group_members = [
          "media_player.living_room",
          "media_player.kitchen",
        ];
        testCard.hass.states["media_player.bedroom"].attributes.group_members = [
          "media_player.bedroom",
        ];
        testCard._getGroupKey = (id) =>
          id === "media_player.kitchen" ? "media_player.living_room" : id;

        const template = renderGroupingSheet.call(testCard);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);

        assert.ok(
          htmlContent.includes("No active queue to transfer"),
          "Tooltip should reflect no active queue"
        );
      });

      it("ungroups a specific targeted group when targetMasterId is passed to _ungroupAll", async () => {
        const calls = [];
        const card = new YetAnotherMediaPlayerCard();
        card.setConfig({
          type: "custom:yet-another-media-player",
          entities: [
            "media_player.living_room",
            "media_player.kitchen",
            "media_player.bedroom",
            "media_player.office",
          ],
        });
        card._selectedIndex = 0; // Living Room is current
        card.hass = {
          states: {
            "media_player.living_room": {
              entity_id: "media_player.living_room",
              state: "playing",
              attributes: {
                friendly_name: "Living Room",
                group_members: ["media_player.living_room", "media_player.kitchen"],
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.kitchen": {
              entity_id: "media_player.kitchen",
              state: "playing",
              attributes: {
                friendly_name: "Kitchen",
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "playing",
              attributes: {
                friendly_name: "Bedroom",
                group_members: ["media_player.bedroom", "media_player.office"],
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.office": {
              entity_id: "media_player.office",
              state: "playing",
              attributes: {
                friendly_name: "Office",
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
          },
          services: {
            media_player: { unjoin: {} },
          },
          callService: (domain, service, data) => {
            calls.push({ domain, service, data });
            return Promise.resolve();
          },
        };
        card._isGroupCapable = () => true;
        card._getGroupingMasterId = () => "media_player.living_room";
        card._getGroupingEntityId = (idx) => card.entityIds[idx];

        // Call _ungroupAll specifically on Bedroom group
        await card._ungroupAll("media_player.bedroom");

        assert.strictEqual(calls.length, 1);
        assert.strictEqual(calls[0].domain, "media_player");
        assert.strictEqual(calls[0].service, "unjoin");
        assert.strictEqual(
          calls[0].data.entity_id,
          "media_player.office",
          "Should unjoin office from bedroom, leaving living room group alone"
        );
      });

      it("ungroups ALL entities across all groups when _ungroupAll is called without targetMasterId", async () => {
        const calls = [];
        const card = new YetAnotherMediaPlayerCard();
        card.setConfig({
          type: "custom:yet-another-media-player",
          entities: [
            "media_player.living_room",
            "media_player.kitchen",
            "media_player.bedroom",
            "media_player.office",
          ],
        });
        card._selectedIndex = 0;
        card.hass = {
          states: {
            "media_player.living_room": {
              entity_id: "media_player.living_room",
              state: "playing",
              attributes: {
                friendly_name: "Living Room",
                group_members: ["media_player.living_room", "media_player.kitchen"],
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.kitchen": {
              entity_id: "media_player.kitchen",
              state: "playing",
              attributes: {
                friendly_name: "Kitchen",
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "playing",
              attributes: {
                friendly_name: "Bedroom",
                group_members: ["media_player.bedroom", "media_player.office"],
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
            "media_player.office": {
              entity_id: "media_player.office",
              state: "playing",
              attributes: {
                friendly_name: "Office",
                supported_features: 512,
                app_id: "music_assistant",
              },
            },
          },
          services: {
            media_player: { unjoin: {} },
          },
          callService: (domain, service, data) => {
            calls.push({ domain, service, data });
            return Promise.resolve();
          },
        };
        card._isGroupCapable = () => true;
        card._getGroupingMasterId = () => "media_player.living_room";
        card._getGroupingEntityId = (idx) => card.entityIds[idx];
        card._getGroupKey = (id) => {
          if (id === "media_player.kitchen") return "media_player.living_room";
          if (id === "media_player.office") return "media_player.bedroom";
          return id;
        };

        // Call _ungroupAll globally (top button behavior)
        await card._ungroupAll();

        assert.strictEqual(calls.length, 2, "Should unjoin followers of all groups");
        const unjoinedEntities = calls.map((c) => c.data.entity_id);
        assert.ok(
          unjoinedEntities.includes("media_player.kitchen"),
          "Should unjoin kitchen from living room"
        );
        assert.ok(
          unjoinedEntities.includes("media_player.office"),
          "Should unjoin office from bedroom"
        );
        assert.ok(
          !unjoinedEntities.includes("media_player.living_room"),
          "Should not unjoin living room coordinator"
        );
        assert.ok(
          !unjoinedEntities.includes("media_player.bedroom"),
          "Should not unjoin bedroom coordinator"
        );
      });

      it("renders Ungroup All in top action bar when any group exists even if active entity is solo", () => {
        const card = new YetAnotherMediaPlayerCard();
        card.setConfig({
          type: "custom:yet-another-media-player",
          entities: ["media_player.solo", "media_player.bedroom", "media_player.office"],
        });
        card._selectedIndex = 0; // Solo player is active
        card.hass = {
          states: {
            "media_player.solo": {
              entity_id: "media_player.solo",
              state: "idle",
              attributes: {
                friendly_name: "Solo Player",
                group_members: ["media_player.solo"],
                supported_features: 512,
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "playing",
              attributes: {
                friendly_name: "Bedroom",
                group_members: ["media_player.bedroom", "media_player.office"],
                supported_features: 512,
              },
            },
            "media_player.office": {
              entity_id: "media_player.office",
              state: "playing",
              attributes: {
                friendly_name: "Office",
                supported_features: 512,
              },
            },
          },
          services: {
            media_player: { unjoin: {}, join: {} },
          },
        };
        card._isGroupCapable = () => true;
        card._getGroupingMasterId = () => "media_player.solo";
        card._getGroupingEntityId = (idx) => card.entityIds[idx];
        card._getGroupKey = (id) => (id === "media_player.office" ? "media_player.bedroom" : id);
        card.getChipName = (id) => card.hass.states[id]?.attributes?.friendly_name || id;
        Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });

        const template = renderGroupingSheet.call(card);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);
        assert.ok(
          htmlContent.includes("Ungroup All"),
          "Top toolbar should display Ungroup All when any other group exists"
        );
      });

      it("renders Group All in top action bar only when NO groups exist anywhere in the card", () => {
        const card = new YetAnotherMediaPlayerCard();
        card.setConfig({
          type: "custom:yet-another-media-player",
          entities: ["media_player.living_room", "media_player.bedroom"],
        });
        card._selectedIndex = 0;
        card.hass = {
          states: {
            "media_player.living_room": {
              entity_id: "media_player.living_room",
              state: "idle",
              attributes: {
                friendly_name: "Living Room",
                group_members: ["media_player.living_room"],
                supported_features: 512,
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "idle",
              attributes: {
                friendly_name: "Bedroom",
                group_members: ["media_player.bedroom"],
                supported_features: 512,
              },
            },
          },
          services: {
            media_player: { unjoin: {}, join: {} },
          },
        };
        card._isGroupCapable = () => true;
        card._getGroupingMasterId = () => "media_player.living_room";
        card._getGroupingEntityId = (idx) => card.entityIds[idx];
        card._getGroupKey = (id) => id;
        card.getChipName = (id) => card.hass.states[id]?.attributes?.friendly_name || id;
        Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });

        const template = renderGroupingSheet.call(card);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);
        assert.ok(
          htmlContent.includes("Group All"),
          "Top toolbar should display Group All when no entities are grouped"
        );
      });

      it("renders Group All in top action bar when no entities are grouped even if another entity is unavailable", () => {
        const card = new YetAnotherMediaPlayerCard();
        card.setConfig({
          type: "custom:yet-another-media-player",
          entities: ["media_player.living_room", "media_player.bedroom", "media_player.guest_room"],
        });
        card._selectedIndex = 0;
        card.hass = {
          states: {
            "media_player.living_room": {
              entity_id: "media_player.living_room",
              state: "idle",
              attributes: {
                friendly_name: "Living Room",
                group_members: ["media_player.living_room"],
                supported_features: 512,
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "idle",
              attributes: {
                friendly_name: "Bedroom",
                group_members: ["media_player.bedroom"],
                supported_features: 512,
              },
            },
            "media_player.guest_room": {
              entity_id: "media_player.guest_room",
              state: "unavailable",
              attributes: {
                friendly_name: "Guest Room",
                group_members: [],
                supported_features: 512,
              },
            },
          },
          services: {
            media_player: { unjoin: {}, join: {} },
          },
        };
        card._isGroupCapable = (st) => Boolean(st && st.attributes?.supported_features === 512);
        card._getGroupingMasterId = () => "media_player.living_room";
        card._getGroupingEntityId = (idx) => card.entityIds[idx];
        card._getGroupKey = (id) => id;
        card.getChipName = (id) => card.hass.states[id]?.attributes?.friendly_name || id;
        Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });

        const template = renderGroupingSheet.call(card);
        assert.ok(template);
        const htmlContent = extractTemplateHtml(template);
        assert.ok(
          htmlContent.includes("Group All"),
          "Top toolbar should display Group All when no entities are grouped despite an unavailable player"
        );
        assert.ok(
          !htmlContent.includes("Ungroup All"),
          "Top toolbar should NOT display Ungroup All when no entities are grouped"
        );
      });

      it("_groupAll joins available group-capable players to active master and skips unavailable entities", async () => {
        const card = new YetAnotherMediaPlayerCard();
        card.setConfig({
          type: "custom:yet-another-media-player",
          entities: [
            "media_player.living_room",
            "media_player.bedroom",
            "media_player.guest_room",
            "media_player.playstation",
          ],
        });
        card._selectedIndex = 0;
        const calls = [];
        card.hass = {
          states: {
            "media_player.living_room": {
              entity_id: "media_player.living_room",
              state: "idle",
              attributes: {
                group_members: ["media_player.living_room"],
                supported_features: 512,
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "idle",
              attributes: {
                group_members: ["media_player.bedroom"],
                supported_features: 512,
              },
            },
            "media_player.guest_room": {
              entity_id: "media_player.guest_room",
              state: "unavailable",
              attributes: {
                group_members: [],
                supported_features: 512,
              },
            },
            "media_player.playstation": {
              entity_id: "media_player.playstation",
              state: "off",
              attributes: {
                supported_features: 0,
              },
            },
          },
          services: {
            media_player: { join: {} },
          },
          callService: (domain, service, data) => {
            calls.push({ domain, service, data });
            return Promise.resolve();
          },
        };
        card._isGroupCapable = (st) =>
          Boolean(st && (st.attributes?.supported_features & 512) !== 0);
        card._getGroupingMasterId = () => "media_player.living_room";
        card._getGroupingEntityId = (idx) => card.entityIds[idx];
        card._resolveGroupingEntityId = async (obj, id) => id;

        await card._groupAll();

        assert.strictEqual(calls.length, 1, "Should call join service once");
        assert.strictEqual(calls[0].domain, "media_player");
        assert.strictEqual(calls[0].service, "join");
        assert.strictEqual(calls[0].data.entity_id, "media_player.living_room");
        assert.deepStrictEqual(
          calls[0].data.group_members,
          ["media_player.bedroom"],
          "Should only join available group-capable bedroom, skipping unavailable guest room and non-capable playstation"
        );
      });

      it("_groupAll falls back to first available group-capable entity when active player cannot be coordinator", async () => {
        const card = new YetAnotherMediaPlayerCard();
        card.setConfig({
          type: "custom:yet-another-media-player",
          entities: [
            "media_player.playstation",
            "media_player.living_room",
            "media_player.bedroom",
          ],
        });
        card._selectedIndex = 0; // PlayStation is currently active
        const calls = [];
        card.hass = {
          states: {
            "media_player.playstation": {
              entity_id: "media_player.playstation",
              state: "on",
              attributes: {
                supported_features: 0,
              },
            },
            "media_player.living_room": {
              entity_id: "media_player.living_room",
              state: "idle",
              attributes: {
                group_members: ["media_player.living_room"],
                supported_features: 512,
              },
            },
            "media_player.bedroom": {
              entity_id: "media_player.bedroom",
              state: "idle",
              attributes: {
                group_members: ["media_player.bedroom"],
                supported_features: 512,
              },
            },
          },
          services: {
            media_player: { join: {} },
          },
          callService: (domain, service, data) => {
            calls.push({ domain, service, data });
            return Promise.resolve();
          },
        };
        card._isGroupCapable = (st) =>
          Boolean(st && (st.attributes?.supported_features & 512) !== 0);
        card._getGroupingMasterId = () => "media_player.playstation";
        card._getGroupingEntityId = (idx) => card.entityIds[idx];
        card._resolveGroupingEntityId = async (obj, id) => id;

        await card._groupAll();

        assert.strictEqual(calls.length, 1, "Should call join service once");
        assert.strictEqual(calls[0].domain, "media_player");
        assert.strictEqual(calls[0].service, "join");
        assert.strictEqual(
          calls[0].data.entity_id,
          "media_player.living_room",
          "Should elect living_room as coordinator"
        );
        assert.deepStrictEqual(
          calls[0].data.group_members,
          ["media_player.bedroom"],
          "Should join bedroom to living room coordinator"
        );
      });
    });
  });

  describe("Click Entity Name & Subheader to Make Active", () => {
    it("renders entity name and subheader with role button, tabindex, and cursor pointer", () => {
      Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
      const template = renderGroupingSheet.call(card);
      assert.ok(template);
      const htmlContent = extractTemplateHtml(template);

      assert.ok(
        htmlContent.includes('role="button"'),
        "Should have role button on clickable entity rows"
      );
      assert.ok(
        htmlContent.includes("cursor:pointer"),
        "Should have cursor:pointer for selectable entities"
      );
      assert.ok(htmlContent.includes("Living Room"), "Should render Living Room name");
      assert.ok(htmlContent.includes("Kitchen"), "Should render Kitchen name");
      assert.ok(htmlContent.includes("Bedroom"), "Should render Bedroom name");
    });

    it("invokes _onChipClick when clicking on an entity name / subheader row", () => {
      Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
      const clickedIndices = [];
      card._onChipClick = (idx) => {
        clickedIndices.push(idx);
      };

      const template = renderGroupingSheet.call(card);
      assert.ok(template);

      const fns = [];
      function collectFns(obj) {
        if (!obj) return;
        if (typeof obj === "function") {
          fns.push(obj);
        } else if (Array.isArray(obj)) {
          obj.forEach(collectFns);
        } else if (typeof obj === "object" && obj.values) {
          collectFns(obj.values);
        }
      }
      collectFns(template.values);

      // Invoke functions simulating click events
      for (const fn of fns) {
        try {
          fn({ stopPropagation() {} });
        } catch (err) {
          // Ignore unrelated template functions
          void err;
        }
      }

      // Should have triggered _onChipClick for living_room (0), kitchen (1), and bedroom (2)
      assert.ok(clickedIndices.includes(0), "Should be able to select Living Room (idx 0)");
      assert.ok(clickedIndices.includes(1), "Should be able to select Kitchen (idx 1)");
      assert.ok(clickedIndices.includes(2), "Should be able to select Bedroom (idx 2)");
    });

    it("invokes _onChipClick when pressing Enter or Space on an entity name / subheader", () => {
      Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
      const keydownIndices = [];
      card._onChipClick = (idx) => {
        keydownIndices.push(idx);
      };

      const template = renderGroupingSheet.call(card);
      assert.ok(template);

      const fns = [];
      function collectFns(obj) {
        if (!obj) return;
        if (typeof obj === "function") {
          fns.push(obj);
        } else if (Array.isArray(obj)) {
          obj.forEach(collectFns);
        } else if (typeof obj === "object" && obj.values) {
          collectFns(obj.values);
        }
      }
      collectFns(template.values);

      // Test Enter key
      for (const fn of fns) {
        try {
          fn({ key: "Enter", preventDefault() {}, stopPropagation() {} });
        } catch (err) {
          // Ignore unrelated template functions
          void err;
        }
      }
      assert.ok(keydownIndices.includes(1), "Should select Kitchen on Enter key");

      // Test Space key
      keydownIndices.length = 0;
      for (const fn of fns) {
        try {
          fn({ key: " ", preventDefault() {}, stopPropagation() {} });
        } catch (err) {
          // Ignore unrelated template functions
          void err;
        }
      }
      assert.ok(keydownIndices.includes(2), "Should select Bedroom on Space key");
    });

    it("invokes _onChipClick when clicking on the group card title", () => {
      Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
      const clickedIndices = [];
      card._onChipClick = (idx) => {
        clickedIndices.push(idx);
      };

      const template = renderGroupingSheet.call(card);
      assert.ok(template);

      const fns = [];
      function collectFns(obj) {
        if (!obj) return;
        if (typeof obj === "function") {
          fns.push(obj);
        } else if (Array.isArray(obj)) {
          obj.forEach(collectFns);
        } else if (typeof obj === "object" && obj.values) {
          collectFns(obj.values);
        }
      }
      collectFns(template.values);

      for (const fn of fns) {
        try {
          fn({ stopPropagation() {} });
        } catch (err) {
          // Ignore unrelated template functions
          void err;
        }
      }

      // Group master is living_room (index 0)
      assert.ok(clickedIndices.includes(0), "Should select group master on group card click");
    });

    it("scrolls group list containers back to the top when _scrollGroupingListToTop is invoked", () => {
      let scrollListCalled = false;
      const mockList = {
        scrollTo: (opts) => {
          if (opts.top === 0) scrollListCalled = true;
        },
        scrollTop: 100,
      };
      const mockSheet = {
        scrollTop: 150,
      };

      card.renderRoot = {
        querySelector: (sel) => {
          if (sel === ".group-list-scroll") return mockList;
          if (sel === ".entity-options-sheet") return mockSheet;
          return null;
        },
      };

      card._scrollGroupingListToTop();

      assert.strictEqual(
        scrollListCalled,
        true,
        "Should call scrollTo with top: 0 on group-list-scroll"
      );
      assert.strictEqual(
        mockSheet.scrollTop,
        0,
        "Should reset scrollTop to 0 on entity-options-sheet when scrollTo is not available"
      );
    });

    it("selects entity and scrolls to top when _selectEntityFromGrouping is invoked", async () => {
      let chipClicked = null;
      let scrollCount = 0;
      card._onChipClick = (idx) => {
        chipClicked = idx;
      };
      card._scrollGroupingListToTop = () => {
        scrollCount++;
      };
      Object.defineProperty(card, "updateComplete", {
        value: Promise.resolve(),
        configurable: true,
      });

      card._selectEntityFromGrouping(1);

      assert.strictEqual(chipClicked, 1, "Should invoke _onChipClick with target index");
      assert.strictEqual(scrollCount, 1, "Should immediately call _scrollGroupingListToTop");

      await card.updateComplete;
      assert.strictEqual(
        scrollCount,
        2,
        "Should call _scrollGroupingListToTop again after updateComplete settles"
      );
    });

    it("applies just-moved feedback class on the selected entity row and group card", () => {
      Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });

      // Before selection
      let template = renderGroupingSheet.call(card);
      let htmlContent = extractTemplateHtml(template);
      assert.strictEqual(
        htmlContent.includes("just-moved"),
        false,
        "Should not have just-moved class before selection"
      );

      // Select kitchen (media_player.kitchen)
      card._justSelectedGroupingEntityId = "media_player.kitchen";
      template = renderGroupingSheet.call(card);
      htmlContent = extractTemplateHtml(template);

      assert.ok(
        htmlContent.includes("just-moved"),
        "Should apply just-moved class to the selected entity and its group card"
      );
    });

    it("sets _justSelectedGroupingEntityId on selection and clears it after timeout", async () => {
      card._scrollGroupingListToTop = () => {};
      Object.defineProperty(card, "updateComplete", {
        value: Promise.resolve(),
        configurable: true,
      });

      card._selectEntityFromGrouping(2); // media_player.bedroom
      assert.strictEqual(
        card._justSelectedGroupingEntityId,
        "media_player.bedroom",
        "Should set _justSelectedGroupingEntityId to target entity ID"
      );
      assert.ok(card._justSelectedGroupingTimeout, "Should create timer to clear indicator");

      // Fast-forward or wait for timeout
      await new Promise((r) => setTimeout(r, GROUP_SELECTION_FEEDBACK_DURATION_MS + 100));
      assert.strictEqual(
        card._justSelectedGroupingEntityId,
        null,
        "Should clear _justSelectedGroupingEntityId after timeout"
      );
    });
  });

  describe("Seamless Joining Established Group from Selected Player", () => {
    /** @type {any} */
    let card;
    let servicesCalled;

    beforeEach(() => {
      card = new YetAnotherMediaPlayerCard();
      servicesCalled = [];
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: ["media_player.office", "media_player.kitchen", "media_player.bedroom"],
      });
      card.hass = {
        states: {
          "media_player.office": {
            entity_id: "media_player.office",
            state: "idle",
            attributes: {
              friendly_name: "Office",
              group_members: ["media_player.office", "media_player.kitchen"],
              supported_features: 512,
            },
          },
          "media_player.kitchen": {
            entity_id: "media_player.kitchen",
            state: "idle",
            attributes: {
              friendly_name: "Kitchen",
              group_members: ["media_player.office", "media_player.kitchen"],
              supported_features: 512,
            },
          },
          "media_player.bedroom": {
            entity_id: "media_player.bedroom",
            state: "idle",
            attributes: {
              friendly_name: "Bedroom",
              group_members: ["media_player.bedroom"],
              supported_features: 512,
            },
          },
        },
        services: {
          media_player: {
            join: {},
            unjoin: {},
          },
        },
        callService: async (domain, service, data) => {
          servicesCalled.push({ domain, service, data });
          return { success: true };
        },
      };
      card._selectedIndex = 2; // Bedroom selected
      card._isGroupCapable = () => true;
      card.getChipName = (id) => card.hass.states[id]?.attributes?.friendly_name || id;
      card._getGroupingEntityId = (idx) => card.entityIds[idx];
      card._getGroupingEntityIdByEntityId = (id) => id;
    });

    it("marks group members unavailable in _getGroupPlayerState when bedroom and established group play different media", () => {
      card.hass.states["media_player.bedroom"].state = "playing";
      card.hass.states["media_player.bedroom"].attributes.media_title = "Jazz Album";
      card.hass.states["media_player.office"].state = "playing";
      card.hass.states["media_player.office"].attributes.media_title = "Rock Station";
      card.hass.states["media_player.kitchen"].state = "playing";
      card.hass.states["media_player.kitchen"].attributes.media_title = "Rock Station";

      const masterState = card.hass.states["media_player.bedroom"];
      const officeState = card._getGroupPlayerState(
        "media_player.office",
        "media_player.bedroom",
        "media_player.bedroom",
        masterState,
        "media_player.bedroom"
      );
      assert.strictEqual(
        officeState.isBusy,
        true,
        "Office should be busy due to playback conflict"
      );
      assert.strictEqual(officeState.disabled, true, "Office action should be disabled");
      assert.strictEqual(officeState.tooltip, "Player is unavailable");

      const kitchenState = card._getGroupPlayerState(
        "media_player.kitchen",
        "media_player.bedroom",
        "media_player.bedroom",
        masterState,
        "media_player.bedroom"
      );
      assert.strictEqual(
        kitchenState.isBusy,
        true,
        "Kitchen should be busy due to playback conflict"
      );
      assert.strictEqual(kitchenState.disabled, true, "Kitchen action should be disabled");
      assert.strictEqual(kitchenState.tooltip, "Player is unavailable");
    });

    it("allows joining in _getGroupPlayerState when bedroom is playing and established group is idle", () => {
      card.hass.states["media_player.bedroom"].state = "playing";
      card.hass.states["media_player.bedroom"].attributes.media_title = "Jazz Album";
      card.hass.states["media_player.office"].state = "idle";
      card.hass.states["media_player.kitchen"].state = "idle";

      const masterState = card.hass.states["media_player.bedroom"];
      const officeState = card._getGroupPlayerState(
        "media_player.office",
        "media_player.bedroom",
        "media_player.bedroom",
        masterState,
        "media_player.bedroom"
      );
      assert.strictEqual(officeState.isBusy, false, "Office should not be busy");
      assert.strictEqual(officeState.disabled, false, "Office action should be enabled");
      assert.strictEqual(officeState.tooltip, "Join");
    });

    it("allows joining in _getGroupPlayerState when established group is playing and bedroom is idle", () => {
      card.hass.states["media_player.bedroom"].state = "idle";
      card.hass.states["media_player.office"].state = "playing";
      card.hass.states["media_player.office"].attributes.media_title = "Rock Station";
      card.hass.states["media_player.kitchen"].state = "playing";
      card.hass.states["media_player.kitchen"].attributes.media_title = "Rock Station";

      const masterState = card.hass.states["media_player.bedroom"];
      const officeState = card._getGroupPlayerState(
        "media_player.office",
        "media_player.bedroom",
        "media_player.bedroom",
        masterState,
        "media_player.bedroom"
      );
      assert.strictEqual(officeState.isBusy, false, "Office should not be busy");
      assert.strictEqual(officeState.disabled, false, "Office action should be enabled");
      assert.strictEqual(officeState.tooltip, "Join");
    });

    it("allows joining in _getGroupPlayerState when both are playing the same media", () => {
      card.hass.states["media_player.bedroom"].state = "playing";
      card.hass.states["media_player.bedroom"].attributes.media_title = "Synced Stream";
      card.hass.states["media_player.office"].state = "playing";
      card.hass.states["media_player.office"].attributes.media_title = "Synced Stream";

      const masterState = card.hass.states["media_player.bedroom"];
      const officeState = card._getGroupPlayerState(
        "media_player.office",
        "media_player.bedroom",
        "media_player.bedroom",
        masterState,
        "media_player.bedroom"
      );
      assert.strictEqual(
        officeState.isBusy,
        false,
        "Office should not be busy when playing same media"
      );
      assert.strictEqual(officeState.disabled, false, "Office action should be enabled");
    });

    it("prevents join in _toggleGroup if playback conflict exists", async () => {
      card.hass.states["media_player.bedroom"].state = "playing";
      card.hass.states["media_player.bedroom"].attributes.media_title = "Song A";
      card.hass.states["media_player.office"].state = "playing";
      card.hass.states["media_player.office"].attributes.media_title = "Song B";

      await card._toggleGroup("media_player.office");
      assert.strictEqual(servicesCalled.length, 0, "No join service should be called on conflict");
    });

    it("joins established group to bedroom when bedroom is playing and group is idle", async () => {
      card.hass.states["media_player.bedroom"].state = "playing";
      card.hass.states["media_player.bedroom"].attributes.media_title = "Bedroom Groove";
      card.hass.states["media_player.office"].state = "idle";
      card.hass.states["media_player.kitchen"].state = "idle";

      await card._toggleGroup("media_player.office");

      const joinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "join"
      );
      assert.strictEqual(joinCalls.length, 1, "Should call media_player.join");
      assert.strictEqual(
        joinCalls[0].data.entity_id,
        "media_player.bedroom",
        "Bedroom should be coordinator"
      );
      assert.deepStrictEqual(
        joinCalls[0].data.group_members,
        ["media_player.office", "media_player.kitchen"],
        "Should join entire office group into bedroom"
      );
      assert.strictEqual(card._lastGroupingMasterId, "media_player.bedroom");
    });

    it("joins bedroom into established group when group is playing and bedroom is idle", async () => {
      card.hass.states["media_player.bedroom"].state = "idle";
      card.hass.states["media_player.office"].state = "playing";
      card.hass.states["media_player.office"].attributes.media_title = "Office Hits";
      card.hass.states["media_player.kitchen"].state = "playing";

      await card._toggleGroup("media_player.office");

      const joinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "join"
      );
      assert.strictEqual(joinCalls.length, 1, "Should call media_player.join");
      assert.strictEqual(
        joinCalls[0].data.entity_id,
        "media_player.office",
        "Office should be coordinator"
      );
      assert.deepStrictEqual(
        joinCalls[0].data.group_members,
        ["media_player.bedroom"],
        "Should join bedroom into office group"
      );
      assert.strictEqual(card._lastGroupingMasterId, "media_player.office");
    });

    it("seamlessly joins into established group when clicking a follower player (kitchen)", async () => {
      card.hass.states["media_player.bedroom"].state = "idle";
      card.hass.states["media_player.office"].state = "playing";
      card.hass.states["media_player.kitchen"].state = "playing";

      // Click on Kitchen instead of Office
      await card._toggleGroup("media_player.kitchen");

      const joinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "join"
      );
      assert.strictEqual(joinCalls.length, 1, "Should call media_player.join");
      assert.strictEqual(
        joinCalls[0].data.entity_id,
        "media_player.office",
        "Office should be coordinator"
      );
      assert.deepStrictEqual(joinCalls[0].data.group_members, ["media_player.bedroom"]);
      assert.strictEqual(card._lastGroupingMasterId, "media_player.office");
    });

    it("joins bedroom into established group when neither is playing", async () => {
      card.hass.states["media_player.bedroom"].state = "idle";
      card.hass.states["media_player.office"].state = "idle";
      card.hass.states["media_player.kitchen"].state = "idle";

      await card._toggleGroup("media_player.office");

      const joinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "join"
      );
      assert.strictEqual(joinCalls.length, 1, "Should call media_player.join");
      assert.strictEqual(
        joinCalls[0].data.entity_id,
        "media_player.office",
        "Office should be coordinator"
      );
      assert.deepStrictEqual(joinCalls[0].data.group_members, ["media_player.bedroom"]);
      assert.strictEqual(card._lastGroupingMasterId, "media_player.office");
    });

    it("renders grouped-card-join-btn and minus buttons inside group card in device-group-sheet", () => {
      // 1. Conflict case
      card.hass.states["media_player.bedroom"].state = "playing";
      card.hass.states["media_player.bedroom"].attributes.media_title = "Song A";
      card.hass.states["media_player.office"].state = "playing";
      card.hass.states["media_player.office"].attributes.media_title = "Song B";
      card.hass.states["media_player.kitchen"].state = "playing";

      let template = renderGroupingSheet.call(card);
      let htmlContent = extractTemplateHtml(template);
      assert.ok(
        htmlContent.includes("grouped-card-join-btn"),
        "Should render grouped-card-join-btn in card actions"
      );
      assert.ok(
        htmlContent.includes("Player is unavailable"),
        "Should display Player is unavailable tooltip when in conflict"
      );
      assert.ok(
        htmlContent.includes("mdi:minus-circle-outline"),
        "Should render minus buttons inside group card"
      );

      // 2. Clear case (bedroom playing, group idle)
      card.hass.states["media_player.office"].state = "idle";
      card.hass.states["media_player.kitchen"].state = "idle";

      template = renderGroupingSheet.call(card);
      htmlContent = extractTemplateHtml(template);
      assert.ok(
        htmlContent.includes("grouped-card-join-btn"),
        "Should render grouped-card-join-btn in card actions"
      );
      assert.ok(
        htmlContent.includes("Join With Group"),
        "Should have Join With Group tooltip on join button when clear"
      );
    });

    it("unjoins a follower player from an established group via _unjoinGroupMember", async () => {
      await card._unjoinGroupMember("media_player.kitchen");

      const unjoinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "unjoin"
      );
      assert.strictEqual(unjoinCalls.length, 1, "Should call media_player.unjoin");
      assert.strictEqual(
        unjoinCalls[0].data.entity_id,
        "media_player.kitchen",
        "Should unjoin kitchen"
      );
    });

    it("transfers playback to successor and regroups remaining followers with auto-close when unjoining master", async () => {
      card.setConfig({
        type: "custom:yet-another-media-player",
        entities: [
          "media_player.office",
          "media_player.kitchen",
          "media_player.bedroom",
          "media_player.patio",
        ],
      });
      card.hass.states["media_player.patio"] = {
        entity_id: "media_player.patio",
        state: "playing",
        attributes: {
          friendly_name: "Patio",
          group_members: ["media_player.office", "media_player.kitchen", "media_player.patio"],
          supported_features: 512,
          app_id: "music_assistant",
        },
      };
      card.hass.states["media_player.office"].attributes.group_members = [
        "media_player.office",
        "media_player.kitchen",
        "media_player.patio",
      ];
      card.hass.states["media_player.kitchen"].attributes.group_members = [
        "media_player.office",
        "media_player.kitchen",
        "media_player.patio",
      ];
      card.hass.states["media_player.office"].attributes.app_id = "music_assistant";
      card.hass.states["media_player.kitchen"].attributes.app_id = "music_assistant";
      card.hass.services.music_assistant = {
        transfer_queue: {},
      };
      card._selectedIndex = 2; // Bedroom selected

      await card._unjoinGroupMember("media_player.office");

      const transferCalls = servicesCalled.filter(
        (s) => s.domain === "music_assistant" && s.service === "transfer_queue"
      );
      assert.strictEqual(transferCalls.length, 1, "Should call music_assistant.transfer_queue");
      assert.strictEqual(
        transferCalls[0].data.source_player || transferCalls[0].data.queue_id,
        "media_player.office"
      );
      assert.strictEqual(
        transferCalls[0].data.entity_id || transferCalls[0].data.target_player,
        "media_player.kitchen"
      );

      const joinCalls = servicesCalled.filter(
        (s) => s.domain === "media_player" && s.service === "join"
      );
      assert.strictEqual(joinCalls.length, 1, "Should regroup remaining members");
      assert.strictEqual(joinCalls[0].data.entity_id, "media_player.kitchen");
      assert.deepStrictEqual(joinCalls[0].data.group_members, ["media_player.patio"]);

      // Verify status message is success and not blank
      assert.strictEqual(card._transferQueueStatus?.type, "success");
      assert.ok(
        card._transferQueueStatus?.message?.includes("Kitchen"),
        `Status message should include successor name 'Kitchen', got: ${card._transferQueueStatus?.message}`
      );
      assert.strictEqual(
        card._transferQueueStatus?.message?.includes("undefined") ||
          card._transferQueueStatus?.message?.endsWith("to "),
        false,
        "Status message must not contain undefined or blank player"
      );

      // Verify auto-close timer was scheduled
      assert.ok(
        card._queueController.transferQueueAutoCloseTimer,
        "Auto-close timer should be scheduled"
      );

      // Verify selected index was not hijacked to kitchen (preventAutoSelect)
      assert.strictEqual(card._selectedIndex, 2, "Bedroom should remain selected player");
    });

    it("transfers playback to sole follower with auto-close when unjoining master", async () => {
      card.hass.states["media_player.office"].attributes.group_members = [
        "media_player.office",
        "media_player.kitchen",
      ];
      card.hass.states["media_player.kitchen"].attributes.group_members = [
        "media_player.office",
        "media_player.kitchen",
      ];
      card.hass.states["media_player.office"].attributes.app_id = "music_assistant";
      card.hass.states["media_player.kitchen"].attributes.app_id = "music_assistant";
      card.hass.services.music_assistant = {
        transfer_queue: {},
      };
      card._selectedIndex = 2; // Bedroom selected

      await card._unjoinGroupMember("media_player.office");

      const transferCalls = servicesCalled.filter(
        (s) => s.domain === "music_assistant" && s.service === "transfer_queue"
      );
      assert.strictEqual(transferCalls.length, 1, "Should call music_assistant.transfer_queue");

      // Verify status message is success and not blank
      assert.strictEqual(card._transferQueueStatus?.type, "success");
      assert.ok(
        card._transferQueueStatus?.message?.includes("Kitchen"),
        `Status message should include successor name 'Kitchen', got: ${card._transferQueueStatus?.message}`
      );

      // Verify auto-close timer was scheduled
      assert.ok(
        card._queueController.transferQueueAutoCloseTimer,
        "Auto-close timer should be scheduled"
      );
    });

    it("renders ungrouped standalone players with enabled join button when available", () => {
      // Bedroom active, Office is ungrouped standalone, Kitchen is ungrouped standalone
      card.hass.states["media_player.bedroom"].attributes.group_members = ["media_player.bedroom"];
      card.hass.states["media_player.office"].attributes.group_members = ["media_player.office"];
      card.hass.states["media_player.kitchen"].attributes.group_members = ["media_player.kitchen"];

      const template = renderGroupingSheet.call(card);
      const htmlContent = extractTemplateHtml(template);

      assert.ok(htmlContent.includes("Join"), "Should include Join tooltip");

      function findRow(obj, name) {
        if (!obj) return null;
        if (typeof obj === "object" && obj.strings && Array.isArray(obj.values)) {
          if (obj.values.some((v) => typeof v === "string" && v.includes(name))) {
            return obj;
          }
        }
        if (Array.isArray(obj)) {
          for (const item of obj) {
            const res = findRow(item, name);
            if (res) return res;
          }
        } else if (typeof obj === "object" && obj.values) {
          return findRow(obj.values, name);
        }
        return null;
      }

      const officeRow = findRow(template.values, "Office");
      assert.ok(officeRow, "Office row should be found in template");
      const officeHtml = extractTemplateHtml(officeRow);
      assert.ok(
        officeHtml.includes("group-toggle-btn"),
        "Office row should render group-toggle-btn"
      );
      assert.strictEqual(
        officeHtml.includes('disabled=""') || officeHtml.includes("disabled "),
        false,
        "Office toggle button should not be disabled"
      );
    });
  });

  describe("Grouping Entity Lookup Precedence", () => {
    it("prioritizes exact entity_id match over music_assistant_entity cross-reference in _findEntityObjByAnyId", () => {
      const testCard = new YetAnotherMediaPlayerCard();
      testCard.setConfig({
        type: "custom:yet-another-media-player",
        entities: [
          {
            entity_id: "media_player.living_room_apple_tv",
            music_assistant_entity: "media_player.kitchen_homepod_2",
          },
          {
            entity_id: "media_player.kitchen_homepod_2",
          },
        ],
      });

      const found = testCard._findEntityObjByAnyId("media_player.kitchen_homepod_2");
      assert.ok(found, "Should find entity");
      assert.strictEqual(
        found.entity_id,
        "media_player.kitchen_homepod_2",
        "Should prioritize exact entity_id match over cross-referenced music_assistant_entity"
      );
    });

    it("falls back to music_assistant_entity in _findEntityObjByAnyId when no exact entity_id matches", () => {
      const testCard = new YetAnotherMediaPlayerCard();
      testCard.setConfig({
        type: "custom:yet-another-media-player",
        entities: [
          {
            entity_id: "media_player.living_room_apple_tv",
            music_assistant_entity: "media_player.external_mass",
          },
        ],
      });

      const found = testCard._findEntityObjByAnyId("media_player.external_mass");
      assert.ok(found, "Should find entity");
      assert.strictEqual(found.entity_id, "media_player.living_room_apple_tv");
    });

    it("prioritizes exact entityId match for masterGroupingId in _getGroupKey", () => {
      const testCard = new YetAnotherMediaPlayerCard();
      testCard.setConfig({
        type: "custom:yet-another-media-player",
        entities: [
          {
            entity_id: "media_player.living_room_apple_tv",
            music_assistant_entity: "media_player.kitchen_homepod_2",
          },
          {
            entity_id: "media_player.bedroom",
          },
          {
            entity_id: "media_player.kitchen_homepod_2",
          },
        ],
      });

      testCard.hass = {
        states: {
          "media_player.living_room_apple_tv": {
            entity_id: "media_player.living_room_apple_tv",
            state: "idle",
            attributes: {},
          },
          "media_player.kitchen_homepod_2": {
            entity_id: "media_player.kitchen_homepod_2",
            state: "playing",
            attributes: {
              group_members: ["media_player.kitchen_homepod_2", "media_player.bedroom"],
              supported_features: 512,
            },
          },
          "media_player.bedroom": {
            entity_id: "media_player.bedroom",
            state: "playing",
            attributes: {
              group_members: ["media_player.kitchen_homepod_2", "media_player.bedroom"],
              supported_features: 512,
            },
          },
        },
      };

      testCard._isGroupCapable = () => true;

      const groupKey = testCard._getGroupKey("media_player.kitchen_homepod_2");
      assert.strictEqual(
        groupKey,
        "media_player.kitchen_homepod_2",
        "Master entity ID in group key should resolve directly to kitchen_homepod_2"
      );
    });

    it("prioritizes exact entityId match for successorGroupId during coordinator handoff", async () => {
      const testCard = new YetAnotherMediaPlayerCard();
      testCard.setConfig({
        type: "custom:yet-another-media-player",
        entities: [
          {
            entity_id: "media_player.living_room_apple_tv",
            music_assistant_entity: "media_player.kitchen_homepod_2",
          },
          {
            entity_id: "media_player.office",
          },
          {
            entity_id: "media_player.kitchen_homepod_2",
          },
        ],
      });

      let transferredTarget = null;
      testCard._transferQueueTo = (payload) => {
        transferredTarget = payload;
        return Promise.resolve();
      };
      testCard._transferQueueStatus = { type: "success", message: "Success" };

      await testCard._handoffCoordinator({
        remainingMembers: ["media_player.kitchen_homepod_2"],
        sourceMaId: "media_player.office",
        preventAutoSelect: false,
      });

      assert.ok(transferredTarget, "Should transfer queue");
      assert.strictEqual(
        transferredTarget.entityId,
        "media_player.kitchen_homepod_2",
        "Successor should be kitchen_homepod_2, not living_room_apple_tv"
      );
    });
  });

  describe("Group Players Playing Indicator", () => {
    /**
     * @param {any} obj
     * @param {string} name
     */
    function findPlayerRowByName(obj, name) {
      if (!obj) return null;
      if (typeof obj === "object" && obj.strings && Array.isArray(obj.values)) {
        if (obj.values.some((v) => typeof v === "string" && v.includes(name))) {
          return obj;
        }
      }
      if (Array.isArray(obj)) {
        for (const item of obj) {
          const res = findPlayerRowByName(item, name);
          if (res) return res;
        }
      } else if (typeof obj === "object" && obj.values) {
        return findPlayerRowByName(obj.values, name);
      }
      return null;
    }

    it("renders playing indicator in aligned slot left of volume in list mode when playing", () => {
      Object.defineProperty(card, "_isGridMode", { value: false, configurable: true });
      card.hass.states["media_player.kitchen"].state = "playing";
      card.hass.states["media_player.bedroom"].state = "idle";

      const template = renderGroupingSheet.call(card);
      const kitchenRow = findPlayerRowByName(template.values, "Kitchen");
      const bedroomRow = findPlayerRowByName(template.values, "Bedroom");

      assert.ok(kitchenRow, "Kitchen row should be rendered");
      assert.ok(bedroomRow, "Bedroom row should be rendered");

      const kitchenHtml = extractTemplateHtml(kitchenRow);
      const bedroomHtml = extractTemplateHtml(bedroomRow);

      assert.ok(
        kitchenHtml.includes("group-player-playing-slot"),
        "List mode row should render group-player-playing-slot"
      );
      assert.ok(
        bedroomHtml.includes("group-player-playing-slot"),
        "Idle list mode row should also render group-player-playing-slot for column alignment"
      );
      assert.ok(
        kitchenHtml.includes("group-player-playing-indicator"),
        "Playing entity should render group-player-playing-indicator in list mode"
      );
      assert.strictEqual(
        bedroomHtml.includes("group-player-playing-indicator"),
        false,
        "Idle entity should not render group-player-playing-indicator in list mode"
      );
    });

    it("renders inline playing indicator next to entity name in grid mode when playing", () => {
      Object.defineProperty(card, "_isGridMode", { value: true, configurable: true });
      card.hass.states["media_player.kitchen"].state = "buffering";
      card.hass.states["media_player.bedroom"].state = "paused";

      const template = renderGroupingSheet.call(card);
      const kitchenRow = findPlayerRowByName(template.values, "Kitchen");
      const bedroomRow = findPlayerRowByName(template.values, "Bedroom");

      assert.ok(kitchenRow, "Kitchen grid item should be rendered");
      assert.ok(bedroomRow, "Bedroom grid item should be rendered");

      const kitchenHtml = extractTemplateHtml(kitchenRow);
      const bedroomHtml = extractTemplateHtml(bedroomRow);

      assert.ok(
        kitchenHtml.includes("group-player-playing-indicator"),
        "Buffering entity should render group-player-playing-indicator in grid mode"
      );
      assert.strictEqual(
        bedroomHtml.includes("group-player-playing-indicator"),
        false,
        "Paused entity should not render group-player-playing-indicator in grid mode"
      );
    });
  });
});
