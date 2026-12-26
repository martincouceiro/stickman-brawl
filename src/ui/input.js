// =========================================================================
// CANVAS VIEWPORT, DEPLOYMENT, DRAG-AND-DROP & DEFENSE SLOT INPUT
// =========================================================================
import {
  WORLD_W,
  WORLD_H,
  getMaxUnitsPerTeam,
  UNIT_TYPES,
  DEFENSE_SLOTS
} from '../core/config.js';
import { Sound } from '../systems/sound.js';
import { isValidDeploySpot, isInsideHill } from '../core/terrain.js';
import { spawnUnit, recalculateSynergies } from '../core/simulation.js';
import { isCampaignUnitUnlocked, getUnitUnlockStage } from '../core/defense.js';
import { t, tUnit } from '../systems/i18n.js';

export function createInputController(deps) {
  const {
    state,
    viewport,
    getCanvas,
    getCtx,
    getMyTeam,
    getNet,
    sendSnapshotNow,
    renderSynergyBadges,
    updateHUD,
    updateUnitButtonStyles,
    updateUnitInspector,
    showToast
  } = deps;

  let cachedCanvasRect = null;
  let dragState = null;
  let selectedDeployedUnitId = null;

  function selectUnit(typeId) {
    Sound.init();
    if (state.gameMode === 'defense' && !state.defense?.isEndless && state.defense.challengeMode === 'iron' && typeId === 'mago') {
      Sound.play('invalid');
      showToast(t('iron_no_mage_toast'));
      return;
    }
    if (state.gameMode === 'defense' && !state.defense?.isEndless && !isCampaignUnitUnlocked(typeId)) {
      Sound.play('invalid');
      showToast(t('upg_locked_toast', { n: getUnitUnlockStage(typeId) }));
      return;
    }
    const wasAlreadySelected = state.selectedUnitType === typeId;
    state.selectedUnitType = typeId;
    updateUnitButtonStyles();
    updateUnitInspector();

    if (wasAlreadySelected && state.phase !== 'battle' && window.innerWidth < 1024) {
      document.getElementById('unitInfoPopover').classList.toggle('hidden');
    }
  }

  function getDefenseSlots() {
    return DEFENSE_SLOTS[state.currentMap] || DEFENSE_SLOTS.pradera;
  }

  function findNearestDefenseSlot(wx, wy, maxRadius = 42) {
    const slots = getDefenseSlots();
    let best = null;
    let bestDist = maxRadius;
    for (const s of slots) {
      const d = Math.hypot(wx - s.x, wy - s.y);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  function findUnitOnDefenseSlot(slot, excludeUnitId = null) {
    if (!slot) return null;
    return state.units.find(
      (u) =>
        u.team === 'blue' &&
        u.hp > 0 &&
        u.id !== excludeUnitId &&
        (u.slotId === slot.id || Math.hypot(u.x - slot.x, u.y - slot.y) < 16)
    ) || null;
  }

  function getUnitRefund(u) {
    const def = UNIT_TYPES[u.type];
    if (!def) return 0;
    if (state.gameMode === 'defense' && u.maxHp > 0 && u.hp < u.maxHp) {
      return Math.max(1, Math.round(def.cost * (u.hp / u.maxHp)));
    }
    return def.cost;
  }

  function findOwnUnitAt(wx, wy) {
    const myTeam = getMyTeam();
    let best = null;
    let bestDist = 24;
    for (const u of state.units) {
      if (u.team !== myTeam || u.hp <= 0) continue;
      const d = Math.hypot(u.x - wx, (u.y - 10) - wy);
      if (d < bestDist) {
        bestDist = d;
        best = u;
      }
    }
    return best;
  }

  function clearUnitSelectionAndDrag() {
    dragState = null;
    selectedDeployedUnitId = null;
    const bar = document.getElementById('unitActionBar');
    if (bar) bar.classList.add('hidden');
    const trash = document.getElementById('dragTrashZone');
    if (trash) {
      trash.classList.add('hidden');
      trash.classList.remove('scale-110', 'bg-rose-500');
    }
    const fightBtn = document.getElementById('fightBtn');
    if (fightBtn) fightBtn.classList.remove('opacity-0', 'pointer-events-none');
  }

  function showUnitActionBar(u) {
    const def = UNIT_TYPES[u.type];
    if (!def) return;
    selectedDeployedUnitId = u.id;
    document.getElementById('unitActionName').textContent = tUnit(u.type).name;
    document.getElementById('unitActionRefund').textContent = `+${getUnitRefund(u)}`;
    document.getElementById('unitActionBar').classList.remove('hidden');
    const fightBtn = document.getElementById('fightBtn');
    if (fightBtn) fightBtn.classList.add('opacity-0', 'pointer-events-none');
  }

  function moveDeployedUnit(unitId, x, y, targetSlot = null) {
    if (state.phase !== 'prep') return;
    const net = getNet();
    if (net.role === 'guest') {
      net.sendMove(unitId, x, y);
      return;
    }
    const myTeam = getMyTeam();
    const u = state.units.find((unit) => unit.id === unitId && unit.team === myTeam && unit.hp > 0);
    if (!u) return;

    if (state.gameMode === 'defense' && targetSlot) {
      const occupant = findUnitOnDefenseSlot(targetSlot, u.id);
      if (occupant) {
        const oldX = u.homeX ?? u.x;
        const oldY = u.homeY ?? u.y;
        const oldSlotId = u.slotId || null;
        occupant.x = oldX;
        occupant.y = oldY;
        occupant.homeX = oldX;
        occupant.homeY = oldY;
        occupant.slotId = oldSlotId;
        occupant.onHill = isInsideHill(state.currentMap, oldX, oldY);
      }
      u.x = targetSlot.x;
      u.y = targetSlot.y;
      u.homeX = targetSlot.x;
      u.homeY = targetSlot.y;
      u.slotId = targetSlot.id;
      u.onHill = isInsideHill(state.currentMap, targetSlot.x, targetSlot.y);
      Sound.play('spawn');
      return;
    }

    u.x = x;
    u.y = y;
    u.homeX = x;
    u.homeY = y;
    u.onHill = isInsideHill(state.currentMap, x, y);
    Sound.play('spawn');
    sendSnapshotNow();
  }

  function deleteDeployedUnit(unitId) {
    if (state.phase !== 'prep') return;
    const net = getNet();
    if (net.role === 'guest') {
      net.sendDelete(unitId);
      return;
    }
    const myTeam = getMyTeam();
    const idx = state.units.findIndex((unit) => unit.id === unitId && unit.team === myTeam && unit.hp > 0);
    if (idx < 0) return;
    const u = state.units[idx];
    const refund = getUnitRefund(u);
    state.units.splice(idx, 1);
    if (myTeam === 'blue') state.blueGold += refund;
    else state.redGold += refund;
    Sound.play('gold');
    recalculateSynergies(state, renderSynergyBadges);
    updateHUD();
    sendSnapshotNow();
  }

  function tryDeployAt(wx, wy) {
    const myTeam = getMyTeam();
    const net = getNet();

    if (net.role === 'guest') {
      if (!isValidDeploySpot(state.currentMap, wx, wy, 'red')) {
        state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
        Sound.play('invalid');
        return;
      }
      if (state.gameMode === 'defense' && !isCampaignUnitUnlocked(state.selectedUnitType)) {
        showToast(t('upg_locked_toast', { n: getUnitUnlockStage(state.selectedUnitType) }));
        Sound.play('invalid');
        return;
      }

      const def = UNIT_TYPES[state.selectedUnitType];
      if (state.redGold < def.cost) {
        showToast(t('toast_no_gold'));
        return;
      }
      net.send({ type: 'deploy', unitType: state.selectedUnitType, x: wx, y: wy });
      return;
    }

    let deployX = wx;
    let deployY = wy;
    let assignedSlot = null;
    if (state.gameMode === 'defense') {
      assignedSlot = findNearestDefenseSlot(wx, wy, 44);
      if (!assignedSlot) {
        state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
        Sound.play('invalid');
        showToast(t('toast_tap_free_pad'));
        return;
      }
      const existing = findUnitOnDefenseSlot(assignedSlot);
      if (existing) {
        state.effects.push({ type: 'invalidX', x: assignedSlot.x, y: assignedSlot.y, life: 0.45, maxLife: 0.45 });
        Sound.play('invalid');
        showToast(state.phase === 'prep' ? t('toast_pad_occupied_prep') : t('toast_pad_occupied_battle'));
        return;
      }
      deployX = assignedSlot.x;
      deployY = assignedSlot.y;
    } else if (!isValidDeploySpot(state.currentMap, wx, wy, myTeam)) {
      state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
      Sound.play('invalid');
      return;
    }

    const unitCap = getMaxUnitsPerTeam(state);
    const teamCount = state.units.filter((u) => u.team === myTeam && u.hp > 0).length;
    if (teamCount >= unitCap) {
      showToast(t('toast_unit_cap', { n: unitCap }));
      return;
    }

    if (state.gameMode === 'defense' && !isCampaignUnitUnlocked(state.selectedUnitType)) {
      showToast(t('upg_locked_toast', { n: getUnitUnlockStage(state.selectedUnitType) }));
      Sound.play('invalid');
      return;
    }

    const def = UNIT_TYPES[state.selectedUnitType];
    if (state.blueGold < def.cost) {
      showToast(t('toast_no_gold'));
      return;
    }
    state.blueGold -= def.cost;

    const spawned = spawnUnit(state, state.selectedUnitType, myTeam, deployX, deployY);
    if (assignedSlot && spawned) {
      spawned.slotId = assignedSlot.id;
    }
    Sound.play('spawn');
    recalculateSynergies(state, renderSynergyBadges);
    updateHUD();
    sendSnapshotNow();
  }

  function resizeCanvas() {
    const canvas = getCanvas();
    const ctx = getCtx();
    if (!canvas || !ctx) return;
    const container = document.getElementById('arenaContainer');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scaleX = rect.width / WORLD_W;
    const scaleY = rect.height / WORLD_H;
    viewport.width = rect.width;
    viewport.height = rect.height;
    viewport.dpr = dpr;
    const ratio = scaleX / (scaleY || 1);
    if (ratio >= 0.72 && ratio <= 1.25) {
      // Fill the cabinet/phone arena edge-to-edge across iPhone, Pixel, Galaxy & desktop (zero margins)
      viewport.scaleX = scaleX;
      viewport.scaleY = scaleY;
      viewport.scale = Math.min(scaleX, scaleY);
      viewport.offsetX = 0;
      viewport.offsetY = 0;
    } else {
      const s = Math.min(scaleX, scaleY);
      viewport.scaleX = s;
      viewport.scaleY = s;
      viewport.scale = s;
      viewport.offsetX = (rect.width - WORLD_W * s) / 2;
      viewport.offsetY = (rect.height - WORLD_H * s) / 2;
    }
    cachedCanvasRect = canvas.getBoundingClientRect();
  }

  function clientToWorld(clientX, clientY) {
    const canvas = getCanvas();
    const rect = cachedCanvasRect || canvas.getBoundingClientRect();
    const sxScale = viewport.scaleX || viewport.scale || 1;
    const syScale = viewport.scaleY || viewport.scale || 1;
    const sx = (clientX - rect.left - viewport.offsetX) / sxScale;
    const sy = (clientY - rect.top - viewport.offsetY) / syScale;
    if (getMyTeam() === 'red') {
      return { x: WORLD_W - sx, y: WORLD_H - sy };
    }
    return { x: sx, y: sy };
  }

  function getDragPreview() {
    if (!dragState || !dragState.moved) return null;
    return {
      unitId: dragState.unitId,
      x: dragState.curX,
      y: dragState.curY,
      valid: dragState.valid,
      overTrash: dragState.overTrash,
      targetSlotId: dragState.targetSlotId || null
    };
  }

  function bindCanvasEvents() {
    const canvas = getCanvas();

    document.getElementById('unitActionDeleteBtn').addEventListener('click', () => {
      if (selectedDeployedUnitId !== null) {
        deleteDeployedUnit(selectedDeployedUnitId);
        clearUnitSelectionAndDrag();
      }
    });
    document.getElementById('unitActionCloseBtn').addEventListener('click', clearUnitSelectionAndDrag);

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointermove', (e) => {
      const pt = clientToWorld(e.clientX, e.clientY);
      state.pointerWorld.x = pt.x;
      state.pointerWorld.y = pt.y;
      state.pointerWorld.active = true;

      if (dragState && state.phase === 'prep') {
        const distPx = Math.hypot(e.clientX - dragState.startClientX, e.clientY - dragState.startClientY);
        if (!dragState.moved && distPx > 7) {
          dragState.moved = true;
          document.getElementById('unitActionBar').classList.add('hidden');
          const fightBtn = document.getElementById('fightBtn');
          if (fightBtn) fightBtn.classList.add('opacity-0', 'pointer-events-none');
          const u = state.units.find((unit) => unit.id === dragState.unitId);
          if (u) {
            document.getElementById('dragTrashLabel').textContent = t('drag_trash', { n: getUnitRefund(u) });
            document.getElementById('dragTrashZone').classList.remove('hidden');
          }
        }
        if (dragState.moved) {
          dragState.curX = pt.x;
          dragState.curY = pt.y;
          const rect = cachedCanvasRect || canvas.getBoundingClientRect();
          dragState.overTrash = (rect.bottom - e.clientY) < 62;
          if (state.gameMode === 'defense' && !dragState.overTrash) {
            const snapSlot = findNearestDefenseSlot(pt.x, pt.y, 48);
            dragState.targetSlot = snapSlot;
            dragState.targetSlotId = snapSlot ? snapSlot.id : null;
            dragState.valid = Boolean(snapSlot);
            if (snapSlot) {
              dragState.curX = snapSlot.x;
              dragState.curY = snapSlot.y;
            }
          } else {
            dragState.targetSlot = null;
            dragState.targetSlotId = null;
            dragState.valid = !dragState.overTrash && isValidDeploySpot(state.currentMap, pt.x, pt.y, getMyTeam());
          }
          const trashEl = document.getElementById('dragTrashZone');
          trashEl.classList.toggle('scale-110', dragState.overTrash);
          trashEl.classList.toggle('bg-rose-500', dragState.overTrash);
        }
      }
    });

    canvas.addEventListener('pointerleave', () => {
      state.pointerWorld.active = false;
    });

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Sound.init();
      cachedCanvasRect = canvas.getBoundingClientRect();
      document.getElementById('unitInfoPopover').classList.add('hidden');
      if (state.phase === 'ended' || state.isPaused) return;

      const pt = clientToWorld(e.clientX, e.clientY);
      state.pointerWorld.x = pt.x;
      state.pointerWorld.y = pt.y;
      state.pointerWorld.active = true;

      if (state.phase === 'prep') {
        const ownUnit = findOwnUnitAt(pt.x, pt.y);
        if (ownUnit) {
          if (e.button === 2) {
            deleteDeployedUnit(ownUnit.id);
            clearUnitSelectionAndDrag();
            return;
          }
          dragState = {
            unitId: ownUnit.id,
            origX: ownUnit.x,
            origY: ownUnit.y,
            curX: ownUnit.x,
            curY: ownUnit.y,
            startClientX: e.clientX,
            startClientY: e.clientY,
            moved: false,
            valid: true,
            overTrash: false
          };
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
          return;
        }
        clearUnitSelectionAndDrag();
      }

      if (e.button === 2) return;
      tryDeployAt(pt.x, pt.y);
    });

    const finishDrag = (e) => {
      if (!dragState) return;
      const ds = dragState;
      dragState = null;
      const trashEl = document.getElementById('dragTrashZone');
      trashEl.classList.add('hidden');
      trashEl.classList.remove('scale-110', 'bg-rose-500');
      try { if (e && e.pointerId !== undefined) canvas.releasePointerCapture(e.pointerId); } catch (_) {}

      if (state.phase !== 'prep') {
        clearUnitSelectionAndDrag();
        return;
      }

      if (ds.moved) {
        const fightBtn = document.getElementById('fightBtn');
        if (fightBtn) fightBtn.classList.remove('opacity-0', 'pointer-events-none');
        if (ds.overTrash) {
          deleteDeployedUnit(ds.unitId);
        } else if (ds.valid) {
          moveDeployedUnit(ds.unitId, ds.curX, ds.curY, ds.targetSlot || null);
        } else {
          showToast(state.gameMode === 'defense' ? t('toast_drop_pad') : t('toast_invalid_move'));
        }
      } else {
        const u = state.units.find((unit) => unit.id === ds.unitId && unit.team === getMyTeam() && unit.hp > 0);
        if (u) showUnitActionBar(u);
      }
    };
    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);

    window.addEventListener('resize', resizeCanvas);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', resizeCanvas);
    }
  }

  return {
    selectUnit,
    getUnitRefund,
    clearUnitSelectionAndDrag,
    resizeCanvas,
    getDragPreview,
    bindCanvasEvents
  };
}
