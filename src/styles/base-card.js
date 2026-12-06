import { css } from "lit";
import { Z_LAYERS, lightModeVariables, lightModeDropdown } from "./shared.js";

export const baseCardStyles = css`
  /* CSS Custom Properties for consistency */
  :host {
    --custom-accent: #ff9800;
    --card-bg: #222;
    --primary-text: #fff;
    --secondary-text: #aaa;
    --chip-bg: #333;
    --transition-fast: 0.13s;
    --transition-normal: 0.2s;
    --transition-slow: 0.4s;
    --border-radius: 16px;
    --chip-border-radius: 24px;
    --button-border-radius: 8px;
    --shadow-light: 0 2px 8px rgba(0, 0, 0, 0.13);
    --shadow-medium: 0 2px 8px rgba(0, 0, 0, 0.25);
    --shadow-heavy: 0 0 6px 1px rgba(0, 0, 0, 0.32), 0 0 1px 1px rgba(255, 255, 255, 0.13);
    --yamp-artwork-fit: cover;
    --yamp-artwork-position: top center;
    --yamp-text-scale: 1;
    --yamp-text-scale-details: 1;
    --yamp-text-scale-menu: 1;
    --yamp-text-scale-action-chips: 1;
    --yamp-details-scale: var(--yamp-text-scale-details, 1);
    --yamp-details-line-height: 1.2;
    --yamp-details-max-lines: 3;
    --yamp-details-line-clamp: 3;
    --yamp-details-display: -webkit-box;
    --yamp-details-white-space: normal;
    --yamp-section-bg: rgba(255, 255, 255, 0.02);
    --yamp-section-border: rgba(255, 255, 255, 0.1);
    --yamp-section-radius: 12px;
    --yamp-section-divider: rgba(255, 255, 255, 0.06);
    --yamp-section-title-size: 1em;
    --yamp-section-title-weight: 600;
    --yamp-section-description-size: 0.9em;
    --yamp-section-description-color: #888;

    /* Universal theme-aware variables (default to dark) */
    --yamp-overlay-base: #000;
    --yamp-overlay-bg: color-mix(
      in srgb,
      var(--yamp-overlay-base, #000) var(--yamp-background-fade, 82%),
      transparent
    );
    --yamp-overlay-text: #fff;
    --yamp-overlay-text-shadow: none;
    --yamp-overlay-divider: rgba(255, 255, 255, 0.2);
    --yamp-icon-color: #fff;
    --yamp-button-bg: rgba(255, 255, 255, 0.1);
    --yamp-button-border: rgba(255, 255, 255, 0.2);
    --yamp-overlay-text-secondary: rgba(255, 255, 255, 0.7);
    --yamp-success-color: #4caf50;
    --yamp-error-color: #f44336;
    --yamp-success-bg-light: rgba(76, 175, 80, 0.2);
    --yamp-success-bg-medium: rgba(76, 175, 80, 0.4);
    --yamp-chip-bg: rgba(255, 255, 255, 0.15);
    --yamp-chip-text: #fff;
    --yamp-chip-selected-bg: var(--custom-accent);
    --yamp-chip-selected-text: #fff;
    --yamp-grouped-card-bg: rgba(255, 255, 255, 0.05);

    /* Bottom row action button sizing defaults */
    --yamp-computed-bottom-btn-size: var(--yamp-bottom-button-size, 36px);
    --yamp-computed-bottom-icon-size: var(--yamp-bottom-icon-size, 22px);
    --yamp-computed-bottom-gap: var(--yamp-bottom-gap, 8px);
    --yamp-computed-more-info-icon-size: var(
      --yamp-more-info-icon-size,
      var(--yamp-computed-bottom-icon-size, 22px)
    );
    --yamp-grouped-card-border: var(--yamp-overlay-divider, rgba(255, 255, 255, 0.2));
    --search-text-secondary: #bbb;
    --search-error-bg: rgba(244, 67, 54, 0.8);
    --search-card-bg: rgba(255, 255, 255, 0.05);
    --search-thumb-placeholder-bg: rgba(255, 255, 255, 0.1);
    --search-thumb-placeholder-icon: rgba(255, 255, 255, 0.6);
    --search-success-text: #fff;
  }

  :host([data-match-theme="false"]) {
    --custom-accent: #ff9800;

    /* Search sheet default theme variables when match_theme is false */
    --search-overlay-bg: var(--yamp-overlay-bg);
    --search-input-bg: #333;
    --search-input-text: #fff;
    --search-text: #fff;
    --search-error: #ff6b6b;
    --search-success: #4caf50;
    --search-success-bg: rgba(76, 175, 80, 0.95);
    --search-border: rgba(255, 255, 255, 0.1);
    --search-hover-bg: rgba(255, 255, 255, 0.1);
    --search-play-hover: #e68900;
    --search-queue-bg: #4a4a4a;
    --search-queue-border: #666;
    --search-queue-hover: #5a5a5a;
    --search-queue-hover-border: #777;
  }

  :host([data-match-theme="true"]) {
    /* Always override custom-accent to use theme accent when match_theme is true, regardless of light/dark mode */
    --custom-accent: var(
      --accent-color,
      var(
        --primary-color,
        var(--state-media_player-active-color, var(--state-active-color, #ff9800))
      )
    );

    /* Dynamically assign base components to theme variants */
    --card-bg: var(--ha-card-background, var(--card-background-color, #222));
    --primary-text: var(--primary-text-color, #fff);
    --secondary-text: var(--secondary-text-color, #aaa);
    --chip-bg: var(--chip-background, #333);
    --yamp-section-bg: var(
      --ha-card-background,
      var(--card-background-color, rgba(255, 255, 255, 0.02))
    );
    --yamp-section-border: var(--divider-color, rgba(255, 255, 255, 0.1));
    --yamp-section-description-color: var(--secondary-text-color, #888);

    /* Search sheet theme-aware variables - used when match_theme is true to follow HA theme colors dynamically */
    --search-overlay-bg: var(--yamp-overlay-bg);
    --search-input-bg: var(--ha-card-background, var(--secondary-background-color, #333));
    --search-input-text: var(--primary-text-color, #fff);
    --search-text: var(--primary-text-color, #fff);
    --search-error: var(--error-color, #ff6b6b);
    --search-success: var(--success-color, #4caf50);
    --search-success-bg: color-mix(in srgb, var(--success-color, #4caf50) 95%, transparent);
    --search-border: var(--divider-color, rgba(255, 255, 255, 0.1));
    --search-hover-bg: var(--divider-color, rgba(255, 255, 255, 0.1));
    --search-play-hover: var(--custom-accent);
    --search-queue-bg: var(--ha-card-background, var(--card-background-color, #4a4a4a));
    --search-queue-border: var(--divider-color, #666);
    --search-queue-hover: var(--secondary-background-color, #5a5a5a);
    --search-queue-hover-border: var(--divider-color, #777);

    /* Universal theme-aware variables mapped to HA theme - used when appearance is automatic */
    --yamp-overlay-base: var(--ha-card-background, var(--card-background-color, #000));
    --yamp-overlay-bg: color-mix(
      in srgb,
      var(--yamp-overlay-base) var(--yamp-background-fade, 82%),
      transparent
    );
    --yamp-overlay-text: var(--primary-text-color, #fff);
    --yamp-overlay-text-shadow: none;
    --yamp-overlay-divider: var(--divider-color, rgba(255, 255, 255, 0.1));
    --yamp-icon-color: var(--primary-text-color, #fff);
    --yamp-button-bg: color-mix(in srgb, var(--primary-text-color, #fff) 10%, transparent);
    --yamp-button-border: var(--divider-color, rgba(255, 255, 255, 0.2));
    --yamp-overlay-text-secondary: var(--secondary-text-color, #888);
    --yamp-success-color: var(--success-color, #4caf50);
    --yamp-error-color: var(--error-color, #f44336);
    --yamp-success-bg-light: color-mix(in srgb, var(--success-color, #4caf50) 20%, transparent);
    --yamp-success-bg-medium: color-mix(in srgb, var(--success-color, #4caf50) 40%, transparent);
    --yamp-chip-selected-text: #fff;
    --search-text-secondary: var(--secondary-text-color, #aaa);

    /* Mode-aware chip defaults - used when appearance is automatic */
    --yamp-chip-bg: color-mix(
      in srgb,
      var(--primary-text-color, #fff) 8%,
      var(--ha-card-background, var(--card-background-color, rgba(0, 0, 0, 0.8)))
    );
    --yamp-chip-text: var(--search-text);
    --yamp-chip-selected-bg: var(--custom-accent);
    --yamp-chip-border: var(--divider-color, rgba(0, 0, 0, 0.1));
    --search-error-bg: color-mix(in srgb, var(--error-color, #f44336) 80%, transparent);
    --search-card-bg: color-mix(
      in srgb,
      var(--primary-text-color, #fff) 4%,
      var(--ha-card-background, var(--card-background-color, rgba(0, 0, 0, 0.8)))
    );
    --search-thumb-placeholder-bg: color-mix(
      in srgb,
      var(--primary-text-color, #fff) 10%,
      transparent
    );
    --search-thumb-placeholder-icon: var(--secondary-text-color, rgba(255, 255, 255, 0.6));
    --search-success-text: var(--primary-text-color, #fff);
  }

  /* Base card styles - set once, inherit everywhere */
  :host {
    display: block;
    border-radius: var(--border-radius);
    box-shadow: var(--ha-card-box-shadow, none);
    background: transparent;
    color: var(--primary-text);
    transition: background var(--transition-normal);
    overflow: visible;
    clip-path: none;
  }

  ha-card.yamp-card {
    display: flex;
    flex-direction: column;
    height: 100%;
    border-radius: var(--border-radius);
    box-shadow: var(--ha-card-box-shadow, none);
    background: transparent;
    color: var(--primary-text);
    transition: background var(--transition-normal);
    overflow: hidden;
    font-size: inherit;
    position: relative;
    clip-path: none;
    transform: translateZ(0);
  }

  /* Static background color fallback for inset artwork layouts */
  ha-card.yamp-card:has(
      > .yamp-card-inner[data-has-background-image="false"][data-artwork-fit="scaled-contain"]
    ),
  ha-card.yamp-card:has(
      > .yamp-card-inner[data-has-background-image="false"][data-artwork-fit="scaled-contain-alternate"]
    ),
  ha-card.yamp-card:has(
      > .yamp-card-inner[data-has-background-image="false"][data-card-layout="landscape"]
    ) {
    background: var(--card-bg);
  }

  .yamp-card-inner {
    position: relative;
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
    height: 100%;
    min-height: 100%;
    flex: 1 1 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    container-type: inline-size;
    border-radius: var(--border-radius);
    clip-path: inset(0 round var(--border-radius));
    transform: translateZ(0);
    --yamp-overlay-bg: color-mix(
      in srgb,
      var(--yamp-overlay-base, #000) var(--yamp-background-fade, 82%),
      transparent
    );
  }

  /* Full screen overlay styles */
  :host([fullscreen]) {
    position: fixed !important;
    inset: 0 !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    max-width: 100vw !important;
    max-height: 100vh !important;
    margin: 0 !important;
    padding: 0 !important;
    z-index: 999999 !important;
    border-radius: 0 !important;
    background: var(--ha-card-background, var(--card-background-color, #111)) !important;
    transform: none !important;
    box-sizing: border-box !important;
    --yamp-computed-bottom-btn-size: var(
      --yamp-bottom-button-size-fullscreen,
      var(--yamp-bottom-button-size, 46px)
    );
    --yamp-computed-bottom-icon-size: var(
      --yamp-bottom-icon-size-fullscreen,
      var(--yamp-bottom-icon-size, 30px)
    );
    --yamp-computed-bottom-gap: var(--yamp-bottom-gap-fullscreen, var(--yamp-bottom-gap, 18px));
    --yamp-computed-more-info-icon-size: var(
      --yamp-more-info-icon-size-fullscreen,
      var(--yamp-more-info-icon-size, var(--yamp-computed-bottom-icon-size, 30px))
    );
  }

  :host([fullscreen]) ha-card.yamp-card {
    position: fixed !important;
    inset: 0 !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    max-width: 100vw !important;
    max-height: 100vh !important;
    margin: 0 !important;
    border-radius: 0 !important;
    background: var(--ha-card-background, var(--card-background-color, #111)) !important;
    box-shadow: none !important;
    transform: none !important;
  }

  :host([fullscreen]) .yamp-card-inner {
    width: 100vw !important;
    height: 100vh !important;
    max-width: 100vw !important;
    max-height: 100vh !important;
    border-radius: 0 !important;
    clip-path: none !important;
    transform: none !important;
  }

  .card-background-image-layer {
    position: absolute;
    inset: 0;
    z-index: ${Z_LAYERS.MEDIA_BACKGROUND};
    background-repeat: no-repeat;
    pointer-events: none;
    transform: translateZ(0);
  }

  .card-background-image-overlay {
    position: absolute;
    inset: 0;
    z-index: ${Z_LAYERS.MEDIA_BACKGROUND};
    pointer-events: none;
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.2) 0%,
      rgba(0, 0, 0, 0.4) 50%,
      rgba(0, 0, 0, 0.6) 100%
    );
    transform: translateZ(0);
  }

  .yamp-card-inner[data-lyrics-active="true"] .card-background-image-overlay,
  .yamp-card-inner[data-options-active="true"] .card-background-image-overlay,
  :host([data-disable-artwork-gradient="true"]) .card-background-image-overlay {
    display: none !important;
  }

  .full-bleed-artwork-bg {
    position: absolute;
    inset: -50px;
    z-index: ${Z_LAYERS.MEDIA_BACKGROUND};
    background-size: var(--yamp-artwork-bg-size, cover);
    background-position: var(--yamp-artwork-position, top center);
    background-repeat: no-repeat;
    pointer-events: none;
    transform: translateZ(0);
  }

  .full-bleed-artwork-fade {
    position: absolute;
    inset: -50px;
    z-index: ${Z_LAYERS.MEDIA_OVERLAY};
    pointer-events: none;
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0) 0%,
      rgba(0, 0, 0, 0.4) 55%,
      rgba(0, 0, 0, 0.92) 100%
    );
    transform: translateZ(0);
  }

  .yamp-card-inner[data-lyrics-active="true"] .full-bleed-artwork-fade,
  .yamp-card-inner[data-options-active="true"] .full-bleed-artwork-fade,
  :host([data-disable-artwork-gradient="true"]) .full-bleed-artwork-fade {
    display: none !important;
  }

  /* Idle state dimming */
  .dim-idle .details,
  .dim-idle .controls-row,
  .dim-idle .volume-row,
  .dim-idle .more-info-menu.volume-collapsed,
  .dim-idle:not(.no-chip-dim) .chip-row,
  .dim-idle:not(.no-chip-dim) .action-chip-row {
    opacity: 0.28;
    transition: opacity 0.5s;
  }

  /* Improve selected chip readability while idle */
  .dim-idle .chip[selected] {
    color: rgba(255, 255, 255, 0.94);
    text-shadow: 0 0 6px rgba(0, 0, 0, 0.35);
  }

  /* Card artwork spacer */
  .card-artwork-spacer {
    width: 100%;
    flex: 1 1 0;
    height: auto;
    min-height: 0;
    pointer-events: none;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  :host(:not([data-has-custom-height="true"])) .card-artwork-spacer {
    min-height: 180px;
  }

  /* Media background */
  .media-bg-full {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: ${Z_LAYERS.MEDIA_BACKGROUND};
    background-size: var(--yamp-artwork-bg-size, cover);
    background-position: top center;
    background-repeat: no-repeat;
    pointer-events: none;
  }

  .media-bg-dim {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: ${Z_LAYERS.MEDIA_OVERLAY};
    pointer-events: none;
  }

  /* Media artwork */
  .media-artwork-bg {
    position: relative;
    width: 100%;
    aspect-ratio: 1.75/1;
    overflow: hidden;
    background-size: var(--yamp-artwork-bg-size, cover);
    background-repeat: no-repeat;
    background-position: top center;
  }

  .artwork {
    width: 96px;
    height: 96px;
    object-fit: var(--yamp-artwork-fit, cover);
    border-radius: 12px;
    box-shadow: var(--shadow-medium);
    background: #222;
  }

  /* Details section */
  .details {
    padding-top: 0;
    padding-right: calc(16px * var(--yamp-details-scale, 1));
    padding-bottom: calc(12px * var(--yamp-details-scale, 1));
    padding-left: calc(16px * var(--yamp-details-scale, 1));
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    gap: calc(8px * var(--yamp-details-scale, 1));
    margin-top: calc(8px * var(--yamp-details-scale, 1));
    min-height: calc(48px * var(--yamp-details-scale, 1));
    font-size: calc(1em * var(--yamp-details-scale, 1));
    flex-shrink: 0;
    position: relative;
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
  }

  .details .title {
    font-size: 1.1em;
    font-weight: 600;
    line-height: var(--yamp-details-line-height, 1.2);
    white-space: var(--yamp-details-white-space, normal);
    word-break: break-word;
    overflow: hidden;
    text-overflow: ellipsis;
    display: var(--yamp-details-display, -webkit-box);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--yamp-details-line-clamp, var(--yamp-details-max-lines, 3));
    padding-top: calc(8px * var(--yamp-details-scale, 1));
    padding-bottom: calc(4px * var(--yamp-details-scale, 1));
    margin-bottom: calc(-4px * var(--yamp-details-scale, 1));
    max-width: 100%;
    position: relative;
  }

  .details .artist {
    font-size: 1em;
    line-height: var(--yamp-details-line-height, 1.2);
    padding-bottom: calc(4px * var(--yamp-details-scale, 1));
    margin-bottom: calc(-4px * var(--yamp-details-scale, 1));
    max-width: 100%;
    position: relative;
  }

  .marquee-inner {
    display: inline-block;
    white-space: inherit;
    max-width: 100%;
  }

  [data-marquee="true"] {
    overflow: hidden !important;
    display: block !important;
    text-overflow: clip !important;
    -webkit-line-clamp: unset !important;
    text-align: left !important;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }

  [data-marquee-dragging="true"],
  [data-marquee-dragging="true"] * {
    cursor: grabbing !important;
  }

  /* Single marquee mode (infinite loop when only 1 element overflows) */
  [data-marquee="true"]:not([data-marquee-sequential="true"]) > .marquee-inner {
    max-width: none !important;
    will-change: transform, opacity;
    animation: yamp-marquee var(--yamp-marquee-duration, 8s) ease-in-out infinite;
  }

  /* Sequential marquee mode (when both elements overflow) */
  [data-marquee="true"][data-marquee-sequential="true"] > .marquee-inner {
    max-width: none !important;
    transform: translateX(0);
    opacity: 1;
  }

  [data-marquee="true"][data-marquee-sequential="true"][data-marquee-active="true"]
    > .marquee-inner {
    will-change: transform, opacity;
    animation: yamp-marquee var(--yamp-marquee-duration, 8s) ease-in-out 1;
  }

  [data-marquee-paused="true"] > .marquee-inner {
    animation-play-state: paused !important;
  }

  [data-marquee-manual="true"] > .marquee-inner {
    animation: none !important;
    max-width: none !important;
    will-change: transform;
  }

  @media (hover: hover) {
    [data-marquee="true"]:hover > .marquee-inner,
    .details:hover [data-marquee="true"] > .marquee-inner {
      animation-play-state: paused;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    [data-marquee="true"] > .marquee-inner,
    [data-marquee="true"][data-marquee-active="true"] > .marquee-inner {
      animation: none !important;
      transform: none !important;
      opacity: 1 !important;
    }
  }

  @keyframes yamp-marquee {
    0%,
    22% {
      transform: translateX(0);
      opacity: 1;
    }
    72%,
    88% {
      transform: translateX(var(--yamp-marquee-distance, 0px));
      opacity: 1;
    }
    93% {
      transform: translateX(var(--yamp-marquee-distance, 0px));
      opacity: 0;
    }
    96% {
      transform: translateX(0);
      opacity: 0;
    }
    100% {
      transform: translateX(0);
      opacity: 1;
    }
  }

  .track-options-row {
    display: flex;
    gap: 16px;
    justify-content: flex-start;
    align-items: center;
    cursor: pointer;
  }

  .track-options-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    transition:
      opacity 0.2s,
      text-decoration 0.2s;
  }

  .track-options-btn ha-icon {
    --mdc-icon-size: 1.1rem;
    margin-top: -2px;
  }

  .track-options-close ha-icon {
    --mdc-icon-size: 1.3rem;
  }

  @media (hover: hover) {
    .track-options-btn:hover {
      opacity: 0.7;
      text-decoration: underline;
    }
  }

  .track-options-title {
    cursor: pointer;
    transition: text-decoration 0.2s;
  }

  @media (hover: hover) {
    .track-options-title:hover {
      text-decoration: underline;
    }
  }

  .title {
    font-size: 1.1em;
    font-weight: 600;
    line-height: 1.2;
    white-space: normal;
    word-break: break-word;
    overflow: visible;
    text-overflow: unset;
    display: block;
    padding-top: 8px;
  }

  .artist {
    font-size: 1em;
    font-weight: 400;
    color: var(--secondary-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: #fff;
  }

  :host([data-details-alignment="center"]) .details {
    align-items: center;
    text-align: center;
  }

  :host([data-details-alignment="right"]) .details {
    align-items: flex-end;
    text-align: right;
  }

  :host([data-has-custom-height="true"]) .details {
    margin-top: calc(4px * var(--yamp-details-scale, 1));
    padding-bottom: calc(6px * var(--yamp-details-scale, 1));
    gap: calc(4px * var(--yamp-details-scale, 1));
  }

  :host([data-has-custom-height="true"]) .details .title {
    padding-top: calc(4px * var(--yamp-details-scale, 1));
  }

  :host([data-has-custom-height="true"]) .controls-row {
    padding-top: 2px;
    padding-bottom: 2px;
  }

  :host([data-details-alignment="center"]) .track-options-row {
    justify-content: center;
  }

  :host([data-details-alignment="right"]) .track-options-row {
    justify-content: flex-end;
  }

  /* Light mode overrides */
  :host([data-appearance="light"]:not([data-match-theme="true"])) {
    ${lightModeVariables}
  }

  :host([data-appearance="light"]:not([data-match-theme="true"])) .source-dropdown {
    ${lightModeDropdown}
  }

  @media (prefers-color-scheme: light) {
    :host([data-appearance="automatic"]:not([data-match-theme="true"])) {
      ${lightModeVariables}
    }

    :host([data-appearance="automatic"]:not([data-match-theme="true"])) .source-dropdown {
      ${lightModeDropdown}
    }
  }

  /* Artwork overlay */
  .artwork-dim-overlay {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    pointer-events: none;
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0) 0%,
      rgba(0, 0, 0, 0.4) 55%,
      rgba(0, 0, 0, 0.7) 100%
    );
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
  }

  /* Card lower content */
  .card-lower-content-container {
    position: relative;
    width: 100%;
    min-height: auto;
    height: 100%;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    border-radius: 0 0 var(--border-radius) var(--border-radius);
    overflow: hidden;
  }

  .card-lower-content-bg {
    position: absolute;
    inset: 0;
    z-index: ${Z_LAYERS.MEDIA_BACKGROUND};
    background-size: var(--yamp-artwork-bg-size, cover);
    background-position: var(--yamp-artwork-position, top center);
    background-repeat: no-repeat;
    pointer-events: none;
    height: 100%;
  }

  .card-lower-fade {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: ${Z_LAYERS.MEDIA_OVERLAY};
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0) 0%,
      rgba(0, 0, 0, 0.4) 55%,
      rgba(0, 0, 0, 0.92) 100%
    );
  }

  .yamp-card-inner[data-lyrics-active="true"] .card-lower-fade,
  .yamp-card-inner[data-options-active="true"] .card-lower-fade,
  :host([data-disable-artwork-gradient="true"]) .card-lower-fade {
    display: none !important;
  }

  .card-lower-content {
    position: relative;
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .yamp-card-inner[data-lyrics-active="true"] .card-lower-content {
    z-index: auto;
    pointer-events: none;
  }

  .yamp-card-inner[data-lyrics-active="true"] .card-artwork-spacer {
    pointer-events: none !important;
    z-index: ${Z_LAYERS.MEDIA_BACKGROUND};
  }

  .yamp-card-inner[data-lyrics-active="true"] .card-lower-content > :not(.card-artwork-spacer) {
    z-index: ${Z_LAYERS.FLOATING_CONTROLS};
    pointer-events: auto;
  }

  .yamp-card-inner[data-lyrics-active="true"]
    .card-lower-content
    > :not(.card-artwork-spacer):not(.in-menu-active-label):not(.bottom-dynamic-label):not(
      .more-info-menu
    ):not(.collapsed-artwork-container):not(.collapsed-progress-bar) {
    position: relative;
  }

  .yamp-card-inner[data-lyrics-active="true"] .in-menu-active-label,
  .yamp-card-inner[data-lyrics-active="true"] .bottom-dynamic-label,
  .yamp-card-inner[data-lyrics-active="true"] .more-info-menu.volume-collapsed,
  .yamp-card-inner[data-lyrics-active="true"] .collapsed-artwork-container,
  .yamp-card-inner[data-lyrics-active="true"] .collapsed-progress-bar {
    position: absolute !important;
    z-index: ${Z_LAYERS.FLOATING_CONTROLS};
  }

  .yamp-card-inner[data-lyrics-active="true"] .in-menu-active-label,
  .yamp-card-inner[data-lyrics-active="true"] .bottom-dynamic-label,
  .yamp-card-inner[data-lyrics-active="true"] .collapsed-progress-bar {
    pointer-events: none !important;
  }

  .card-lower-content.transitioning .details,
  .card-lower-content.transitioning .card-artwork-spacer {
    transition: opacity 0.3s;
  }

  .card-lower-content.collapsed.has-artwork .details {
    opacity: 1;
    pointer-events: auto;
    margin-right: var(--yamp-collapsed-details-offset, 120px);
    transition: margin var(--transition-normal);
  }

  @media (max-width: 420px) {
    .card-lower-content.collapsed.has-artwork .details {
      margin-right: var(--yamp-collapsed-details-offset, 74px);
    }
  }

  .card-lower-content.collapsed .card-artwork-spacer {
    opacity: 0;
    pointer-events: none;
  }

  .card-lower-content.collapsed .card-artwork-spacer.show-placeholder {
    opacity: 1;
    pointer-events: auto;
  }

  :host([data-has-custom-height="true"]) .card-lower-content.collapsed {
    justify-content: center;
  }

  :host([data-has-custom-height="true"])
    .card-lower-content.collapsed
    .card-artwork-spacer:not(.show-placeholder) {
    flex: 0 0 0;
    min-height: 0;
  }

  .collapsed-flex-spacer {
    flex: 1 1 auto;
    width: 100%;
    min-height: 0;
  }

  .card-lower-content .source-menu-btn,
  .card-lower-content .source-selected,
  .details,
  .title,
  .artist,
  .controls-row,
  .button,
  .vol-stepper,
  .vol-stepper span,
  .vol-label {
    color: #fff;
  }

  /* Custom font color, Lyrics mode & Scaled Contain Alternate mode - use custom or theme colors */
  .yamp-card-inner[data-has-font-color="true"] .details,
  .yamp-card-inner[data-has-font-color="true"] .title,
  .yamp-card-inner[data-has-font-color="true"] .artist,
  .yamp-card-inner[data-has-font-color="true"] .source-menu-btn,
  .yamp-card-inner[data-has-font-color="true"] .source-selected,
  .yamp-card-inner[data-has-font-color="true"] .controls-row,
  .yamp-card-inner[data-has-font-color="true"] .button,
  .yamp-card-inner[data-has-font-color="true"] .modern-button,
  .yamp-card-inner[data-has-font-color="true"] .vol-stepper,
  .yamp-card-inner[data-has-font-color="true"] .vol-stepper span,
  .yamp-card-inner[data-has-font-color="true"] .vol-label,
  .yamp-card-inner[data-has-font-color="true"] .more-info-btn ha-icon,
  .yamp-card-inner[data-has-font-color="true"] .volume-icon-btn,
  .yamp-card-inner[data-has-font-color="true"] .volume-icon-btn ha-icon,
  .yamp-card-inner[data-has-font-color="true"] .custom-bottom-action ha-icon,
  .yamp-card-inner[data-has-font-color="true"] .vol-stepper .button ha-icon,
  .yamp-card-inner[data-has-font-color="true"] .radio-mode-button,
  .yamp-card-inner[data-has-font-color="true"] .volume-slider-icon,
  .yamp-card-inner[data-has-font-color="true"] .timestamps-container,
  .yamp-card-inner[data-lyrics-active="true"] .details,
  .yamp-card-inner[data-lyrics-active="true"] .title,
  .yamp-card-inner[data-lyrics-active="true"] .artist,
  .yamp-card-inner[data-lyrics-active="true"] .source-menu-btn,
  .yamp-card-inner[data-lyrics-active="true"] .source-selected,
  .yamp-card-inner[data-lyrics-active="true"] .controls-row,
  .yamp-card-inner[data-lyrics-active="true"] .button,
  .yamp-card-inner[data-lyrics-active="true"] .modern-button,
  .yamp-card-inner[data-lyrics-active="true"] .vol-stepper,
  .yamp-card-inner[data-lyrics-active="true"] .vol-stepper span,
  .yamp-card-inner[data-lyrics-active="true"] .vol-label,
  .yamp-card-inner[data-lyrics-active="true"] .more-info-btn ha-icon,
  .yamp-card-inner[data-lyrics-active="true"] .volume-icon-btn,
  .yamp-card-inner[data-lyrics-active="true"] .volume-icon-btn ha-icon,
  .yamp-card-inner[data-lyrics-active="true"] .radio-mode-button,
  .yamp-card-inner[data-lyrics-active="true"] .volume-slider-icon,
  .yamp-card-inner[data-lyrics-active="true"] .timestamps-container,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .details,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .title,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .artist,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .source-menu-btn,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .source-selected,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .controls-row,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .button,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .modern-button,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .vol-stepper,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .vol-stepper span,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .vol-label,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .more-info-btn ha-icon,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .volume-icon-btn,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .volume-icon-btn ha-icon,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .radio-mode-button,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .volume-slider-icon,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .timestamps-container,
  .yamp-card-inner[data-landscape-plain-bg="true"] .details,
  .yamp-card-inner[data-landscape-plain-bg="true"] .title,
  .yamp-card-inner[data-landscape-plain-bg="true"] .artist,
  .yamp-card-inner[data-landscape-plain-bg="true"] .source-menu-btn,
  .yamp-card-inner[data-landscape-plain-bg="true"] .source-selected,
  .yamp-card-inner[data-landscape-plain-bg="true"] .controls-row,
  .yamp-card-inner[data-landscape-plain-bg="true"] .button,
  .yamp-card-inner[data-landscape-plain-bg="true"] .modern-button,
  .yamp-card-inner[data-landscape-plain-bg="true"] .vol-stepper,
  .yamp-card-inner[data-landscape-plain-bg="true"] .vol-stepper span,
  .yamp-card-inner[data-landscape-plain-bg="true"] .vol-label,
  .yamp-card-inner[data-landscape-plain-bg="true"] .more-info-btn ha-icon,
  .yamp-card-inner[data-landscape-plain-bg="true"] .volume-icon-btn,
  .yamp-card-inner[data-landscape-plain-bg="true"] .volume-icon-btn ha-icon,
  .yamp-card-inner[data-landscape-plain-bg="true"] .radio-mode-button,
  .yamp-card-inner[data-landscape-plain-bg="true"] .volume-slider-icon,
  .yamp-card-inner[data-landscape-plain-bg="true"] .timestamps-container {
    color: var(--primary-text);
  }

  .yamp-card-inner[data-has-font-color="true"] .modern-button,
  .yamp-card-inner[data-lyrics-active="true"] .modern-button,
  .yamp-card-inner[data-artwork-fit="scaled-contain-alternate"] .modern-button,
  .yamp-card-inner[data-landscape-plain-bg="true"] .modern-button {
    background: color-mix(in srgb, var(--primary-text), transparent 85%);
    box-shadow: none; /* Cleaner look on card background */
  }

  .card-lower-content.collapsed .details .title,
  .card-lower-content.collapsed .title {
    font-size: calc(1.1em * var(--yamp-collapsed-title-scale, 1));
    line-height: calc(1.2 * var(--yamp-collapsed-title-scale, 1));
  }

  .card-lower-content.collapsed .artist {
    font-size: calc(1em * var(--yamp-collapsed-artist-scale, 1));
  }

  /* Media artwork placeholder */
  .media-artwork-placeholder {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: ${Z_LAYERS.MEDIA_BACKGROUND};
    display: flex;
    align-items: center;
    justify-content: center;
    width: clamp(96px, 50%, 184px);
    aspect-ratio: 1;
  }

  .media-artwork-placeholder svg {
    width: 100%;
    height: 100%;
    display: block;
    opacity: 0.85;
    pointer-events: none;
  }

  /* Collapsed artwork */
  .card-lower-content.collapsed .collapsed-artwork-container {
    position: absolute;
    top: 16px;
    right: 6px;
    width: calc(var(--yamp-collapsed-artwork-size, 102px) + 8px);
    height: calc(100% - 60px);
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
    background: transparent;
    pointer-events: none;
    box-shadow: none;
    padding: 0;
    transition:
      background var(--transition-slow),
      width var(--transition-normal);
  }

  :host([data-has-custom-height="true"])
    .card-lower-content.collapsed
    .collapsed-artwork-container {
    align-items: center;
    top: 0;
    /* Clearance dynamically accounts for controls-row (~44px) + volume-row (~46px) + padding (~10px) */
    height: calc(100% - var(--yamp-collapsed-artwork-clearance, 100px));
  }

  .card-lower-content.collapsed .collapsed-artwork {
    width: var(--yamp-collapsed-artwork-size, 102px);
    height: var(--yamp-collapsed-artwork-size, 102px);
    border-radius: 16px;
    object-fit: var(--yamp-artwork-fit, cover);
    background: transparent;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.22);
    pointer-events: none;
    user-select: none;
    display: block;
    margin: 2px;
    transition:
      width var(--transition-normal),
      height var(--transition-normal);
  }

  .card-lower-content.collapsed.has-artwork .controls-row {
    max-width: calc(100% - var(--yamp-collapsed-controls-offset, 120px));
    margin-right: max(calc(var(--yamp-collapsed-controls-offset, 120px) - 5px), 0px);
    width: auto;
  }

  :host([data-has-custom-height="true"]) .card-lower-content.collapsed.has-artwork .volume-row {
    max-width: calc(100% - var(--yamp-collapsed-controls-offset, 120px));
    margin-right: max(calc(var(--yamp-collapsed-controls-offset, 120px) - 5px), 0px);
  }

  /* Medium screens */
  @media (max-width: 600px) {
    .card-lower-content.collapsed.has-artwork .controls-row {
      max-width: calc(100% - var(--yamp-collapsed-controls-offset, 115px));
      margin-right: max(calc(var(--yamp-collapsed-controls-offset, 115px) - 5px), 0px);
      width: auto;
    }

    :host([data-has-custom-height="true"]) .card-lower-content.collapsed.has-artwork .volume-row {
      max-width: calc(100% - var(--yamp-collapsed-controls-offset, 115px));
      margin-right: max(calc(var(--yamp-collapsed-controls-offset, 115px) - 5px), 0px);
    }

    .card-lower-content.collapsed .collapsed-artwork-container {
      right: 4px;
      top: 14px;
    }
  }

  /* Small screens */
  @media (max-width: 420px) {
    .card-lower-content.collapsed.has-artwork .controls-row {
      max-width: calc(100% - var(--yamp-collapsed-controls-offset, 90px));
      margin-right: max(calc(var(--yamp-collapsed-controls-offset, 90px) - 5px), 0px);
      width: auto;
    }

    :host([data-has-custom-height="true"]) .card-lower-content.collapsed.has-artwork .volume-row {
      max-width: calc(100% - var(--yamp-collapsed-controls-offset, 90px));
      margin-right: max(calc(var(--yamp-collapsed-controls-offset, 90px) - 5px), 0px);
    }

    .card-lower-content.collapsed .collapsed-artwork-container {
      right: 3px;
      top: 12px;
    }
  }

  /* Very small screens */
  @media (max-width: 320px) {
    .card-lower-content.collapsed.has-artwork .controls-row {
      max-width: calc(100% - var(--yamp-collapsed-controls-offset, 80px));
      margin-right: max(calc(var(--yamp-collapsed-controls-offset, 80px) - 5px), 0px);
      width: auto;
    }

    :host([data-has-custom-height="true"]) .card-lower-content.collapsed.has-artwork .volume-row {
      max-width: calc(100% - var(--yamp-collapsed-controls-offset, 80px));
      margin-right: max(calc(var(--yamp-collapsed-controls-offset, 80px) - 5px), 0px);
    }

    .card-lower-content.collapsed .collapsed-artwork-container {
      right: 2px;
      top: 10px;
    }
  }

  /* ============================================
     Card Trigger Gesture Feedback Animations
     ============================================ */

  /* Base container for gesture feedback - positioned relative to tap area */
  .gesture-feedback-container {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
  }

  /* Base styles for ripple effect */
  .gesture-ripple {
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
    transform: translate(-50%, -50%) scale(0);
    opacity: 0;
  }

  /* Tap: Quick expanding ripple */
  @keyframes gestureTapRipple {
    0% {
      transform: translate(-50%, -50%) scale(0);
      opacity: 0.6;
    }
    100% {
      transform: translate(-50%, -50%) scale(1);
      opacity: 0;
    }
  }

  .gesture-ripple.tap {
    width: 120px;
    height: 120px;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0) 70%);
    animation: gestureTapRipple 0.4s ease-out forwards;
  }

  /* Double-tap: Two rapid pulses */
  @keyframes gestureDoubleTapRipple {
    0% {
      transform: translate(-50%, -50%) scale(0);
      opacity: 0.5;
    }
    25% {
      transform: translate(-50%, -50%) scale(0.6);
      opacity: 0.3;
    }
    50% {
      transform: translate(-50%, -50%) scale(0.3);
      opacity: 0.5;
    }
    100% {
      transform: translate(-50%, -50%) scale(1);
      opacity: 0;
    }
  }

  .gesture-ripple.double_tap {
    width: 140px;
    height: 140px;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0) 70%);
    animation: gestureDoubleTapRipple 0.5s ease-out forwards;
  }

  /* Hold: Slower glowing pulse */
  @keyframes gestureHoldPulse {
    0% {
      transform: translate(-50%, -50%) scale(0.2);
      opacity: 0;
      box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.4);
    }
    30% {
      opacity: 0.5;
      box-shadow: 0 0 20px 10px rgba(255, 255, 255, 0.2);
    }
    100% {
      transform: translate(-50%, -50%) scale(1.2);
      opacity: 0;
      box-shadow: 0 0 40px 20px rgba(255, 255, 255, 0);
    }
  }

  .gesture-ripple.hold {
    width: 100px;
    height: 100px;
    background: radial-gradient(
      circle,
      rgba(255, 255, 255, 0.5) 0%,
      rgba(255, 255, 255, 0.2) 40%,
      rgba(255, 255, 255, 0) 70%
    );
    animation: gestureHoldPulse 0.6s ease-out forwards;
  }

  /* Swipe Left: Arrow sweeping left */
  @keyframes gestureSwipeLeft {
    0% {
      transform: translate(0%, -50%) scaleX(0);
      opacity: 0.6;
    }
    50% {
      opacity: 0.8;
    }
    100% {
      transform: translate(-100%, -50%) scaleX(1);
      opacity: 0;
    }
  }

  .gesture-ripple.swipe_left {
    width: 120px;
    height: 60px;
    border-radius: 30px;
    background: linear-gradient(
      to left,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0.5) 50%,
      rgba(255, 255, 255, 0.8) 100%
    );
    animation: gestureSwipeLeft 0.35s ease-out forwards;
    transform-origin: right center;
  }

  /* Swipe Right: Arrow sweeping right */
  @keyframes gestureSwipeRight {
    0% {
      transform: translate(0%, -50%) scaleX(0);
      opacity: 0.6;
    }
    50% {
      opacity: 0.8;
    }
    100% {
      transform: translate(100%, -50%) scaleX(1);
      opacity: 0;
    }
  }

  .gesture-ripple.swipe_right {
    width: 120px;
    height: 60px;
    border-radius: 30px;
    background: linear-gradient(
      to right,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0.5) 50%,
      rgba(255, 255, 255, 0.8) 100%
    );
    animation: gestureSwipeRight 0.35s ease-out forwards;
    transform-origin: left center;
  }
  /* Consolidated scrollbar hiding for Webkit browsers */
  .chip-row::-webkit-scrollbar,
  .action-chip-row::-webkit-scrollbar,
  .entity-options-container::-webkit-scrollbar,
  .entity-options-chips-strip::-webkit-scrollbar,
  .entity-options-sheet::-webkit-scrollbar,
  .group-list-scroll::-webkit-scrollbar,
  .source-list-scroll::-webkit-scrollbar,
  .floating-source-index::-webkit-scrollbar,
  .search-row-slide-out::-webkit-scrollbar,
  .entity-options-scroll::-webkit-scrollbar,
  .entity-options-sheet .entity-options-search-results::-webkit-scrollbar,
  .entity-options-resolved-entities-list::-webkit-scrollbar,
  .search-sheet-results::-webkit-scrollbar,
  .lyrics-scroll-container::-webkit-scrollbar {
    display: none;
  }

  /* Compact mode overrides for constrained heights */
  .yamp-card-inner.compact-collapsed .chip-row {
    padding-top: 0;
    padding-bottom: 4px;
  }
  .yamp-card-inner.compact-collapsed .action-chip-row {
    padding-bottom: 0;
    margin-bottom: -12px;
  }
  .yamp-card-inner.compact-collapsed .details {
    padding-left: 12px;
    padding-right: 12px;
    padding-bottom: 2px;
    margin-top: -12px;
    min-height: 0;
    gap: 1px;
  }
  .yamp-card-inner.compact-collapsed .controls-row {
    padding-top: 1px;
    padding-bottom: 1px;
    gap: 4px;
  }
  .yamp-card-inner.compact-collapsed .volume-row {
    padding-bottom: 4px;
  }
  .yamp-card-inner.compact-collapsed .collapsed-artwork-container {
    top: -12px;
  }

  .yamp-card-inner.compact-collapsed .modern-button.primary {
    width: 52px;
    height: 52px;
  }
  .yamp-card-inner.compact-collapsed .modern-button.medium {
    width: 38px;
    height: 38px;
  }
  .yamp-card-inner.compact-collapsed .modern-button.small {
    width: 34px;
    height: 34px;
  }

  /* ============================================
     Tiny Mode Styles
     ============================================ */
  ha-card.yamp-card.tiny-mode-card,
  :host([data-tiny-mode="true"]) ha-card.yamp-card {
    min-height: 64px;
    height: 100%;
    border-radius: var(--border-radius);
    box-shadow: var(--ha-card-box-shadow, none);
  }

  ha-card.yamp-card.tiny-mode-card:has(> .yamp-card-inner.no-artwork-bg),
  :host([data-tiny-mode="true"]) ha-card.yamp-card:has(> .yamp-card-inner.no-artwork-bg) {
    background: var(--card-bg);
  }

  .yamp-card-inner.tiny-mode {
    min-height: 64px;
    height: 100%;
    justify-content: center;
  }

  .yamp-card-inner.tiny-mode.no-artwork-bg {
    background: var(--card-bg);
    color: var(--primary-text);
  }

  .yamp-card-inner.tiny-mode.has-artwork-bg {
    color: #fff;
  }

  .yamp-card-inner.tiny-mode[data-has-font-color="true"] {
    color: var(--primary-text);
  }

  .tiny-row {
    position: relative;
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    min-height: 64px;
    box-sizing: border-box;
    width: 100%;
  }

  .tiny-artwork-container {
    flex: 0 0 48px;
    width: 48px;
    height: 48px;
    border-radius: 10px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
  }

  .tiny-artwork {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: var(--yamp-artwork-fit, cover);
  }

  .tiny-artwork-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, var(--primary-text) 8%, transparent);
    padding: 8px;
    box-sizing: border-box;
  }

  .tiny-artwork-placeholder svg {
    display: block;
    width: 100%;
    height: 100%;
    opacity: 0.85;
    pointer-events: none;
  }

  .tiny-details {
    flex: 1 1 auto;
    min-inline-size: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    text-align: left;
  }

  :host([data-details-alignment="center"]) .tiny-details {
    align-items: center;
    text-align: center;
  }

  :host([data-details-alignment="right"]) .tiny-details {
    align-items: flex-end;
    text-align: right;
  }

  .tiny-title {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.98em;
    font-weight: 600;
    line-height: 1.25;
    color: inherit;
    min-inline-size: 0;
  }

  .tiny-subtitle {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.85em;
    font-weight: 400;
    line-height: 1.2;
    opacity: 0.8;
    color: inherit;
    min-inline-size: 0;
  }

  .yamp-card-inner.tiny-mode.no-artwork-bg:not([data-has-font-color="true"]) .tiny-subtitle {
    color: var(--secondary-text);
    opacity: 1;
  }

  .dim-idle .tiny-details,
  .dim-idle .tiny-controls {
    opacity: 0.28;
    transition: opacity 0.5s;
  }

  /* Landscape two-column layout */
  :host([data-has-custom-height="true"]) .yamp-card-inner.landscape,
  :host([fullscreen]) .yamp-card-inner.landscape {
    container-type: size;
  }

  .card-lower-content.landscape {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    gap: clamp(16px, 3cqi, 36px);
    padding: clamp(12px, 2.2cqi, 28px);
    box-sizing: border-box;
    flex: 1 1 auto;
    min-height: 0;
    height: 100%;
    --yamp-modern-primary-size: clamp(50px, 9.5cqi, 94px);
    --yamp-modern-primary-icon-size: clamp(26px, 4.8cqi, 48px);
    --yamp-modern-medium-size: clamp(40px, 6.8cqi, 68px);
    --yamp-modern-medium-icon-size: clamp(22px, 3.6cqi, 36px);
    --yamp-modern-small-size: clamp(36px, 5.6cqi, 56px);
    --yamp-modern-small-icon-size: clamp(20px, 3cqi, 30px);
    --yamp-modern-gap: clamp(10px, 2cqi, 24px);
    --timestamp-size: clamp(11px, 1.5cqi, 15px);
    --yamp-computed-bottom-btn-size: clamp(36px, 5.2cqi, 52px);
    --yamp-computed-bottom-icon-size: clamp(22px, 3.2cqi, 32px);
    --yamp-computed-bottom-gap: clamp(8px, 1.8cqi, 20px);
    --yamp-computed-more-info-icon-size: clamp(22px, 3.2cqi, 32px);
  }

  :host(:not([data-has-custom-height="true"]):not([fullscreen])) .card-lower-content.landscape {
    min-height: 220px;
  }

  .landscape-artwork-pane {
    position: relative;
    flex: 0 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: min(160px, 40%);
    min-height: 0;
    height: 100%;
    max-width: 50%;
    aspect-ratio: 1 / 1;
  }

  :host(:not([data-has-custom-height="true"]):not([fullscreen])) .landscape-artwork-pane {
    height: auto;
    width: clamp(160px, 38cqi, 420px);
    aspect-ratio: auto;
  }

  .landscape-artwork-frame {
    position: relative;
    width: 100%;
    max-height: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 12px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.2);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .yamp-card-inner[data-landscape-plain-bg="true"] .landscape-artwork-frame {
    background: color-mix(in srgb, var(--primary-text), transparent 92%);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  }

  .landscape-artwork {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }

  .landscape-artwork-placeholder {
    width: 55%;
    max-width: 140px;
    aspect-ratio: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .landscape-artwork-placeholder svg {
    width: 100%;
    height: 100%;
    display: block;
    opacity: 0.85;
    pointer-events: none;
  }

  .landscape-artwork-pane yamp-lyrics-view {
    border-radius: 12px;
  }

  .landscape-controls-pane {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    justify-content: safe center;
    gap: clamp(8px, 2.2cqi, 24px);
    position: relative;
    z-index: ${Z_LAYERS.FLOATING_ELEMENT};
  }

  .card-lower-content.landscape .details {
    margin-top: 0;
    padding-left: 12px;
    padding-right: 12px;
    font-size: calc(clamp(14px, 2cqi, 20px) * var(--yamp-details-scale, 1));
  }

  .card-lower-content.landscape .details .title {
    font-size: 1.25em;
  }

  .card-lower-content.landscape .details .artist {
    font-size: 0.88em;
  }

  .card-lower-content.landscape .progress-bar-container {
    padding-left: 12px;
    padding-right: 12px;
  }

  .card-lower-content.landscape .timestamps-container {
    margin-top: 4px;
  }

  .card-lower-content.landscape .controls-row {
    padding-left: 12px;
    padding-right: 12px;
  }

  .card-lower-content.landscape .controls-row.modern .controls-center {
    padding: 0 clamp(6px, 1.2cqi, 12px);
  }

  .card-lower-content.landscape .controls-row.modern .controls-left,
  .card-lower-content.landscape .controls-row.modern .controls-right {
    gap: var(--yamp-modern-gap, 14px);
  }

  .card-lower-content.landscape .controls-row:not(.modern) .button ha-icon {
    --mdc-icon-size: clamp(24px, 3.6cqi, 38px);
    width: clamp(24px, 3.6cqi, 38px);
    height: clamp(24px, 3.6cqi, 38px);
  }

  .card-lower-content.landscape .volume-row {
    padding-left: 12px;
    padding-right: 12px;
    padding-bottom: 4px;
  }

  @container (max-height: 360px) {
    .card-lower-content.landscape {
      padding: clamp(8px, 3cqh, 16px) clamp(12px, 2.2cqi, 24px);
      --yamp-modern-primary-size: clamp(44px, 20cqh, 66px);
      --yamp-modern-primary-icon-size: clamp(24px, 10.5cqh, 34px);
      --yamp-modern-medium-size: clamp(36px, 15cqh, 48px);
      --yamp-modern-medium-icon-size: clamp(20px, 8cqh, 26px);
      --yamp-modern-small-size: clamp(32px, 13cqh, 40px);
      --yamp-modern-small-icon-size: clamp(18px, 7cqh, 22px);
      --yamp-computed-bottom-btn-size: clamp(30px, 11cqh, 40px);
      --yamp-computed-bottom-icon-size: clamp(18px, 6.8cqh, 24px);
      --yamp-computed-more-info-icon-size: clamp(18px, 6.8cqh, 24px);
      --yamp-bottom-button-size-fullscreen: clamp(30px, 11cqh, 40px);
      --yamp-bottom-icon-size-fullscreen: clamp(18px, 6.8cqh, 24px);
      --yamp-more-info-icon-size-fullscreen: clamp(18px, 6.8cqh, 24px);
      --yamp-volume-row-padding: 2px 12px 0 12px;
    }

    .card-lower-content.landscape .landscape-controls-pane {
      gap: clamp(2px, 2.2cqh, 10px);
    }

    .card-lower-content.landscape .details {
      font-size: calc(clamp(12px, 5cqh, 17px) * var(--yamp-details-scale, 1));
      min-height: 0 !important;
      padding-bottom: 2px;
      gap: 2px;
    }

    .card-lower-content.landscape .details .title {
      padding-top: 0;
      padding-bottom: 0;
      margin-bottom: 0;
    }

    .card-lower-content.landscape .controls-row {
      padding-top: 2px;
      padding-bottom: 2px;
    }

    .card-lower-content.landscape .volume-row {
      padding-top: 2px;
      padding-bottom: 0;
    }
  }

  @container (max-width: 600px) {
    .card-lower-content.landscape {
      gap: clamp(10px, 2.2cqi, 16px);
      padding: clamp(10px, 2cqi, 14px);
      --yamp-modern-primary-size: clamp(42px, 8cqi, 56px);
      --yamp-modern-primary-icon-size: clamp(22px, 4.2cqi, 28px);
      --yamp-modern-medium-size: clamp(32px, 6cqi, 42px);
      --yamp-modern-medium-icon-size: clamp(18px, 3.2cqi, 22px);
      --yamp-modern-small-size: clamp(28px, 5.2cqi, 36px);
      --yamp-modern-small-icon-size: clamp(16px, 2.8cqi, 20px);
      --yamp-modern-gap: clamp(4px, 1.2cqi, 10px);
      --yamp-computed-bottom-btn-size: clamp(30px, 5cqi, 36px);
      --yamp-computed-bottom-icon-size: clamp(18px, 3cqi, 22px);
      --yamp-computed-bottom-gap: clamp(4px, 1.2cqi, 8px);
      --yamp-computed-more-info-icon-size: clamp(18px, 3cqi, 22px);
      --yamp-bottom-button-size-fullscreen: clamp(30px, 5cqi, 36px);
      --yamp-bottom-icon-size-fullscreen: clamp(18px, 3cqi, 22px);
      --yamp-bottom-gap-fullscreen: clamp(4px, 1.2cqi, 8px);
      --yamp-more-info-icon-size-fullscreen: clamp(18px, 3cqi, 22px);
    }

    .card-lower-content.landscape .landscape-artwork-pane {
      max-width: 42%;
      min-width: min(110px, 36%);
    }

    :host(:not([data-has-custom-height="true"]):not([fullscreen]))
      .card-lower-content.landscape
      .landscape-artwork-pane {
      width: clamp(120px, 38cqi, 220px);
    }

    .card-lower-content.landscape .controls-row.modern .controls-center {
      padding: 0 clamp(4px, 1cqi, 8px);
    }

    .card-lower-content.landscape .details,
    .card-lower-content.landscape .progress-bar-container,
    .card-lower-content.landscape .controls-row,
    .card-lower-content.landscape .volume-row {
      padding-left: clamp(4px, 1.5cqi, 10px);
      padding-right: clamp(4px, 1.5cqi, 10px);
    }
  }

  @container (max-width: 359px) {
    .card-lower-content.landscape {
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
    }

    .card-lower-content.landscape .details {
      font-size: calc(1em * var(--yamp-details-scale, 1));
    }

    .card-lower-content.landscape .landscape-artwork-pane,
    :host(:not([data-has-custom-height="true"]):not([fullscreen]))
      .card-lower-content.landscape
      .landscape-artwork-pane {
      width: 100%;
      min-width: 0;
      max-width: none;
      height: auto;
      flex: 1 1 auto;
      aspect-ratio: auto;
      max-height: 55%;
    }

    .card-lower-content.landscape .landscape-artwork-frame {
      width: auto;
      height: min(160px, 100%);
      max-width: 100%;
      aspect-ratio: 1 / 1;
    }

    .card-lower-content.landscape .landscape-controls-pane {
      flex: 0 0 auto;
      justify-content: flex-end;
    }
  }

  /* Dual Pane mode styles */
  :host([data-dual-pane="true"]),
  :host([dual-pane-secondary]) {
    box-shadow: none;
  }

  ha-card.yamp-dual-pane-shell {
    display: block;
    width: 100%;
    height: 100%;
    min-width: 0;
    border-radius: var(--ha-card-border-radius, var(--border-radius, 16px));
    box-shadow: var(--ha-card-box-shadow, none);
    background: var(--card-bg, var(--ha-card-background, var(--card-background-color, #222)));
    overflow: hidden;
    overflow: clip;
    isolation: isolate;
  }

  :host([dual-pane-secondary]) {
    display: block;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    border: none !important;
    border-radius: 0 !important;
    clip-path: none !important;
  }

  :host([dual-pane-secondary]) ha-card.yamp-card,
  :host([dual-pane-secondary]) .yamp-card-inner,
  .yamp-dual-pane-primary > ha-card.yamp-card,
  .yamp-dual-pane-primary > ha-card.yamp-card > .yamp-card-inner {
    border: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    clip-path: none !important;
  }

  :host([dual-pane-secondary]) ha-card.yamp-card {
    width: 100%;
    height: 100%;
  }

  .yamp-dual-pane-container {
    container: yamp-dual-pane / inline-size;
    display: grid;
    grid-template-columns: minmax(0, var(--yamp-dual-pane-primary-fr, 50fr)) minmax(
        0,
        var(--yamp-dual-pane-secondary-fr, 50fr)
      );
    gap: var(--yamp-dual-pane-gap, 0px);
    align-items: stretch;
    width: 100%;
    height: 100%;
    min-width: 0;
  }

  .yamp-dual-pane-primary,
  .yamp-dual-pane-secondary {
    min-width: 0;
    min-height: 0;
    position: relative;
  }

  .yamp-dual-pane-primary {
    display: flex;
    flex-direction: column;
  }

  .yamp-dual-pane-primary > ha-card.yamp-card {
    flex: 1 1 auto;
    width: 100%;
  }

  .yamp-dual-pane-secondary {
    border-inline-start: 1px solid
      var(
        --yamp-dual-pane-divider,
        color-mix(in srgb, var(--yamp-overlay-divider, rgba(255, 255, 255, 0.14)) 75%, transparent)
      );
  }

  .yamp-dual-pane-secondary > yet-another-media-player {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
  }

  /* Ambient secondary backdrop for integrated overlay panes */
  :host([dual-pane-secondary][data-card-type="search"]) .media-artwork-placeholder,
  :host([dual-pane-secondary][data-card-type="up_next"]) .media-artwork-placeholder,
  :host([dual-pane-secondary][data-card-type="group_players"]) .media-artwork-placeholder,
  :host([dual-pane-secondary][data-card-type="remote_control"]) .media-artwork-placeholder,
  :host([dual-pane-secondary][data-card-type="search"]) .full-bleed-artwork-fade,
  :host([dual-pane-secondary][data-card-type="up_next"]) .full-bleed-artwork-fade,
  :host([dual-pane-secondary][data-card-type="group_players"]) .full-bleed-artwork-fade,
  :host([dual-pane-secondary][data-card-type="remote_control"]) .full-bleed-artwork-fade,
  :host([dual-pane-secondary][data-card-type="search"]) .card-lower-fade,
  :host([dual-pane-secondary][data-card-type="up_next"]) .card-lower-fade,
  :host([dual-pane-secondary][data-card-type="group_players"]) .card-lower-fade,
  :host([dual-pane-secondary][data-card-type="remote_control"]) .card-lower-fade {
    display: none;
  }

  :host([dual-pane-secondary][data-card-type="search"]) .full-bleed-artwork-bg,
  :host([dual-pane-secondary][data-card-type="up_next"]) .full-bleed-artwork-bg,
  :host([dual-pane-secondary][data-card-type="group_players"]) .full-bleed-artwork-bg,
  :host([dual-pane-secondary][data-card-type="remote_control"]) .full-bleed-artwork-bg,
  :host([dual-pane-secondary][data-card-type="search"]) .card-lower-content-bg,
  :host([dual-pane-secondary][data-card-type="up_next"]) .card-lower-content-bg,
  :host([dual-pane-secondary][data-card-type="group_players"]) .card-lower-content-bg,
  :host([dual-pane-secondary][data-card-type="remote_control"]) .card-lower-content-bg {
    transform: scale(1.12);
    filter: blur(28px) brightness(0.55) saturate(1.25) !important;
  }

  :host([fullscreen][data-dual-pane="true"]) ha-card.yamp-dual-pane-shell {
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    width: 100vw;
    width: 100dvw;
    height: 100vh;
    height: 100dvh;
  }

  :host([fullscreen][data-dual-pane="true"]) .yamp-dual-pane-container {
    width: 100vw;
    width: 100dvw;
    height: 100vh;
    height: 100dvh;
    box-sizing: border-box;
  }

  :host([fullscreen][data-dual-pane="true"]) .yamp-dual-pane-primary > ha-card.yamp-card {
    position: relative !important;
    inset: auto !important;
    width: 100% !important;
    height: 100% !important;
    max-width: 100% !important;
    max-height: 100% !important;
    margin: 0 !important;
    border-radius: 0 !important;
    background: var(--ha-card-background, var(--card-background-color, #111)) !important;
    box-shadow: none !important;
    transform: none !important;
  }

  :host([fullscreen][data-dual-pane="true"]) .yamp-dual-pane-primary .yamp-card-inner {
    width: 100% !important;
    height: 100% !important;
    max-width: 100% !important;
    max-height: 100% !important;
  }

  @container yamp-dual-pane (max-width: 460px) {
    .yamp-dual-pane-container {
      grid-template-columns: minmax(0, 1fr);
    }

    .yamp-dual-pane-secondary {
      border-inline-start: none;
      border-block-start: 1px solid
        var(
          --yamp-dual-pane-divider,
          color-mix(
            in srgb,
            var(--yamp-overlay-divider, rgba(255, 255, 255, 0.14)) 75%,
            transparent
          )
        );
    }

    .yamp-dual-pane-secondary > yet-another-media-player {
      position: relative;
      inset: auto;
      width: 100%;
      height: auto;
      min-height: var(--yamp-dual-pane-stacked-min-height, 280px);
    }

    :host([fullscreen][data-dual-pane="true"]) .yamp-dual-pane-container {
      overflow-y: auto;
    }
  }
`;
