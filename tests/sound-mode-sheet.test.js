import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveSoundModeSource } from "../src/yamp-utils.js";

describe("resolveSoundModeSource", () => {
  it("returns main entity when it has a non-empty sound_mode_list", () => {
    /** @type {any} */
    const hass = {
      states: {
        "media_player.avr": {
          entity_id: "media_player.avr",
          state: "playing",
          attributes: {
            sound_mode_list: ["Stereo", "Movie", "Music"],
            sound_mode: "Movie",
          },
        },
        "media_player.soundbar": {
          entity_id: "media_player.soundbar",
          state: "on",
          attributes: {
            sound_mode_list: ["Standard", "Night"],
            sound_mode: "Night",
          },
        },
      },
    };

    const result = resolveSoundModeSource(hass, "media_player.avr", "media_player.soundbar");
    assert.deepEqual(result, {
      entityId: "media_player.avr",
      soundModeList: ["Stereo", "Movie", "Music"],
      currentSoundMode: "Movie",
    });
  });

  it("falls back to linked media_player volume_entity when main entity lacks sound_mode_list", () => {
    /** @type {any} */
    const hass = {
      states: {
        "media_player.apple_tv": {
          entity_id: "media_player.apple_tv",
          state: "playing",
          attributes: {},
        },
        "media_player.sonos_arc": {
          entity_id: "media_player.sonos_arc",
          state: "on",
          attributes: {
            sound_mode_list: ["Night Sound", "Speech Enhancement"],
            sound_mode: "Speech Enhancement",
          },
        },
      },
    };

    const result = resolveSoundModeSource(hass, "media_player.apple_tv", "media_player.sonos_arc");
    assert.deepEqual(result, {
      entityId: "media_player.sonos_arc",
      soundModeList: ["Night Sound", "Speech Enhancement"],
      currentSoundMode: "Speech Enhancement",
    });
  });

  it("ignores non-media_player volume_entity (such as remote.*)", () => {
    /** @type {any} */
    const hass = {
      states: {
        "media_player.apple_tv": {
          entity_id: "media_player.apple_tv",
          state: "playing",
          attributes: {},
        },
        "remote.living_room_tv": {
          entity_id: "remote.living_room_tv",
          state: "on",
          attributes: {
            sound_mode_list: ["ShouldBeIgnored"],
            sound_mode: "ShouldBeIgnored",
          },
        },
      },
    };

    const result = resolveSoundModeSource(hass, "media_player.apple_tv", "remote.living_room_tv");
    assert.deepEqual(result, {
      entityId: null,
      soundModeList: [],
      currentSoundMode: null,
    });
  });

  it("returns empty list when sound_mode_list is empty or missing on both entities", () => {
    /** @type {any} */
    const hass = {
      states: {
        "media_player.main": {
          entity_id: "media_player.main",
          state: "idle",
          attributes: { sound_mode_list: [] },
        },
        "media_player.vol": {
          entity_id: "media_player.vol",
          state: "idle",
          attributes: {},
        },
      },
    };

    const result = resolveSoundModeSource(hass, "media_player.main", "media_player.vol");
    assert.deepEqual(result, {
      entityId: null,
      soundModeList: [],
      currentSoundMode: null,
    });
  });

  it("returns null currentSoundMode when sound_mode attribute is absent", () => {
    /** @type {any} */
    const hass = {
      states: {
        "media_player.avr": {
          entity_id: "media_player.avr",
          state: "on",
          attributes: {
            sound_mode_list: ["Direct", "Dolby Surround"],
          },
        },
      },
    };

    const result = resolveSoundModeSource(hass, "media_player.avr", null);
    assert.deepEqual(result, {
      entityId: "media_player.avr",
      soundModeList: ["Direct", "Dolby Surround"],
      currentSoundMode: null,
    });
  });
});
