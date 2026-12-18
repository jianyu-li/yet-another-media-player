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
const { renderMainMenu, partitionQuickBarItems, collectBuiltInMenuItems } =
  await import("../src/sheets/options-sheet.js");
const {
  BUILT_IN_MENU_OPTIONS,
  BUILT_IN_MENU_OPTION_SEARCH_KEYS,
  CANONICAL_MENU_OPTION_MAP,
  getBuiltInMenuEditorOptions,
  normalizeMenuQuickBar,
} = await import("../src/constants.js");
const { localize } = await import("../src/localize/localize.js");

/**
 * Recursively collect string values from a Lit TemplateResult tree.
 * @param {any} node
 * @returns {string[]}
 */
const collectTemplateStrings = (node) => {
  if (typeof node === "string") return [node];
  if (Array.isArray(node)) return node.flatMap(collectTemplateStrings);
  if (node && typeof node === "object" && Array.isArray(node.values)) {
    return node.values.flatMap(collectTemplateStrings);
  }
  return [];
};

/**
 * Find a nested Lit TemplateResult whose static strings or interpolated values include a marker.
 * @param {any} node
 * @param {string} marker
 * @returns {any}
 */
const findTemplateByMarker = (node, marker) => {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findTemplateByMarker(item, marker);
      if (found) return found;
    }
    return null;
  }
  if (node && typeof node === "object" && Array.isArray(node.values)) {
    if (
      (Array.isArray(node.strings) &&
        node.strings.some((/** @type {string} */ s) => s.includes(marker))) ||
      node.values.some((/** @type {any} */ v) => typeof v === "string" && v.includes(marker))
    ) {
      return node;
    }
    for (const val of node.values) {
      const found = findTemplateByMarker(val, marker);
      if (found) return found;
    }
  }
  return null;
};

