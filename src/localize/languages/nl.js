export default {
  common: {
    not_found: "Entiteit niet gevonden.",
    search: "Zoeken",
    power: "Aan/Uit",
    favorite: "Favoriet",
    loading: "Laden...",
    no_results: "Geen resultaten.",
    close: "Sluiten",
    vol_up: "Volume Omhoog",
    vol_down: "Volume Omlaag",
    media_player: "Mediaspeler",
    edit_entity: "Entiteitsinstellingen Bewerken",
    edit_action: "Actie-instellingen Bewerken",
    mute: "Dempen",
    unmute: "Dempen opheffen",
    seek: "Zoeken",
    volume: "Volume",
    play_now: "Nu Spelen",
    more_options: "Meer Opties",
    unavailable: "Niet beschikbaar",
    back: "Terug",
    cancel: "Annuleren",
    reset_default: "Herstellen naar standaard",
    unpin: "Losmaken",
    clear: "Wissen",
    album_art: "Albumhoes",
  },
  editor: {
    tabs: {
      entities: "Entiteiten",
      behavior: "Gedrag",
      look_and_feel: "Uiterlijk",
      artwork: "Artwork",
      actions: "Acties",
    },
    search_placeholder: "Configuratieopties zoeken...",
    template_label: "Kaartsjabloon",
    template_adjusted: "Aangepast door kaartsjabloon: {template}",
    template_overridden: "Sjabloonstandaard ({template}) overschreven — klik om te herstellen",
    template_filter_banner: "Opties beïnvloed door {template} worden weergegeven",
    template_filter_tooltip_off: "Filteren op opties die worden beïnvloed door {template}",
    template_filter_tooltip_on: "Sjabloonfilter actief — klik om alle opties weer te geven",
    show_all_options: "Alle opties weergeven",
    templates: {
      custom: {
        label: "Aangepast (Originele configuratie)",
        description: "Uw originele, volledig aangepaste configuratie.",
      },
      large_modern: {
        label: "Grote moderne YAMP",
        description: "Een iets groter modern ontwerp met adaptieve bedieningselementen.",
      },
      crisp_clean: {
        label: "Strak",
        description: "Een strakke indeling met geschaalde albumhoes en moderne bediening.",
      },
      minimal_mini: {
        label: "MINImal",
        description: "Een compacte kaart zonder artwork.",
      },
      normal_mini: {
        label: "Mini Mode",
        description: "De standaard compacte kaart.",
      },
      quick_and_easy: {
        label: "Geen tijd te verliezen",
        description: "Gemaakt voor snelheid met permanente chiprijen en snel groeperen.",
      },
      dedicated_search: {
        label: "Alles over zoeken",
        description: "Een zelfstandige zoekkaart zonder de hoofdmediaspeler.",
      },
      dedicated_grouping: {
        label: "Groepstherapie",
        description:
          "Een zelfstandige spelers-groeperingskaart. Vereist meerdere geconfigureerde entiteiten.",
      },
      players: {
        label: "Groepstherapie",
        description:
          "Een zelfstandige spelers-groeperingskaart. Vereist meerdere geconfigureerde entiteiten.",
      },
      group_players: {
        label: "Groepstherapie",
        description:
          "Een zelfstandige spelers-groeperingskaart. Vereist meerdere geconfigureerde entiteiten.",
      },
      huge_yamp: {
        label: "Dat is een enorme YAMP!",
        description:
          "Gemaximaliseerde bediening, grote tekst en een enorme voortgangsbalk voor weergave op afstand.",
      },
      tiny: {
        label: "Tiny speler",
        description:
          "Ultracompacte spelerbalk van één rij met artwork, titel, artiest en snelle bediening.",
      },
      landscape: {
        label: "Land Ho!",
        description:
          "Een brede liggende indeling met twee kolommen, moderne bediening, tijdstempels en adaptieve details voor tablets.",
      },
      i_challenge_you_to: {
        label: "I Challenge You To...",
        description:
          "Een dual-pane-indeling die een moderne speler combineert met een Music Assistant-zoekkaart naast elkaar, geschaalde hoesafbeelding en gecentreerde details.",
      },
    },
    placeholders: {
      search: "Zoek muziek...",
      announcement_preset: "Snelle aankondiging toevoegen...",
    },
    sections: {
      artwork: {
        general: {
          title: "Algemene Instellingen",
          description: "Globale instellingen voor hoe artwork wordt weergegeven en opgehaald.",
        },
        background: {
          title: "Achtergrondafbeelding",
          description:
            "Configureer een persistente achtergrondafbeelding voor de kaart achter de afspeelcontent.",
        },
        idle: {
          title: "Artwork bij Inactiviteit",
          description:
            "Toon een statische afbeelding of entiteits-snapshot wanneer er niets wordt afgespeeld.",
        },
        overrides: {
          title: "Artwork Overschrijvingen",
          description:
            "Overschrijvingen worden van boven naar beneden geëvalueerd. Sleep om te sorteren.",
        },
      },
      entities: {
        title: "Entiteiten*",
        description:
          "Voeg de mediaspelers toe die je wilt bedienen. Sleep entiteiten om de volgorde te wijzigen.",
      },
      transient_players: {
        title: "Dynamische & sessiespelers",
        description:
          "Opties voor het zoeken en dynamisch toevoegen van mediaspelers tijdens de sessie.",
      },
      behavior: {
        idle_chips: {
          title: "Inactiviteit & Chips",
          description: "Kies wanneer de kaart inactief wordt en hoe entiteitschips zich gedragen.",
        },
        interactions_search: {
          title: "Interacties & Zoeken",
          description:
            "Verfijn hoe entiteiten worden vastgezet en hoeveel resultaten er tegelijk worden getoond.",
        },
        lyrics: {
          title: "Songteksten",
          description: "Configureer hoe songteksten worden weergegeven en wanneer ze verschijnen.",
        },
        announcements: {
          title: "Aankondigingen",
          description:
            "Configureer gesproken TTS-aankondigingen en optionele knoppen voor snelle berichten.",
        },
      },
      look_and_feel: {
        theme_layout: {
          title: "Thema & Layout",
          description: "Stem af op de styling van het dashboard en beheer de totale voetafdruk.",
        },
        controls_typography: {
          title: "Bediening & Typografie",
          description: "Pas knopgrootte, entiteitslabels en adaptieve tekst aan.",
        },
        collapsed_idle: {
          title: "Ingeklapte & Inactieve Staten",
          description:
            "Beheer wanneer de kaart inklapt en welke weergaven getoond worden bij inactiviteit.",
        },
      },
      actions: {
        title: "Acties",
        description:
          "Bouw de actiechips die in de kaart of het menu verschijnen. Sleep om te sorteren, klik op het potlood om te configureren.",
      },
    },
    subtitles: {
      idle_timeout:
        "Tijd in milliseconden voordat de kaart naar de inactieve modus gaat. Stel in op 0 om inactiviteitsgedrag uit te schakelen.",
      show_chip_row:
        '"Auto" verbergt de chiprij wanneer er slechts één entiteit is geconfigureerd. "In Menu" verplaatst de chips naar het menu-overlay. "In menu bij inactiviteit" toont chips inline wanneer actief maar verplaatst ze naar het menu wanneer inactief.',
      dim_chips:
        "Wanneer de kaart inactief wordt met een afbeelding, dim dan de entiteits- en actiechips voor een strakker uiterlijk.",
      hold_to_pin:
        "Houd entiteitschips lang ingedrukt in plaats van kort om ze vast te zetten, om automatisch schakelen tijdens afspelen te voorkomen.",
      always_show_group:
        "Snelgroeperingsknoppen (+/-/ster) zijn standaard zichtbaar bij het laden van de pagina. Je kunt ze nog steeds handmatig in- of uitschakelen via dubbeltikken.",
      disable_autofocus:
        "Voorkom dat het zoekveld de focus steelt, zodat onscreen toetsenborden verborgen blijven.",
      show_player_search:
        "Zoeken en toevoegen van niet-geconfigureerde mediaspelers aan de kaart voor de sessie toestaan.",
      auto_add_playing_entities:
        "Geef niet-geconfigureerde spelers weer wanneer ze beginnen met afspelen en verwijder ze zodra de kaart inactief wordt.",
      auto_add_exclude:
        "Kommagescheiden entiteits-ID's of wildcardpatronen (bijv. media_player.*_tv) om uit te sluiten van zoeken en automatisch toevoegen.",
      search_within_filter:
        "Schakel dit in om te zoeken binnen het huidige actieve filter (Favorieten, Recent Afgespeeld, etc) in plaats van dit te wissen.",
      close_search_on_play: "Sluit het zoekscherm automatisch wanneer een nummer wordt afgespeeld.",
      pin_search_headers:
        "Houd de zoekinvoer en filters bovenaan vast tijdens het scrollen door resultaten.",
      hide_search_headers_on_idle: "Verberg zoekinvoer en filters wanneer inactief.",
      disable_mass:
        "Schakel de optionele Mass Queue integratie uit, zelfs als deze is geïnstalleerd.",
      swap_pause_stop: "Vervang de pauzeknop door stop bij gebruik van de moderne lay-out.",
      show_album: "Toon de albumnaam naast de artiest in de spelerdetails.",
      lock_screen_controls:
        "Houd bedieningselementen en trackmetagegevens actief op het vergrendelingsscherm van je apparaat (iOS / Android / macOS) wanneer de app op de achtergrond wordt uitgevoerd. Let op: deze functie is experimenteel.",
      full_screen: "Kaart weergeven als dashboard-overlay over het volledige scherm.",
      toggle_media_session: "Let op: vergrendelscherm- en mediasessiebediening zijn experimenteel.",
      adaptive_controls:
        "Laat de afspeelknoppen groeien of krimpen om in de beschikbare ruimte te passen.",
      hide_menu_player:
        "Wanneer chips in het menu staan, verberg dan het entiteitslabel onderaan de kaart.",
      hide_reorder_progress:
        "Verberg de zwevende voortgangsindicator voor het opnieuw sorteren van de wachtrij onderaan.",
      adaptive_text:
        "Kies welke tekstgroepen moeten schalen met de beschikbare ruimte (laat leeg om adaptieve tekst uit te schakelen).",
      collapse_expand:
        "Altijd Ingeklapt creëert de mini-spelermodus. Uitklappen bij Zoeken klapt tijdelijk uit tijdens het zoeken.",
      always_collapsed:
        "Kies hoe de kaart wordt weergegeven: Standaard (volledige kaart), Mini (compacte ingeklapte kaart) of Tiny (enkele rij).",
      disable_mini_menu:
        "Keer terug naar standaardlijsten in plaats van de nieuwe mini rastermenu's te gebruiken in de modus 'Altijd ingeklapt'.",
      menu_style: "Kies hoe het hoofdoptiemenu is georganiseerd.",
      menu_quick_bar:
        "Kies welke menu-opties of aangepaste acties in de bovenste snelbalk verschijnen. Laat leeg om alle opties als tegels weer te geven.",
      only_available_hybrid_menu:
        "Alleen beschikbaar wanneer Menustijl is ingesteld op 'Snelbalk + Tegels'",
      idle_screen:
        "Kies welk scherm automatisch wordt weergegeven wanneer de kaart inactief wordt.",
      hide_controls:
        "Selecteer welke knoppen je wilt verbergen voor deze entiteit (standaard worden ze allemaal getoond)",
      hide_remote_buttons: "Selecteer knoppen om te verbergen in de afstandsbediening-overlay.",
      hide_menu_options: "Selecteer opties om te verbergen in het optiemenu.",
      hide_search_chips: "Verberg specifieke zoekfilterchips voor deze entiteit",
      hide_active_entity_on_idle:
        "Verbergt het entiteitslabel onderaan de kaart alleen wanneer de speler inactief is.",
      follow_active_entity:
        "Indien ingeschakeld, zal de volume-entiteit automatisch de actieve afspeel-entiteit volgen. Let op: dit overschrijft de geselecteerde volume-entiteit.",
      search_limit_full: "Maximaal aantal zoekresultaten om weer te geven (standaard: 20)",
      default_search_filter_full:
        "Kies welk filter standaard actief is wanneer het zoekscherm wordt geopend.",
      default_search_favorites: "Start zoekopdracht met favorieten actief",
      result_sorting_full:
        "Kies hoe zoekresultaten worden gesorteerd. Standaard behoudt de bronvolgorde.",
      card_height_full: "Laat leeg voor automatische hoogte",
      control_layout_full:
        "Kies tussen de oude gelijkmatig verdeelde knoppen of de moderne Home Assistant lay-out.",
      artwork_extend: "Laat de artwork-achtergrond doorlopen onder de chip- en actierijen.",
      artwork_extend_label: "Artwork uitbreiden",
      no_artwork_overrides:
        "Geen artwork overschrijvingen geconfigureerd. Gebruik de plusknop hieronder om er een toe te voegen.",
      missing_art_match:
        "Is van toepassing wanneer de geselecteerde media geen hoesafbeelding biedt.",
      idle_image_match:
        "Is van toepassing wanneer de speler inactief is en er een rustafbeelding wordt weergegeven.",
      entity_current_hint:
        "Gebruik 'entity_id: current' om de momenteel geselecteerde mediaspeler op de kaart te targeten.",
      jinja_template_hint:
        "Voer een Jinja-sjabloon in dat resulteert in een enkele entity_id. Voorbeeld voor het wisselen van MA op basis van een bronselectie:",
      jinja_template_vol_hint:
        "Voer een Jinja-sjabloon in dat resulteert in een entity_id (bijv. media_player.kantoor). Voorbeeld voor het wisselen van volume-entiteit op basis van een boolean:",
      jinja_template_remote_hint:
        "Voer een Jinja-sjabloon in dat resulteert in een afstandsbediening entity_id (bijv. remote.woonkamer_tv):",
      not_available_alt_collapsed:
        "Niet beschikbaar met Alternatieve Voortgangsbalk of Altijd Ingeklapte modus",
      not_available_collapsed: "Niet beschikbaar wanneer Altijd Ingeklapt is ingeschakeld",
      not_available_single_collapsed:
        "Niet beschikbaar met één entiteit in de modus 'Altijd ingeklapt', tenzij 'Uitvouwen bij zoeken' is ingeschakeld",
      not_available_tiny: "Niet beschikbaar in Tiny-modus",
      forced_by_card_type_tiny: "Bepaald door Kaarttype: Tiny",
      only_available_collapsed: "Alleen beschikbaar wanneer Altijd Ingeklapt is ingeschakeld",
      only_available_mini_menu:
        "Alleen beschikbaar wanneer 'Altijd ingeklapt' waar is en 'Uitvouwen bij zoeken' onwaar is",
      only_available_modern: "Alleen beschikbaar met de Moderne lay-out",
      image_url_helper: "Voer een directe URL naar een afbeelding of een lokaal bestandspad in",
      selected_entity_helper:
        "Invoerteksthelper die wordt bijgewerkt met de momenteel geselecteerde media player-entiteits-ID.",
      select_entity_helper:
        "Invoerteksthelper waaruit het entiteits-ID wordt gelezen. De kaart selecteert automatisch de bijbehorende chip.",
      sync_entity_type:
        "Kies welk entiteits-ID moet worden gesynchroniseerd met de helper (standaard Music Assistant-entiteit indien geconfigureerd).",
      disable_auto_select:
        "Voorkomt dat de chip van deze entiteit automatisch wordt geselecteerd wanneer deze begint af te spelen.",
      search_view: "Kies tussen een standaardlijst of een raster van kaarten voor zoekresultaten.",
      search_card_columns:
        "Geef aan hoeveel kolommen er gebruikt moeten worden in de kaartweergave. De afbeelding wordt automatisch aangepast.",
      card_type:
        "Kies de kaartmodus. 'Standaard' is de standaard mediaspeler. 'Speciale zoekopdracht' maakt van de kaart een permanente zoekinterface.",
      card_layout:
        "Kies tussen de gestapelde standaardindeling en een liggende indeling met twee kolommen voor brede schermen en tablets.",
      dual_pane:
        "Toon een tweede paneel van dezelfde grootte rechts van de kaart met behulp van elk kaarttype",
      dual_pane_same_type:
        "Beide panelen gebruiken momenteel hetzelfde kaarttype. Kies een ander secundair kaarttype of configureer afzonderlijke entiteiten in YAML.",
      dual_pane_main_width:
        "Percentage van de kaartbreedte voor het hoofdpaneel in dubbel-paneelmodus (20%–80%, standaard: 50%). Het zijpaneel gebruikt de resterende breedte.",
      always_show_lyrics:
        "Open automatisch de songtekstweergave wanneer de pagina wordt vernieuwd.",
      lyrics_source:
        "Music Assistant vereist de mass_queue-integratie om songteksten op te halen uit de interne metadata-engine.",
      lyrics_pre_roll:
        "Verschuif de timing van de songtekstmarkering. Positieve waarden versnellen het, negatieve waarden vertragen het (standaard: 0).",
      lrclib_url:
        "Aangepaste basis-URL voor de LRCLIB-songteksten-API (standaard https://lrclib.net). Handig voor zelf-gehoste instanties.",
      music_assistant_username:
        "Optionele Music Assistant-gebruikersnaam die wordt meegegeven aan zoek-, bibliotheek-, wachtrij- en afspeelacties voor providerfiltering per gebruiker (ondersteunt sjablonen).",
      entity_music_assistant_username:
        "Optionele overschrijving van de Music Assistant-gebruikersnaam voor deze entiteit (valt terug op de kaartinstelling; ondersteunt sjablonen).",
      lyrics_background_fade:
        "Pas de achtergrondvervaging en dim-dekking van de songtekst-overlay aan (0% voor transparant artwork, 100% voor een effen achtergrond).",
      background_fade:
        "Pas de dekking van de achtergrondoverlay en het albumhoesverloop aan (0-100%).",
      blurred_artwork: "Achtergrondafbeelding altijd vervagen",
      hide_collapsed_artwork:
        "Verberg de kleine afbeelding aan de rechterkant wanneer de kaart is ingeklapt",
      disable_artwork_gradient: "Het verloop onderaan de albumhoes uitschakelen",
      menu_artwork_gradient:
        "Houd het kleurverloop onderaan de albumhoes zichtbaar wanneer het menu-overlay geopend is",
      show_idle_artwork_when_not_playing:
        "Indien ingeschakeld, zal het selecteren van een chip die momenteel niet wordt afgespeeld de geconfigureerde stand-by afbeelding weergeven in plaats van de actieve afspeel-art.",
      prefer_ma_metadata:
        "Gebruik altijd de gekoppelde Music Assistant-entiteit voor de tracktitel, artiest en artwork, zelfs als de primaire entiteit wordt afgespeeld.",
      show_volume_overlay:
        "Geef kort een grote volume-indicator weer over het artwork wanneer het volumeniveau verandert.",
      hold_title_for_volume:
        "Houd de titel van het nummer ingedrukt om de volume-overlay te openen en het volume aan te passen.",
      font_color_helper:
        "Pas tekst- en pictogramkleuren aan. Accepteert hex, CSS-namen, rgba of sjablonen (standaard: themakleur).",
      queue_controls_style:
        "Kies of u een sleephandgreep of individuele bewegingsknoppen wilt weergeven voor wachtrij-items.",
      tts_entity:
        "Tekst-naar-spraak-entiteit die wordt gebruikt voor aankondigingen (laat leeg voor automatische detectie).",
      announcement_presets:
        "Snelle berichten met één tik die in het Aankondigingenscherm worden weergegeven.",
    },
    titles: {
      edit_entity: "Entiteit Bewerken",
      edit_action: "Actie Bewerken",
      service_data: "Servicegegevens",
      add_artwork_override: "Artwork Overschrijving Toevoegen",
    },
    labels: {
      toggle_template_mode: "Sjabloonmodus wisselen",
      dim_chips: "Chips dimmen bij inactiviteit",
      hold_to_pin: "Ingedrukt houden om vast te zetten",
      always_show_group: "Snelgroepering standaard aan",
      disable_autofocus: "Zoek-autofocus uitschakelen",
      show_player_search: "Zoeken weergeven in Spelers-menu",
      auto_add_playing_entities: "Spelende spelers automatisch toevoegen tot inactiviteit",
      auto_add_exclude: "Uitsluiten van zoeken en automatisch toevoegen",
      keep_filters: "Filters behouden bij zoeken",
      dismiss_on_play: "Zoeken sluiten bij afspelen",
      pin_headers: "Zoekkoppen vastzetten",
      hide_search_headers_on_idle: "Zoekkoppen verbergen bij inactiviteit",
      default_search_filter: "Standaard zoekfilter",
      default_search_favorites: "Standaard naar favorietenfilter",
      disable_mass: "Mass Queue uitschakelen",
      match_theme: "Thema matchen",
      alt_progress: "Alternatieve Voortgangsbalk",
      progress_bar_height: "Hoogte voortgangsbalk",
      display_timestamps: "Tijdstempels Weergeven",
      swap_pause_stop: "Pauze vervangen door Stop",
      show_album: "Toon albumnaam",
      lock_screen_controls: "Mediabediening vergrendelscherm (Experimenteel)",
      full_screen: "Volledig scherm overlay",
      adaptive_controls: "Adaptieve Knoppen Grootte",
      hide_active_entity: "Label van Actieve Entiteit verbergen",
      hide_active_entity_on_idle: "Actieve entiteitslabel verbergen bij inactiviteit",
      collapse_on_idle: "Inklappen bij inactiviteit",
      hide_menu_player_toggle: "Menu-speler Verbergen",
      hide_reorder_progress_toggle: "Wachtrijsortering Verbergen",
      always_collapsed: "Altijd Ingeklapt",
      disable_mini_menu: "Mini rastermenu's uitschakelen",
      menu_style: "Menustijl",
      menu_quick_bar: "Snelbalk-favorieten",
      expand_on_search: "Uitklappen bij Zoeken",
      script_var: "Script Variabele (yamp_entity)",
      use_ma_template: "Sjabloon gebruiken voor Music Assistant Entiteit",
      use_vol_template: "Sjabloon gebruiken voor Volume Entiteit",
      follow_active_entity: "Volume Entiteit volgt Actieve Entiteit",
      use_url_path: "URL of Pad gebruiken",
      adaptive_text_elements: "Elementen voor adaptieve tekstgrootte",
      disable_auto_select: "Automatische selectie uitschakelen",
      always_show_lyrics: "Toon altijd songteksten",
      lyrics_mode: "Songtekstmodus",
      lyrics_source: "Songtekstbron",
      lyrics_pre_roll: "Songtekst Pre-Roll (seconden)",
      lrclib_url: "LRCLIB API-URL",
      music_assistant_username: "Music Assistant-gebruikersnaam",
      lyrics_background_fade: "Songtekst achtergrondvervaging",
      background_fade: "Achtergrondvervaging",
      blurred_artwork: "Vervaagde afbeelding",
      hide_collapsed_artwork: "Verkleinde afbeelding verbergen",
      disable_artwork_gradient: "Kleurverloop van hoes uitschakelen",
      menu_artwork_gradient: "Kleurverloop van hoes in menu",
      show_idle_artwork_when_not_playing: "Toon stand-by afbeelding wanneer niet afgespeeld",
      prefer_ma_metadata: "Voorkeur voor Music Assistant-metadata",
      show_volume_overlay: "Volume-overlay weergeven",
      hold_title_for_volume: "Nummertitel ingedrukt houden voor volume",
    },
    fields: {
      artwork_fit: "Artwork Passend Maken",
      artwork_position: "Artwork Positie",
      artwork_hostname: "Artwork Hostnaam",
      match_field: "Match Veld",
      match_value: "Match Waarde",
      size_percent: "Grootte (%)",
      object_fit: "Object Fit",
      idle_timeout: "Time-out voor Inactiviteit (ms)",
      show_chip_row: "Chiprij Tonen",
      search_limit: "Limiet Zoekresultaten",
      result_sorting: "Sortering Resultaten",
      vol_step: "Volume Stap (0.05 = 5%)",
      card_height: "Kaarthoogte (px)",
      control_layout: "Knoppen Lay-out",
      idle_image: "Rustafbeelding",
      background_image: "Achtergrondafbeelding",
      background_image_entity: "Achtergrondafbeelding Entiteit",
      font_color: "Letterkleur",
      font_color_entity: "Letterkleur",
      background_position: "Achtergrondpositie",
      background_fit: "Achtergrondpassing",
      image_url: "Afbeelding URL",
      fallback_image_url: "Fallback Afbeelding URL",
      move_to_main: "Verplaats actie naar hoofdchips",
      move_to_menu: "Verplaats actie naar menu",
      delete_action: "Actie Verwijderen",
      add_action: "Actie toevoegen",
      volume_mode: "Volume Modus",
      idle_screen: "Inactief Scherm",
      name: "Naam",
      hidden_controls: "Verborgen Knoppen",
      hide_remote_buttons: "Verborgen afstandsbediening knoppen",
      hidden_menu_options: "Verborgen Menu-opties",
      ma_template: "Music Assistant Entiteit Sjabloon (Jinja)",
      hidden_chips: "Verborgen Zoekfilterchips",
      vol_template: "Volume Entiteit Sjabloon (Jinja)",
      icon: "Icoon",
      action_type: "Actietype",
      menu_item: "Menu-item",
      nav_path: "Navigatiepad",
      service: "Service",
      service_data: "Servicegegevens",
      idle_image_entity: "Entiteit voor inactieve afbeelding",
      match_entity: "Match Entiteit",
      ma_entity: "Music Assistant-entiteit",
      vol_entity: "Volume-entiteit",
      remote_entity: "Afstandsbediening-entiteit",
      remote_template: "Afstandsbediening entiteit template (Jinja)",
      selected_entity_helper: "Geselecteerde entiteitshelper",
      sync_entity_type: "Synchronisatie entiteitstype",
      placement: "Plaatsing",
      card_trigger: "Kaart trigger",
      search_view: "Zoekresultaten weergave",
      search_card_columns: "Aantal kolommen",
      card_type: "Kaarttype",
      card_layout: "Kaartindeling",
      dual_pane: "Dubbel paneel",
      dual_pane_main_width: "Breedte hoofdpaneel (%)",
      appearance: "Uiterlijk",
      no_artwork_option: "Geen afbeelding",
      details_alignment: "Details uitlijning",
      lyrics_background_fade: "Songtekst achtergrondvervaging (%)",
      background_fade: "Achtergrondvervaging (%)",
      queue_controls_style: "Wachtrijbesturingsstijl",
      tts_entity: "TTS-entiteit",
      announcement_presets: "Snelle aankondigingen",
      add_preset: "Voorinstelling toevoegen",
    },
    action_types: {
      menu: "Open een kaartmenu-item",
      service: "Roep een service aan",
      navigate: "Navigeren",
      prev_entity: "Vorige entiteit chip",
      next_entity: "Volgende entiteit chip",
      sync_selected_entity: "Synchroniseer geselecteerde entiteit",
      select_entity: "Selecteer entiteit uit helper",
      toggle_lyrics: "Wisselen tussen songtekst-overlay",
      remote_control: "Afstandsbediening overlay openen",
      toggle_media_session: "Wisselen van mediasessie / vergrendelschermbediening (Experimenteel)",
      full_screen: "Volledig scherm overlay in-/uitschakelen",
    },
    action_helpers: {
      sync_selected_entity: "Geselecteerde entiteit synchroniseren",
      select_entity: "Entiteit selecteren uit helper",
      select_helper: "(selecteer helper)",
    },
    sync_entity_options: {
      yamp_entity: "yamp_entity (Music Assistant-entiteit indien geconfigureerd)",
      yamp_main_entity: "yamp_main_entity (Hoofd media player-entiteit)",
      yamp_playback_entity: "yamp_playback_entity (Huidige actieve afspeelentiteit)",
    },
    placements: {
      chip: "Actiechip",
      menu: "In menu",
      hidden: "Verborgen (Artwork-tik)",
      replace_search: "Vervang Zoeken",
      replace_power: "Vervang Aan/Uit",
      replace_mute: "Vervang Dempen",
      replace_favorite: "Vervang Favoriet",
      not_triggerable: "Niet triggerbaar",
    },
    triggers: {
      none: "Geen",
      tap: "Tik",
      hold: "Vasthouden",
      double_tap: "Dubbeltik",
      swipe_left: "Veeg naar links",
      swipe_right: "Veeg naar rechts",
    },
    search_view_options: {
      list: "Lijst",
      card: "Kaart",
      card_minimal: "Minimale kaart",
    },
    queue_controls_style_options: {
      drag_handle: "Sleephandgreep",
      icons: "Bewegingsknoppen",
    },
    card_type_options: {
      default: "Standaard",
      search: "Zoeken",
      group_players: "Spelers",
      players: "Spelers",
      up_next: "Hierna",
      remote_control: "Afstandsbediening",
      tiny: "Tiny",
    },
    dual_pane_options: {
      none: "Geen (enkel paneel)",
    },
    always_collapsed_options: {
      standard: "Standaard",
      mini: "Mini",
      tiny: "Tiny",
    },
    card_layout_options: {
      standard: "Standaard",
      landscape: "Liggend",
    },
    appearance_options: {
      automatic: "Automatisch",
      light: "Licht",
      dark: "Donker",
    },
    artwork_fit: {
      default: "Globaal",
      cover: "Cover (standaard)",
      contain: "Bevatten",
      fill: "Vullen",
      "scale-down": "Verkleinen",
      "scaled-contain": "Geschaalde contain",
      "scaled-contain-alternate": "Geschaalde contain alternatief",
      none: "Geen",
    },
    artwork_position: {
      default: "Globaal",
      top: "Boven",
      center: "Midden",
      bottom: "Onder",
    },
    background_fit: {
      cover: "Bedekken",
      contain: "Passend maken",
      fill: "Vullen",
      "scale-down": "Verkleinen",
      none: "Geen",
    },
    background_position: {
      center: "Midden",
      top: "Boven",
      bottom: "Onder",
      "center left": "Midden links",
      "center right": "Midden rechts",
      "top left": "Boven links",
      "top right": "Boven rechts",
      "bottom left": "Onder links",
      "bottom right": "Onder rechts",
    },
    menu_styles: {
      hybrid: "Snelbalk + Tegels",
      grid: "Pictogramtegels",
      grouped: "Gecategoriseerde lijst",
      list: "Klassieke lijst",
    },
  },
  card: {
    sections: {
      details: "Details van 'Nu Spelen'",
      menu: "Menu & Zoekschermen",
      action_chips: "Actie Chips",
      lyrics: "Songtekst",
    },
    media_controls: {
      shuffle: "Shuffle",
      previous: "Vorige",
      play_pause: "Afspelen/Pauzeren",
      stop: "Stop",
      next: "Volgende",
      repeat: "Herhalen",
      lock_screen_ready: "Vergrendelschermbediening actief",
      lock_screen_connecting: "Vergrendelschermbediening verbinden...",
      skip_back: "15s terug",
      skip_forward: "15s vooruit",
    },
    menu: {
      more_info: "Meer Info",
      search: "Zoeken",
      source: "Bron",
      sound_mode: "Geluidsmodus",
      announce: "Aankondigen",
      remote_controls: "Afstandsbediening",
      show_lyrics: "Songtekst",
      hide_lyrics: "Songtekst verbergen",
      full_screen: "Volledig scherm",
      exit_full_screen: "Volledig scherm verlaten",
      crossfade: "Crossfade",
      autoplay: "Automatisch afspelen",
      night_mode: "Nachtmodus",
      speech_enhancement: "Spraakversterking",
      loudness: "Loudness",
      transfer_queue: "Wachtrij Overdragen",
      main_menu: "Hoofdmenu",
      group_players: "Spelers",
      players: "Spelers",
      up_next: "Hierna",
      remote_control: "Afstandsbediening",
      select_entity: "Selecteer Entiteit voor Meer Info",
      transfer_to: "Wachtrij Overdragen Naar",
      no_players: "Geen andere Music Assistant spelers beschikbaar.",
      active: "(Actief)",
      set_active_entity: "Instellen als actieve entiteit",
      active_entity: "Actieve entiteit",
      section_media: "Media",
      section_playback: "Afspelen",
      section_device: "Apparaat",
      section_display: "Weergave",
      section_actions: "Acties",
    },
    remote: {
      title: "Afstandsbediening",
      up: "Omhoog",
      down: "Omlaag",
      left: "Links",
      right: "Rechts",
      select: "Selecteren",
      back: "Terug",
      menu: "Menu",
      home: "Startscherm",
      power: "AAN/UIT",
    },
    announce: {
      title: "Aankondigen",
      placeholder: "Typ een aankondiging...",
      message_label: "Aankondigingsbericht",
      send: "Aankondiging verzenden",
      sending: "Verzenden...",
      sent: "Aankondiging verzonden",
      error: "Verzenden van aankondiging mislukt",
      targets: "Luidsprekers",
      all_speakers: "Alle luidsprekers",
      presets: "Snelle berichten",
      no_tts_entity:
        "Geen TTS-entiteit gevonden. Configureer er een op het tabblad Gedrag of voeg een TTS-integratie toe in Home Assistant.",
    },
    grouping: {
      title: "Spelers",
      sync_volume: "Volume Synchroniseren",
      group_all: "Alles Groeperen",
      ungroup_all: "Alles Loskoppelen",
      unavailable: "Speler is niet beschikbaar",
      no_players: "Geen andere spelers beschikbaar die kunnen groeperen.",
      master: "Master",
      joined: "Gekoppeld",
      available: "Beschikbaar",
      current: "Huidig",
      group_label: "{master}-groep",
      unjoin: "Loskoppelen",
      join: "Koppelen",
      join_with_group: "Koppelen met groep",
      unjoin_from: "Loskoppelen van {master}",
      join_with: "Koppelen met {master}",
      transfer_to_player: "Wachtrij overdragen naar {player}",
      transfer_to_group: "Wachtrij overdragen naar {master}-groep",
      transfer_current_player: "Speelt momenteel hier af",
      transfer_no_queue: "Geen actieve wachtrij om over te dragen",
      transfer_not_ma: "Music Assistant-speler vereist",
      transferring_to: "Wachtrij overdragen naar {player}...",
      transferring_coordinator: "Afspelen overdragen naar {player}...",
      regrouping: "Luidsprekers opnieuw groeperen met {player}...",
      transfer_success: "Wachtrij verzonden naar {player}.",
      standalone: "Vrijstaand",
      search_players: "Zoek spelers om toe te voegen...",
      add_player: "Toevoegen aan sessie",
      add: "Toevoegen",
      remove_player: "Verwijderen uit sessie",
      keep_player: "Behouden in sessie",
      no_search_results: "Geen overeenkomende spelers gevonden",
      transient_session: "Sessiespeler",
      transient_auto: "Afspelende speler",
    },
  },
  search: {
    favorites: "Favorieten",
    recently_played: "Recent Afgespeeld",
    next_up: "Volgende",
    recommendations: "Aanbevelingen",
    radio_mode: "Radiomodus",
    show_track_options: "Nummeropties weergeven",
    play_similar: "Vergelijkbare nummers afspelen",
    similar_loading: "Vergelijkbare nummers zoeken...",
    similar_queued: "Vergelijkbare nummers aan wachtrij toegevoegd",
    close: "Zoeken Sluiten",
    no_results: "Geen resultaten.",
    play_next: "Volgende afspelen",
    replace_play: "Huidige wachtrij vervangen en nu afspelen",
    replace: "Wachtrij vervangen",
    add_queue: "Toevoegen aan einde van de wachtrij",
    move_up: "Omhoog verplaatsen",
    move_down: "Omlaag verplaatsen",
    move_next: "Als volgende afspelen",
    remove: "Verwijderen uit wachtrij",
    clear_queue: "Wachtrij wissen",
    albums: "Albums",
    top_tracks: "Topnummers",
    drag_to_reorder: "Sleep om te herordenen",
    added: "Toegevoegd aan wachtrij!",
    added_to_playlist: "Toegevoegd aan afspeellijst!",
    select_playlist: "Selecteer afspeellijst voor '{track}'",
    add_to_playlist: "Toevoegen aan afspeellijst",
    select_track_for_playlist: "Selecteer het nummer om toe te voegen voor '{track}' van {artist}",
    labels: {
      replace: "Vervangen",
      next: "Volgende",
      replace_next: "Vervang Volgende",
      add: "Toevoegen",
      add_to_playlist: "Toevoegen aan afspeellijst",
    },
    results: "resultaten",
    result: "resultaat",
    filters: {
      all: "Alles",
      artist: "Artiest",
      album: "Album",
      track: "Nummer",
      playlist: "Afspeellijst",
      radio: "Radio",
      music: "Muziek",
      station: "Zender",
      podcast: "Podcast",
      audiobook: "Luisterboek",
      shows: "Shows",
      show: "Show",
    },
    search_artist: "Blader door albums van deze artiest",
    browse_artist: "Albums van {artist} doorzoeken",
    search_album: "Blader door nummers van dit album",
    browse_album: "Tracks van {album} doorzoeken",
    browse_playlist: "Tracks van {playlist} doorzoeken",
    play_collection: "Speel deze collectie af",
    play_collection_error: "Kan deze collectie niet direct afspelen",
    play_item: "{item} afspelen",
  },
  lyrics: {
    finding: "Songteksten zoeken...",
    none_found: "Geen songteksten gevonden",
    not_available: "Songtekst niet beschikbaar",
    instrumental: "Instrumentale Track",
    admin_only_mass:
      "Songteksten ophalen via Music Assistant is alleen voor beheerders. Het wordt aanbevolen om in de kaartconfiguratie over te schakelen naar lrclib.",
    fallback_to_lrclib_non_admin:
      "Niet-beheerder gebruiker gedetecteerd. Terugvallen op lrclib voor het ophalen van songteksten.",
  },
  lyrics_sources: {
    mass_lrclib: "Music Assistant (Terugval naar LRCLIB)",
    mass: "Alleen Music Assistant",
    lrclib: "Alleen LRCLIB",
    lrclib_mass: "LRCLIB (Terugval naar Music Assistant)",
  },
  lyrics_modes: {
    default: "Standaard (Markeren & scrollen)",
    scroll: "Alleen scrollen",
    text: "Alleen tekst",
  },
};
