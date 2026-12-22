// =========================================================================
// RETRATOS DE UNIDADES (TINY SWORDS SPRITE PORTRAITS) Y FICHAS TÁCTICAS
// =========================================================================

import { getUnitSheetSpec } from './sprites.js';

export function getUnitSvg(typeId, team = 'blue') {
  const spec = getUnitSheetSpec(typeId, team);
  if (!spec) return '';

  if (typeId === 'mago') {
    return `<div class="w-9 h-9 overflow-hidden relative flex items-center justify-center shrink-0">
      <img src="${spec.idle.src}" alt="Mago" class="w-[62px] h-[62px] max-w-none object-contain" style="image-rendering: pixelated;">
    </div>`;
  }

  const isLancer = typeId === 'lancero';
  const zoom = isLancer ? 2.55 : 2.15;
  const bgW = `${spec.idle.frames * 100 * zoom}%`;
  const bgH = `${100 * zoom}%`;
  const offsetX = isLancer ? -31 : -24;
  const offsetY = isLancer ? -30 : -22;

  return `<div class="w-9 h-9 overflow-hidden relative flex items-center justify-center shrink-0">
    <div style="
      width: 100%;
      height: 100%;
      background-image: url('${spec.idle.src}');
      background-repeat: no-repeat;
      background-size: ${bgW} ${bgH};
      background-position: ${offsetX}px ${offsetY}px;
      image-rendering: pixelated;
    "></div>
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
