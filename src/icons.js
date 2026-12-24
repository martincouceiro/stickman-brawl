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
