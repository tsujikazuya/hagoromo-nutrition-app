import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Nutrition = require('../src/nutrition.js');

test('5名の選手が仕様通り定義されている', () => {
  assert.deepEqual(Nutrition.ATHLETES, [
    { code: 'H001', name: 'ももこ' },
    { code: 'H002', name: 'えみ' },
    { code: 'H003', name: 'ひとみ' },
    { code: 'H004', name: 'ここみ' },
    { code: 'H005', name: 'まお' }
  ]);
});

test('体重と練習負荷に応じた栄養目安を正しく算出する', () => {
  const light = Nutrition.calculateTargets(46, '軽い');
  const normal = Nutrition.calculateTargets(46, '普通');
  const high = Nutrition.calculateTargets(46, '高い');
  const race = Nutrition.calculateTargets(46, '試合');

  assert.equal(light.targetKcal, 1930);
  assert.equal(light.targetCarbsG, 253);
  assert.equal(light.targetProteinG, 64);

  assert.equal(normal.targetKcal, 2210);
  assert.equal(normal.targetCarbsG, 299);
  assert.equal(normal.targetProteinG, 69);

  assert.equal(high.targetKcal, 2530);
  assert.equal(high.targetCarbsG, 368);
  assert.equal(high.targetProteinG, 78);

  assert.equal(race.targetKcal, 2670);
  assert.equal(race.targetCarbsG, 391);
  assert.equal(race.targetProteinG, 74);

  // 負荷が上がるほどエネルギーと炭水化物の確保目安が上がる
  assert.ok(light.targetKcal < normal.targetKcal);
  assert.ok(normal.targetKcal < high.targetKcal);
  assert.ok(high.targetKcal < race.targetKcal);
  assert.ok(light.targetCarbsG < normal.targetCarbsG);
  assert.ok(normal.targetCarbsG < high.targetCarbsG);
  assert.ok(high.targetCarbsG < race.targetCarbsG);
});

test('月経中または貧血サインありの日は鉄＋ビタミンCを最優先表示する', () => {
  const normalDay = Nutrition.buildDailyProposal({
    weightKg: 46,
    trainingLoad: '普通',
    menstruation: '通常期',
    anemiaSigns: 'なし'
  });
  assert.equal(normalDay.ironPriority, false);
  assert.equal(normalDay.ironCard, null);

  const periodDay = Nutrition.buildDailyProposal({
    weightKg: 46,
    trainingLoad: '普通',
    menstruation: '生理中（軽め）',
    anemiaSigns: 'なし'
  });
  assert.equal(periodDay.ironPriority, true);
  assert.ok(periodDay.ironCard.title.includes('鉄'));
  assert.ok(periodDay.ironCard.title.includes('ビタミンC'));

  const anemiaDay = Nutrition.buildDailyProposal({
    weightKg: 46,
    trainingLoad: '高い',
    menstruation: '通常期',
    anemiaSigns: 'はっきりある'
  });
  assert.equal(anemiaDay.ironPriority, true);
  assert.ok(anemiaDay.ironCard.staffNote.includes('スタッフ'));
});

test('練習前・練習後30分以内・夕食の3タイミング提案と食品例が必ず返る', () => {
  for (const load of ['軽い', '普通', '高い', '試合']) {
    const proposal = Nutrition.buildDailyProposal({
      weightKg: 48,
      trainingLoad: load,
      menstruation: '通常期',
      anemiaSigns: 'なし'
    });
    assert.equal(proposal.timings.length, 3);
    assert.deepEqual(
      proposal.timings.map((t) => t.id),
      ['pre', 'post30', 'dinner']
    );
    for (const slot of proposal.timings) {
      assert.ok(slot.foods.length >= 3);
    }
  }
});

test('寮・自炊向け献立が負荷・鉄優先・食欲に応じて切り替わり、パターン巡回できる', () => {
  const normal0 = Nutrition.buildDailyProposal({
    weightKg: 46,
    trainingLoad: '普通',
    menstruation: '通常期',
    anemiaSigns: 'なし',
    appetite: '普通',
    menuPatternIndex: 0
  });
  const normal1 = Nutrition.buildDailyProposal({
    weightKg: 46,
    trainingLoad: '普通',
    menstruation: '通常期',
    anemiaSigns: 'なし',
    appetite: '普通',
    menuPatternIndex: 1
  });
  assert.equal(normal0.menuPlan.poolKey, '普通');
  assert.equal(normal0.menuPlan.totalPatterns, 3);
  assert.notEqual(normal0.menuPlan.plan.id, normal1.menuPlan.plan.id);
  assert.ok(normal0.menuPlan.riceGuide.riceGramsPerMeal >= 150);

  // 月経中は鉄＋ビタミンC強化献立を最優先
  const ironMenu = Nutrition.buildDailyProposal({
    weightKg: 46,
    trainingLoad: '高い',
    menstruation: '生理中（軽め）',
    anemiaSigns: 'なし',
    appetite: '普通'
  });
  assert.equal(ironMenu.menuPlan.poolKey, 'ironPriority');
  assert.ok(ironMenu.menuPlan.plan.tag.includes('鉄'));

  // 食欲低下時は食べやすい回復献立
  const gentleMenu = Nutrition.buildDailyProposal({
    weightKg: 46,
    trainingLoad: '普通',
    menstruation: '通常期',
    anemiaSigns: 'なし',
    appetite: 'あまりない'
  });
  assert.equal(gentleMenu.menuPlan.poolKey, 'lowAppetite');
  assert.ok(gentleMenu.menuPlan.plan.meals.dinner.length > 0);
});

test('すべての提案・寮自炊献立パターンで体重を減らす方向の表現が一切含まれない', () => {
  const Menus = require('../src/menus.js');
  const forbidden = ['減量', 'ダイエット', '痩せ', '体重を落と', '体重を減ら', 'カロリー制限', '食べすぎ'];

  // 全18献立を直接チェック
  const allMenusSerialized = JSON.stringify(Menus.MENU_POOLS);
  for (const word of forbidden) {
    assert.equal(allMenusSerialized.includes(word), false, `献立に禁止表現「${word}」が含まれています`);
  }

  for (const load of ['軽い', '普通', '高い', '試合']) {
    for (const menstruation of Nutrition.MENSTRUATION_OPTIONS) {
      for (const anemiaSigns of Nutrition.ANEMIA_OPTIONS) {
        for (const appetite of Nutrition.APPETITE_OPTIONS) {
          const proposal = Nutrition.buildDailyProposal({
            weightKg: 50,
            trainingLoad: load,
            menstruation,
            anemiaSigns,
            appetite,
            fatigue: 8
          });
          const serialized = JSON.stringify(proposal);
          for (const word of forbidden) {
            assert.equal(
              serialized.includes(word),
              false,
              `禁止表現「${word}」が含まれています`
            );
          }
        }
      }
    }
  }
});
