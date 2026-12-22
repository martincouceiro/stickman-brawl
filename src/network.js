// =========================================================================
// MULTIJUGADOR P2P (PEERJS / WEBRTC) - HOST AUTORITATIVO + INVITADO
// =========================================================================

const PEER_PREFIX = 'stickman-brawl-room-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function buildInviteUrl(roomCode) {
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

export function serializeSnapshot(state) {
  return {
    phase: state.phase,
    currentMap: state.currentMap,
    isPaused: state.isPaused,
    gameSpeed: state.gameSpeed,
    blueGold: Number(state.blueGold.toFixed(2)),
    redGold: Number(state.redGold.toFixed(2)),
    ready: { ...state.ready },
    activeSynergies: state.activeSynergies,
    banners: {
      blue: { hp: state.banners.blue.hp, hitFlash: state.banners.blue.hitFlash },
      red: { hp: state.banners.red.hp, hitFlash: state.banners.red.hitFlash }
    },
    units: state.units.map((u) => ({
      id: u.id,
      type: u.type,
      team: u.team,
      x: Math.round(u.x * 10) / 10,
      y: Math.round(u.y * 10) / 10,
      z: Math.round(u.z * 10) / 10,
      hp: u.hp,
      maxHp: u.maxHp,
      shield: u.shield,
      lookX: Math.round(u.lookX * 100) / 100,
      lookY: Math.round(u.lookY * 100) / 100,
      facing: u.facing,
      walkPhase: Math.round(u.walkPhase * 100) / 100,
      isMoving: u.isMoving,
      attackAnim: Math.round(u.attackAnim * 100) / 100,
      hitFlash: Math.round(u.hitFlash * 100) / 100,
      shieldFlash: Math.round(u.shieldFlash * 100) / 100,
      inBush: u.inBush,
      revealTimer: Math.round(u.revealTimer * 10) / 10,
      onHill: u.onHill
    })),
    projectiles: state.projectiles.map((p) => ({
      type: p.type,
      team: p.team,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      angle: Math.round((p.angle || 0) * 100) / 100
    })),
    effects: state.effects.map((e) => ({
      type: e.type,
      x: Math.round(e.x),
      y: Math.round(e.y),
      angle: e.angle,
      radius: e.radius,
      life: Math.round(e.life * 100) / 100,
      maxLife: e.maxLife
    })),
    floatingTexts: state.floatingTexts.map((t) => ({
      x: Math.round(t.x),
      y: Math.round(t.y),
      text: t.text,
      color: t.color,
      life: Math.round(t.life * 100) / 100,
      maxLife: t.maxLife
    })),
    screenShake: Math.round(state.screenShake * 10) / 10
  };
}

export function applySnapshot(state, snap) {
  state.phase = snap.phase;
  state.currentMap = snap.currentMap;
  state.isPaused = snap.isPaused;
  state.gameSpeed = snap.gameSpeed;
  state.blueGold = snap.blueGold;
  state.redGold = snap.redGold;
  state.ready = snap.ready || { blue: false, red: false };
  state.activeSynergies = snap.activeSynergies || { blue: {}, red: {} };
  state.banners.blue.hp = snap.banners.blue.hp;
  state.banners.blue.hitFlash = snap.banners.blue.hitFlash;
  state.banners.red.hp = snap.banners.red.hp;
  state.banners.red.hitFlash = snap.banners.red.hitFlash;
  state.units = snap.units || [];
  state.projectiles = snap.projectiles || [];
  state.effects = snap.effects || [];
  state.floatingTexts = snap.floatingTexts || [];
  state.screenShake = snap.screenShake || 0;
}

