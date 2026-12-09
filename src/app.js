/**
 * 女子長距離選手向け スポーツ栄養アプリ UI コントローラー
 */
(function () {
  'use strict';

  const { Nutrition, Storage, Api, TrainingAnalyzer, WeeklyPlan } = window.NutritionApp;
  const Pin = window.NutritionApp.Pin || null;

  const WEEKLY_STORAGE_KEY = 'hagoromo_nutrition_weekly_v1';

  function getDefaultMealType() {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) return '朝';
    if (hour >= 11 && hour < 16) return '昼';
    if (hour >= 16) return '夕';
    return '補食';
  }

  function createDefaultDailyState() {
    return {
      weightKg: 46.0,
      trainingLoad: '普通',
      fatigue: 3,
      menstruation: '通常期',
      anemiaSigns: 'なし',
      appetite: '普通',
      sleepHours: 7.5
    };
  }

  function createDefaultMealState() {
    return {
      mealType: getDefaultMealType(),
      staple: false,
      mainDish: false,
      ironFood: false,
      vitaminC: false,
      calcium: false,
      skipped: false,
      memo: ''
    };
  }

  function createDefaultRequestState() {
    return {
      food: '',
      category: '主食・甘いもの',
      timing: '練習後',
      reason: ''
    };
  }

  const state = {
    activeTab: 'proposal',
    athleteCode: null,
    pinLock: null,
    pickerOpen: false,
    menuPatternIndex: 0,
    lastMenuPoolKey: null,
    trainingText: '',
    trainingLoadAuto: false,
    weekly: {
      areaKey: 'takaishi',
      servings: 1,
      subTab: 'menu',
      selectedDay: 'all',
      checkedIds: new Set()
    },
    submitting: {
      daily: false,
      meal: false,
      request: false
    },
    daily: createDefaultDailyState(),
    meal: createDefaultMealState(),
    request: createDefaultRequestState()
  };

  const dom = {};
  let toastTimerId = null;

  function init() {
    cacheDom();
    renderTodayDate();
    restoreAthleteAndPrefs();
    restoreWeeklyState();
    bindAthleteEvents();
    bindNavEvents();
    bindProposalEvents();
    bindWeeklyEvents();
    bindDailyEvents();
    bindMealEvents();
    bindRequestEvents();

    // PIN入力で解除されたら、その場で固定状態を反映する
    document.addEventListener('pin-unlock', (event) => {
      applyPinLock(event.detail);
    });

    syncAthleteUI();
    syncAllFormUI();
    renderProposal();
    renderWeeklyPlan();
    applySendGateUI();
  }

  /** 選手PINで本人に固定されているかどうか */
  function isAthleteLocked() {
    return Boolean(state.pinLock && state.pinLock.mode === 'athlete' && state.pinLock.athleteCode);
  }

  /** PINゲート解除時に固定状態を反映する（選手PINなら本人のコードに固定） */
  function applyPinLock(lock) {
    state.pinLock = lock || null;
    if (!isAthleteLocked()) {
      syncAthleteUI();
      return;
    }
    const code = state.pinLock.athleteCode;
    if (state.athleteCode !== code) {
      state.athleteCode = code;
      Storage.saveAthleteCode(code);
      state.daily = createDefaultDailyState();
      const prefs = Storage.getSavedPrefs(code);
      if (prefs) {
        if (typeof prefs.weightKg === 'number' && prefs.weightKg >= 25 && prefs.weightKg <= 120) {
          state.daily.weightKg = prefs.weightKg;
        }
        if (prefs.trainingLoad) {
          state.daily.trainingLoad = prefs.trainingLoad;
        }
      }
      state.meal = createDefaultMealState();
      state.request = createDefaultRequestState();
      state.trainingText = '';
      state.trainingLoadAuto = false;
      state.menuPatternIndex = 0;
      state.lastMenuPoolKey = null;
      hideResultBox(dom.dailySubmitResult);
      hideResultBox(dom.mealSubmitResult);
      hideResultBox(dom.requestSubmitResult);
      state.weekly.areaKey = WeeklyPlan.getDefaultAreaForAthlete(code);
      applySendGateUI();
    }
    state.pickerOpen = false;
    syncAthleteUI();
    syncAllFormUI();
    renderProposal();
    renderWeeklyPlan();
  }

  /**
   * 送信開始日（2027-03-01）までは送信ボタンを無効化し、注記を表示する
   */
  function applySendGateUI() {
    if (Api.isSendEnabled()) return;
    const buttons = [dom.dailySubmitBtn, dom.mealSubmitBtn, dom.requestSubmitBtn];
    buttons.forEach((btn) => {
      if (btn) btn.disabled = true;
    });
    const results = [dom.dailySubmitResult, dom.mealSubmitResult, dom.requestSubmitResult];
    results.forEach((el) => {
      if (el) showResultBox(el, Api.SEND_GATE_MESSAGE, false);
    });
  }

  function cacheDom() {
    dom.todayDateLabel = document.getElementById('todayDateLabel');
    dom.athleteSwitchBtn = document.getElementById('athleteSwitchBtn');
    dom.headerAthleteText = document.getElementById('headerAthleteText');
    dom.athletePickerPanel = document.getElementById('athletePickerPanel');
    dom.athleteSelectGrid = document.getElementById('athleteSelectGrid');

    // Views & Nav
    dom.views = {
      proposal: document.getElementById('view-proposal'),
      weekly: document.getElementById('view-weekly'),
      daily: document.getElementById('view-daily'),
      meal: document.getElementById('view-meal'),
      request: document.getElementById('view-request')
    };
    dom.navButtons = Array.from(document.querySelectorAll('.nav-btn'));
    dom.ironNavDot = document.getElementById('ironNavDot');

    // Proposal view
    dom.proposalWeightInput = document.getElementById('proposalWeightInput');
    dom.proposalWeightBadge = document.getElementById('proposalWeightBadge');
    dom.trainingContentInput = document.getElementById('trainingContentInput');
    dom.trainingContentClearBtn = document.getElementById('trainingContentClearBtn');
    dom.trainingPresetChips = document.getElementById('trainingPresetChips');
    dom.trainingAnalysisBox = document.getElementById('trainingAnalysisBox');
    dom.trainingAnalysisBadge = document.getElementById('trainingAnalysisBadge');
    dom.trainingAnalysisMetrics = document.getElementById('trainingAnalysisMetrics');
    dom.trainingAnalysisReason = document.getElementById('trainingAnalysisReason');
    dom.loadModeHint = document.getElementById('loadModeHint');
    dom.proposalLoadGroup = document.getElementById('proposalLoadGroup');
    dom.quickMenstruationToggle = document.getElementById('quickMenstruationToggle');
    dom.quickAnemiaToggle = document.getElementById('quickAnemiaToggle');
    dom.ironPriorityCard = document.getElementById('ironPriorityCard');
    dom.ironTriggerTags = document.getElementById('ironTriggerTags');
    dom.ironPriorityTitle = document.getElementById('ironPriorityTitle');
    dom.ironPrioritySub = document.getElementById('ironPrioritySub');
    dom.ironPairingsList = document.getElementById('ironPairingsList');
    dom.ironTipsList = document.getElementById('ironTipsList');
    dom.ironStaffNote = document.getElementById('ironStaffNote');
    dom.targetsSummaryPill = document.getElementById('targetsSummaryPill');
    dom.targetKcalValue = document.getElementById('targetKcalValue');
    dom.targetCarbsValue = document.getElementById('targetCarbsValue');
    dom.targetProteinValue = document.getElementById('targetProteinValue');
    dom.targetKcalPerKg = document.getElementById('targetKcalPerKg');
    dom.targetCarbsPerKg = document.getElementById('targetCarbsPerKg');
    dom.targetProteinPerKg = document.getElementById('targetProteinPerKg');
    dom.menuPlanCard = document.getElementById('menuPlanCard');
    dom.menuThemeTag = document.getElementById('menuThemeTag');
    dom.menuReasonNote = document.getElementById('menuReasonNote');
    dom.riceGuideBox = document.getElementById('riceGuideBox');
    dom.riceGuideText = document.getElementById('riceGuideText');
    dom.menuPlanTitle = document.getElementById('menuPlanTitle');
    dom.menuPatternCount = document.getElementById('menuPatternCount');
    dom.menuBreakfastText = document.getElementById('menuBreakfastText');
    dom.menuLunchText = document.getElementById('menuLunchText');
    dom.menuSnackText = document.getElementById('menuSnackText');
    dom.menuDinnerText = document.getElementById('menuDinnerText');
    dom.menuTrainingAdjustBox = document.getElementById('menuTrainingAdjustBox');
    dom.menuTrainingAdjustLabel = document.getElementById('menuTrainingAdjustLabel');
    dom.menuTrainingAdjustList = document.getElementById('menuTrainingAdjustList');
    dom.menuCookingTip = document.getElementById('menuCookingTip');
    dom.nextMenuBtn = document.getElementById('nextMenuBtn');
    dom.supportNotesCard = document.getElementById('supportNotesCard');
    dom.supportNotesList = document.getElementById('supportNotesList');
    dom.timingListContainer = document.getElementById('timingListContainer');

    // Daily view
    dom.dailyForm = document.getElementById('dailyForm');
    dom.dailyWeightInput = document.getElementById('dailyWeightInput');
    dom.dailyTargetInline = document.getElementById('dailyTargetInline');
    dom.dailyLoadGroup = document.getElementById('dailyLoadGroup');
    dom.fatigueRange = document.getElementById('fatigueRange');
    dom.fatigueMinusBtn = document.getElementById('fatigueMinusBtn');
    dom.fatiguePlusBtn = document.getElementById('fatiguePlusBtn');
    dom.fatigueValueBadge = document.getElementById('fatigueValueBadge');
    dom.fatigueLevelTag = document.getElementById('fatigueLevelTag');
    dom.menstruationGroup = document.getElementById('menstruationGroup');
    dom.anemiaGroup = document.getElementById('anemiaGroup');
    dom.dailyIronHint = document.getElementById('dailyIronHint');
    dom.appetiteGroup = document.getElementById('appetiteGroup');
    dom.sleepHoursInput = document.getElementById('sleepHoursInput');
    dom.sleepHoursBadge = document.getElementById('sleepHoursBadge');
    dom.sleepMinusBtn = document.getElementById('sleepMinusBtn');
    dom.sleepPlusBtn = document.getElementById('sleepPlusBtn');
    dom.sleepPresets = Array.from(document.querySelectorAll('[data-sleep-preset]'));
    dom.dailySubmitBtn = document.getElementById('dailySubmitBtn');
    dom.dailySubmitResult = document.getElementById('dailySubmitResult');

    // Meal view
    dom.mealForm = document.getElementById('mealForm');
    dom.mealTypeGroup = document.getElementById('mealTypeGroup');
    dom.nutrientToggleList = document.getElementById('nutrientToggleList');
    dom.mealSkippedBtn = document.getElementById('mealSkippedBtn');
    dom.mealMemoInput = document.getElementById('mealMemoInput');
    dom.mealSubmitBtn = document.getElementById('mealSubmitBtn');
    dom.mealSubmitResult = document.getElementById('mealSubmitResult');

    // Request view
    dom.requestForm = document.getElementById('requestForm');
    dom.requestFoodInput = document.getElementById('requestFoodInput');
    dom.requestCategoryGroup = document.getElementById('requestCategoryGroup');
    dom.requestTimingGroup = document.getElementById('requestTimingGroup');
    dom.reasonQuickChips = document.getElementById('reasonQuickChips');
    dom.requestReasonInput = document.getElementById('requestReasonInput');
    dom.requestSubmitBtn = document.getElementById('requestSubmitBtn');
    dom.requestSubmitResult = document.getElementById('requestSubmitResult');

    // Weekly view
    dom.weeklyLeadCopy = document.getElementById('weeklyLeadCopy');
    dom.weeklyAreaGroup = document.getElementById('weeklyAreaGroup');
    dom.weeklyPeriodLabel = document.getElementById('weeklyPeriodLabel');
    dom.weeklyUpdatedLabel = document.getElementById('weeklyUpdatedLabel');
    dom.weeklyServingsBadge = document.getElementById('weeklyServingsBadge');
    dom.servingsMinusBtn = document.getElementById('servingsMinusBtn');
    dom.servingsPlusBtn = document.getElementById('servingsPlusBtn');
    dom.weeklyServingsInput = document.getElementById('weeklyServingsInput');
    dom.servingsPresetRow = document.getElementById('servingsPresetRow');
    dom.budgetTotalLabel = document.getElementById('budgetTotalLabel');
    dom.budgetPurchaseValue = document.getElementById('budgetPurchaseValue');
    dom.budgetDailyValue = document.getElementById('budgetDailyValue');
    dom.budgetWithRiceSub = document.getElementById('budgetWithRiceSub');
    dom.budgetRiceKgValue = document.getElementById('budgetRiceKgValue');
    dom.budgetRiceYenSub = document.getElementById('budgetRiceYenSub');
    dom.weeklySubtabGroup = document.getElementById('weeklySubtabGroup');
    dom.weeklyPanelMenu = document.getElementById('weeklyPanelMenu');
    dom.weeklyPanelShopping = document.getElementById('weeklyPanelShopping');
    dom.weeklyDayFilter = document.getElementById('weeklyDayFilter');
    dom.weeklyBentoRelayList = document.getElementById('weeklyBentoRelayList');
    dom.weeklyIronBoostList = document.getElementById('weeklyIronBoostList');
    dom.weeklyDaysContainer = document.getElementById('weeklyDaysContainer');
    dom.shoppingProgressText = document.getElementById('shoppingProgressText');
    dom.resetShoppingChecksBtn = document.getElementById('resetShoppingChecksBtn');
    dom.shoppingGroupsContainer = document.getElementById('shoppingGroupsContainer');
    dom.storeHighlightsHeading = document.getElementById('storeHighlightsHeading');
    dom.storeHighlightsContainer = document.getElementById('storeHighlightsContainer');
    dom.weeklyDisclaimer = document.getElementById('weeklyDisclaimer');

    // Toast
    dom.toast = document.getElementById('toast');
  }

  function renderTodayDate() {
    const now = new Date();
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    dom.todayDateLabel.textContent = `${now.getMonth() + 1}月${now.getDate()}日（${weekdays[now.getDay()]}）`;
  }

  function restoreAthleteAndPrefs() {
    const fromUrl = Api.parseAthleteCodeFromSearch(window.location.search);
    if (fromUrl) {
      Storage.saveAthleteCode(fromUrl);
      state.athleteCode = fromUrl;
    } else {
      state.athleteCode = Storage.getSavedAthleteCode();
    }

    // PINゲートの固定状態（セッション内に解除済みの場合）。選手PINで固定されて
    // いる場合は、URLパラメータや保存済みコードよりPIN側を優先する
    state.pinLock = Pin && typeof Pin.getLock === 'function' ? Pin.getLock() : null;
    if (isAthleteLocked()) {
      state.athleteCode = state.pinLock.athleteCode;
      Storage.saveAthleteCode(state.athleteCode);
    }

    if (state.athleteCode) {
      state.pickerOpen = false;
      const prefs = Storage.getSavedPrefs(state.athleteCode);
      if (prefs) {
        if (typeof prefs.weightKg === 'number' && prefs.weightKg >= 25 && prefs.weightKg <= 120) {
          state.daily.weightKg = prefs.weightKg;
        }
        if (prefs.trainingLoad) {
          state.daily.trainingLoad = prefs.trainingLoad;
        }
      }
    } else {
      state.pickerOpen = true;
    }
  }

  function persistCurrentPrefs() {
    if (!state.athleteCode) return;
    Storage.savePrefs(state.athleteCode, {
      weightKg: state.daily.weightKg,
      trainingLoad: state.daily.trainingLoad
    });
  }

  /* ==================== 選手選択 ==================== */
  function bindAthleteEvents() {
    dom.athleteSwitchBtn.addEventListener('click', () => {
      if (isAthleteLocked()) {
        // 選手PINで固定されている間は選手を切り替えられない
        state.pickerOpen = false;
        syncAthleteUI();
        showToast('PINで自分の選手に固定されています');
        return;
      }
      state.pickerOpen = !state.pickerOpen;
      syncAthleteUI();
    });

    dom.athleteSelectGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-athlete-code]');
      if (!btn || btn.disabled) return;
      const code = btn.dataset.athleteCode;
      if (isAthleteLocked() && code !== state.pinLock.athleteCode) return;
      const athlete = Nutrition.getAthleteByCode(code);
      if (!athlete) return;

      const changed = state.athleteCode && state.athleteCode !== code;
      state.athleteCode = code;
      Storage.saveAthleteCode(code);

      if (changed) {
        state.daily = createDefaultDailyState();
        state.meal = createDefaultMealState();
        state.request = createDefaultRequestState();
        state.trainingText = '';
        state.trainingLoadAuto = false;
        state.menuPatternIndex = 0;
        state.lastMenuPoolKey = null;
        hideResultBox(dom.dailySubmitResult);
        hideResultBox(dom.mealSubmitResult);
        hideResultBox(dom.requestSubmitResult);
        applySendGateUI();
      } else {
        persistCurrentPrefs();
      }

      state.weekly.areaKey = WeeklyPlan.getDefaultAreaForAthlete(code);
      state.pickerOpen = false;
      syncAthleteUI();
      syncAllFormUI();
      renderProposal();
      renderWeeklyPlan();
      showToast(`${athlete.name}（${athlete.code}）を選択しました`);
    });
  }

  function syncAthleteUI() {
    const athlete = Nutrition.getAthleteByCode(state.athleteCode);
    if (athlete) {
      dom.headerAthleteText.textContent = `${athlete.name}（${athlete.code}）`;
      dom.athleteSwitchBtn.classList.remove('is-unset');
    } else {
      dom.headerAthleteText.textContent = '選手を選択';
      dom.athleteSwitchBtn.classList.add('is-unset');
    }

    dom.athleteSwitchBtn.setAttribute('aria-expanded', String(state.pickerOpen));
    dom.athletePickerPanel.hidden = !state.pickerOpen;

    const lockedCode = isAthleteLocked() ? state.pinLock.athleteCode : null;
    dom.athleteSelectGrid.querySelectorAll('[data-athlete-code]').forEach((btn) => {
      const selected = btn.dataset.athleteCode === state.athleteCode;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
      // 選手PINで固定されている間は、自分のボタン以外を選べないようにする
      const isOwn = Boolean(lockedCode) && btn.dataset.athleteCode === lockedCode;
      btn.disabled = Boolean(lockedCode) && !isOwn;
      btn.classList.toggle('is-locked-own', isOwn);
      if (lockedCode && !isOwn) {
        btn.setAttribute('aria-disabled', 'true');
      } else {
        btn.removeAttribute('aria-disabled');
      }
    });
  }

  function ensureAthleteSelected() {
    if (state.athleteCode) return true;
    state.pickerOpen = true;
    syncAthleteUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('先に自分の名前を選択してください');
    return false;
  }

  /* ==================== タブ切替 ==================== */
  function bindNavEvents() {
    dom.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.nav);
      });
    });
  }

  function switchTab(tabName) {
    if (!dom.views[tabName]) return;
    state.activeTab = tabName;

    Object.entries(dom.views).forEach(([key, section]) => {
      section.classList.toggle('is-active', key === tabName);
    });

    dom.navButtons.forEach((btn) => {
      const active = btn.dataset.nav === tabName;
      btn.classList.toggle('is-active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ==================== 体重・練習負荷の共通更新 ==================== */
  function updateWeight(nextWeight) {
    const num = Number(nextWeight);
    if (!Number.isFinite(num)) return;
    const clamped = Math.round(Math.max(25, Math.min(120, num)) * 10) / 10;
    state.daily.weightKg = clamped;
    persistCurrentPrefs();
    syncWeightUI();
    renderProposal();
  }

  function updateTrainingLoad(load, options) {
    const opts = options || {};
    state.daily.trainingLoad = load;
    state.trainingLoadAuto = Boolean(opts.isAuto);
    persistCurrentPrefs();
    syncLoadUI();
    renderProposal();
  }

  function applyTrainingText(rawText) {
    state.trainingText = rawText;
    if (dom.trainingContentInput.value !== rawText) {
      dom.trainingContentInput.value = rawText;
    }
    dom.trainingContentClearBtn.hidden = !rawText.trim();

    const analysis = TrainingAnalyzer.analyzeTrainingText(rawText);
    if (analysis.matched && analysis.recommendedLoad) {
      state.daily.trainingLoad = analysis.recommendedLoad;
      state.trainingLoadAuto = true;
      state.menuPatternIndex = analysis.preferredPatternIndex || 0;
      persistCurrentPrefs();
      syncLoadUI();
    } else if (!rawText.trim()) {
      state.trainingLoadAuto = false;
      syncLoadUI();
    }

    renderProposal();
  }

  function syncWeightUI() {
    const formatted = state.daily.weightKg.toFixed(1);
    if (document.activeElement !== dom.proposalWeightInput) {
      dom.proposalWeightInput.value = formatted;
    }
    if (document.activeElement !== dom.dailyWeightInput) {
      dom.dailyWeightInput.value = formatted;
    }
    dom.proposalWeightBadge.textContent = `${formatted} kg`;
  }

  function syncLoadUI() {
    dom.proposalLoadGroup.querySelectorAll('[data-load]').forEach((btn) => {
      const selected = btn.dataset.load === state.daily.trainingLoad;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });

    dom.dailyLoadGroup.querySelectorAll('[data-load]').forEach((btn) => {
      const selected = btn.dataset.load === state.daily.trainingLoad;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });

    if (dom.loadModeHint) {
      if (state.trainingLoadAuto && state.trainingText.trim()) {
        dom.loadModeHint.textContent = '自動選択中（手動可）';
      } else if (state.trainingText.trim()) {
        dom.loadModeHint.textContent = '手動で調整中';
      } else {
        dom.loadModeHint.textContent = 'タップで手動調整も可';
      }
    }
  }

  /* ==================== 1. 今日の提案 ==================== */
  function bindProposalEvents() {
    // 今日の練習内容（自由入力・自動分析）
    dom.trainingContentInput.addEventListener('input', () => {
      applyTrainingText(dom.trainingContentInput.value);
    });

    dom.trainingContentClearBtn.addEventListener('click', () => {
      applyTrainingText('');
      dom.trainingContentInput.focus();
    });

    dom.trainingPresetChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-training-preset]');
      if (!btn) return;
      applyTrainingText(btn.dataset.trainingPreset);
    });

    // 体重ステッパー（今日の提案＆コンディション両方で共通）
    document.querySelectorAll('[data-weight-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.weightDelta);
        updateWeight(state.daily.weightKg + delta);
      });
    });

    [dom.proposalWeightInput, dom.dailyWeightInput].forEach((input) => {
      input.addEventListener('input', () => {
        const val = Number(input.value);
        if (Number.isFinite(val) && val >= 25 && val <= 120) {
          state.daily.weightKg = Math.round(val * 10) / 10;
          persistCurrentPrefs();
          if (input === dom.proposalWeightInput) {
            dom.dailyWeightInput.value = state.daily.weightKg.toFixed(1);
          } else {
            dom.proposalWeightInput.value = state.daily.weightKg.toFixed(1);
          }
          dom.proposalWeightBadge.textContent = `${state.daily.weightKg.toFixed(1)} kg`;
          renderProposal();
        }
      });

      input.addEventListener('blur', () => {
        const val = Number(input.value);
        if (!Number.isFinite(val) || val < 25 || val > 120) {
          syncWeightUI();
        } else {
          updateWeight(val);
        }
      });
    });

    dom.proposalLoadGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-load]');
      if (!btn) return;
      updateTrainingLoad(btn.dataset.load, { isAuto: false });
    });

    dom.quickMenstruationToggle.addEventListener('click', () => {
      const currentlyPeriod = Nutrition.isMenstruating(state.daily.menstruation);
      state.daily.menstruation = currentlyPeriod ? '通常期' : '生理中（軽め）';
      syncConditionStatusUI();
      renderProposal();
    });

    dom.quickAnemiaToggle.addEventListener('click', () => {
      const currentlyAnemia = Nutrition.hasAnemiaSign(state.daily.anemiaSigns);
      state.daily.anemiaSigns = currentlyAnemia ? 'なし' : '少しある';
      syncConditionStatusUI();
      renderProposal();
    });

    dom.nextMenuBtn.addEventListener('click', () => {
      state.menuPatternIndex += 1;
      renderProposal();
    });
  }

  function renderProposal() {
    let proposal = Nutrition.buildDailyProposal(
      Object.assign({}, state.daily, {
        trainingText: state.trainingText,
        menuPatternIndex: state.menuPatternIndex
      })
    );

    // 負荷や鉄優先状態が切り替わったら1番目の献立から表示し直す
    if (
      proposal.menuPlan &&
      state.lastMenuPoolKey !== null &&
      state.lastMenuPoolKey !== proposal.menuPlan.poolKey
    ) {
      const preferred =
        proposal.trainingAnalysis && proposal.trainingAnalysis.matched
          ? proposal.trainingAnalysis.preferredPatternIndex || 0
          : 0;
      state.menuPatternIndex = preferred;
      proposal = Nutrition.buildDailyProposal(
        Object.assign({}, state.daily, {
          trainingText: state.trainingText,
          menuPatternIndex: preferred
        })
      );
    }
    if (proposal.menuPlan) {
      state.lastMenuPoolKey = proposal.menuPlan.poolKey;
    }

    // 練習内容の自動分析ボックス
    const analysis = proposal.trainingAnalysis;
    if (analysis && analysis.hasInput) {
      dom.trainingAnalysisBox.hidden = false;
      dom.trainingAnalysisBox.classList.toggle('is-unmatched', !analysis.matched);
      if (analysis.matched) {
        dom.trainingAnalysisBadge.textContent = `自動判定：${analysis.recommendedLoad}（${analysis.focusLabel}）`;
        dom.trainingAnalysisMetrics.textContent = analysis.metricsSummary || '';
      } else {
        dom.trainingAnalysisBadge.textContent = 'ヒント';
        dom.trainingAnalysisMetrics.textContent = '';
      }
      dom.trainingAnalysisReason.textContent = analysis.reason;
    } else {
      dom.trainingAnalysisBox.hidden = true;
    }

    // 鉄優先カード（月経中・貧血サインありで最優先表示）
    dom.ironNavDot.hidden = !proposal.ironPriority;
    if (proposal.ironPriority && proposal.ironCard) {
      const card = proposal.ironCard;
      dom.ironPriorityCard.hidden = false;
      dom.ironPriorityTitle.textContent = card.title;
      dom.ironPrioritySub.textContent = card.subtitle;

      dom.ironTriggerTags.textContent = '';
      card.triggers.forEach((label) => {
        const span = document.createElement('span');
        span.className = 'iron-trigger-tag';
        span.textContent = label;
        dom.ironTriggerTags.appendChild(span);
      });

      dom.ironPairingsList.textContent = '';
      card.pairings.forEach((pair) => {
        const item = document.createElement('div');
        item.className = 'iron-pairing-item';

        const scene = document.createElement('span');
        scene.className = 'iron-pairing-scene';
        scene.textContent = pair.scene;

        const foods = document.createElement('span');
        foods.className = 'iron-pairing-foods';
        foods.textContent = pair.foods;

        item.appendChild(scene);
        item.appendChild(foods);
        dom.ironPairingsList.appendChild(item);
      });

      dom.ironTipsList.textContent = '';
      card.tips.forEach((tip) => {
        const li = document.createElement('li');
        li.textContent = tip;
        dom.ironTipsList.appendChild(li);
      });

      if (card.staffNote) {
        dom.ironStaffNote.hidden = false;
        dom.ironStaffNote.textContent = card.staffNote;
      } else {
        dom.ironStaffNote.hidden = true;
      }
    } else {
      dom.ironPriorityCard.hidden = true;
    }

    // 目標栄養目安
    if (proposal.targets) {
      const t = proposal.targets;
      dom.targetsSummaryPill.textContent = `${t.weightKg.toFixed(1)}kg・${t.trainingLoad}`;
      dom.targetKcalValue.textContent = t.targetKcal.toLocaleString('ja-JP');
      dom.targetCarbsValue.textContent = String(t.targetCarbsG);
      dom.targetProteinValue.textContent = String(t.targetProteinG);
      dom.targetKcalPerKg.textContent = `${t.kcalPerKg} kcal/kg`;
      dom.targetCarbsPerKg.textContent = `${t.carbsPerKg} g/kg`;
      dom.targetProteinPerKg.textContent = `${t.proteinPerKg} g/kg`;
      dom.dailyTargetInline.textContent = `${t.targetKcal.toLocaleString('ja-JP')}kcal・炭${t.targetCarbsG}g・た${t.targetProteinG}g`;
    }

    // 今日の具体的な献立提案（寮・自炊向け）
    if (proposal.menuPlan && proposal.menuPlan.plan) {
      const mp = proposal.menuPlan;
      const plan = mp.plan;
      dom.menuPlanCard.hidden = false;
      dom.menuPlanCard.classList.toggle('is-iron-menu', mp.poolKey === 'ironPriority');
      dom.menuThemeTag.textContent = plan.tag;
      dom.menuReasonNote.textContent = mp.selectionReason;

      if (mp.riceGuide) {
        dom.riceGuideBox.hidden = false;
        dom.riceGuideText.textContent = mp.riceGuide.summary;
      } else {
        dom.riceGuideBox.hidden = true;
      }

      dom.menuPlanTitle.textContent = plan.title;
      dom.menuPatternCount.textContent = `${mp.patternIndex + 1} / ${mp.totalPatterns}`;
      dom.menuBreakfastText.textContent = plan.meals.breakfast;
      dom.menuLunchText.textContent = plan.meals.lunch;
      dom.menuSnackText.textContent = plan.meals.snack;
      dom.menuDinnerText.textContent = plan.meals.dinner;

      if (analysis && analysis.matched && analysis.mealAdjustments.length > 0) {
        dom.menuTrainingAdjustBox.hidden = false;
        dom.menuTrainingAdjustLabel.textContent = `練習内容（${analysis.focusLabel}）に合わせた食事ポイント`;
        dom.menuTrainingAdjustList.textContent = '';
        analysis.mealAdjustments.forEach((tip) => {
          const li = document.createElement('li');
          li.textContent = tip;
          dom.menuTrainingAdjustList.appendChild(li);
        });
      } else {
        dom.menuTrainingAdjustBox.hidden = true;
      }

      dom.menuCookingTip.textContent = plan.cookingTip;
    } else {
      dom.menuPlanCard.hidden = true;
    }

    // サポートメモ
    if (proposal.supportNotes.length > 0) {
      dom.supportNotesCard.hidden = false;
      dom.supportNotesList.textContent = '';
      proposal.supportNotes.forEach((note) => {
        const li = document.createElement('li');
        li.textContent = note;
        dom.supportNotesList.appendChild(li);
      });
    } else {
      dom.supportNotesCard.hidden = true;
    }

    // タイミング別提案（練習前 / 練習後30分以内 / 夕食）
    dom.timingListContainer.textContent = '';
    proposal.timings.forEach((slot) => {
      const card = document.createElement('article');
      card.className = 'timing-card';

      const head = document.createElement('div');
      head.className = 'timing-card-head';

      const badge = document.createElement('span');
      badge.className = `timing-badge timing-badge--${slot.id}`;
      badge.textContent = slot.badge;

      const win = document.createElement('span');
      win.className = 'timing-window';
      win.textContent = slot.window;

      head.appendChild(badge);
      head.appendChild(win);

      const headline = document.createElement('h3');
      headline.className = 'timing-headline';
      headline.textContent = slot.headline;

      const detail = document.createElement('p');
      detail.className = 'timing-detail';
      detail.textContent = slot.detail;

      const box = document.createElement('div');
      box.className = 'food-examples-box';

      const label = document.createElement('span');
      label.className = 'food-examples-label';
      label.textContent = 'おすすめの食品例';

      const ul = document.createElement('ul');
      ul.className = 'food-examples-list';
      slot.foods.forEach((foodText, idx) => {
        const li = document.createElement('li');
        li.textContent = foodText;
        if (proposal.ironPriority && idx === 0 && (slot.id === 'post30' || slot.id === 'dinner')) {
          li.className = 'is-iron-highlight';
        }
        ul.appendChild(li);
      });

      box.appendChild(label);
      box.appendChild(ul);

      card.appendChild(head);
      card.appendChild(headline);
      card.appendChild(detail);
      if (slot.trainingNote) {
        const trainingNoteEl = document.createElement('p');
        trainingNoteEl.className = 'timing-training-note';
        trainingNoteEl.textContent = slot.trainingNote;
        card.appendChild(trainingNoteEl);
      }
      card.appendChild(box);

      dom.timingListContainer.appendChild(card);
    });
  }

  /* ==================== 2. コンディション入力 (daily) ==================== */
  function bindDailyEvents() {
    dom.dailyLoadGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-load]');
      if (!btn) return;
      updateTrainingLoad(btn.dataset.load);
    });

    // 疲労感
    dom.fatigueRange.addEventListener('input', () => {
      state.daily.fatigue = Number(dom.fatigueRange.value);
      syncFatigueUI();
      renderProposal();
    });

    dom.fatigueMinusBtn.addEventListener('click', () => {
      state.daily.fatigue = Math.max(0, state.daily.fatigue - 1);
      syncFatigueUI();
      renderProposal();
    });

    dom.fatiguePlusBtn.addEventListener('click', () => {
      state.daily.fatigue = Math.min(10, state.daily.fatigue + 1);
      syncFatigueUI();
      renderProposal();
    });

    // 月経
    dom.menstruationGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      state.daily.menstruation = btn.dataset.value;
      syncConditionStatusUI();
      renderProposal();
    });

    // 貧血サイン
    dom.anemiaGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      state.daily.anemiaSigns = btn.dataset.value;
      syncConditionStatusUI();
      renderProposal();
    });

    // 食欲
    dom.appetiteGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      state.daily.appetite = btn.dataset.value;
      syncAppetiteUI();
      renderProposal();
    });

    // 睡眠時間
    dom.sleepMinusBtn.addEventListener('click', () => {
      updateSleepHours(state.daily.sleepHours - 0.5);
    });

    dom.sleepPlusBtn.addEventListener('click', () => {
      updateSleepHours(state.daily.sleepHours + 0.5);
    });

    dom.sleepHoursInput.addEventListener('input', () => {
      const val = Number(dom.sleepHoursInput.value);
      if (Number.isFinite(val) && val >= 2 && val <= 14) {
        state.daily.sleepHours = Math.round(val * 10) / 10;
        syncSleepUI(false);
      }
    });

    dom.sleepHoursInput.addEventListener('blur', () => {
      const val = Number(dom.sleepHoursInput.value);
      if (!Number.isFinite(val)) {
        syncSleepUI(true);
      } else {
        updateSleepHours(val);
      }
    });

    dom.sleepPresets.forEach((pill) => {
      pill.addEventListener('click', () => {
        updateSleepHours(Number(pill.dataset.sleepPreset));
      });
    });

    // 送信 (type: "daily")
    dom.dailyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.submitting.daily) return;
      if (!ensureAthleteSelected()) return;

      const targets = Nutrition.calculateTargets(state.daily.weightKg, state.daily.trainingLoad);
      if (!targets) {
        showToast('体重を正しく入力してください');
        return;
      }

      const payload = Api.buildDailyPayload({
        athleteCode: state.athleteCode,
        date: Api.formatLocalDate(),
        weightKg: targets.weightKg,
        trainingLoad: targets.trainingLoad,
        fatigue: state.daily.fatigue,
        menstruation: state.daily.menstruation,
        anemiaSigns: state.daily.anemiaSigns,
        appetite: state.daily.appetite,
        sleepHours: state.daily.sleepHours,
        targetKcal: targets.targetKcal,
        targetCarbsG: targets.targetCarbsG,
        targetProteinG: targets.targetProteinG
      });

      await submitForm('daily', payload, dom.dailySubmitBtn, dom.dailySubmitResult, 'コンディションを送信する');
    });
  }

  function syncFatigueUI() {
    const f = state.daily.fatigue;
    dom.fatigueRange.value = String(f);
    dom.fatigueValueBadge.textContent = `${f} / 10`;
    let tag = 'ほどよい';
    if (f <= 2) tag = 'とても軽い';
    else if (f <= 4) tag = 'ほどよい';
    else if (f <= 6) tag = 'やや疲れあり';
    else if (f <= 8) tag = 'かなり疲れている';
    else tag = '限界に近い';
    dom.fatigueLevelTag.textContent = tag;
  }

  function syncConditionStatusUI() {
    const isPeriod = Nutrition.isMenstruating(state.daily.menstruation);
    const hasAnemia = Nutrition.hasAnemiaSign(state.daily.anemiaSigns);
    const ironPriority = isPeriod || hasAnemia;

    dom.quickMenstruationToggle.setAttribute('aria-pressed', String(isPeriod));
    dom.quickAnemiaToggle.setAttribute('aria-pressed', String(hasAnemia));

    dom.menstruationGroup.querySelectorAll('[data-value]').forEach((btn) => {
      const selected = btn.dataset.value === state.daily.menstruation;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });

    dom.anemiaGroup.querySelectorAll('[data-value]').forEach((btn) => {
      const selected = btn.dataset.value === state.daily.anemiaSigns;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });

    dom.dailyIronHint.hidden = !ironPriority;
  }

  function syncAppetiteUI() {
    dom.appetiteGroup.querySelectorAll('[data-value]').forEach((btn) => {
      const selected = btn.dataset.value === state.daily.appetite;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });
  }

  function updateSleepHours(nextHours) {
    const clamped = Math.round(Math.max(2, Math.min(14, nextHours)) * 2) / 2;
    state.daily.sleepHours = clamped;
    syncSleepUI(true);
  }

  function syncSleepUI(updateInput) {
    if (updateInput) {
      dom.sleepHoursInput.value = String(state.daily.sleepHours);
    }
    dom.sleepHoursBadge.textContent = `${state.daily.sleepHours} 時間`;
    dom.sleepPresets.forEach((pill) => {
      const preset = Number(pill.dataset.sleepPreset);
      pill.classList.toggle('is-selected', preset === state.daily.sleepHours);
    });
  }

  /* ==================== 3. 食事記録 (meal) ==================== */
  function bindMealEvents() {
    dom.mealTypeGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      state.meal.mealType = btn.dataset.value;
      syncMealUI();
    });

    dom.nutrientToggleList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-field]');
      if (!btn) return;
      const field = btn.dataset.field;
      state.meal[field] = !state.meal[field];
      if (state.meal[field]) {
        state.meal.skipped = false;
      }
      syncMealUI();
    });

    dom.mealSkippedBtn.addEventListener('click', () => {
      state.meal.skipped = !state.meal.skipped;
      if (state.meal.skipped) {
        state.meal.staple = false;
        state.meal.mainDish = false;
        state.meal.ironFood = false;
        state.meal.vitaminC = false;
        state.meal.calcium = false;
      }
      syncMealUI();
    });

    dom.mealMemoInput.addEventListener('input', () => {
      state.meal.memo = dom.mealMemoInput.value;
    });

    dom.mealForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.submitting.meal) return;
      if (!ensureAthleteSelected()) return;

      const payload = Api.buildMealPayload({
        athleteCode: state.athleteCode,
        date: Api.formatLocalDate(),
        mealType: state.meal.mealType,
        staple: state.meal.staple,
        mainDish: state.meal.mainDish,
        ironFood: state.meal.ironFood,
        vitaminC: state.meal.vitaminC,
        calcium: state.meal.calcium,
        skipped: state.meal.skipped,
        memo: state.meal.memo
      });

      const ok = await submitForm('meal', payload, dom.mealSubmitBtn, dom.mealSubmitResult, '食事記録を送信する');
      if (ok) {
        // 次の区分を記録しやすいようにチェックとメモだけリセット
        state.meal.staple = false;
        state.meal.mainDish = false;
        state.meal.ironFood = false;
        state.meal.vitaminC = false;
        state.meal.calcium = false;
        state.meal.skipped = false;
        state.meal.memo = '';
        syncMealUI();
      }
    });
  }

  function syncMealUI() {
    dom.mealTypeGroup.querySelectorAll('[data-value]').forEach((btn) => {
      const selected = btn.dataset.value === state.meal.mealType;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });

    dom.nutrientToggleList.classList.toggle('is-dimmed', state.meal.skipped);
    dom.nutrientToggleList.querySelectorAll('[data-field]').forEach((btn) => {
      const field = btn.dataset.field;
      btn.setAttribute('aria-pressed', String(Boolean(state.meal[field])));
    });

    dom.mealSkippedBtn.setAttribute('aria-pressed', String(state.meal.skipped));
    if (dom.mealMemoInput.value !== state.meal.memo) {
      dom.mealMemoInput.value = state.meal.memo;
    }
  }

  /* ==================== 4. 食べたいものリクエスト (request) ==================== */
  function bindRequestEvents() {
    dom.requestFoodInput.addEventListener('input', () => {
      state.request.food = dom.requestFoodInput.value;
    });

    dom.requestCategoryGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      state.request.category = btn.dataset.value;
      syncRequestUI();
    });

    dom.requestTimingGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn) return;
      state.request.timing = btn.dataset.value;
      syncRequestUI();
    });

    dom.reasonQuickChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-reason-preset]');
      if (!btn) return;
      const preset = btn.dataset.reasonPreset;
      const current = state.request.reason.trim();
      if (!current) {
        state.request.reason = preset;
      } else if (!current.includes(preset)) {
        state.request.reason = `${current}・${preset}`;
      }
      dom.requestReasonInput.value = state.request.reason;
    });

    dom.requestReasonInput.addEventListener('input', () => {
      state.request.reason = dom.requestReasonInput.value;
    });

    dom.requestForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (state.submitting.request) return;
      if (!ensureAthleteSelected()) return;

      const food = state.request.food.trim();
      if (!food) {
        dom.requestFoodInput.focus();
        showToast('食べたいもの（品名）を入力してください');
        return;
      }

      const payload = Api.buildRequestPayload({
        athleteCode: state.athleteCode,
        date: Api.formatLocalDate(),
        food,
        category: state.request.category,
        timing: state.request.timing,
        reason: state.request.reason
      });

      const ok = await submitForm(
        'request',
        payload,
        dom.requestSubmitBtn,
        dom.requestSubmitResult,
        'リクエストを送信する'
      );
      if (ok) {
        state.request.food = '';
        state.request.reason = '';
        syncRequestUI();
      }
    });
  }

  function syncRequestUI() {
    if (dom.requestFoodInput.value !== state.request.food) {
      dom.requestFoodInput.value = state.request.food;
    }
    if (dom.requestReasonInput.value !== state.request.reason) {
      dom.requestReasonInput.value = state.request.reason;
    }

    dom.requestCategoryGroup.querySelectorAll('[data-value]').forEach((btn) => {
      const selected = btn.dataset.value === state.request.category;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });

    dom.requestTimingGroup.querySelectorAll('[data-value]').forEach((btn) => {
      const selected = btn.dataset.value === state.request.timing;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });
  }

  function syncAllFormUI() {
    if (dom.trainingContentInput.value !== state.trainingText) {
      dom.trainingContentInput.value = state.trainingText;
    }
    dom.trainingContentClearBtn.hidden = !state.trainingText.trim();
    syncWeightUI();
    syncLoadUI();
    syncFatigueUI();
    syncConditionStatusUI();
    syncAppetiteUI();
    syncSleepUI(true);
    syncMealUI();
    syncRequestUI();
  }

  /* ==================== 5. 1週間献立＆買い物リスト ==================== */
  function restoreWeeklyState() {
    state.weekly.areaKey = WeeklyPlan.getDefaultAreaForAthlete(state.athleteCode);
    try {
      const raw = window.localStorage.getItem(WEEKLY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.servings === 'number') {
        state.weekly.servings = WeeklyPlan.clampServings(parsed.servings);
      }
      if (parsed && Array.isArray(parsed.checkedIds)) {
        state.weekly.checkedIds = new Set(parsed.checkedIds);
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function persistWeeklyState() {
    try {
      window.localStorage.setItem(
        WEEKLY_STORAGE_KEY,
        JSON.stringify({
          servings: state.weekly.servings,
          checkedIds: Array.from(state.weekly.checkedIds)
        })
      );
    } catch (_) {
      // ignore storage errors
    }
  }

  function updateWeeklyServings(nextServings) {
    state.weekly.servings = WeeklyPlan.clampServings(nextServings);
    persistWeeklyState();
    renderWeeklyPlan();
  }

  function bindWeeklyEvents() {
    dom.weeklyAreaGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-area-key]');
      if (!btn) return;
      state.weekly.areaKey = WeeklyPlan.resolveAreaKey(btn.dataset.areaKey);
      renderWeeklyPlan();
    });

    dom.servingsMinusBtn.addEventListener('click', () => {
      updateWeeklyServings(state.weekly.servings - 1);
    });

    dom.servingsPlusBtn.addEventListener('click', () => {
      updateWeeklyServings(state.weekly.servings + 1);
    });

    dom.weeklyServingsInput.addEventListener('input', () => {
      const val = Number(dom.weeklyServingsInput.value);
      if (Number.isFinite(val) && val >= 1 && val <= 20) {
        state.weekly.servings = WeeklyPlan.clampServings(val);
        persistWeeklyState();
        renderWeeklyPlan(false);
      }
    });

    dom.weeklyServingsInput.addEventListener('blur', () => {
      const val = Number(dom.weeklyServingsInput.value);
      if (!Number.isFinite(val) || val < 1 || val > 20) {
        dom.weeklyServingsInput.value = String(state.weekly.servings);
      } else {
        updateWeeklyServings(val);
      }
    });

    dom.servingsPresetRow.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-servings-preset]');
      if (!btn) return;
      updateWeeklyServings(Number(btn.dataset.servingsPreset));
    });

    dom.weeklySubtabGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-weekly-tab]');
      if (!btn) return;
      state.weekly.subTab = btn.dataset.weeklyTab;
      renderWeeklyPlan();
    });

    dom.weeklyDayFilter.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-day-key]');
      if (!btn) return;
      state.weekly.selectedDay = btn.dataset.dayKey;
      renderWeeklyPlan();
    });

    dom.shoppingGroupsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-shopping-item-id]');
      if (!btn) return;
      const id = btn.dataset.shoppingItemId;
      if (state.weekly.checkedIds.has(id)) {
        state.weekly.checkedIds.delete(id);
      } else {
        state.weekly.checkedIds.add(id);
      }
      persistWeeklyState();
      renderWeeklyPlan();
    });

    dom.resetShoppingChecksBtn.addEventListener('click', () => {
      const currentPlan = WeeklyPlan.buildWeeklyShoppingPlan(state.weekly.servings, state.weekly.areaKey);
      currentPlan.groups.forEach((g) => {
        g.items.forEach((item) => state.weekly.checkedIds.delete(item.id));
      });
      persistWeeklyState();
      renderWeeklyPlan();
      showToast('買い物チェックをリセットしました');
    });
  }

  function renderWeeklyPlan(syncInputValue) {
    if (!WeeklyPlan || !dom.weeklyPeriodLabel) return;
    const plan = WeeklyPlan.buildWeeklyShoppingPlan(state.weekly.servings, state.weekly.areaKey);
    const n = plan.servings;

    // エリア切替・リード文・見出し
    if (dom.weeklyLeadCopy) {
      dom.weeklyLeadCopy.textContent = plan.leadCopy;
    }
    if (dom.weeklyAreaGroup) {
      dom.weeklyAreaGroup.querySelectorAll('[data-area-key]').forEach((btn) => {
        const selected = btn.dataset.areaKey === plan.areaKey;
        btn.classList.toggle('is-selected', selected);
        btn.setAttribute('aria-checked', String(selected));
      });
    }
    if (dom.storeHighlightsHeading) {
      dom.storeHighlightsHeading.textContent = `${plan.areaLabel}スーパーのチラシ・狙い目まとめ`;
    }

    // ヘッダー・人数・予算サマリー
    dom.weeklyPeriodLabel.textContent = plan.meta.periodLabel;
    dom.weeklyUpdatedLabel.textContent = plan.meta.updatedLabel;
    dom.weeklyServingsBadge.textContent = `${n} 人分`;
    if (syncInputValue !== false && document.activeElement !== dom.weeklyServingsInput) {
      dom.weeklyServingsInput.value = String(n);
    }
    dom.servingsPresetRow.querySelectorAll('[data-servings-preset]').forEach((btn) => {
      btn.classList.toggle('is-selected', Number(btn.dataset.servingsPreset) === n);
    });

    dom.budgetTotalLabel.textContent = `${n}人分 1週間目安`;
    dom.budgetPurchaseValue.textContent = `¥${plan.summary.totalPurchaseYen.toLocaleString('ja-JP')}`;
    dom.budgetDailyValue.textContent = `¥${plan.summary.perPersonPerDayYen.toLocaleString('ja-JP')}`;
    dom.budgetWithRiceSub.textContent = `米込約¥${plan.summary.perPersonPerDayWithRiceYen.toLocaleString('ja-JP')}/日`;
    dom.budgetRiceKgValue.textContent = `${plan.summary.riceKg.toFixed(1)}kg`;
    dom.budgetRiceYenSub.textContent = `約¥${plan.summary.riceYen.toLocaleString('ja-JP')}`;
    dom.weeklyDisclaimer.textContent = plan.meta.disclaimer;

    // サブタブ切替
    const isShopping = state.weekly.subTab === 'shopping';
    dom.weeklyPanelMenu.hidden = isShopping;
    dom.weeklyPanelShopping.hidden = !isShopping;
    dom.weeklySubtabGroup.querySelectorAll('[data-weekly-tab]').forEach((btn) => {
      const selected = btn.dataset.weeklyTab === state.weekly.subTab;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-selected', String(selected));
    });

    // 夕食→翌日お弁当リレーのコツ
    if (dom.weeklyBentoRelayList && Array.isArray(plan.bentoRelayTips)) {
      dom.weeklyBentoRelayList.textContent = '';
      plan.bentoRelayTips.forEach((tip) => {
        const li = document.createElement('li');
        li.textContent = tip;
        dom.weeklyBentoRelayList.appendChild(li);
      });
    }

    // 鉄＋ビタミンCブースト
    dom.weeklyIronBoostList.textContent = '';
    plan.ironBoostNotes.forEach((note) => {
      const li = document.createElement('li');
      li.textContent = note;
      dom.weeklyIronBoostList.appendChild(li);
    });

    // 曜日フィルター＆7日分献立
    dom.weeklyDayFilter.querySelectorAll('[data-day-key]').forEach((btn) => {
      const selected = btn.dataset.dayKey === state.weekly.selectedDay;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-selected', String(selected));
    });

    const filteredDays =
      state.weekly.selectedDay === 'all'
        ? plan.days
        : plan.days.filter((d) => d.key === state.weekly.selectedDay);

    dom.weeklyDaysContainer.textContent = '';
    filteredDays.forEach((day) => {
      const card = document.createElement('article');
      card.className = 'weekly-day-card';

      const head = document.createElement('div');
      head.className = 'weekly-day-head';

      const dateEl = document.createElement('h3');
      dateEl.className = 'weekly-day-date';
      dateEl.textContent = day.dateLabel;

      const loadEl = document.createElement('span');
      const loadModifier =
        day.loadLevel === '高い'
          ? 'weekly-load-pill--high'
          : day.loadLevel === '軽い'
            ? 'weekly-load-pill--light'
            : '';
      loadEl.className = `weekly-load-pill ${loadModifier}`.trim();
      loadEl.textContent = day.loadLabel;

      head.appendChild(dateEl);
      head.appendChild(loadEl);

      const dealEl = document.createElement('p');
      dealEl.className = 'weekly-deal-tag';
      dealEl.textContent = `★ ${day.dealTag}`;

      const mealsWrap = document.createElement('div');
      mealsWrap.className = 'menu-meals-list';

      const slots = [
        { cls: 'breakfast', label: '朝', text: day.breakfast },
        { cls: 'lunch', label: '昼', text: day.lunch },
        { cls: 'snack', label: '補食', text: day.snack },
        { cls: 'dinner', label: '夕', text: day.dinner }
      ];
      slots.forEach((slot) => {
        const row = document.createElement('div');
        row.className = 'menu-meal-row';

        const badge = document.createElement('span');
        badge.className = `meal-slot-badge meal-slot-badge--${slot.cls}`;
        badge.textContent = slot.label;

        const text = document.createElement('p');
        text.className = 'meal-slot-text';
        text.textContent = slot.text;

        row.appendChild(badge);
        row.appendChild(text);
        mealsWrap.appendChild(row);
      });

      card.appendChild(head);
      card.appendChild(dealEl);
      card.appendChild(mealsWrap);
      if (day.bentoPrep) {
        const bentoEl = document.createElement('p');
        bentoEl.className = 'weekly-bento-prep';
        bentoEl.textContent = `🍱 翌日お弁当への取り分け：${day.bentoPrep}`;
        card.appendChild(bentoEl);
      }
      dom.weeklyDaysContainer.appendChild(card);
    });

    // 店舗別チェック式買い物リスト
    let totalItemCount = 0;
    let checkedItemCount = 0;

    dom.shoppingGroupsContainer.textContent = '';
    plan.groups.forEach((group) => {
      const card = document.createElement('article');
      card.className = 'shopping-group-card';

      const head = document.createElement('div');
      head.className = 'shopping-group-head';

      const titleWrap = document.createElement('div');
      const title = document.createElement('h3');
      title.className = 'shopping-store-title';
      title.textContent = group.storeName;

      const hint = document.createElement('p');
      hint.className = 'shopping-store-hint';
      hint.textContent = group.timingHint;

      titleWrap.appendChild(title);
      titleWrap.appendChild(hint);

      const subtotal = document.createElement('span');
      subtotal.className = 'shopping-subtotal-pill';
      subtotal.textContent = `小計 約¥${group.subtotalPurchaseYen.toLocaleString('ja-JP')}`;

      head.appendChild(titleWrap);
      head.appendChild(subtotal);

      const list = document.createElement('div');
      list.className = 'shopping-items-list';

      group.items.forEach((item) => {
        totalItemCount += 1;
        const checked = state.weekly.checkedIds.has(item.id);
        if (checked) checkedItemCount += 1;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `shopping-item-btn${checked ? ' is-checked' : ''}`;
        btn.dataset.shoppingItemId = item.id;
        btn.setAttribute('aria-pressed', String(checked));

        const checkBox = document.createElement('span');
        checkBox.className = 'shopping-check-box';
        checkBox.setAttribute('aria-hidden', 'true');
        checkBox.textContent = '✓';

        const body = document.createElement('div');
        body.className = 'shopping-item-body';

        const top = document.createElement('div');
        top.className = 'shopping-item-top';

        const nameEl = document.createElement('span');
        nameEl.className = 'shopping-item-name';
        nameEl.textContent = item.name;

        const priceEl = document.createElement('span');
        priceEl.className = 'shopping-item-price';
        priceEl.textContent = `約¥${item.purchaseYen.toLocaleString('ja-JP')}`;

        top.appendChild(nameEl);
        top.appendChild(priceEl);

        const meta = document.createElement('div');
        meta.className = 'shopping-item-meta';

        const qtyEl = document.createElement('span');
        qtyEl.className = 'shopping-qty-badge';
        qtyEl.textContent = `${n}人分：${item.quantityLabel}`;
        meta.appendChild(qtyEl);

        if (item.isFlyerPrice) {
          const flyerEl = document.createElement('span');
          flyerEl.className = 'flyer-badge';
          flyerEl.textContent = 'チラシ特価';
          meta.appendChild(flyerEl);
        }

        const noteEl = document.createElement('p');
        noteEl.className = 'shopping-item-note';
        noteEl.textContent = item.note;

        body.appendChild(top);
        body.appendChild(meta);
        body.appendChild(noteEl);

        btn.appendChild(checkBox);
        btn.appendChild(body);
        list.appendChild(btn);
      });

      card.appendChild(head);
      card.appendChild(list);
      dom.shoppingGroupsContainer.appendChild(card);
    });

    dom.shoppingProgressText.textContent = `チェック済み ${checkedItemCount} / ${totalItemCount} 品目（${n}人分）`;

    // 店舗別特売カード
    dom.storeHighlightsContainer.textContent = '';
    plan.stores.forEach((store) => {
      const card = document.createElement('article');
      card.className = 'store-highlight-card';

      const head = document.createElement('div');
      head.className = 'store-highlight-head';

      const name = document.createElement('span');
      name.className = 'store-highlight-name';
      name.textContent = store.name;

      const hours = document.createElement('span');
      hours.className = 'store-highlight-hours';
      hours.textContent = store.hours;

      head.appendChild(name);
      head.appendChild(hours);

      const badge = document.createElement('span');
      badge.className = 'store-highlight-badge';
      badge.textContent = store.badge;

      const ul = document.createElement('ul');
      ul.className = 'store-highlight-deals';
      store.deals.forEach((deal) => {
        const li = document.createElement('li');
        li.textContent = deal;
        ul.appendChild(li);
      });

      card.appendChild(head);
      card.appendChild(badge);
      card.appendChild(ul);
      dom.storeHighlightsContainer.appendChild(card);
    });
  }

  /* ==================== 共通送信処理 ==================== */
  async function submitForm(formKey, payload, buttonEl, resultEl, defaultBtnLabel) {
    // 送信開始日（2027-03-01）までは送信しない
    if (!Api.isSendEnabled()) {
      showResultBox(resultEl, Api.SEND_GATE_MESSAGE, false);
      showToast(Api.SEND_GATE_MESSAGE);
      return false;
    }
    state.submitting[formKey] = true;
    buttonEl.disabled = true;
    buttonEl.textContent = '送信中...';
    hideResultBox(resultEl);

    try {
      const res = await Api.postPayload(payload);
      if (res.ok) {
        showResultBox(resultEl, '送信しました', false);
        showToast('送信しました');
        return true;
      }
      showResultBox(resultEl, '送信できませんでした。通信環境を確認してください', true);
      showToast('送信できませんでした');
      return false;
    } finally {
      state.submitting[formKey] = false;
      buttonEl.disabled = false;
      buttonEl.textContent = defaultBtnLabel;
    }
  }

  function showResultBox(el, message, isError) {
    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
    el.hidden = false;
  }

  function hideResultBox(el) {
    el.hidden = true;
    el.textContent = '';
    el.classList.remove('is-error');
  }

  function showToast(message) {
    if (toastTimerId) {
      clearTimeout(toastTimerId);
    }
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    toastTimerId = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
