import { html } from "lit";
import { localize } from "../../localize/localize.js";
import {
  DEFAULT_BACKGROUND_FADE,
  DEFAULT_MENU_QUICK_BAR,
  normalizeCollapsedMode,
  normalizeCardLayout,
  normalizeMenuQuickBar,
} from "../../constants.js";
import { getActionPlacement } from "../../yamp-utils.js";
import {
  VOLUME_MODE_SELECTOR,
  VOLUME_STEP_SELECTOR,
  BACKGROUND_FADE_SELECTOR,
  getAdaptiveTextSelectorOptions,
} from "../constants.js";

/**
 * Render the Look & Feel (Visual) tab in the YAMP card editor.
 * @this {import("../../types.d.ts").YetAnotherMediaPlayerEditor}
 */
export function renderVisualTab() {
  const isCardTypeTiny =
    this._config.card_type === "tiny" ||
    this._config.card_type === "tiny_player" ||
    this._config.card_type === "tiny-player";
  const cardTypeRaw = this._config.card_type ?? "default";
  const isSpecializedCardType =
    isCardTypeTiny || (cardTypeRaw !== "default" && cardTypeRaw !== "standard");
  const isAlwaysCollapsedTemplate =
    !isCardTypeTiny && this._isTemplateValue(this._config.always_collapsed);
  const collapsedMode = isCardTypeTiny
    ? "tiny"
    : isAlwaysCollapsedTemplate
      ? "template"
      : normalizeCollapsedMode(this._config.always_collapsed);

  return html`
    <div class="config-section">
      <div class="section-header">
        <div class="section-title">
          ${localize("editor.sections.look_and_feel.theme_layout.title")}
        </div>
        <div class="section-description">
          ${localize("editor.sections.look_and_feel.theme_layout.description")}
        </div>
      </div>

      <div
        data-search-keys="match_theme alternate_progress_bar"
        class="form-row form-row-multi-column"
      >
        <div>
          <ha-switch
            id="match-theme-toggle"
            .checked=${this._config.match_theme ?? false}
            @change=${(e) => this._updateConfig("match_theme", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.match_theme")}</span>
          ${this._renderTemplateIndicator("match_theme")}
        </div>
        <div>
          <ha-switch
            id="alternate-progress-bar-toggle"
            .checked=${this._config.alternate_progress_bar ?? false}
            @change=${(e) => this._updateConfig("alternate_progress_bar", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.alt_progress")}</span>
          ${this._renderTemplateIndicator("alternate_progress_bar")}
        </div>
      </div>
      <div class="form-row form-row-multi-column">
        <div class="grow-children">
          <ha-selector
            .hass=${this.hass}
            .selector=${{
              number: { min: 2, max: 48, step: 2, unit_of_measurement: "px", mode: "box" },
            }}
            .value=${this._config.progress_bar_height ?? 6}
            label="${localize("editor.labels.progress_bar_height")}"
            @value-changed=${(e) => this._updateConfig("progress_bar_height", e.detail.value)}
          ></ha-selector>
        </div>
        ${this._renderTemplateIndicator("progress_bar_height")}
        <ha-icon
          class="icon-button"
          icon="mdi:restore"
          title="${localize("common.reset_default")}"
          @click=${() => this._updateConfig("progress_bar_height", 6)}
        ></ha-icon>
      </div>
      <div class="form-row">
        <div style="display: flex; align-items: center; gap: 8px;">
          <ha-selector
            style="flex: 1;"
            .hass=${this.hass}
            .selector=${{
              select: {
                mode: "dropdown",
                options: [
                  { value: "automatic", label: localize("editor.appearance_options.automatic") },
                  { value: "light", label: localize("editor.appearance_options.light") },
                  { value: "dark", label: localize("editor.appearance_options.dark") },
                ],
              },
            }}
            .value=${this._config.appearance ?? "automatic"}
            label="${localize("editor.fields.appearance")}"
            @value-changed=${(e) => this._updateConfig("appearance", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("appearance")}
        </div>
      </div>

      <div class="form-row" data-search-keys="card_layout standard landscape horizontal tablet">
        <div class="editor-field-wrapper">
          ${
            !isSpecializedCardType && this._isTemplateMode("card_layout", this._config.card_layout)
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label"
                      >${localize("editor.fields.card_layout") || "Card Layout"}</span
                    >
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.fields.card_layout") || "Card Layout"}"
                      .value=${
                        typeof this._config.card_layout === "string" ? this._config.card_layout : ""
                      }
                      @value-changed=${(e) => this._updateConfig("card_layout", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator("card_layout")}
                    ${this._renderTemplateToggle("card_layout", this._config.card_layout, (v) =>
                      this._updateConfig("card_layout", v)
                    )}
                  </div>
                `
              : html`
                  <div class="grow-children">
                    <ha-selector
                      .hass=${this.hass}
                      class="full-width"
                      .selector=${{
                        select: {
                          mode: "dropdown",
                          options: [
                            {
                              value: "standard",
                              label: localize("editor.card_layout_options.standard") || "Standard",
                            },
                            {
                              value: "landscape",
                              label:
                                localize("editor.card_layout_options.landscape") || "Landscape",
                            },
                          ],
                        },
                      }}
                      .value=${
                        isSpecializedCardType
                          ? "standard"
                          : normalizeCardLayout(this._config.card_layout)
                      }
                      .disabled=${isSpecializedCardType}
                      label="${localize("editor.fields.card_layout") || "Card Layout"}"
                      helper="${
                        isCardTypeTiny
                          ? localize("editor.subtitles.forced_by_card_type_tiny") ||
                            "Controlled by Card Type: Tiny"
                          : localize("editor.subtitles.card_layout") || ""
                      }"
                      @value-changed=${(e) => this._updateConfig("card_layout", e.detail.value)}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator("card_layout")}
                    ${this._renderTemplateToggle(
                      "card_layout",
                      this._config.card_layout,
                      (v) => this._updateConfig("card_layout", v),
                      isSpecializedCardType
                    )}
                  </div>
                `
          }
        </div>
      </div>

      <div class="form-row" data-search-keys="font_color font color appearance text_color">
        <div class="editor-field-wrapper">
          ${
            this._isTemplateMode("font_color", this._config.font_color)
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.fields.font_color_entity")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.fields.font_color")}"
                      .value=${this._config.font_color ?? ""}
                      @value-changed=${(e) => this._updateConfig("font_color", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                `
              : html`
                  <div
                    class="grow-children"
                    style="display: flex; align-items: flex-start; gap: 12px;"
                  >
                    <div
                      style="position: relative; width: 36px; height: 36px; border-radius: 50%; overflow: hidden; border: 2px solid var(--divider-color, rgba(255,255,255,0.2)); flex: 0 0 36px; cursor: pointer; margin-top: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);"
                      title="${localize("editor.fields.font_color")}"
                    >
                      <input
                        type="color"
                        .value=${this._toHexColor(this._config.font_color)}
                        @input=${(e) => this._updateConfig("font_color", e.target.value)}
                        style="position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; cursor: pointer; border: none; padding: 0; background: transparent;"
                      />
                    </div>
                    <ha-selector
                      .hass=${this.hass}
                      class="full-width"
                      style="flex: 1;"
                      .selector=${{ text: {} }}
                      .value=${this._config.font_color ?? ""}
                      label="${localize("editor.fields.font_color")}"
                      helper="${localize("editor.subtitles.font_color_helper") || "e.g., #ffffff, rgba(255, 255, 255, 0.9), white"}"
                      @value-changed=${(e) => this._updateConfig("font_color", e.detail.value)}
                    ></ha-selector>
                  </div>
                `
          }
          <div class="field-actions">
            ${this._renderTemplateToggle("font_color", this._config.font_color, (v) =>
              this._updateConfig("font_color", v)
            )}
            <ha-icon
              class="icon-button-small ${!this._config.font_color ? "icon-button-disabled" : ""}"
              icon="mdi:restore"
              title="${localize("common.reset_default")}"
              @click=${() => this._updateConfig("font_color", undefined)}
            ></ha-icon>
          </div>
        </div>
      </div>

      <div
        data-search-keys="alternate_progress_bar always_collapsed display_timestamps"
        class="form-row form-row-multi-column"
      >
        <div
          title=${
            this._config.alternate_progress_bar ||
            collapsedMode === "mini" ||
            collapsedMode === "tiny"
              ? localize("editor.subtitles.not_available_alt_collapsed")
              : ""
          }
        >
          <ha-switch
            id="display-timestamps-toggle"
            .checked=${this._config.display_timestamps ?? false}
            @change=${(e) => this._updateConfig("display_timestamps", e.target.checked)}
            .disabled=${Boolean(
              this._config.alternate_progress_bar ||
              collapsedMode === "mini" ||
              collapsedMode === "tiny"
            )}
          ></ha-switch>
          <span>${localize("editor.labels.display_timestamps")}</span>
          ${this._renderTemplateIndicator("display_timestamps")}
        </div>
      </div>
      <div class="form-row">
        <div class="editor-field-wrapper">
          ${
            this._isTemplateMode("card_height", this._config.card_height)
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.fields.card_height")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.fields.card_height")}"
                      .value=${
                        this._config.card_height !== undefined && this._config.card_height !== null
                          ? String(this._config.card_height)
                          : ""
                      }
                      @value-changed=${(e) => this._updateConfig("card_height", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle("card_height", this._config.card_height, (v) =>
                      this._updateConfig("card_height", v)
                    )}
                    <ha-icon
                      class="icon-button-small"
                      icon="mdi:restore"
                      title="${localize("common.reset_default")}"
                      @click=${() => this._updateConfig("card_height", undefined)}
                    ></ha-icon>
                  </div>
                `
              : html`
                  <div class="grow-children">
                    <ha-selector
                      .hass=${this.hass}
                      class="full-width"
                      .selector=${{ number: { min: 0, max: 2000, mode: "box" } }}
                      label="${localize("editor.fields.card_height")}"
                      .value=${this._config.card_height ?? ""}
                      helper="${localize("editor.subtitles.card_height_full")}"
                      @value-changed=${(e) => {
                        const raw = e.detail.value;
                        if (raw === "" || raw === undefined) {
                          this._updateConfig("card_height", undefined);
                          return;
                        }
                        const parsed = Number(raw);
                        this._updateConfig(
                          "card_height",
                          Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
                        );
                      }}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle("card_height", this._config.card_height, (v) =>
                      this._updateConfig("card_height", v)
                    )}
                    <ha-icon
                      class="icon-button-small"
                      icon="mdi:restore"
                      title="${localize("common.reset_default")}"
                      @click=${() => this._updateConfig("card_height", undefined)}
                    ></ha-icon>
                  </div>
                `
          }
        </div>
      </div>
      <div
        class="form-row"
        data-search-keys="background_fade lyrics_background_fade background fade overlay menu lyrics"
      >
        ${
          this._isTemplateMode(
            "background_fade",
            this._config.background_fade ?? this._config.lyrics_background_fade
          ) ||
          this._isTemplateMode(
            "lyrics_background_fade",
            this._config.background_fade ?? this._config.lyrics_background_fade
          )
            ? html`
                <div class="editor-field-wrapper">
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label"
                      >${localize("editor.labels.background_fade") || localize("editor.labels.lyrics_background_fade")}</span
                    >
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.labels.background_fade") || localize("editor.labels.lyrics_background_fade")}"
                      .value=${
                        (this._config.background_fade ?? this._config.lyrics_background_fade) !==
                          undefined &&
                        (this._config.background_fade ?? this._config.lyrics_background_fade) !==
                          null
                          ? String(
                              this._config.background_fade ?? this._config.lyrics_background_fade
                            )
                          : ""
                      }
                      @value-changed=${(e) => {
                        this._updateConfig("background_fade", e.detail.value);
                      }}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle(
                      "background_fade",
                      this._config.background_fade ?? this._config.lyrics_background_fade,
                      (v) => this._updateConfig("background_fade", v)
                    )}
                    <ha-icon
                      class="icon-button-small"
                      icon="mdi:restore"
                      title="${localize("common.reset_default")}"
                      @click=${() => this._updateConfig("background_fade", DEFAULT_BACKGROUND_FADE)}
                    ></ha-icon>
                  </div>
                </div>
              `
            : html`
                <span class="form-label"
                  >${localize("editor.labels.background_fade") || localize("editor.labels.lyrics_background_fade")}</span
                >
                <div class="editor-field-wrapper">
                  <div class="grow-children">
                    <ha-selector
                      .hass=${this.hass}
                      class="full-width"
                      .selector=${BACKGROUND_FADE_SELECTOR}
                      helper="${localize("editor.subtitles.background_fade") || localize("editor.subtitles.lyrics_background_fade")}"
                      .value=${this._config.background_fade ?? this._config.lyrics_background_fade ?? DEFAULT_BACKGROUND_FADE}
                      @value-changed=${(e) => {
                        const raw = e.detail.value;
                        if (raw === "" || raw === undefined) {
                          this._updateConfig("background_fade", DEFAULT_BACKGROUND_FADE);
                          return;
                        }
                        const parsed = Number(raw);
                        this._updateConfig(
                          "background_fade",
                          Number.isFinite(parsed) ? parsed : DEFAULT_BACKGROUND_FADE
                        );
                      }}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle(
                      "background_fade",
                      this._config.background_fade ?? this._config.lyrics_background_fade,
                      (v) => this._updateConfig("background_fade", v)
                    )}
                    <ha-icon
                      class="icon-button-small"
                      icon="mdi:restore"
                      title="${localize("common.reset_default")}"
                      @click=${() => this._updateConfig("background_fade", DEFAULT_BACKGROUND_FADE)}
                    ></ha-icon>
                  </div>
                </div>
              `
        }
      </div>
      <div
        class="form-row"
        data-search-keys="menu_artwork_gradient background_fade artwork gradient menu overlay"
        style="${this._config.disable_artwork_gradient === true ? "opacity: 0.5;" : ""}"
        title="${
          this._config.disable_artwork_gradient === true
            ? localize("editor.subtitles.disable_artwork_gradient")
            : ""
        }"
      >
        <div>
          <ha-switch
            id="menu-artwork-gradient-toggle"
            .checked=${this._config.menu_artwork_gradient === true}
            @change=${(e) => this._updateConfig("menu_artwork_gradient", e.target.checked)}
            .disabled=${this._config.disable_artwork_gradient === true}
          ></ha-switch>
          <span>${localize("editor.labels.menu_artwork_gradient")}</span>
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.menu_artwork_gradient")}</div>
      </div>
      <div class="form-row">
        <div style="display: flex; align-items: center; gap: 8px;">
          <ha-selector
            style="flex: 1;"
            .hass=${this.hass}
            .selector=${{
              select: {
                mode: "dropdown",
                options: [
                  { value: "list", label: localize("editor.search_view_options.list") },
                  { value: "card", label: localize("editor.search_view_options.card") },
                  {
                    value: "card_minimal",
                    label: localize("editor.search_view_options.card_minimal"),
                  },
                ],
              },
            }}
            .value=${this._config.search_view ?? "list"}
            label="${localize("editor.fields.search_view")}"
            helper="${localize("editor.subtitles.search_view")}"
            @value-changed=${(e) => this._updateConfig("search_view", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("search_view")}
        </div>
      </div>
      <div class="form-row">
        <div style="display: flex; align-items: center; gap: 8px;">
          <ha-selector
            style="flex: 1;"
            .hass=${this.hass}
            .selector=${{ number: { min: 1, max: 12, step: 1, mode: "box" } }}
            .value=${this._config.search_card_columns ?? 4}
            .disabled=${this._config.search_view !== "card" && this._config.search_view !== "card_minimal"}
            label="${localize("editor.fields.search_card_columns")}"
            helper="${localize("editor.subtitles.search_card_columns")}"
            @value-changed=${(e) => this._updateConfig("search_card_columns", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("search_card_columns")}
        </div>
      </div>
      <div class="form-row">
        <ha-selector
          .hass=${this.hass}
          .selector=${{
            select: {
              mode: "dropdown",
              options: [
                {
                  value: "drag_handle",
                  label: localize("editor.queue_controls_style_options.drag_handle"),
                },
                {
                  value: "icons",
                  label: localize("editor.queue_controls_style_options.icons"),
                },
              ],
            },
          }}
          .value=${this._config.queue_controls_style ?? "drag_handle"}
          label="${localize("editor.fields.queue_controls_style")}"
          helper="${localize("editor.subtitles.queue_controls_style")}"
          @value-changed=${(e) => this._updateConfig("queue_controls_style", e.detail.value)}
        ></ha-selector>
      </div>
    </div>

    <div class="config-section">
      <div class="section-header">
        <div class="section-title">
          ${localize("editor.sections.look_and_feel.controls_typography.title")}
        </div>
        <div class="section-description">
          ${localize("editor.sections.look_and_feel.controls_typography.description")}
        </div>
      </div>
      <div class="form-row" data-search-keys="control_layout classic modern">
        <div class="editor-field-wrapper">
          ${
            this._isTemplateMode("control_layout", this._config.control_layout)
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.fields.control_layout")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.fields.control_layout")}"
                      .value=${this._config.control_layout ?? ""}
                      @value-changed=${(e) => this._updateConfig("control_layout", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator("control_layout")}
                    ${this._renderTemplateToggle(
                      "control_layout",
                      this._config.control_layout,
                      (v) => this._updateConfig("control_layout", v)
                    )}
                  </div>
                `
              : html`
                  <div class="grow-children">
                    <ha-selector
                      .hass=${this.hass}
                      class="full-width"
                      .selector=${{
                        select: {
                          mode: "dropdown",
                          options: [
                            { value: "classic", label: "Classic" },
                            { value: "modern", label: "Modern" },
                          ],
                        },
                      }}
                      .value=${this._config.control_layout ?? "classic"}
                      label="${localize("editor.fields.control_layout")}"
                      helper="${localize("editor.subtitles.control_layout_full")}"
                      @value-changed=${(e) => this._updateConfig("control_layout", e.detail.value)}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator("control_layout")}
                    ${this._renderTemplateToggle(
                      "control_layout",
                      this._config.control_layout,
                      (v) => this._updateConfig("control_layout", v)
                    )}
                  </div>
                `
          }
        </div>
      </div>
      <div
        class="form-row"
        style="${this._isTemplateValue(this._config.control_layout) || (this._config.control_layout ?? "classic") === "modern" ? "" : "opacity: 0.5;"}"
        title="${
          this._isTemplateValue(this._config.control_layout) ||
          (this._config.control_layout ?? "classic") === "modern"
            ? ""
            : localize("editor.subtitles.only_available_modern")
        }"
      >
        <div>
          <ha-switch
            .checked=${this._config.swap_pause_for_stop ?? false}
            @change=${(e) => this._updateConfig("swap_pause_for_stop", e.target.checked)}
            .disabled=${!this._isTemplateValue(this._config.control_layout) && (this._config.control_layout ?? "classic") !== "modern"}
          ></ha-switch>
          <span>${localize("editor.labels.swap_pause_stop")}</span>
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.swap_pause_stop")}</div>
      </div>
      <div class="form-row">
        <div>
          <ha-switch
            id="adaptive-controls-toggle"
            .checked=${this._config.adaptive_controls ?? false}
            @change=${(e) => this._updateConfig("adaptive_controls", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.adaptive_controls")}</span>
          ${this._renderTemplateIndicator("adaptive_controls")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.adaptive_controls")}</div>
      </div>
      <div class="form-row">
        <div>
          <ha-switch
            id="show-album-toggle"
            .checked=${this._config.show_album ?? true}
            @change=${(e) => this._updateConfig("show_album", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.show_album")}</span>
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.show_album")}</div>
      </div>
      ${
        this._isTemplateMode("lock_screen_controls", this._config.lock_screen_controls)
          ? html`
              <div
                class="form-row"
                data-search-keys="lock_screen_controls media_session lock screen ios controls experimental"
              >
                <div class="editor-field-wrapper">
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label"
                      >${localize("editor.labels.lock_screen_controls")}</span
                    >
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.labels.lock_screen_controls")}"
                      .value=${
                        typeof this._config.lock_screen_controls === "string"
                          ? this._config.lock_screen_controls
                          : ""
                      }
                      @value-changed=${(e) =>
                        this._updateConfig("lock_screen_controls", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle(
                      "lock_screen_controls",
                      this._config.lock_screen_controls,
                      (v) => this._updateConfig("lock_screen_controls", v)
                    )}
                  </div>
                </div>
                <div class="config-subtitle">
                  ${localize("editor.subtitles.lock_screen_controls")}
                </div>
              </div>
            `
          : html`
              <div
                class="form-row"
                data-search-keys="lock_screen_controls media_session lock screen ios controls experimental"
              >
                <div style="display: flex; align-items: center; gap: 8px;">
                  <ha-switch
                    id="lock-screen-controls-toggle"
                    .checked=${this._config.lock_screen_controls === true}
                    @change=${(e) => this._updateConfig("lock_screen_controls", e.target.checked)}
                  ></ha-switch>
                  <span>${localize("editor.labels.lock_screen_controls")}</span>
                  ${this._renderTemplateToggle(
                    "lock_screen_controls",
                    this._config.lock_screen_controls,
                    (v) => this._updateConfig("lock_screen_controls", v)
                  )}
                </div>
                <div class="config-subtitle">
                  ${localize("editor.subtitles.lock_screen_controls")}
                </div>
              </div>
            `
      }
      ${
        this._isTemplateMode("full_screen", this._config.full_screen)
          ? html`
              <div
                class="form-row"
                data-search-keys="full_screen fullscreen overlay view fill screen"
              >
                <div class="editor-field-wrapper">
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.labels.full_screen")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.labels.full_screen")}"
                      .value=${
                        typeof this._config.full_screen === "string" ? this._config.full_screen : ""
                      }
                      @value-changed=${(e) => this._updateConfig("full_screen", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle("full_screen", this._config.full_screen, (v) =>
                      this._updateConfig("full_screen", v)
                    )}
                  </div>
                </div>
                <div class="config-subtitle">${localize("editor.subtitles.full_screen")}</div>
              </div>
            `
          : html`
              <div
                class="form-row"
                data-search-keys="full_screen fullscreen overlay view fill screen"
              >
                <div style="display: flex; align-items: center; gap: 8px;">
                  <ha-switch
                    id="full-screen-toggle"
                    .checked=${this._config.full_screen === true}
                    @change=${(e) => this._updateConfig("full_screen", e.target.checked)}
                  ></ha-switch>
                  <span>${localize("editor.labels.full_screen")}</span>
                  ${this._renderTemplateToggle("full_screen", this._config.full_screen, (v) =>
                    this._updateConfig("full_screen", v)
                  )}
                </div>
                <div class="config-subtitle">${localize("editor.subtitles.full_screen")}</div>
              </div>
            `
      }
      <div class="form-row">
        <div>
          <ha-switch
            id="hide-active-entity-label-toggle"
            .checked=${this._config.hide_active_entity_label ?? false}
            @change=${(e) => this._updateConfig("hide_active_entity_label", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.hide_active_entity")}</span>
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.hide_menu_player")}</div>
      </div>
      <div class="form-row">
        <div>
          <ha-switch
            id="hide-active-entity-label-on-idle-toggle"
            .checked=${this._config.hide_active_entity_label_on_idle ?? false}
            @change=${(e) =>
              this._updateConfig("hide_active_entity_label_on_idle", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.hide_active_entity_on_idle")}</span>
        </div>
        <div class="config-subtitle">
          ${localize("editor.subtitles.hide_active_entity_on_idle")}
        </div>
      </div>
      <div
        class="form-row"
        data-search-keys="adaptive_text adaptive_text_targets lyrics details menu action_chips"
      >
        <div class="full-width">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <span class="form-label">${localize("editor.labels.adaptive_text_elements")}</span>
            ${this._renderTemplateIndicator("adaptive_text_targets")}
          </div>
          <div class="config-subtitle">${localize("editor.subtitles.adaptive_text")}</div>
          <ha-selector
            .hass=${this.hass}
            .selector=${{
              select: {
                multiple: true,
                options: getAdaptiveTextSelectorOptions(),
              },
            }}
            .value=${this._getAdaptiveTextTargetsValue()}
            @value-changed=${(e) => this._onAdaptiveTextTargetsChanged(e.detail.value)}
          ></ha-selector>
        </div>
      </div>
      <div class="form-row">
        <div style="display: flex; align-items: center; gap: 8px;">
          <ha-selector
            style="flex: 1;"
            .hass=${this.hass}
            .selector=${{
              select: {
                mode: "dropdown",
                options: [
                  { value: "left", label: "Left" },
                  { value: "center", label: "Center" },
                  { value: "right", label: "Right" },
                  { value: "none", label: "None" },
                ],
              },
            }}
            .value=${this._config.details_alignment ?? "left"}
            label="${localize("editor.fields.details_alignment")}"
            @value-changed=${(e) => this._updateConfig("details_alignment", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("details_alignment")}
        </div>
      </div>
      <div class="form-row">
        <div style="display: flex; align-items: center; gap: 8px;">
          <ha-selector
            style="flex: 1;"
            .hass=${this.hass}
            .selector=${VOLUME_MODE_SELECTOR}
            .value=${this._config.volume_mode ?? "slider"}
            label="${localize("editor.fields.volume_mode")}"
            @value-changed=${(e) => this._updateConfig("volume_mode", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("volume_mode")}
        </div>
      </div>
      ${html`
        <div class="form-row form-row-multi-column">
          <div class="grow-children">
            <ha-selector
              .hass=${this.hass}
              .selector=${VOLUME_STEP_SELECTOR}
              .value=${this._config.volume_step ?? 0.05}
              .disabled=${this._config.volume_mode !== "stepper"}
              label="${localize("editor.fields.vol_step")}"
              @value-changed=${(e) => this._updateConfig("volume_step", e.detail.value)}
            ></ha-selector>
          </div>
          ${this._renderTemplateIndicator("volume_step")}
          <ha-icon
            class="icon-button"
            icon="mdi:restore"
            title="${localize("common.reset_default")}"
            @click=${() => this._updateConfig("volume_step", 0.05)}
          ></ha-icon>
        </div>
      `}
    </div>

    <div class="config-section">
      <div class="section-header">
        <div class="section-title">
          ${localize("editor.sections.look_and_feel.collapsed_idle.title")}
        </div>
        <div class="section-description">
          ${localize("editor.sections.look_and_feel.collapsed_idle.description")}
        </div>
      </div>

      <div
        data-search-keys="collapse_on_idle always_collapsed hide_menu_player pin_search_headers expand_on_search"
        class="form-row form-row-multi-column"
      >
        <div>
          <ha-switch
            id="collapse-on-idle-toggle"
            .checked=${this._config.collapse_on_idle ?? false}
            @change=${(e) => this._updateConfig("collapse_on_idle", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.collapse_on_idle")}</span>
        </div>
        <div
          style="${collapsedMode === "mini" || collapsedMode === "tiny" ? "opacity: 0.5;" : ""}"
          title="${
            collapsedMode === "mini" || collapsedMode === "tiny"
              ? localize("editor.subtitles.not_available_collapsed")
              : ""
          }"
        >
          <ha-switch
            id="hide-menu-player-toggle"
            .checked=${this._config.hide_menu_player ?? false}
            @change=${(e) => this._updateConfig("hide_menu_player", e.target.checked)}
            .disabled=${collapsedMode === "mini" || collapsedMode === "tiny"}
          ></ha-switch>
          <span>${localize("editor.labels.hide_menu_player_toggle")}</span>
          ${this._renderTemplateIndicator("hide_menu_player")}
        </div>
      </div>
      ${
        !isCardTypeTiny && this._isTemplateMode("always_collapsed", this._config.always_collapsed)
          ? html`
              <div
                class="form-row"
                data-search-keys="always_collapsed standard mini tiny expand_on_search"
              >
                <div class="editor-field-wrapper">
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.labels.always_collapsed")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.labels.always_collapsed")}"
                      .value=${
                        this._config.always_collapsed !== undefined &&
                        this._config.always_collapsed !== null
                          ? String(this._config.always_collapsed)
                          : ""
                      }
                      @value-changed=${(e) =>
                        this._updateConfig("always_collapsed", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator("always_collapsed")}
                    ${this._renderTemplateToggle(
                      "always_collapsed",
                      this._config.always_collapsed,
                      (v) => this._updateConfig("always_collapsed", v)
                    )}
                  </div>
                </div>
              </div>
            `
          : html`
              <div
                data-search-keys="always_collapsed standard mini tiny expand_on_search"
                class="form-row form-row-multi-column"
              >
                <div style="display: flex; align-items: center; gap: 8px; flex: 1;">
                  <ha-selector
                    style="flex: 1;"
                    .hass=${this.hass}
                    .selector=${{
                      select: {
                        mode: "dropdown",
                        options: [
                          {
                            value: "standard",
                            label:
                              localize("editor.always_collapsed_options.standard") || "Standard",
                          },
                          {
                            value: "mini",
                            label: localize("editor.always_collapsed_options.mini") || "Mini",
                          },
                          {
                            value: "tiny",
                            label: localize("editor.always_collapsed_options.tiny") || "Tiny",
                          },
                        ],
                      },
                    }}
                    .value=${isCardTypeTiny ? "tiny" : normalizeCollapsedMode(this._config.always_collapsed)}
                    .disabled=${isCardTypeTiny}
                    helper="${isCardTypeTiny ? localize("editor.subtitles.forced_by_card_type_tiny") || "Controlled by Card Type: Tiny" : ""}"
                    label="${localize("editor.labels.always_collapsed")}"
                    @value-changed=${(e) => this._updateConfig("always_collapsed", e.detail.value)}
                  ></ha-selector>
                  ${this._renderTemplateIndicator("always_collapsed")}
                  ${this._renderTemplateToggle(
                    "always_collapsed",
                    this._config.always_collapsed,
                    (v) => this._updateConfig("always_collapsed", v),
                    isCardTypeTiny
                  )}
                </div>
                <div
                  style="${collapsedMode === "mini" ? "" : "opacity: 0.5;"}"
                  title="${
                    collapsedMode === "mini"
                      ? ""
                      : localize("editor.subtitles.only_available_collapsed")
                  }"
                >
                  <ha-switch
                    id="expand-on-search-toggle"
                    .checked=${this._config.expand_on_search ?? false}
                    @change=${(e) => this._updateConfig("expand_on_search", e.target.checked)}
                    .disabled=${collapsedMode !== "mini"}
                  ></ha-switch>
                  <span>${localize("editor.labels.expand_on_search")}</span>
                </div>
              </div>
            `
      }
      <div class="form-row">
        <div class="config-subtitle">${localize("editor.subtitles.collapse_expand")}</div>
      </div>
      <div
        data-search-keys="disable_mini_menu"
        class="form-row"
        style="${collapsedMode === "mini" && !this._config.expand_on_search ? "" : "opacity: 0.5;"}"
        title="${
          collapsedMode === "mini" && !this._config.expand_on_search
            ? ""
            : localize("editor.subtitles.only_available_mini_menu")
        }"
      >
        <div style="display: flex; align-items: center; gap: 8px;">
          <ha-switch
            id="disable-mini-menu-toggle"
            .checked=${this._config.disable_mini_menu === true}
            @change=${(e) => this._updateConfig("disable_mini_menu", e.target.checked)}
            .disabled=${!(collapsedMode === "mini" && !this._config.expand_on_search)}
          ></ha-switch>
          <span>${localize("editor.labels.disable_mini_menu")}</span>
        </div>
      </div>
      <div class="form-row">
        <div class="config-subtitle">${localize("editor.subtitles.disable_mini_menu")}</div>
      </div>
      <div class="form-row" data-search-keys="menu_style">
        <ha-selector
          .hass=${this.hass}
          .selector=${{
            select: {
              mode: "dropdown",
              options: [
                { value: "hybrid", label: localize("editor.menu_styles.hybrid") },
                { value: "grid", label: localize("editor.menu_styles.grid") },
                { value: "grouped", label: localize("editor.menu_styles.grouped") },
                { value: "list", label: localize("editor.menu_styles.list") },
              ],
            },
          }}
          .value=${this._config.menu_style || "hybrid"}
          label="${localize("editor.labels.menu_style")}"
          @value-changed=${(e) => this._updateConfig("menu_style", e.detail.value)}
        ></ha-selector>
      </div>
      <div class="form-row">
        <div class="config-subtitle">${localize("editor.subtitles.menu_style")}</div>
      </div>
      ${(() => {
        const isHybridMenu = (this._config.menu_style || "hybrid") === "hybrid";
        const standardOptions = [
          { value: "more_info", label: localize("card.menu.more_info") || "More Info" },
          { value: "search", label: localize("common.search") || "Search" },
          { value: "source", label: localize("card.menu.source") || "Source" },
          { value: "sound_mode", label: localize("card.menu.sound_mode") || "Sound Mode" },
          {
            value: "group_players",
            label:
              localize("card.menu.players") || localize("card.menu.group_players") || "Players",
          },
          {
            value: "remote_controls",
            label: localize("card.menu.remote_controls") || "Remote",
          },
          { value: "announce", label: localize("card.menu.announce") || "Announce" },
          { value: "lyrics", label: localize("card.sections.lyrics") || "Lyrics" },
          { value: "full_screen", label: localize("card.menu.full_screen") || "Full Screen" },
        ];
        const configuredActions = Array.isArray(this._config?.actions) ? this._config.actions : [];
        const seenCustomValues = new Set();
        const customActionOptions = [];
        for (let i = 0; i < configuredActions.length; i++) {
          const a = configuredActions[i];
          if (!a || a.action === "sync_selected_entity" || a.action === "select_entity") {
            continue;
          }
          const placement = getActionPlacement(a, i);
          const isTemplatedPlacement =
            typeof placement === "string" &&
            (placement.includes("{{") ||
              placement.includes("{%") ||
              placement.trim().startsWith("[[["));
          if (placement !== "menu" && !isTemplatedPlacement) {
            continue;
          }
          const val = a.id || a.name || a.label || a.service || "custom_action";
          if (seenCustomValues.has(val)) continue;
          seenCustomValues.add(val);
          const label = a.name || a.label || a.id || a.service || "Custom Action";
          customActionOptions.push({
            value: val,
            label: `${label} (${localize("editor.fields.menu_item") || "Menu Item"})`,
          });
        }
        const existingQuickBar =
          this._config.menu_quick_bar !== undefined
            ? normalizeMenuQuickBar(this._config.menu_quick_bar)
            : [...DEFAULT_MENU_QUICK_BAR];
        const knownValues = new Set([
          ...standardOptions.map((o) => o.value),
          ...customActionOptions.map((o) => o.value),
        ]);
        const extraOptions = existingQuickBar
          .filter((v) => !knownValues.has(v))
          .map((v) => ({ value: v, label: v }));
        const quickBarOptions = [...standardOptions, ...customActionOptions, ...extraOptions];

        return html`
          <div
            class="form-row"
            data-search-keys="menu_quick_bar quick_bar favorites more_info search source sound_mode group_players players remote_controls announce lyrics full_screen"
            style="${isHybridMenu ? "" : "opacity: 0.5;"}"
            title="${isHybridMenu ? "" : localize("editor.subtitles.only_available_hybrid_menu")}"
          >
            <ha-selector
              .hass=${this.hass}
              .disabled=${!isHybridMenu}
              .selector=${{
                select: {
                  mode: "dropdown",
                  multiple: true,
                  custom_value: true,
                  options: quickBarOptions,
                },
              }}
              .value=${existingQuickBar}
              label="${localize("editor.labels.menu_quick_bar")}"
              @value-changed=${(e) => {
                const next = normalizeMenuQuickBar(
                  Array.isArray(e.detail.value) ? e.detail.value : []
                );
                if (
                  next.length === existingQuickBar.length &&
                  next.every((val, idx) => val === existingQuickBar[idx])
                ) {
                  return;
                }
                this._updateConfig("menu_quick_bar", next);
              }}
            ></ha-selector>
          </div>
          <div class="form-row" style="${isHybridMenu ? "" : "opacity: 0.5;"}">
            <div class="config-subtitle">${localize("editor.subtitles.menu_quick_bar")}</div>
          </div>
        `;
      })()}
      <div class="form-row">
        <ha-selector
          .hass=${this.hass}
          .selector=${{
            select: {
              mode: "dropdown",
              options: [
                { value: "default", label: "Default" },
                { value: "search", label: "Search" },
                { value: "search-recently-played", label: "Recently Played" },
                { value: "search-next-up", label: "Next Up" },
              ],
            },
          }}
          .value=${this._config.idle_screen ?? "default"}
          label="${localize("editor.fields.idle_screen")}"
          @value-changed=${(e) => this._updateConfig("idle_screen", e.detail.value)}
        ></ha-selector>
        <div class="config-subtitle">${localize("editor.subtitles.idle_screen")}</div>
      </div>
    </div>
  `;
}
