# Yet Another Media Player

YAMP is a full-featured Home Assistant media card for controlling multiple entities with customizable actions, music assistant support, lyrics, and various layout options.


## Installation via HACS

[![Add to Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?repository=yet-another-media-player&category=dashboard&owner=jianyu-li)

## Features

- **Multi-Player Control** — Switch between media players in a single card with chip-based selection. Control volume individually or as a group
- **True Dual Pane Mode** — Embed a synchronized secondary search, player grouping, queue, remote control, or tiny card side-by-side with shared state, auto-synchronized selection, and responsive stacking
- **Dynamic & Session Players** — Automatically surface unconfigured players while they're actively playing, search and add players to your active session on the fly, and pin them to persist across page refreshes
- **Lock Screen Controls (Experimental)** — Pause, skip tracks, scrub through songs, and see live album artwork right from your phone's lock screen, notification shade, or desktop media keys.
- **Quick Grouping Mode** — Double-click any player chip to enter quick grouping mode, allowing you to quickly join or unjoin entities from the active group without opening menus.
- **Gesture Controls** — Tap, double-tap, hold, or swipe the artwork to trigger any action. Skip tracks, play/pause, adjust volume, or launch custom scripts
- **Music Assistant Integration** — Full search and queue management
- **Configuration Search** — Search the configuration editor to quickly find what you're looking for. 
- **Lyrics** - Synced lyric support
- **mass_queue Support** — Advanced queue controls, album tracklists, and integrated Music Assistant lyrics with the optional [mass_queue](https://github.com/droans/mass_queue) integration
- **Adaptive Visual Theming** — Customize artwork scaling with various fit modes and add custom artwork overrides
- **Many Layouts** — Collapse the card when idle or keep it compact while playing, change text sizing, and more to match your dashboard style
- **Custom Actions** — Add action chips or menu items that call any Home Assistant action or script, with full access to the currently selected entity
- **Idle Mode** — Display a custom background image when nothing is playing, from a local file, URL, or even a slideshow
- **Template Support** — Use templates for dynamic configuration of volume entities, Music Assistant entities, artwork overrides, and more

---

## Screenshots

![Card overview](preview/layouts.png)
![Scaled Contain Preview](preview/scale-contain-artwork-preview.png)
![Chips in menu mode](preview/in-menu-mode.png)
![Search view card](preview/search_card_view.png)
![Tiny mode preview](preview/tiny.png)

---

## Basic Usage
Below you will find a list of all configuration options. 
- You can use music assistant actions in conjunction with "current" as the entity id and it will target whatever the current entity that is displayed in the card (e.g.: genres)

| **Option**                 | **Type**     | **Required** | **Default** | **Description**                                                                                 |
|----------------------------|--------------|--------------|-------------|-------------------------------------------------------------------------------------------------|
| **Entities**               |              |              |             |                                                                                                 |
| `type`                     | string       | Yes          | —           | `custom:yet-another-media-player`                                                               |
| `card_type`               | choice       | No           | `default`   | Card interface mode: `default` (or `standard`) for standard player, `tiny` (or `tiny_player`) for ultra-compact single-row player bar, `search` for search card, `players` (or `group_players`) for players management, `up_next` for upcoming queue, or `remote_control` for remote pad (see [Dual Pane Mode](#dual-pane-mode)) |
| `dual_pane`               | boolean/string/object | No  | `false`     | Embed a synchronized secondary card side-by-side in a responsive dual-pane layout. Accepts a boolean, target card type string (e.g. `search`), or full override object ([Supports Templates](#template-support), see [Dual Pane Mode](#dual-pane-mode)) |
| `dual_pane_card_type`     | string       | No           | `""`        | Secondary pane card type when `dual_pane: true` is configured (`search`, `players`/`group_players`, `up_next`, `remote_control`, `tiny`, `default`) (see [Dual Pane Mode](#dual-pane-mode)) |
| `dual_pane_main_width`    | number       | No           | `50`        | Percentage of card width allocated to the main (primary) pane in dual-pane mode (`20`–`80`; side pane receives `100 - dual_pane_main_width`) (see [Dual Pane Mode](#dual-pane-mode)) |
| `entities`                 | string/array | Yes          | —           | List of your media player entities                                                              |
| `volume_entity`            | string       | No           | —           | Separate entity for volume control ([Supports Templates](#template-support)) |
| `remote_entity`            | string       | No           | —           | Explicit remote entity for remote controls overlay ([Supports Templates](#template-support)) |
| `remote_platform`          | string       | No           | —           | Explicit platform for the remote entity (e.g. `androidtv_remote`). Overrides registry auto-detection ([Supports Templates](#template-support)) |
| `remote_commands`          | object/string| No           | —           | Custom command mappings or JSON string for remote buttons (e.g. `{"up": "DPAD_UP"}`) ([Supports Templates](#template-support)) |
| `follow_active_volume`     | boolean      | No           | `false`     | Make volume entity follow the active playback entity                                            |
| `music_assistant_entity`   | string       | No           | —           | Music Assistant entity for search/grouping ([Supports Templates](#template-support)) |
| `prefer_ma_metadata`       | boolean      | No           | `false`     | Prioritize the Music Assistant entity for artwork and metadata resolution regardless of which device is playing |
| `group_volume`             | boolean      | No           | `true`      | Isolate this entity's volume from group volume changes and vice versa (see [Group Volume Override](#group-volume-override-per-entity)) |
| `sync_power`               | boolean      | No           | `false`     | Power on/off the volume entity with your main entity                                            |
| `hidden_controls`          | array/template| No           | `[]`        | Array of control names to hide for this specific entity (Supports Templates) |
| `hidden_remote_buttons`    | array/template| No           | `[]`        | Array of remote button names to hide for this specific entity's remote overlay (Supports Templates) |
| `hidden_menu_options`      | array        | No           | `[]`        | Array of options sheet menu items to hide (can be set at card level or per-entity) |
| `hidden_filter_chips`      | array        | No           | `[]`        | Hide specific search filter chips for this entity (UI only; does not change search results) |
| `disable_auto_select`      | boolean/template | No       | `false`     | Prevents the card from automatically switching to this entity when playback starts, even if it is a group master ([Supports Templates](#template-support)) |
| `show_player_search`       | boolean      | No           | `true`      | Allow searching and adding unconfigured media players to the card for the session in the Players menu (see [Dynamic & Session Players](#dynamic--session-players)) |
| `auto_add_playing_entities`| boolean      | No           | `false`     | Automatically display unconfigured media players while they are actively playing, and remove them once playback goes idle |
| `auto_add_exclude`         | array/string | No           | `[]`        | Comma-separated list or array of entity IDs, friendly names, or wildcard glob patterns (e.g. `media_player.*frame`, `*tv*`) to exclude from search and auto-discovery |
| `entity_volume_mode`       | choice       | No           | —           | Override global `volume_mode` for this entity (`slider`, `stepper`, `hidden`) |
| `entity_volume_step`       | number       | No           | —           | Override global `volume_step` for this entity when its volume mode is `stepper` |
|                                                                                                 |
| **Behavior**               |              |              |             |                                                                                                 |
| `collapse_on_idle`         | boolean      | No           | `false`     | Collapse the card when nothing is playing                                                       |
| `always_collapsed`         | choice       | No           | `standard`  | Collapsed display mode: `standard` (full card), `mini` (compact collapsed card), or `tiny` (ultra-compact single-row bar). Backwards compatible with legacy booleans (`false` &rarr; `standard`, `true` &rarr; `mini`) and dynamic templates ([Supports Templates](#template-support)) |
| `disable_mini_menu`        | boolean      | No           | `false`     | Fallback to standard full-width lists instead of mini grid menus when in `mini` mode (does not apply to `tiny` or `standard`) |
| `menu_style`               | choice       | No           | `hybrid`    | Main options menu layout: `hybrid` (Quick Bar + Tiles), `grid` (Icon Tiles), `grouped` (Categorized List), or `list` (Classic List) |
| `menu_quick_bar`           | array/string | No           | `["more_info", "search", "group_players"]` | Customize favorite built-in menu options or custom menu actions shown as pills in the top Quick Bar (`hybrid` style); set to `[]` to show all options as tiles |
| `expand_on_search`         | boolean      | No           | `false`     | Temporarily expand the card when search is open (only available in `mini` mode; `tiny` mode uses a single-row layout with no menu sheets) |
| `hide_menu_player`         | boolean      | No           | `false`     | Hide persistent media controls in bottom sheet menus to reclaim space (only available in `standard` mode; disabled when collapsed in `mini` or `tiny` mode) |
| `hide_reorder_progress`   | boolean      | No           | `false`     | Hide the floating queue re-ordering progress indicator at the bottom (also hidden if `hide_menu_player` is `true`) |
| `lock_screen_controls` *(Experimental)* | boolean / string | No       | `false`     | Enable lock screen and system media controls (Media Session API) *(Experimental)* for active playback on mobile and desktop devices ([Supports Templates](#template-support), see [Lock Screen Controls](#lock-screen--media-session-controls)) |
| `full_screen`              | boolean / string | No           | `false`     | Display the card as an in-window full-screen dashboard overlay ([Supports Templates](#template-support), see [Full Screen Overlay](#full-screen-overlay)) |
| `idle_screen`              | choice       | No           | `default`   | Choose the idle experience: `default` keeps the artwork splash, `search` opens the search sheet immediately, `search-recently-played` jumps to the Recently Played view, and `search-next-up` opens the Next Up queue |
| `dim_chips_on_idle`        | boolean      | No           | `true`      | Dim entity and action chips when the media player is idle                                       |
| `always_show_quick_group` | boolean      | No           | `false`     | When `true`, Quick Grouping Mode will be active by default. You can still toggle it manually via double-tap. |
| `hold_title_for_volume`    | boolean      | No           | `false`     | Allow pressing and holding the track title to open the full-card volume overlay and adjust volume |
| `always_show_lyrics`      | boolean      | No           | `false`     | Automatically open the lyrics view when the page is refreshed |
| `lyrics_mode`             | choice       | No           | `default`   | Choose the lyrics display mode: `default` (sync + highlight), `scroll` (sync + no highlight), or `text` (plain text) |
| `lyrics_source`           | choice       | No           | `mass_lrclib` | Choose where to fetch lyrics: `mass_lrclib` (MA with LRCLIB fallback), `mass` (MA only), `lrclib` (LRCLIB only), or `lrclib_mass` (LRCLIB with MA fallback). Note: MA sources require [mass_queue](#native-synced-lyrics-mass_queue) |
| `lyrics_pre_roll`         | number       | No           | `0`       | Adjust the timing of lyric highlighting in seconds (positive to advance, negative to delay) |
| `lrclib_url`              | string       | No           | `""`      | Custom LRCLIB API base URL for self-hosted instances (defaults to `https://lrclib.net`) ([Supports Templates](#template-support)) |
| `tts_entity`              | string       | No           | `""`      | Optional Home Assistant `tts.*` entity override for spoken announcements (auto-detects an available `tts.*` entity when omitted) |
| `announcement_presets`    | list         | No           | `[]`      | Optional list of quick-message strings displayed as one-tap buttons inside the Announcement sheet |
|                                                                                                 |
| **Search**                 |              |              |             |                                                                                                 |
| `search_results_limit`     | number       | No           | `20`        | Maximum number of results to request per media category (artist/album/track/etc.) across favorites, recently played, and standard searches; set to `0` to fall back to Music Assistant’s own limits |
| `search_results_sort`      | choice       | No           | `default`   | Order results using Music Assistant's server-side sorting; see [Result Sorting Configuration](#result-sorting-configuration) for all values |
| `disable_autofocus`        | boolean      | No           | `false`     | Prevent the search box from auto-focusing so on-screen keyboards stay hidden when opening search sheets |
| `keep_filters_on_search`   | boolean      | No           | `false`     | Enable this to search within the current active filter (Favorites, etc) instead of clearing it |
| `default_search_filter`    | choice       | No           | `all`       | Initial filter type when the search screen opens (`all`, `artist`, `album`, `track`, `playlist`, `radio`, `podcast`, `audiobook`) |
| `default_search_favorites` | boolean      | No           | `false`     | Automatically activate the Favorites filter when the search screen first opens |
| `pin_search_headers`       | boolean      | No           | `false`     | Always keep search and menu headers pinned at the top while scrolling through results           |
| `hide_search_headers_on_idle` | boolean    | No           | `false`     | Hide search input and filters when the player is idle                                           |
| `dismiss_search_on_play`   | boolean      | No           | `true`      | When `false`, prevents the search screen from dismissing automatically when an item starts playing |
| `disable_mass_queue`       | boolean      | No           | `false`     | Disable the optional mass_queue integration even if it is installed |
| `music_assistant_username` | string       | No           | `""`        | Optional Music Assistant username (card-level or per-entity) passed to search, library, queue, and playback actions for multi-user provider filtering ([Supports Templates](#template-support)) |
|                                                                                                 |
| **Look and Feel**          |              |              |             |                                                                                                 |
| `template`                 | choice       | No           | `custom`    | Apply a predefined card layout template; see [Card Templates](#card-templates)                  |
| `card_layout`              | choice       | No           | `standard`  | Choose `standard` (default stacked layout) or `landscape` (opt-in two-column layout with square artwork on the left and details/controls/volume on the right; best for larger displays such as tablets, desktops, and wide/full-screen panel views) ([Supports Templates](#template-support)) |
| `match_theme`              | boolean      | No           | `false`     | Updates card accent colors to match your Home Assistant theme                                   |
| `appearance`               | choice       | No           | `automatic` | Force the card into `light` or `dark` mode, or use `automatic` to follow system/theme settings |
| `display_timestamps`       | boolean      | No           | `false`     | Display timestamps on the progress bar                                                          |
| `show_chip_row`            | choice       | No           | `auto`      | `auto`: hides chip row if only one entity, `always`: always shows the chip row, `in_menu`: moves chips into the entity-options menu, `in_menu_on_idle`: shows chips inline when active but moves them to the menu when idle ([Supports Templates](#template-support)) |
| `alternate_progress_bar`   | boolean      | No           | `false`     | Uses the collapsed progress bar when expanded                                                   |
| `adaptive_controls`        | boolean      | No           | `false`     | Control buttons expand to fill extra horizontal space, giving you larger tap targets when there’s room |
| `control_layout`           | choice       | No           | `classic`   | `classic` keeps the legacy evenly sized controls, while `modern` adopts Home Assistant’s more-info layout (shuffle/prev/play/next/repeat) and moves the favorite and power buttons along the bottom of the card ([Supports Templates](#template-support)) |
| `swap_pause_for_stop`      | boolean      | No           | `false`     | Only for `control_layout: modern`; when `true`, the center pause button is replaced with a stop button |
| `show_album`               | boolean      | No           | `true`      | Display the album name next to the artist in player details (clickable to quick-browse album tracks; most accurate with [mass_queue](#optional-music-assistant-queue-actions-mass_queue)) |
| `adaptive_text`            | boolean/array| No           | `false`     | Set to `true` to scale all text, or supply a list of targets (`details`, `menu`, `action_chips`) to choose exactly which sections adapt |
| `hide_active_entity_label` | boolean      | No           | `false`     | Hide the small entity name label shown at the bottom center when chips are placed in the menu |
| `details_alignment`        | choice       | No           | `left`      | Align the track title and artist (`left`, `center`, `right`). Set to `none` to completely hide the details section. |
| `font_color`               | color/string | No           | —           | Custom color for text and icons (hex, rgba, named, or template) ([Supports Templates](#template-support)) |
| `card_height`              | number/string| No           | —           | Override the card height (in px) ([Supports Templates](#template-support)) |
| `background_fade`          | number/string| No           | `75`        | Opacity percentage (0–100%) for overlay backgrounds (lyrics and menu sheets) ([Supports Templates](#template-support)). Also accepts legacy `lyrics_background_fade`. |
| `menu_artwork_gradient`    | boolean      | No           | `false`     | When `true`, keeps the bottom artwork fade gradient overlay visible behind the menu overlay |
| `search_view`              | choice       | No           | `list`      | Choose the default layout for search results: `list`, `card`, or `card_minimal` |
| `search_card_columns`      | number       | No           | `4`         | Number of columns for search results when `search_view` is set to `card` or `card_minimal` |
| `queue_controls_style`     | choice       | No           | `drag_handle` | Style of queue controls: `drag_handle` replaces movement buttons with a single drag handle, `icons` shows classic up/down/next buttons |
|                                                                                                 |
| **Artwork**                |              |              |             |                                                                                                 |
| `background_image`         | image/url/string | No       | —           | Persistent card background image URL, gradient, or color ([Supports Templates](#template-support)) |
| `background_fit`           | choice       | No           | `cover`     | Control background image scaling: `cover`, `contain`, `fill`, `scale-down`, or `none`           |
| `background_position`      | choice       | No           | `center center`| Control background image alignment: `center`, `top`, `bottom`, `center left`, `center right`, `top left`, `top right`, `bottom left`, `bottom right` |
| `artwork_hostname`         | string       | No           | —           | Hostname URL (e.g., `http://192.168.1.50:8123`) prepended to relative artwork URLs; required when Casting to external devices |
| `artwork_object_fit`       | choice       | No           | `cover`     | Control how artwork scales: `cover`, `contain`, `scaled-contain`, `scaled-contain-alternate`, `fill`, `scale-down`, `none`, or `no_artwork` |
| `artwork_position`         | choice       | No           | `top center`| Control artwork alignment: `top center`, `center center`, or `bottom center`                     |
| `extend_artwork`           | boolean      | No           | `false`     | When `true`, extends the artwork background up behind the chip and action rows for a full-bleed look |
| `disable_artwork_gradient` | boolean      | No           | `false`     | When `true`, disables the bottom fade/gradient overlay on the artwork                          |
| `media_artwork_overrides`  | array        | No           | —           | Ordered artwork override rules. Provide an `image_url` and a single match key (title, artist, album, content id, channel, app name, content type, aspect ratio, entity, or idle image) or supply `missing_art: true` / `missing_art_url`; optional `size_percentage`, `object_fit`, and `object_position` can be used to style the replacement. `image_url`/`missing_art_url` can be literal URLs or templates that resolve to one |
| `idle_image`               | image/camera/url/string | No           | —           | Background image when player is idle ([Supports Templates](#template-support)) |
| `idle_timeout_ms`          | number       | No           | `60000`         | Timeout in milliseconds before showing idle image (0 = never go idle)                           |
| `show_idle_artwork_when_not_playing` | boolean | No        | `false`     | When `true`, displays the configured idle image on any selected entity that is not actively playing, even if another player in the card is active |
|                                                                                                 |
| **Actions**                |              |              |             | (Each chip/action can have any/all of the below)                                                |
| `transfer_queue`           | menu action  | No           | —           | Adds a "Transfer Queue" menu action for Music Assistant entities (see below)                   |
| `name`                     | string       | No           | —           | Name for the action chip                                                                        |
| `icon`                     | string       | No           | —           | MDI or custom icon for the action chip                                                          |
| `service`                  | string       | No           | —           | Home Assistant service to call (e.g., `media_player.play_media`)                                |
| `service_data`             | object       | No           | —           | Data to send with the service call                                                              |
| `action`                   | string       | No           | —           | Set to `navigate` for navigation shortcuts, `sync_selected_entity` to sync the active entity to a helper, `select_entity` to read a helper and activate the matching chip, `prev_entity`/`next_entity` to navigate chips, `toggle_lock_screen_controls` to toggle lock screen controls *(Experimental)*, or `full_screen` / `toggle_full_screen` to toggle full-screen overlay mode |
| `navigation_path`          | string       | No           | —           | Destination for navigation shortcuts (supports anchors like `#pop-up-menu`, relative paths, full URLs, or Kiosk Satellite schemes `ks://` and `app://`) |
| `navigation_new_tab`       | boolean      | No           | `false`     | When `true`, external URLs open in a new browser tab instead of replacing the current view      |
| `menu_item`                | string       | No           | —           | Opens a card menu by type: `search`, `search-recently-played`, `search-next-up`, `source`, `sound-mode`, `announce`, `more-info`, `group-players`, `transfer-queue`, `main-menu`, `full-screen` |
| `placement`                | choice       | No           | `chip`      | Placement of the action: `chip` (Action Chip), `menu` (In Menu), `hidden` (Hidden - only triggerable via gestures), `replace_search`, `replace_power`, `replace_mute`, or `replace_favorite` ([Supports Templates](#template-support)) |
| `card_trigger`             | choice       | No           | `none`      | Assign action to a card-level gesture: `none`, `tap`, `hold`, `double_tap`, `swipe_left`, or `swipe_right` (only for `hidden` actions) |
| `script_variable`          | boolean      | No           | `false`     | Pass the currently selected entity as `yamp_entity` to a script                                 |
| `sync_entity_helper`       | string       | No           | —           | `input_text` entity to sync the currently selected entity to (used with `action: sync_selected_entity`) |


## Visual Editor Configuration Search
To make configuring Yet Another Media Player as easy as possible, the card's visual editor includes a powerful search bar at the top of the interface. 

### Finding Options Instantly
Instead of clicking through multiple tabs and menus to locate a specific setting, you can simply type what you are looking for. The editor dynamically filters sections and fields in real time.

### What Does It Search?
The search goes beyond simple text labels. It scans:
- **Field Labels and Subtitles**: The user-friendly names and descriptions shown in the editor.
- **YAML Configuration Keys**: The exact under-the-hood key names (e.g., typing `idle_timeout_ms` will instantly display the "Idle Timeout" field).
- **Selector/Dropdown Choices**: Specific options within dropdown menus (e.g., searching for `contain` or `cover` will filter for the artwork scaling selector, and searching for `podcast` will show default search filters).
- **Sub-Editor Content (Entities & Actions)**: Searching for settings that live inside entity or action configurations (like `volume entity` or `card trigger`) will automatically highlight and surface the corresponding entity or action rows from the main editor screen, guiding you exactly where to go.


# Entities

## Entities
> Add the media players you want to control. Drag entities to reorder the chip row.

### Music Assistant Entity Configuration

You can associate a Music Assistant entity with any media player to enable search and grouping functionality. Since Music Assistant creates a "duplicate" companion entity, you can essentially use this function to combine the main entity with the music assistant companion entity into a single chip.

This is also particularly useful for Universal Media Player (UMP) setups where you want physical control (amp power, source switching) through the main entity while using Music Assistant for advanced media features. When the card is actively using the music assistant entity, the chip will have an indicator outline.

**Favorite Button**: When using a Music Assistant entity, a favorite button (heart icon) will appear in the controls, allowing you to favorite the currently playing track. The button will only appear if you have a button entity configured with "favorite" or "like" in its name (e.g., `button.favorite_track` or `button.like_song`).

#### Basic Example
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
    music_assistant_entity: media_player.kitchen_homepod_2
```

### Metadata Source Override

Use `prefer_ma_metadata: true` when you want the card to explicitly prioritize the Music Assistant entity for retrieving artwork and media info. This is particularly useful for playback devices that don't natively provide rich metadata (like some AirPlay or Bluetooth targets) when they are being driven by Music Assistant.

When enabled, the card will use the Music Assistant entity as the primary source for the track title, artist, and album art. 

```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.office_homepod
    music_assistant_entity: media_player.office_homepod_2
    prefer_ma_metadata: true
```

#### Template Example
For advanced users, you can use templates to dynamically select the Music Assistant entity:

```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
    music_assistant_entity: |
      {% if is_state('input_boolean.target_office','on') %}
        media_player.office_homepod_2
      {% else %}
        media_player.kitchen_homepod_2
      {% endif %}
```

### Hidden Search Filter Chips (Per-Entity)

You can hide specific search filter chips on a per-entity basis using `hidden_filter_chips`. This only affects the chip UI; it does not change the underlying search results or API calls. It’s useful for focusing the search UI on the media types you care about.

#### Available Chip Names
- `artist`
- `album`
- `track`
- `playlist`
- `radio`
- `podcast`
- `episode`
- `shows`

#### Example Configuration
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.office_homepod
    name: Office
    music_assistant_entity: media_player.office_homepod_2
    hidden_filter_chips:
      - artist
      - album
      - track
      - podcast
```

### Disable Auto-Select (Per-Entity)

Use `disable_auto_select: true` to prevent the card from automatically jumping to a specific entity when it starts playing. `disable_auto_select` also supports **Jinja2** (`{{ ... }}`) and **JavaScript** (`[[[ ... ]]]`) templates (see [Template Support](#template-support)), allowing you to disable auto-select conditionally based on source, time, or other entity states.

**When enabled for an entity:**
- The card will **not** auto-switch to this chip when it starts playing.
- The card will **not** auto-switch to this chip if it becomes the master of a group (unless you manually select it first).
- The chip will **not** re-order to the front of the chip row when it begins playing.
- The card will **not** wake from idle mode if this is the only active player.

For example, to prevent a soundbar or AV receiver from auto-selecting when it is on the `"Television"` source (while still auto-selecting when playing music):

**Jinja2 (Server-Side)**
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_soundbar
    name: Soundbar
    disable_auto_select: "{{ state_attr('media_player.living_room_soundbar', 'source') == 'Television' }}"
```

**JavaScript (Client-Side)**
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_soundbar
    name: Soundbar
    disable_auto_select: "[[[ return state_attr('media_player.living_room_soundbar', 'source') === 'Television'; ]]]"
```

### Group Volume Override (Per-Entity)

Use `group_volume: false` on an entity to isolate its volume control from the group:
- **Outgoing volume isolation**: Adjusting this player's volume slider or stepper will **only** change its own volume, never affecting the rest of the group.
- **Incoming volume isolation**: When this player is part of a group, adjusting the volume of the **group master** or other grouped players will **not** affect this player's volume. Its volume remains locked at its current level.

By default, `group_volume` is `true` (if omitted).

```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
    follow_active_volume: true
  - entity_id: media_player.office_homepod
    group_volume: false
```

### Volume Mode & Step Overrides (Per-Entity)

You can override the global `volume_mode` and `volume_step` settings for specific entities using `entity_volume_mode` and `entity_volume_step`.

- `entity_volume_mode`: Can be set to `slider`, `stepper`, or `hidden`. If omitted, it falls back to the global `volume_mode`. In `stepper` mode, press and hold the stepper to open a full-card volume overlay, then drag up or down to adjust the volume.
- `entity_volume_step`: The step size for the stepper (e.g., `0.05`). This is only applicable when the entity's effective volume mode is `stepper`. If omitted, it falls back to the global `volume_step`.
- `hold_title_for_volume`: Can be set at the card level or per-entity (`true` or `false`, default: `false`). When enabled, press and hold the track title to open the full-card volume overlay and adjust the volume.

```yaml
type: custom:yet-another-media-player
volume_mode: slider
entities:
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
    entity_volume_mode: stepper
    entity_volume_step: 0.1
  - entity_id: media_player.office_homepod
    name: Office
```



### Group Players
Player entities can be grouped together for supported entities. Access the hamburger menu and choose "Group Players" to see a list of supported players that are currently configured on your card. If no players are supported (or only one entity is) then the "Group Players" option will not be visible. 
- Grouped entities will increase and decrease proportionately with the main entity. 
  - If only one entity is configured, and it is part of a group, only the volume for that entity will change. See `group_volume` for additional configuration options.
- Use the Grouped Players menu to adjust individual player volume or to sync the volume percentage across all grouped players to the main entity

### Quick Grouping Mode

You can use **Quick Grouping Mode** to manage your group directly from the chip row:

1.  **Enter Mode**: Double-click any entity chip.
2.  **Visual Indicators**:
    *   **Star Icon**: Identifies the primary (master) player of the group.
    *   **Plus (+)**: Tap to join this player to the active group.
    *   **Minus (-)**: Tap to remove this player from the active group.
3.  **Volume Sensitivity**: While in Quick Grouping Mode, the main volume slider adjusts only the currently selected player's volume (similar to the Group Players menu).
4.  **Exit Mode**: Double-click/tap any chip again to return to normal operation.
5.  **Persistence**: Enable `always_show_quick_group` in the card configuration to have the mode active by default.

### Transfer Queue

The card can surface a **Transfer Queue** menu option for Music Assistant players. When the active entity supports queue transfers, selecting *Transfer Queue* opens a list of compatible targets and the queue moves instantly to the chosen player. The option only appears when a Music Assistant entity with a queue is selected.

### Dynamic & Session Players

YAMP can dynamically discover unconfigured media players and allow you to search and temporarily add players to your card without permanently editing your card configuration.

#### Auto-Add Playing Entities (`auto_add_playing_entities`)
When `auto_add_playing_entities: true` is enabled, any media player in Home Assistant that begins playing will automatically appear on your card with a dashed chip border. Once playback stops and the player goes idle, it will automatically disappear from the card.
- **Twin Player Deduplication**: If an entity is playing via Music Assistant, YAMP automatically prevents duplicate chips for the underlying physical device.
- **Initial Discovery**: When the page loads or when returning to the browser tab, any currently playing players across your home are surfaced immediately.

#### Search & Add Players for the Session (`show_player_search`)
By default (`show_player_search: true`), opening the **Players** sheet menu displays a real-time search box at the top (set to `false` to hide the search bar).
- **Search Any Player**: Filter through all available `media_player` entities in Home Assistant by name or entity ID.
- **Add to Session**: Tap the plus (`+`) button or "Add to session" on any search result to immediately insert it into the card's chip row.
- **Dashed Border Indicator**: Transient session players are visually distinguished by a dashed chip border.

#### Pinning & Session Persistence
- **Hold to Pin / Keep in Session**: If you want a temporary or auto-discovered player to stick around even after playback pauses or you refresh your browser, tap "Keep in session" in the Players menu or hold the chip.
- **Zero-Setup Persistence**: Pinned players are automatically remembered in your browser's local storage and persist across page refreshes, tab switching, and card reconfigurations without requiring any manual setup.
- **Remove from Session**: Tap the remove button in the Players menu to dismiss a temporary player at any time.

#### Exclude Patterns (`auto_add_exclude`)
Use `auto_add_exclude` to specify devices that should never appear in player search or auto-discovery (such as TVs, cast dongles, or background devices):
- Supports exact entity IDs (e.g. `media_player.living_room_tv`), friendly names (e.g. `Office Frame`), or wildcard glob patterns (e.g. `media_player.*frame`, `*tv*`).

#### Example Configuration
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_speaker
    name: Living Room
  - entity_id: media_player.kitchen_speaker
    name: Kitchen
show_player_search: true
auto_add_playing_entities: true
auto_add_exclude:
  - media_player.*_tv
  - media_player.bedroom_frame
  - "*soundbar*"
```

### Volume Entity Configuration

You can use a separate `volume_entity` for volume display and control. This can be a static entity or a template that resolves to an entity id (e.g., `media_player.*` or `remote.*`). If `sync_power` is enabled, the resolved volume entity will be powered on/off along with the main entity.

#### Follow Active Entity

You can also enable `follow_active_volume` to make the volume entity automatically follow the active playback entity. This is useful when you want volume controls to always target the entity that is currently playing, regardless of which chip is selected.

**Note**: When `follow_active_volume` is enabled, the sync power toggle will be automatically hidden in the config editor since it's not applicable in this mode.

```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_apple_tv
    name: Living Room
    follow_active_volume: true
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
    follow_active_volume: true
```

#### Basic Example
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_apple_tv
    name: Living Room
    volume_entity: remote.living_room_apple_tv
    sync_power: true
```

#### Template Example
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.office_homepod
    name: Office
    volume_entity: |
      {% if is_state('input_boolean.tv_volume','on') %}
        remote.soundbar
      {% else %}
        media_player.office_homepod
      {% endif %}
    sync_power: true
```

### Hidden Controls Configuration

You can hide specific media player controls on a per-entity basis using the `hidden_controls` option. This is useful when you want to simplify the interface for certain entities or hide controls that aren't needed. **This field also supports templates (Jinja2 and JavaScript) for dynamic control visibility.**

**Important**: The entity must still support the control for it to be visible in the first place. Hidden controls only hide controls that would normally be displayed based on the entity's capabilities.

#### Available Control Names
- `previous` - Previous Track button
- `play_pause` - Play/Pause button  
- `stop` - Stop button
- `next` - Next Track button
- `skip_back` - Skip back 15s button (shown when playing podcasts or audiobooks)
- `skip_forward` - Skip forward 15s button (shown when playing podcasts or audiobooks)
- `shuffle` - Shuffle button
- `repeat` - Repeat button
- `favorite` - Favorite button (requires Music Assistant entity)
- `power` - Power on/off button

#### Example Configuration
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_apple_tv
    name: Living Room
    hidden_controls:
      - favorite
      - shuffle
      - repeat
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
    hidden_controls:
      - power
```

In this example:
- The Living Room entity will hide the favorite, shuffle, and repeat buttons
- The Kitchen entity will hide only the power button

#### Template Example
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
    hidden_controls: >
      [[[
        if (states['sensor.timers_going'] && parseInt(states['sensor.timers_going'].state) > 0) {
          // Hide unnecessary controls while a timer is active
          return ['stop', 'shuffle', 'repeat', 'favorite', 'power'];
        }
        // Show all controls otherwise
        return [];
      ]]]
```
- All other controls will remain visible (if supported by the entity)

### Hidden Remote Buttons Configuration

You can hide specific remote control buttons on a per-entity basis using the `hidden_remote_buttons` option. This is useful when you want to simplify the interface for certain entities or hide buttons that aren't needed. **This field also supports templates (Jinja2 and JavaScript) for dynamic control visibility.**

#### Available Control Names
- `up` - Up directional button
- `down` - Down directional button
- `left` - Left directional button
- `right` - Right directional button
- `select` - Center select/ok button
- `back` - Back/return button
- `home` - Home button
- `menu` - Menu button
- `power` - Power button

#### Example Configuration
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_apple_tv
    name: Living Room
    hidden_remote_buttons:
      - power
      - menu
```

### Remote Platform & Command Mapping

YAMP provides built-in integration with Home Assistant `remote` entities for directional navigation (D-pad), selection, menu, home, and back controls.

#### Automatic Android TV Remote Mapping
When controlling an Android TV device (e.g. `androidtv_remote` platform), YAMP automatically translates standard directional commands into the appropriate DPAD keycodes (`DPAD_UP`, `DPAD_DOWN`, `DPAD_LEFT`, `DPAD_RIGHT`, `DPAD_CENTER`, `BACK`, `HOME`, `MENU`) without requiring manual command mapping.

#### Custom Platform & Command Overrides
If your remote device requires custom keycodes or integration-specific command names, you can specify `remote_platform` or define `remote_commands` mappings (per-entity or at card level):

```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_tv
    remote_entity: remote.living_room_tv
    remote_platform: androidtv_remote
    remote_commands:
      up: DPAD_UP
      down: DPAD_DOWN
      select: DPAD_CENTER
      menu: KEY_MENU
```

Both `remote_platform` and `remote_commands` [support templates](#template-support) (Jinja2 and JavaScript).

### Hidden Menu Options Configuration

You can hide specific options from the options sheet menu globally at the card level or on a per-entity basis using the `hidden_menu_options` (or `hide_menu_options`) option.

#### Available Menu Option Names
- `more_info` - More info entity dialog
- `search` - Music search sheet
- `source` - Input source selector
- `sound_mode` - Sound mode selector
- `announce` - Spoken TTS announcement sheet
- `transfer_queue` - Transfer queue sheet
- `group_players` - Group players sheet
- `remote_controls` - Remote control sheet
- `lyrics` - Lyrics sheet toggle
- `full_screen` - Full screen toggle
- *Custom actions* - Can also be hidden by matching their `id`, `name`, or `action` key.

#### Example Configuration
```yaml
type: custom:yet-another-media-player
# Card-level defaults for all entities
hidden_menu_options:
  - full_screen
entities:
  - entity_id: media_player.living_room
    name: Living Room
    # Per-entity override
    hidden_menu_options:
      - remote_controls
      - lyrics
  - entity_id: media_player.kitchen
    name: Kitchen
```

# Behavior

<a id="lock-screen--media-session-controls"></a>
## Lock Screen & Media Session Controls (Experimental)

> Control playback and view live metadata directly from your phone's lock screen.

> [!NOTE]
> Lock screen controls and Media Session integration are currently experimental. Background playback persistence and browser media key handling may vary by device and operating system.

When enabled (`lock_screen_controls: true`), YAMP connects to your phone or computer's native media controls (iOS Lock Screen, Control Center, Dynamic Island, Android notifications, and desktop media keys) so you can pause, skip, and see what's playing without opening Home Assistant.

### What It Does

- **Lock Screen & Notification Controls**: Play, pause, skip tracks, and scrub through the timeline right from your lock screen or notification shade.
- **Track Info & Artwork**: Shows the current title, artist, album, and artwork on your device.
- **Automatic Switching**: If you have multiple YAMP cards or speakers, whichever one is actively playing automatically takes over the lock screen.

---

### Things to Know & Device Limitations

Because Home Assistant cards run in a browser/app webview rather than as a native music player, there are a few platform quirks to keep in mind (especially on iOS):

- **How it stays active (Silent Audio)**: Mobile operating systems will only show lock screen controls if audio is actively playing. To keep the controls alive when your phone is locked or the app is backgrounded, YAMP runs a completely silent background audio loop. It uses virtually zero CPU and won't make any sound.
- **Starting playback outside the card (Voice / Automations)**: Phones won't let web pages start background audio without a screen tap. If you start music from within YAMP (tapping Play, Next, or a playlist item), controls appear immediately. If music starts playing from an external automation, Alexa/Google voice command, or another device, just tap anywhere on the dashboard once to unlock the audio and bring up the lock screen controls.
- **iOS background limits**: Apple is aggressive about putting background apps to sleep. If Home Assistant has been in the background for an extended period or your phone needs memory, iOS will eventually freeze the app and the lock screen controls will drop off until you reopen Home Assistant.
- **Other audio apps (Audio Focus)**: If you play audio from Spotify, YouTube, or take a phone call on your phone, your phone will hand control over to that app. YAMP steps aside so it doesn't fight for audio, and reconnects once you return to Home Assistant or start a new track.

---

### Example Configuration

```yaml
type: custom:yet-another-media-player
lock_screen_controls: true
entities:
  - media_player.living_room_speaker
```

`lock_screen_controls` also [supports templates](#template-support) (Jinja2 and JavaScript). For example, enable controls only on mobile devices:

```yaml
# Enable only on mobile phones / tablets
lock_screen_controls: "{{ is_mobile }}"

# Or with JavaScript:
# lock_screen_controls: "[[[ return is_mobile; ]]]"
```

You can also add an action chip (or assign a card gesture) to toggle lock screen controls on or off on the fly:

```yaml
type: custom:yet-another-media-player
lock_screen_controls: true
entities:
  - media_player.living_room_speaker
actions:
  - name: Lock Screen
    icon: mdi:cellphone-lock
    action: toggle_lock_screen_controls
```

---

## Full Screen Overlay
> Display the card as an in-window overlay covering the entire dashboard.

When enabled (`full_screen: true`), YAMP expands to an in-window full-screen overlay with a high z-index that covers the entire dashboard and fills the screen. Even if `always_collapsed` or a fixed `card_height` is configured, the card seamlessly expands to its full view to take advantage of the entire display.

### Exiting Full Screen
You can exit full screen mode at any time using any of the following methods:
- Pressing the **Escape** key (`Esc`) on your keyboard (any open sheets like search or options will close first).
- Selecting **Exit Full Screen** from the entity options menu (`...` / hamburger).
- Tapping a custom action chip or gesture assigned to the `full_screen` or `toggle_full_screen` action.

### Configuration
```yaml
type: custom:yet-another-media-player
full_screen: false # Set to true or use a template
entities:
  - media_player.living_room_speaker
```

`full_screen` also [supports templates](#template-support) (Jinja2 and JavaScript). For example, turn on full screen when a Home Assistant input boolean is enabled:

```yaml
full_screen: "{{ is_state('input_boolean.theater_mode', 'on') }}"
```

### Action Chip & Menu Shortcuts
Add a custom action button to toggle full screen on demand:

```yaml
actions:
  - name: Full Screen
    icon: mdi:fullscreen
    action: toggle_full_screen
```

---

## Idle & Chips
> Choose when the card goes idle and how entity chips behave.

- **Idle Timeout**: Time in milliseconds before the card enters idle mode. Set to 0 to disable idle behavior.
- **Dim Chips on Idle**: When enabled, entity and action chips will dim when the media player is idle.
- **Show Chip Row**: "Auto" hides the chip row when only one entity is configured. "In Menu" moves the chips into the menu overlay. "In Menu on Idle" shows chips inline when active but moves them to the menu when idle.

## Interactions & Search
> Fine-tune how entities are pinned and how many results show at once.

- **Hold to Pin**: Long press on entity chips instead of short press to pin them, preventing auto-switching during playback.
- **Pin Search Headers**: Enable this to pin the header of search and grouping sheets. This keeps the "Back" and "Close" buttons always accessible while you scroll through long lists of results or players.
- **Disable Search Autofocus**: Keep the search box from stealing focus so on-screen keyboards stay hidden.
- **Keep Filters on Search**: Enable this to search within the current active filter (Favorites, Recently Played, etc) instead of clearing it.
- **Hide Search Headers on Idle**: Use with `idle_screen: search` and `search_view: card` to create a nice landing page. 

### Search
Initiate a search using the hamburger menu and selecting `search`. Press Enter or click the `search` button after inputing your search query. To exit, click `cancel` or Esc on your keyboard. 
- **Favorites Filter**: Toggle the favorites button to show only favorited tracks
- **Recently Played Filter**: Toggle the recently played button to show your most recently played items. When enabled, results are fetched from Music Assistant ordered by most recently played. Only items that are part of your library will appear. You can still use the media-type chips to narrow the list. Submitting a new search query will start a normal search and turn off filters.
- **Next Up Filter**: Toggle the next up button to show the upcoming track in your queue. 
  - Install mass_queue to see and manage the entire upcoming queue! See documentation for Music Assistant Queue Actions below. 
- **Enqueue Actions**: Click the 3-dot menu (`dots-vertical`) on any search result to access four enqueue strategies:
  - **Replace**: Clears the current queue and plays the selection immediately.
  - **Next**: Adds the selection to the queue immediately after the currently playing track.
  - **Replace Next**: Replaces all upcoming items in the queue with the selection, starting after the current track.
  - **Add to Queue**: Adds the selection to the very end of the queue.
### Media Title Options

You can click or tap the **current media title** in the card to reveal quick actions for the playing track:
- **Add to Playlist**: Quick-add the current song to any editable Music Assistant playlist. (Requires [mass_queue](#optional-music-assistant-queue-actions-mass_queue))
- **Play Similar Songs**: Populates a full dynamic queue of similar songs based on the current track. On Music Assistant, it replaces the upcoming queue in the background (`replace_next` + `radio_mode`) without restarting or interrupting the currently playing song. When Music Assistant is not the active playback entity, it falls back to standard Radio Mode playback.

- **Bonus Tip**: You can also click or tap the **artist name** on a currently playing track to initiate a search for that artist!
![preview Image Search](preview/search.png)

### Search Results Limit Configuration

You can configure the maximum number of search results to display using the `search_results_limit` option. This value is applied to each media category (e.g., artists, albums, tracks, playlists) that Music Assistant returns before the results are flattened together, so the total count in the UI can exceed the configured limit when multiple categories are shown. Setting the limit to `0` tells the card not to constrain the request; Music Assistant will still apply its own default caps, so the results are not truly unlimited.

#### Configuration Options
- **Default**: 20 results
- **Range**: 0-1000 results
- **Music Assistant default**: Set to `0` to defer to Music Assistant’s built-in limits (not unlimited)
- **Note**: Higher limits may increase load time and memory usage when rendering large result sets. Additionally, streaming providers may enforce rate limits on concurrent API requests if this is set too high.
- **Scope**: Global setting that applies to all entities and search types

#### Example Configuration
```yaml
type: custom:yet-another-media-player-alpha
search_results_limit: 50
entities:
  - entity_id: media_player.living_room_apple_tv
    name: Living Room
  - entity_id: media_player.kitchen_homepod
    name: Kitchen
```

### Result Sorting Configuration

Use the `search_results_sort` option to change how results are ordered. Sorting is handled server-side by Music Assistant using the `order_by` parameter on `get_library` calls. The default behavior keeps the original order returned by the music service. Available values are:

- `default` (source order)
- `name` / `name_desc`
- `sort_name` / `sort_name_desc`
- `timestamp_added` / `timestamp_added_desc`
- `last_played` / `last_played_desc`
- `play_count` / `play_count_desc`
- `year` / `year_desc`
- `position` / `position_desc`
- `artist_name` / `artist_name_desc`
- `random`
- `random_play_count` (random + least played)

#### Example Configuration
```yaml
type: custom:yet-another-media-player-alpha
search_results_sort: timestamp_added_desc
entities:
  - entity_id: media_player.office_homepod
    name: Office
```

### Optional: Music Assistant Queue Actions (mass_queue)

For enhanced queue controls in the Search sheet (e.g., viewing and reordering the upcoming queue, moving items up/down/next, and removing items), you can optionally install the community integration that adds Music Assistant queue services. This greatly enhances the functionality of the card.

- Integration: `mass_queue` — Actions to control player queues for Music Assistant
- Install via HACS or manual install as described in the integration’s README
- Repository link: [droans/mass_queue](https://github.com/droans/mass_queue)

Once installed and configured, YAMP will automatically detect the integration and enable:
- Fetching the upcoming queue with `mass_queue.get_queue_items` (the existing ```search_results_limit``` will be used for this)
- **Accurate Album Tracklists**: Fetching complete, sequentially ordered album tracklists via `mass_queue.get_album_tracks` when clicking the album name in Now Playing or browsing an album from search results. While YAMP includes fallbacks for browsing without `mass_queue`, installing `mass_queue` guarantees the most complete and accurate tracklists.
- Browsing playlist tracks
- Queue item reordering: move up, move down, move next
- Queue item removal
- **Podcast & Audiobook Skip Controls (`mass_queue.skip`)**: When listening to a podcast or audiobook, YAMP automatically shows 15-second skip back and skip forward buttons in the playback controls row (using `mass_queue.skip` on Music Assistant entities, with relative `media_seek` fallback when supported).

These features are optional. Without the integration, YAMP will fall back to Home Assistant's built-in `browse_media` or search-based navigation, though album tracklists may be less comprehensive or ordered differently.

#### Queue Drag-and-Drop Reordering

When the `mass_queue` integration is active and you are viewing the upcoming queue list, you can drag and drop items to reorder them. 

* **How it works (Optimized Paths)**: Home Assistant's underlying Music Assistant queue actions only allow moving items by one slot at a time (via `move_up` and `move_down`) or placing them immediately next in line (via `move_next`). To minimize server load and decrease latency, YAMP automatically calculates the most efficient route:
  - If direct shifting up/down takes fewer calls, it triggers those sequentially.
  - If placing the item at the "next" position (index 0) and then shifting it down takes fewer calls overall, it will perform a single `move_next` followed by sequential `move_down` calls.
* **Latency Warning**: Even with this optimization, if you drag a track across a long queue, the card will execute multiple sequential calls in the background. If you immediately attempt to play the next track or perform another action right after a long drag, the server queue might not have fully caught up yet. Please allow a brief moment for the sequential updates to complete when making large drag displacements.

### Synced Lyrics (Music Assistant & LRCLIB)

Experience synchronized, real-time lyrics directly within the card. YAMP supports fetching lyrics from **Music Assistant** and **LRCLIB**.

- **Requirement**: Using Music Assistant as a source (e.g., `mass` or `mass_lrclib`) requires the [mass_queue](https://github.com/droans/mass_queue) integration to be installed and enabled. LRCLIB sources work universally for any media player with artist/title metadata.
- **How to Use**: When playing a track, open the hamburger menu and select **Show Lyrics** (or **Hide Lyrics**). 
- **Configuration Options**:
  - `always_show_lyrics`: Enable this to have the lyrics overlay open automatically whenever the page is loaded or refreshed and media is playing.
  - `lyrics_source`: 
    - `mass_lrclib`: (Default) Attempts to fetch from Music Assistant first, with a cloud fallback to LRCLIB.
    - `mass`: Only fetch from Music Assistant (requires `mass_queue`).
    - `lrclib`: Only fetch from LRCLIB (universal; no extra integration required).
    - `lrclib_mass`: Attempts to fetch from LRCLIB first, with a fallback to Music Assistant.
  - `lyrics_mode`: 
    - `default`: Full synchronized experience with auto-scrolling and highlighting the current line.
    - `scroll`: Synchronized auto-scrolling without line highlighting.
    - `text`: Displays the full lyrics as plain text. No auto-scrolling or highlighting.
  - `lyrics_pre_roll`: Fine-tune the highlighting sync. A value of `1.5` will highlight the line 1.5 seconds before the vocal starts, while `-0.5` will delay it.
  - `lrclib_url`: Custom LRCLIB API base URL for self-hosted instances (e.g. `http://10.0.0.50:3300` or `http://10.0.0.50:3300/api`). Defaults to `https://lrclib.net`. Note: The server must be reachable by your browser; dashboards served over HTTPS require HTTPS API endpoints or secure reverse proxies to satisfy browser mixed-content policies.
  - **Radio Playback**: During internet radio playback, station names populated in the album metadata and stream durations are automatically omitted from LRCLIB lookups, allowing accurate lyrics matching.
  - `background_fade`: Adjust the overlay background fade opacity percentage (`0` to `100`, default `75`). Controls lyrics and menu overlays. Supports templates for dynamic transparency based on player state or theme (legacy alias: `lyrics_background_fade`).
- **Toggle Action**: You can assign the `toggle_lyrics` action to a chip or gesture to quickly show/hide the lyrics without opening the menu.
- **Constraints**: The lyrics viewer is automatically disabled when the card is in `always_collapsed` mode (`mini` or `tiny`) to maintain layout performance.

### Add to Playlist (mass_queue)

You can add tracks to your Music Assistant playlists directly from the search results.

- **Requirement**: This feature requires the [mass_queue](https://github.com/droans/mass_queue) integration to be installed.
- **Smart Filtering**: The card automatically fetches your library and filters the list to show **only editable playlists**, ensuring you only see those you can actually modify.
- **How to Use**: Click the 3-dot menu on any track in the search results and select **Add to Playlist**. You will be prompted to select a destination playlist.

### Dedicated Search Mode

Set `card_type: search` to turn YAMP into a standalone permanent search interface for your dashboard. If you want search side-by-side with your primary player, **[Dual Pane Mode](#dual-pane-mode)** (`dual_pane: search`) is the preferred approach.

![Dedicated search preview](preview/dedicated_search_preview.png)

**Use-Cases:**
- **Dedicated Search Page**: Create a full-page dashboard view solely for browsing your Music Assistant library.
- **Sidebar Search**: Place a standalone search card in a dashboard sidebar to keep Music Assistant browsing always available.

**Dedicated Mode Behavior:**
- **Permanent View**: The search interface is always visible and cannot be dismissed.
- **Persistent Controls**: The bottom playback/volume bar respects the `hide_menu_player` setting, allowing for browse only or browse and control experiences.

### Dedicated Players Mode

Set `template: players` (or `template: group_players` / `template: dedicated_grouping`), or `card_type: players` (or `card_type: group_players`) to lock YAMP to the Players menu. Can also be paired side-by-side with your primary player via [Dual Pane Mode](#dual-pane-mode) (`dual_pane: group_players`).

**Dedicated Mode Behavior:**
- **Permanent View**: The Players menu is always visible as the primary view.
- **Auto-Sync**: Quickly join or unjoin players, transfer queues, and adjust individual volumes from a single, persistent screen.
- **Live Search**: By default, the dedicated players view includes the search bar at the top to find and add unconfigured players on the fly (set `show_player_search: false` to disable).

### Dedicated Up Next Mode

Set `card_type: up_next` to turn YAMP into a permanent upcoming tracks queue card. Can also be paired side-by-side with your primary player using [Dual Pane Mode](#dual-pane-mode) (`dual_pane: up_next`).

### Dedicated Remote Control Mode

Set `card_type: remote_control` to lock YAMP to the remote control pad. Can also be paired side-by-side with your primary player using [Dual Pane Mode](#dual-pane-mode) (`dual_pane: remote_control`).

### Tiny Mode (card_type: tiny)

Set `card_type: tiny` (or `always_collapsed: tiny`, or `template: tiny`) to transform YAMP into an ultra-compact single-row player bar. Perfect for dense dashboards, top/bottom navigation bars, header rows, or secondary companion cards.

```yaml
type: custom:yet-another-media-player
card_type: tiny
entities:
  - media_player.living_room_speaker
  - media_player.kitchen_speaker
```

**Single-Row Layout & Features:**
- **Compact Horizontal Bar**: Features rounded-square album artwork (or music note placeholder), track title, and **artist name** (or album) subtitle in an ultra-compact single row.
- **Quick Controls**: Circular play/pause (respects `swap_pause_for_stop` when modern layout is configured) and next track buttons (`mdi:skip-next`), honoring your `hidden_controls` configuration.
- **Press-and-Hold Horizontal Volume Slider**: Press and hold anywhere on the card to reveal a sleek horizontal volume overlay. Slide left or right across the card to adjust volume smoothly, releasing when done.
- **Integrated Progress Bar**: A sleek progress bar rendered along the bottom edge during active playback when track duration is available.
- **Theme & Artwork Fade**: Fully inherits your card styling, including Home Assistant themes (`match_theme`), card background, custom font colors (`font_color`), and blurred artwork fade (`--yamp-background-fade`).
- **Minimal No-Menu Design**: Intentionally omits sheet menus, hamburger icons, and full-screen menu overlays to keep the interface fast and distraction-free.

**Multi-Entity Player Switching & Auto-Dismiss Chip Overlay:**
- When multiple entities are configured (`entities > 1`), a dedicated player switch button (`mdi:speaker-multiple`) appears alongside playback controls. Tapping either the album artwork or the track title/artist details also toggles the player chip overlay.
- **Horizontal Chip Row Overlay**: Opens a floating horizontal chip row across the card displaying all configured media player entities.
- **Auto-Dismiss on Selection**: Tapping any player chip immediately switches active playback to that player and **automatically dismisses the overlay**.
- **Quick Dismiss**: The overlay can also be dismissed at any time by tapping the close button (`mdi:close`), pressing the **Escape** key (`Esc`), or clicking anywhere outside the card.
- When only a single entity is configured (or if custom tap gestures are defined via `tap_action`), tapping the artwork or track details triggers standard tap actions instead.

### Dual Pane Mode

True Dual Pane mode embeds a synchronized secondary YAMP interface directly alongside your primary player in a unified, responsive side-by-side layout within a single card configuration. Rather than configuring two separate cards and writing custom scripts or helpers to synchronize player selection, True Dual Pane handles layout, state synchronization, and sizing automatically.

#### Quick Start

Add `dual_pane: <card_type>` to your card configuration:

```yaml
type: custom:yet-another-media-player
entities:
  - media_player.living_room_speaker
  - media_player.kitchen_speaker
  - media_player.patio_speaker
dual_pane: search
```

You can also use the boolean toggle syntax paired with `dual_pane_card_type`, and adjust the pane split with `dual_pane_main_width` (defaults to `50` for a 50/50 split; supports `20`–`80`):

```yaml
type: custom:yet-another-media-player
entities:
  - media_player.living_room_speaker
  - media_player.kitchen_speaker
dual_pane: true
dual_pane_card_type: group_players
dual_pane_main_width: 75 # 75% main pane, 25% side pane
```

#### Object Configuration & Overrides

For complete control over the secondary pane's behavior, pass a configuration object to `dual_pane`. The secondary pane inherits all top-level settings from the primary card by default, but any key inside `dual_pane` acts as a direct override (you can also set `main_width` inside the object):

```yaml
type: custom:yet-another-media-player
entities:
  - media_player.living_room_speaker
  - media_player.kitchen_speaker
dual_pane:
  card_type: search
  main_width: 65
  search_view: list
  hide_menu_player: false
  show_chip_row: in_menu
```

#### Template Support

`dual_pane` also [supports templates](#template-support) (Jinja2 and JavaScript). Templates can return a card type string (such as `"search"`, `"group_players"`, `"up_next"`, `"remote_control"`, `"tiny"`, or `"default"`), `"none"` / `false` to disable the secondary pane, `true` (paired with `dual_pane_card_type`), or—in JavaScript templates—a full `dual_pane` override object:

```yaml
type: custom:yet-another-media-player
entities:
  - media_player.living_room_speaker
dual_pane: >
  {{ 'up_next' if is_playing else 'search' }}
```

#### Supported Secondary Card Types

The secondary pane supports all canonical YAMP `card_type` interfaces:

| Secondary `card_type` | Aliases / Equivalents | Description |
|-----------------------|-----------------------|-------------|
| `search` | `dedicated_search` | Dedicated search and Music Assistant library browsing interface |
| `group_players` | `players`, `player`, `grouping`, `dedicated_grouping` | Speaker grouping, volume sliders, queue transfer, and player discovery |
| `up_next` | `queue`, `transfer_queue`, `dedicated_transfer_queue` | Upcoming tracks queue sheet with drag-and-drop reordering |
| `remote_control` | `remote`, `remote_controls` | Media and TV directional pad and remote control buttons |
| `tiny` | `tiny_player` | Ultra-compact single-row player bar |
| `default` | `standard` | Full secondary player interface |

#### How True Dual Pane Works Automatically

- **Equal Height & Configurable Width Grid**: Panes render inside a single unified card shell (`ha-card.yamp-dual-pane-shell`) using a side-by-side CSS Grid (`minmax(0, var(--yamp-dual-pane-primary-fr, 50fr)) minmax(0, var(--yamp-dual-pane-secondary-fr, 50fr))`, defaulting to 50/50 and configurable from 20% to 80% via `dual_pane_main_width`) separated by a subtle hairline divider. The secondary pane automatically expands or contracts to match the height of your primary player, and overlay secondary panes (`search`, `group_players`, `up_next`, `remote_control`) render an ambient blurred artwork backdrop by default (`blurred_artwork: true`, `extend_artwork: true`) that harmonizes with the primary player.
- **Shared Active Player & Session State**: Switching the active entity on either the primary or secondary pane instantly updates both panes. Pinned entities, dynamic session players, and auto-discovered playing entities are automatically shared without requiring helper entities or `sync_selected_entity` actions.
- **Cross-Pane Deduplication**: When both panes share the same entity list (the default), YAMP automatically eliminates duplicate UI elements across panes:
  - **Menu & Quick Bar**: Companion pane views (`search`, `group_players`, `remote_control`) are automatically hidden from the other pane's options menu and Quick Bar.
  - **Chip Row & Action Chips**: The secondary pane hides duplicate player chip rows (`show_chip_row: hidden`) and omits inherited custom `actions`. When the secondary pane is `group_players` (Players), the primary pane also hides its redundant player chip row (unless `show_chip_row: always` is explicitly set) and displays the active player name in the bottom dynamic label.
  - **Persistent Mini-Player Bar**: Embedded overlay panes (`search`, `group_players`, `up_next`, `remote_control`) hide `hide_menu_player: true` by default; if an overlay card is used as the primary pane alongside a `default` or `tiny` secondary pane, the primary pane also suppresses its duplicate mini-player bar unless `hide_menu_player` is explicitly configured.
  - **Search & Controls**: The Modern layout's quick-search magnifying glass button is hidden on the player pane when paired with a `search` pane; the `Next Up` filter button in Search is hidden when paired with an `up_next` pane; and `card_layout` defaults to `standard` on the secondary pane.
  - **Overlays & Idle Behavior**: Secondary panes disable duplicate `show_volume_overlay`, `always_show_lyrics`, `disable_autofocus` (for overlay modes), and `idle_screen` triggers, and the primary pane skips redundant `idle_screen` overlays already displayed by the companion pane.
  - All deduplication defaults can be explicitly overridden inside the `dual_pane` configuration object, and entity-isolated configurations (`dual_pane: { entities: [...] }`) keep both panes independent.
- **Dashboard Sections & 24-Column Sizing**: When added to modern Home Assistant Sections or Grid dashboards, YAMP's `getGridOptions()` automatically reports double the standard column footprint (`columns: 24`), seamlessly spanning two standard grid sections.
- **Responsive Narrow-Viewport Stacking**: Built using CSS Container Queries (`@container yamp-dual-pane (max-width: 460px)`). If the card is rendered in a narrow column or viewed on a phone below 460px container width, the layout automatically switches from side-by-side columns to a stacked column, with the secondary pane positioned neatly below the primary card.
- **Entity Isolation (Optional)**: If you want the secondary pane to control a completely different entity or set of players independently from the primary pane, provide an explicit `entities` array within the `dual_pane` configuration object (e.g., `dual_pane: { card_type: search, entities: [media_player.patio] }`).

#### Styling & CSS Customization

You can customize the gap between panes or the minimum stacked height using CSS variables:

| CSS Variable | Default | Description |
|--------------|---------|-------------|
| `--yamp-dual-pane-gap` | `0px` | Gap spacing between the primary and secondary panes |
| `--yamp-dual-pane-divider` | `color-mix(in srgb, var(--yamp-overlay-divider, rgba(255, 255, 255, 0.14)) 75%, transparent)` | Hairline divider color between the primary and secondary panes |
| `--yamp-dual-pane-stacked-min-height` | `280px` | Minimum height of the secondary pane when stacked in narrow viewports (&le; 460px) |
| `--yamp-dual-pane-primary-fr` | `50fr` | Primary pane grid track weight (automatically set by `dual_pane_main_width`) |
| `--yamp-dual-pane-secondary-fr` | `50fr` | Secondary pane grid track weight (automatically set by `100 - dual_pane_main_width`) |

# Look and Feel

## Card Templates

YAMP supports predefined layout templates to quickly change the look and behavior of the card without writing extensive YAML. You can apply a template and then fine-tune any configuration option from there to meet your needs. 

To use a template, configure the `template` key at the root of the card:
```yaml
type: custom:yet-another-media-player
template: large_modern
entities:
  - media_player.living_room
```

### Available Templates

- **`custom`** (Default): Your original, fully customized configuration. No template values are applied, and the card respects all manual overrides.
- **`large_modern`**: A slightly larger modern design featuring a cover artwork background, modern player control layout, adaptive control sizing, and dynamic card height.
- **`crisp_clean`**: A clean, minimalist layout with scaled-contain artwork, modern player controls, center-aligned track details, and stepper volume controls.
- **`minimal_mini`**: A compact mini card with no visible artwork, stepper volume control, and clean text alignment.
- **`normal_mini`**: The standard compact mini player card with a blurred background artwork effect.
- **`tiny`** (or **`tiny_player`**): An ultra-compact single-row player bar featuring artwork, track title, artist name subtitle, circular controls, bottom progress bar, and an auto-dismissing multi-entity chip overlay (sets `card_type: tiny`, `always_collapsed: tiny`, `blurred_artwork: true`, `progress_bar_height: 2`).
- **`dedicated_search`**: A standalone search and library browsing card without the main media player interface (forces `card_type: search`).
- **`dedicated_grouping`** (or **`players`**, **`group_players`**): A standalone player grouping card (forces `card_type: group_players`).
- **`quick_and_easy`**: Designed for high accessibility and fast control, featuring a persistent entity chip row, volume overlays, and always-active quick grouping mode.
- **`huge_yamp`**: Maximized controls, large text, and a massive progress bar designed for across-the-room viewing.
- **`landscape`** (or **`land_ho`** — *"Land Ho!"*): Wide two-column landscape layout best suited for larger displays (wall tablets, desktops, and panel/full-screen views), featuring an extended blurred backdrop, modern controls, timestamps, and adaptive `details` text (`card_layout: landscape`, `control_layout: modern`, `extend_artwork: true`, `adaptive_text_targets: [details]`, `display_timestamps: true`, `disable_mass_queue: false`).
- **`i_challenge_you_to`** (or **`dual_pane`** — *"I Challenge You To..."*): Dual-pane layout pairing a modern player with a side-by-side Music Assistant search card, scaled-contain artwork, centered details, and card progress bar (`dual_pane: search`, `control_layout: modern`, `alternate_progress_bar: true`, `artwork_object_fit: scaled-contain`, `extend_artwork: true`, `details_alignment: center`, `show_chip_row: in_menu`, `search_view: card`, `search_card_columns: 4`, `card_height: 500`, `match_theme: true`, `disable_mass_queue: false`).

---

## Theme & Layout
> Match dashboard styling and control the overall footprint.

- **Match Theme**: Updates card accent colors to match your Home Assistant theme.
- **Appearance**: Force the card into `light` or `dark` mode, or use `automatic` to follow your system or Home Assistant theme preferences.
- **Display Timestamps**: Display timestamps on the progress bar.
- **Alternate Progress Bar**: Uses the collapsed progress bar when expanded.
- **Card Height**: Override the card height (in px); leave unset to use the default layout. 

# Template Support

YAMP provides powerful template support for many configuration options, allowing you to create a dynamic interface that adapts to your needs.

## Template Syntaxes

YAMP supports two distinct template engines:

1. **Jinja2 (Server-Side)**: Standard Home Assistant templating using `{{ ... }}` or `{% ... %}`. This is evaluated on your Home Assistant backend. It requires an active WebSocket connection and has access to the full Home Assistant state machine.
2. **JavaScript (Client-Side)**: Evaluated directly in your browser without contacting the backend. Wrap your JS expressions in triple brackets `[[[ ... ]]]`. This is extremely fast and works on restricted devices (like older iPads) where backend WebSocket template subscriptions might be blocked. 

*Note: Both syntaxes have access to the same card-specific variables below.*

## Supported Options

The following configuration keys support templates:

- **`card_height`**: Dynamically adjust the total height of the card.
- **`background_fade`**: Dynamically control the overlay background opacity percentage (0-100%) across lyrics and menu overlays (legacy alias: `lyrics_background_fade`).
- **`idle_image`**: Change the background image shown when the player is idle.
- **`background_image`**: Set a persistent card background image URL, gradient, or color.
- **`font_color`**: Dynamically control text and icon color across the card.
- **`navigation_path`**: Create dynamic navigation URLs (e.g., search IMDb or Genius).
- **`volume_entity`**: Dynamically select which entity controls volume for a specific player.
- **`music_assistant_entity`**: Dynamically select the companion Music Assistant entity.
- **`music_assistant_username`**: Dynamically resolve the Music Assistant username passed to search, library, queue, and playback actions for multi-user provider filtering.
- **`disable_auto_select`**: Conditionally prevent an entity from auto-selecting or waking from idle when playback starts (e.g., based on active source or device state).
- **`remote_entity`**: Dynamically select which remote entity to use for remote controls.
- **`remote_platform`**: Dynamically determine or override the remote platform (e.g. `"androidtv_remote"`).
- **`remote_commands`**: Dynamically provide custom command mappings or JSON string for remote actions.
- **`always_collapsed`**: Dynamically determine card collapsed display mode: `"standard"`, `"mini"`, or `"tiny"`. Backwards compatible with legacy booleans (`false` &rarr; `"standard"`, `true` &rarr; `"mini"`).
- **`lock_screen_controls`**: Dynamically enable or disable lock screen controls.
- **`full_screen`**: Dynamically toggle full-screen dashboard overlay mode.
- **`control_layout`**: Dynamically select the control layout style (`classic` or `modern`).
- **`card_layout`**: Dynamically select the card layout (`standard` or `landscape`).
- **`show_chip_row`**: Dynamically control chip row visibility mode (`auto`, `always`, `in_menu`, or `in_menu_on_idle`).
- **`dual_pane`**: Dynamically enable, disable, or switch the secondary dual-pane card type (`search`, `group_players`, `up_next`, `remote_control`, `tiny`, `default`, `none`/`false`, or an override object in JS templates).
- **`in_menu`**: Dynamically determine where an action is placed (`true`, `false`, or `hidden`).
- **`lrclib_url`**: Dynamically resolve the LRCLIB lyrics API base URL.
- **`image_url` / `missing_art_url`**: (Inside `media_artwork_overrides`) Dynamically determine artwork.

## Available Variables

All templates have access to standard Home Assistant template functions (`states()`, `is_state()`, etc.) plus the following card-specific variables:

| Variable | Type | Description |
| :--- | :--- | :--- |
| `current` | `string` | The Entity ID of the currently selected media player chip. |
| `is_idle` | `boolean` | `true` if the card is currently in idle mode. |
| `is_playing` | `boolean` | `true` if the selected entity is actively playing. |
| `is_search` | `boolean` | `true` if the search overlay is open. |
| `is_lyrics` | `boolean` | `true` if the lyrics view is active. |
| `is_any_menu_open` | `boolean` | `true` if search, grouping, or options menus are open. |
| `is_grouping` | `boolean` | `true` if the Players menu is open (alias for `is_players`). |
| `is_players` | `boolean` | `true` if the Players menu is open (`is_group_players` is also supported as an alias). |
| `is_group_players` | `boolean` | `true` if the Players menu is open (alias for `is_players`). |
| `is_source` | `boolean` | `true` if the source selection list is open. |
| `is_sound_mode` | `boolean` | `true` if the sound mode selection sheet is open. |
| `is_announce` | `boolean` | `true` if the TTS announcement sheet is open. |
| `is_options` | `boolean` | `true` if the entity options menu is open. |
| `is_transfer_queue` | `boolean` | `true` if the Players menu is open (legacy alias). |
| `is_full_screen` | `boolean` | `true` if the card is currently in full-screen overlay mode (`is_fullscreen` is also supported as an alias). |
| `is_dark_mode` | `boolean` | `true` if Home Assistant is currently in dark mode. |
| `is_mobile` | `boolean` | `true` if the user is on a mobile device or mobile viewport (width &le; 768px). |
| `is_music_assistant` | `boolean` | `true` if the active player is a Music Assistant entity. |
| `is_music` | `boolean` | `true` if `media_content_type` is `music`. |
| `is_kiosk` | `boolean` | `true` when the dashboard is running inside the [Kiosk Satellite](https://kiosksatellite.com/) Android app (`window.kioskSatellite`). |
| `kiosk_name` | `string` | The device name configured in Kiosk Satellite (e.g., `"Kitchen"`, `"Office"`), or `""` outside Kiosk Satellite. |

## Examples

### Dynamic Card Height
Adjust the card size based on what the user is doing.

**Jinja2 (Server-Side)**
```yaml
card_height: |
  {% if is_search %} 700
  {% elif is_idle %} 250
  {% else %} 450
  {% endif %}
```

**JavaScript (Client-Side)**
```yaml
card_height: |
  [[[
    if (is_search) return 700;
    if (is_idle) return 250;
    return 450;
  ]]]
```

### Search External Sites
Link to IMDb or Genius based on the currently playing track.

**Jinja2 (Server-Side)**
```yaml
actions:
  - name: IMDb
    icon: mdi:movie-search
    action: navigate
    navigation_path: 'https://www.imdb.com/find/?q={{ state_attr(current, "media_title") }}'
    navigation_new_tab: true
```

**JavaScript (Client-Side)**
```yaml
actions:
  - name: IMDb
    icon: mdi:movie-search
    action: navigate
    navigation_path: '[[[ "https://www.imdb.com/find/?q=" + encodeURIComponent(state_attr(current, "media_title")) ]]]'
    navigation_new_tab: true
```

### Dynamic Volume Control
Route volume controls to a soundbar only when it is powered on.

**Jinja2 (Server-Side)**
```yaml
entities:
  - entity_id: media_player.living_room_atv
    volume_entity: |
      {% if is_state('switch.soundbar_power', 'on') %}
        media_player.soundbar
      {% else %}
        media_player.living_room_atv
      {% endif %}
```

**JavaScript (Client-Side)**
```yaml
entities:
  - entity_id: media_player.living_room_atv
    volume_entity: |
      [[[
        if (is_state('switch.soundbar_power', 'on')) {
          return 'media_player.soundbar';
        }
        return 'media_player.living_room_atv';
      ]]]
```

### Theme & Dark Mode Adaptation
Switch background artwork, image, or font colors automatically based on Home Assistant's dark/light theme.

**Jinja2 (Server-Side)**
```yaml
background_image: |
  {% if is_dark_mode %}
    /local/image/night_media_card.png
  {% else %}
    /local/image/noon_media_card.png
  {% endif %}
font_color: |
  {% if is_dark_mode %} #ffffff {% else %} #222222 {% endif %}
```

**JavaScript (Client-Side)**
```yaml
background_image: |
  [[[
    return is_dark_mode
      ? "url('/local/image/night_media_card.png')"
      : "url('/local/image/noon_media_card.png')";
  ]]]
font_color: |
  [[[
    return is_dark_mode ? "#ffffff" : "#222222";
  ]]]
```

### Conditional Lock Screen Controls
Enable lock screen and system media controls dynamically (e.g., only on mobile devices or tablets).

**Jinja2 (Server-Side)**
```yaml
lock_screen_controls: "{{ is_mobile }}"
```

**JavaScript (Client-Side)**
```yaml
lock_screen_controls: "[[[ return is_mobile; ]]]"
```

### Conditional Full Screen Overlay
Trigger full-screen dashboard overlay mode based on entity states or conditions.

**Jinja2 (Server-Side)**
```yaml
full_screen: "{{ is_state('input_boolean.theater_mode', 'on') }}"
```

**JavaScript (Client-Side)**
```yaml
full_screen: "[[[ return is_state('input_boolean.theater_mode', 'on'); ]]]"
```

### Dynamic Collapsed Mode (Standard, Mini, Tiny)
Switch between standard full player, compact mini mode, and ultra-compact tiny player dynamically based on room presence, theater mode, or playback state.

**Jinja2 (Server-Side)**
```yaml
always_collapsed: |
  {% if is_state('input_boolean.theater_mode', 'on') %}
    tiny
  {% elif is_idle %}
    mini
  {% else %}
    standard
  {% endif %}
```

**JavaScript (Client-Side)**
```yaml
always_collapsed: |
  [[[
    if (is_state('input_boolean.theater_mode', 'on')) return 'tiny';
    if (is_idle) return 'mini';
    return 'standard';
  ]]]
```

### Kiosk Satellite Optimizations

When running inside the [Kiosk Satellite](https://kiosksatellite.com/) Android app on wall tablets and smart displays, YAMP automatically provides `is_kiosk` and `kiosk_name` in its template context, alongside native runtime integration enhancements:

- **Filter Dashboard Updates Compliance**: YAMP preserves Kiosk Satellite's *Filter dashboard updates* optimization by avoiding whole-state enumerations (`hass.states`), instead leveraging `hass.entities` registry to track and discover media players without generating unnecessary WebSocket bandwidth or render churn.
- **Display Power & Screensaver Pausing**: When the kiosk screen turns off or enters an opaque screensaver, YAMP automatically pauses playback progress timers and background scrubbers to conserve tablet CPU and battery.
- **Mobile Audio Loop Suppression**: YAMP automatically suppresses the silent background audio loop used by `lock_screen_controls` on mobile phones, preventing audio channel contention with Kiosk Satellite's native Sendspin or chime players.

## Controls & Typography
> Tune button sizing, entity labels, and adaptive text.

### Control Layouts
Use `control_layout` to swap between the legacy `classic` row and the new `modern` Home Assistant–style buttons. `classic` keeps every control in one evenly sized row. `modern` mirrors the more-info pop-out: shuffle → previous → play/pause → next → repeat stay inline with a larger center button, and moves the favorite and power buttons in the volume row. When `control_layout` is set to `modern`, you can also enable `swap_pause_for_stop` to replace the center pause button with a stop button.

![Modern Controls Preview](preview/modern_controls_preview.png)

### Adaptive Control Size
Some dashboards give the card a ton of horizontal space which previously resulted in big gaps between the playback controls. Set `adaptive_controls: true` to have each control button stretch and gain padding as space becomes available, producing larger and easier-to-press targets without impacting compact layouts.

### Adaptive Text Size
Enable adaptive text when you’d like titles, menu entries, or chips to scale with the space your dashboard gives the card. Smaller cards tighten the typography to avoid wrapping, while roomy layouts increase the font size for easier readability. You can either set `adaptive_text: true` to scale everything, or specify the exact sections via `adaptive_text_targets`:

```yaml
adaptive_text_targets:
  - details        # now playing title/artist
  - menu           # menu + search sheets
  - action_chips   # action chips on the card
  - lyrics         # lyrics font size
```

### Card Mod Examples

#### Increase font size for details row
Even if `adaptive_text_targets` is configured, the text still won't grow until the card goes over 300px. To adjust sizing for shorter cards, you can use this card-mod and adjust to your liking
```
card_mod:
  style: |
    .details {
      font-size: 2.4em !important;      # overall scaling
    }
    .details .title {
      font-size: 1.6em !important;      # optional: title only
    }
    .details .artist {
      font-size: 1.2em !important;      # optional: artist only
    }

#### Style lyrics view
You can customize the background and font sizes of the lyrics view using CSS variables. These can be applied at the card level via `card_mod`:
```yaml
card_mod:
  style: |
    ha-card {
      --yamp-lyrics-bg: #1a1a1a;
      --yamp-lyrics-mask: none;
      --yamp-lyrics-color: #ffffff;
      --yamp-lyrics-active-color: #ff9800;
      --yamp-lyrics-font-size: 1.4rem;
      --yamp-lyrics-active-font-size: 2rem;
    } 
```

## Collapsed & Idle States
> Control when the card collapses and which views show while idle.

- **Collapse on Idle**: Collapse the card when nothing is playing.
- **Always Collapsed**: Choose how the card displays when collapsed:
  - `standard`: Default full-featured media card with full controls, artwork, and menu sheets.
  - `mini`: Compact collapsed card with mini grid menus, progress bar, and optional artwork.
  - `tiny`: Ultra-compact single-row player bar with artwork, title, artist, circular buttons, and auto-dismissing multi-entity chip overlay.
  - *Backwards Compatibility*: Legacy boolean YAML values (`false` &rarr; `standard`, `true` &rarr; `mini`) and dynamic templates are fully supported.
- **Mini Menu & Sheet Behavior**:
  - `disable_mini_menu`: Applies in `mini` mode to revert the mini grid menu back to full-width lists (does not apply to `tiny` or `standard`).
  - `expand_on_search`: Applies in `mini` mode to temporarily expand the card when searching (`tiny` mode uses a dedicated single-row bar with no menu sheets).
  - `hide_menu_player`: Reclaims space by hiding persistent media controls inside bottom sheet menus in `standard` mode (disabled in `mini` or `tiny` mode).

### Expand on Search Example
When using `always_collapsed: mini` (or legacy `always_collapsed: true`), you can enable `expand_on_search: true` to temporarily expand the card to its normal size when the search interface is open:

```yaml
type: custom:yet-another-media-player
entities:
  - media_player.living_room_apple_tv
  - media_player.kitchen_homepod
actions:
  - icon: mdi:magnify
    menu_item: search
always_collapsed: mini
expand_on_search: true
```

### Idle Screen Search Mode
Prefer jumping straight into browsing? Set `idle_screen` to one of the search shortcuts to skip the idle artwork splash automatically:

- `idle_screen: search` opens the standard search view
- `idle_screen: search-recently-played` jumps directly to the Recently Played filter
- `idle_screen: search-next-up` shows the Next Up queue

```yaml
idle_screen: search-recently-played
```


# Artwork

## Artwork Fit & Position
> Controls how artwork scales and aligns across the card.

- **Artwork Fit**: Control how artwork scales: `cover`, `contain`, `scaled-contain`, `scaled-contain-alternate`, `fill`, `scale-down`, or `none`. Use `scaled-contain` for a sharp inset image with a full-card blurred background. For a crisp inset image with a transparent background (removing blurred layers and gradients) and theme-aware styling, use `scaled-contain-alternate`.
- **Artwork Position**: Alignment of the artwork within the space (e.g., `top center`).
- **Extend Artwork**: When `true`, extends the artwork background up behind the chip and action rows for a full-bleed look. Automatically enabled for `scaled-contain`.

## Artwork Hostname (For Casting)
> Fixes artwork visibility when casting the dashboard to external displays (Nest Hub, etc.).

If you see broken images when casting, it's likely because the artwork URL is relative (e.g., `/api/image...`). External devices don't know the IP address of your Home Assistant instance.
Set `artwork_hostname` to your full HA URL (e.g., `http://192.168.1.50:8123`) so the card can create a valid absolute URL for these devices.

## Idle Artwork
> Show a static image or entity snapshot whenever nothing is playing.

- **Idle Image**: Background image when player is idle (supports local files, cameras, URLs, or templates that return either).
- **Show Idle Image When Not Playing**: When enabled, selecting a chip that is not currently playing will display the configured idle image instead of the active playback artwork (even if another chip in the card is actively playing).

## Artwork Overrides
> Overrides are evaluated from top to bottom. Drag to reorder.

Use `media_artwork_overrides` to replace missing or low-resolution art with higher quality images. Rules are evaluated from top to bottom; the first match wins. Supply an `image_url` along with a single match key (`aspect_ratio`, `media_title`, `media_artist`, `media_album_name`, `media_content_id`, `media_channel`, `app_name`, `media_content_type`, `entity_id`, or `idle_image`). Matches support wildcards (e.g., `media_title: "*"` matches any title). To cover any track that ships without art, use `missing_art: true` or `missing_art_url` instead of a match value. You can also specify `object_position` to align the image.

The following optional parameters can be used to style individual overrides:
- **`size_percentage`**: Scale the artwork relative to its container (e.g. `50`).
- **`object_fit`**: Control scaling behavior for this specific override: `cover`, `contain`, `scaled-contain`, `fill`, `scale-down`, `none`, or `no_artwork`. If omitted (or set to `default` in the editor), it inherits the global `artwork_object_fit` setting.

```yaml
media_artwork_overrides:
  - image_url: >-
      https://upload.wikimedia.org/wikipedia/commons/6/62/YouTube_social_white_square_%282024%29.svg
    app_name: YouTube
  - image_url: https://shine1049.org/files/Stack%20Images/shine104.9.png?ade9fb8c3c
    media_content_id: library://radio/2
  - image_url: >-
      https://www.freepnglogos.com/uploads/youtube-tv-png/youtube-tv-youtube-watch-record-live-apk-download-from-moboplay-21.png
    app_name: YouTube TV
  - image_url: /local/images/KROQ.png
    media_artist: KROQ
  - missing_art_url: /local/images/default_station.png
  - image_url: "{{ states('sensor.bg_img_url') }}"
    entity_id: media_player.office_homepod_2
```


# Actions

## Actions
> Build the action chips that appear in the card or its menu. Drag to reorder, click the pencil to configure each action.


### Custom Actions
You can also set mdi icons in the custom actions. This helps differentiate between music related actions and tv related actions. 

```yaml
actions:
  - icon: mdi:magnify
    menu_item: search
  - name: Grunge
    service: music_assistant.play_media
    icon: mdi:music
    service_data:
      entity_id: current
      media_id: apple_music://playlist/pl.8iqweuroqwjief209
      enqueue: replace
  - name: Play Bluey
    icon: mdi:television-play
    service: script.play_bluey_on_living    
```

### Menu-only Actions
When configuring an action you can enable the **In Menu** toggle (or set `in_menu: true` in YAML) to move that action out of the chip row. Menu-only actions appear with the built-in options at the bottom of the entity menu, preserving the same hover styling and icon color as items like *More Info* or *Transfer Queue*.

```yaml
actions:
  - name: Group Players
    icon: mdi:account-multiple-plus
    in_menu: true
    service: media_player.join
    service_data:
      entity_id: current
      group_members:
        - media_player.kitchen_homepod
```

### Navigation Actions
Jump straight to another dashboard view or pop-up by creating a navigation action. Choose **Navigate** in the editor (or set `action: navigate`) and supply the target with `navigation_path`.

```yaml
actions:
  - name: Living Room View
    icon: mdi:television
    action: navigate
    navigation_path: "#living"
```

To launch an external site in a new browser tab:

```yaml
actions:
  - name: Player Docs
    icon: mdi:open-in-new
    action: navigate
    navigation_path: "https://example.com/docs"
    navigation_new_tab: true
```

#### Kiosk Satellite Shortcuts & App Launches

When running inside [Kiosk Satellite](https://kiosksatellite.com/), `navigation_path` supports native `ks://` navigation schemes and external Android `app://` package intents:

```yaml
actions:
  - name: Music Assistant
    icon: mdi:music-box-multiple
    action: navigate
    navigation_path: ks://music-assistant
  - name: Spotify App
    icon: mdi:spotify
    action: navigate
    navigation_path: app://com.spotify.music
```

Supported Kiosk Satellite schemes include:

- `ks://screensaver` — Start the screensaver immediately (`ks://screensaver/stop` to wake).
- `ks://now-playing` — Open the full-screen Now Playing display.
- `ks://player` — Open the floating media player card.
- `ks://music-assistant` — Open the native Music Assistant overlay.
- `ks://music-library` — Jump directly to Kiosk Satellite's native music library.
- `ks://voice` — Activate the voice satellite assistant (`ks://voice/mute` to toggle mute, `ks://voice/stop` to dismiss).
- `ks://alarms` — Open clock, timer, and alarm management.
- `ks://calendar` — Open the family calendar view.
- `ks://camera` — Open the camera stream overlay (`ks://camera/close` to dismiss).
- `ks://apps` — Open the Kiosk Satellite app launcher overlay.
- `app://<package.name>` — Launch any installed Android application by package identifier (e.g., `app://com.spotify.music`).

For the complete list and behavior details, see the official [Kiosk Satellite Dashboard Links](https://github.com/jxlarrea/kiosk-satellite/blob/main/docs/dashboard-links.md) specification. Note that `ks://settings`, restart, and exit commands are deliberately not exposed to dashboard links for security.

### Dynamic Navigation

You can use templates in `navigation_path` to create dynamic URLs based on the currently playing media. This is great for linking to external sites like IMDb or Genius.

The following variables are available in the template context:
- `current`: The entity ID of the currently selected media player.

#### Example: Search IMDb for Current Title
```yaml
actions:
  - name: IMDb
    icon: mdi:movie-search
    action: navigate
    navigation_path: 'https://www.imdb.com/find/?q={{ state_attr(current, "media_title") }}'
    navigation_new_tab: true
```

#### Example: Search Genius for Lyrics
```yaml
actions:
  - name: Lyrics
    icon: mdi:music-clef-treble
    action: navigate
    navigation_path: 'https://genius.com/search?q={{ state_attr(current, "media_title") }} {{ state_attr(current, "media_artist") }}'
    navigation_new_tab: true
```

### Sync Selected Entity Action

Use the **Sync Selected Entity** action to automatically keep an `input_text` helper in sync with the currently selected media player. This is useful for automations that need to know which entity is active in the card.

#### Example Configuration

First, create an `input_text` helper in Home Assistant (e.g., `input_text.yamp_selected_entity`).

```yaml
type: custom:yet-another-media-player
entities:
  - media_player.living_room_apple_tv
  - media_player.kitchen_homepod
actions:
  - action: sync_selected_entity
    sync_entity_helper: input_text.yamp_selected_entity
    in_menu: hidden
```

> [!NOTE]
> For **Sync Selected Entity** actions, the placement is automatically set to `hidden` and triggers are disabled, as this action runs in the background.

### Gesture Triggers (Hidden Actions)

You can assign actions to card-level gestures on the artwork area by setting `in_menu: hidden` and choosing a `card_trigger`.

Available triggers:
- `tap` - Single tap on the artwork
- `hold` - Long press on the artwork
- `double_tap` - Double tap on the artwork
- `swipe_left` - Swipe left across the artwork
- `swipe_right` - Swipe right across the artwork

```yaml
actions:
  - icon: mdi:information
    menu_item: more-info
    in_menu: hidden
    card_trigger: tap
  - icon: mdi:magnify
    menu_item: search
    in_menu: hidden
    card_trigger: hold
  - icon: mdi:power
    service: media_player.toggle
    service_data:
      entity_id: current
    in_menu: hidden
    card_trigger: double_tap
  - service: media_player.media_next_track
    service_data:
      entity_id: current
    in_menu: hidden
    card_trigger: swipe_left
  - service: media_player.media_previous_track
    service_data:
      entity_id: current
    in_menu: hidden
    card_trigger: swipe_right
```

#### Gesture-Only Card Example

Create a minimal, gesture-controlled card by hiding all playback controls and relying entirely on taps and swipes:

```
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.office_homepod
    name: Office
    hidden_controls:
      - previous
      - play_pause
      - stop
      - next
      - shuffle
      - repeat
      - favorite
      - power
show_chip_row: in_menu
actions:
  - service: media_player.media_play_pause
    service_data:
      entity_id: current
    in_menu: hidden
    card_trigger: tap
    name: Play/Pause
  - in_menu: hidden
    card_trigger: hold
    name: Volume Down
    service: media_player.volume_down
    service_data:
      entity_id: current
  - in_menu: hidden
    card_trigger: double_tap
    service: media_player.volume_up
    service_data:
      entity_id: current
    name: Volume Up
  - service: media_player.media_next_track
    service_data:
      entity_id: current
    in_menu: hidden
    card_trigger: swipe_left
    name: Next Track
  - service: media_player.media_previous_track
    service_data:
      entity_id: current
    in_menu: hidden
    card_trigger: swipe_right
    name: Previous Track
alternate_progress_bar: true
volume_mode: hidden

```

This configuration:
- Hides all playback controls for a clean look
- **Tap** to play/pause
- **Hold** to turn volume down
- **Double tap** to turn volume up
- **Swipe left** to skip to next track
- **Swipe right** to go to previous track

#### Example Automation

```yaml
alias: Adjust Lights Based on Selected Player
trigger:
  - platform: state
    entity_id: input_text.yamp_selected_entity
action:
  - choose:
      - conditions:
          - condition: state
            entity_id: input_text.yamp_selected_entity
            state: media_player.living_room_apple_tv
        sequence:
          - service: light.turn_on
            target:
              entity_id: light.living_room
            data:
              brightness_pct: 50
      - conditions:
          - condition: state
            entity_id: input_text.yamp_selected_entity
            state: media_player.kitchen_homepod
        sequence:
          - service: light.turn_on
            target:
              entity_id: light.kitchen
            data:
              brightness_pct: 75
```

### Select Entity from Helper

Use the **Select Entity from Helper** action to read an `input_text` helper and automatically activate the matching entity chip. This is the inverse of **Sync Selected Entity** — while sync *writes* to the helper, select entity *reads* from it.

This action is passive: it monitors the helper state and switches chips automatically whenever the value changes. No card trigger or user interaction is needed.

#### Example Configuration

```yaml
actions:
  - action: select_entity
    sync_entity_helper: input_text.current_yamp_entity
    sync_entity_type: yamp_playback_entity
    in_menu: hidden
```

> [!NOTE]
> Like **Sync Selected Entity**, placement is automatically set to `hidden` and triggers are disabled — this action runs in the background.

### Syncing Two YAMP Cards *(Deprecated)*

> [!WARNING]
> **Deprecated for side-by-side layouts:** Manually syncing two separate YAMP cards with `input_text` helpers is deprecated in favor of **[Dual Pane Mode](#dual-pane-mode)** (`dual_pane: search`, `dual_pane: up_next`, `dual_pane: group_players`, `dual_pane: remote_control`, or `dual_pane: tiny`). Dual Pane Mode embeds both views inside a single unified card with automatic state synchronization and no helper entities required.
>
> Existing two-card sync configurations remain fully supported for backwards compatibility, and `sync_selected_entity` / `select_entity` remain available for Home Assistant automations or syncing across separate dashboard views or devices.

#### Preferred Replacement (Dual Pane Mode)

```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.office_homepod_2
  - entity_id: media_player.kitchen_homepod_2
dual_pane:
  card_type: search
  control_layout: modern
  search_view: card_minimal
```

<details>
<summary>Legacy Two-Card Sync Configuration (Deprecated)</summary>

By combining `sync_selected_entity` and `select_entity` on both cards, you can keep two YAMP instances in sync. When you select a chip on either card, the other card follows automatically.

First, create an `input_text` helper in Home Assistant (e.g., `input_text.current_yamp_entity`). Then add both actions to each card:

#### Main YAMP Card
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.office_homepod_2
  - entity_id: media_player.kitchen_homepod_2
actions:
  - action: sync_selected_entity
    in_menu: hidden
    card_trigger: none
    sync_entity_type: yamp_playback_entity
    sync_entity_helper: input_text.current_yamp_entity
  - action: select_entity
    in_menu: hidden
    card_trigger: none
    sync_entity_type: yamp_playback_entity
    sync_entity_helper: input_text.current_yamp_entity
```

#### Dedicated Search Card
```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.office_homepod_2
  - entity_id: media_player.kitchen_homepod_2
control_layout: modern
card_type: search
search_view: card_minimal
idle_screen: search
actions:
  - action: select_entity
    in_menu: hidden
    card_trigger: none
    sync_entity_type: yamp_playback_entity
    sync_entity_helper: input_text.current_yamp_entity
  - action: sync_selected_entity
    in_menu: hidden
    card_trigger: none
    sync_entity_type: yamp_playback_entity
    sync_entity_helper: input_text.current_yamp_entity
```

This configuration:
- **Main card** syncs its selected chip to the helper and listens for changes from the search card
- **Search card** syncs its selected chip to the helper and listens for changes from the main card
- Selecting a chip on either card updates the other

</details>

### Passing Current Entity to a Script

#### Example YAML config
```yaml
type: custom:yet-another-media-player-beta
entities:
  - media_player.office_speaker_airplay
actions:
  - name: Set the Mood
    icon: mdi:heart
    service: script.set_mood
    script_variable: true
```    

#### Example Script
```yaml
alias: set_mood
mode: single
fields:
  yamp_entity:
    description: Target media player (MA entity if configured, else main entity)
  yamp_main_entity:
    description: Main configured entity
  yamp_playback_entity:
    description: Currently active playback entity
sequence:
  - action: light.turn_off
    metadata: {}
    data: {}
    target:
      entity_id: light.bedroom
  - action: switch.turn_on
    metadata: {}
    data: {}
    target:
      entity_id: switch.fireplace
  - service: music_assistant.play_media
    data:
      entity_id: "{{ yamp_entity }}"
      media_id: apple_music://track/1445094678
      enqueue: replace
```

**Available Script Variables:**
- `yamp_entity`: The Music Assistant entity if configured, otherwise the main entity
- `yamp_main_entity`: The main configured entity
- `yamp_playback_entity`: The currently active playback entity (MA or main)  

### Input Source Actions
With [custom brand icons](https://github.com/elax46/custom-brand-icons) (also available on HACS), you can set up source actions with the providers logo.
Use the "name" argument to include a name or leave it off for icon only

```yaml
actions:
  - icon: phu:netflix
    service: media_player.select_source
    service_data:
      entity_id: current
      source: Netflix
  - icon: phu:youtube
    service: media_player.select_source
    service_data:
      entity_id: current
      source: YouTube
  - icon: phu:hulu
    service: media_player.select_source
    service_data:
      entity_id: current
      source: Hulu
```

### Radio Station Service Action
Example action for playing a radio station on [Chromecast](https://www.home-assistant.io/integrations/cast/). This also pushes an image to chromecast devices with a screen with the station (submitted by @rafaelmagic). 

```yaml
- name: 🎷 Jazz
  service: media_player.play_media
  service_data:
    entity_id: current
    media_content_id: https://streaming.live365.com/a49833
    media_content_type: music
    extra:
      metadata:
        metadataType: 3
        title: KJazz 88.1
        subtitle: KJazz 88.1
        images:
          - url: https://cdn-profiles.tunein.com/s37062/images/logod.jpg
```


## Config Examples

### Full Example 
The sample below includes every configuration option from the table above so you can see the expected YAML structure in one place.

```yaml
type: custom:yet-another-media-player
entities:
  - entity_id: media_player.living_room_apple_tv
    name: Living Room
    volume_entity: media_player.living_room_sonos
    follow_active_volume: true
    music_assistant_entity: media_player.living_room_homepod
    group_volume: false
    sync_power: true
    hidden_controls:
      - favorite
      - shuffle
    hidden_filter_chips:
      - artist
      - podcast
  - entity_id: media_player.office_homepod
    name: Office
    group_volume: true
    music_assistant_entity: media_player.office_homepod_2
  - media_player.kitchen_speaker
  - media_player.entryway_display
search_results_limit: 50
search_results_sort: title_asc
match_theme: true
show_chip_row: in_menu
alternate_progress_bar: true
adaptive_controls: true
control_layout: modern
swap_pause_for_stop: true
adaptive_text:
  - details
  - action_chips
hide_active_entity_label: true
card_height: 420
artwork_object_fit: contain
extend_artwork: true
media_artwork_overrides:
  - title: The Daily
    image_url: /local/podcasts/daily.png
    size_percentage: 85
  - missing_art_url: /local/artwork/default.png
idle_image: camera.family_slideshow
idle_timeout_ms: 30000
collapse_on_idle: true
always_collapsed: mini # standard, mini, or tiny (booleans true/false also supported)
# dual_pane: search # optional side-by-side secondary card (search, players, up_next, remote_control, tiny)
# dual_pane_main_width: 50 # optional main pane width percentage (20-80, default 50)
expand_on_search: true
hide_menu_player: false  
hide_reorder_progress: false  
idle_screen: search-next-up
actions:
  - name: Transfer Queue
    transfer_queue: true
    in_menu: false
  - name: Search Queue
    icon: mdi:magnify
    menu_item: search-next-up
  - name: Soul
    icon: mdi:music
    service: music_assistant.play_media
    service_data:
      entity_id: current
      media_id: apple_music://playlist/pl.23r98u32pqorijwaelkn
      enqueue: replace
    in_menu: true
  - name: Set the Mood
    icon: mdi:lightbulb-on
    service: script.set_mood
    script_variable: true
  - name: Player Docs
    icon: mdi:open-in-new
    action: navigate
    navigation_path: https://example.com/docs
    navigation_new_tab: true
```


## Notes

- When an entity is manually selected it will be pinned in place and will not auto-switch to the more recently playing entity for that session. Tap or click the pin icon that appears to unpin the entity.
- Actions can run any home assistant service, not just media services. Specifying "current" in the entity_id field will target the currently selected entity. 
- Grouping players only works on supported entities, if the entity is not supported the option will not be visible


---

## Dependencies

YAMP is built using the following core dependencies:
- [Lit](https://lit.dev/) - Core framework for web components
- [@lit-labs/virtualizer](https://www.npmjs.com/package/@lit-labs/virtualizer) - For efficient list rendering
- [js-yaml](https://github.com/nodeca/js-yaml) - For YAML parsing
- [SortableJS](https://sortablejs.github.io/Sortable/) - For drag-and-drop interactions

### Development Dependencies
The following dependencies and tools are used for static analysis, type checking, testing, and formatting during development:
- [ESLint](https://eslint.org/) - For static code analysis and identifying problematic patterns
- [Prettier](https://prettier.io/) - For code formatting
- [eslint-plugin-lit](https://www.npmjs.com/package/eslint-plugin-lit) - Lit-specific linting rules
- [TypeScript](https://www.typescriptlang.org/) - For strict type contract checking (`npm run typecheck`)
- [Node.js Test Runner](https://nodejs.org/api/test.html) (`node:test` + `node:assert/strict`) - Built-in native ESM unit test suite (`npm test`)

## Contributing

Contributions are welcome! Please follow these steps so reviews go smoothly:

1. **Fork and branch** – Fork the repo on GitHub, clone your fork, then work off a feature branch branched off `beta`.
2. **Install dependencies** – Run `npm install` (or `npm ci` if you need an exact lockfile sync) in the project root before touching the sources.
3. **Develop in `src/`** – Only edit files under `src/`. 
4. **Test & Validate** – Run `npm test` to execute automated unit tests. Run the full pre-flight validation pipeline via `npm run validate` (linting, formatting, type checking, unit tests, and production build) to ensure zero errors.
5. **Commit + PR** – Use concise, imperative commit messages. Push your branch to your fork, then open a pull request against `beta` explaining the change, detailing any user-facing impacts, and providing verification results.

### Adding Translations

YAMP is now localized! 

To contribute a translation:

1. **Copy English Template** – Duplicate `src/localize/languages/en.js` and rename it to your target language code (e.g., `fr.js` for French).
2. **Translate Strings** – Translate all the values in the new file. Keep the keys identical to the English version.
3. **Register Language** – Open `src/localize/localize.js` and:
    - Import your new file: `import fr from './languages/fr.js';`
    - Add it to the `languages` object:
      ```javascript
      const languages = {
        en,
        fr,
      };
      ```
4. **Test** – Run npm run build, copy the bundled file to your home assistant instance, and switch your Home Assistant language to your new language and verify the card displays correctly.
5. **Submit** – Open a Pull Request with your new language file and the update to `localize.js`.


---

## Support the project

Like having Yet Another Media Player? You can show your support with a coffee ☕️

<a href="https://www.buymeacoffee.com/jianyu_li" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 40px !important;width: 127px !important;" ></a>
