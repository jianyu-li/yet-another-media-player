import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";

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

const { getTtsEntityIds, resolveTtsEntity } = await import("../src/yamp-utils.js");
const { sendTtsAnnouncement } = await import("../src/services/ha-media-services.js");
const { normalizeCardConfig, CARD_CONFIG_DEFAULTS } = await import("../src/config-schema.js");
const { renderAnnounceSheet } = await import("../src/sheets/announce-sheet.js");
const { YetAnotherMediaPlayerCard } = await import("../src/yet-another-media-player.js");

function flattenTemplateText(result) {
  if (result === null || result === undefined || typeof result === "symbol") return "";
  if (typeof result === "string" || typeof result === "number" || typeof result === "boolean") {
    return String(result);
  }
  if (Array.isArray(result)) {
    return result.map(flattenTemplateText).join(" ");
  }
  if (typeof result === "object" && Array.isArray(result.strings)) {
    let out = "";
    for (let i = 0; i < result.strings.length; i++) {
      out += result.strings[i];
      if (i < result.values.length) {
        out += flattenTemplateText(result.values[i]);
      }
    }
    return out;
  }
  return "";
}

describe("TTS discovery utilities", () => {
  it("getTtsEntityIds prioritizes entitiesRegistry and filters disabled entries", () => {
    const states = {
      "tts.cloud": { state: "unknown" },
      "media_player.kitchen": { state: "idle" },
    };
    const registry = {
      "tts.piper": { disabled_by: null },
      "tts.disabled_engine": { disabled_by: "user" },
      "media_player.kitchen": { disabled_by: null },
    };

    assert.deepEqual(getTtsEntityIds(states, registry), ["tts.piper"]);
    assert.deepEqual(getTtsEntityIds(states, null), ["tts.cloud"]);
  });

  it("resolveTtsEntity returns explicit configured override when provided", () => {
    /** @type {any} */
    const hass = {
      states: {
        "tts.piper": { state: "unknown" },
      },
    };
    assert.equal(resolveTtsEntity(hass, "  tts.google_en_com  "), "tts.google_en_com");
  });

  it("resolveTtsEntity skips unavailable TTS entities when an available one exists", () => {
    /** @type {any} */
    const hass = {
      states: {
        "tts.down_engine": { state: "unavailable" },
        "tts.piper": { state: "2026-11-30T00:00:00+00:00" },
      },
    };
    assert.equal(resolveTtsEntity(hass, ""), "tts.piper");
  });

  it("resolveTtsEntity falls back to first unavailable entity if no available one exists", () => {
    /** @type {any} */
    const hass = {
      states: {
        "tts.only_engine": { state: "unavailable" },
      },
    };
    assert.equal(resolveTtsEntity(hass), "tts.only_engine");
    assert.equal(resolveTtsEntity(/** @type {any} */ ({ states: {} })), null);
  });
});

describe("sendTtsAnnouncement service helper", () => {
  it("dispatches tts.speak with scalar media_player_entity_id for a single target", async () => {
    const callService = mock.fn(async () => {});
    /** @type {any} */
    const hass = { callService };

    const res = await sendTtsAnnouncement(
      hass,
      "tts.piper",
      ["media_player.kitchen"],
      "  Dinner is ready!  "
    );

    assert.deepEqual(res, { ok: true });
    assert.equal(callService.mock.calls.length, 1);
    assert.deepEqual(callService.mock.calls[0].arguments, [
      "tts",
      "speak",
      {
        entity_id: "tts.piper",
        media_player_entity_id: "media_player.kitchen",
        message: "Dinner is ready!",
      },
    ]);
  });

  it("dispatches tts.speak with deduplicated array for multiple targets", async () => {
    const callService = mock.fn(async () => {});
    /** @type {any} */
    const hass = { callService };

    const res = await sendTtsAnnouncement(
      hass,
      "tts.cloud",
      ["media_player.kitchen", "media_player.living_room", "media_player.kitchen"],
      "Time to go!"
    );

    assert.deepEqual(res, { ok: true });
    assert.deepEqual(callService.mock.calls[0].arguments, [
      "tts",
      "speak",
      {
        entity_id: "tts.cloud",
        media_player_entity_id: ["media_player.kitchen", "media_player.living_room"],
        message: "Time to go!",
      },
    ]);
  });

  it("rejects empty messages, missing tts entity, or empty targets without calling hass", async () => {
    const callService = mock.fn(async () => {});
    /** @type {any} */
    const hass = { callService };

    assert.equal(
      (await sendTtsAnnouncement(hass, "tts.piper", ["media_player.kitchen"], "   ")).ok,
      false
    );
    assert.equal(
      (await sendTtsAnnouncement(hass, "", ["media_player.kitchen"], "Hello")).ok,
      false
    );
    assert.equal((await sendTtsAnnouncement(hass, "tts.piper", [], "Hello")).ok, false);
    assert.equal(callService.mock.calls.length, 0);
  });

  it("catches callService errors and returns { ok: false, error }", async () => {
    const callService = mock.fn(async () => {
      throw new Error("TTS backend offline");
    });
    const origError = console.error;
    console.error = () => {};
    try {
      /** @type {any} */
      const hass = { callService };
      const res = await sendTtsAnnouncement(hass, "tts.piper", "media_player.kitchen", "Hello");
      assert.deepEqual(res, { ok: false, error: "TTS backend offline" });
    } finally {
      console.error = origError;
    }
  });
});

