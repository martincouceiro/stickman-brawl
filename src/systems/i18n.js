// =========================================================================
// INTERNATIONALIZATION (ES / EN) — ZERO DEPENDENCIES
// =========================================================================

const LANG_STORAGE_KEY = 'stickman_brawl_lang_v1';

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch (_) {}
  try {
    const nav = (navigator.language || 'es').toLowerCase();
    return nav.startsWith('en') ? 'en' : 'es';
  } catch (_) {
    return 'es';
  }
}

let currentLang = detectInitialLang();

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  if (lang !== 'es' && lang !== 'en') return currentLang;
  currentLang = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch (_) {}
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = lang;
  }
  return currentLang;
}

export function toggleLang() {
  return setLang(currentLang === 'es' ? 'en' : 'es');
}

const STRINGS = {
  es: {
    // Home
    mode_defense_title: 'Defiende la Torre',
    mode_defense_sub: 'Campaña por actos y jefes',
    mode_endless_title: 'Supervivencia',
    mode_endless_sub: 'Oleadas infinitas y mejoras roguelike',
    mode_skirmish_title: 'Escaramuza vs IA',
    mode_skirmish_sub: 'Elige mapa y derriba el castillo enemigo',
    mode_mp_title: '1v1 con Amigos',
    mode_mp_sub: 'Sala privada por código o QR',

    // Settings modal
    settings_title: 'Ajustes',
    settings_lang_title: 'Idioma',
    settings_lang_sub: 'Español / English',
    settings_lang_btn: 'ES',
    settings_sfx_title: 'Efectos de sonido',
    settings_sfx_sub: 'Espadas, flechas y alertas',
    settings_music_title: 'Música medieval',
    settings_music_sub: 'Melodía de fondo',
    settings_speed_title: 'Velocidad',
    settings_speed_sub: 'Ritmo de las batallas',
    settings_campaign_progress: 'Progreso de Campaña',
    settings_reset_campaign: 'Reiniciar progreso de Campaña',
    settings_reset_confirm: '¿Seguro? Toca otra vez para borrar',
    settings_reset_done: 'Progreso de Campaña reiniciado',
    state_on_m: 'Activado',
    state_on_f: 'Activada',
    state_muted: 'Mudo',
    state_off: 'Off',
    speed_normal: '1x Normal',
    speed_fast: '2x Rápida',

    // HUD & Drawer
    fight_btn: '¡PELEAR!',
    fight_btn_compact: 'Pelear',
    wave_btn: '¡OLEADA {n}!',
    wave_btn_compact: 'Ol.{n}',
    ready_btn: '¡Listo!',
    ready_done_btn: 'Listo ✓',
    phase_combat: 'Combate',
    phase_wave: 'Oleada {n}',
    phase_end: 'Fin',
    pause_banner: 'PAUSA',
    drawer_title: 'Ajustes de partida',
    drawer_map_label: 'Mapa (solo en preparación)',
    map_picker_title: 'Elige Campo de Batalla',
    map_picker_deploy: '¡DESPLEGAR AQUÍ!',
    map_picker_change: 'Cambiar',
    map_tag_pradera: 'Clásico · Árboles',
    map_tag_puentes: '2 Puentes',
    map_tag_bosque: 'Sigilo · Cobertura',
    map_tag_colina: 'Altura +20%',
    map_tag_ruinas: '4 Lagos · Flancos',
    diff_label: 'Dificultad',
    diff_easy: 'Recluta',
    diff_normal: 'Capitán',
    diff_hard: 'Leyenda',
    diff_desc_easy: 'Enemigos más débiles (-15% / +2 oro)',
    diff_desc_normal: 'Batalla equilibrada estándar (100%)',
    diff_desc_hard: 'IA agresiva y enemigos +20% más fuertes',
    drawer_pause: 'Pausa',
    drawer_resume: 'Seguir',
    drawer_fx_on: 'FX: On',
    drawer_fx_off: 'FX: Off',
    drawer_music: 'Música',
    drawer_campaign: 'Mapa de Campaña',
    drawer_mp: 'Sala 1v1 con Amigos',
    drawer_mp_connected: '🟢 Sala {code} (Conectado)',
    drawer_mp_waiting: '⏳ Sala {code} (Esperando...)',
    drawer_reset: 'Reiniciar',
    drawer_home: 'Inicio',
    drag_trash: 'Soltar aquí para quitar (+{n})',
    unit_drag_hint: '· Arrastra para mover',

    // Victory / Defeat
    victory_next_stage: 'Siguiente Nivel',
    victory_next_stage_num: '➡️ Siguiente: Nivel {n}',
    victory_new_battle: 'Nueva Batalla',
    victory_campaign_map: 'Mapa de Campaña',
    victory_home: 'Volver al Menú',
    victory_stage_cleared: '¡Nivel {n} Superado!',
    victory_stage_sub: '{name} · Torre al {pct}% HP.',
    victory_tower_fallen: '¡Torre Caída!',
    victory_tower_sub: 'Nivel {n} ({name}) · Oleada {w}/{max}.',
    victory_blue: '¡Victoria Azul!',
    victory_red: '¡Victoria Roja!',
    victory_win_sub: 'Has derribado el estandarte rival.',
    victory_lose: '¡Derrota!',
    victory_lose_sub: 'El rival ha destruido tu estandarte.',

    // Perk modal
    perk_title: '¡Oleada {n} superada!',
    perk_sub: '+{gold}🪙 recompensa · Supervivientes curados +20%. Elige 1 mejora:',
    perk_applied: '{icon} {name} aplicada',

    // Campaign map & Building modal
    campaign_back: 'Inicio',
    campaign_title: 'Campaña',
    campaign_play: '¡JUGAR!',
    campaign_level: 'Nivel {n}',
    campaign_boss_level: '👑 Nivel {n}',
    campaign_next_badge: '⚔️ Siguiente',
    campaign_waves_meta: '{waves} oleadas · {gold} · {stars}',
    campaign_gold_init: '{n}🪙 inicial',
    bld_free_plot: 'Parcela libre',
    bld_max_level: '★ Nivel MÁX (3/3)',
    bld_level: 'Nivel {n}/3',
    bld_current_label: 'Actual:',
    bld_next_label: 'Siguiente:',
    bld_no_bonus: 'Sin bonus',
    bld_at_max: '¡Al máximo!',
    bld_btn_max: 'Edificio al máximo',
    bld_btn_build: 'Construir ({cost}★)',
    bld_btn_upgrade: 'Mejorar a Nv.{lvl} ({cost}★)',
    bld_btn_need_stars: 'Faltan ★ ({avail}/{cost}★)',
    bld_locked_toast: 'Completa el Nivel {n} para desbloquear esta parcela.',

    // Campaign Meta-Progression (Upgrades, Talents, Unit Unlocks & War Gold)
    upg_btn: 'Mejoras',
    upg_title: 'Cuartel de Mejoras',
    upg_tab_troops: 'Tropas',
    upg_tab_talents: 'Talentos',
    upg_hint: 'Solo aplica en Campaña. Ganas Oro de Guerra incluso al caer.',
    upg_lvl_badge: 'Nv.{lvl}/3',
    upg_max_badge: '★ MÁX',
    upg_troop_bonus: '+{pct}% Vida y Daño',
    upg_healer_bonus: '+{pct}% Vida y Curación',
    upg_troop_next: 'Siguiente: +{pct}%',
    upg_locked_stage: 'Nivel {n}',
    upg_locked_toast: 'Desbloquea esta tropa al llegar al Nivel {n} de Campaña.',
    upg_need_gold: 'Necesitas {cost} de Oro de Guerra.',
    upg_upgraded_toast: '{name} mejorado a Nv.{lvl}!',
    upg_talent_treasury_name: 'Tesoro de Guerra',
    upg_talent_treasury_desc: '+2 oro inicial por nivel en Campaña.',
    upg_talent_bastion_name: 'Bastión Reforzado',
    upg_talent_bastion_desc: '+60 HP máximo a tu Torre por nivel.',
    upg_talent_spoils_name: 'Botín de Batalla',
    upg_talent_spoils_desc: '+20% Oro de Guerra en victorias y derrotas.',
    victory_war_gold: '+{n} Oro de Guerra',
    victory_unlock_unit: '¡Nueva tropa desbloqueada: {name}!',
    act_short_1: 'Acto I',
    act_short_2: 'Acto II',
    act_short_3: 'Acto III',
    act_short_4: 'Acto IV',
    campaign_side_badge: 'Desvío {n}',
    mode_normal: 'Normal',
    mode_heroic: 'Heroico',
    mode_iron: 'Hierro',
    mode_heroic_meta: 'HEROICO · Torre 1 HP · Enemigos +22% · +1★',
    mode_iron_meta: 'HIERRO · 1 mega-oleada · Sin Magos · +1★',
    iron_no_mage_toast: 'Modo Hierro: los Magos están prohibidos en este desafío.',
    act_locked_toast: 'Derrota al Jefe del Acto anterior para desbloquear este Acto.',

    // Multiplayer modal
    mp_title: 'Multijugador 1v1',
    mp_create: 'Crear Sala',
    mp_or_join: 'o únete con código',
    mp_join: 'Unirse',
    mp_share_hint: 'Comparte este código o escanea el QR con el otro móvil:',
    mp_copy_invite: 'Copiar enlace de invitación',
    mp_waiting: 'Esperando a que se una tu rival...',
    mp_connected_title: '¡Conectados!',
    mp_connected_info: 'Sala {code} · {team}',
    mp_team_blue: '🔵 Equipo Azul (Anfitrión)',
    mp_team_red: '🔴 Equipo Rojo (Invitado)',
    mp_blind_hint: 'Ambos preparáis vuestras tropas en secreto y pulsáis <strong>✅ ¡Listo!</strong> para empezar.',
    mp_go_battle: 'Ir al campo de batalla',
    mp_leave: 'Salir de la sala (volver a Solo)',
    mp_banner_rival_ready: 'Rival listo · Pulsa ¡Listo! para empezar',
    mp_banner_blind: '1v1 · Preparación a ciegas (tus tropas están ocultas)',
    mp_toast_connected: 'Conectado a sala {code}',
    mp_toast_left: 'Desconectado de la sala 1v1',
    mp_toast_copied: '📋 Enlace copiado',
    mp_toast_code: 'Código: {code}',
    mp_toast_rematch: 'Solicitando nueva batalla...',
    mp_toast_both_ready: '⚔️ ¡Ambos listos! ¡A la carga!',
    mp_err_no_peerjs: 'No se pudo conectar al servidor. Revisa tu conexión.',
    mp_err_invalid_code: 'Introduce un código de 4 caracteres.',
    mp_err_room_full: 'La sala ya está llena.',
    mp_err_room_not_found: 'No existe la sala "{code}". Comprueba el código.',
    mp_err_connect_failed: 'No se pudo conectar con la sala.',
    mp_err_network: 'Error de red: {detail}',
    mp_err_host_closed: 'El anfitrión cerró la sala.',
    mp_err_rival_left: 'El rival se ha desconectado.',
    mp_err_rival_conn: 'Error de conexión con el rival.',
    mp_err_disconnected: 'Desconectado de la sala.',

    // PC Sidebar & Unit Inspector
    wartable_title: 'MESA DE GUERRA',
    inspector_title: 'Ficha de tropa',
    inspector_key: 'Tecla {n}',
    stat_hp: 'VIDA',
    stat_dmg: 'DAÑO',
    stat_heal: 'CURA',
    stat_range: 'ALCANCE',
    stat_speed: 'VEL.',
    strong_vs: '▲ Fuerte vs:',
    weak_vs: '▼ Débil vs:',
    strong_short: '▲ Fuerte:',
    weak_short: '▼ Débil:',
    synergies_title: 'Sinergias del mazo',
    synergy_active: 'ACTIVA',
    bonuses_title: 'Bonificaciones de batalla',
    bonuses_none: 'Sin bonificaciones activas aún',
    bonuses_kingdom_pill: 'Reino',
    bonuses_kingdom_group: 'Mejoras del Reino',
    bonuses_perks_group: 'Bonificaciones de oleada',
    bonus_tower_stats: 'Torre: {dmg} daño · {rate}s/disparo',
    bonus_troop_hp: '+{pct}% vida a todas las tropas',
    bonus_troop_dmg: '+{pct}% daño y curación a tropas',
    bonus_tower_maxhp: '+{hp} vida máxima de Torre',
    bonus_kb_melee: '+{pct}% HP cuerpo a cuerpo',
    bonus_kb_archer: '+{pct}% daño Arqueros',
    bonus_kb_tower_dmg: '+{pct}% daño de Torre',
    bonus_kb_tower_hp: '+{hp} HP de Torre',
    bonus_kb_magic: '+{pct}% Magia y Curación',
    bonus_kb_units: '{n} tipos de tropa mejorados',
    shortcuts_title: 'Atajos de teclado (PC)',
    shortcut_unit: 'Elegir tropa',
    shortcut_fight: 'Pelear',
    shortcut_pause: 'Pausa',
    shortcut_reset: 'Reiniciar',
    shortcut_mute: 'Silenciar FX',
    shortcut_remove: 'Quitar',
    key_space: 'Espacio',
    key_rclick: 'Clic der.',

    // Toasts
    toast_invalid_deploy: 'Zona de despliegue no válida',
    toast_unit_cap: 'Límite de {n} unidades alcanzado',
    toast_no_gold: '¡No tienes suficiente oro!',
    toast_deploy_first: '¡Despliega al menos una unidad antes!',
    toast_deploy_blue: '¡Despliega al menos una unidad azul abajo!',
    toast_tap_free_pad: 'Toca una casilla táctica libre',
    toast_pad_occupied_prep: 'Casilla ocupada · Arrastra para mover',
    toast_pad_occupied_battle: 'Casilla ocupada · Elige una libre',
    toast_drop_pad: 'Suelta sobre una casilla táctica',
    toast_invalid_move: 'Zona no válida para mover',
    toast_change_map_prep: 'Cambia de mapa en fase de Preparación',
    toast_charge: '⚔️ ¡A la carga!',
    toast_stage_start: '🏰 Nivel {id}: {name}',
    toast_wave_start: '🏰 ¡Oleada {w}: {title}!',
    toast_refunded: 'Reembolsado +{n}🪙',
    map_legend_defense: 'Nv.{id} · Ol.{w}/{max} · {title}',
    map_legend_endless: 'Oleada {w} · {title}',
    endless_best_badge: '★ Récord: Oleada {n}',
    endless_best_short: '★ Ol.{n}',
    endless_new_record: '¡NUEVO RÉCORD!',
    endless_run_over: 'FIN DE SUPERVIVENCIA',
    endless_run_sub: 'Sobreviviste {cleared} oleadas · Récord: {best} · Bajas: {kills}',
    ach_btn_label: 'Logros',
    ach_modal_title: 'Logros del Reino',
    ach_toast_title: '¡Logro Desbloqueado!',
    ach_unlocked_tag: 'LISTO',
    credits_btn: 'Créditos y Licencias',
    credits_title: 'Créditos y Licencias',
    credits_art_title: 'Arte, Mapas y Tropas',
    credits_icons_title: 'Iconos de Interfaz y Logros',
    credits_tech_title: 'Librerías y Fuentes',
    canvas_level_up: '¡NIVEL {n}!',

    // Campaign map ambient dialogues & easter eggs
    map_say_monk_1: '¡La luz nos guarda!',
    map_say_monk_2: 'Paz en la aldea...',
    map_say_miner_1: '¡Una veta de oro!',
    map_say_miner_2: '¡Para el tesoro real!',
    map_say_guard1_1: '¡Fuerte a la vista!',
    map_say_guard1_2: '¡Nadie pasa hoy!',
    map_say_ambush_1: '¡Shhh... ahí vienen!',
    map_say_ambush_2: '¡Emboscada lista!',
    map_say_bridge_1: '¡Este puente cruje!',
    map_say_bridge_2: '¡Peaje o combate!',
    map_say_lumber_1: '¿Oíste un ruido?',
    map_say_lumber_2: '¡A cortar leña!',
    map_say_sniper_1: '¡Te tengo en mira!',
    map_say_sniper_2: '¡Un paso más...!',
    map_say_pit_1: '¡De aquí no pasas!',
    map_say_pit_2: '¡La fosa es nuestra!',
    map_say_citadel_1: '¡La Ciudadela jamás cae!',
    map_say_citadel_2: '¡Por el Rey de Hierro!',
    map_egg_sheep_1: '¡Beee!',
    map_egg_sheep_2: '¡Beee...!',
    map_egg_sheep_3: '¿Otra vez?',
    map_egg_sheep_4: '¡Para ya!',
    map_egg_sheep_boom: '¡BEEE-OOM!',
    map_egg_duck_quack: '¡Cuac!',
    map_egg_duck_boss: '¡Soy el Jefe Secreto!'
  },

  en: {
    // Home
    mode_defense_title: 'Defend the Tower',
    mode_defense_sub: 'Story campaign & bosses',
    mode_endless_title: 'Survival',
    mode_endless_sub: 'Infinite waves & roguelike perks',
    mode_skirmish_title: 'Skirmish vs AI',
    mode_skirmish_sub: 'Pick a map & destroy the enemy castle',
    mode_mp_title: '1v1 with Friends',
    mode_mp_sub: 'Private room via code or QR',

    // Settings modal
    settings_title: 'Settings',
    settings_lang_title: 'Language',
    settings_lang_sub: 'Español / English',
    settings_lang_btn: 'English',
    settings_sfx_title: 'Sound Effects',
    settings_sfx_sub: 'Swords, arrows & alerts',
    settings_music_title: 'Medieval Music',
    settings_music_sub: 'Background melody',
    settings_speed_title: 'Battle Speed',
    settings_speed_sub: 'Combat pace',
    settings_campaign_progress: 'Campaign Progress',
    settings_reset_campaign: 'Reset Campaign Progress',
    settings_reset_confirm: 'Sure? Tap again to erase',
    settings_reset_done: 'Campaign progress reset',
    state_on_m: 'On',
    state_on_f: 'On',
    state_muted: 'Muted',
    state_off: 'Off',
    speed_normal: '1x Normal',
    speed_fast: '2x Fast',

    // HUD & Drawer
    fight_btn: 'FIGHT!',
    fight_btn_compact: 'Fight',
    wave_btn: 'WAVE {n}!',
    wave_btn_compact: 'W.{n}',
    ready_btn: 'Ready!',
    ready_done_btn: 'Ready ✓',
    phase_combat: 'Battle',
    phase_wave: 'Wave {n}',
    phase_end: 'End',
    pause_banner: 'PAUSED',
    drawer_title: 'Match Settings',
    drawer_map_label: 'Map (prep phase only)',
    map_picker_title: 'Choose Battlefield',
    map_picker_deploy: 'DEPLOY HERE!',
    map_picker_change: 'Change',
    map_tag_pradera: 'Classic · Trees',
    map_tag_puentes: '2 Bridges',
    map_tag_bosque: 'Stealth · Cover',
    map_tag_colina: 'High Ground +20%',
    map_tag_ruinas: '4 Lakes · Flanks',
    diff_label: 'Difficulty',
    diff_easy: 'Recruit',
    diff_normal: 'Captain',
    diff_hard: 'Legend',
    diff_desc_easy: 'Weaker enemies (-15% / +2 gold)',
    diff_desc_normal: 'Standard balanced battle (100%)',
    diff_desc_hard: 'Aggressive AI & +20% stronger enemies',
    drawer_pause: 'Pause',
    drawer_resume: 'Resume',
    drawer_fx_on: 'FX: On',
    drawer_fx_off: 'FX: Off',
    drawer_music: 'Music',
    drawer_campaign: 'Campaign Map',
    drawer_mp: '1v1 Room with Friends',
    drawer_mp_connected: '🟢 Room {code} (Connected)',
    drawer_mp_waiting: '⏳ Room {code} (Waiting...)',
    drawer_reset: 'Restart',
    drawer_home: 'Home',
    drag_trash: 'Drop here to remove (+{n})',
    unit_drag_hint: '· Drag to move',

    // Victory / Defeat
    victory_next_stage: 'Next Stage',
    victory_next_stage_num: '➡️ Next: Stage {n}',
    victory_new_battle: 'New Battle',
    victory_campaign_map: 'Campaign Map',
    victory_home: 'Back to Menu',
    victory_stage_cleared: 'Stage {n} Cleared!',
    victory_stage_sub: '{name} · Tower at {pct}% HP.',
    victory_tower_fallen: 'Tower Fallen!',
    victory_tower_sub: 'Stage {n} ({name}) · Wave {w}/{max}.',
    victory_blue: 'Blue Victory!',
    victory_red: 'Red Victory!',
    victory_win_sub: 'You destroyed the enemy banner.',
    victory_lose: 'Defeat!',
    victory_lose_sub: 'The enemy destroyed your banner.',

    // Perk modal
    perk_title: 'Wave {n} Cleared!',
    perk_sub: '+{gold}🪙 reward · Survivors healed +20%. Pick 1 upgrade:',
    perk_applied: '{icon} {name} applied',

    // Campaign map & Building modal
    campaign_back: 'Home',
    campaign_title: 'Campaign',
    campaign_play: 'PLAY!',
    campaign_level: 'Stage {n}',
    campaign_boss_level: '👑 Stage {n}',
    campaign_next_badge: '⚔️ Next',
    campaign_waves_meta: '{waves} waves · {gold} · {stars}',
    campaign_gold_init: '{n}🪙 start',
    bld_free_plot: 'Empty plot',
    bld_max_level: '★ MAX Level (3/3)',
    bld_level: 'Level {n}/3',
    bld_current_label: 'Current:',
    bld_next_label: 'Next:',
    bld_no_bonus: 'No bonus',
    bld_at_max: 'Maxed out!',
    bld_btn_max: 'Building maxed',
    bld_btn_build: 'Build ({cost}★)',
    bld_btn_upgrade: 'Upgrade to Lv.{lvl} ({cost}★)',
    bld_btn_need_stars: 'Need ★ ({avail}/{cost}★)',
    bld_locked_toast: 'Complete Stage {n} to unlock this plot.',

    // Campaign Meta-Progression (Upgrades, Talents, Unit Unlocks & War Gold)
    upg_btn: 'Upgrades',
    upg_title: 'War Upgrades',
    upg_tab_troops: 'Troops',
    upg_tab_talents: 'Talents',
    upg_hint: 'Campaign only. Earn War Gold from every battle, even in defeat.',
    upg_lvl_badge: 'Lv.{lvl}/3',
    upg_max_badge: '★ MAX',
    upg_troop_bonus: '+{pct}% HP & DMG',
    upg_healer_bonus: '+{pct}% HP & Heal',
    upg_troop_next: 'Next: +{pct}%',
    upg_locked_stage: 'Stage {n}',
    upg_locked_toast: 'Unlocks when reaching Campaign Stage {n}.',
    upg_need_gold: 'Need {cost} War Gold.',
    upg_upgraded_toast: '{name} upgraded to Lv.{lvl}!',
    upg_talent_treasury_name: 'War Treasury',
    upg_talent_treasury_desc: '+2 starting gold per level in Campaign.',
    upg_talent_bastion_name: 'Fortified Bastion',
    upg_talent_bastion_desc: '+60 max Tower HP per level.',
    upg_talent_spoils_name: 'Battle Spoils',
    upg_talent_spoils_desc: '+20% War Gold from victories & defeats.',
    victory_war_gold: '+{n} War Gold',
    victory_unlock_unit: 'New troop unlocked: {name}!',
    act_short_1: 'Act I',
    act_short_2: 'Act II',
    act_short_3: 'Act III',
    act_short_4: 'Act IV',
    campaign_side_badge: 'Side {n}',
    mode_normal: 'Normal',
    mode_heroic: 'Heroic',
    mode_iron: 'Iron',
    mode_heroic_meta: 'HEROIC · 1 HP Tower · Enemies +22% · +1★',
    mode_iron_meta: 'IRON · 1 mega-wave · No Mages · +1★',
    iron_no_mage_toast: 'Iron Mode: Mages are forbidden in this challenge.',
    act_locked_toast: 'Defeat the previous Act Boss to unlock this Act.',

    // Multiplayer modal
    mp_title: '1v1 Multiplayer',
    mp_create: 'Create Room',
    mp_or_join: 'or join with code',
    mp_join: 'Join',
    mp_share_hint: 'Share this code or scan the QR with the other device:',
    mp_copy_invite: 'Copy invite link',
    mp_waiting: 'Waiting for your rival to join...',
    mp_connected_title: 'Connected!',
    mp_connected_info: 'Room {code} · {team}',
    mp_team_blue: '🔵 Blue Team (Host)',
    mp_team_red: '🔴 Red Team (Guest)',
    mp_blind_hint: 'Both prepare troops in secret and press <strong>✅ Ready!</strong> to start.',
    mp_go_battle: 'Go to battlefield',
    mp_leave: 'Leave room (back to Solo)',
    mp_banner_rival_ready: 'Rival ready · Press Ready! to start',
    mp_banner_blind: '1v1 · Blind prep (your troops are hidden)',
    mp_toast_connected: 'Connected to room {code}',
    mp_toast_left: 'Disconnected from 1v1 room',
    mp_toast_copied: '📋 Link copied',
    mp_toast_code: 'Code: {code}',
    mp_toast_rematch: 'Requesting rematch...',
    mp_toast_both_ready: '⚔️ Both ready! Charge!',
    mp_err_no_peerjs: 'Could not reach the server. Check your internet connection.',
    mp_err_invalid_code: 'Enter a 4-character room code.',
    mp_err_room_full: 'This room is already full.',
    mp_err_room_not_found: 'Room "{code}" not found. Check the code.',
    mp_err_connect_failed: 'Could not connect to the room.',
    mp_err_network: 'Network error: {detail}',
    mp_err_host_closed: 'The host closed the room.',
    mp_err_rival_left: 'Your rival disconnected.',
    mp_err_rival_conn: 'Connection error with rival.',
    mp_err_disconnected: 'Disconnected from room.',

    // PC Sidebar & Unit Inspector
    wartable_title: 'WAR TABLE',
    inspector_title: 'Unit Card',
    inspector_key: 'Key {n}',
    stat_hp: 'HP',
    stat_dmg: 'DMG',
    stat_heal: 'HEAL',
    stat_range: 'RANGE',
    stat_speed: 'SPD',
    strong_vs: '▲ Strong vs:',
    weak_vs: '▼ Weak vs:',
    strong_short: '▲ Strong:',
    weak_short: '▼ Weak:',
    synergies_title: 'Deck Synergies',
    synergy_active: 'ACTIVE',
    bonuses_title: 'Battle Bonuses',
    bonuses_none: 'No active bonuses yet',
    bonuses_kingdom_pill: 'Kingdom',
    bonuses_kingdom_group: 'Kingdom Upgrades',
    bonuses_perks_group: 'Wave Bonuses',
    bonus_tower_stats: 'Tower: {dmg} dmg · {rate}s/shot',
    bonus_troop_hp: '+{pct}% HP to all troops',
    bonus_troop_dmg: '+{pct}% troop damage & healing',
    bonus_tower_maxhp: '+{hp} max Tower HP',
    bonus_kb_melee: '+{pct}% melee HP',
    bonus_kb_archer: '+{pct}% Archer damage',
    bonus_kb_tower_dmg: '+{pct}% Tower damage',
    bonus_kb_tower_hp: '+{hp} Tower HP',
    bonus_kb_magic: '+{pct}% Magic & Healing',
    bonus_kb_units: '{n} upgraded troop types',
    shortcuts_title: 'Keyboard Shortcuts (PC)',
    shortcut_unit: 'Pick unit',
    shortcut_fight: 'Fight',
    shortcut_pause: 'Pause',
    shortcut_reset: 'Restart',
    shortcut_mute: 'Mute FX',
    shortcut_remove: 'Remove',
    key_space: 'Space',
    key_rclick: 'Right-click',

    // Toasts
    toast_invalid_deploy: 'Invalid deploy zone',
    toast_unit_cap: 'Unit limit of {n} reached',
    toast_no_gold: 'Not enough gold!',
    toast_deploy_first: 'Deploy at least one unit first!',
    toast_deploy_blue: 'Deploy at least one blue unit below!',
    toast_tap_free_pad: 'Tap an empty tactical pad',
    toast_pad_occupied_prep: 'Pad occupied · Drag to move',
    toast_pad_occupied_battle: 'Pad occupied · Pick an empty one',
    toast_drop_pad: 'Drop onto a tactical pad',
    toast_invalid_move: 'Invalid move zone',
    toast_change_map_prep: 'Change map during Prep phase',
    toast_charge: '⚔️ Charge!',
    toast_stage_start: '🏰 Stage {id}: {name}',
    toast_wave_start: '🏰 Wave {w}: {title}!',
    toast_refunded: 'Refunded +{n}🪙',
    map_legend_defense: 'St.{id} · W.{w}/{max} · {title}',
    map_legend_endless: 'Wave {w} · {title}',
    endless_best_badge: '★ Record: Wave {n}',
    endless_best_short: '★ W.{n}',
    endless_new_record: 'NEW RECORD!',
    endless_run_over: 'SURVIVAL OVER',
    endless_run_sub: 'Survived {cleared} waves · Best: {best} · Kills: {kills}',
    ach_btn_label: 'Badges',
    ach_modal_title: 'Kingdom Achievements',
    ach_toast_title: 'Achievement Unlocked!',
    ach_unlocked_tag: 'DONE',
    credits_btn: 'Credits & Licenses',
    credits_title: 'Credits & Licenses',
    credits_art_title: 'Art, Maps & Units',
    credits_icons_title: 'UI & Achievement Icons',
    credits_tech_title: 'Libraries & Fonts',
    canvas_level_up: 'LEVEL {n}!',

    // Campaign map ambient dialogues & easter eggs
    map_say_monk_1: 'The light protects us!',
    map_say_monk_2: 'Peace in the village...',
    map_say_miner_1: 'A vein of pure gold!',
    map_say_miner_2: 'For the royal treasury!',
    map_say_guard1_1: 'Fort up ahead!',
    map_say_guard1_2: 'None shall pass today!',
    map_say_ambush_1: 'Shhh... here they come!',
    map_say_ambush_2: 'Ambush is ready!',
    map_say_bridge_1: 'This bridge creaks!',
    map_say_bridge_2: 'Pay toll or fight!',
    map_say_lumber_1: 'Did you hear that?',
    map_say_lumber_2: 'Time to chop wood!',
    map_say_sniper_1: 'Got you in my sights!',
    map_say_sniper_2: 'One more step...!',
    map_say_pit_1: 'You shall not pass!',
    map_say_pit_2: 'The pit is ours!',
    map_say_citadel_1: 'The Citadel never falls!',
    map_say_citadel_2: 'For the Iron King!',
    map_egg_sheep_1: 'Baaa!',
    map_egg_sheep_2: 'Baaa...!',
    map_egg_sheep_3: 'Again?!',
    map_egg_sheep_4: 'Stop that!',
    map_egg_sheep_boom: 'BAA-OOM!',
    map_egg_duck_quack: 'Quack!',
    map_egg_duck_boss: 'I\'m the Secret Boss!'
  }
};

