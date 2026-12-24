// =========================================================================
// INTERNACIONALIZACIÓN (ES / EN) — ZERO DEPENDENCIES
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
    mode_defense_sub: 'Campaña de 10 batallas y jefes',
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
    bld_btn_max: '✅ Edificio al máximo',
    bld_btn_build: '🔨 Construir ({cost}⭐)',
    bld_btn_upgrade: '⬆️ Mejorar a Nv.{lvl} ({cost}⭐)',
    bld_btn_need_stars: 'Faltan ⭐ ({avail}/{cost}⭐)',
    bld_locked_toast: 'Completa el Nivel {n} para desbloquear esta parcela.',

    // Multiplayer modal
    mp_title: 'Multijugador 1v1',
    mp_create: '👑 Crear Sala (Equipo Azul)',
    mp_or_join: 'o únete con código',
    mp_join: 'Unirse',
    mp_share_hint: 'Comparte este código o escanea el QR con el otro móvil:',
    mp_copy_invite: '📋 Copiar enlace de invitación',
    mp_waiting: '⏳ Esperando a que se una tu rival...',
    mp_cancel: 'Cancelar y volver',
    mp_connected_title: '✅ ¡Conectados!',
    mp_connected_info: 'Sala {code} · {team}',
    mp_team_blue: '🔵 Equipo Azul (Anfitrión)',
    mp_team_red: '🔴 Equipo Rojo (Invitado)',
    mp_blind_hint: 'Ambos preparáis vuestras tropas en secreto y pulsáis <strong>✅ ¡Listo!</strong> para empezar.',
    mp_go_battle: '⚔️ Ir al campo de batalla',
    mp_leave: '🚪 Salir de la sala (volver a Solo)',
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
    map_legend_defense: 'Nv.{id} · Ol.{w}/{max} ({title}): {preview}',
    canvas_level_up: '¡NIVEL {n}!'
  },

  en: {
    // Home
    mode_defense_title: 'Defend the Tower',
    mode_defense_sub: '10-battle campaign & bosses',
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
    bld_btn_max: '✅ Building maxed',
    bld_btn_build: '🔨 Build ({cost}⭐)',
    bld_btn_upgrade: '⬆️ Upgrade to Lv.{lvl} ({cost}⭐)',
    bld_btn_need_stars: 'Need ⭐ ({avail}/{cost}⭐)',
    bld_locked_toast: 'Complete Stage {n} to unlock this plot.',

    // Multiplayer modal
    mp_title: '1v1 Multiplayer',
    mp_create: '👑 Create Room (Blue Team)',
    mp_or_join: 'or join with code',
    mp_join: 'Join',
    mp_share_hint: 'Share this code or scan the QR with the other device:',
    mp_copy_invite: '📋 Copy invite link',
    mp_waiting: '⏳ Waiting for your rival to join...',
    mp_cancel: 'Cancel & return',
    mp_connected_title: '✅ Connected!',
    mp_connected_info: 'Room {code} · {team}',
    mp_team_blue: '🔵 Blue Team (Host)',
    mp_team_red: '🔴 Red Team (Guest)',
    mp_blind_hint: 'Both prepare troops in secret and press <strong>✅ Ready!</strong> to start.',
    mp_go_battle: '⚔️ Go to battlefield',
    mp_leave: '🚪 Leave room (back to Solo)',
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
    map_legend_defense: 'St.{id} · W.{w}/{max} ({title}): {preview}',
    canvas_level_up: 'LEVEL {n}!'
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
    pradera: { name: 'Pradera', short: 'Pradera', legend: 'Pradera: Campo abierto sin obstáculos.' },
    puentes: { name: 'Dos Puentes', short: 'Puentes', legend: 'Dos Puentes: Tropas cruzan por puentes; flechas, magia y Asesinos cruzan el río.' },
    bosque: { name: 'Bosque Emboscada', short: 'Bosque', legend: 'Bosque: Arbustos = sigilo (invisibles a distancia) · Rocas = paran flechas.' },
    colina: { name: 'Colina Central', short: 'Colina', legend: 'Colina: Sube por las rampas laterales (-30% vel.). Arriba: +20% alcance.' },
    ruinas: { name: 'Ruinas Partidas', short: 'Ruinas', legend: 'Ruinas: Muros rotos frenan flechas · Charcos de barro reducen vel. al 50%.' }
  },
  en: {
    pradera: { name: 'Meadow', short: 'Meadow', legend: 'Meadow: Open field with no obstacles.' },
    puentes: { name: 'Twin Bridges', short: 'Bridges', legend: 'Twin Bridges: Troops cross bridges; arrows, magic & Assassins cross the river.' },
    bosque: { name: 'Ambush Woods', short: 'Woods', legend: 'Woods: Bushes = stealth (hidden at range) · Rocks block arrows.' },
    colina: { name: 'Central Hill', short: 'Hill', legend: 'Hill: Climb side ramps (-30% speed). On top: +20% range.' },
    ruinas: { name: 'Broken Ruins', short: 'Ruins', legend: 'Ruins: Broken walls block arrows · Mud puddles halve movement speed.' }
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
    repair: { name: 'Reparar Torre', desc: 'Recupera +85 HP en tu Torre.' },
    tower_rate: { name: 'Torre Veloz', desc: 'La Torre dispara flechas un +25% más rápido.' },
    tower_dmg: { name: 'Flechas Pesadas', desc: 'La Torre inflige +6 de daño por flecha.' },
    gold_bonus: { name: 'Cofre de Guerra', desc: 'Recibe +4🪙 de oro inmediato para reclutar.' },
    troop_hp: { name: 'Forja Pesada', desc: '+15% de vida máxima a tus tropas actuales y futuras.' },
    troop_dmg: { name: 'Filo Afilado', desc: '+15% de daño y curación a todas tus tropas.' },
    heal_all: { name: 'Bendición', desc: 'Cura al 100% a todas tus tropas supervivientes.' }
  },
  en: {
    repair: { name: 'Repair Tower', desc: 'Restore +85 HP to your Tower.' },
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
    puentes: 'Piedragris',
    bosque: 'Sendas de Sombra',
    colina: 'Desfiladero',
    ruinas: 'Ciudadela de Ceniza'
  },
  en: {
    pradera: 'Dawn Meadow',
    puentes: 'Greystone',
    bosque: 'Shadow Trails',
    colina: 'High Pass',
    ruinas: 'Ashen Citadel'
  }
};

