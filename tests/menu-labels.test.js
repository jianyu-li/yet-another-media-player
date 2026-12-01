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
const { renderMainMenu } = await import("../src/sheets/options-sheet.js");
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
    /**
     * Find a nested Lit TemplateResult whose static strings include a marker.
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
});
