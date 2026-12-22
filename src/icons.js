// =========================================================================
// RETRATOS DE UNIDADES (TINY SWORDS SPRITE PORTRAITS) Y FICHAS TÁCTICAS
// =========================================================================

import { getUnitSheetSpec } from './sprites.js';

export function getUnitSvg(typeId, team = 'blue') {
  const spec = getUnitSheetSpec(typeId, team);
  if (!spec) return '';

  const isLancer = typeId === 'lancero';
  const zoom = isLancer ? 2.55 : 2.15;
  const bgW = `${spec.idle.frames * 100 * zoom}%`;
  const bgH = `${100 * zoom}%`;
  const offsetX = isLancer ? -34 : -26;
  const offsetY = isLancer ? -33 : -24;

  const teamBand = team === 'red' ? '#fb7185' : '#38bdf8';
  const mageOverlay =
    typeId === 'mago'
      ? `<svg viewBox="0 0 40 40" class="absolute inset-0 w-full h-full pointer-events-none">
          <ellipse cx="19" cy="11.5" rx="10" ry="3.2" fill="#5b21b6" stroke="#1e1b18" stroke-width="1.8"/>
          <polygon points="12.5,11 16,1.5 25.5,11" fill="#7c3aed" stroke="#1e1b18" stroke-width="1.8"/>
          <rect x="14" y="8.5" width="10" height="2.6" fill="${teamBand}"/>
          <rect x="17.5" y="8" width="3" height="3.4" fill="#fbbf24"/>
          <line x1="32" y1="35" x2="34" y2="14" stroke="#451a03" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="34.2" cy="11.5" r="5" fill="rgba(192,132,252,0.38)"/>
          <circle cx="34.2" cy="11.5" r="3.2" fill="#e879f9" stroke="#1e1b18" stroke-width="1.4"/>
          <circle cx="33.2" cy="10.5" r="1" fill="#ffffff"/>
        </svg>`
      : '';

  return `<div class="w-9 h-9 sm:w-10 sm:h-10 overflow-hidden relative flex items-center justify-center">
    <div style="
      width: 100%;
      height: 100%;
      background-image: url('${spec.idle.src}');
      background-repeat: no-repeat;
      background-size: ${bgW} ${bgH};
      background-position: ${offsetX}px ${offsetY}px;
      image-rendering: pixelated;
    "></div>
    ${mageOverlay}
  </div>`;
}

export const UNIT_DETAILS = {
  espadachin: {
    role: 'Cuerpo a cuerpo rápido',
    strong: 'Arquero, Mago (al acercarse)',
    weak: 'Lancero, Mago (en grupo)',
    special: 'Barato y veloz. Con 4+ activa Horda (+25% vel.).'
  },
  escudero: {
    role: 'Tanque frontal',
    strong: 'Arquero (-50% daño de flechas)',
    weak: 'Mago (daño en área)',
    special: 'Protege la línea y activa Falange, Círculo Arcano y Muro.'
  },
  lancero: {
    role: 'Anticarga / Alcance medio',
    strong: 'Espadachín, Asesino (x2 daño a rápidos)',
    weak: 'Arquero',
    special: 'Con 2+ activa Barrera de acero (empuja 15px).'
  },
  arquero: {
    role: 'Tirador a distancia',
    strong: 'Lancero, Espadachín',
    weak: 'Escudero, Asesino',
    special: 'Gran alcance (240px). +25% cadencia con Falange.'
  },
  mago: {
    role: 'Artillería en área',
    strong: 'Grupos grandes, Escuderos',
    weak: 'Asesino, Arquero',
    special: 'Explosión de 60px. Recibe +40 escudo con 2 Escuderos.'
  },
  asesino: {
    role: 'Flanqueador de retaguardia',
    strong: 'Arquero, Mago, Curandero',
    weak: 'Lancero (recibe x2 daño)',
    special: 'Salta sobre el frente y cae sobre la retaguardia rival.'
  },
  curandero: {
    role: 'Soporte / Sanación',
    strong: 'Acompañando Escuderos',
    weak: 'Asesino',
    special: 'No ataca; cura +15 HP al aliado más herido (+30% a Escuderos con Muro).'
  }
};
