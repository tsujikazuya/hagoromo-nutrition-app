/**
 * 女子長距離選手向け スポーツ栄養計算＆今日の提案ロジック
 * - 体重と練習負荷から、エネルギー・炭水化物・たんぱく質の確保目安を算出
 * - 練習前 / 練習後30分以内 / 夕食のタイミング提案と具体食品例を生成
 * - 月経中・貧血サインありの日は「鉄＋ビタミンC」を最優先表示
 * - 体重を減らす方向の表現・提案は一切含まない
 */
(function (root) {
  'use strict';

  const Menus =
    typeof module !== 'undefined' && module.exports
      ? require('./menus.js')
      : root.NutritionApp && root.NutritionApp.Menus;

  const TrainingAnalyzer =
    typeof module !== 'undefined' && module.exports
      ? require('./trainingAnalyzer.js')
      : root.NutritionApp && root.NutritionApp.TrainingAnalyzer;

  const ATHLETES = [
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
  ];

  const TRAINING_LOADS = [
    {
      value: '軽い',
      label: '軽い',
      desc: 'リカバリー・休養・軽ジョグ',
      kcalPerKg: 42,
      carbsPerKg: 5.5,
      proteinPerKg: 1.4
    },
    {
      value: '普通',
      label: '普通',
      desc: '通常ジョグ・基礎練習',
      kcalPerKg: 48,
      carbsPerKg: 6.5,
      proteinPerKg: 1.5
    },
    {
      value: '高い',
      label: '高い',
      desc: 'ポイント練習・距離走・二部練',
      kcalPerKg: 55,
      carbsPerKg: 8.0,
      proteinPerKg: 1.7
    },
    {
      value: '試合',
      label: '試合',
      desc: 'レース・タイムトライアル',
      kcalPerKg: 58,
      carbsPerKg: 8.5,
      proteinPerKg: 1.6
    }
  ];

  const MENSTRUATION_OPTIONS = [
    '通常期',
    '生理前',
    '生理中（軽め）',
    '生理中（つらい）',
    '不順・気になる'
  ];

  const ANEMIA_OPTIONS = ['なし', '少しある', 'はっきりある'];

  const APPETITE_OPTIONS = [
    'しっかりある',
    '普通',
    '少し落ちている',
    'あまりない'
  ];

  const MEAL_TYPES = ['朝', '昼', '夕', '補食', '練習前', '練習後'];

  const REQUEST_CATEGORIES = [
    '主食・甘いもの',
    '肉・鉄系',
    '塩分',
    'さっぱり・果物',
    '脂もの',
    '冷たいもの',
    'その他'
  ];

  const REQUEST_TIMINGS = [
    '練習前',
    '練習後',
    '補食',
    '朝食',
    '昼食',
    '夕食',
    'いつでも'
  ];

  const LOAD_MAP = Object.fromEntries(TRAINING_LOADS.map((item) => [item.value, item]));

  function getAthleteByCode(code) {
    if (typeof code !== 'string') return null;
    const normalized = code.trim().toUpperCase();
    return ATHLETES.find((a) => a.code === normalized) || null;
  }

  function isMenstruating(menstruation) {
    if (typeof menstruation !== 'string') return false;
    return menstruation.startsWith('生理中');
  }

  function hasAnemiaSign(anemiaSigns) {
    return anemiaSigns === '少しある' || anemiaSigns === 'はっきりある';
  }

  function isIronPriorityDay(menstruation, anemiaSigns) {
    return isMenstruating(menstruation) || hasAnemiaSign(anemiaSigns);
  }

  /**
   * 体重(kg)と練習負荷から、1日の確保したい栄養目安を算出する
   */
  function calculateTargets(weightKg, trainingLoad) {
    const w = typeof weightKg === 'number' ? weightKg : Number(weightKg);
    if (!Number.isFinite(w) || w < 25 || w > 120) {
      return null;
    }

    const load = LOAD_MAP[trainingLoad] || LOAD_MAP['普通'];
    const roundedWeight = Math.round(w * 10) / 10;
    const targetKcal = Math.round((roundedWeight * load.kcalPerKg) / 10) * 10;
    const targetCarbsG = Math.round(roundedWeight * load.carbsPerKg);
    const targetProteinG = Math.round(roundedWeight * load.proteinPerKg);

    return {
      weightKg: roundedWeight,
      trainingLoad: load.value,
      targetKcal,
      targetCarbsG,
      targetProteinG,
      kcalPerKg: load.kcalPerKg,
      carbsPerKg: load.carbsPerKg,
      proteinPerKg: load.proteinPerKg
    };
  }

  /**
   * 鉄＋ビタミンC最優先カードの内容を生成
   */
  function buildIronPriorityCard(menstruation, anemiaSigns) {
    const triggers = [];
    if (isMenstruating(menstruation)) {
      triggers.push(`月経の状態：${menstruation}`);
    }
    if (hasAnemiaSign(anemiaSigns)) {
      triggers.push(`貧血の自覚サイン：${anemiaSigns}`);
    }

    const pairings = [
      {
        scene: '主菜＋野菜・果物（食事の基本）',
        foods: '牛赤身・豚ヒレ・カツオ・マグロ・レバー ＋ ブロッコリー・パプリカ・キウイ・オレンジ'
      },
      {
        scene: '植物性の鉄もしっかり吸収アップ',
        foods: 'あさり・しじみ・納豆・小松菜・ひじき ＋ いちご・みかん・トマト・レモン果汁'
      },
      {
        scene: '補食・コンビニで手軽に組み合わせ',
        foods: '鉄分入り飲むヨーグルト／プルーン飲料 ＋ 100%オレンジジュース または カットフルーツ'
      }
    ];

    const tips = [
      'ビタミンCを一緒にとると、食品中の鉄の吸収率がぐっと高まります。',
      '食事中〜食後30分ほどは濃い緑茶・コーヒー・紅茶を控えめにして、水・麦茶・果汁100%ジュースを選ぶと効果的です。'
    ];

    const needsStaffNote =
      anemiaSigns === 'はっきりある' ||
      menstruation === '生理中（つらい）' ||
      menstruation === '不順・気になる';

    return {
      title: '最優先：鉄 ＋ ビタミンC をセットで補給',
      subtitle: '酸素を運ぶ力を守るため、今日は毎食＆補食で鉄とビタミンCの組み合わせを最優先にしましょう。',
      triggers,
      pairings,
      tips,
      staffNote: needsStaffNote
        ? '気になる症状（立ちくらみ・強いだるさ・生理のつらさなど）が続く場合は、無理せずスタッフに相談してください。'
        : ''
    };
  }

  /**
   * 練習前・練習後30分以内・夕食のタイミング提案を生成
   */
  function buildTimingProposals(trainingLoad, ironPriority) {
    const load = LOAD_MAP[trainingLoad] ? trainingLoad : '普通';

    const preMap = {
      '軽い': {
        badge: '練習前',
        window: '練習1〜2時間前',
        headline: '空腹のまま走らないよう、軽く糖質をチャージ',
        detail: '軽い練習の日でもエネルギー切れを防ぐため、消化のよい炭水化物を少し入れてからスタートしましょう。',
        foods: ['おにぎり1個（梅・昆布・鮭）', 'バナナ1本', 'ロールパンやジャムパン', 'エネルギーゼリー']
      },
      '普通': {
        badge: '練習前',
        window: '1〜3時間前（直前は30〜60分前）',
        headline: '最後までペースを維持する炭水化物をしっかり補給',
        detail: '1〜3時間前はごはん・麺などの主食を中心に、直前なら吸収の速いバナナやゼリー・カステラでエネルギーを満たしましょう。',
        foods: ['おにぎり1〜2個', 'うどん・雑炊', 'カステラ・どら焼き', 'バナナ＋100%オレンジジュース']
      },
      '高い': {
        badge: '練習前',
        window: '2〜3時間前＋直前30〜60分前',
        headline: 'ポイント練習を走り切るための2段階糖質補給',
        detail: '高い負荷の日は糖質消費が大きくなります。2〜3時間前に主食をしっかり食べ、練習30〜60分前にもゼリーやバナナを追加すると後半まで粘れます。',
        foods: ['おにぎり2個＋具だくさん味噌汁', 'かけうどん＋餅・おにぎり', 'カステラ・羊羹・バナナ', 'エネルギーゼリー＋スポーツドリンク']
      },
      '試合': {
        badge: '試合前',
        window: 'スタート3時間前＋直前30〜60分前',
        headline: '消化がよく胃に残りにくい高糖質でベストコンディションへ',
        detail: 'スタート3時間前までに食べ慣れた高糖質食（脂質控えめ）を済ませ、直前1時間はゼリー・バナナ・カステラなどでこまめに糖質と水分を補いましょう。',
        foods: ['鮭・梅おにぎり2個＋すまし汁', '温かい素うどん＋切り餅', 'カステラ・バナナ・エネルギーゼリー', '経口補水液・スポーツドリンク']
      }
    };

    const postBase = {
      '軽い': {
        headline: '糖質＋たんぱく質で疲労を翌日に残さない',
        detail: '練習後30分以内に主食系とたんぱく質をセットでとることで、筋グリコーゲンと筋肉の回復がスムーズに進みます。',
        foods: ['おにぎり＋飲むヨーグルト', 'バナナ＋牛乳または豆乳', 'あんぱん＋低脂肪乳']
      },
      '普通': {
        headline: '糖質3：たんぱく質1を目安に素早くリカバリー',
        detail: '練習後30分以内は回復のゴールデンタイム。ごはん系・パン系などの糖質と、乳製品・プロテイン・肉魚などのたんぱく質を一緒にとりましょう。',
        foods: ['鮭・ツナおにぎり＋飲むヨーグルト', 'カステラ＋プロテイン（牛乳割り）', '肉まん＋100%オレンジジュース']
      },
      '高い': {
        headline: 'たっぷり糖質＋たんぱく質で枯渇したエネルギーを即補充',
        detail: 'ポイント練習や距離走のあとは、糖質を多めに補うことが翌日の回復と故障予防のカギです。冷たい飲み物だけでなく固形食も組み合わせましょう。',
        foods: ['おにぎり2個＋プロテイン／牛乳', '鮭おにぎり＋ヨーグルト＋バナナ', 'サンドイッチ（卵・チキン）＋100%果汁ジュース']
      },
      '試合': {
        headline: 'レース直後のエネルギー・水分・電解質を最速リカバリー',
        detail: '試合直後は食欲が湧きにくいこともあるため、まずゼリー・果汁ジュース・飲むヨーグルトで糖質とたんぱく質を入れ、落ち着いたらおにぎりなどを追加しましょう。',
        foods: ['100%オレンジジュース＋プロテイン／飲むヨーグルト', 'エネルギーゼリー＋鮭おにぎり', 'カステラ＋牛乳＋塩分補給']
      }
    }[load];

    const postFoods = postBase.foods.slice();
    let postDetail = postBase.detail;
    if (ironPriority) {
      postFoods.unshift('鉄分入り飲むヨーグルト／プルーン飲料 ＋ 100%オレンジジュース（鉄＋ビタミンC）');
      postDetail += ' 今日は鉄＋ビタミンCの組み合わせも一緒に取り入れるとさらに効果的です。';
    }

    const dinnerBase = {
      '軽い': {
        headline: '「主食・主菜・副菜・汁物・乳製品/果物」の5点セットで整える',
        detail: 'リカバリーの日こそ、体の修復に必要なエネルギーと鉄・カルシウム・ビタミンをバランスよくそろえましょう。',
        foods: ['ごはん（茶碗しっかり1杯以上）', '焼き魚・鶏むね・豚肉・豆腐料理', '緑黄色野菜のおひたし・具だくさん味噌汁', 'ヨーグルト・果物（キウイ・みかん等）']
      },
      '普通': {
        headline: '主食をしっかり確保し、赤身肉や魚で鉄とたんぱく質を補給',
        detail: '翌日の練習に向けたグリコーゲン貯蔵のため、ごはんを遠慮せずしっかり食べ、たんぱく質と緑黄色野菜を組み合わせましょう。',
        foods: ['ごはん（大盛り〜おかわりOK）', '豚の生姜焼き・牛赤身炒め・カツオや鮭の主菜', '小松菜・ブロッコリー・海藻の副菜＋汁物', '牛乳・ヨーグルト＋季節の果物']
      },
      '高い': {
        headline: '主食増量＋たんぱく質＆鉄・カルシウムで徹底回復',
        detail: '高負荷の日はエネルギー消費が非常に大きいため、ごはんを普段より多め＋汁物で水分・塩分を補給し、肉・魚・卵・大豆から十分にたんぱく質をとりましょう。',
        foods: ['ごはんたっぷり（丼もの・チャーハン・麺との組み合わせもOK）', '牛赤身ステーキ／レバニラ／カツオのたたき／親子丼', 'あさり・豚汁など具だくさん汁物＋ブロッコリー・パプリカ', 'チーズ・牛乳・ヨーグルト＋柑橘類・いちご']
      },
      '試合': {
        headline: '出し切った体をいたわる「しっかり主食＋鉄＆ビタミンC」のごちそう回復食',
        detail: 'レースで消耗したエネルギーと赤血球・筋肉をしっかり修復しましょう。食べやすい温かい汁物や好みの主菜で、楽しく十分にエネルギーを満たしてください。',
        foods: ['ごはんたっぷり・具だくさんうどん・カレーなど食べやすい主食', '牛赤身・豚ヒレ・マグロ・カツオ・鶏肉など好きな主菜', 'ほうれん草・小松菜・パプリカ・トマトの副菜', '果物（キウイ・オレンジ・いちご）＋乳製品']
      }
    }[load];

    const dinnerFoods = dinnerBase.foods.slice();
    let dinnerDetail = dinnerBase.detail;
    if (ironPriority) {
      dinnerFoods.unshift('【最優先】牛赤身・カツオ・あさり・小松菜・納豆 ＋ ブロッコリー・キウイ・オレンジ');
      dinnerDetail =
        '今日は鉄＋ビタミンCの吸収を最優先！赤身肉・赤身魚・貝類・小松菜などに、果物やブロッコリー・パプリカを必ず添えましょう。' +
        dinnerDetail;
    }

    return [
      {
        id: 'pre',
        badge: preMap[load].badge,
        window: preMap[load].window,
        headline: preMap[load].headline,
        detail: preMap[load].detail,
        foods: preMap[load].foods
      },
      {
        id: 'post30',
        badge: '練習後30分以内',
        window: '終了後なるべく早く',
        headline: postBase.headline,
        detail: postDetail,
        foods: postFoods
      },
      {
        id: 'dinner',
        badge: '夕食',
        window: '1日の修復＆翌日の準備',
        headline: dinnerBase.headline,
        detail: dinnerDetail,
        foods: dinnerFoods
      }
    ];
  }

  /**
   * 食欲低下・高疲労時のサポートメモ（絶対に減量を勧めない）
   */
  function buildSupportNotes({ fatigue, appetite, menstruation }) {
    const notes = [];

    if (appetite === '少し落ちている' || appetite === 'あまりない') {
      notes.push(
        '食欲が落ちている日は、1回でたくさん食べようとせず「うどん・雑炊・おにぎり・飲むヨーグルト・100%果汁・ゼリー・果物」など口当たりのよいもので回数を分けてエネルギーを確保しましょう。'
      );
    }

    if (typeof fatigue === 'number' && fatigue >= 7) {
      notes.push(
        '疲労が高めの日は、炭水化物と水分・ビタミンB群（豚肉・納豆・卵など）を意識して早めの補食と十分な睡眠をとりましょう。'
      );
    }

    if (menstruation === '不順・気になる') {
      notes.push(
        '月経の不順や気になることがあるときは、エネルギー不足が関係していることもあります。普段以上に主食と補食をしっかり確保し、早めにスタッフに相談してください。'
      );
    }

    return notes;
  }

  /**
   * 今日の提案全体を生成する
   */
  function buildDailyProposal(input) {
    const data = input || {};
    const trainingAnalysis =
      data.trainingAnalysis ||
      (TrainingAnalyzer && typeof TrainingAnalyzer.analyzeTrainingText === 'function'
        ? TrainingAnalyzer.analyzeTrainingText(data.trainingText || '')
        : null);

    const effectiveLoad =
      data.trainingLoad ||
      (trainingAnalysis && trainingAnalysis.matched ? trainingAnalysis.recommendedLoad : '普通');

    const targets = calculateTargets(data.weightKg, effectiveLoad);
    const ironPriority = isIronPriorityDay(data.menstruation, data.anemiaSigns);
    const ironCard = ironPriority
      ? buildIronPriorityCard(data.menstruation, data.anemiaSigns)
      : null;
    const rawTimings = buildTimingProposals(
      targets ? targets.trainingLoad : effectiveLoad,
      ironPriority
    );
    const timings = rawTimings.map((slot) => {
      const extra =
        trainingAnalysis && trainingAnalysis.matched && trainingAnalysis.timingExtras
          ? trainingAnalysis.timingExtras[slot.id]
          : '';
      return Object.assign({}, slot, { trainingNote: extra || '' });
    });

    const supportNotes = buildSupportNotes({
      fatigue: Number(data.fatigue) || 0,
      appetite: data.appetite,
      menstruation: data.menstruation
    });
    const menuPlan =
      Menus && typeof Menus.selectDailyMenuPlan === 'function'
        ? Menus.selectDailyMenuPlan({
            trainingLoad: targets ? targets.trainingLoad : effectiveLoad,
            ironPriority,
            appetite: data.appetite,
            targetCarbsG: targets ? targets.targetCarbsG : null,
            patternIndex: data.menuPatternIndex
          })
        : null;

    return {
      targets,
      ironPriority,
      ironCard,
      trainingAnalysis,
      menuPlan,
      timings,
      supportNotes
    };
  }

  const exported = {
    ATHLETES,
    TRAINING_LOADS,
    MENSTRUATION_OPTIONS,
    ANEMIA_OPTIONS,
    APPETITE_OPTIONS,
    MEAL_TYPES,
    REQUEST_CATEGORIES,
    REQUEST_TIMINGS,
    getAthleteByCode,
    isMenstruating,
    hasAnemiaSign,
    isIronPriorityDay,
    calculateTargets,
    buildDailyProposal
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.NutritionApp = root.NutritionApp || {};
    root.NutritionApp.Nutrition = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