export function t(key, vars = null) {
  const dict = STRINGS[currentLang] || STRINGS.es;
  let str = dict[key] ?? STRINGS.es[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

const MAPS_I18N = {
  es: {
    pradera: { name: 'Pradera del Alba', short: 'Pradera', legend: 'Pradera: Campo abierto con arboledas · Árboles = cobertura (-30% flechas, +15% alcance Arquero).' },
    puentes: { name: 'Río Quebrado', short: 'Puentes', legend: 'Río Quebrado: Tropas cruzan los 2 puentes; flechas, magia y Asesinos cruzan el río.' },
    bosque: { name: 'Bosque Profundo', short: 'Bosque', legend: 'Bosque Profundo: Arbustos = sigilo · Árboles y rocas cubren de flechas.' },
    colina: { name: 'Riscos Gemelos', short: 'Riscos', legend: 'Riscos Gemelos: Riscos elevados dan +20% alcance · Árboles y rocas dan cobertura.' },
    ruinas: { name: 'Valle de los Lagos', short: 'Lagos', legend: 'Valle de los Lagos: Los lagos bloquean el paso; flechas, magia y Asesinos cruzan el agua.' }
  },
  en: {
    pradera: { name: 'Dawn Meadow', short: 'Meadow', legend: 'Meadow: Open field with groves · Trees = cover (-30% arrows, +15% Archer range).' },
    puentes: { name: 'Split River', short: 'Bridges', legend: 'Split River: Troops cross the 2 bridges; arrows, magic & Assassins cross the river.' },
    bosque: { name: 'Deep Woods', short: 'Woods', legend: 'Deep Woods: Bushes = stealth · Trees & rocks shield against arrows.' },
    colina: { name: 'Twin Cliffs', short: 'Cliffs', legend: 'Twin Cliffs: Elevated cliffs grant +20% range · Trees & rocks provide cover.' },
    ruinas: { name: 'Lake Valley', short: 'Lakes', legend: 'Lake Valley: Lakes block ground troops; arrows, magic & Assassins cross water.' }
  }
};

export function tMap(mapKey) {
  const dict = MAPS_I18N[currentLang] || MAPS_I18N.es;
  return dict[mapKey] || dict.pradera;
}

const UNITS_I18N = {
  es: {
    espadachin: {
      name: 'Espadachín',
      shortDesc: 'Rápido',
      role: 'Cuerpo a cuerpo rápido',
      strong: 'Arquero, Mago (al acercarse)',
      weak: 'Lancero, Mago (en grupo)',
      special: 'Barato y veloz. Con 4+ activa Horda (+25% vel.).'
    },
    escudero: {
      name: 'Escudero',
      shortDesc: '-50% flechas',
      role: 'Tanque frontal',
      strong: 'Arquero (-50% daño de flechas)',
      weak: 'Mago (daño en área)',
      special: 'Protege la línea y activa Falange, Círculo Arcano y Muro.'
    },
    lancero: {
      name: 'Lancero',
      shortDesc: 'x2 rápidos',
      role: 'Anticarga / Alcance medio',
      strong: 'Espadachín, Asesino (x2 daño a rápidos)',
      weak: 'Arquero',
      special: 'Con 2+ activa Barrera de acero (empuja 15px).'
    },
    arquero: {
      name: 'Arquero',
      shortDesc: 'Distancia',
      role: 'Tirador a distancia',
      strong: 'Lancero, Espadachín',
      weak: 'Escudero, Asesino',
      special: 'Gran alcance (240px). +25% cadencia con Falange.'
    },
    mago: {
      name: 'Mago',
      shortDesc: 'Área 60px',
      role: 'Artillería en área',
      strong: 'Grupos grandes, Escuderos',
      weak: 'Asesino, Arquero',
      special: 'Explosión de 60px. Recibe +40 escudo con 2 Escuderos.'
    },
    asesino: {
      name: 'Asesino',
      shortDesc: 'Salta atrás',
      role: 'Flanqueador de retaguardia',
      strong: 'Arquero, Mago, Curandero',
      weak: 'Lancero (recibe x2 daño)',
      special: 'Salta sobre el frente y cae sobre la retaguardia rival.'
    },
    curandero: {
      name: 'Curandero',
      shortDesc: 'Cura +15',
      role: 'Soporte / Sanación',
      strong: 'Acompañando Escuderos',
      weak: 'Asesino',
      special: 'No ataca; cura +15 HP al aliado más herido (+30% a Escuderos con Muro).'
    }
  },
  en: {
    espadachin: {
      name: 'Swordsman',
      shortDesc: 'Fast',
      role: 'Fast melee fighter',
      strong: 'Archer, Mage (up close)',
      weak: 'Lancer, Mage (in groups)',
      special: 'Cheap & swift. With 4+ triggers Horde (+25% speed).'
    },
    escudero: {
      name: 'Shieldbearer',
      shortDesc: '-50% arrows',
      role: 'Frontline tank',
      strong: 'Archer (-50% arrow damage)',
      weak: 'Mage (splash damage)',
      special: 'Holds the line and activates Phalanx, Arcane Circle & Wall.'
    },
    lancero: {
      name: 'Lancer',
      shortDesc: 'x2 fast',
      role: 'Anti-charge / Mid-range',
      strong: 'Swordsman, Assassin (x2 dmg vs fast)',
      weak: 'Archer',
      special: 'With 2+ triggers Steel Wall (15px knockback).'
    },
    arquero: {
      name: 'Archer',
      shortDesc: 'Ranged',
      role: 'Long-range marksman',
      strong: 'Lancer, Swordsman',
      weak: 'Shieldbearer, Assassin',
      special: 'Long reach (240px). +25% fire rate with Phalanx.'
    },
    mago: {
      name: 'Mage',
      shortDesc: '60px AoE',
      role: 'Area artillery',
      strong: 'Large groups, Shieldbearers',
      weak: 'Assassin, Archer',
      special: '60px blast radius. Gains +40 shield with 2 Shieldbearers.'
    },
    asesino: {
      name: 'Assassin',
      shortDesc: 'Leaps back',
      role: 'Backline flanker',
      strong: 'Archer, Mage, Healer',
      weak: 'Lancer (takes x2 damage)',
      special: 'Leaps over the front and strikes the enemy backline.'
    },
    curandero: {
      name: 'Healer',
      shortDesc: 'Heal +15',
      role: 'Support / Healing',
      strong: 'Paired with Shieldbearers',
      weak: 'Assassin',
      special: 'Does not attack; heals +15 HP to lowest ally (+30% on Shieldbearers with Wall).'
    }
  }
};

export function tUnit(typeId) {
  const dict = UNITS_I18N[currentLang] || UNITS_I18N.es;
  return dict[typeId] || dict.espadachin;
}

const SYNERGIES_I18N = {
  es: {
    falange: { name: 'Falange', desc: 'Arqueros +25% vel. ataque' },
    horda: { name: 'Horda', desc: 'Espadachines +25% vel.' },
    barrera: { name: 'Barrera de acero', desc: 'Lanceros empujan 15px' },
    arcano: { name: 'Círculo arcano', desc: 'Mago +40 Escudo' },
    emboscada: { name: 'Emboscada', desc: 'Asesino 1er golpe x1.5' },
    muro: { name: 'Muro inmortal', desc: 'Curandero +30% a Escuderos' }
  },
  en: {
    falange: { name: 'Phalanx', desc: 'Archers +25% attack speed' },
    horda: { name: 'Horde', desc: 'Swordsmen +25% move speed' },
    barrera: { name: 'Steel Wall', desc: 'Lancers knockback 15px' },
    arcano: { name: 'Arcane Circle', desc: 'Mage +40 Shield' },
    emboscada: { name: 'Ambush', desc: 'Assassin 1st hit x1.5' },
    muro: { name: 'Immortal Wall', desc: 'Healer +30% to Shieldbearers' }
  }
};

export function tSynergy(key) {
  const dict = SYNERGIES_I18N[currentLang] || SYNERGIES_I18N.es;
  return dict[key] || { name: key, desc: '' };
}

const PERKS_I18N = {
  es: {
    gold: { name: 'Arcas Llenas', desc: 'Recibes +8🪙 al instante para reforzar tus líneas.' },
    repair: { name: 'Muros de Piedra', desc: 'Repara +90 HP de tu Torre y aumenta su vida máxima en +35.' },
    tower_power: { name: 'Flechas de Fuego', desc: 'Tu Torre inflige +50% daño y dispara 25% más rápido.' },
    tower_rate: { name: 'Torre Veloz', desc: 'La Torre dispara flechas un +25% más rápido.' },
    tower_dmg: { name: 'Flechas Pesadas', desc: 'La Torre inflige +6 de daño por flecha.' },
    gold_bonus: { name: 'Cofre de Guerra', desc: 'Recibe +4🪙 de oro inmediato para reclutar.' },
    troop_hp: { name: 'Forja Pesada', desc: '+15% de vida máxima a tus tropas actuales y futuras.' },
    troop_dmg: { name: 'Filo Afilado', desc: '+15% de daño y curación a todas tus tropas.' },
    heal_all: { name: 'Bendición', desc: 'Cura al 100% a todas tus tropas supervivientes.' }
  },
  en: {
    gold: { name: 'Full Coffers', desc: 'Gain +8🪙 immediately to reinforce your lines.' },
    repair: { name: 'Stone Walls', desc: 'Restore +90 Tower HP and increase max HP by +35.' },
    tower_power: { name: 'Fire Arrows', desc: 'Your Tower deals +50% damage and fires 25% faster.' },
    tower_rate: { name: 'Swift Tower', desc: 'Tower fires arrows +25% faster.' },
    tower_dmg: { name: 'Heavy Arrows', desc: 'Tower deals +6 damage per arrow.' },
    gold_bonus: { name: 'War Chest', desc: 'Gain +4🪙 gold immediately to recruit.' },
    troop_hp: { name: 'Heavy Forge', desc: '+15% max HP to current and future troops.' },
    troop_dmg: { name: 'Keen Edge', desc: '+15% damage and healing for all troops.' },
    heal_all: { name: 'Blessing', desc: 'Heal all surviving troops to 100% HP.' }
  }
};

export function tPerk(perkId) {
  const dict = PERKS_I18N[currentLang] || PERKS_I18N.es;
  return dict[perkId] || { name: perkId, desc: '' };
}

const BUILDINGS_I18N = {
  es: {
    aldea: {
      name: 'Aldea de la Pradera',
      desc: 'Aumenta el oro inicial en todos los niveles de Campaña.',
      bonusLabels: ['+2🪙 oro inicial', '+4🪙 oro inicial', '+6🪙 oro inicial']
    },
    cuartel: {
      name: 'Cuartel del Río',
      desc: 'Refuerza la vida de Espadachines, Escuderos, Lanceros y Asesinos.',
      bonusLabels: ['+8% HP cuerpo a cuerpo', '+16% HP cuerpo a cuerpo', '+24% HP cuerpo a cuerpo']
    },
    galeria: {
      name: 'Galería del Bosque',
      desc: 'Mejora el daño de tus Arqueros y las flechas de tu Torre.',
      bonusLabels: ['+10% daño Arqueros y Torre', '+20% daño Arqueros y Torre', '+30% daño Arqueros y Torre']
    },
    monasterio: {
      name: 'Monasterio Alto',
      desc: 'Potencia el poder arcano de Magos y la sanación de Curanderos.',
      bonusLabels: ['+15% Curación y Magia', '+30% Curación y Magia', '+45% Curación y Magia']
    },
    bastion: {
      name: 'Bastión Real',
      desc: 'Fortifica los muros de tu Torre defensiva en toda la Campaña.',
      bonusLabels: ['+60 HP a tu Torre', '+120 HP a tu Torre', '+200 HP a tu Torre']
    }
  },
  en: {
    aldea: {
      name: 'Meadow Village',
      desc: 'Increases starting gold across all Campaign stages.',
      bonusLabels: ['+2🪙 starting gold', '+4🪙 starting gold', '+6🪙 starting gold']
    },
    cuartel: {
      name: 'River Barracks',
      desc: 'Boosts HP for Swordsmen, Shieldbearers, Lancers & Assassins.',
      bonusLabels: ['+8% melee HP', '+16% melee HP', '+24% melee HP']
    },
    galeria: {
      name: 'Forest Archery',
      desc: 'Boosts damage for your Archers and Tower arrows.',
      bonusLabels: ['+10% Archer & Tower dmg', '+20% Archer & Tower dmg', '+30% Archer & Tower dmg']
    },
    monasterio: {
      name: 'High Monastery',
      desc: 'Empowers Mages\' arcane blasts and Healers\' restoration.',
      bonusLabels: ['+15% Healing & Magic', '+30% Healing & Magic', '+45% Healing & Magic']
    },
    bastion: {
      name: 'Royal Bastion',
      desc: 'Fortifies your defensive Tower walls across the Campaign.',
      bonusLabels: ['+60 Tower HP', '+120 Tower HP', '+200 Tower HP']
    }
  }
};

export function tBuilding(buildingId) {
  const dict = BUILDINGS_I18N[currentLang] || BUILDINGS_I18N.es;
  return dict[buildingId] || dict.aldea;
}

const REGIONS_I18N = {
  es: {
    pradera: 'Pradera del Alba',
    puentes: 'Puentes de Piedragris',
    bosque: 'Sendas de Sombra',
    colina: 'Desfiladero',
    ruinas: 'Bastión de Hierro'
  },
  en: {
    pradera: 'Dawn Meadow',
    puentes: 'Greystone Bridges',
    bosque: 'Shadow Trails',
    colina: 'High Pass',
    ruinas: 'Iron Bastion'
  }
};

export function tRegion(biomeId) {
  const dict = REGIONS_I18N[currentLang] || REGIONS_I18N.es;
  return dict[biomeId] || biomeId;
}

const STAGES_EN = {
  1:  { name: 'Dawn Trail', waves: ['Raiders', 'Escort', 'Final Assault'] },
  2:  { name: 'Mill Bend', waves: ['Vanguard', 'Swift Horde', 'Formation'] },
  3:  { name: 'Oak Ford', waves: ['Scouts', 'Firm Line', 'Oak Charge'] },
  4:  { name: 'BOSS: Green Fort', waves: ['Outriders', 'Green Wall', 'BOSS: Dawn Lord'] },
  5:  { name: 'Smuggler Cove', waves: ['Corsairs', 'Ambush', 'Final Spoils'] },
  6:  { name: 'Forgotten Tower', waves: ['Watchmen', 'High Assault', 'Last Guard'] },
  7:  { name: 'North Pier', waves: ['Twin Crossing', 'Water Leap', 'Armored Bridge'] },
  8:  { name: 'Twin Bridges', waves: ['Spears & Steel', 'River Charge', 'Night Pincer', 'Bridge Siege'] },
  9:  { name: 'River Storm', waves: ['Iron Wave', 'River Shadows', 'Grey Phalanx', 'Final Storm'] },
  10: { name: 'BOSS: King\'s Crossing', waves: ['Royal Escort', 'Ford Daggers', 'Bridge Wall', 'BOSS: River Captain'] },
  11: { name: 'Toll Island', waves: ['Mercenaries', 'Armored', 'Final Toll'] },
  12: { name: 'Broken Dam', waves: ['Breach', 'Avalanche', 'Containment'] },
  13: { name: 'Dark Edge', waves: ['Shadows', 'Hunters', 'Heavy Guard', 'Green Fury'] },
  14: { name: 'Cursed Thicket', waves: ['Ambush', 'Living Wall', 'Dark Blade', 'Forest Fury'] },
  15: { name: 'Gorge Rampart', waves: ['Summit Assault', 'Pass Wave', 'Heavy Ram', 'Supreme Phalanx'] },
  16: { name: 'BOSS: Shield Captain', waves: ['Heavy Vanguard', 'Daggers in Mist', 'Steel Wall', 'BOSS: Shield Captain'] },
  17: { name: 'Wolf Den', waves: ['The Pack', 'The Hunt', 'Shadow Alpha'] },
  18: { name: 'Hill Altar', waves: ['Guardians', 'Onslaught', 'Altar Trial'] },
  19: { name: 'Broken Wall', waves: ['Mud Horde', 'Broken Walls', 'Mire Assassins', 'Ancient Legion'] },
  20: { name: 'Ancient Swamp', waves: ['Mire & Steel', 'Swamp Shadows', 'Royal Charge', 'Final Clash'] },
  21: { name: 'Iron Bastion', waves: ['Imperial Vanguard', 'Royal Shadows', 'Spear Wall', 'Iron Assault'] },
  22: { name: 'FINAL BOSS: Ashen Citadel', waves: ['Imperial Vanguard', 'Royal Shadows', 'Spear Wall', 'Ashen Assault', 'FINAL BOSS: Warlords'] },
  23: { name: 'Siege Pit', waves: ['The Pit', 'Relentless', 'Pit Lords'] },
  24: { name: 'Kings\' Tower', waves: ['Eternal Guard', 'Royal Shadow', 'Judgment of Kings'] }
};

export function tStageName(stage) {
  if (currentLang === 'en' && STAGES_EN[stage.id]) return STAGES_EN[stage.id].name;
  return stage.name;
}

export function tWaveTitle(stage, waveIdx) {
  if (currentLang === 'en' && STAGES_EN[stage.id]?.waves[waveIdx]) {
    return STAGES_EN[stage.id].waves[waveIdx];
  }
  return stage.waves[waveIdx]?.title || '';
}

export function tWavePreview(stage, waveIdx) {
  const raw = stage.waves[waveIdx]?.preview || '';
  if (currentLang !== 'en') return raw;
  return raw
    .replaceAll('Jefe Escudero', 'Shield Boss')
    .replaceAll('Jefe Lancero', 'Lancer Boss')
    .replaceAll('Espadachines', 'Swordsmen')
    .replaceAll('Escuderos', 'Shieldbearers')
    .replaceAll('Lanceros', 'Lancers')
    .replaceAll('Asesinos', 'Assassins');
}

const ACHIEVEMENTS_I18N = {
  es: {
    first_blood:      { name: 'Primera Victoria',       desc: 'Gana tu primera batalla en cualquier modo.' },
    veteran_10:       { name: 'Comandante Veterano',    desc: 'Gana 10 batallas en cualquier modo.' },
    warlord_25:       { name: 'Señor de la Guerra',     desc: 'Gana 25 batallas en cualquier modo.' },
    slayer_100:       { name: 'Cazador de Hordas',      desc: 'Derrota a 100 enemigos en total.' },
    slayer_500:       { name: 'Leyenda del Acero',      desc: 'Derrota a 500 enemigos en total.' },
    slayer_2000:      { name: 'Azote de Ejércitos',     desc: 'Derrota a 2.000 enemigos en total.' },
    campaign_act1:    { name: 'Héroe del Alba',         desc: 'Derrota al Jefe del Acto I (Nivel 4).' },
    campaign_act2:    { name: 'Señor de los Puentes',   desc: 'Derrota al Jefe del Acto II (Nivel 10).' },
    campaign_act3:    { name: 'Caminante de Sombras',   desc: 'Derrota al Jefe del Acto III (Nivel 16).' },
    campaign_act4:    { name: 'Conquistador de Hierro', desc: 'Derrota al Jefe Final del Acto IV (Nivel 22).' },
    secret_boss:      { name: 'Rey de Reyes',           desc: 'Conquista la Torre de los Reyes (Nivel secreto 24).' },
    stars_30:         { name: 'Coleccionista Real',     desc: 'Consigue 30 estrellas en Campaña.' },
    stars_60:         { name: 'Gloria Imperial',        desc: 'Consigue 60 estrellas en Campaña.' },
    flawless_6:       { name: 'Defensa Impecable',      desc: 'Completa 6 niveles de Campaña con 3 estrellas.' },
    heroic_clear:     { name: 'Corazón Heroico',        desc: 'Completa cualquier nivel en modo Heroico.' },
    iron_clear:       { name: 'Voluntad de Hierro',     desc: 'Completa cualquier nivel en modo Hierro.' },
    master_architect: { name: 'Maestro Arquitecto',     desc: 'Mejora edificios del Reino 5 veces en total.' },
    blacksmith_max:   { name: 'Forja Legendaria',       desc: 'Lleva cualquier tropa al Nivel 3 en la Armería.' },
    royal_patron:     { name: 'Mecenas del Reino',      desc: 'Desbloquea 3 niveles de Talentos del Reino.' },
    endless_5:        { name: 'Superviviente',          desc: 'Sobrevive 5 oleadas en Supervivencia.' },
    endless_10:       { name: 'Muralla Eterna',         desc: 'Sobrevive 10 oleadas en Supervivencia.' },
    endless_20:       { name: 'Inmortal',               desc: 'Sobrevive 20 oleadas en Supervivencia.' },
    endless_30:       { name: 'Bastión Infinito',       desc: 'Sobrevive 30 oleadas en Supervivencia.' },
    synergy_master:   { name: 'Maestro Táctico',        desc: 'Activa 3 o más sinergias a la vez en batalla.' },
    sheep_bomber:     { name: 'Pastor Explosivo',       desc: 'Descubre el secreto explosivo de las ovejas.' }
  },
  en: {
    first_blood:      { name: 'First Victory',        desc: 'Win your first battle in any mode.' },
    veteran_10:       { name: 'Veteran Commander',    desc: 'Win 10 battles in any mode.' },
    warlord_25:       { name: 'Warlord of the Realm', desc: 'Win 25 battles in any mode.' },
    slayer_100:       { name: 'Horde Slayer',         desc: 'Defeat 100 enemy units in total.' },
    slayer_500:       { name: 'Steel Legend',         desc: 'Defeat 500 enemy units in total.' },
    slayer_2000:      { name: 'Scourge of Armies',    desc: 'Defeat 2,000 enemy units in total.' },
    campaign_act1:    { name: 'Hero of the Dawn',     desc: 'Defeat the Act I Boss (Stage 4).' },
    campaign_act2:    { name: 'Lord of the Bridges',  desc: 'Defeat the Act II Boss (Stage 10).' },
    campaign_act3:    { name: 'Shadow Walker',        desc: 'Defeat the Act III Boss (Stage 16).' },
    campaign_act4:    { name: 'Iron Conqueror',       desc: 'Defeat the Act IV Final Boss (Stage 22).' },
    secret_boss:      { name: 'King of Kings',        desc: 'Conquer the Tower of Kings (Secret Stage 24).' },
    stars_30:         { name: 'Royal Collector',      desc: 'Earn 30 stars in Campaign.' },
    stars_60:         { name: 'Imperial Glory',       desc: 'Earn 60 stars in Campaign.' },
    flawless_6:       { name: 'Flawless Defense',     desc: 'Clear 6 Campaign stages with 3 stars.' },
    heroic_clear:     { name: 'Heroic Heart',         desc: 'Clear any Campaign stage on Heroic mode.' },
    iron_clear:       { name: 'Iron Will',            desc: 'Clear any Campaign stage on Iron mode.' },
    master_architect: { name: 'Master Architect',     desc: 'Upgrade Kingdom buildings 5 times in total.' },
    blacksmith_max:   { name: 'Legendary Forge',      desc: 'Upgrade any troop to Level 3 in the Armory.' },
    royal_patron:     { name: 'Royal Patron',         desc: 'Unlock 3 Kingdom Talent levels.' },
    endless_5:        { name: 'Survivor',             desc: 'Survive 5 waves in Survival.' },
    endless_10:       { name: 'Eternal Wall',         desc: 'Survive 10 waves in Survival.' },
    endless_20:       { name: 'Immortal',             desc: 'Survive 20 waves in Survival.' },
    endless_30:       { name: 'Endless Bastion',      desc: 'Survive 30 waves in Survival.' },
    synergy_master:   { name: 'Tactical Master',      desc: 'Activate 3 or more synergies at once.' },
    sheep_bomber:     { name: 'Explosive Shepherd',   desc: 'Discover the secret exploding sheep easter egg.' }
  }
};

export function tAchievement(id) {
  const dict = ACHIEVEMENTS_I18N[currentLang] || ACHIEVEMENTS_I18N.es;
  return dict[id] || ACHIEVEMENTS_I18N.es[id] || { name: id, desc: '' };
}

export function applyI18nToDom() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = currentLang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (key) el.innerHTML = t(key);
  });

  document.querySelectorAll('[data-map-short]').forEach((el) => {
    const mapKey = el.getAttribute('data-map-short');
    if (mapKey) el.textContent = tMap(mapKey).short;
  });
}
