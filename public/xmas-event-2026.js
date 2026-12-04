/**
 * 218 family survivor — 2026 聖誕限定活動獨立模組
 * 活動名稱：「你有大冰：搶奪 Elsa 的貝貝貝如塔」
 * 活動期間：2026/12/03 00:00:00 ~ 2026/12/31 23:59:59（台灣時間 Asia/Taipei）
 *
 * 本模組與遊戲核心高度解耦：
 * - 所有活動限定 UI、大廳裝飾、每日任務、活動貨幣「雪特」、限定副本「冰雪失控」、
 *   Boss「暴走雪橇王」、聖誕補給站與開發者測試面板皆封裝於此檔。
 * - 已領取之永久獎勵（頭像框、名片、稱號、50 奶鼠、Elsa 的貝如塔、紀念雪人徽章）
 *   直接寫入核心存檔永久欄位，活動結束或移除本模組後依然完整保留與可用。
 */
(function () {
  'use strict';

  const EVENT_ID = 'xmas_2026_elsa_beiruta';
  const EVENT_TITLE = '你有大冰：搶奪 Elsa 的貝貝貝如塔';
  const EVENT_START_DATE = '2026-12-03';
  const EVENT_END_DATE = '2026-12-31';
  const EVENT_END_TIMESTAMP = Date.parse('2027-01-01T00:00:00+08:00');
  const DAILY_CAP = 80;
  const DUNGEON_MAX_CLEARS = 3;
  const DUNGEON_REWARD = 20;
  const QUEST_REWARD = 10;
  const SUPPLY_BOX_COST = 40;
  const SUPPLY_UNLOCK_MILESTONE = 400;

  const XMAS_CALLING_CARD_URL = 'https://i.postimg.cc/25FQg28F/dong-ri-xue-jing-jie-qing-zi-pai.png';

  const MILESTONES = [
    {
      target: 40,
      id: 'frame_xmas_frost',
      icon: '⛄',
      name: '聖誕限定頭像框',
      shortName: '雪花雪人框',
      desc: '立體聖誕帽小雪人、冬青漿果與結晶雪花環繞的專屬個人頭像框（永久保留）。',
      grant(save) {
        save.unlockedFrames = Array.isArray(save.unlockedFrames) ? save.unlockedFrames : ['default'];
        if (!save.unlockedFrames.includes('xmas_2026_frost')) save.unlockedFrames.push('xmas_2026_frost');
      }
    },
    {
      target: 100,
      id: 'title_bing',
      icon: '🏷️',
      name: '限定稱號「冰冰冰冰蹦」',
      shortName: '冰冰冰冰蹦',
      desc: '於個人檔案與大廳閃耀的 2026 聖誕限定稱號（永久保留）。',
      grant(save) {
        save.unlockedTitles = Array.isArray(save.unlockedTitles) ? save.unlockedTitles : [];
        if (!save.unlockedTitles.includes('xmas_2026_bing')) save.unlockedTitles.push('xmas_2026_bing');
      }
    },
    {
      target: 160,
      id: 'card_xmas_snow',
      icon: '🪪',
      name: '聖誕限定名片',
      shortName: '聖誕限定名片',
      desc: '冬日雪景節慶自拍插畫專屬個人名片背景（永久保留）。',
      grant(save) {
        save.unlockedCallingCards = Array.isArray(save.unlockedCallingCards) ? save.unlockedCallingCards : ['default'];
        if (!save.unlockedCallingCards.includes('xmas_2026_snow')) save.unlockedCallingCards.push('xmas_2026_snow');
      }
    },
    {
      target: 220,
      id: 'collectible_50_mice',
      icon: '🐭',
      name: '收藏品「50奶鼠」',
      shortName: '50 奶鼠',
      desc: '實際立即發放 50 張遊戲內抽獎券（50 奶鼠）並永久收錄迷你雪人紀念章！',
      grant(save) {
        save.milkMice = (Number(save.milkMice) || 0) + 50;
        save.permanentCollectibles = Array.isArray(save.permanentCollectibles) ? save.permanentCollectibles : [];
        if (!save.permanentCollectibles.includes('mini_snowman_2026')) save.permanentCollectibles.push('mini_snowman_2026');
      }
    },
    {
      target: 300,
      id: 'gear_elsa_beiruta',
      icon: '❄️',
      name: '限定裝備「Elsa 的貝如塔」',
      shortName: 'Elsa 的貝如塔',
      desc: '冰雪控制型 SSR 頭部配飾：攻擊命中 10% 觸發冰緩 30%(2s) 或凍結一般敵人 0.8s（永久保留）。',
      grant(save) {
        save.ownedGears = save.ownedGears && typeof save.ownedGears === 'object' ? save.ownedGears : {};
        save.ownedGears.elsa_beiruta = Math.max(1, Number(save.ownedGears.elsa_beiruta) || 0);
      }
    },
    {
      target: 400,
      id: 'title_big_ice',
      icon: '👑',
      name: '限定稱號「218有大冰」',
      shortName: '218有大冰',
      desc: '活動最終榮耀稱號！集滿 400 雪特並領完獎勵後即開放「聖誕補給站」（永久保留）。',
      grant(save) {
        save.unlockedTitles = Array.isArray(save.unlockedTitles) ? save.unlockedTitles : [];
        if (!save.unlockedTitles.includes('xmas_2026_big_ice')) save.unlockedTitles.push('xmas_2026_big_ice');
      }
    }
  ];

  // --------------------------------------------------------------------------
  // 台灣時間工具（UTC+8 / Asia/Taipei）
  // --------------------------------------------------------------------------
  function getTaipeiParts(now = new Date()) {
    try {
      const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Taipei',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      const parts = {};
      fmt.formatToParts(now).forEach(p => {
        if (p.type !== 'literal') parts[p.type] = p.value;
      });
      const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
      return {
        dateStr,
        hour: Number(parts.hour) || 0,
        minute: Number(parts.minute) || 0,
        second: Number(parts.second) || 0
      };
    } catch {
      const tw = new Date(now.getTime() + 8 * 3600 * 1000);
      const y = tw.getUTCFullYear();
      const m = String(tw.getUTCMonth() + 1).padStart(2, '0');
      const d = String(tw.getUTCDate()).padStart(2, '0');
      return {
        dateStr: `${y}-${m}-${d}`,
        hour: tw.getUTCHours(),
        minute: tw.getUTCMinutes(),
        second: tw.getUTCSeconds()
      };
    }
  }

  function isEventActive(now = new Date()) {
    const { dateStr } = getTaipeiParts(now);
    return dateStr >= EVENT_START_DATE && dateStr <= EVENT_END_DATE;
  }

  function formatTaipeiResetCountdown(now = new Date()) {
    const p = getTaipeiParts(now);
    const secToday = p.hour * 3600 + p.minute * 60 + p.second;
    const remain = Math.max(0, 86400 - secToday);
    const hh = String(Math.floor(remain / 3600)).padStart(2, '0');
    const mm = String(Math.floor((remain % 3600) / 60)).padStart(2, '0');
    const ss = String(remain % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function formatEventEndCountdown(now = new Date()) {
    const diff = Math.max(0, EVENT_END_TIMESTAMP - now.getTime());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    return days > 0 ? `剩餘 ${days} 天 ${hours} 小時` : `最後 ${hours} 小時`;
  }

  // --------------------------------------------------------------------------
  // 活動暫存狀態（完全隔離於 saveData.xmas2026Event + localStorage 備份）
  // --------------------------------------------------------------------------
  function getBridge() {
    return window.__Game218EventBridge || null;
  }

  function getLocalStateKey(profileId) {
    return `218-xmas-2026-state-${profileId || 'default'}`;
  }

  function createEmptyDaily(dateStr) {
    return {
      date: dateStr,
      dailyEarned: 0,
      dungeonClears: 0,
      quest1Clears: 0,
      quest1Claimed: false,
      quest2Kills: 0,
      quest2Claimed: false
    };
  }

  function normalizeEventState(raw, todayStr) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const validTargets = new Set(MILESTONES.map(m => m.target));
    const claimed = Array.isArray(src.claimedMilestones)
      ? [...new Set(src.claimedMilestones.map(Number).filter(n => validTargets.has(n)))]
      : [];
    const totalEarned = Math.max(0, Math.floor(Number(src.totalEarned) || 0));
    const spent = Math.max(0, Math.floor(Number(src.spent) || 0));
    const supplyBoxCount = Math.max(0, Math.floor(Number(src.supplyBoxCount) || 0));

    let daily = src.daily && typeof src.daily === 'object' ? { ...src.daily } : createEmptyDaily(todayStr);
    if (daily.date !== todayStr) {
      daily = createEmptyDaily(todayStr);
    } else {
      daily = {
        date: todayStr,
        dailyEarned: Math.max(0, Math.min(DAILY_CAP, Math.floor(Number(daily.dailyEarned) || 0))),
        dungeonClears: Math.max(0, Math.min(DUNGEON_MAX_CLEARS, Math.floor(Number(daily.dungeonClears) || 0))),
        quest1Clears: Math.max(0, Math.min(2, Math.floor(Number(daily.quest1Clears) || 0))),
        quest1Claimed: Boolean(daily.quest1Claimed),
        quest2Kills: Math.max(0, Math.min(300, Math.floor(Number(daily.quest2Kills) || 0))),
        quest2Claimed: Boolean(daily.quest2Claimed)
      };
    }

    return {
      eventId: EVENT_ID,
      totalEarned,
      spent,
      claimedMilestones: claimed,
      supplyBoxCount,
      daily
    };
  }

  function getEventState() {
    const bridge = getBridge();
    const save = bridge?.getSaveData?.() || {};
    const { dateStr } = getTaipeiParts();
    const profileId = save.profileId || 'default';

    let candidate = save.xmas2026Event;
    if (!candidate) {
      try {
        const stored = localStorage.getItem(getLocalStateKey(profileId));
        if (stored) candidate = JSON.parse(stored);
      } catch {}
    }

    const normalized = normalizeEventState(candidate, dateStr);
    if (save && typeof save === 'object') {
      save.xmas2026Event = normalized;
    }
    return normalized;
  }

  function saveEventState(state, immediateCloud = false) {
    const bridge = getBridge();
    const save = bridge?.getSaveData?.();
    const { dateStr } = getTaipeiParts();
    const clean = normalizeEventState(state, dateStr);
    if (save) {
      save.xmas2026Event = clean;
      try {
        localStorage.setItem(getLocalStateKey(save.profileId || 'default'), JSON.stringify(clean));
      } catch {}
      bridge.persistProgress?.(immediateCloud);
      bridge.updateMenuUI?.();
    }
    return clean;
  }

  function grantDailyXueTe(state, amount) {
    const remainCap = Math.max(0, DAILY_CAP - state.daily.dailyEarned);
    const actual = Math.max(0, Math.min(amount, remainCap));
    if (actual > 0) {
      state.daily.dailyEarned += actual;
      state.totalEarned += actual;
    }
    return actual;
  }

  function isSupplyStationUnlocked(state) {
    return state.totalEarned >= SUPPLY_UNLOCK_MILESTONE &&
      MILESTONES.every(m => state.claimedMilestones.includes(m.target));
  }

  function getExtraSupplyXueTe(state) {
    if (!isSupplyStationUnlocked(state)) return 0;
    return Math.max(0, state.totalEarned - SUPPLY_UNLOCK_MILESTONE - state.spent);
  }

  function hasActionableNotification(state) {
    if (!isEventActive()) return false;
    const anyMilestone = MILESTONES.some(m => state.totalEarned >= m.target && !state.claimedMilestones.includes(m.target));
    const q1Ready = state.daily.quest1Clears >= 2 && !state.daily.quest1Claimed && state.daily.dailyEarned < DAILY_CAP;
    const q2Ready = state.daily.quest2Kills >= 300 && !state.daily.quest2Claimed && state.daily.dailyEarned < DAILY_CAP;
    const boxReady = isSupplyStationUnlocked(state) && getExtraSupplyXueTe(state) >= SUPPLY_BOX_COST;
    return anyMilestone || q1Ready || q2Ready || boxReady;
  }

  // --------------------------------------------------------------------------
  // 大廳節慶裝飾 & 活動入口
  // --------------------------------------------------------------------------
  let statusBannerTimer = null;
  let lastSupplyResultHtml = '';
  let lastModalToast = '';
  let lastDevToast = '';
  let countdownInterval = null;
  let activeSubModal = null; // null | 'milestones' | 'supply'
  let devHookBound = false;

  function ensureSnowOverlay() {
    if (!isEventActive()) {
      document.getElementById('xmas-snow-layer')?.remove();
      return;
    }
    const menuScreen = document.getElementById('scr-menu');
    if (!menuScreen || document.getElementById('xmas-snow-layer')) return;
    const layer = document.createElement('div');
    layer.id = 'xmas-snow-layer';
    layer.className = 'xmas-snow-layer';
    layer.setAttribute('aria-hidden', 'true');
    const glyphs = ['❄️', '❅', '✻', '•'];
    for (let i = 0; i < 20; i++) {
      const flake = document.createElement('span');
      flake.className = 'xmas-snowflake';
      flake.textContent = glyphs[i % glyphs.length];
      flake.style.left = `${(i * 4.9 + (i % 3) * 2.1) % 98}%`;
      flake.style.fontSize = `${10 + (i % 4) * 4}px`;
      flake.style.animationDuration = `${7.5 + (i % 6) * 1.8}s`;
      flake.style.animationDelay = `${-(i * 0.7)}s`;
      layer.appendChild(flake);
    }
    menuScreen.insertBefore(layer, menuScreen.firstChild);
  }

  function syncSnowLayerVisibility() {
    const layer = document.getElementById('xmas-snow-layer');
    if (!layer) return;
    const menuEl = document.getElementById('scr-menu');
    const menuVisible = menuEl && !menuEl.classList.contains('hidden');
    layer.style.display = menuVisible ? 'block' : 'none';
  }

  function ensureLobbyDecorationsAndEntry() {
    if (!isEventActive()) {
      document.getElementById('xmas-lobby-decos')?.remove();
      document.getElementById('xmas-entry-btn')?.remove();
      document.getElementById('xmas-snow-layer')?.remove();
      renderDevTools();
      return;
    }

    ensureSnowOverlay();
    const menuScreen = document.getElementById('scr-menu');
    if (!menuScreen) return;
    const panel = menuScreen.querySelector('.lobby-panel') || menuScreen.querySelector('.panel-box');
    if (!panel) return;

    // 1. 角落聖誕樹 / 花環 / 鈴鐺 / 禮物 / 彩燈（不阻擋任何點擊）
    if (!document.getElementById('xmas-lobby-decos')) {
      panel.style.position = panel.style.position || 'relative';
      const decos = document.createElement('div');
      decos.id = 'xmas-lobby-decos';
      decos.className = 'xmas-lobby-decos';
      decos.setAttribute('aria-hidden', 'true');
      decos.innerHTML = `
        <div class="xmas-garland-bar">
          ${Array.from({ length: 14 }).map(() => '<span class="xmas-bulb"></span>').join('')}
        </div>
        <div class="xmas-corner-deco xmas-corner-tl">🎄</div>
        <div class="xmas-corner-deco xmas-corner-tr">🔔</div>
        <div class="xmas-corner-deco xmas-corner-bl">🎁</div>
        <div class="xmas-corner-deco xmas-corner-br">⛄</div>
      `;
      panel.insertBefore(decos, panel.firstChild);
    }

    // 2. 活動專屬入口按鈕（精準置於大廳「選擇關卡出戰」正上方，簡潔不擁擠）
    const openStagesBtn = document.getElementById('btn-open-stages');
    let entryBtn = document.getElementById('xmas-entry-btn');
    if (!entryBtn && openStagesBtn && openStagesBtn.parentElement) {
      entryBtn = document.createElement('button');
      entryBtn.id = 'xmas-entry-btn';
      entryBtn.type = 'button';
      entryBtn.className = 'xmas-entry-btn btn-arcade';
      entryBtn.addEventListener('click', () => {
        getBridge()?.SoundFX?.click?.();
        openEventModal();
      });
      openStagesBtn.parentElement.insertBefore(entryBtn, openStagesBtn);
    }

    if (entryBtn) {
      const state = getEventState();
      const showTag = hasActionableNotification(state);
      const remainRuns = Math.max(0, DUNGEON_MAX_CLEARS - state.daily.dungeonClears);
      entryBtn.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="text-xl sm:text-2xl shrink-0">🎄</span>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] px-1.5 py-0.5 rounded bg-cyan-400/25 border border-cyan-300/60 text-cyan-100 font-black">12/03~12/31 聖誕限定</span>
                <span class="text-[10px] font-bold text-amber-200">${formatEventEndCountdown()}</span>
                ${showTag ? '<span class="xmas-entry-tag">可領獎</span>' : ''}
              </div>
              <div class="text-xs sm:text-sm font-black text-white truncate mt-0.5">${EVENT_TITLE}</div>
            </div>
          </div>
          <div class="shrink-0 text-right">
            <div class="text-xs font-black text-cyan-200 tabular-nums">❄️ ${state.totalEarned} 雪特</div>
            <div class="text-[10px] font-bold text-slate-200 tabular-nums">今日 ${state.daily.dailyEarned}/${DAILY_CAP} · 副本 ${remainRuns}/${DUNGEON_MAX_CLEARS}</div>
          </div>
        </div>
      `;
    }

    syncSnowLayerVisibility();
    bindDevOpenButton();
    renderDevTools();
  }

  // --------------------------------------------------------------------------
  // 活動介面彈窗（主區專注副本＋每日任務；右側為進度條軌道＋點開放大補給站）
  // --------------------------------------------------------------------------
  function ensureEventModalDOM() {
    let modal = document.getElementById('scr-xmas-event-2026');
    if (modal) return modal;

    modal = document.createElement('section');
    modal.id = 'scr-xmas-event-2026';
    modal.className = 'xmas-modal-backdrop hidden';
    modal.innerHTML = `
      <div class="xmas-modal-panel">
        <div class="xmas-modal-header">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded-md bg-rose-500/30 border border-rose-300/60 text-[10px] font-black text-rose-100">🎄 2026 聖誕限定活動</span>
              <span class="text-[11px] font-bold text-cyan-200">台灣時間 2026/12/03 ~ 12/31</span>
              <span id="xmas-end-countdown" class="text-[11px] font-black text-amber-200 tabular-nums"></span>
            </div>
            <h2 class="text-base sm:text-xl font-black text-white mt-1 leading-tight">${EVENT_TITLE}</h2>
          </div>
          <button id="btn-close-xmas-event" type="button" class="btn-arcade shrink-0 text-xs bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-lg font-bold text-white min-h-[40px]">✕ 返回大廳</button>
        </div>

        <div id="xmas-modal-body" class="xmas-modal-body custom-scroll"></div>

        <!-- 點開放大檢視的子彈窗：累積獎勵詳情 / 聖誕補給站兌換 -->
        <div id="xmas-submodal" class="xmas-submodal-backdrop hidden" role="dialog" aria-modal="true">
          <div class="xmas-submodal-card">
            <div id="xmas-submodal-content" class="flex flex-col min-h-0 flex-1"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('btn-close-xmas-event')?.addEventListener('click', () => {
      getBridge()?.SoundFX?.click?.();
      closeEventModal();
    });

    modal.addEventListener('click', ev => {
      if (ev.target === modal) {
        getBridge()?.SoundFX?.click?.();
        closeEventModal();
      }
    });

    const submodal = document.getElementById('xmas-submodal');
    submodal?.addEventListener('click', ev => {
      if (ev.target === submodal) {
        getBridge()?.SoundFX?.click?.();
        closeSubModal();
      }
    });

    return modal;
  }

  function openSubModal(kind) {
    activeSubModal = kind;
    renderSubModal();
    document.getElementById('xmas-submodal')?.classList.remove('hidden');
  }

  function closeSubModal() {
    activeSubModal = null;
    document.getElementById('xmas-submodal')?.classList.add('hidden');
  }

  function showModalToast(msg) {
    lastModalToast = msg;
    if (statusBannerTimer) clearTimeout(statusBannerTimer);
    statusBannerTimer = setTimeout(() => {
      lastModalToast = '';
      const el = document.getElementById('xmas-modal-toast');
      if (el) el.classList.add('hidden');
    }, 3600);
  }

  function renderSubModal() {
    const container = document.getElementById('xmas-submodal-content');
    if (!container || !activeSubModal) return;

    const state = getEventState();
    const supplyUnlocked = isSupplyStationUnlocked(state);
    const extraXueTe = getExtraSupplyXueTe(state);
    const exchangeableCount = Math.floor(extraXueTe / SUPPLY_BOX_COST);

    if (activeSubModal === 'supply') {
      container.innerHTML = `
        <div class="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/15 bg-gradient-to-r from-amber-950/75 via-rose-950/65 to-slate-900">
          <div>
            <div class="text-[10px] font-black text-amber-300">BONUS EXCHANGE · 400 雪特全領後開放</div>
            <h3 class="text-base sm:text-lg font-black text-white">🏪 聖誕補給站（放大兌換）</h3>
          </div>
          <button id="btn-close-xmas-submodal" type="button" class="xmas-btn-outline px-3 py-1.5">✕ 收合</button>
        </div>

        <div class="p-4 space-y-3.5 overflow-y-auto custom-scroll flex-1">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="rounded-xl border border-amber-300/45 bg-amber-950/35 p-3">
              <div class="text-[11px] font-bold text-amber-200">可用額外雪特</div>
              <div class="text-2xl font-black text-white tabular-nums mt-0.5">${supplyUnlocked ? extraXueTe : 0} <span class="text-xs text-cyan-200">雪特</span></div>
              <div class="text-[11px] text-slate-300 mt-0.5 tabular-nums">${supplyUnlocked ? `目前可立即兌換 ${exchangeableCount} 箱` : '需先領完 40~400 雪特全部 6 項獎勵'}</div>
            </div>
            <div class="rounded-xl border border-cyan-300/35 bg-slate-900/80 p-3">
              <div class="text-[11px] font-bold text-cyan-200">累計開啟統計</div>
              <div class="text-2xl font-black text-white tabular-nums mt-0.5">${state.supplyBoxCount} <span class="text-xs text-amber-200">箱</span></div>
              <div class="text-[11px] text-slate-300 mt-0.5">每 ${SUPPLY_BOX_COST} 枚額外雪特可兌換 1 次</div>
            </div>
          </div>

          <div class="rounded-2xl border border-white/15 bg-slate-900/85 p-4 flex flex-col sm:flex-row items-center gap-4">
            <div class="w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-rose-500/35 to-amber-400/35 border-2 border-amber-300/65 flex items-center justify-center text-4xl">🎁</div>
            <div class="min-w-0 flex-1 text-center sm:text-left">
              <div class="text-sm font-black text-amber-200">聖誕補給箱（重複兌換）</div>
              <p class="text-xs text-slate-200 mt-1 leading-relaxed">內含 <span class="text-amber-300 font-bold">550 ~ 950 金幣</span> 與 <span class="text-cyan-200 font-bold">普通 R / SR 配飾強化材料（1~2 個）</span>。</p>
              <p class="text-[11px] text-slate-400 mt-1">※ 不包含限定裝備與限定稱號，不會影響主線進度。</p>
            </div>
          </div>

          ${lastSupplyResultHtml
            ? `<div class="rounded-xl border border-emerald-300/60 bg-emerald-950/60 px-3.5 py-2.5 text-xs font-bold text-emerald-100">${lastSupplyResultHtml}</div>`
            : ''}

          <div class="flex items-center justify-end gap-2 pt-1">
            <button id="btn-submodal-buy-supply" type="button" ${(supplyUnlocked && extraXueTe >= SUPPLY_BOX_COST) ? '' : 'disabled'} class="xmas-btn-primary w-full sm:w-auto px-6 py-2.5 text-sm">
              ${supplyUnlocked
                ? (extraXueTe >= SUPPLY_BOX_COST ? `🎁 立即兌換 1 箱（-${SUPPLY_BOX_COST} 雪特）` : `額外雪特不足（還差 ${SUPPLY_BOX_COST - extraXueTe}）`)
                : '🔒 完成 400 雪特全部主線獎勵後解鎖'}
            </button>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/15 bg-gradient-to-r from-sky-950/80 via-slate-900 to-rose-950/60">
          <div>
            <div class="text-[10px] font-black text-cyan-300">CUMULATIVE MILESTONES · 領取後永久保留</div>
            <h3 class="text-base sm:text-lg font-black text-white">🎁 累積雪特里程碑獎勵總覽（${state.claimedMilestones.length}/${MILESTONES.length}）</h3>
          </div>
          <button id="btn-close-xmas-submodal" type="button" class="xmas-btn-outline px-3 py-1.5">✕ 收合</button>
        </div>

        <div class="p-4 space-y-3 overflow-y-auto custom-scroll flex-1">
          <div class="flex items-center justify-between text-xs font-bold text-slate-200">
            <span>目前累積：<span class="text-cyan-200 font-black tabular-nums">${state.totalEarned} / 400 雪特</span></span>
            <span class="text-slate-400">無需連續登入，達標即可永久收入帳號</span>
          </div>
          <div class="w-full h-2.5 rounded-full bg-slate-950 border border-white/10 overflow-hidden">
            <div class="h-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300" style="width: ${Math.min(100, Math.round((state.totalEarned / 400) * 100))}%"></div>
          </div>

          <div class="xmas-milestone-grid">
            ${MILESTONES.map(m => {
              const isClaimed = state.claimedMilestones.includes(m.target);
              const isUnlocked = state.totalEarned >= m.target;
              const canClaim = isUnlocked && !isClaimed;
              const cardCls = isClaimed ? 'is-claimed' : (canClaim ? 'is-claimable' : '');
              const statusText = isClaimed
                ? '<span class="px-2 py-0.5 rounded bg-emerald-400/25 text-emerald-200 text-[10px] font-black">✓ 已領取</span>'
                : (canClaim
                    ? '<span class="px-2 py-0.5 rounded bg-amber-400/30 text-amber-100 text-[10px] font-black">✨ 可領取</span>'
                    : `<span class="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-bold">還差 ${Math.max(0, m.target - state.totalEarned)} 雪特</span>`);
              let previewBlock = '';
              if (m.id === 'frame_xmas_frost') {
                previewBlock = `
                  <div class="mt-2 rounded-xl border border-cyan-300/35 bg-slate-950/75 px-2.5 py-2 flex items-center gap-2.5">
                    <div class="relative w-10 h-10 shrink-0 rounded-full p-0.5 frame-xmas-frost flex items-center justify-center">
                      <div class="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-sm">❄️</div>
                      <span class="absolute -bottom-1 -right-1 text-xs drop-shadow">⛄</span>
                    </div>
                    <div class="text-[10px] text-cyan-100/90 leading-snug">立體聖誕雪人＋六角冰晶雪花動態頭像框</div>
                  </div>
                `;
              } else if (m.id === 'card_xmas_snow') {
                previewBlock = `
                  <div class="mt-2 relative h-12 rounded-xl overflow-hidden border border-cyan-300/45 bg-slate-950">
                    <img src="${XMAS_CALLING_CARD_URL}" alt="聖誕限定名片預覽" class="w-full h-full object-cover opacity-90" style="object-position: center 22%;" />
                    <div class="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/35 to-transparent flex items-center px-2.5">
                      <span class="text-[10px] font-black text-amber-100 drop-shadow">冬日雪景節慶名片背景</span>
                    </div>
                  </div>
                `;
              }
              return `
                <div class="xmas-milestone-card ${cardCls}">
                  <div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-black text-cyan-200 tabular-nums">❄️ ${m.target} 雪特</span>
                      ${statusText}
                    </div>
                    <div class="flex items-center gap-2 mt-1.5">
                      <span class="text-2xl shrink-0">${m.icon}</span>
                      <div class="min-w-0">
                        <div class="text-xs font-black text-white">${m.name}</div>
                        <div class="text-[10px] text-slate-300 leading-snug mt-0.5">${m.desc}</div>
                      </div>
                    </div>
                    ${previewBlock}
                  </div>
                  <button type="button" data-xmas-sub-claim="${m.target}" ${canClaim ? '' : 'disabled'} class="xmas-btn-primary w-full py-1.5 text-[11px]">
                    ${isClaimed ? '已永久收入帳號' : (canClaim ? '🎁 立即領取獎勵' : '未達累積門檻')}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    document.getElementById('btn-close-xmas-submodal')?.addEventListener('click', () => {
      getBridge()?.SoundFX?.click?.();
      closeSubModal();
    });

    document.getElementById('btn-submodal-buy-supply')?.addEventListener('click', () => {
      buySupplyBox();
    });

    container.querySelectorAll('[data-xmas-sub-claim]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Number(btn.getAttribute('data-xmas-sub-claim'));
        claimMilestone(target);
      });
    });
  }

  function renderEventModal() {
    if (!isEventActive()) return;
    ensureEventModalDOM();
    const body = document.getElementById('xmas-modal-body');
    const countdownEl = document.getElementById('xmas-end-countdown');
    if (countdownEl) countdownEl.textContent = formatEventEndCountdown();
    if (!body) return;

    const bridge = getBridge();
    const state = getEventState();
    const remainDaily = Math.max(0, DAILY_CAP - state.daily.dailyEarned);
    const remainDungeon = Math.max(0, DUNGEON_MAX_CLEARS - state.daily.dungeonClears);
    const supplyUnlocked = isSupplyStationUnlocked(state);
    const extraXueTe = getExtraSupplyXueTe(state);
    const exchangeableCount = Math.floor(extraXueTe / SUPPLY_BOX_COST);
    const claimableMilestones = MILESTONES.filter(m => state.totalEarned >= m.target && !state.claimedMilestones.includes(m.target)).length;
    const progressPct = Math.min(100, Math.round((state.totalEarned / SUPPLY_UNLOCK_MILESTONE) * 100));
    const selectedHero = bridge?.getSelectedHero?.();
    const heroValid = selectedHero && bridge?.isHeroUnlocked?.(selectedHero.id);

    body.innerHTML = `
      ${lastModalToast ? `<div id="xmas-modal-toast" class="rounded-xl border border-emerald-300/60 bg-emerald-950/75 px-3 py-2 text-xs font-black text-emerald-100">${lastModalToast}</div>` : '<div id="xmas-modal-toast" class="hidden"></div>'}

      <!-- 頂部濃縮數據列：累積雪特 + 今日上限 + 重置倒數 -->
      <div class="xmas-section-card flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-400/30 to-sky-700/40 border border-cyan-300/60 flex items-center justify-center text-2xl shrink-0">❄️</div>
          <div>
            <div class="text-[11px] font-bold text-cyan-200">累積活動貨幣（永久累積不隔日清零）</div>
            <div class="text-xl font-black text-white tabular-nums">${state.totalEarned} <span class="text-sm text-cyan-300">雪特</span> <span class="text-xs font-bold text-slate-300">/ 主線 400 · 約 5 天即可拿滿</span></div>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <div class="rounded-xl border border-amber-300/40 bg-slate-900/85 px-3 py-1.5">
            <div class="text-[10px] text-amber-200 font-bold">今日進度上限</div>
            <div class="font-black text-white tabular-nums">${state.daily.dailyEarned} / ${DAILY_CAP}（剩 ${remainDaily}）</div>
          </div>
          <div class="rounded-xl border border-cyan-300/40 bg-slate-900/85 px-3 py-1.5">
            <div class="text-[10px] text-cyan-200 font-bold">00:00 重置</div>
            <div id="xmas-daily-reset-timer" class="font-black text-white tabular-nums">${formatTaipeiResetCountdown()}</div>
          </div>
        </div>
      </div>

      <!-- 主次雙欄：左側為核心戰鬥副本＆每日任務，右側為精簡里程碑進度軌＆補給站點開放大按鈕 -->
      <div class="xmas-layout-grid">
        <div class="xmas-main-col">
          <!-- 聖誕限定副本：冰雪失控 -->
          <div class="xmas-dungeon-hero space-y-3">
            <div class="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-300/45 text-[10px] font-black text-cyan-100">
                  <span>❄️ 聖誕專屬三階段副本</span>
                </div>
                <h3 class="text-base sm:text-lg font-black text-white mt-1">🛷 冰雪失控：突襲暴走雪橇王</h3>
                <p class="text-[11px] text-cyan-100/90 mt-0.5">每日挑戰 ${DUNGEON_MAX_CLEARS} 次，通關每次固定 +${DUNGEON_REWARD} 雪特（每日最多 ${DUNGEON_MAX_CLEARS * DUNGEON_REWARD} · 同步計算每日任務）。</p>
              </div>
              <div class="shrink-0 px-3 py-1.5 rounded-xl bg-slate-950/75 border border-cyan-300/50 text-center">
                <div class="text-[10px] font-bold text-cyan-200">今日剩餘次數</div>
                <div class="text-sm font-black text-white tabular-nums">${remainDungeon} / ${DUNGEON_MAX_CLEARS}</div>
              </div>
            </div>

            <div class="xmas-phase-strip text-[11px]">
              <div class="xmas-phase-step">
                <div class="font-black text-sky-200">01 · 雪地怪物群</div>
                <div class="text-slate-300 mt-0.5 leading-snug">雪球小鬼、冰霜雪人與寒風法師湧入。</div>
              </div>
              <div class="xmas-phase-step">
                <div class="font-black text-cyan-200">02 · 冰雪守衛</div>
                <div class="text-slate-300 mt-0.5 leading-snug">高防冰晶精英列陣登場，強化攻勢。</div>
              </div>
              <div class="xmas-phase-step is-boss">
                <div class="font-black text-rose-200">03 · 暴走雪橇王</div>
                <div class="text-slate-200 mt-0.5 leading-snug">聖誕限定 Boss：衝鋒、炸彈禮盒與極寒冰錐。</div>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-white/10">
              <div class="text-[11px] font-bold ${heroValid ? 'text-emerald-200' : 'text-rose-300'}">
                ${heroValid ? `出戰夥伴：【${selectedHero.name}】（不限角色皆可挑戰）` : '⚠️ 目前大廳選中夥伴尚未解鎖，請先切換已解鎖夥伴！'}
              </div>
              <button id="btn-start-xmas-dungeon" type="button" ${(remainDungeon > 0 && heroValid) ? '' : 'disabled'} class="xmas-btn-festive btn-arcade w-full sm:w-auto">
                ${remainDungeon > 0 ? '⚔️ 進入冰雪失控副本（+20 雪特）' : '今日 3 次副本獎勵已領滿'}
              </button>
            </div>
          </div>

          <!-- 每日限定任務 -->
          <div class="xmas-section-card space-y-2.5">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <h3 class="text-sm font-black text-cyan-200">📋 每日限定任務（每日最多 +20 雪特）</h3>
              <span class="text-[11px] text-slate-300">所有關卡與聖誕副本皆可同步累計</span>
            </div>

            <div class="xmas-quest-grid">
              <div class="rounded-xl border ${state.daily.quest1Claimed ? 'border-emerald-400/45 bg-emerald-950/30' : (state.daily.quest1Clears >= 2 ? 'border-amber-300/75 bg-amber-950/30' : 'border-white/10 bg-slate-900/75')} p-3 flex flex-col justify-between gap-2.5">
                <div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-black text-white">🗺️ 冒險家的日常</span>
                    <span class="text-[11px] font-black text-cyan-200">+10 雪特</span>
                  </div>
                  <p class="text-[11px] text-slate-300 mt-1">完成任意遊戲關卡 2 次</p>
                  <div class="mt-2 w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div class="h-full bg-cyan-400" style="width: ${Math.min(100, (state.daily.quest1Clears / 2) * 100)}%"></div>
                  </div>
                  <div class="mt-1 flex items-center justify-between text-[11px] font-bold">
                    <span class="text-slate-400">今日進度</span>
                    <span class="text-amber-200 tabular-nums">${state.daily.quest1Clears} / 2</span>
                  </div>
                </div>
                <button type="button" data-xmas-claim-quest="1" ${(state.daily.quest1Clears >= 2 && !state.daily.quest1Claimed && remainDaily > 0) ? '' : 'disabled'} class="xmas-btn-primary w-full">
                  ${state.daily.quest1Claimed ? '✓ 今日已領取' : (state.daily.quest1Clears >= 2 ? '❄️ 領取 10 雪特' : '進行中')}
                </button>
              </div>

              <div class="rounded-xl border ${state.daily.quest2Claimed ? 'border-emerald-400/45 bg-emerald-950/30' : (state.daily.quest2Kills >= 300 ? 'border-amber-300/75 bg-amber-950/30' : 'border-white/10 bg-slate-900/75')} p-3 flex flex-col justify-between gap-2.5">
                <div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-black text-white">🧹 雪地清掃員</span>
                    <span class="text-[11px] font-black text-cyan-200">+10 雪特</span>
                  </div>
                  <p class="text-[11px] text-slate-300 mt-1">累積擊敗 300 隻敵人（即時更新）</p>
                  <div class="mt-2 w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div class="h-full bg-amber-300" style="width: ${Math.min(100, Math.round((state.daily.quest2Kills / 300) * 100))}%"></div>
                  </div>
                  <div class="mt-1 flex items-center justify-between text-[11px] font-bold">
                    <span class="text-slate-400">今日進度</span>
                    <span class="text-amber-200 tabular-nums">${state.daily.quest2Kills} / 300</span>
                  </div>
                </div>
                <button type="button" data-xmas-claim-quest="2" ${(state.daily.quest2Kills >= 300 && !state.daily.quest2Claimed && remainDaily > 0) ? '' : 'disabled'} class="xmas-btn-primary w-full">
                  ${state.daily.quest2Claimed ? '✓ 今日已領取' : (state.daily.quest2Kills >= 300 ? '❄️ 領取 10 雪特' : '進行中')}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 右側側欄：精簡累積進度軌 + 補給站點開放大兌換（收合不擋主空間） -->
        <aside class="xmas-side-rail">
          <div class="xmas-rail-card">
            <div class="flex items-center justify-between gap-2">
              <div>
                <div class="text-xs font-black text-amber-200">🎁 累積進度里程碑</div>
                <div class="text-[10px] text-slate-300 tabular-nums">已領 ${state.claimedMilestones.length}/${MILESTONES.length}${claimableMilestones > 0 ? ` · <span class="text-amber-300 font-black">${claimableMilestones} 項可領</span>` : ''}</div>
              </div>
              <button id="btn-expand-xmas-milestones" type="button" class="xmas-btn-outline px-2.5 py-1 text-[11px] min-h-[34px]">⤢ 放大</button>
            </div>

            <div class="xmas-rail-track">
              <div class="xmas-rail-line-bg">
                <div class="xmas-rail-line-fill" style="height: ${progressPct}%"></div>
              </div>
              ${MILESTONES.map(m => {
                const isClaimed = state.claimedMilestones.includes(m.target);
                const isUnlocked = state.totalEarned >= m.target;
                const canClaim = isUnlocked && !isClaimed;
                const nodeCls = isClaimed ? 'is-claimed' : (canClaim ? 'is-claimable' : '');
                const badge = isClaimed
                  ? '<span class="text-[10px] font-black text-emerald-300 shrink-0">✓ 已領</span>'
                  : (canClaim
                      ? '<span class="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[10px] font-black shrink-0">領取</span>'
                      : `<span class="text-[10px] font-bold text-slate-400 tabular-nums shrink-0">${m.target}</span>`);
                return `
                  <button type="button" class="xmas-rail-node ${nodeCls}" data-xmas-rail-node="${m.target}" data-can-claim="${canClaim ? '1' : '0'}" title="${m.desc}">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="text-base shrink-0">${m.icon}</span>
                      <div class="min-w-0">
                        <div class="text-[11px] font-black text-white truncate">${m.shortName}</div>
                        <div class="text-[9px] text-slate-400 tabular-nums">${m.target} 雪特</div>
                      </div>
                    </div>
                    ${badge}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="xmas-supply-mini ${supplyUnlocked ? '' : 'is-locked'}">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-black ${supplyUnlocked ? 'text-amber-200' : 'text-slate-300'}">🏪 聖誕補給站</div>
              <span class="px-2 py-0.5 rounded text-[10px] font-black ${supplyUnlocked ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-300/45' : 'bg-slate-800 text-slate-400'}">
                ${supplyUnlocked ? '已開放' : '400 全領解鎖'}
              </span>
            </div>
            <div class="text-[11px] text-slate-300 leading-snug">
              ${supplyUnlocked
                ? `額外雪特：<span class="text-cyan-200 font-black tabular-nums">${extraXueTe}</span>（可換 <span class="text-amber-200 font-black tabular-nums">${exchangeableCount}</span> 箱 · 已開 ${state.supplyBoxCount} 次）`
                : '不佔主版面！集滿 400 雪特並領完主線獎勵後，點下方按鈕放大兌換補給箱。'}
            </div>
            <button id="btn-expand-xmas-supply" type="button" class="xmas-btn-primary w-full">
              ${supplyUnlocked && exchangeableCount > 0 ? `⤢ 點開放大兌換（可換 ${exchangeableCount} 箱）` : '⤢ 點開放大兌換補給站'}
            </button>
          </div>
        </aside>
      </div>
    `;

    // 綁定互動按鈕
    body.querySelectorAll('[data-xmas-rail-node]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = Number(btn.getAttribute('data-xmas-rail-node'));
        const canClaim = btn.getAttribute('data-can-claim') === '1';
        if (canClaim) {
          claimMilestone(target);
        } else {
          getBridge()?.SoundFX?.click?.();
          openSubModal('milestones');
        }
      });
    });

    body.querySelectorAll('[data-xmas-claim-quest]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qNum = Number(btn.getAttribute('data-xmas-claim-quest'));
        claimDailyQuest(qNum);
      });
    });

    document.getElementById('btn-expand-xmas-milestones')?.addEventListener('click', () => {
      getBridge()?.SoundFX?.click?.();
      openSubModal('milestones');
    });

    document.getElementById('btn-expand-xmas-supply')?.addEventListener('click', () => {
      getBridge()?.SoundFX?.click?.();
      openSubModal('supply');
    });

    document.getElementById('btn-start-xmas-dungeon')?.addEventListener('click', () => {
      startChristmasDungeon();
    });

    if (activeSubModal) renderSubModal();
  }

  function openEventModal() {
    if (!isEventActive()) return;
    ensureEventModalDOM();
    closeSubModal();
    renderEventModal();
    document.getElementById('scr-xmas-event-2026')?.classList.remove('hidden');
    syncSnowLayerVisibility();
    if (!countdownInterval) {
      countdownInterval = setInterval(() => {
        const modal = document.getElementById('scr-xmas-event-2026');
        if (!modal || modal.classList.contains('hidden')) {
          clearInterval(countdownInterval);
          countdownInterval = null;
          return;
        }
        const resetEl = document.getElementById('xmas-daily-reset-timer');
        if (resetEl) resetEl.textContent = formatTaipeiResetCountdown();
        const endEl = document.getElementById('xmas-end-countdown');
        if (endEl) endEl.textContent = formatEventEndCountdown();
      }, 1000);
    }
  }

  function closeEventModal() {
    closeSubModal();
    document.getElementById('scr-xmas-event-2026')?.classList.add('hidden');
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    syncSnowLayerVisibility();
  }

  // --------------------------------------------------------------------------
  // 領獎 / 每日任務 / 補給站邏輯
  // --------------------------------------------------------------------------
  function claimMilestone(target) {
    const bridge = getBridge();
    const save = bridge?.getSaveData?.();
    if (!save || !isEventActive()) return;
    const milestone = MILESTONES.find(m => m.target === target);
    if (!milestone) return;
    const state = getEventState();
    if (state.totalEarned < target || state.claimedMilestones.includes(target)) {
      bridge.SoundFX?.hurt?.();
      return;
    }

    state.claimedMilestones.push(target);
    milestone.grant(save);
    saveEventState(state, true);
    bridge.SoundFX?.victory?.();
    showModalToast(`🎉 已永久領取【${milestone.name}】！活動結束後仍會保留於帳號中。`);
    renderEventModal();
    ensureLobbyDecorationsAndEntry();
  }

  function claimDailyQuest(questIndex) {
    const bridge = getBridge();
    if (!bridge || !isEventActive()) return;
    const state = getEventState();
    let gained = 0;
    let label = '';

    if (questIndex === 1 && state.daily.quest1Clears >= 2 && !state.daily.quest1Claimed) {
      state.daily.quest1Claimed = true;
      gained = grantDailyXueTe(state, QUEST_REWARD);
      label = '冒險家的日常';
    } else if (questIndex === 2 && state.daily.quest2Kills >= 300 && !state.daily.quest2Claimed) {
      state.daily.quest2Claimed = true;
      gained = grantDailyXueTe(state, QUEST_REWARD);
      label = '雪地清掃員';
    } else {
      bridge.SoundFX?.hurt?.();
      return;
    }

    saveEventState(state, false);
    bridge.SoundFX?.buy?.();
    showModalToast(`❄️ 完成每日任務「${label}」，獲得 +${gained} 雪特！（今日累計 ${state.daily.dailyEarned}/${DAILY_CAP}）`);
    renderEventModal();
    ensureLobbyDecorationsAndEntry();
  }

  function buySupplyBox() {
    const bridge = getBridge();
    const save = bridge?.getSaveData?.();
    if (!bridge || !save || !isEventActive()) return;
    const state = getEventState();
    if (!isSupplyStationUnlocked(state) || getExtraSupplyXueTe(state) < SUPPLY_BOX_COST) {
      bridge.SoundFX?.hurt?.();
      return;
    }

    state.spent += SUPPLY_BOX_COST;
    state.supplyBoxCount += 1;

    const coinsGain = 550 + Math.floor(Math.random() * 401);
    save.coins = (Number(save.coins) || 0) + coinsGain;

    // 僅給予常駐普通 R/SR 配飾強化材料（絕不掉落限定道具與奶鼠）
    const standardPool = (bridge.ABSURD_GEARS || []).filter(g => !g.eventExclusive && (g.rarity === 'R' || g.rarity === 'SR'));
    const ownedStandardPool = standardPool.filter(g => (save.ownedGears?.[g.id] || 0) > 0);
    const pickPool = ownedStandardPool.length > 0 ? ownedStandardPool : standardPool;
    const materialCount = Math.random() < 0.35 ? 2 : 1;
    const matNames = [];
    save.gearDuplicates = save.gearDuplicates && typeof save.gearDuplicates === 'object' ? save.gearDuplicates : {};

    for (let i = 0; i < materialCount && pickPool.length > 0; i++) {
      const picked = pickPool[Math.floor(Math.random() * pickPool.length)];
      save.gearDuplicates[picked.id] = (save.gearDuplicates[picked.id] || 0) + 1;
      matNames.push(`${picked.icon}${picked.name} 強化材料×1`);
    }

    lastSupplyResultHtml = `🎁 開啟第 ${state.supplyBoxCount} 個聖誕補給箱！獲得 🪙 <span class="text-amber-300">+${coinsGain} 金幣</span>${matNames.length ? ` ＋ 🔧 ${matNames.join('、')}` : ''}`;
    saveEventState(state, true);
    bridge.SoundFX?.victory?.();
    renderEventModal();
    ensureLobbyDecorationsAndEntry();
  }

  // --------------------------------------------------------------------------
  // 開發者模式專屬測試工具（動態掛載至 #dev-xmas-event-tools，保持解耦）
  // --------------------------------------------------------------------------
  function bindDevOpenButton() {
    if (devHookBound) return;
    const btn = document.getElementById('btn-open-dev');
    if (!btn) return;
    devHookBound = true;
    btn.addEventListener('click', () => {
      renderDevTools();
    });
  }

  function renderDevTools() {
    const container = document.getElementById('dev-xmas-event-tools');
    if (!container) return;

    const bridge = getBridge();
    const save = bridge?.getSaveData?.();
    if (!isEventActive() || !save?.developerMode) {
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }

    const state = getEventState();
    const remainRuns = Math.max(0, DUNGEON_MAX_CLEARS - state.daily.dungeonClears);
    const supplyUnlocked = isSupplyStationUnlocked(state);
    const hasBeiruta = (save.ownedGears?.elsa_beiruta || 0) > 0;
    const equippedBeiruta = save.equippedGears?.head === 'elsa_beiruta';

    container.classList.remove('hidden');
    container.innerHTML = `
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="text-xs font-black text-cyan-200">🎄 2026 聖誕限定活動測試面板（${EVENT_TITLE}）</div>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-[10px] font-bold text-slate-300 tabular-nums">
            累積 ${state.totalEarned} 雪特 · 今日 ${state.daily.dailyEarned}/${DAILY_CAP} · 副本剩 ${remainRuns}/${DUNGEON_MAX_CLEARS} · 補給站 ${supplyUnlocked ? '已開放' : '未開放'}
          </span>
          <button type="button" data-dev-xmas="openModal" class="btn-arcade bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-100 font-black py-1 px-2 rounded-lg border border-cyan-300/50 text-[10px]">開啟活動介面</button>
        </div>
      </div>
      <div class="text-[11px] text-slate-300">
        貝如塔狀態：${hasBeiruta ? (equippedBeiruta ? '<span class="text-emerald-300 font-bold">已持有且穿戴於頭部</span>' : '<span class="text-amber-200 font-bold">已持有（未穿戴）</span>') : '尚未領取'} ·
        今日任務一 ${state.daily.quest1Clears}/2 (${state.daily.quest1Claimed ? '已領' : '未領'}) ·
        任務二 ${state.daily.quest2Kills}/300 (${state.daily.quest2Claimed ? '已領' : '未領'})
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <button type="button" data-dev-xmas="add40" class="btn-arcade bg-cyan-600/80 hover:bg-cyan-500 text-white font-black py-2 px-2.5 rounded-xl border border-cyan-300/60">+40 雪特（直加）</button>
        <button type="button" data-dev-xmas="add100" class="btn-arcade bg-sky-600/80 hover:bg-sky-500 text-white font-black py-2 px-2.5 rounded-xl border border-sky-300/60">+100 雪特（直加）</button>
        <button type="button" data-dev-xmas="set400" class="btn-arcade bg-amber-600/80 hover:bg-amber-500 text-white font-black py-2 px-2.5 rounded-xl border border-amber-300/60">直衝 400 雪特全開</button>
        <button type="button" data-dev-xmas="completeQuests" class="btn-arcade bg-emerald-600/80 hover:bg-emerald-500 text-white font-black py-2 px-2.5 rounded-xl border border-emerald-300/60">完成今日雙任務</button>
        <button type="button" data-dev-xmas="resetDaily" class="btn-arcade bg-indigo-600/80 hover:bg-indigo-500 text-white font-black py-2 px-2.5 rounded-xl border border-indigo-300/60">模擬跨日重置</button>
        <button type="button" data-dev-xmas="equipBeiruta" class="btn-arcade bg-fuchsia-600/80 hover:bg-fuchsia-500 text-white font-black py-2 px-2.5 rounded-xl border border-fuchsia-300/60">領取並穿戴貝如塔</button>
        <button type="button" data-dev-xmas="equipXmasProfile" class="btn-arcade bg-teal-600/85 hover:bg-teal-500 text-white font-black py-2 px-2.5 rounded-xl border border-teal-300/60">套用雪人框＆名片</button>
        <button type="button" data-dev-xmas="openDungeon" class="btn-arcade bg-rose-600/85 hover:bg-rose-500 text-white font-black py-2 px-2.5 rounded-xl border border-rose-300/60">直接挑戰冰雪副本</button>
        <button type="button" data-dev-xmas="resetEvent" class="btn-arcade bg-slate-700 hover:bg-slate-600 text-rose-200 font-black py-2 px-2.5 rounded-xl border border-rose-400/50 sm:col-span-4">重設活動測試進度</button>
      </div>
      ${lastDevToast ? `<div class="text-[11px] font-bold text-amber-200">${lastDevToast}</div>` : ''}
    `;

    container.querySelectorAll('[data-dev-xmas]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-dev-xmas');
        handleDevAction(action);
      });
    });
  }

  function handleDevAction(action) {
    const bridge = getBridge();
    const save = bridge?.getSaveData?.();
    if (!bridge || !save) return;
    const state = getEventState();
    const devToastEl = document.getElementById('dev-toast');

    if (action === 'openModal') {
      bridge.SoundFX?.click?.();
      openEventModal();
      return;
    } else if (action === 'add40' || action === 'add100') {
      const delta = action === 'add40' ? 40 : 100;
      state.totalEarned += delta;
      saveEventState(state, false);
      bridge.SoundFX?.buy?.();
      lastDevToast = `🛠️ 已直接發放 +${delta} 雪特（目前累積 ${state.totalEarned} 雪特，不計入每日 80 上限以便測試）。`;
    } else if (action === 'set400') {
      state.totalEarned = Math.max(state.totalEarned, 400);
      MILESTONES.forEach(m => {
        if (!state.claimedMilestones.includes(m.target)) {
          state.claimedMilestones.push(m.target);
          m.grant(save);
        }
      });
      saveEventState(state, true);
      bridge.SoundFX?.victory?.();
      lastDevToast = '🛠️ 已發放至 400 雪特並全領 6 項里程碑獎勵，「聖誕補給站」已開放測試！';
    } else if (action === 'completeQuests') {
      state.daily.quest1Clears = 2;
      state.daily.quest2Kills = 300;
      saveEventState(state, false);
      bridge.SoundFX?.levelup?.();
      lastDevToast = '🛠️ 已將今日任務一（2/2）與任務二（300/300）設為待領取狀態！';
    } else if (action === 'resetDaily') {
      const { dateStr } = getTaipeiParts();
      state.daily = createEmptyDaily(dateStr);
      saveEventState(state, false);
      bridge.SoundFX?.click?.();
      lastDevToast = '🛠️ 已模擬 00:00 跨日重置：保留累積雪特與已領永久獎勵，今日上限 (0/80) 與副本次數 (3/3) 已刷新！';
    } else if (action === 'equipBeiruta') {
      save.ownedGears = save.ownedGears && typeof save.ownedGears === 'object' ? save.ownedGears : {};
      save.ownedGears.elsa_beiruta = Math.max(1, Number(save.ownedGears.elsa_beiruta) || 0);
      save.equippedGears = save.equippedGears && typeof save.equippedGears === 'object' ? save.equippedGears : { head: null, face: null, back: null };
      save.equippedGears.head = 'elsa_beiruta';
      if (!state.claimedMilestones.includes(300)) state.claimedMilestones.push(300);
      state.totalEarned = Math.max(state.totalEarned, 300);
      saveEventState(state, true);
      bridge.SoundFX?.victory?.();
      lastDevToast = '🛠️ 已發放 SSR「Elsa 的貝如塔」並直接穿戴於頭部配飾欄位，進場戰鬥即可測試緩速／凍結特效！';
    } else if (action === 'equipXmasProfile') {
      save.unlockedFrames = Array.isArray(save.unlockedFrames) ? save.unlockedFrames : ['default'];
      if (!save.unlockedFrames.includes('xmas_2026_frost')) save.unlockedFrames.push('xmas_2026_frost');
      save.unlockedCallingCards = Array.isArray(save.unlockedCallingCards) ? save.unlockedCallingCards : ['default'];
      if (!save.unlockedCallingCards.includes('xmas_2026_snow')) save.unlockedCallingCards.push('xmas_2026_snow');
      save.unlockedTitles = Array.isArray(save.unlockedTitles) ? save.unlockedTitles : [];
      if (!save.unlockedTitles.includes('xmas_2026_big_ice')) save.unlockedTitles.push('xmas_2026_big_ice');
      save.playerProfile = save.playerProfile && typeof save.playerProfile === 'object' ? save.playerProfile : {};
      save.playerProfile.avatarFrameId = 'xmas_2026_frost';
      save.playerProfile.callingCardId = 'xmas_2026_snow';
      save.playerProfile.titleId = 'xmas_2026_big_ice';
      [40, 160, 400].forEach(t => {
        if (!state.claimedMilestones.includes(t)) state.claimedMilestones.push(t);
      });
      state.totalEarned = Math.max(state.totalEarned, 400);
      saveEventState(state, true);
      bridge.SoundFX?.victory?.();
      lastDevToast = '🛠️ 已解鎖並套用「雪花雪人頭像框」＋「聖誕限定名片」＋「218有大冰」稱號，點擊大廳個人名片即可預覽！';
    } else if (action === 'openDungeon') {
      if (state.daily.dungeonClears >= DUNGEON_MAX_CLEARS) {
        state.daily.dungeonClears = Math.max(0, DUNGEON_MAX_CLEARS - 1);
        saveEventState(state, false);
      }
      bridge.SoundFX?.click?.();
      startChristmasDungeon(false);
      return;
    } else if (action === 'resetEvent') {
      const { dateStr } = getTaipeiParts();
      lastSupplyResultHtml = '';
      lastModalToast = '';
      const fresh = normalizeEventState({ daily: createEmptyDaily(dateStr) }, dateStr);
      save.xmas2026Event = fresh;
      try {
        localStorage.removeItem(getLocalStateKey(save.profileId || 'default'));
      } catch {}
      saveEventState(fresh, true);
      bridge.SoundFX?.click?.();
      lastDevToast = '🛠️ 已重設 2026 聖誕活動進度（已寫入帳號存檔的永久收藏保留不動）。';
    }

    if (devToastEl && lastDevToast) devToastEl.textContent = lastDevToast;
    renderDevTools();
    renderEventModal();
    ensureLobbyDecorationsAndEntry();
  }

  // --------------------------------------------------------------------------
  // 聖誕限定副本「冰雪失控」（三階段＋最終 Boss「暴走雪橇王」）
  // --------------------------------------------------------------------------
  function drawXmasEnemyVisual(ctx, e) {
    const r = e.radius;
    const kind = e.xmasKind || 'snowImp';

    if (kind === 'sleighBoss') {
      // 暴走雪橇王：聖誕紅金雪橇＋麋鹿角＋冰藍王冠＋發光雙眼
      ctx.save();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, r * 0.55);
      ctx.lineTo(r * 0.85, r * 0.55);
      ctx.quadraticCurveTo(r * 1.12, r * 0.55, r * 1.08, r * 0.2);
      ctx.stroke();

      ctx.fillStyle = '#be123c';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.12, r * 1.56, r * 0.62, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, -r * 0.55);
      ctx.lineTo(r * 0.08, -r * 1.05);
      ctx.lineTo(r * 0.38, -r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(r * 0.1, -r * 1.05, r * 0.13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-r * 0.14, -r * 0.3, 4.5, 0, Math.PI * 2);
      ctx.arc(r * 0.18, -r * 0.3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.08, r * 0.34, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (kind === 'iceGuard') {
      ctx.save();
      ctx.fillStyle = '#0369a1';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.08);
      ctx.lineTo(r * 0.88, -r * 0.2);
      ctx.lineTo(r * 0.65, r * 0.92);
      ctx.lineTo(-r * 0.65, r * 0.92);
      ctx.lineTo(-r * 0.88, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-r * 0.42, -r * 0.26, r * 0.24, 6);
      ctx.fillRect(r * 0.18, -r * 0.26, r * 0.24, 6);
      ctx.restore();
      return;
    }

    if (kind === 'frostMage') {
      ctx.save();
      ctx.fillStyle = '#1e3a8a';
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r * 0.55, -r * 0.55);
      ctx.lineTo(-r * 0.55, -r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-5, -2, 3, 0, Math.PI * 2);
      ctx.arc(5, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.fillStyle = kind === 'snowman' ? '#e0f2fe' : '#bae6fd';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-r * 0.65, r * 0.12, r * 1.3, r * 0.28);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.18, 3.2, 0, Math.PI * 2);
    ctx.arc(r * 0.25, -r * 0.18, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'snowman') {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.05);
      ctx.lineTo(r * 0.42, r * 0.06);
      ctx.lineTo(0, r * 0.14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGiftProjectile(ctx, ep) {
    ctx.save();
    ctx.rotate(ep.rot || 0);
    const s = ep.radius * 1.45;
    ctx.fillStyle = ep.isIcicle ? '#67e8f9' : '#dc2626';
    ctx.strokeStyle = ep.isIcicle ? '#e0f2fe' : '#fde047';
    ctx.lineWidth = 2;
    if (ep.isIcicle) {
      ctx.beginPath();
      ctx.moveTo(s * 1.15, 0);
      ctx.lineTo(-s * 0.7, s * 0.52);
      ctx.lineTo(-s * 0.7, -s * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(-s * 0.68, -s * 0.68, s * 1.36, s * 1.36, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-s * 0.18, -s * 0.68, s * 0.36, s * 1.36);
      ctx.fillRect(-s * 0.68, -s * 0.18, s * 1.36, s * 0.36);
    }
    ctx.restore();
  }

  function spawnXmasMob(bridge, xmasKind) {
    const base = bridge.spawnZombie('normal');
    if (!base) return null;
    const gs = bridge.gameState;
    base.xmasKind = xmasKind;
    base.customDraw = drawXmasEnemyVisual;

    if (xmasKind === 'iceGuard') {
      base.isElite = true;
      base.radius = 34;
      base.maxHp = Math.round(280 + gs.elapsed * 3.5);
      base.hp = base.maxHp;
      base.speed = 76;
      base.dmg = 17;
      base.color = '#0284c7';
    } else if (xmasKind === 'frostMage') {
      base.isMage = true;
      base.radius = 21;
      base.maxHp = Math.round(62 + gs.elapsed * 1.2);
      base.hp = base.maxHp;
      base.speed = 66;
      base.dmg = 11;
    } else if (xmasKind === 'snowman') {
      base.radius = 23;
      base.maxHp = Math.round(52 + gs.elapsed * 1.1);
      base.hp = base.maxHp;
      base.speed = 72;
      base.dmg = 11;
    } else {
      base.radius = 18;
      base.maxHp = Math.round(34 + gs.elapsed * 0.9);
      base.hp = base.maxHp;
      base.speed = 88;
      base.dmg = 9;
    }
    return base;
  }

  function spawnSleighKingBoss(bridge) {
    const boss = bridge.spawnZombie('boss');
    if (!boss) return null;
    boss.xmasKind = 'sleighBoss';
    boss.customDraw = drawXmasEnemyVisual;
    boss.radius = 64;
    boss.maxHp = 2850;
    boss.hp = 2850;
    boss.speed = 92;
    boss.dmg = 24;
    boss._xmasAttackCd = 2.0;
    boss._xmasPattern = 0;
    boss._xmasRushTimer = 0;
    boss._xmasRushVx = 0;
    boss._xmasRushVy = 0;

    boss.customBossUpdate = function (e, dt, _p, gs, effectiveSpeed, dx, dy, dist) {
      if (e.freezeTimer > 0) return; // Boss 免疫凍結（僅受緩速），此處雙重保護
      if (e._xmasRushTimer > 0) {
        e._xmasRushTimer -= dt;
        const slowFactor = e.elsaChillTimer > 0 ? 0.7 : 1;
        e.x += e._xmasRushVx * slowFactor * dt;
        e.y += e._xmasRushVy * slowFactor * dt;
        if (Math.random() < 0.45) {
          bridge.spawnParticles?.(e.x, e.y, '#bae6fd', 2, 70);
        }
        return;
      }

      if (dist > 0) {
        e.x += (dx / dist) * effectiveSpeed * dt;
        e.y += (dy / dist) * effectiveSpeed * dt;
      }

      e._xmasAttackCd -= dt;
      if (e._xmasAttackCd <= 0) {
        const pattern = e._xmasPattern % 3;
        e._xmasPattern += 1;

        if (pattern === 0 && dist > 1) {
          e._xmasRushTimer = 0.72;
          const rushSpd = 320;
          e._xmasRushVx = (dx / dist) * rushSpd;
          e._xmasRushVy = (dy / dist) * rushSpd;
          e._xmasAttackCd = 2.6;
          bridge.addFloatText?.(e.x, e.y - 68, '🛷 暴走雪橇衝撞！', '#fde047', 16);
          gs.shockwaves?.push({
            x: e.x, y: e.y, radius: 14, maxRadius: 110, life: 0.35, maxLife: 0.35,
            customStroke: '#ef4444', customFill: 'rgba(239,68,68,0.16)'
          });
        } else if (pattern === 1) {
          const count = 10;
          const baseAng = Math.atan2(dy, dx);
          for (let i = 0; i < count; i++) {
            const ang = baseAng + (Math.PI * 2 * i) / count;
            gs.enemyProjectiles?.push({
              x: e.x, y: e.y,
              vx: Math.cos(ang) * 205,
              vy: Math.sin(ang) * 205,
              radius: 11,
              dmg: 14,
              life: 3.1,
              rot: ang,
              color: '#ef4444',
              customDraw: drawGiftProjectile
            });
          }
          e._xmasAttackCd = 2.7;
          bridge.addFloatText?.(e.x, e.y - 68, '🎁 聖誕炸彈禮盒齊發！', '#fb7185', 16);
        } else {
          const baseAng = Math.atan2(dy, dx);
          for (let i = -2; i <= 2; i++) {
            const ang = baseAng + i * 0.22;
            gs.enemyProjectiles?.push({
              x: e.x, y: e.y,
              vx: Math.cos(ang) * 255,
              vy: Math.sin(ang) * 255,
              radius: 10,
              dmg: 13,
              life: 2.8,
              rot: ang,
              isIcicle: true,
              color: '#67e8f9',
              customDraw: drawGiftProjectile
            });
          }
          e._xmasAttackCd = 2.4;
          bridge.addFloatText?.(e.x, e.y - 68, '❄️ 極寒冰錐齊射！', '#67e8f9', 16);
        }
      }
    };

    return boss;
  }

  function createDungeonRuntime() {
    let phase = 1;
    let phase1Kills = 0;
    let phase2Kills = 0;
    let eliteSpawned = 0;
    let mobTimer = 0.2;
    let settled = false;
    const snowflakes = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 73) % 1280,
      y: (i * 59) % 720,
      r: 1.5 + (i % 3) * 1.1,
      vy: 38 + (i % 5) * 14,
      vx: -12 + (i % 4) * 8
    }));

    return {
      id: 'xmas_ice_chaos',
      title: '冰雪失控',
      overrideArena: true,
      overrideSpawning: true,
      victoryCoins: 220,
      refStageIndex: 0,
      stageConfig: {
        id: 'xmas-2026',
        icon: '❄️',
        fullName: '聖誕限定副本：冰雪失控',
        bossName: '暴走雪橇王',
        bossType: 'zombieBoss',
        hpMult: 1.1,
        spdMult: 1.05,
        dmgMult: 1.0,
        spawnMult: 1.1,
        expMult: 1.4,
        coinMult: 1.5,
        bossHp: 2850,
        bossDmg: 24,
        bossAccent: '#38bdf8',
        tileEven: '#0b223d',
        tileOdd: '#0f2d4f',
        tileGrid: 'rgba(125, 211, 252, 0.12)',
        riverColor: 'rgba(56, 189, 248, 0.34)',
        riverEdge: 'rgba(224, 242, 254, 0.24)',
        biome: 'ice',
        firstClearCoins: 220,
        repeatClearCoins: 220
      },
      forceBoss(gs) {
        const bridge = getBridge();
        if (!bridge || !gs?.player || gs.bossSpawned) return false;
        phase = 3;
        gs.bossWarningEndsAt = null;
        spawnSleighKingBoss(bridge);
        bridge.SoundFX?.bossAlarm?.();
        bridge.addFloatText?.(gs.player.x, gs.player.y - 76, '🛠️ [開發者] 強制召喚 暴走雪橇王！', '#fde047', 18);
        return true;
      },
      onRunStarted() {
        const bridge = getBridge();
        if (!bridge) return;
        for (let i = 0; i < 8; i++) {
          spawnXmasMob(bridge, i % 3 === 0 ? 'snowman' : 'snowImp');
        }
        bridge.addFloatText?.(
          bridge.gameState.player.x,
          bridge.gameState.player.y - 64,
          '❄️ 第一階段：雪地怪物群 來襲！',
          '#7dd3fc',
          18
        );
      },
      onMobKilled(enemy) {
        if (enemy?.isBoss) return;
        if (phase === 1) phase1Kills += 1;
        else if (phase === 2) phase2Kills += 1;
      },
      onGameUpdate(dt, gs) {
        const bridge = getBridge();
        if (!bridge || !gs.player) return;

        if (phase === 1 && (gs.elapsed >= 24 || phase1Kills >= 22)) {
          phase = 2;
          mobTimer = 0.25;
          bridge.SoundFX?.levelup?.();
          bridge.addFloatText?.(gs.player.x, gs.player.y - 72, '🛡️ 第二階段：冰雪守衛 登場！', '#38bdf8', 19);
        }

        if (phase === 2 && !gs.bossSpawned && (gs.elapsed >= 50 || (phase2Kills >= 14 && eliteSpawned >= 3))) {
          phase = 3;
          spawnSleighKingBoss(bridge);
        }

        mobTimer -= dt;
        if (mobTimer <= 0 && gs.enemies.length < 44) {
          if (phase === 1) {
            mobTimer = 0.85;
            const roll = Math.random();
            spawnXmasMob(bridge, roll < 0.55 ? 'snowImp' : (roll < 0.85 ? 'snowman' : 'frostMage'));
          } else if (phase === 2) {
            mobTimer = 1.05;
            if (eliteSpawned < 5 && Math.random() < 0.42) {
              eliteSpawned += 1;
              spawnXmasMob(bridge, 'iceGuard');
            } else {
              spawnXmasMob(bridge, Math.random() < 0.45 ? 'frostMage' : 'snowman');
            }
          } else {
            mobTimer = 2.8;
            if (gs.enemies.length < 10) spawnXmasMob(bridge, 'snowImp');
          }
        }
      },
      renderCustomArenaProps(ctx, _st, startCol, endCol, startRow, endRow, tileSize) {
        ctx.save();
        for (let r = startRow; r <= endRow; r++) {
          for (let c = startCol; c <= endCol; c++) {
            const hash = Math.abs(Math.sin(r * 19.7 + c * 37.3) * 43758.5453) % 1;
            const wx = c * tileSize + tileSize * 0.5;
            const wy = r * tileSize + tileSize * 0.5;
            if (hash < 0.08) {
              ctx.fillStyle = '#064e3b';
              ctx.beginPath();
              ctx.moveTo(wx, wy - 24);
              ctx.lineTo(wx + 16, wy + 8);
              ctx.lineTo(wx - 16, wy + 8);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#f8fafc';
              ctx.beginPath();
              ctx.moveTo(wx, wy - 24);
              ctx.lineTo(wx + 8, wy - 8);
              ctx.lineTo(wx - 8, wy - 8);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(wx, wy - 25, 3, 0, Math.PI * 2);
              ctx.fill();
            } else if (hash < 0.14) {
              ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(wx - 14, wy);
              ctx.lineTo(wx + 14, wy);
              ctx.moveTo(wx, wy - 14);
              ctx.lineTo(wx, wy + 14);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      },
      renderScreenOverlay(ctx, width, height) {
        ctx.save();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
        snowflakes.forEach(sf => {
          sf.x = (sf.x + sf.vx * 0.016 + width) % width;
          sf.y = (sf.y + sf.vy * 0.016 + height) % height;
          ctx.beginPath();
          ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
          ctx.fill();
        });

        const phaseLabel = phase === 1
          ? '第一階段：雪地怪物群'
          : (phase === 2 ? '第二階段：冰雪守衛' : '第三階段：暴走雪橇王');
        ctx.fillStyle = 'rgba(8, 23, 48, 0.72)';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.6)';
        ctx.lineWidth = 1.5;
        const boxW = Math.min(260, width - 32);
        const boxX = (width - boxW) / 2;
        const boxY = 56;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, 26, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🎄 冰雪失控 · ${phaseLabel}`, width / 2, boxY + 13);
        ctx.restore();
      },
      settleResult(isVictory) {
        if (settled) return { xueTeEarned: 0 };
        settled = true;
        if (!isVictory) return { xueTeEarned: 0 };

        const state = getEventState();
        let xueTeEarned = 0;
        if (state.daily.dungeonClears < DUNGEON_MAX_CLEARS) {
          state.daily.dungeonClears += 1;
          xueTeEarned = grantDailyXueTe(state, DUNGEON_REWARD);
        }
        if (state.daily.quest1Clears < 2) {
          state.daily.quest1Clears = Math.min(2, state.daily.quest1Clears + 1);
        }
        saveEventState(state, true);
        return { xueTeEarned, state };
      }
    };
  }

  function startChristmasDungeon(fromGameOver = false) {
    const bridge = getBridge();
    if (!bridge || !isEventActive()) return;
    const hero = bridge.getSelectedHero?.();
    if (!hero || !bridge.isHeroUnlocked?.(hero.id)) {
      bridge.SoundFX?.hurt?.();
      showModalToast('⚠️ 請先在大廳切換成已解鎖的夥伴再挑戰副本！');
      if (fromGameOver) {
        bridge.gameState.customEvent = null;
        bridge.gameState.mode = 'MENU';
        bridge.updateMenuUI?.();
        bridge.showScreen?.('scr-menu');
        openEventModal();
      } else {
        renderEventModal();
      }
      return;
    }

    const state = getEventState();
    if (state.daily.dungeonClears >= DUNGEON_MAX_CLEARS) {
      bridge.SoundFX?.hurt?.();
      showModalToast('今日 3 次「冰雪失控」挑戰獎勵已領滿，明日 00:00 重置！');
      if (fromGameOver) {
        bridge.gameState.customEvent = null;
        bridge.gameState.mode = 'MENU';
        bridge.updateMenuUI?.();
        bridge.showScreen?.('scr-menu');
        openEventModal();
      } else {
        renderEventModal();
      }
      return;
    }

    closeEventModal();
    const runtime = createDungeonRuntime();
    bridge.startCustomEventRun(runtime);
  }

  // --------------------------------------------------------------------------
  // 提供給 core game.js 呼叫的公開 Hook 接口
  // --------------------------------------------------------------------------
  window.XmasEvent2026 = {
    EVENT_ID,
    EVENT_TITLE,
    isEventActive,
    getTaipeiDateStr: () => getTaipeiParts().dateStr,
    openEventModal,
    closeEventModal,
    devForceSpawnBoss(gs) {
      return Boolean(gs?.customEvent?.forceBoss?.(gs));
    },
    onMenuUpdated() {
      ensureLobbyDecorationsAndEntry();
    },
    onRunStarted(gs) {
      gs?.customEvent?.onRunStarted?.(gs);
    },
    onGameUpdate(dt, gs) {
      gs?.customEvent?.onGameUpdate?.(dt, gs);
    },
    renderCustomArenaProps(ctx, st, startCol, endCol, startRow, endRow, tileSize, gs) {
      gs?.customEvent?.renderCustomArenaProps?.(ctx, st, startCol, endCol, startRow, endRow, tileSize, gs);
    },
    renderScreenOverlay(ctx, width, height, gs) {
      gs?.customEvent?.renderScreenOverlay?.(ctx, width, height, gs);
    },
    onEnemyKilled(enemy, gs) {
      if (!isEventActive()) return;
      const state = getEventState();
      if (state.daily.quest2Kills < 300) {
        state.daily.quest2Kills = Math.min(300, state.daily.quest2Kills + 1);
        const save = getBridge()?.getSaveData?.();
        if (save) {
          save.xmas2026Event = state;
          try {
            localStorage.setItem(getLocalStateKey(save.profileId || 'default'), JSON.stringify(state));
          } catch {}
        }
      }
      if (gs?.customEvent?.onMobKilled) {
        gs.customEvent.onMobKilled(enemy, gs);
      }
    },
    onAnyStageCleared() {
      if (!isEventActive()) return;
      const state = getEventState();
      if (state.daily.quest1Clears < 2) {
        state.daily.quest1Clears = Math.min(2, state.daily.quest1Clears + 1);
        saveEventState(state, false);
      }
    },
    onCustomEventEndRun(ctxInfo) {
      const { isVictory, quitByUser, gameState, badgeEl, titleEl, rewardTagEl, nextStageBtn, breakdownEl, killCoins, stageBonus } = ctxInfo;
      const settlement = gameState.customEvent?.settleResult?.(isVictory) || { xueTeEarned: 0 };
      const xueTe = settlement.xueTeEarned || 0;
      const state = getEventState();

      if (nextStageBtn) nextStageBtn.classList.add('hidden');
      if (isVictory) {
        badgeEl.textContent = '🎄 聖誕副本通關 ★';
        badgeEl.className = 'inline-block px-3 py-0.5 rounded-full bg-cyan-500/25 border border-cyan-300/70 text-cyan-100 text-xs font-black';
        titleEl.textContent = '成功擊敗【暴走雪橇王】！';
        rewardTagEl.textContent = xueTe > 0
          ? `❄️ 獲得活動貨幣 +${xueTe} 雪特！（目前累積 ${state.totalEarned} 雪特）`
          : '❄️ 今日雪特已達獲取上限，已記錄本次通關戰果！';
        rewardTagEl.classList.remove('hidden');
      } else {
        badgeEl.textContent = quitByUser ? '🏳️ 撤離冰雪失控' : '❄️ 冰雪挑戰失敗';
        badgeEl.className = 'inline-block px-3 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold';
        titleEl.textContent = quitByUser ? '已離開聖誕限定副本' : '被冰雪大軍包圍了…';
        rewardTagEl.classList.add('hidden');
      }

      if (breakdownEl) {
        breakdownEl.innerHTML = `拾取金幣 <span class="text-amber-300 font-bold">+${gameState.runCoins}</span> · 擊倒賞金 <span class="text-amber-300 font-bold">+${killCoins}</span>`
          + (isVictory ? ` · 副本通關金幣 <span class="text-emerald-300 font-black">+${stageBonus}</span> · 聖誕貨幣 <span class="text-cyan-200 font-black">+${xueTe} 雪特</span>` : '');
      }
      ensureLobbyDecorationsAndEntry();
    },
    retryDungeon() {
      startChristmasDungeon(true);
    },
    _internals: {
      getTaipeiParts,
      isEventActive,
      normalizeEventState,
      grantDailyXueTe,
      isSupplyStationUnlocked,
      getExtraSupplyXueTe,
      MILESTONES,
      DAILY_CAP,
      DUNGEON_MAX_CLEARS,
      DUNGEON_REWARD,
      QUEST_REWARD,
      SUPPLY_BOX_COST
    }
  };

  function bootstrap() {
    if (!getBridge()) {
      setTimeout(bootstrap, 80);
      return;
    }
    ensureLobbyDecorationsAndEntry();
  }
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
