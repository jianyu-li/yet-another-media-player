import { html, nothing } from "lit";
import { localize } from "../../localize/localize.js";
import {
  DEFAULT_DUAL_PANE_MAIN_WIDTH,
  normalizeCollapsedMode,
  normalizeCardType,
  normalizeDualPaneMainWidth,
  resolveDualPaneConfig,
  getTemplatePresetDefaults,
} from "../../constants.js";
import { DUAL_PANE_MAIN_WIDTH_SELECTOR } from "../constants.js";

/**
 * Render the Behavior tab in the YAMP card editor.
 * @this {import("../../types.d.ts").YetAnotherMediaPlayerEditor}
 */
export function renderBehaviorTab() {
  const collapsedMode = normalizeCollapsedMode(this._config.always_collapsed);
  const isTiny =
    this._config.card_type === "tiny" ||
    this._config.card_type === "tiny_player" ||
    this._config.card_type === "tiny-player" ||
    collapsedMode === "tiny";
  const pinSearchHeadersDisabled =
    isTiny ||
    (this._config.entities?.length === 1 &&
      collapsedMode === "mini" &&
      this._config.expand_on_search !== true);

  const dualPaneResolved = resolveDualPaneConfig(this._config);
  const isDualPaneTemplate = this._isTemplateMode("dual_pane", this._config.dual_pane);
  const dualPaneValue =
    dualPaneResolved && dualPaneResolved.enabled && dualPaneResolved.cardType
      ? dualPaneResolved.cardType
      : "none";
  const dualPaneEnabled = dualPaneValue !== "none" || isDualPaneTemplate;
  const dualPaneMainWidth = isDualPaneTemplate
    ? normalizeDualPaneMainWidth(this._config?.dual_pane_main_width)
    : (dualPaneResolved?.mainWidth ?? DEFAULT_DUAL_PANE_MAIN_WIDTH);
  const primaryCardType = normalizeCardType(this._config?.card_type);
  const hasIsolatedDualPaneEntities = Boolean(dualPaneResolved?.overrides?.entities);
  const allDualPaneOptions = [
    {
      value: "none",
      label:
        localize("editor.dual_pane_options.none") &&
        localize("editor.dual_pane_options.none") !== "editor.dual_pane_options.none"
          ? localize("editor.dual_pane_options.none")
          : "None (Single Pane)",
    },
    {
      value: "default",
      label: localize("editor.card_type_options.default"),
    },
    {
      value: "search",
      label: localize("editor.card_type_options.search"),
    },
    {
      value: "group_players",
      label:
        localize("editor.card_type_options.players") ||
        localize("editor.card_type_options.group_players") ||
        "Players",
    },
    {
      value: "up_next",
      label: localize("editor.card_type_options.up_next"),
    },
    {
      value: "remote_control",
      label: localize("editor.card_type_options.remote_control"),
    },
    {
      value: "tiny",
      label: localize("editor.card_type_options.tiny") || "Tiny",
    },
  ];
  const dualPaneOptions = hasIsolatedDualPaneEntities
    ? allDualPaneOptions
    : allDualPaneOptions.filter(
        (opt) =>
          opt.value === "none" || opt.value !== primaryCardType || opt.value === dualPaneValue
      );
  const showSameTypeWarning =
    !isDualPaneTemplate &&
    !hasIsolatedDualPaneEntities &&
    dualPaneValue !== "none" &&
    dualPaneValue === primaryCardType;

  const onDualPaneChange = (e) => {
    const newVal = e.detail?.value;
    if (!newVal) return;
    const currentResolved = resolveDualPaneConfig(this._config);
    const currentVal =
      currentResolved && currentResolved.enabled && currentResolved.cardType
        ? currentResolved.cardType
        : "none";
    if (newVal === currentVal) return;

    const newYaml = { ...this._yamlConfig };
    delete newYaml.dual_pane_card_type;

    if (newVal === "none") {
      const templateName =
        (typeof this._getEffectiveTemplate === "function"
          ? this._getEffectiveTemplate()
          : this._config?.template) || "custom";
      const templateBase = getTemplatePresetDefaults(templateName);
      if (templateBase && templateBase.dual_pane) {
        newYaml.dual_pane = false;
      } else {
        delete newYaml.dual_pane;
      }
    } else if (
      typeof newYaml.dual_pane === "object" &&
      newYaml.dual_pane !== null &&
      !Array.isArray(newYaml.dual_pane)
    ) {
      const updatedDp = { ...newYaml.dual_pane, card_type: newVal };
      if (updatedDp.enabled === false) {
        delete updatedDp.enabled;
      }
      delete updatedDp.type;
      newYaml.dual_pane = updatedDp;
    } else {
      newYaml.dual_pane = newVal;
    }

    this._yamlConfig = newYaml;
    this._config = this._buildEffectiveConfig(newYaml, this._config?.entities);
    this._isInternalUpdate = true;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: newYaml },
        bubbles: true,
        composed: true,
      })
    );
  };

  const onDualPaneMainWidthChange = (rawValue, isReset = false) => {
    const newYaml = { ...this._yamlConfig };
    let cleanedObjectKeys = false;
    if (
      typeof newYaml.dual_pane === "object" &&
      newYaml.dual_pane !== null &&
      !Array.isArray(newYaml.dual_pane) &&
      ("main_width" in newYaml.dual_pane || "dual_pane_main_width" in newYaml.dual_pane)
    ) {
      const updatedDp = { ...newYaml.dual_pane };
      delete updatedDp.main_width;
      delete updatedDp.dual_pane_main_width;
      newYaml.dual_pane = updatedDp;
      cleanedObjectKeys = true;
    }

    if (isReset || rawValue === "" || rawValue === undefined || rawValue === null) {
      const templateName =
        (typeof this._getEffectiveTemplate === "function"
          ? this._getEffectiveTemplate()
          : this._config?.template) || "custom";
      const templateBase = getTemplatePresetDefaults(templateName);
      if (templateBase && templateBase.dual_pane_main_width !== undefined) {
        newYaml.dual_pane_main_width = DEFAULT_DUAL_PANE_MAIN_WIDTH;
      } else {
        delete newYaml.dual_pane_main_width;
      }
      if (!cleanedObjectKeys && dualPaneMainWidth === DEFAULT_DUAL_PANE_MAIN_WIDTH) {
        return;
      }
    } else {
      const nextWidth = normalizeDualPaneMainWidth(rawValue);
      if (!cleanedObjectKeys && nextWidth === dualPaneMainWidth) {
        return;
      }
      newYaml.dual_pane_main_width = nextWidth;
    }

    this._yamlConfig = newYaml;
    this._config = this._buildEffectiveConfig(newYaml, this._config?.entities);
    this._isInternalUpdate = true;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: newYaml },
        bubbles: true,
        composed: true,
      })
    );
  };

  return html`
    <div class="config-section">
      <div class="form-row">
        <div style="display: flex; align-items: center; gap: 8px;">
          <ha-selector
            style="flex: 1;"
            .hass=${this.hass}
            .selector=${{
              select: {
                mode: "dropdown",
                options: [
                  { value: "default", label: localize("editor.card_type_options.default") },
                  { value: "search", label: localize("editor.card_type_options.search") },
                  {
                    value: "group_players",
                    label:
                      localize("editor.card_type_options.players") ||
                      localize("editor.card_type_options.group_players") ||
                      "Players",
                  },
                  { value: "up_next", label: localize("editor.card_type_options.up_next") },
                  {
                    value: "remote_control",
                    label: localize("editor.card_type_options.remote_control"),
                  },
                  { value: "tiny", label: localize("editor.card_type_options.tiny") || "Tiny" },
                ],
              },
            }}
            .value=${
              this._config.card_type === "players" ||
              this._config.card_type === "group_players" ||
              this._config.card_type === "group-players" ||
              this._config.card_type === "dedicated_players" ||
              this._config.card_type === "dedicated-players" ||
              this._config.card_type === "dedicated_grouping" ||
              this._config.card_type === "dedicated-grouping" ||
              this._config.card_type === "transfer_queue" ||
              this._config.card_type === "transfer-queue"
                ? "group_players"
                : this._config.card_type === "tiny" ||
                    this._config.card_type === "tiny_player" ||
                    this._config.card_type === "tiny-player"
                  ? "tiny"
                  : (this._config.card_type ?? "default")
            }
            label="${localize("editor.fields.card_type")}"
            @value-changed=${(e) => this._updateConfig("card_type", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("card_type")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.card_type")}</div>
      </div>
      <div
        class="form-row"
        data-search-keys="dual_pane dual_pane_card_type secondary pane side none default search group_players players up_next remote_control tiny"
      >
        <div class="editor-field-wrapper">
          ${
            isDualPaneTemplate
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.fields.dual_pane")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.fields.dual_pane")}"
                      .value=${
                        typeof this._config.dual_pane === "string" ? this._config.dual_pane : ""
                      }
                      @value-changed=${(e) => this._updateConfig("dual_pane", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator ? this._renderTemplateIndicator("dual_pane") : ""}
                    ${this._renderTemplateToggle("dual_pane", this._config.dual_pane, (v) =>
                      this._updateConfig("dual_pane", v)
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
                          options: dualPaneOptions,
                        },
                      }}
                      .value=${dualPaneValue}
                      label="${localize("editor.fields.dual_pane")}"
                      @value-changed=${onDualPaneChange}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator ? this._renderTemplateIndicator("dual_pane") : ""}
                    ${this._renderTemplateToggle("dual_pane", this._config.dual_pane, (v) =>
                      this._updateConfig("dual_pane", v)
                    )}
                  </div>
                `
          }
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.dual_pane")}</div>
        ${
          showSameTypeWarning
            ? html`
                <div
                  class="config-subtitle"
                  style="color: var(--warning-color, #ff9800); margin-top: 4px;"
                >
                  ${localize("editor.subtitles.dual_pane_same_type")}
                </div>
              `
            : nothing
        }
      </div>
      <div
        class="form-row form-row-multi-column"
        data-search-keys="dual_pane_main_width dual_pane width split percentage ratio pane"
      >
        <div class="grow-children">
          <ha-selector
            .hass=${this.hass}
            .selector=${DUAL_PANE_MAIN_WIDTH_SELECTOR}
            .value=${dualPaneMainWidth}
            .disabled=${!dualPaneEnabled}
            label="${localize("editor.fields.dual_pane_main_width")}"
            helper="${localize("editor.subtitles.dual_pane_main_width")}"
            @value-changed=${(e) => onDualPaneMainWidthChange(e.detail?.value)}
          ></ha-selector>
        </div>
        <ha-icon
          class="icon-button ${!dualPaneEnabled || dualPaneMainWidth === DEFAULT_DUAL_PANE_MAIN_WIDTH ? "icon-button-disabled" : ""}"
          icon="mdi:restore"
          role="button"
          aria-label="${localize("common.reset_default")}"
          title="${localize("common.reset_default")}"
          @click=${() => {
            if (!dualPaneEnabled || dualPaneMainWidth === DEFAULT_DUAL_PANE_MAIN_WIDTH) return;
            onDualPaneMainWidthChange(undefined, true);
          }}
        ></ha-icon>
      </div>
    </div>

    <div class="config-section">
      <div class="section-header">
        <div class="section-title">${localize("editor.sections.behavior.idle_chips.title")}</div>
        <div class="section-description">
          ${localize("editor.sections.behavior.idle_chips.description")}
        </div>
      </div>
      <div class="form-row form-row-multi-column">
        <div class="grow-children">
          <ha-selector
            .hass=${this.hass}
            .selector=${{
              number: { min: 0, step: 1000, unit_of_measurement: "ms", mode: "box" },
            }}
            .value=${this._config.idle_timeout_ms ?? 60000}
            label="${localize("editor.fields.idle_timeout")}"
            @value-changed=${(e) => this._updateConfig("idle_timeout_ms", e.detail.value)}
          ></ha-selector>
          <div class="config-subtitle">${localize("editor.subtitles.idle_timeout")}</div>
        </div>
        <ha-icon
          class="icon-button"
          icon="mdi:restore"
          title="${localize("common.reset_default")}"
          @click=${() => this._updateConfig("idle_timeout_ms", 60000)}
        ></ha-icon>
      </div>
      <div class="form-row" data-search-keys="show_chip_row auto always in_menu in_menu_on_idle">
        <div class="editor-field-wrapper">
          ${
            this._isTemplateMode("show_chip_row", this._config.show_chip_row)
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.fields.show_chip_row")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.fields.show_chip_row")}"
                      .value=${
                        typeof this._config.show_chip_row === "string"
                          ? this._config.show_chip_row
                          : ""
                      }
                      @value-changed=${(e) => this._updateConfig("show_chip_row", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator("show_chip_row")}
                    ${this._renderTemplateToggle("show_chip_row", this._config.show_chip_row, (v) =>
                      this._updateConfig("show_chip_row", v)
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
                            { value: "auto", label: "Auto" },
                            { value: "always", label: "Always" },
                            { value: "in_menu", label: "In Menu" },
                            { value: "in_menu_on_idle", label: "In Menu on Idle" },
                          ],
                        },
                      }}
                      .value=${this._config.show_chip_row ?? "auto"}
                      label="${localize("editor.fields.show_chip_row")}"
                      @value-changed=${(e) => this._updateConfig("show_chip_row", e.detail.value)}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateIndicator("show_chip_row")}
                    ${this._renderTemplateToggle("show_chip_row", this._config.show_chip_row, (v) =>
                      this._updateConfig("show_chip_row", v)
                    )}
                  </div>
                `
          }
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.show_chip_row")}</div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="dim-chips-on-idle-toggle"
            .checked=${this._config.dim_chips_on_idle ?? true}
            @change=${(e) => this._updateConfig("dim_chips_on_idle", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.dim_chips")}</span>
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.dim_chips")}</div>
      </div>
    </div>

    <div class="config-section">
      <div class="section-header">
        <div class="section-title">
          ${localize("editor.sections.behavior.interactions_search.title")}
        </div>
        <div class="section-description">
          ${localize("editor.sections.behavior.interactions_search.description")}
        </div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="always-show-quick-group-toggle"
            .checked=${this._config.always_show_quick_group ?? false}
            @change=${(e) => this._updateConfig("always_show_quick_group", e.target.checked)}
          ></ha-switch>
          <label for="always-show-quick-group-toggle"
            >${localize("editor.labels.always_show_group")}</label
          >
          ${this._renderTemplateIndicator("always_show_quick_group")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.always_show_group")}</div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="hold-to-pin-toggle"
            .checked=${this._config.hold_to_pin ?? false}
            @change=${(e) => this._updateConfig("hold_to_pin", e.target.checked)}
          ></ha-switch>
          <label for="hold-to-pin-toggle">${localize("editor.labels.hold_to_pin")}</label>
          ${this._renderTemplateIndicator("hold_to_pin")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.hold_to_pin")}</div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="show-volume-overlay-toggle"
            .checked=${this._config.show_volume_overlay ?? false}
            @change=${(e) => this._updateConfig("show_volume_overlay", e.target.checked)}
          ></ha-switch>
          <label for="show-volume-overlay-toggle"
            >${localize("editor.labels.show_volume_overlay")}</label
          >
          ${this._renderTemplateIndicator("show_volume_overlay")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.show_volume_overlay")}</div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="hold-title-for-volume-toggle"
            .checked=${this._config.hold_title_for_volume ?? false}
            @change=${(e) => this._updateConfig("hold_title_for_volume", e.target.checked)}
          ></ha-switch>
          <label for="hold-title-for-volume-toggle"
            >${localize("editor.labels.hold_title_for_volume")}</label
          >
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.hold_title_for_volume")}</div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            .checked=${this._config.disable_autofocus ?? false}
            @change=${(e) => this._updateConfig("disable_autofocus", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.disable_autofocus")}</span>
          ${this._renderTemplateIndicator("disable_autofocus")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.disable_autofocus")}</div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="default-search-favorites-toggle"
            .checked=${this._config.default_search_favorites ?? false}
            @change=${(e) => this._updateConfig("default_search_favorites", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.default_search_favorites")}</span>
          ${this._renderTemplateIndicator("default_search_favorites")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.default_search_favorites")}</div>
      </div>

      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            .checked=${this._config.keep_filters_on_search ?? false}
            @change=${(e) => this._updateConfig("keep_filters_on_search", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.keep_filters")}</span>
          ${this._renderTemplateIndicator("keep_filters_on_search")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.search_within_filter")}</div>
      </div>

      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="dismiss-search-on-play-toggle"
            .checked=${this._config.dismiss_search_on_play ?? true}
            @change=${(e) => this._updateConfig("dismiss_search_on_play", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.dismiss_on_play")}</span>
          ${this._renderTemplateIndicator("dismiss_search_on_play")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.close_search_on_play")}</div>
      </div>

      <div
        data-search-keys="always_collapsed expand_on_search pin_search_headers"
        class="form-row form-row-multi-column"
      >
        <div
          style="${pinSearchHeadersDisabled ? "opacity: 0.5;" : ""}"
          title="${
            isTiny
              ? localize("editor.subtitles.not_available_tiny")
              : this._config.entities?.length === 1 &&
                  collapsedMode === "mini" &&
                  this._config.expand_on_search !== true
                ? localize("editor.subtitles.not_available_single_collapsed")
                : ""
          }"
        >
          <ha-switch
            id="pin-search-headers-toggle"
            .checked=${this._config.pin_search_headers ?? false}
            @change=${(e) => this._updateConfig("pin_search_headers", e.target.checked)}
            .disabled=${pinSearchHeadersDisabled}
          ></ha-switch>
          <span>${localize("editor.labels.pin_headers")}</span>
          ${this._renderTemplateIndicator("pin_search_headers")}
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.pin_search_headers")}</div>
      </div>

      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="hide-search-headers-on-idle-toggle"
            .checked=${this._config.hide_search_headers_on_idle ?? false}
            @change=${(e) => this._updateConfig("hide_search_headers_on_idle", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.hide_search_headers_on_idle")}</span>
        </div>
        <div class="config-subtitle">
          ${localize("editor.subtitles.hide_search_headers_on_idle")}
        </div>
      </div>

      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="disable-mass-queue-toggle"
            .checked=${this._config.disable_mass_queue ?? false}
            @change=${(e) => this._updateConfig("disable_mass_queue", e.target.checked)}
          ></ha-switch>
          <span>${localize("editor.labels.disable_mass")}</span>
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.disable_mass")}</div>
      </div>
      <div data-search-keys="hide_reorder_progress" class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="hide-reorder-progress-toggle"
            .checked=${this._config.hide_reorder_progress ?? false}
            @change=${(e) => this._updateConfig("hide_reorder_progress", e.target.checked)}
          ></ha-switch>
          <label for="hide-reorder-progress-toggle"
            >${localize("editor.labels.hide_reorder_progress_toggle")}</label
          >
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.hide_reorder_progress")}</div>
      </div>

      <div data-search-keys="search_results_limit" class="form-row form-row-multi-column">
        <div class="grow-children number-input-with-note">
          <ha-selector
            .selector=${{ number: { min: 0, max: 1000, step: 1, mode: "box" } }}
            .value=${this._config.search_results_limit ?? 20}
            label="${localize("editor.fields.search_limit")}"
            helper="${localize("editor.subtitles.search_limit_full")}"
            @value-changed=${(e) => this._updateConfig("search_results_limit", e.detail.value)}
          ></ha-selector>
        </div>
        <ha-icon
          class="icon-button"
          id="search-limit-reset"
          icon="mdi:restore"
          title="${localize("common.reset_default")}"
          @click=${() => this._updateConfig("search_results_limit", 20)}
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
                  { value: "all", label: localize("search.filters.all") },
                  { value: "artist", label: localize("search.filters.artist") },
                  { value: "album", label: localize("search.filters.album") },
                  { value: "track", label: localize("search.filters.track") },
                  { value: "playlist", label: localize("search.filters.playlist") },
                  { value: "radio", label: localize("search.filters.radio") },
                  { value: "podcast", label: localize("search.filters.podcast") },
                  { value: "audiobook", label: localize("search.filters.audiobook") },
                ],
              },
            }}
            .value=${this._config.default_search_filter ?? "all"}
            label="${localize("editor.labels.default_search_filter")}"
            helper="${localize("editor.subtitles.default_search_filter_full")}"
            @value-changed=${(e) => this._updateConfig("default_search_filter", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("default_search_filter")}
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
                  { value: "default", label: "Default" },
                  { value: "name", label: "Name (A→Z)" },
                  { value: "name_desc", label: "Name (Z→A)" },
                  { value: "sort_name", label: "Sort Name (A→Z)" },
                  { value: "sort_name_desc", label: "Sort Name (Z→A)" },
                  { value: "timestamp_added", label: "Date Added (Oldest)" },
                  { value: "timestamp_added_desc", label: "Date Added (Newest)" },
                  { value: "last_played", label: "Last Played (Oldest)" },
                  { value: "last_played_desc", label: "Last Played (Recent)" },
                  { value: "play_count", label: "Play Count (Low→High)" },
                  { value: "play_count_desc", label: "Play Count (High→Low)" },
                  { value: "year", label: "Year (Oldest)" },
                  { value: "year_desc", label: "Year (Newest)" },
                  { value: "position", label: "Position (Asc)" },
                  { value: "position_desc", label: "Position (Desc)" },
                  { value: "artist_name", label: "Artist (A→Z)" },
                  { value: "artist_name_desc", label: "Artist (Z→A)" },
                  { value: "random", label: "Random" },
                  { value: "random_play_count", label: "Random + Least Played" },
                ],
              },
            }}
            .value=${this._config.search_results_sort ?? "default"}
            label="${localize("editor.fields.result_sorting")}"
            helper="${localize("editor.subtitles.result_sorting_full")}"
            @value-changed=${(e) => this._updateConfig("search_results_sort", e.detail.value)}
          ></ha-selector>
          ${this._renderTemplateIndicator("search_results_sort")}
        </div>
      </div>

      <div
        data-search-keys="music_assistant_username music assistant username user provider filter"
        class="form-row"
      >
        <div class="editor-field-wrapper">
          ${
            this._isTemplateMode("music_assistant_username", this._config.music_assistant_username)
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label"
                      >${localize("editor.labels.music_assistant_username")}</span
                    >
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.labels.music_assistant_username")}"
                      .value=${
                        typeof this._config.music_assistant_username === "string"
                          ? this._config.music_assistant_username
                          : ""
                      }
                      @value-changed=${(e) =>
                        this._updateConfig("music_assistant_username", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle(
                      "music_assistant_username",
                      this._config.music_assistant_username,
                      (v) => this._updateConfig("music_assistant_username", v)
                    )}
                  </div>
                `
              : html`
                  <div class="grow-children">
                    <ha-selector
                      .hass=${this.hass}
                      class="full-width"
                      .selector=${{ text: {} }}
                      .value=${
                        typeof this._config.music_assistant_username === "string"
                          ? this._config.music_assistant_username
                          : ""
                      }
                      label="${localize("editor.labels.music_assistant_username")}"
                      helper="${localize("editor.subtitles.music_assistant_username")}"
                      @value-changed=${(e) =>
                        this._updateConfig("music_assistant_username", e.detail.value)}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle(
                      "music_assistant_username",
                      this._config.music_assistant_username,
                      (v) => this._updateConfig("music_assistant_username", v)
                    )}
                  </div>
                `
          }
        </div>
        ${
          this._isTemplateMode("music_assistant_username", this._config.music_assistant_username)
            ? html`<div class="config-subtitle">
                ${localize("editor.subtitles.music_assistant_username")}
              </div>`
            : nothing
        }
      </div>
    </div>

    <div class="config-section">
      <div class="section-header">
        <div class="section-title">${localize("editor.sections.behavior.lyrics.title")}</div>
        <div class="section-description">
          ${localize("editor.sections.behavior.lyrics.description")}
        </div>
      </div>
      <div class="form-row form-row-multi-column">
        <div>
          <ha-switch
            id="always-show-lyrics-toggle"
            .checked=${this._config.always_show_lyrics ?? false}
            @change=${(e) => this._updateConfig("always_show_lyrics", e.target.checked)}
          ></ha-switch>
          <label for="always-show-lyrics-toggle"
            >${localize("editor.labels.always_show_lyrics")}</label
          >
        </div>
        <div class="config-subtitle">${localize("editor.subtitles.always_show_lyrics")}</div>
      </div>
      <div class="form-row">
        <ha-selector
          .hass=${this.hass}
          .selector=${{
            select: {
              mode: "dropdown",
              options: [
                { value: "default", label: localize("lyrics_modes.default") },
                { value: "scroll", label: localize("lyrics_modes.scroll") },
                { value: "text", label: localize("lyrics_modes.text") },
              ],
            },
          }}
          .value=${this._config.lyrics_mode ?? "default"}
          label="${localize("editor.labels.lyrics_mode")}"
          @value-changed=${(e) => this._updateConfig("lyrics_mode", e.detail.value)}
        ></ha-selector>
        <ha-selector
          .hass=${this.hass}
          .selector=${{
            select: {
              mode: "dropdown",
              options: [
                { value: "mass_lrclib", label: localize("lyrics_sources.mass_lrclib") },
                { value: "mass", label: localize("lyrics_sources.mass") },
                { value: "lrclib", label: localize("lyrics_sources.lrclib") },
                { value: "lrclib_mass", label: localize("lyrics_sources.lrclib_mass") },
              ],
            },
          }}
          .value=${this._config.lyrics_source ?? "mass_lrclib"}
          label="${localize("editor.labels.lyrics_source")}"
          @value-changed=${(e) => this._updateConfig("lyrics_source", e.detail.value)}
        ></ha-selector>
        <div class="config-subtitle">${localize("editor.subtitles.lyrics_source")}</div>
      </div>
      <div
        data-search-keys="lrclib_url lrclib url lyrics lyrics_url custom_lyrics"
        class="form-row"
      >
        <div class="editor-field-wrapper">
          ${
            this._config.lyrics_source !== "mass" &&
            this._isTemplateMode("lrclib_url", this._config.lrclib_url)
              ? html`
                  <div class="grow-children" style="flex-direction: column;">
                    <span class="form-label">${localize("editor.labels.lrclib_url")}</span>
                    <ha-code-editor
                      lint
                      .hass=${this.hass}
                      mode="jinja2"
                      autocomplete-entities
                      label="${localize("editor.labels.lrclib_url")}"
                      .value=${
                        typeof this._config.lrclib_url === "string" ? this._config.lrclib_url : ""
                      }
                      @value-changed=${(e) => this._updateConfig("lrclib_url", e.detail.value)}
                    ></ha-code-editor>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle(
                      "lrclib_url",
                      this._config.lrclib_url,
                      (v) => this._updateConfig("lrclib_url", v),
                      this._config.lyrics_source === "mass"
                    )}
                  </div>
                `
              : html`
                  <div class="grow-children">
                    <ha-selector
                      .hass=${this.hass}
                      class="full-width"
                      .selector=${{ text: {} }}
                      .value=${
                        typeof this._config.lrclib_url === "string" ? this._config.lrclib_url : ""
                      }
                      .disabled=${this._config.lyrics_source === "mass"}
                      label="${localize("editor.labels.lrclib_url")}"
                      helper="${localize("editor.subtitles.lrclib_url")}"
                      @value-changed=${(e) => this._updateConfig("lrclib_url", e.detail.value)}
                    ></ha-selector>
                  </div>
                  <div class="field-actions">
                    ${this._renderTemplateToggle(
                      "lrclib_url",
                      this._config.lrclib_url,
                      (v) => this._updateConfig("lrclib_url", v),
                      this._config.lyrics_source === "mass"
                    )}
                  </div>
                `
          }
        </div>
        ${
          this._config.lyrics_source !== "mass" &&
          this._isTemplateMode("lrclib_url", this._config.lrclib_url)
            ? html`<div class="config-subtitle">${localize("editor.subtitles.lrclib_url")}</div>`
            : nothing
        }
      </div>
      <div class="form-row form-row-multi-column">
        <div class="grow-children">
          <ha-selector
            .hass=${this.hass}
            .selector=${{
              number: { min: -5, max: 5, step: 0.1, unit_of_measurement: "s", mode: "box" },
            }}
            .value=${this._config.lyrics_pre_roll ?? 0}
            label="${localize("editor.labels.lyrics_pre_roll")}"
            helper="${localize("editor.subtitles.lyrics_pre_roll")}"
            @value-changed=${(e) => this._updateConfig("lyrics_pre_roll", e.detail.value)}
          ></ha-selector>
        </div>
        <ha-icon
          class="icon-button"
          icon="mdi:restore"
          title="${localize("common.reset_default")}"
          @click=${() => this._updateConfig("lyrics_pre_roll", 0)}
        ></ha-icon>
      </div>
    </div>

    <div class="config-section">
      <div class="section-header">
        <div class="section-title">${localize("editor.sections.behavior.announcements.title")}</div>
        <div class="section-description">
          ${localize("editor.sections.behavior.announcements.description")}
        </div>
      </div>
      <div data-search-keys="tts_entity announce announcement tts" class="form-row">
        <ha-selector
          .hass=${this.hass}
          .selector=${{ entity: { domain: "tts" } }}
          .value=${this._config.tts_entity || ""}
          label="${localize("editor.fields.tts_entity")}"
          helper="${localize("editor.subtitles.tts_entity")}"
          @value-changed=${(e) => this._updateConfig("tts_entity", e.detail.value || "")}
        ></ha-selector>
      </div>
      <div data-search-keys="announcement_presets announce presets quick messages" class="form-row">
        <span class="form-label">${localize("editor.fields.announcement_presets")}</span>
        <div class="config-subtitle">${localize("editor.subtitles.announcement_presets")}</div>
        ${(() => {
          const presets = Array.isArray(this._config.announcement_presets)
            ? this._config.announcement_presets
            : [];
          return html`
            ${
              presets.length > 0
                ? html`
                    <div style="display:flex;flex-direction:column;gap:4px;margin-top:8px;">
                      ${presets.map(
                        (preset, idx) => html`
                          <div
                            style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;border-radius:6px;border:1px solid var(--divider-color,rgba(255,255,255,0.12));"
                          >
                            <span style="flex:1;min-width:0;overflow-wrap:anywhere;"
                              >${preset}</span
                            >
                            <ha-icon
                              class="icon-button icon-button-compact"
                              icon="mdi:close"
                              role="button"
                              aria-label="${localize("common.clear")}"
                              title="${localize("common.clear")}"
                              @click=${() =>
                                this._updateConfig(
                                  "announcement_presets",
                                  presets.filter((_, i) => i !== idx)
                                )}
                            ></ha-icon>
                          </div>
                        `
                      )}
                    </div>
                  `
                : nothing
            }
            <form
              style="display:flex;align-items:center;gap:8px;margin-top:8px;"
              @submit=${(e) => {
                e.preventDefault();
                const input = /** @type {HTMLInputElement | null} */ (
                  e.currentTarget?.querySelector("#yamp-add-preset-input")
                );
                const val = input ? input.value.trim() : "";
                if (!val || presets.includes(val)) {
                  if (input) input.value = "";
                  return;
                }
                this._updateConfig("announcement_presets", [...presets, val]);
                if (input) input.value = "";
              }}
            >
              <label
                for="yamp-add-preset-input"
                style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;"
              >
                ${localize("editor.fields.add_preset")}
              </label>
              <input
                id="yamp-add-preset-input"
                type="text"
                placeholder="${localize("editor.placeholders.announcement_preset")}"
                style="flex:1;min-width:0;padding:8px 10px;border-radius:4px;border:1px solid var(--divider-color,#666);background:var(--card-background-color,transparent);color:var(--primary-text-color);font:inherit;box-sizing:border-box;"
              />
              <button
                type="submit"
                title="${localize("editor.fields.add_preset")}"
                aria-label="${localize("editor.fields.add_preset")}"
                style="background:none;border:none;color:var(--primary-text-color);padding:0;cursor:pointer;display:inline-flex;align-items:center;"
              >
                <ha-icon class="icon-button icon-button-compact" icon="mdi:plus"></ha-icon>
              </button>
            </form>
          `;
        })()}
      </div>
    </div>
  `;
}
