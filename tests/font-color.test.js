import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildFontColorCssVars } from "../src/yamp-utils.js";
import { menusSheetsStyles } from "../src/styles/menus-sheets.js";
import { searchSheetStyles } from "../src/styles/search-sheet.js";
import { baseCardStyles } from "../src/styles/base-card.js";
import { controlsStyles } from "../src/styles/controls.js";

describe("font_color propagation", () => {
  describe("buildFontColorCssVars", () => {
    it("returns null for empty or non-string inputs", () => {
      assert.equal(buildFontColorCssVars(null), null);
      assert.equal(buildFontColorCssVars(undefined), null);
      assert.equal(buildFontColorCssVars(""), null);
      assert.equal(buildFontColorCssVars("   "), null);
    });

    it("builds custom properties for card, overlay, and search surfaces without clobbering chip or toast contrast", () => {
      const result = buildFontColorCssVars("#ffff");
      assert.ok(typeof result === "string");

      const expectedVars = [
        "--primary-text: #ffff",
        "--primary-text-color: #ffff",
        "--secondary-text: #ffff",
        "--secondary-text-color: #ffff",
        "--yamp-icon-color: #ffff",
        "--yamp-overlay-text: #ffff",
        "--yamp-overlay-text-secondary: color-mix(in srgb, #ffff 72%, transparent)",
        "--search-text: #ffff",
        "--search-text-secondary: color-mix(in srgb, #ffff 72%, transparent)",
        "--search-input-text: #ffff",
        "--search-thumb-placeholder-icon: color-mix(in srgb, #ffff 65%, transparent)",
      ];
      for (const decl of expectedVars) {
        assert.ok(result.includes(decl), `Expected declaration "${decl}" in "${result}"`);
      }

      assert.equal(result.includes("--yamp-chip-text"), false);
      assert.equal(result.includes("--search-success-text"), false);
    });

    it("trims whitespace around valid font color strings", () => {
      const hexResult = buildFontColorCssVars("  #00ff88  ");
      assert.ok(hexResult?.includes("--yamp-overlay-text: #00ff88"));

      const rgbaResult = buildFontColorCssVars("rgba(255, 255, 255, 0.9)");
      assert.ok(rgbaResult?.includes("--search-input-text: rgba(255, 255, 255, 0.9)"));
      assert.ok(
        rgbaResult?.includes(
          "--search-text-secondary: color-mix(in srgb, rgba(255, 255, 255, 0.9) 72%, transparent)"
        )
      );
    });
  });

  describe("stylesheet contracts", () => {
    it("keeps unselected overlay chips readable and scopes persistent controls gradient reset away from font_color", () => {
      const normalizedMenusCss = menusSheetsStyles.cssText.replace(/\s+/g, " ");
      assert.ok(
        normalizedMenusCss.includes(
          ".entity-options-sheet .chip:not([selected]), .entity-options-sheet .chip:not([selected]) .chip-label { color: var(--yamp-chip-text);"
        ),
        "menusSheetsStyles should preserve --yamp-chip-text on unselected overlay chips"
      );
      assert.ok(
        normalizedMenusCss.includes(
          ':host([data-menu-artwork-gradient="true"]:not([data-disable-artwork-gradient="true"])) .yamp-card-inner:not([data-has-font-color="true"]) .persistent-media-controls'
        ),
        "menusSheetsStyles should not overwrite font_color on .persistent-media-controls"
      );
      assert.match(
        normalizedMenusCss,
        /\.announce-chip ha-icon \{[^}]*color:\s*inherit;/,
        "menusSheetsStyles should let .announce-chip ha-icon inherit chip color"
      );
    });

    it("styles search and announce input placeholders when custom font_color is set", () => {
      const normalizedSearchCss = searchSheetStyles.cssText.replace(/\s+/g, " ");
      assert.ok(
        normalizedSearchCss.includes(
          '.yamp-card-inner[data-has-font-color="true"] .entity-options-search-input::placeholder, .yamp-card-inner[data-has-font-color="true"] .announce-input::placeholder { color: var(--yamp-overlay-text-secondary); opacity: 1;'
        ),
        'searchSheetStyles should apply --yamp-overlay-text-secondary to input placeholders under [data-has-font-color="true"]'
      );
    });

    it("propagates custom font_color to bottom custom actions and volume stepper icons", () => {
      const normalizedBaseCss = baseCardStyles.cssText.replace(/\s+/g, " ");
      assert.ok(
        normalizedBaseCss.includes(
          '.yamp-card-inner[data-has-font-color="true"] .custom-bottom-action ha-icon'
        ),
        'baseCardStyles should include .custom-bottom-action ha-icon under [data-has-font-color="true"]'
      );
      assert.ok(
        normalizedBaseCss.includes(
          '.yamp-card-inner[data-has-font-color="true"] .vol-stepper .button ha-icon'
        ),
        'baseCardStyles should include .vol-stepper .button ha-icon under [data-has-font-color="true"]'
      );
    });

    it("preserves active control accent color when custom font_color is set", () => {
      const normalizedControlsCss = controlsStyles.cssText.replace(/\s+/g, " ");
      assert.ok(
        normalizedControlsCss.includes(
          '.yamp-card-inner[data-has-font-color="true"] .button.active'
        ),
        "controlsStyles should preserve accent color for active buttons when data-has-font-color is true"
      );
      assert.ok(
        normalizedControlsCss.includes(
          '.yamp-card-inner[data-has-font-color="true"] .modern-button.active ha-icon'
        ),
        "controlsStyles should preserve accent color for active modern button icons when data-has-font-color is true"
      );
    });
  });
});
