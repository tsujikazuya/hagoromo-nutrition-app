/**
 * 端末ローカル保存（localStorage）管理
 * - 選択した選手コード（H001〜H010）を端末に保存
 * - 利便性のため、選択中選手自身の体重・練習負荷のみ保持（選手切替時はリセットして他選手の情報を表示しない）
 */
(function (root) {
  'use strict';

  const ATHLETE_KEY = 'hagoromo_nutrition_athlete_v1';
  const PREFS_KEY = 'hagoromo_nutrition_prefs_v1';
  const VALID_CODES = ['H001', 'H002', 'H003', 'H004', 'H005', 'H006', 'H007', 'H008', 'H009', 'H010'];

  function normalizeAthleteCode(code) {
    if (typeof code !== 'string') return null;
    const normalized = code.trim().toUpperCase();
    return VALID_CODES.includes(normalized) ? normalized : null;
  }

  function getSavedAthleteCode(customStorage) {
    const storage = customStorage || getLocalStorage();
    if (!storage) return null;
    try {
      return normalizeAthleteCode(storage.getItem(ATHLETE_KEY));
    } catch (_) {
      return null;
    }
  }

  function saveAthleteCode(code, customStorage) {
    const storage = customStorage || getLocalStorage();
    const normalized = normalizeAthleteCode(code);
    if (!storage || !normalized) return false;
    try {
      const prev = getSavedAthleteCode(storage);
      storage.setItem(ATHLETE_KEY, normalized);
      // 選手が切り替わった場合、前の選手の入力残りを消去する
      if (prev && prev !== normalized) {
        storage.removeItem(PREFS_KEY);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function getSavedPrefs(athleteCode, customStorage) {
    const storage = customStorage || getLocalStorage();
    const normalized = normalizeAthleteCode(athleteCode);
    if (!storage || !normalized) return null;
    try {
      const raw = storage.getItem(PREFS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.athleteCode !== normalized) {
        return null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function savePrefs(athleteCode, prefs, customStorage) {
    const storage = customStorage || getLocalStorage();
    const normalized = normalizeAthleteCode(athleteCode);
    if (!storage || !normalized || !prefs) return false;
    try {
      const data = {
        athleteCode: normalized,
        weightKg: typeof prefs.weightKg === 'number' && Number.isFinite(prefs.weightKg) ? prefs.weightKg : null,
        trainingLoad: typeof prefs.trainingLoad === 'string' ? prefs.trainingLoad : '普通'
      };
      storage.setItem(PREFS_KEY, JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getLocalStorage() {
    try {
      return root.localStorage || null;
    } catch (_) {
      return null;
    }
  }

  const exported = {
    ATHLETE_KEY,
    PREFS_KEY,
    VALID_CODES,
    normalizeAthleteCode,
    getSavedAthleteCode,
    saveAthleteCode,
    getSavedPrefs,
    savePrefs
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.NutritionApp = root.NutritionApp || {};
    root.NutritionApp.Storage = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
