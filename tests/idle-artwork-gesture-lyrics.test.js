import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { nothing } from "lit";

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

/**
 * Recursively find the first Lit TemplateResult whose static strings contain `needle`.
 * @param {any} node
 * @param {string} needle
 * @returns {any | null}
 */
function findTemplateContaining(node, needle) {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findTemplateContaining(item, needle);
      if (found) return found;
    }
    return null;
  }
  if (Array.isArray(node.strings) && Array.isArray(node.values)) {
    if (node.strings.some((s) => typeof s === "string" && s.includes(needle))) {
      return node;
    }
    for (const val of node.values) {
      const found = findTemplateContaining(val, needle);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Extract the bound expression value immediately following `attrPrefix` in a Lit TemplateResult.
 * @param {any} templateResult
 * @param {string} attrPrefix
 * @returns {any}
 */
function getBoundValueAfter(templateResult, attrPrefix) {
  const idx = templateResult.strings.findIndex((s) => s.includes(attrPrefix));
  assert.notEqual(idx, -1, `Expected template strings to contain "${attrPrefix}"`);
  return templateResult.values[idx];
}

describe("Artwork gestures when lyrics are active and card is idle", () => {
  /** @type {any} */
  let card;

  beforeEach(() => {
    card = new YetAnotherMediaPlayerCard();
    card._selectedIndex = 0;
    card.config = {
      entities: [{ entity_id: "media_player.office", name: "Office" }],
      actions: [
        {
          service: "media_player.media_play_pause",
          name: "Toggle Play Pause",
          in_menu: "hidden",
          card_trigger: "tap",
          service_data: { entity_id: "current" },
        },
      ],
    };
    card.hass = {
      states: {
        "media_player.office": {
          entity_id: "media_player.office",
          state: "idle",
          attributes: {
            friendly_name: "Office Speaker",
            entity_picture: "/local/art.jpg",
          },
        },
      },
      callService: () => {},
    };
    card._lyricsActive = true;
    card._isIdle = true;
    card._showEntityOptions = false;
  });

  it("keeps artwork tap gesture active and data-lyrics-active=false when idle in standard layout", () => {
    const result = card.render();

    const innerTpl = findTemplateContaining(result, 'data-lyrics-active="');
    assert.ok(innerTpl, "Expected outer card inner template");
    assert.equal(getBoundValueAfter(innerTpl, 'data-lyrics-active="'), "false");

    const spacerTpl = findTemplateContaining(result, 'class="card-artwork-spacer');
    assert.ok(spacerTpl, "Expected .card-artwork-spacer template");
    assert.equal(getBoundValueAfter(spacerTpl, "@pointerdown="), card._onTapAreaPointerDown);

    const spacerStyle = getBoundValueAfter(spacerTpl, 'style="');
    assert.equal(typeof spacerStyle, "string");
    assert.ok(
      spacerStyle.includes("pointer-events:auto;"),
      `Expected pointer-events:auto in spacer style, got: ${spacerStyle}`
    );
    assert.ok(
      !spacerStyle.includes("pointer-events: none;"),
      `Did not expect pointer-events: none in spacer style while idle, got: ${spacerStyle}`
    );

    const lyricsTpl = findTemplateContaining(result, "<yamp-lyrics-view");
    assert.equal(lyricsTpl, null, "Lyrics view should not render while idle");
  });

  it("disables artwork spacer pointer events and delegates gestures to lyrics view when actively playing", () => {
    card._isIdle = false;
    card.hass.states["media_player.office"].state = "playing";

    const result = card.render();

    const innerTpl = findTemplateContaining(result, 'data-lyrics-active="');
    assert.ok(innerTpl, "Expected outer card inner template");
    assert.equal(getBoundValueAfter(innerTpl, 'data-lyrics-active="'), "true");

    const spacerTpl = findTemplateContaining(result, 'class="card-artwork-spacer');
    assert.ok(spacerTpl, "Expected .card-artwork-spacer template");
    assert.equal(getBoundValueAfter(spacerTpl, "@pointerdown="), nothing);

    const spacerStyle = getBoundValueAfter(spacerTpl, 'style="');
    assert.ok(
      spacerStyle.includes("pointer-events: none;"),
      `Expected pointer-events: none in spacer style when lyrics are visible, got: ${spacerStyle}`
    );

    const lyricsTpl = findTemplateContaining(result, "<yamp-lyrics-view");
    assert.ok(lyricsTpl, "Expected lyrics view to render during active playback");
    assert.equal(getBoundValueAfter(lyricsTpl, "@pointerdown="), card._onTapAreaPointerDown);
  });

  it("keeps landscape artwork pane gesture active when idle even with _lyricsActive=true", () => {
    card.config.card_layout = "landscape";
    card._cardWidth = 600;

    const result = card.render();

    const innerTpl = findTemplateContaining(result, 'data-lyrics-active="');
    assert.ok(innerTpl, "Expected outer card inner template");
    assert.equal(getBoundValueAfter(innerTpl, 'data-lyrics-active="'), "false");

    const paneTpl = findTemplateContaining(result, 'class="landscape-artwork-pane"');
    assert.ok(paneTpl, "Expected .landscape-artwork-pane template");
    assert.equal(getBoundValueAfter(paneTpl, "@pointerdown="), card._onTapAreaPointerDown);
    const paneStyle = getBoundValueAfter(paneTpl, 'style="');
    assert.ok(
      paneStyle.includes("pointer-events:auto;"),
      `Expected pointer-events:auto in landscape pane style while idle, got: ${paneStyle}`
    );
  });

  it("delegates landscape gestures to lyrics view when actively playing with lyrics", () => {
    card.config.card_layout = "landscape";
    card._cardWidth = 600;
    card._isIdle = false;
    card.hass.states["media_player.office"].state = "playing";

    const result = card.render();

    const innerTpl = findTemplateContaining(result, 'data-lyrics-active="');
    assert.ok(innerTpl, "Expected outer card inner template");
    assert.equal(getBoundValueAfter(innerTpl, 'data-lyrics-active="'), "true");

    const paneTpl = findTemplateContaining(result, 'class="landscape-artwork-pane"');
    assert.ok(paneTpl, "Expected .landscape-artwork-pane template");
    assert.equal(getBoundValueAfter(paneTpl, "@pointerdown="), nothing);

    const lyricsTpl = findTemplateContaining(result, "<yamp-lyrics-view");
    assert.ok(lyricsTpl, "Expected lyrics view to render in landscape during playback");
    assert.equal(getBoundValueAfter(lyricsTpl, "@pointerdown="), card._onTapAreaPointerDown);
  });
});