export class NetworkManager {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.peer = null;
    this.conn = null;
    this.role = 'local'; // 'local' | 'host' | 'guest'
    this.roomCode = null;
    this.connected = false;
  }

  get myTeam() {
    return this.role === 'guest' ? 'red' : 'blue';
  }

  get isMultiplayer() {
    return this.role === 'host' || this.role === 'guest';
  }

  disconnect(silent = false) {
    if (this.conn) {
      try { this.conn.close(); } catch (_) {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
    const wasMulti = this.isMultiplayer;
    this.role = 'local';
    this.roomCode = null;
    this.connected = false;
    if (!silent && wasMulti && this.handlers.onDisconnected) {
      this.handlers.onDisconnected('Desconectado de la sala');
    }
  }

  createRoom() {
    if (typeof window.Peer === 'undefined') {
      if (this.handlers.onError) {
        this.handlers.onError('PeerJS no cargó. Comprueba tu conexión a internet.');
      }
      return;
    }

    this.disconnect(true);
    const code = generateRoomCode();
    this.role = 'host';
    this.roomCode = code;
    this.connected = false;

    const peerId = `${PEER_PREFIX}${code}`;
    const peer = new window.Peer(peerId);
    this.peer = peer;

    peer.on('open', () => {
      if (this.handlers.onRoomCreated) {
        this.handlers.onRoomCreated(code, buildInviteUrl(code));
      }
    });

    peer.on('connection', (conn) => {
      // Bloquear la sala si ya hay un invitado conectado
      if (this.conn && this.conn.open) {
        conn.on('open', () => {
          conn.send({ type: 'room_full' });
          setTimeout(() => conn.close(), 150);
        });
        return;
      }

      this.conn = conn;
      conn.on('open', () => {
        this.connected = true;
        if (this.handlers.onPeerConnected) {
          this.handlers.onPeerConnected('host', this.roomCode);
        }
      });

      conn.on('data', (msg) => {
        if (this.handlers.onMessage) this.handlers.onMessage(msg);
      });

      conn.on('close', () => {
        this.connected = false;
        this.conn = null;
        if (this.handlers.onPeerLeft) {
          this.handlers.onPeerLeft('El rival se ha desconectado');
        }
      });

      conn.on('error', () => {
        this.connected = false;
        if (this.handlers.onPeerLeft) {
          this.handlers.onPeerLeft('Error de conexión con el rival');
        }
      });
    });

    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // Colisión rara de código: reintentar con otro
        this.createRoom();
        return;
      }
      if (this.handlers.onError) {
        this.handlers.onError(`Error de red: ${err.type || err.message}`);
      }
    });
  }

  joinRoom(rawCode) {
    if (typeof window.Peer === 'undefined') {
      if (this.handlers.onError) {
        this.handlers.onError('PeerJS no cargó. Comprueba tu conexión a internet.');
      }
      return;
    }

    const code = (rawCode || '').trim().toUpperCase();
    if (code.length !== 4) {
      if (this.handlers.onError) this.handlers.onError('Introduce un código de 4 caracteres.');
      return;
    }

    this.disconnect(true);
    this.role = 'guest';
    this.roomCode = code;
    this.connected = false;

    const peer = new window.Peer();
    this.peer = peer;

    peer.on('open', () => {
      const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
      this.conn = conn;

      conn.on('open', () => {
        this.connected = true;
        if (this.handlers.onPeerConnected) {
          this.handlers.onPeerConnected('guest', code);
        }
      });

      conn.on('data', (msg) => {
        if (msg && msg.type === 'room_full') {
          this.disconnect(true);
          if (this.handlers.onError) this.handlers.onError('La sala ya está llena.');
          return;
        }
        if (this.handlers.onMessage) this.handlers.onMessage(msg);
      });

      conn.on('close', () => {
        this.connected = false;
        this.conn = null;
        if (this.handlers.onPeerLeft) {
          this.handlers.onPeerLeft('El anfitrión cerró la sala');
        }
      });

      conn.on('error', () => {
        this.connected = false;
        if (this.handlers.onError) {
          this.handlers.onError('No se pudo conectar con la sala.');
        }
      });
    });

    peer.on('error', (err) => {
      this.disconnect(true);
      if (this.handlers.onError) {
        const msg =
          err.type === 'peer-unavailable'
            ? `No existe la sala "${code}". Comprueba el código.`
            : `Error de red: ${err.type || err.message}`;
        this.handlers.onError(msg);
      }
    });
  }

  send(payload) {
    if (this.conn && this.conn.open) {
      this.conn.send(payload);
    }
  }
}