export function tRegion(biomeId) {
  const dict = REGIONS_I18N[currentLang] || REGIONS_I18N.es;
  return dict[biomeId] || biomeId;
}

const STAGES_EN = {
  1: { name: 'Dawn Trail', waves: ['Raiders', 'Escort', 'Final Assault'] },
  2: { name: 'Mill Bend', waves: ['Vanguard', 'Swift Horde', 'Formation'] },
  3: { name: 'Greystone Bridges', waves: ['Twin Crossing', 'River Leap', 'Armored Bridge'] },
  4: { name: 'River Storm', waves: ['Spears & Steel', 'River Charge', 'Night Pincer', 'Bridge Siege'] },
  5: { name: 'BOSS: Shadow Trail', waves: ['Shadows', 'Hunters', 'Heavy Guard', 'BOSS: Shield Captain'] },
  6: { name: 'Cursed Thicket', waves: ['Ambush', 'Living Wall', 'Dark Blade', 'Forest Fury'] },
  7: { name: 'Pass Rampart', waves: ['Summit Assault', 'Pass Wave', 'Heavy Ram', 'Supreme Phalanx'] },
  8: { name: 'Hill Bastion', waves: ['Heavy Vanguard', 'Daggers in Mist', 'Steel Wall', 'MINIBOSS: Royal Charge'] },
  9: { name: 'Swamp Ruins', waves: ['Mud Horde', 'Broken Walls', 'Mire Assassins', 'Ancient Legion', 'Final Clash'] },
  10: { name: 'FINAL BOSS: Ashen Citadel', waves: ['Imperial Vanguard', 'Royal Shadows', 'Spear Wall', 'Ashen Assault', 'FINAL BOSS: Warlords'] }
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