describe("Announcement config normalization", () => {
  it("defaults tts_entity to empty string and announcement_presets to empty array", () => {
    assert.equal(CARD_CONFIG_DEFAULTS.tts_entity, "");
    assert.deepEqual(CARD_CONFIG_DEFAULTS.announcement_presets, []);
  });

  it("trims tts_entity and normalizes announcement_presets", () => {
    const normalized = normalizeCardConfig({
      tts_entity: "  tts.piper  ",
      announcement_presets: ["  Dinner is ready! ", "", "   ", 42, "Time to go!"],
    });
    assert.equal(normalized.tts_entity, "tts.piper");
    assert.deepEqual(normalized.announcement_presets, ["Dinner is ready!", "Time to go!"]);
  });
});

describe("renderAnnounceSheet", () => {
  it("renders empty-state guidance when no TTS entity is resolved", () => {
    /** @type {any} */
    const card = {
      _getTtsEntity: () => null,
      entityIds: ["media_player.kitchen"],
      hass: { states: {} },
      config: {},
    };
    const rendered = flattenTemplateText(renderAnnounceSheet.call(card));
    assert.match(rendered, /No TTS entity found/);
    assert.doesNotMatch(rendered, /announce-form/);
  });

  it("renders IME-safe form, target chips, All Speakers button, presets, and status feedback", () => {
    /** @type {any} */
    const card = {
      _getTtsEntity: () => "tts.piper",
      entityIds: ["media_player.kitchen", "media_player.living_room"],
      _announceTargets: ["media_player.kitchen"],
      _announceMessage: "Hello",
      _announceStatus: "sent",
      _announceError: null,
      _disableSearchAutofocus: false,
      getChipName: (id) => (id === "media_player.kitchen" ? "Kitchen" : "Living Room"),
      hass: { states: {} },
      config: {
        announcement_presets: ["Dinner is ready!", "Time to go!"],
      },
    };
    const rendered = flattenTemplateText(renderAnnounceSheet.call(card));
    assert.match(rendered, /announce-form/);
    assert.match(rendered, /All Speakers/);
    assert.match(rendered, /Kitchen/);
    assert.match(rendered, /Living Room/);
    assert.match(rendered, /Dinner is ready!/);
    assert.match(rendered, /Time to go!/);
    assert.match(rendered, /Announcement sent/);
  });

  it("renders error banner when _announceStatus is error", () => {
    /** @type {any} */
    const card = {
      _getTtsEntity: () => "tts.piper",
      entityIds: ["media_player.kitchen"],
      _announceTargets: ["media_player.kitchen"],
      _announceMessage: "Hi",
      _announceStatus: "error",
      _announceError: "Service unavailable",
      hass: { states: {} },
      config: { announcement_presets: [] },
    };
    const rendered = flattenTemplateText(renderAnnounceSheet.call(card));
    assert.match(rendered, /Service unavailable/);
  });

  it("wires sending label and ignores stale targets removed from entityIds", () => {
    /** @type {any} */
    const card = {
      _getTtsEntity: () => "tts.piper",
      entityIds: ["media_player.kitchen"],
      _announceTargets: ["media_player.removed_speaker"],
      _announceMessage: "Hi",
      _announceStatus: "sending",
      _announceError: null,
      getChipName: () => "Kitchen",
      hass: { states: {} },
      config: { announcement_presets: [] },
    };
    const tpl = renderAnnounceSheet.call(card);
    const rendered = flattenTemplateText(tpl);
    assert.match(rendered, /Sending\.\.\./);
    assert.match(rendered, /Announce/);
    const findFormTemplate = (node) => {
      if (!node || typeof node !== "object") return null;
      if (Array.isArray(node)) {
        for (const item of node) {
          const found = findFormTemplate(item);
          if (found) return found;
        }
        return null;
      }
      if (Array.isArray(node.strings)) {
        if (node.strings.some((s) => s.includes("announce-send-btn"))) return node;
        return findFormTemplate(node.values);
      }
      return null;
    };
    const formTpl = findFormTemplate(tpl);
    assert.ok(formTpl);
    // Submit button `?disabled` expression sits inside formTpl values and is true when only stale target exists
    assert.equal(formTpl.values.includes(true), true);
  });

  it("handles Escape at sheet container level to clear input or close from any focused element", () => {
    let closed = 0;
    let updated = 0;
    /** @type {any} */
    const card = {
      _getTtsEntity: () => "tts.piper",
      entityIds: ["media_player.kitchen"],
      _announceTargets: ["media_player.kitchen"],
      _announceMessage: "Draft text",
      _announceStatus: "idle",
      _announceError: null,
      _closeAnnounceSheet: () => {
        closed += 1;
      },
      requestUpdate: () => {
        updated += 1;
      },
      hass: { states: {} },
      config: { announcement_presets: [] },
    };

    const findSheetKeydownHandler = (node) => {
      if (!node || typeof node !== "object") return null;
      if (Array.isArray(node.strings)) {
        const idx = node.strings.findIndex((s) => s.includes('class="announce-sheet"'));
        if (idx >= 0) {
          // aria-label is first expression on .announce-sheet, @keydown is second
          return node.values[idx + 1];
        }
        for (const v of node.values) {
          const found = findSheetKeydownHandler(v);
          if (found) return found;
        }
      }
      return null;
    };

    const tpl = renderAnnounceSheet.call(card);
    const keydownHandler = findSheetKeydownHandler(tpl);
    assert.equal(typeof keydownHandler, "function");

    // Non-empty input: Escape clears text first without closing
    let prevented = false;
    keydownHandler({
      key: "Escape",
      target: { id: "yamp-announce-input" },
      preventDefault: () => {
        prevented = true;
      },
    });
    assert.equal(prevented, true);
    assert.equal(card._announceMessage, "");
    assert.equal(updated, 1);
    assert.equal(closed, 0);

    // Focused on a speaker chip with draft still present: Escape closes immediately
    card._announceMessage = "Keep me";
    keydownHandler({
      key: "Escape",
      target: { id: "" },
      preventDefault: () => {},
    });
    assert.equal(closed, 1);
  });

  it("resolves custom speaker icons and falls back to mdi:speaker", () => {
    /** @type {any} */
    const card = {
      _getTtsEntity: () => "tts.piper",
      entityIds: ["media_player.office", "media_player.kitchen"],
      _announceTargets: ["media_player.office"],
      _announceMessage: "",
      _announceStatus: "idle",
      _announceError: null,
      getChipName: (id) => (id === "media_player.office" ? "Office" : "Kitchen"),
      hass: {
        states: {
          "media_player.office": { attributes: { icon: "mdi:home-sound-out" } },
          "media_player.kitchen": { attributes: {} },
        },
      },
      config: { announcement_presets: [] },
    };

    const collectedValues = [];
    const walkValues = (node) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        for (const item of node) walkValues(item);
        return;
      }
      if (Array.isArray(node.values)) {
        for (const v of node.values) {
          if (typeof v === "string") collectedValues.push(v);
          else walkValues(v);
        }
      }
    };

    walkValues(renderAnnounceSheet.call(card));
    assert.equal(collectedValues.includes("mdi:home-sound-out"), true);
    assert.equal(collectedValues.includes("mdi:speaker"), true);
  });
});