describe("Menu Item Labels", () => {
  let card;

  beforeEach(() => {
    card = new YetAnotherMediaPlayerCard();
    card._selectedIndex = 0;
    card.hass = {
      states: {
        "media_player.living_room": {
          entity_id: "media_player.living_room",
          state: "playing",
          attributes: {
            friendly_name: "Living Room Speaker",
            supported_features: 524288,
          },
        },
      },
    };
  });

  it("has correct English localization for menu items", () => {
    assert.equal(localize("card.menu.remote_controls"), "Remote");
    assert.equal(localize("card.menu.remote_control"), "Remote");
    assert.equal(localize("card.menu.show_lyrics"), "Lyrics");
    assert.equal(localize("card.menu.hide_lyrics"), "Hide Lyrics");
  });

  it("renders Remote and Lyrics in menu when lyrics inactive", () => {
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
    });
    card._hasRemoteControlSupport = () => true;
    card._renderGroupingMenuOption = () => null;
    card._lyricsActive = false;

    const templateResult = renderMainMenu.call(card, [], [], false);
    assert.ok(templateResult !== null && typeof templateResult === "object");

    const labels = collectTemplateStrings(templateResult);

    assert.ok(labels.includes("Remote"), "Menu should contain 'Remote'");
    assert.ok(labels.includes("Lyrics"), "Menu should contain 'Lyrics'");
    assert.ok(!labels.includes("Remote Control"), "Menu should not contain 'Remote Control'");
    assert.ok(!labels.includes("Show Lyrics"), "Menu should not contain 'Show Lyrics'");
  });

  it("renders Hide Lyrics in menu when lyrics active", () => {
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
    });
    card._hasRemoteControlSupport = () => true;
    card._renderGroupingMenuOption = () => null;
    card._lyricsActive = true;

    const templateResult = renderMainMenu.call(card, [], [], false);
    assert.ok(templateResult !== null && typeof templateResult === "object");

    const labels = collectTemplateStrings(templateResult);

    assert.ok(labels.includes("Remote"), "Menu should contain 'Remote'");
    assert.ok(labels.includes("Hide Lyrics"), "Menu should contain 'Hide Lyrics'");
    assert.ok(!labels.includes("Lyrics"), "Menu should not contain 'Lyrics' when active");
  });

  it("places custom menu_quick_bar items in Quick Bar in order and moves remaining items to tiles", () => {
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_quick_bar: ["search", "players"],
    });
    card._hasRemoteControlSupport = () => false;
    card._lyricsActive = false;

    const templateResult = renderMainMenu.call(card, [], [], false);
    const quickBarNode = findTemplateByMarker(templateResult, "menu-quick-bar");
    const tileGridNode = findTemplateByMarker(templateResult, "menu-tile-grid");

    assert.ok(quickBarNode, "Quick Bar should be rendered");
    assert.ok(tileGridNode, "Tile grid should be rendered");

    const quickLabels = collectTemplateStrings(quickBarNode).filter(
      (s) => s && !s.startsWith("mdi:") && s !== "is-active"
    );
    const tileLabels = collectTemplateStrings(tileGridNode);

    assert.deepEqual(quickLabels, ["Search", "Players"]);
    assert.ok(tileLabels.includes("More Info"));
    assert.ok(tileLabels.includes("Lyrics"));
    assert.ok(tileLabels.includes("Full Screen"));
    assert.ok(!tileLabels.includes("Search"));
    assert.ok(!tileLabels.includes("Players"));

    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_quick_bar: [],
    });
    const emptyQuickBarResult = renderMainMenu.call(card, [], [], false);
    assert.equal(findTemplateByMarker(emptyQuickBarResult, "menu-quick-bar"), null);
    const allTilesNode = findTemplateByMarker(emptyQuickBarResult, "menu-tile-grid");
    const allTileLabels = collectTemplateStrings(allTilesNode);
    assert.ok(allTileLabels.includes("More Info"));
    assert.ok(allTileLabels.includes("Search"));
    assert.ok(allTileLabels.includes("Lyrics"));
    assert.ok(allTileLabels.includes("Full Screen"));
  });

  it("pins matching custom menuOnlyActions to Quick Bar and removes them from Actions section", () => {
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_quick_bar: ["chill_radio", "custom_nav", "Toggle Party"],
    });
    card._hasRemoteControlSupport = () => false;
    card._lyricsActive = false;

    const menuOnlyActions = [
      {
        idx: 0,
        action: { id: "chill_radio", name: "Chill Radio", icon: "mdi:radio" },
      },
      {
        idx: 1,
        action: { action: "custom_nav", name: "Open Queue", icon: "mdi:playlist-music" },
      },
      {
        idx: 2,
        action: { service: "script.party", name: "Toggle Party", icon: "mdi:party-popper" },
      },
      {
        idx: 3,
        action: { id: "sleep_timer", name: "Sleep Timer", icon: "mdi:timer" },
      },
    ];

    const templateResult = renderMainMenu.call(card, [], menuOnlyActions, false);
    const quickBarNode = findTemplateByMarker(templateResult, "menu-quick-bar");
    const customGridNode = findTemplateByMarker(templateResult, "menu-custom-grid");

    assert.ok(quickBarNode, "Quick Bar should be rendered");
    assert.ok(customGridNode, "Remaining custom actions grid should be rendered");

    const quickLabels = collectTemplateStrings(quickBarNode).filter(
      (s) => s && !s.startsWith("mdi:") && s !== "is-active"
    );
    const remainingLabels = collectTemplateStrings(customGridNode);

    assert.deepEqual(quickLabels, ["Chill Radio", "Open Queue", "Toggle Party"]);
    assert.ok(remainingLabels.includes("Sleep Timer"));
    assert.ok(!remainingLabels.includes("Chill Radio"));
    assert.ok(!remainingLabels.includes("Open Queue"));
    assert.ok(!remainingLabels.includes("Toggle Party"));
  });

  it("partitions built-in and custom actions cleanly in partitionQuickBarItems", () => {
    const builtIn = [
      {
        id: "search",
        label: "Search",
        icon: "mdi:magnify",
        kind: /** @type {const} */ ("sheet"),
        section: /** @type {const} */ ("media"),
        onClick: () => {},
      },
      {
        id: "lyrics",
        label: "Lyrics",
        icon: "mdi:script-text-outline",
        kind: /** @type {const} */ ("quick"),
        section: /** @type {const} */ ("display"),
        isToggle: true,
        active: true,
        onClick: () => {},
      },
    ];
    const custom = [
      { idx: 0, action: { action: "navigate" }, label: "Dash", onClick: () => {} },
      { idx: 1, action: { id: "extra" }, label: "Extra", onClick: () => {} },
    ];

    const res = partitionQuickBarItems(builtIn, custom, ["dash", "search", "DASH"]);
    assert.deepEqual(
      res.quickItems.map((i) => i.label),
      ["Dash", "Search"]
    );
    assert.deepEqual(
      res.sheetItems.map((i) => i.id),
      ["lyrics"]
    );
    assert.deepEqual(
      res.remainingCustomActions.map((c) => c.idx),
      [1]
    );
  });

  it("renders grid, grouped, and list menu styles with expected containers", () => {
    card._hasRemoteControlSupport = () => true;
    card._lyricsActive = false;
    card.hass.states["media_player.living_room"].attributes.source = "HDMI 1";

    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_style: "grid",
    });
    const gridResult = renderMainMenu.call(card, ["HDMI 1"], [], false, ["Movie"], "Movie");
    assert.ok(findTemplateByMarker(gridResult, "menu-icon-grid"));
    const gridStrings = collectTemplateStrings(gridResult);
    assert.ok(gridStrings.includes("HDMI 1"));
    assert.ok(gridStrings.includes("Movie"));

    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_style: "grouped",
    });
    const groupedResult = renderMainMenu.call(card, ["HDMI 1"], [], false, ["Movie"], "Movie");
    assert.ok(findTemplateByMarker(groupedResult, "menu-section-card"));
    const groupedStrings = collectTemplateStrings(groupedResult);
    assert.ok(groupedStrings.includes("Media"));
    assert.ok(groupedStrings.includes("Playback"));
    assert.ok(groupedStrings.includes("Device"));
    assert.ok(groupedStrings.includes("Display"));
    assert.ok(groupedStrings.includes("Movie"));

    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_style: "list",
    });
    const listResult = renderMainMenu.call(card, ["HDMI 1"], [], false);
    assert.ok(findTemplateByMarker(listResult, "menu-style-list"));
    assert.equal(findTemplateByMarker(listResult, "menu-quick-bar"), null);
    assert.ok(collectTemplateStrings(listResult).includes("Remote"));
  });

  it("groups Sound Mode and mass_queue playback controls into a dedicated Playback section in hybrid and grouped modes", () => {
    card._massQueueAvailable = true;
    card.hass.states["media_player.living_room"].attributes.app_id = "music_assistant";
    card.hass.states["switch.living_room_crossfade"] = { state: "on" };
    card.hass.states["switch.living_room_autoplay"] = { state: "off" };
    card._queueController.entityInfoCache.set("media_player.living_room", {
      ts: Date.now(),
      data: {
        status: true,
        control_entities: {
          crossfade: "switch.living_room_crossfade",
          autoplay: "switch.living_room_autoplay",
        },
      },
    });
    card.hass.services = { mass_queue: {} };

    // Hybrid mode renders Playback section containing Sound Mode, Crossfade, and Autoplay
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_style: "hybrid",
    });
    const hybridResult = renderMainMenu.call(card, ["HDMI 1"], [], false, ["Movie"], "Movie");
    const playbackSection = findTemplateByMarker(hybridResult, "Playback");
    assert.ok(playbackSection, "Expected Playback section in hybrid mode");
    const playbackStrings = collectTemplateStrings(playbackSection);
    assert.ok(playbackStrings.includes(localize("card.menu.sound_mode")));
    assert.ok(playbackStrings.includes(localize("card.menu.crossfade")));
    assert.ok(playbackStrings.includes(localize("card.menu.autoplay")));

    // Primary tile grid should not duplicate Sound Mode / Crossfade / Autoplay
    const primaryGrid = findTemplateByMarker(hybridResult, "menu-tile-grid");
    assert.ok(primaryGrid);
    const primaryGridStrings = collectTemplateStrings(primaryGrid);
    assert.ok(!primaryGridStrings.includes(localize("card.menu.sound_mode")));
    assert.ok(!primaryGridStrings.includes(localize("card.menu.crossfade")));
    assert.ok(!primaryGridStrings.includes(localize("card.menu.autoplay")));

    // Grouped mode places Sound Mode, Crossfade, and Autoplay under Playback
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_style: "grouped",
    });
    const groupedResult = renderMainMenu.call(card, ["HDMI 1"], [], false, ["Movie"], "Movie");
    const groupedPlayback = findTemplateByMarker(groupedResult, "Playback");
    assert.ok(groupedPlayback, "Expected Playback section in grouped mode");
    const groupedPlaybackStrings = collectTemplateStrings(groupedPlayback);
    assert.ok(groupedPlaybackStrings.includes(localize("card.menu.sound_mode")));
    assert.ok(groupedPlaybackStrings.includes(localize("card.menu.crossfade")));
    assert.ok(groupedPlaybackStrings.includes(localize("card.menu.autoplay")));

    // When no mass_queue switches exist and only Sound Mode is pinned to Quick Bar,
    // Playback section is omitted and Sound Mode appears in Quick Bar without duplication
    card._massQueueAvailable = false;
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
      menu_style: "hybrid",
      menu_quick_bar: ["sound_mode"],
    });
    const pinnedResult = renderMainMenu.call(card, ["HDMI 1"], [], false, ["Movie"], "Movie");
    assert.equal(findTemplateByMarker(pinnedResult, "Playback"), null);
    const quickBar = findTemplateByMarker(pinnedResult, "menu-quick-bar");
    assert.ok(quickBar);
    assert.ok(collectTemplateStrings(quickBar).includes(localize("card.menu.sound_mode")));
    assert.ok(
      !collectTemplateStrings(findTemplateByMarker(pinnedResult, "menu-tile-grid")).includes(
        localize("card.menu.sound_mode")
      )
    );
  });

  it("maintains bidirectional parity between collectBuiltInMenuItems, BUILT_IN_MENU_OPTIONS, canonical aliases, and editor options", () => {
    card._hasRemoteControlSupport = () => true;
    card._getTtsEntity = () => "tts.speak";
    card._massQueueAvailable = true;
    card.hass.services = { mass_queue: {} };
    card.hass.states["media_player.living_room"].attributes.app_id = "music_assistant";
    card.hass.states["switch.living_room_crossfade"] = { state: "off" };
    card.hass.states["switch.living_room_autoplay"] = { state: "off" };
    card.hass.states["switch.living_room_night_mode"] = { state: "off" };
    card.hass.states["switch.living_room_speech_enhancement"] = { state: "off" };
    card.hass.states["switch.living_room_loudness"] = { state: "off" };
    card._queueController.entityInfoCache.set("media_player.living_room", {
      ts: Date.now(),
      data: {
        status: true,
        control_entities: {
          crossfade: "switch.living_room_crossfade",
          autoplay: "switch.living_room_autoplay",
          night_mode: "switch.living_room_night_mode",
          speech_enhancement: "switch.living_room_speech_enhancement",
          loudness: "switch.living_room_loudness",
        },
      },
    });
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.living_room"],
    });

    const renderedIds = new Set(
      collectBuiltInMenuItems(card, {
        sourceList: ["HDMI 1"],
        soundModeList: ["Movie"],
        currentSoundMode: "Movie",
      }).map((item) => item.id)
    );
    const registryIds = new Set(BUILT_IN_MENU_OPTIONS.map((opt) => opt.id));

    for (const id of renderedIds) {
      assert.ok(registryIds.has(id), `Menu item "${id}" is missing from BUILT_IN_MENU_OPTIONS`);
    }
    for (const id of registryIds) {
      assert.ok(renderedIds.has(id), `BUILT_IN_MENU_OPTIONS entry "${id}" is not rendered`);
    }

    const editorOptions = getBuiltInMenuEditorOptions(localize);
    assert.equal(editorOptions.length, BUILT_IN_MENU_OPTIONS.length);
    for (const opt of BUILT_IN_MENU_OPTIONS) {
      assert.equal(CANONICAL_MENU_OPTION_MAP[opt.id], opt.id);
      assert.equal(CANONICAL_MENU_OPTION_MAP[opt.id.replace(/_/g, "-")], opt.id);
      assert.equal(CANONICAL_MENU_OPTION_MAP[opt.id.replace(/_/g, " ")], opt.id);
      assert.equal(CANONICAL_MENU_OPTION_MAP[opt.id.replace(/_/g, "")], opt.id);
      const editorOption = editorOptions.find((o) => o.value === opt.id);
      assert.ok(editorOption && editorOption.label.length > 0);
    }

    assert.ok(BUILT_IN_MENU_OPTION_SEARCH_KEYS.includes("crossfade"));
    assert.ok(BUILT_IN_MENU_OPTION_SEARCH_KEYS.includes("speech_enhancement"));
    assert.ok(BUILT_IN_MENU_OPTION_SEARCH_KEYS.includes("transfer_queue"));

    assert.deepEqual(
      normalizeMenuQuickBar([
        "night-mode",
        "cross-fade",
        "speech enhancement",
        "autoplay",
        "loudness",
      ]),
      ["night_mode", "crossfade", "speech_enhancement", "autoplay", "loudness"]
    );
  });
});
