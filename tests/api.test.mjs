import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Api = require('../src/api.js');
const Storage = require('../src/storage.js');

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

test('定数 ENDPOINT_URL と SHARED_KEY が仕様通り一致する', () => {
  assert.equal(
    Api.ENDPOINT_URL,
    'https://script.google.com/macros/s/AKfycbwEHPeNUc2HJH9-J9NFZ3748HxXeYvEheZuHoQo5UxOgriiKSoq3PsKVxP0K_SidH8Myw/exec'
  );
  assert.equal(Api.SHARED_KEY, 'hagoromo-nutrition-2026');
});

test('daily ペイロードのキー構成が Apps Script 仕様と厳密一致する', () => {
  const payload = Api.buildDailyPayload({
    athleteCode: 'H001',
    date: '2026-12-03',
    weightKg: 46.5,
    trainingLoad: '高い',
    fatigue: 6,
    menstruation: '生理中（軽め）',
    anemiaSigns: '少しある',
    appetite: '普通',
    sleepHours: 7.5,
    targetKcal: 2560,
    targetCarbsG: 372,
    targetProteinG: 79
  });

  assert.deepEqual(Object.keys(payload), [
    'key',
    'type',
    'athleteCode',
    'date',
    'weightKg',
    'trainingLoad',
    'fatigue',
    'menstruation',
    'anemiaSigns',
    'appetite',
    'sleepHours',
    'targetKcal',
    'targetCarbsG',
    'targetProteinG'
  ]);
  assert.equal(payload.key, 'hagoromo-nutrition-2026');
  assert.equal(payload.type, 'daily');
  assert.equal(payload.athleteCode, 'H001');
  assert.equal(payload.date, '2026-12-03');
  assert.equal(payload.weightKg, 46.5);
  assert.equal(payload.targetKcal, 2560);
});

test('meal ペイロードのキー構成と欠食時の挙動が厳密一致する', () => {
  const normalMeal = Api.buildMealPayload({
    athleteCode: 'H002',
    date: '2026-12-03',
    mealType: '夕',
    staple: true,
    mainDish: true,
    ironFood: true,
    vitaminC: true,
    calcium: false,
    skipped: false,
    memo: '  カツオのたたき、ごはん、ブロッコリー  '
  });

  assert.deepEqual(Object.keys(normalMeal), [
    'key',
    'type',
    'athleteCode',
    'date',
    'mealType',
    'staple',
    'mainDish',
    'ironFood',
    'vitaminC',
    'calcium',
    'skipped',
    'memo'
  ]);
  assert.equal(normalMeal.type, 'meal');
  assert.equal(normalMeal.staple, true);
  assert.equal(normalMeal.calcium, false);
  assert.equal(normalMeal.memo, 'カツオのたたき、ごはん、ブロッコリー');

  // 欠食時は5つの栄養チェックがすべて false になる
  const skippedMeal = Api.buildMealPayload({
    athleteCode: 'H002',
    date: '2026-12-03',
    mealType: '朝',
    staple: true,
    mainDish: true,
    ironFood: true,
    vitaminC: true,
    calcium: true,
    skipped: true,
    memo: '食欲がなく食べられなかった'
  });
  assert.equal(skippedMeal.skipped, true);
  assert.equal(skippedMeal.staple, false);
  assert.equal(skippedMeal.mainDish, false);
  assert.equal(skippedMeal.ironFood, false);
  assert.equal(skippedMeal.vitaminC, false);
  assert.equal(skippedMeal.calcium, false);
});

test('request ペイロードのキー構成が Apps Script 仕様と厳密一致する', () => {
  const payload = Api.buildRequestPayload({
    athleteCode: 'H005',
    date: '2026-12-03',
    food: '  牛丼  ',
    category: '肉・鉄系',
    timing: '夕食',
    reason: '  ポイント練習で疲れた  '
  });

  assert.deepEqual(Object.keys(payload), [
    'key',
    'type',
    'athleteCode',
    'date',
    'food',
    'category',
    'timing',
    'reason'
  ]);
  assert.equal(payload.type, 'request');
  assert.equal(payload.food, '牛丼');
  assert.equal(payload.reason, 'ポイント練習で疲れた');
});

test('postPayload は mode: "no-cors"・POST・text/plain で送信する', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    return { type: 'opaque', ok: false, status: 0 };
  };

  const payload = Api.buildRequestPayload({
    athleteCode: 'H003',
    date: '2026-12-03',
    food: 'いちご大福',
    category: '主食・甘いもの',
    timing: '練習後',
    reason: 'エネルギー補給'
  });

  const result = await Api.postPayload(payload, { fetchFn: mockFetch });
  assert.equal(result.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, Api.ENDPOINT_URL);
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.mode, 'no-cors');
  assert.equal(calls[0].init.headers['Content-Type'], 'text/plain;charset=utf-8');
  assert.deepEqual(JSON.parse(calls[0].init.body), payload);
});

test('選手切替時に前の選手の体重・負荷設定が残らない', () => {
  const mem = createMemoryStorage();
  Storage.saveAthleteCode('H001', mem);
  Storage.savePrefs('H001', { weightKg: 47.5, trainingLoad: '高い' }, mem);
  assert.equal(Storage.getSavedAthleteCode(mem), 'H001');
  assert.equal(Storage.getSavedPrefs('H001', mem).weightKg, 47.5);

  // 別選手に切替
  Storage.saveAthleteCode('H004', mem);
  assert.equal(Storage.getSavedAthleteCode(mem), 'H004');
  assert.equal(Storage.getSavedPrefs('H004', mem), null);
  assert.equal(Storage.getSavedPrefs('H001', mem), null);
});

test('送信ゲート: Asia/Tokyo の日付で 2027-03-01 から送信可能になる', () => {
  assert.equal(Api.SEND_START_DATE, '2027-03-01');
  assert.equal(Api.SEND_GATE_MESSAGE, '3月から送信できます');
  // 2027-02-28 23:59:59 JST = 2027-02-28T14:59:59Z → まだ送信不可
  assert.equal(Api.tokyoDateString(new Date('2027-02-28T14:59:59Z')), '2027-02-28');
  assert.equal(Api.isSendEnabled(new Date('2027-02-28T14:59:59Z')), false);
  // 2027-03-01 00:00:00 JST = 2027-02-28T15:00:00Z → 送信可能
  assert.equal(Api.tokyoDateString(new Date('2027-02-28T15:00:00Z')), '2027-03-01');
  assert.equal(Api.isSendEnabled(new Date('2027-02-28T15:00:00Z')), true);
  // 2026年内は送信不可
  assert.equal(Api.isSendEnabled(new Date('2026-12-31T14:59:59Z')), false);
});