describe("YetAnotherMediaPlayerCard announcement lifecycle", () => {
  it("prevents concurrent double-send, filters stale targets, and drops stale async results on close", async () => {
    let resolveService;
    const callService = mock.fn(
      (_domain, _service, _data) =>
        new Promise((resolve) => {
          resolveService = resolve;
        })
    );

    const card = new YetAnotherMediaPlayerCard();
    card.hass = /** @type {any} */ ({
      states: {
        "tts.piper": { entity_id: "tts.piper", state: "unknown", attributes: {} },
        "media_player.kitchen": {
          entity_id: "media_player.kitchen",
          state: "idle",
          attributes: { friendly_name: "Kitchen" },
        },
      },
      callService,
    });
    card.setConfig({
      type: "custom:yet-another-media-player",
      entities: ["media_player.kitchen"],
    });
    card._openAnnounceSheet();
    card._announceTargets = ["media_player.kitchen", "media_player.removed"];
    card._announceMessage = "Dinner!";

    const firstSend = card._sendAnnouncement();
    assert.equal(card._announceStatus, "sending");
    // Second send while in-flight is ignored
    await card._sendAnnouncement("Another message");
    assert.equal(callService.mock.calls.length, 1);
    assert.deepEqual(callService.mock.calls[0].arguments[2], {
      entity_id: "tts.piper",
      media_player_entity_id: "media_player.kitchen",
      message: "Dinner!",
    });

    // Closing the sheet before callService resolves invalidates the pending completion
    card._closeAnnounceSheet();
    resolveService();
    await firstSend;
    assert.equal(card._showAnnounceSheet, false);
    assert.equal(card._announceStatus, "idle");
    assert.equal(card._announceMessage, "Dinner!");
  });
});
