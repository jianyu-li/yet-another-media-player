import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROGRESS_BAR_HEIGHT,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_VOLUME_STEP,
  DEFAULT_LYRICS_BACKGROUND_FADE,
  DEFAULT_DUAL_PANE_MAIN_WIDTH,
  DEFAULT_ADAPTIVE_TEXT_TARGETS,
  DEFAULT_MENU_QUICK_BAR,
  CARD_CONFIG_DEFAULTS,
  ENTITY_CONFIG_DEFAULTS,
  TEMPLATE_CONFIGS,
  TEMPLATE_SUPPORTED_FIELDS,
  isFieldTemplateSupported,
  normalizeCollapsedMode,
  normalizeCardLayout,
  normalizeMenuStyle,
  normalizeMenuQuickBar,
  getTemplatePresetDefaults,
  normalizeCardConfig,
  normalizeEntityConfig,
} from "../src/config-schema.js";

describe("config-schema", () => {
  describe("Numeric Defaults & Constants", () => {
    it("exports expected standard constant values", () => {
      assert.equal(DEFAULT_PROGRESS_BAR_HEIGHT, 6);
      assert.equal(DEFAULT_IDLE_TIMEOUT_MS, 60000);
      assert.equal(DEFAULT_VOLUME_STEP, 0.05);
      assert.equal(DEFAULT_LYRICS_BACKGROUND_FADE, 75);
      assert.equal(DEFAULT_DUAL_PANE_MAIN_WIDTH, 50);
    });
  });

  describe("DEFAULT_ADAPTIVE_TEXT_TARGETS", () => {
    it("is frozen and contains expected standard targets", () => {
      assert.equal(Object.isFrozen(DEFAULT_ADAPTIVE_TEXT_TARGETS), true);
      assert.deepEqual(DEFAULT_ADAPTIVE_TEXT_TARGETS, [
        "details",
        "menu",
        "action_chips",
        "lyrics",
      ]);
    });
  });

  describe("DEFAULT_MENU_QUICK_BAR", () => {
    it("is frozen and contains expected default quick bar items", () => {
      assert.equal(Object.isFrozen(DEFAULT_MENU_QUICK_BAR), true);
      assert.deepEqual(DEFAULT_MENU_QUICK_BAR, ["more_info", "search", "group_players"]);
    });
  });

  describe("CARD_CONFIG_DEFAULTS", () => {
    it("is frozen to prevent accidental mutation", () => {
      assert.equal(Object.isFrozen(CARD_CONFIG_DEFAULTS), true);
    });

    it("defines baseline card-level configuration values", () => {
      assert.equal(CARD_CONFIG_DEFAULTS.template, "custom");
      assert.equal(CARD_CONFIG_DEFAULTS.appearance, "automatic");
      assert.equal(CARD_CONFIG_DEFAULTS.card_type, "standard");
      assert.equal(CARD_CONFIG_DEFAULTS.card_layout, "standard");
      assert.equal(CARD_CONFIG_DEFAULTS.control_layout, "classic");
      assert.equal(CARD_CONFIG_DEFAULTS.volume_mode, "slider");
      assert.equal(CARD_CONFIG_DEFAULTS.volume_step, 0.05);
      assert.equal(CARD_CONFIG_DEFAULTS.progress_bar_height, 6);
      assert.equal(CARD_CONFIG_DEFAULTS.hold_to_pin, false);
      assert.equal(CARD_CONFIG_DEFAULTS.show_volume_overlay, false);
      assert.equal(CARD_CONFIG_DEFAULTS.hold_title_for_volume, false);
      assert.equal(CARD_CONFIG_DEFAULTS.match_theme, false);
      assert.equal(CARD_CONFIG_DEFAULTS.show_album, true);
      assert.equal(CARD_CONFIG_DEFAULTS.full_screen, false);
      assert.equal(CARD_CONFIG_DEFAULTS.show_player_search, true);
      assert.equal(CARD_CONFIG_DEFAULTS.always_collapsed, "standard");
      assert.equal(CARD_CONFIG_DEFAULTS.menu_style, "hybrid");
      assert.equal(CARD_CONFIG_DEFAULTS.dual_pane_main_width, 50);
      assert.deepEqual(CARD_CONFIG_DEFAULTS.menu_quick_bar, DEFAULT_MENU_QUICK_BAR);
      assert.equal(CARD_CONFIG_DEFAULTS.menu_artwork_gradient, false);
      assert.equal(CARD_CONFIG_DEFAULTS.music_assistant_username, "");
    });
  });

  describe("ENTITY_CONFIG_DEFAULTS", () => {
    it("is frozen to prevent accidental mutation", () => {
      assert.equal(Object.isFrozen(ENTITY_CONFIG_DEFAULTS), true);
    });

    it("defines baseline entity-level configuration values", () => {
      assert.equal(ENTITY_CONFIG_DEFAULTS.name, "");
      assert.equal(ENTITY_CONFIG_DEFAULTS.icon, "");
      assert.equal(ENTITY_CONFIG_DEFAULTS.show_idle_artwork_when_not_playing, false);
      assert.equal(ENTITY_CONFIG_DEFAULTS.volume_mode, "slider");
      assert.equal(ENTITY_CONFIG_DEFAULTS.volume_step, 0.05);
      assert.equal(ENTITY_CONFIG_DEFAULTS.control_layout, "classic");
      assert.equal(ENTITY_CONFIG_DEFAULTS.progress_bar_height, 6);
    });
  });

  describe("TEMPLATE_CONFIGS (Presets)", () => {
    it("is frozen to prevent accidental mutation", () => {
      assert.equal(Object.isFrozen(TEMPLATE_CONFIGS), true);
    });

    it("includes all defined presets with expected properties", () => {
      const presets = [
        "custom",
        "large_modern",
        "crisp_clean",
        "minimal_mini",
        "normal_mini",
        "tiny",
        "dedicated_search",
        "dedicated_grouping",
        "quick_and_easy",
        "huge_yamp",
        "landscape",
        "i_challenge_you_to",
      ];
      presets.forEach((preset) => {
        assert.ok(preset in TEMPLATE_CONFIGS, `Missing preset: ${preset}`);
      });

      // Verify specific preset traits
      assert.deepEqual(TEMPLATE_CONFIGS.custom, {});
      assert.equal(TEMPLATE_CONFIGS.large_modern.control_layout, "modern");
      assert.equal(TEMPLATE_CONFIGS.crisp_clean.volume_mode, "stepper");
      assert.equal(TEMPLATE_CONFIGS.minimal_mini.always_collapsed, "mini");
      assert.equal(TEMPLATE_CONFIGS.normal_mini.always_collapsed, "mini");
      assert.equal(TEMPLATE_CONFIGS.tiny.card_type, "tiny");
      assert.equal(TEMPLATE_CONFIGS.tiny.always_collapsed, "tiny");
      assert.equal(TEMPLATE_CONFIGS.tiny.blurred_artwork, true);
      assert.equal(TEMPLATE_CONFIGS.tiny.progress_bar_height, 2);
      assert.equal(TEMPLATE_CONFIGS.dedicated_search.card_type, "search");
      assert.equal(TEMPLATE_CONFIGS.dedicated_grouping.card_type, "group_players");
      assert.equal(TEMPLATE_CONFIGS.quick_and_easy.always_show_quick_group, true);
      assert.equal(TEMPLATE_CONFIGS.huge_yamp.progress_bar_height, 48);
      assert.equal(TEMPLATE_CONFIGS.landscape.card_layout, "landscape");
      assert.equal(TEMPLATE_CONFIGS.landscape.control_layout, "modern");
      assert.equal(TEMPLATE_CONFIGS.landscape.extend_artwork, true);
      assert.equal("card_height" in TEMPLATE_CONFIGS.landscape, false);
      assert.equal(TEMPLATE_CONFIGS.landscape.adaptive_text, true);
      assert.deepEqual(TEMPLATE_CONFIGS.landscape.adaptive_text_targets, ["details"]);
      assert.equal(TEMPLATE_CONFIGS.landscape.display_timestamps, true);
      assert.equal(TEMPLATE_CONFIGS.landscape.disable_mass_queue, false);
    });

    it("configures adaptive_text_targets on large_modern and huge_yamp presets", () => {
      assert.deepEqual(TEMPLATE_CONFIGS.large_modern.adaptive_text_targets, [
        "details",
        "menu",
        "action_chips",
        "lyrics",
      ]);
      assert.deepEqual(TEMPLATE_CONFIGS.huge_yamp.adaptive_text_targets, [
        "details",
        "menu",
        "action_chips",
        "lyrics",
      ]);
    });

    it("automatically validates all configured presets in TEMPLATE_CONFIGS without manual test updates", () => {
      const presetKeys = Object.keys(TEMPLATE_CONFIGS);
      assert.ok(presetKeys.length >= 9, "Expected at least 9 presets configured");

      for (const presetName of presetKeys) {
        const preset = TEMPLATE_CONFIGS[presetName];
        assert.ok(
          typeof preset === "object" && preset !== null,
          `Preset '${presetName}' must be a non-null object`
        );

        // Verify getTemplatePresetDefaults returns this preset
        const defaults = getTemplatePresetDefaults(presetName);
        assert.deepEqual(defaults, preset, `getTemplatePresetDefaults failed for '${presetName}'`);

        // Verify normalizeCardConfig cleanly merges this preset without throwing
        const normalized = normalizeCardConfig({ template: presetName });
        assert.equal(normalized.template, presetName);

        // Verify every key defined in the preset is cascaded into the normalized config
        for (const [k, v] of Object.entries(preset)) {
          assert.deepEqual(
            normalized[k],
            v,
            `Normalized config should contain preset property '${k}' for '${presetName}'`
          );
        }
      }
    });
  });

  describe("TEMPLATE_SUPPORTED_FIELDS & isFieldTemplateSupported", () => {
    it("is a frozen Set containing all valid templated fields", () => {
      assert.ok(TEMPLATE_SUPPORTED_FIELDS instanceof Set);
      assert.equal(Object.isFrozen(TEMPLATE_SUPPORTED_FIELDS), true);
      const expectedFields = [
        "card_height",
        "artwork_override",
        "name",
        "icon",
        "action_in_menu",
        "placement",
        "hide_controls",
        "lyrics",
        "title",
        "subtitle",
        "idle_artwork",
        "idle_image",
        "background_image",
        "font_color",
        "background_fade",
        "lyrics_background_fade",
        "lock_screen_controls",
        "full_screen",
        "show_chip_row",
        "always_collapsed",
        "control_layout",
        "music_assistant_entity",
        "music_assistant_username",
        "volume_entity",
        "remote_entity",
        "dual_pane",
        "lrclib_url",
      ];
      expectedFields.forEach((field) => {
        assert.ok(TEMPLATE_SUPPORTED_FIELDS.has(field), `Field should support templates: ${field}`);
      });
    });

    it("automatically validates that every field in TEMPLATE_SUPPORTED_FIELDS returns true from isFieldTemplateSupported", () => {
      assert.ok(TEMPLATE_SUPPORTED_FIELDS.size >= 16);
      for (const field of TEMPLATE_SUPPORTED_FIELDS) {
        assert.equal(
          isFieldTemplateSupported(field),
          true,
          `Expected isFieldTemplateSupported('${field}') to return true`
        );
      }
    });

    it("correctly identifies template-supported and non-supported fields", () => {
      assert.equal(isFieldTemplateSupported("card_height"), true);
      assert.equal(isFieldTemplateSupported("icon"), true);
      assert.equal(isFieldTemplateSupported("lyrics"), true);
      assert.equal(isFieldTemplateSupported("idle_image"), true);
      assert.equal(isFieldTemplateSupported("show_chip_row"), true);
      assert.equal(isFieldTemplateSupported("always_collapsed"), true);
      assert.equal(isFieldTemplateSupported("card_layout"), true);
      assert.equal(isFieldTemplateSupported("control_layout"), true);
      assert.equal(isFieldTemplateSupported("dual_pane"), true);
      assert.equal(isFieldTemplateSupported("volume_step"), false);
      assert.equal(isFieldTemplateSupported("entities"), false);
      assert.equal(isFieldTemplateSupported("template"), false);
      assert.equal(isFieldTemplateSupported("hidden_menu_options"), false);
      assert.equal(isFieldTemplateSupported("hide_menu_options"), false);
      assert.equal(isFieldTemplateSupported("menu_artwork_gradient"), false);
      assert.equal(TEMPLATE_SUPPORTED_FIELDS.has("menu_artwork_gradient"), false);
    });

    it("returns false for invalid, null, or empty field names", () => {
      assert.equal(isFieldTemplateSupported(""), false);
      assert.equal(isFieldTemplateSupported(/** @type {any} */ (null)), false);
      assert.equal(isFieldTemplateSupported(/** @type {any} */ (undefined)), false);
      assert.equal(isFieldTemplateSupported(/** @type {any} */ (123)), false);
    });
  });

  describe("normalizeCollapsedMode", () => {
    it("handles boolean inputs correctly", () => {
      assert.equal(normalizeCollapsedMode(true), "mini");
      assert.equal(normalizeCollapsedMode(false), "standard");
    });

    it("handles null, undefined, and empty string as standard", () => {
      assert.equal(normalizeCollapsedMode(null), "standard");
      assert.equal(normalizeCollapsedMode(undefined), "standard");
      assert.equal(normalizeCollapsedMode(""), "standard");
      assert.equal(normalizeCollapsedMode("   "), "standard");
    });

    it("handles standard mode strings and synonyms", () => {
      assert.equal(normalizeCollapsedMode("standard"), "standard");
      assert.equal(normalizeCollapsedMode("default"), "standard");
      assert.equal(normalizeCollapsedMode("false"), "standard");
      assert.equal(normalizeCollapsedMode("0"), "standard");
      assert.equal(normalizeCollapsedMode("off"), "standard");
      assert.equal(normalizeCollapsedMode("no"), "standard");
      assert.equal(normalizeCollapsedMode(" Standard "), "standard");
    });

    it("handles mini mode strings and synonyms", () => {
      assert.equal(normalizeCollapsedMode("mini"), "mini");
      assert.equal(normalizeCollapsedMode("collapsed"), "mini");
      assert.equal(normalizeCollapsedMode("true"), "mini");
      assert.equal(normalizeCollapsedMode("1"), "mini");
      assert.equal(normalizeCollapsedMode("on"), "mini");
      assert.equal(normalizeCollapsedMode("yes"), "mini");
      assert.equal(normalizeCollapsedMode(" Mini "), "mini");
      assert.equal(normalizeCollapsedMode("COLLAPSED"), "mini");
    });

    it("handles tiny mode strings and synonyms", () => {
      assert.equal(normalizeCollapsedMode("tiny"), "tiny");
      assert.equal(normalizeCollapsedMode("tiny_player"), "tiny");
      assert.equal(normalizeCollapsedMode("tiny-player"), "tiny");
      assert.equal(normalizeCollapsedMode(" Tiny "), "tiny");
      assert.equal(normalizeCollapsedMode("TINY_PLAYER"), "tiny");
      assert.equal(normalizeCollapsedMode("tiny-PLAYER"), "tiny");
    });

    it("falls back to standard for unknown strings or arbitrary types", () => {
      assert.equal(normalizeCollapsedMode("unknown_mode"), "standard");
      assert.equal(normalizeCollapsedMode(/** @type {any} */ (123)), "standard");
      assert.equal(normalizeCollapsedMode(/** @type {any} */ ({})), "standard");
      assert.equal(normalizeCollapsedMode(/** @type {any} */ ([])), "standard");
    });
  });

  describe("normalizeCardLayout", () => {
    it("accepts standard and landscape values plus landscape aliases", () => {
      assert.equal(normalizeCardLayout("standard"), "standard");
      assert.equal(normalizeCardLayout("landscape"), "landscape");
      assert.equal(normalizeCardLayout(" Landscape "), "landscape");
      assert.equal(normalizeCardLayout("horizontal"), "landscape");
      assert.equal(normalizeCardLayout("side_by_side"), "landscape");
      assert.equal(normalizeCardLayout("side-by-side"), "landscape");
    });

    it("falls back to standard for empty, invalid, or non-string inputs", () => {
      assert.equal(normalizeCardLayout(""), "standard");
      assert.equal(normalizeCardLayout("portrait"), "standard");
      assert.equal(normalizeCardLayout(null), "standard");
      assert.equal(normalizeCardLayout(undefined), "standard");
      assert.equal(normalizeCardLayout(/** @type {any} */ (42)), "standard");
    });
  });

  describe("normalizeMenuStyle", () => {
    it("accepts all valid menu style values", () => {
      assert.equal(normalizeMenuStyle("hybrid"), "hybrid");
      assert.equal(normalizeMenuStyle("grid"), "grid");
      assert.equal(normalizeMenuStyle("grouped"), "grouped");
      assert.equal(normalizeMenuStyle("list"), "list");
    });

    it("normalizes case and surrounding whitespace", () => {
      assert.equal(normalizeMenuStyle(" Hybrid "), "hybrid");
      assert.equal(normalizeMenuStyle("GRID"), "grid");
      assert.equal(normalizeMenuStyle("  grouped\n"), "grouped");
      assert.equal(normalizeMenuStyle("List"), "list");
    });

    it("falls back to hybrid for auto, invalid, null, undefined, or non-string values", () => {
      assert.equal(normalizeMenuStyle("auto"), "hybrid");
      assert.equal(normalizeMenuStyle(""), "hybrid");
      assert.equal(normalizeMenuStyle("   "), "hybrid");
      assert.equal(normalizeMenuStyle("invalid"), "hybrid");
      assert.equal(normalizeMenuStyle(/** @type {any} */ (null)), "hybrid");
      assert.equal(normalizeMenuStyle(/** @type {any} */ (undefined)), "hybrid");
      assert.equal(normalizeMenuStyle(/** @type {any} */ (123)), "hybrid");
      assert.equal(normalizeMenuStyle(/** @type {any} */ ({})), "hybrid");
    });
  });

  describe("normalizeMenuQuickBar", () => {
    it("returns a copy of DEFAULT_MENU_QUICK_BAR for undefined, null, or invalid non-array/non-string inputs", () => {
      assert.deepEqual(normalizeMenuQuickBar(undefined), ["more_info", "search", "group_players"]);
      assert.deepEqual(normalizeMenuQuickBar(null), ["more_info", "search", "group_players"]);
      assert.deepEqual(normalizeMenuQuickBar(/** @type {any} */ (123)), [
        "more_info",
        "search",
        "group_players",
      ]);
    });

    it("returns an empty array when explicitly set to empty array or blank string", () => {
      assert.deepEqual(normalizeMenuQuickBar([]), []);
      assert.deepEqual(normalizeMenuQuickBar(""), []);
      assert.deepEqual(normalizeMenuQuickBar("   "), []);
    });

    it("canonicalizes built-in aliases, preserves order, preserves custom action names, and deduplicates", () => {
      assert.deepEqual(
        normalizeMenuQuickBar([
          "Search",
          "players",
          "remote",
          "fullscreen",
          "My Custom Action",
          "group_players",
          "my custom action",
        ]),
        ["search", "group_players", "remote_controls", "full_screen", "My Custom Action"]
      );
      assert.deepEqual(normalizeMenuQuickBar("more-info, sound mode, tts"), [
        "more_info",
        "sound_mode",
        "announce",
      ]);
    });
  });

  describe("getTemplatePresetDefaults", () => {
    it("returns the preset object for known templates", () => {
      const largeModern = getTemplatePresetDefaults("large_modern");
      assert.equal(largeModern.control_layout, "modern");
      assert.equal(largeModern.progress_bar_height, 16);
    });

    it("resolves tiny, tiny_player, and tiny-player aliases properly", () => {
      const aliases = ["tiny", "tiny_player", "tiny-player", "TINY", "tiny-Player"];
      aliases.forEach((alias) => {
        const defaults = getTemplatePresetDefaults(alias);
        assert.equal(defaults.card_type, "tiny");
        assert.equal(defaults.always_collapsed, "tiny");
        assert.equal(defaults.blurred_artwork, true);
        assert.equal(defaults.progress_bar_height, 2);
      });
    });

    it("resolves players, group_players, and dedicated_grouping aliases properly", () => {
      const aliases = [
        "dedicated_grouping",
        "group_players",
        "players",
        "player",
        "dedicated_players",
        "transfer_queue",
        "dedicated_transfer_queue",
      ];
      aliases.forEach((alias) => {
        const defaults = getTemplatePresetDefaults(alias);
        assert.equal(
          defaults.card_type,
          "group_players",
          `Expected ${alias} to have card_type: group_players`
        );
        assert.equal(defaults.hide_menu_player, true);
        assert.equal(defaults.show_chip_row, "in_menu");
      });
    });

    it("returns an empty object for custom, undefined, or unknown templates", () => {
      assert.deepEqual(getTemplatePresetDefaults("custom"), {});
      assert.deepEqual(getTemplatePresetDefaults("non_existent_preset"), {});
      assert.deepEqual(getTemplatePresetDefaults(), {});
    });
  });

  describe("normalizeCardConfig", () => {
    it("applies CARD_CONFIG_DEFAULTS when given an empty object or undefined", () => {
      const normalized = normalizeCardConfig();
      assert.equal(normalized.template, "custom");
      assert.equal(normalized.volume_mode, "slider");
      assert.equal(normalized.control_layout, "classic");
      assert.equal(normalized.progress_bar_height, 6);
    });

    it("correctly cascades defaults -> preset defaults -> user rawConfig", () => {
      const raw = {
        template: "large_modern",
        progress_bar_height: 24, // user overrides large_modern's 16
        custom_user_key: "preserved",
      };
      const normalized = normalizeCardConfig(raw);

      // Baseline defaults that weren't overridden
      assert.equal(normalized.volume_mode, "slider");

      // Preset defaults from large_modern
      assert.equal(normalized.control_layout, "modern");
      assert.equal(normalized.adaptive_controls, true);

      // User override taking precedence
      assert.equal(normalized.progress_bar_height, 24);
      assert.equal(normalized.custom_user_key, "preserved");
    });

    it("falls back to lyrics_background_fade when background_fade is omitted and vice-versa", () => {
      const normalizedWithLegacy = normalizeCardConfig({ lyrics_background_fade: 45 });
      assert.equal(normalizedWithLegacy.background_fade, 45);
      assert.equal(normalizedWithLegacy.lyrics_background_fade, 45);

      const normalizedWithNew = normalizeCardConfig({ background_fade: 60 });
      assert.equal(normalizedWithNew.background_fade, 60);
      assert.equal(normalizedWithNew.lyrics_background_fade, 60);

      const normalizedWithBoth = normalizeCardConfig({
        background_fade: 80,
        lyrics_background_fade: 45,
      });
      assert.equal(normalizedWithBoth.background_fade, 80);
      assert.equal(normalizedWithBoth.lyrics_background_fade, 45);
    });

    it("applies template preset card_type when rawConfig card_type is default, standard, or omitted", () => {
      const templates = ["players", "dedicated_grouping", "group_players"];
      for (const tmpl of templates) {
        for (const defaultType of ["default", "standard", undefined]) {
          const raw = { template: tmpl };
          if (defaultType) raw.card_type = defaultType;
          const normalized = normalizeCardConfig(raw);
          assert.equal(
            normalized.card_type,
            "group_players",
            `Expected card_type group_players for template: ${tmpl} and card_type: ${defaultType}`
          );
        }
      }
    });

    it("populates adaptive_text_targets for large_modern when not specified", () => {
      const normalized = normalizeCardConfig({ template: "large_modern" });
      assert.deepEqual(normalized.adaptive_text_targets, [
        "details",
        "menu",
        "action_chips",
        "lyrics",
      ]);
    });

    it("preserves manual override of adaptive_text_targets under large_modern", () => {
      const normalized = normalizeCardConfig({
        template: "large_modern",
        adaptive_text_targets: ["details", "menu", "action_chips"],
      });
      assert.deepEqual(normalized.adaptive_text_targets, ["details", "menu", "action_chips"]);
    });

    it("applies landscape (Land Ho!) template defaults and land_ho alias", () => {
      assert.deepEqual(getTemplatePresetDefaults("land_ho"), TEMPLATE_CONFIGS.landscape);
      assert.deepEqual(getTemplatePresetDefaults("land-ho"), TEMPLATE_CONFIGS.landscape);
      const normalized = normalizeCardConfig({ template: "landscape" });
      assert.equal(normalized.card_layout, "landscape");
      assert.equal(normalized.control_layout, "modern");
      assert.equal(normalized.extend_artwork, true);
      assert.equal(normalized.card_height, undefined);
      assert.equal(normalized.adaptive_text, true);
      assert.deepEqual(normalized.adaptive_text_targets, ["details"]);
      assert.equal(normalized.display_timestamps, true);
      assert.equal(normalized.disable_mass_queue, false);

      const disabledAdaptive = normalizeCardConfig({
        template: "landscape",
        adaptive_text: false,
      });
      assert.deepEqual(disabledAdaptive.adaptive_text_targets, []);
    });

    it("applies i_challenge_you_to (I Challenge You To...) template defaults and aliases", () => {
      const aliases = [
        "i_challenge_you_to",
        "I Challenge You To...",
        "i-challenge-you-to",
        "i_challenge_you",
        "dual_pane",
      ];
      for (const alias of aliases) {
        assert.deepEqual(
          getTemplatePresetDefaults(alias),
          TEMPLATE_CONFIGS.i_challenge_you_to,
          `Expected alias '${alias}' to resolve to TEMPLATE_CONFIGS.i_challenge_you_to`
        );
      }

      assert.equal("entities" in TEMPLATE_CONFIGS.i_challenge_you_to, false);
      assert.equal("grid_options" in TEMPLATE_CONFIGS.i_challenge_you_to, false);
      assert.equal("idle_image" in TEMPLATE_CONFIGS.i_challenge_you_to, false);

      const normalized = normalizeCardConfig({ template: "i_challenge_you_to" });
      assert.equal(normalized.disable_mass_queue, false);
      assert.equal(normalized.dual_pane, "search");
      assert.equal(normalized.background_fade, 75);
      assert.equal(normalized.extend_artwork, true);
      assert.equal(normalized.hold_to_pin, true);
      assert.equal(normalized.appearance, "automatic");
      assert.equal(normalized.control_layout, "modern");
      assert.equal(normalized.alternate_progress_bar, true);
      assert.equal(normalized.search_view, "card");
      assert.equal(normalized.show_chip_row, "in_menu");
      assert.equal(normalized.artwork_object_fit, "scaled-contain");
      assert.equal(normalized.disable_autofocus, true);
      assert.equal(normalized.menu_artwork_gradient, false);
      assert.equal(normalized.disable_artwork_gradient, false);
      assert.equal(normalized.details_alignment, "center");
      assert.equal(normalized.card_type, "default");
      assert.equal(normalized.match_theme, true);
      assert.equal(normalized.card_layout, "standard");
      assert.equal(normalized.search_card_columns, 4);
      assert.equal(normalized.always_collapsed, "standard");
      assert.equal(normalized.card_height, 500);

      const overridden = normalizeCardConfig({
        template: "i_challenge_you_to",
        card_height: 600,
        dual_pane: "up_next",
      });
      assert.equal(overridden.card_height, 600);
      assert.equal(overridden.dual_pane, "up_next");
      assert.equal(overridden.control_layout, "modern");
    });

    it("sets adaptive_text_targets to empty array when adaptive_text is explicitly false under large_modern", () => {
      const normalized = normalizeCardConfig({
        template: "large_modern",
        adaptive_text: false,
      });
      assert.deepEqual(normalized.adaptive_text_targets, []);
    });

    it("ignores undefined properties and preserves preset defaults", () => {
      const normalized = normalizeCardConfig({
        template: "large_modern",
        progress_bar_height: undefined,
      });
      assert.equal(normalized.progress_bar_height, 16);
    });

    it("normalizes always_collapsed backwards compatible boolean and string values", () => {
      assert.equal(normalizeCardConfig().always_collapsed, "standard");
      assert.equal(normalizeCardConfig({ always_collapsed: true }).always_collapsed, "mini");
      assert.equal(normalizeCardConfig({ always_collapsed: false }).always_collapsed, "standard");
      assert.equal(normalizeCardConfig({ always_collapsed: "true" }).always_collapsed, "mini");
      assert.equal(normalizeCardConfig({ always_collapsed: "false" }).always_collapsed, "standard");
      assert.equal(normalizeCardConfig({ always_collapsed: "collapsed" }).always_collapsed, "mini");
      assert.equal(normalizeCardConfig({ always_collapsed: "mini" }).always_collapsed, "mini");
      assert.equal(normalizeCardConfig({ always_collapsed: "tiny" }).always_collapsed, "tiny");
      assert.equal(
        normalizeCardConfig({ always_collapsed: "tiny_player" }).always_collapsed,
        "tiny"
      );
      assert.equal(
        normalizeCardConfig({ always_collapsed: "tiny-player" }).always_collapsed,
        "tiny"
      );
      assert.equal(
        normalizeCardConfig({ always_collapsed: "standard" }).always_collapsed,
        "standard"
      );
    });

    it("preserves Jinja2 and JS templates for always_collapsed without normalizing", () => {
      const jinjaExpr = "{{ 'tiny' if is_state('sun.sun', 'above_horizon') else 'mini' }}";
      const jinjaBlock =
        "{% if is_state('sun.sun', 'above_horizon') %}tiny{% else %}standard{% endif %}";
      const jsTemplate =
        "[[[ return states['media_player.kitchen'].state === 'playing' ? 'tiny' : 'standard'; ]]]";

      assert.equal(
        normalizeCardConfig({ always_collapsed: jinjaExpr }).always_collapsed,
        jinjaExpr
      );
      assert.equal(
        normalizeCardConfig({ always_collapsed: jinjaBlock }).always_collapsed,
        jinjaBlock
      );
      assert.equal(
        normalizeCardConfig({ always_collapsed: jsTemplate }).always_collapsed,
        jsTemplate
      );
    });

    it("normalizes static card_layout values and preserves Jinja2/JS templates", () => {
      assert.equal(normalizeCardConfig().card_layout, "standard");
      assert.equal(normalizeCardConfig({ card_layout: "landscape" }).card_layout, "landscape");
      assert.equal(normalizeCardConfig({ card_layout: "side-by-side" }).card_layout, "landscape");
      assert.equal(normalizeCardConfig({ card_layout: "invalid" }).card_layout, "standard");

      const jinjaExpr =
        "{{ 'landscape' if is_state('input_boolean.tablet', 'on') else 'standard' }}";
      const jinjaBlock =
        "{% if is_state('input_boolean.tablet', 'on') %}landscape{% else %}standard{% endif %}";
      const jsTemplate = "[[[ return is_playing ? 'landscape' : 'standard'; ]]]";

      assert.equal(normalizeCardConfig({ card_layout: jinjaExpr }).card_layout, jinjaExpr);
      assert.equal(normalizeCardConfig({ card_layout: jinjaBlock }).card_layout, jinjaBlock);
      assert.equal(normalizeCardConfig({ card_layout: jsTemplate }).card_layout, jsTemplate);
    });

    it("normalizes card_type tiny_player and tiny-player aliases to tiny", () => {
      assert.equal(normalizeCardConfig({ card_type: "tiny_player" }).card_type, "tiny");
      assert.equal(normalizeCardConfig({ card_type: "tiny-player" }).card_type, "tiny");
    });

    it("applies template preset defaults for template: 'tiny'", () => {
      const normalized = normalizeCardConfig({ template: "tiny" });
      assert.equal(normalized.card_type, "tiny");
      assert.equal(normalized.always_collapsed, "tiny");
      assert.equal(normalized.blurred_artwork, true);
      assert.equal(normalized.progress_bar_height, 2);
    });

    it("normalizes menu_artwork_gradient configuration option", () => {
      assert.equal(normalizeCardConfig().menu_artwork_gradient, false);
      assert.equal(normalizeCardConfig({}).menu_artwork_gradient, false);
      assert.equal(
        normalizeCardConfig({ menu_artwork_gradient: true }).menu_artwork_gradient,
        true
      );
      assert.equal(
        normalizeCardConfig({ menu_artwork_gradient: false }).menu_artwork_gradient,
        false
      );
    });

    it("normalizes menu_quick_bar while preserving explicit empty arrays and custom order", () => {
      assert.deepEqual(normalizeCardConfig({}).menu_quick_bar, [
        "more_info",
        "search",
        "group_players",
      ]);
      assert.deepEqual(normalizeCardConfig({ menu_quick_bar: [] }).menu_quick_bar, []);
      assert.deepEqual(
        normalizeCardConfig({ menu_quick_bar: ["search", "players", "Custom Radio"] })
          .menu_quick_bar,
        ["search", "group_players", "Custom Radio"]
      );
    });

    it("normalizes and clamps dual_pane_main_width", () => {
      assert.equal(normalizeCardConfig({}).dual_pane_main_width, 50);
      assert.equal(normalizeCardConfig({ dual_pane_main_width: 75 }).dual_pane_main_width, 75);
      assert.equal(normalizeCardConfig({ dual_pane_main_width: "75%" }).dual_pane_main_width, 75);
      assert.equal(normalizeCardConfig({ dual_pane_main_width: 10 }).dual_pane_main_width, 20);
      assert.equal(normalizeCardConfig({ dual_pane_main_width: 95 }).dual_pane_main_width, 80);
      assert.equal(normalizeCardConfig({ dual_pane_main_width: "bad" }).dual_pane_main_width, 50);
    });

    it("normalizes and trims music_assistant_username", () => {
      assert.equal(normalizeCardConfig({}).music_assistant_username, "");
      assert.equal(
        normalizeCardConfig({ music_assistant_username: "  alice  " }).music_assistant_username,
        "alice"
      );
      assert.equal(
        normalizeCardConfig({ music_assistant_username: /** @type {any} */ (123) })
          .music_assistant_username,
        ""
      );
    });
  });

  describe("normalizeEntityConfig", () => {
    it("converts a string entity ID to an object populated with ENTITY_CONFIG_DEFAULTS", () => {
      const normalized = normalizeEntityConfig("media_player.living_room");
      assert.equal(normalized.entity, "media_player.living_room");
      assert.equal(normalized.volume_mode, "slider");
      assert.equal(normalized.volume_step, 0.05);
      assert.equal(normalized.control_layout, "classic");
      assert.equal(normalized.progress_bar_height, 6);
      assert.equal(normalized.show_idle_artwork_when_not_playing, false);
    });

    it("applies defaults to an object entry while preserving user overrides", () => {
      const rawEntry = {
        entity: "media_player.patio",
        name: "Patio Speaker",
        volume_step: 0.1,
      };
      const normalized = normalizeEntityConfig(rawEntry);
      assert.equal(normalized.entity, "media_player.patio");
      assert.equal(normalized.name, "Patio Speaker");
      assert.equal(normalized.volume_step, 0.1);
      // Defaults filled in
      assert.equal(normalized.volume_mode, "slider");
      assert.equal(normalized.control_layout, "classic");
    });

    it("trims entity-level music_assistant_username when provided as string", () => {
      const normalized = normalizeEntityConfig({
        entity: "media_player.living_room",
        music_assistant_username: "  bob  ",
      });
      assert.equal(normalized.music_assistant_username, "bob");
      const omitted = normalizeEntityConfig("media_player.living_room");
      assert.equal(omitted.music_assistant_username, undefined);
    });
  });
});
