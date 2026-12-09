import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Nutrition = require('../src/nutrition.js');

test('10名の選手が仕様通り定義されている', () => {
  assert.deepEqual(Nutrition.ATHLETES, [
    { code: 'H001', name: 'ももこ' },
    { code: 'H002', name: 'えみ' },
    { code: 'H003', name: 'ひとみ' },
    { code: 'H004', name: 'ここみ' },
    { code: 'H005', name: 'まお' },
    { code: 'H006', name: 'あかり' },
    { code: 'H007', name: 'ほのか' },
    { code: 'H008', name: 'あやな' },
    { code: 'H009', name: 'ひなた' },
    { code: 'H010', name: 'ちさき' }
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

test('練習内容テキストを自動分析して負荷と食事アドバイスへ反映できる', () => {
  const TrainingAnalyzer = require('../src/trainingAnalyzer.js');

  const interval = TrainingAnalyzer.analyzeTrainingText('１０００ｍ×５本');
  assert.equal(interval.matched, true);
  assert.equal(interval.recommendedLoad, '高い');
  assert.equal(interval.focus, 'speed_point');
  assert.ok(interval.metricsSummary.includes('1000m×5本'));
  assert.ok(interval.mealAdjustments.length >= 1);

  const longRun = TrainingAnalyzer.analyzeTrainingText('18km距離走');
  assert.equal(longRun.matched, true);
  assert.equal(longRun.recommendedLoad, '高い');
  assert.equal(longRun.focus, 'endurance_long');
  assert.ok(longRun.metricsSummary.includes('18km'));

  const doubleDay = TrainingAnalyzer.analyzeTrainingText('朝ジョグ＋午後本練の二部練');
  assert.equal(doubleDay.matched, true);
  assert.equal(doubleDay.recommendedLoad, '高い');
  assert.equal(doubleDay.isDoubleSession, true);
  assert.ok(doubleDay.mealAdjustments.some((m) => m.includes('二部練')));

  const race = TrainingAnalyzer.analyzeTrainingText('5000m記録会');
  assert.equal(race.matched, true);
  assert.equal(race.recommendedLoad, '試合');
  assert.equal(race.focus, 'race');

  const jogWithStrength = TrainingAnalyzer.analyzeTrainingText('60分ジョグ＋体幹補強');
  assert.equal(jogWithStrength.matched, true);
  assert.equal(jogWithStrength.recommendedLoad, '普通');
  assert.equal(jogWithStrength.hasStrength, true);
  assert.ok(jogWithStrength.mealAdjustments.some((m) => m.includes('たんぱく質')));

  const rest = TrainingAnalyzer.analyzeTrainingText('完全休養');
  assert.equal(rest.matched, true);
  assert.equal(rest.recommendedLoad, '軽い');

  const shortJog = TrainingAnalyzer.analyzeTrainingText('25分ジョグ');
  assert.equal(shortJog.matched, true);
  assert.equal(shortJog.recommendedLoad, '軽い');

  const unknown = TrainingAnalyzer.analyzeTrainingText('メモのみ');
  assert.equal(unknown.hasInput, true);
  assert.equal(unknown.matched, false);

  // buildDailyProposal 経由でタイミング別提案にも反映され、禁止表現が一切ない
  const forbidden = ['減量', 'ダイエット', '痩せ', '体重を落と', '体重を減ら', 'カロリー制限', '食べすぎ'];
  for (const sample of ['1000m×5本', '18km距離走', '二部練', '5000m記録会', '60分ジョグ＋補強', '完全休養']) {
    const proposal = Nutrition.buildDailyProposal({
      weightKg: 46,
      trainingText: sample,
      menstruation: '通常期',
      anemiaSigns: 'なし',
      appetite: '普通'
    });
    assert.equal(proposal.trainingAnalysis.matched, true);
    assert.ok(proposal.timings.some((t) => Boolean(t.trainingNote)));
    const serialized = JSON.stringify(proposal);
    for (const word of forbidden) {
      assert.equal(serialized.includes(word), false, `「${sample}」の提案に禁止表現「${word}」が含まれています`);
    }
  }
});

test('高石駅周辺1週間献立＆買い物リストが人数変更（1〜20人）で正しくスケールする', () => {
  const WeeklyPlan = require('../src/weeklyPlan.js');

  const plan1 = WeeklyPlan.buildWeeklyShoppingPlan(1);
  const plan5 = WeeklyPlan.buildWeeklyShoppingPlan(5);

  assert.equal(plan1.servings, 1);
  assert.equal(plan5.servings, 5);
  assert.equal(plan1.days.length, 7);
  assert.equal(plan1.stores.length, 5);
  assert.equal(plan1.groups.length, 4);

  // 全7日に翌日お弁当への取り分けメモがあり、リレーのコツも含まれる
  assert.ok(plan1.bentoRelayTips.length >= 2);
  for (const day of plan1.days) {
    assert.ok(day.bentoPrep && day.bentoPrep.length > 0, `${day.dateLabel} に bentoPrep がありません`);
  }

  // 若どりもも肉：1人=700g -> 5人=3.5kg
  const chicken1 = plan1.groups[0].items.find((i) => i.id === 'life_chicken');
  const chicken5 = plan5.groups[0].items.find((i) => i.id === 'life_chicken');
  assert.equal(chicken1.quantityLabel, '700g');
  assert.equal(chicken5.quantityLabel, '3.5kg');
  assert.equal(chicken5.purchaseYen, chicken1.purchaseYen * 5);

  // 生丸餅(1kg袋)：1人=1袋 -> 5人=2袋（まとめ買い切り上げ）
  const mochi1 = plan1.groups[0].items.find((i) => i.id === 'life_mochi');
  const mochi5 = plan5.groups[0].items.find((i) => i.id === 'life_mochi');
  assert.equal(mochi1.quantityLabel, '1袋（1kg）');
  assert.equal(mochi5.quantityLabel, '2袋（1kg）');

  // お米目安：1人=2.0kg -> 5人=10.0kg
  assert.equal(plan1.summary.riceKg, 2.0);
  assert.equal(plan5.summary.riceKg, 10.0);

  // 人数上限・下限クランプ
  assert.equal(WeeklyPlan.clampServings(0), 1);
  assert.equal(WeeklyPlan.clampServings(99), 20);

  // ももこ(H001)はJR三国ヶ丘、ひとみ(H003)は和泉中央、他選手は高石を自動選択
  assert.equal(WeeklyPlan.getDefaultAreaForAthlete('H001'), 'mikunigaoka');
  assert.equal(WeeklyPlan.getDefaultAreaForAthlete('H002'), 'takaishi');
  assert.equal(WeeklyPlan.getDefaultAreaForAthlete('H003'), 'izumichuo');
  assert.equal(WeeklyPlan.getDefaultAreaForAthlete('H005'), 'takaishi');

  // JR三国ヶ丘駅周辺プランの検証
  const mikuni1 = WeeklyPlan.buildWeeklyShoppingPlan(1, 'mikunigaoka');
  const mikuni5 = WeeklyPlan.buildWeeklyShoppingPlan(5, 'mikunigaoka');
  assert.equal(mikuni1.areaKey, 'mikunigaoka');
  assert.equal(mikuni1.days.length, 7);
  assert.ok(mikuni1.stores.some((s) => s.name.includes('ロピア')));
  assert.ok(mikuni1.stores.some((s) => s.name.includes('ライフ 百舌鳥')));
  assert.ok(mikuni1.stores.some((s) => s.name.includes('サンプラザ')));
  for (const day of mikuni1.days) {
    assert.ok(day.bentoPrep && day.bentoPrep.length > 0);
  }
  const lopiaPork5 = mikuni5.groups[1].items.find((i) => i.id === 'mk_lopia_pork');
  assert.equal(lopiaPork5.quantityLabel, '3kg');

  // 和泉中央駅周辺プラン（ひとみ最寄り）の検証
  const izumi1 = WeeklyPlan.buildWeeklyShoppingPlan(1, 'izumichuo');
  const izumi5 = WeeklyPlan.buildWeeklyShoppingPlan(5, 'izumichuo');
  assert.equal(izumi1.areaKey, 'izumichuo');
  assert.equal(izumi1.days.length, 7);
  assert.equal(izumi1.stores.length, 5);
  assert.ok(izumi1.stores.some((s) => s.name.includes('イズミヤ')));
  assert.ok(izumi1.stores.some((s) => s.name.includes('コープ和泉中央')));
  assert.ok(izumi1.stores.some((s) => s.name.includes('業務スーパー')));
  assert.ok(izumi1.stores.some((s) => s.name.includes('万代')));
  assert.ok(izumi1.stores.some((s) => s.name.includes('ディオ')));
  assert.ok(izumi1.stores.some((s) => s.name.includes('ロピア')));
  for (const day of izumi1.days) {
    assert.ok(day.bentoPrep && day.bentoPrep.length > 0);
  }
  const izumiChicken5 = izumi5.groups[0].items.find((i) => i.id === 'iz_izumiya_chicken');
  assert.equal(izumiChicken5.quantityLabel, '3.5kg');

  // 全3エリアとも体重を減らす表現が一切含まれない
  const forbidden = ['減量', 'ダイエット', '痩せ', '体重を落と', '体重を減ら', 'カロリー制限', '食べすぎ'];
  for (const serialized of [JSON.stringify(plan5), JSON.stringify(mikuni5), JSON.stringify(izumi5)]) {
    for (const word of forbidden) {
      assert.equal(serialized.includes(word), false, `1週間献立に禁止表現「${word}」が含まれています`);
    }
  }
});
