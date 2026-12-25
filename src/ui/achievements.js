// =========================================================================
// ACHIEVEMENTS ("LOGROS") MODAL UI, HOME BADGE & UNLOCK TOAST BANNER
// =========================================================================
import { Sound } from '../systems/sound.js';
import {
  getAchievementsSummary,
  onAchievementUnlocked,
  evaluateAchievements
} from '../core/achievements.js';
import { t, tAchievement } from '../systems/i18n.js';

export function createAchievementsController() {
  const toastQueue = [];
  let toastActive = false;

  function updateHomeAchievementsBadge() {
    const summary = getAchievementsSummary();
    const badge = document.getElementById('homeAchBadge');
    if (badge) {
      badge.textContent = `${summary.unlockedCount}/${summary.total}`;
    }
  }

  function showNextToast() {
    if (toastActive || toastQueue.length === 0) return;
    const def = toastQueue.shift();
    const el = document.getElementById('achievementToast');
    const iconEl = document.getElementById('achToastIcon');
    const nameEl = document.getElementById('achToastName');
    if (!el || !iconEl || !nameEl) return;

    toastActive = true;
    const aText = tAchievement(def.id);
    iconEl.src = def.iconSrc || './assets/ui/icons/crown_medal.png';
    nameEl.textContent = aText.name;
    el.classList.remove('hidden');
    el.classList.add('flex');
    Sound.play('win');
    updateHomeAchievementsBadge();

    setTimeout(() => {
      el.classList.add('hidden');
      el.classList.remove('flex');
      toastActive = false;
      setTimeout(showNextToast, 250);
    }, 3200);
  }

  function renderAchievementsModal() {
    const summary = getAchievementsSummary();
    const countEl = document.getElementById('achModalCount');
    const barEl = document.getElementById('achModalProgressBar');
    const listEl = document.getElementById('achModalList');
    if (!listEl) return;

    if (countEl) {
      countEl.textContent = `${summary.unlockedCount} / ${summary.total}`;
    }
    if (barEl) {
      const pct = summary.total > 0 ? Math.round((summary.unlockedCount / summary.total) * 100) : 0;
      barEl.style.width = `${pct}%`;
    }

    listEl.innerHTML = summary.items
      .map((item) => {
        const aText = tAchievement(item.id);
        const pct = item.goal > 0 ? Math.min(100, Math.round((item.progress / item.goal) * 100)) : 0;
        const showBar = item.goal > 1 && !item.unlocked;
        return `
          <div class="flex items-center gap-2.5 rounded-2xl border-2 px-2.5 py-2 ${
            item.unlocked
              ? 'bg-[#f6ebd2] border-[#b45309] shadow-sm'
              : 'bg-[#e5d6b6]/80 border-[#7a5432]/60 opacity-85'
          }">
            <div class="w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0 p-1 ${
              item.unlocked
                ? 'bg-gradient-to-b from-[#e8bd5d] to-[#b57b24] border-[#231d19] shadow-[inset_0_1.5px_0_rgba(255,248,210,0.55),0_2px_0_rgba(35,29,25,0.4)]'
                : 'bg-[#cbb894] border-[#5c3d22] grayscale opacity-65'
            }">
              <img src="${item.iconSrc}" alt="" class="ui-icon w-8 h-8 object-contain drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.35)]">
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-1">
                <div class="font-game text-xs font-extrabold text-[#2b170b] truncate">${aText.name}</div>
                ${
                  item.unlocked
                    ? `<span class="font-game text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-700 text-amber-100 border border-emerald-950 shrink-0">✓ ${t('ach_unlocked_tag')}</span>`
                    : `<span class="font-game text-[9px] text-[#7a5432] shrink-0">${item.progress}/${item.goal}</span>`
                }
              </div>
              <div class="text-[10.5px] font-medium text-[#5c391d] leading-snug mt-0.5">${aText.desc}</div>
              ${
                showBar
                  ? `<div class="w-full h-1.5 rounded-full bg-[#3b2110]/25 overflow-hidden mt-1.5">
                       <div class="h-full bg-amber-600 rounded-full" style="width:${pct}%"></div>
                     </div>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openAchievementsModal() {
    evaluateAchievements();
    renderAchievementsModal();
    updateHomeAchievementsBadge();
    document.getElementById('achievementsModal')?.classList.remove('hidden');
  }

  function closeAchievementsModal() {
    document.getElementById('achievementsModal')?.classList.add('hidden');
  }

  function bindEvents() {
    onAchievementUnlocked((def) => {
      toastQueue.push(def);
      showNextToast();
    });

    document.getElementById('homeAchievementsBtn')?.addEventListener('click', () => {
      Sound.init();
      openAchievementsModal();
    });
    document.getElementById('closeAchModalBtn')?.addEventListener('click', closeAchievementsModal);
    document.getElementById('achievementsModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'achievementsModal') closeAchievementsModal();
    });
  }

  return {
    updateHomeAchievementsBadge,
    openAchievementsModal,
    closeAchievementsModal,
    renderAchievementsModal,
    bindEvents
  };
}
