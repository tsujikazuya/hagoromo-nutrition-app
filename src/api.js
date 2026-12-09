/**
 * Google Apps Script 送信モジュール
 * - 厳密なペイロードキーで daily / meal / request を構築
 * - Apps Script のリダイレクトに対応するため fetch は mode: "no-cors" で送信
 */
(function (root) {
  'use strict';

  const ENDPOINT_URL =
    'https://script.google.com/macros/s/AKfycbwEHPeNUc2HJH9-J9NFZ3748HxXeYvEheZuHoQo5UxOgriiKSoq3PsKVxP0K_SidH8Myw/exec';
  const SHARED_KEY = 'hagoromo-nutrition-2026';
  const ATHLETE_CODES = ['H001', 'H002', 'H003', 'H004', 'H005', 'H006', 'H007', 'H008', 'H009', 'H010'];
  // 送信開始日（Asia/Tokyo の日付がこの日付以降のときだけ送信する）
  const SEND_START_DATE = '2027-03-01';
  const SEND_GATE_MESSAGE = '3月から送信できます';

  /**
   * Asia/Tokyo の日付を 'YYYY-MM-DD' で返す
   */
  function tokyoDateString(dateInput) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput || Date.now());
    const target = Number.isNaN(d.getTime()) ? new Date() : d;
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(target);
      const map = {};
      parts.forEach((p) => {
        map[p.type] = p.value;
      });
      return `${map.year}-${map.month}-${map.day}`;
    } catch (_) {
      return formatLocalDate(target);
    }
  }

  /**
   * 送信が有効な期間かどうか（2027-03-01 以降のみ送信する）
   */
  function isSendEnabled(dateInput) {
    return tokyoDateString(dateInput) >= SEND_START_DATE;
  }

  function normalizeAthleteCode(code) {
    if (typeof code !== 'string') return null;
    const normalized = code.trim().toUpperCase();
    return ATHLETE_CODES.includes(normalized) ? normalized : null;
  }

  function parseAthleteCodeFromSearch(search) {
    if (!search || typeof search !== 'string') return null;
    try {
      const params = new URLSearchParams(search);
      return normalizeAthleteCode(params.get('a'));
    } catch (_) {
      return null;
    }
  }

  function formatLocalDate(dateInput) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput || Date.now());
    if (Number.isNaN(d.getTime())) {
      return formatLocalDate(new Date());
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function resolveDate(date) {
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      return date.trim();
    }
    return formatLocalDate(new Date());
  }

  /**
   * type: "daily" ペイロード構築
   * 厳密キー: key, type, athleteCode, date, weightKg, trainingLoad, fatigue, menstruation,
   *          anemiaSigns, appetite, sleepHours, targetKcal, targetCarbsG, targetProteinG
   */
  function buildDailyPayload(params) {
    const p = params || {};
    const weightNum = Number(p.weightKg);
    const sleepNum = Number(p.sleepHours);
    const fatigueNum = Number(p.fatigue);

    return {
      key: SHARED_KEY,
      type: 'daily',
      athleteCode: normalizeAthleteCode(p.athleteCode) || String(p.athleteCode || ''),
      date: resolveDate(p.date),
      weightKg: Number.isFinite(weightNum) && weightNum > 0 ? Math.round(weightNum * 10) / 10 : '',
      trainingLoad: String(p.trainingLoad || ''),
      fatigue: Number.isFinite(fatigueNum) ? Math.max(0, Math.min(10, Math.round(fatigueNum))) : 0,
      menstruation: String(p.menstruation || ''),
      anemiaSigns: String(p.anemiaSigns || ''),
      appetite: String(p.appetite || ''),
      sleepHours: Number.isFinite(sleepNum) ? Math.round(sleepNum * 10) / 10 : 0,
      targetKcal: Number.isFinite(Number(p.targetKcal)) && p.targetKcal !== '' && p.targetKcal !== null ? Math.round(Number(p.targetKcal)) : '',
      targetCarbsG: Number.isFinite(Number(p.targetCarbsG)) && p.targetCarbsG !== '' && p.targetCarbsG !== null ? Math.round(Number(p.targetCarbsG)) : '',
      targetProteinG: Number.isFinite(Number(p.targetProteinG)) && p.targetProteinG !== '' && p.targetProteinG !== null ? Math.round(Number(p.targetProteinG)) : ''
    };
  }

  /**
   * type: "meal" ペイロード構築
   * 厳密キー: key, type, athleteCode, date, mealType, staple, mainDish, ironFood,
   *          vitaminC, calcium, skipped, memo
   */
  function buildMealPayload(params) {
    const p = params || {};
    const skipped = Boolean(p.skipped);

    return {
      key: SHARED_KEY,
      type: 'meal',
      athleteCode: normalizeAthleteCode(p.athleteCode) || String(p.athleteCode || ''),
      date: resolveDate(p.date),
      mealType: String(p.mealType || ''),
      staple: skipped ? false : Boolean(p.staple),
      mainDish: skipped ? false : Boolean(p.mainDish),
      ironFood: skipped ? false : Boolean(p.ironFood),
      vitaminC: skipped ? false : Boolean(p.vitaminC),
      calcium: skipped ? false : Boolean(p.calcium),
      skipped,
      memo: typeof p.memo === 'string' ? p.memo.trim() : ''
    };
  }

  /**
   * type: "request" ペイロード構築
   * 厳密キー: key, type, athleteCode, date, food, category, timing, reason
   */
  function buildRequestPayload(params) {
    const p = params || {};

    return {
      key: SHARED_KEY,
      type: 'request',
      athleteCode: normalizeAthleteCode(p.athleteCode) || String(p.athleteCode || ''),
      date: resolveDate(p.date),
      food: typeof p.food === 'string' ? p.food.trim() : '',
      category: String(p.category || ''),
      timing: String(p.timing || ''),
      reason: typeof p.reason === 'string' ? p.reason.trim() : ''
    };
  }

  function resolveFetch(customFetch) {
    if (typeof customFetch === 'function') return customFetch;
    if (typeof root.fetch === 'function') return root.fetch.bind(root);
    if (typeof fetch === 'function') return fetch;
    return null;
  }

  /**
   * Apps Script へ mode: "no-cors" で POST 送信する
   */
  async function postPayload(payload, options) {
    const opts = options || {};
    const fetchFn = resolveFetch(opts.fetchFn);
    const endpoint = opts.endpointUrl || ENDPOINT_URL;

    if (!fetchFn) {
      return { ok: false, error: 'fetch is unavailable' };
    }

    try {
      await fetchFn(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  }

  const exported = {
    ENDPOINT_URL,
    SHARED_KEY,
    ATHLETE_CODES,
    SEND_START_DATE,
    SEND_GATE_MESSAGE,
    tokyoDateString,
    isSendEnabled,
    normalizeAthleteCode,
    parseAthleteCodeFromSearch,
    formatLocalDate,
    buildDailyPayload,
    buildMealPayload,
    buildRequestPayload,
    postPayload
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.NutritionApp = root.NutritionApp || {};
    root.NutritionApp.Api = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
