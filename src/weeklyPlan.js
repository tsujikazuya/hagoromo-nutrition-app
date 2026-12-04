/**
 * 高石駅周辺スーパー（ライフ・業務スーパー・コノミヤ・関西スーパー・サンディ）
 * 最新WEBチラシ連動 コスパ1週間献立＆人数可変 買い物リストモジュール
 * - 人数（1〜20人）に応じて食材量と概算予算を自動スケーリング
 * - 体重を減らす方向の表現は一切含まない
 */
(function (root) {
  'use strict';

  const WEEKLY_META = {
    periodLabel: '2026年12月5日(土)〜12月11日(金)',
    areaLabel: '高石駅周辺 5店舗（ライフ・業務スーパー・コノミヤ・関西スーパー・サンディ）',
    updatedLabel: '2026年12月5日時点のWEBチラシ反映',
    riceKgPerPersonWeek: 2.0,
    riceYenPerPersonWeek: 1450,
    disclaimer:
      '※「チラシ特価」以外は高石駅周辺の一般的な店頭相場による概算です。実際の価格・在庫は当日各店舗でご確認ください。'
  };

  const STORE_HIGHLIGHTS = [
    {
      id: 'life',
      name: 'ライフ 高石店',
      hours: '9:00〜21:00',
      badge: '土日メイン・大創業祭',
      deals: [
        '12/5(土)〜8(火) 65周年大創業祭',
        '若どりもも肉 税込105円/100g・北海道3.8牛乳 税込213円',
        '生丸餅1kg 税込645円・いちご 税込645円'
      ]
    },
    {
      id: 'gyomu',
      name: '業務スーパー（高石綾園・羽衣）',
      hours: '9:00〜20:00',
      badge: '12月爆弾価格＆冷凍常備',
      deals: [
        'ビヒダスヨーグルト400g 税込159円',
        '丸大ロースハム4P 税込192円・カレーうどん5食 税込386円',
        '冷凍ブロッコリー・冷凍ほうれん草・むきあさりで時短＆鉄補給'
      ]
    },
    {
      id: 'konomiya',
      name: 'コノミヤ アプラ高石店',
      hours: '9:00〜21:00',
      badge: '毎週月曜 10％引き',
      deals: [
        '12/7(月)の月曜10％引きで週後半の赤身肉・卵・みかんを補充',
        '高石駅直結で練習帰りにも立ち寄りやすい'
      ]
    },
    {
      id: 'kansai',
      name: '関西スーパー 高石駅前店',
      hours: '9:00〜22:00',
      badge: '12/5(土) Sポイント8倍',
      deals: [
        '12/5(土)・6(日) 全店総力セール開催',
        '22時まで営業なので夕練帰りの鮮魚・焼そば補充に便利'
      ]
    },
    {
      id: 'sundi',
      name: 'サンディ 高石駅前店',
      hours: '10:00〜19:30',
      badge: '補食＆日配 最安枠',
      deals: [
        'バナナ・食パン/ロールパン・100%オレンジジュース・納豆・豆腐を常時特価で調達'
      ]
    }
  ];

  const WEEKLY_DAYS = [
    {
      key: 'sat',
      dayLabel: '土',
      dateLabel: '12/5(土)',
      loadLabel: 'ポイント練習（高）',
      loadLevel: '高い',
      breakfast: 'ごはん、納豆＋卵、小松菜の味噌汁、北海道3.8牛乳(ライフ)＋ビヒダスヨーグルト(業スー)',
      lunch: '鮭おにぎり2個、ロースハム(業スー)卵焼き、ブロッコリー、みかん',
      snack: '練習前：生丸餅(ライフ)焼き餅2個 ／ 練習後：鮭おにぎり＋牛乳',
      dinner: '鶏もも(98円/100g)とキャベツ・パプリカの照り焼き丼（大盛り）、豆腐とわかめの味噌汁、いちご(ライフ)',
      dealTag: 'ライフ大創業祭の鶏もも＆牛乳・餅を活用'
    },
    {
      key: 'sun',
      dayLabel: '日',
      dateLabel: '12/6(日)',
      loadLabel: '距離走（高）',
      loadLevel: '高い',
      breakfast: 'ハムチーズトースト、コーンスープ、バナナ、牛乳',
      lunch: 'マルちゃん焼そば(関スー)（豚こま・キャベツ・目玉焼きのせ）＋おにぎり1個',
      snack: '練習前：おにぎり＋バナナ ／ 練習後：ビヒダスヨーグルト＋100%オレンジジュース',
      dinner: 'マグロ(ライフ)の漬け丼（ねぎ＆レモン汁）、具だくさん豚汁（大根・にんじん・豆腐・豚こま）、みかん',
      dealTag: 'マグロ赤身×レモン＋豚汁で鉄＆水分塩分回復'
    },
    {
      key: 'mon',
      dayLabel: '月',
      dateLabel: '12/7(月)',
      loadLabel: '休養・軽め（軽）',
      loadLevel: '軽い',
      breakfast: 'ごはん、納豆＋しらす、冷凍ほうれん草と卵のスープ、ビヒダスヨーグルト',
      lunch: 'ツナ卵おにぎり2個、前夜の豚汁リメイク、牛乳',
      snack: '補食：バナナ＋ロールパン（または焼き餅）',
      dinner: '鶏もも(ライフ)と白菜・豆腐の小鍋（味噌or醤油）＋ごはん、冷凍ブロッコリーの胡麻和え、いちご',
      dealTag: 'コノミヤ月曜10％引きで週後半食材を補充する日'
    },
    {
      key: 'tue',
      dayLabel: '火',
      dateLabel: '12/8(火)',
      loadLabel: '通常ジョグ（普）',
      loadLevel: '普通',
      breakfast: '生丸餅2個入りの具だくさん味噌汁、卵かけごはん、100%オレンジジュース',
      lunch: '豚肩ロース(コノミヤ10%OFF)生姜焼きのっけ丼、ブロッコリー',
      snack: '練習前：焼き餅（きなこor醤油） ／ 練習後：おにぎり＋牛乳',
      dinner: '豚ひき肉とニラ・もやしのスタミナそぼろ丼（温玉のせ）、あさり(業スー)と小松菜の味噌汁、みかん',
      dealTag: 'コノミヤ10％引きの豚肉＋業スーあさりで鉄補給'
    },
    {
      key: 'wed',
      dayLabel: '水',
      dateLabel: '12/9(水)',
      loadLabel: 'ポイント練習（高）',
      loadLevel: '高い',
      breakfast: 'ごはん大盛り、納豆＋ハムエッグ、わかめスープ、ビヒダスヨーグルト＋バナナ',
      lunch: '鶏の照り焼き丼（土曜の鶏もも下味冷凍を活用）、ミニトマト、牛乳',
      snack: '練習前：おにぎり2個＋バナナ ／ 練習後：ツナおにぎり＋100%オレンジジュース',
      dinner: '牛赤身(コノミヤ10%OFF)と冷凍ブロッコリー・玉ねぎの焼肉炒め、ごはん大盛り、豆腐と卵の中華スープ、みかん',
      dealTag: '高負荷の日は牛赤身×ブロッコリーで鉄＆筋修復'
    },
    {
      key: 'thu',
      dayLabel: '木',
      dateLabel: '12/10(木)',
      loadLabel: '通常ジョグ（普）',
      loadLevel: '普通',
      breakfast: 'ハムチーズトースト、牛乳、ビヒダスヨーグルト＋はちみつバナナ',
      lunch: 'カレーうどん(業スー特売)＋生丸餅1個＆卵落とし＋おにぎり1個',
      snack: '練習前：ロールパンor焼き餅 ／ 練習後：おにぎり＋牛乳',
      dinner: '鮭(ライフ/関スー)とキャベツ・しめじのレンジバター醤油蒸し、ごはん、小松菜と厚揚げの味噌汁、みかん',
      dealTag: '業スー特売うどん＋餅で昼の糖質を低コスト確保'
    },
    {
      key: 'fri',
      dayLabel: '金',
      dateLabel: '12/11(金)',
      loadLabel: '調整（軽〜普）',
      loadLevel: '普通',
      breakfast: '釜玉納豆ごはん、冷凍ほうれん草スープ、牛乳＋バナナ',
      lunch: '親子丼（下味冷凍の鶏もも＋卵＋玉ねぎ）、ブロッコリー、100%オレンジジュース',
      snack: '練習前：焼き餅orバナナ ／ 練習後：ビヒダスヨーグルト＋おにぎり',
      dinner: '豚肉とさつまいも・白菜の具だくさん鍋＋締めのおじや（卵落とし）、冷奴、みかん',
      dealTag: '週末に余った野菜と肉を鍋＋おじやで使い切り'
    }
  ];

  const IRON_BOOST_NOTES = [
    '月経中・貧血サインがある日は、夕食の味噌汁や鍋に業務スーパーの「むきあさり／あさり水煮」を大さじ2（1食＋約30円）足すだけで手軽に鉄を底上げできます。',
    '練習後30分の補食を「サンディの100%オレンジジュース＋鉄分入り飲むヨーグルト（またはプルーン飲料）」にすると吸収率がアップします。',
    '食事中〜食後30分は濃い緑茶・コーヒーを控えめにして、水・麦茶・果汁にしましょう。'
  ];

  /**
   * 1人1週間あたりの基準買い物データ（mode: 'linear' は人数倍、'pack' は必要パック数へ切り上げ）
   */
  const SHOPPING_GROUPS = [
    {
      id: 'group_life',
      storeName: '① 土日（12/5〜6）：ライフ 高石店',
      timingHint: '65周年大創業祭（9:00〜21:00）',
      items: [
        {
          id: 'life_chicken',
          name: '国内産 若どりもも肉',
          mode: 'weight_g',
          perPersonG: 600,
          unitPricePer100g: 105,
          isFlyerPrice: true,
          note: '税込105円/100g・半分は下味冷凍して水/金に活用'
        },
        {
          id: 'life_milk',
          name: '北海道3.8牛乳 1000ml',
          mode: 'linear',
          perPersonQty: 2,
          unit: '本',
          unitPriceYen: 213,
          isFlyerPrice: true,
          note: '税込213円・朝と練習後のカルシウム＆たんぱく質に'
        },
        {
          id: 'life_mochi',
          name: 'スマイルライフ 生丸餅（1kg袋）',
          mode: 'pack',
          perPersonPacks: 0.4,
          packLabel: '袋（1kg）',
          unitPriceYen: 645,
          isFlyerPrice: true,
          reusableRatio: 0.5,
          note: '税込645円・練習前の焼き餅やうどんに（1人なら翌週も使える）'
        },
        {
          id: 'life_strawberry',
          name: 'いちご（ビタミンC用）',
          mode: 'pack',
          perPersonPacks: 0.7,
          packLabel: 'パック',
          unitPriceYen: 645,
          isFlyerPrice: true,
          note: '税込645円・節約重視ならみかんへ変更もOK'
        },
        {
          id: 'life_fish',
          name: '鮭切身＆マグロ赤身（柵/切落し）',
          mode: 'linear',
          perPersonQty: 1,
          unit: 'セット（鮭2切＋マグロ100g）',
          unitPriceYen: 620,
          isFlyerPrice: false,
          note: 'チラシ掲載生鮮・日曜マグロ丼＆木曜レンジ蒸し用'
        },
        {
          id: 'life_veggies',
          name: '生鮮野菜セット（キャベツ・白菜・小松菜・ニラ・さつまいも等）',
          mode: 'linear',
          perPersonQty: 1,
          unit: '人分まとめ',
          unitPriceYen: 780,
          isFlyerPrice: false,
          note: '1人ならカット野菜や半玉・1/4玉を活用、複数人なら丸ごと購入がお得'
        }
      ]
    },
    {
      id: 'group_gyomu',
      storeName: '② 週末：業務スーパー（高石綾園・羽衣）',
      timingHint: '12月爆弾価格＆冷凍常備（9:00〜20:00）',
      items: [
        {
          id: 'gyomu_yogurt',
          name: '森永ビヒダスヨーグルト 400g',
          mode: 'linear',
          perPersonQty: 2,
          unit: '個',
          unitPriceYen: 159,
          isFlyerPrice: true,
          note: '税込159円・毎朝＆練習後のリカバリーに'
        },
        {
          id: 'gyomu_ham',
          name: '丸大ロースハム（4パック束）',
          mode: 'pack',
          perPersonPacks: 0.8,
          packLabel: '束（4P）',
          unitPriceYen: 192,
          isFlyerPrice: true,
          note: '税込192円・朝食のハムエッグ＆トースト用'
        },
        {
          id: 'gyomu_udon',
          name: 'マルちゃん カレーうどん（5食パック）',
          mode: 'pack',
          perPersonPacks: 0.25,
          packLabel: '袋（5食入）',
          unitPriceYen: 386,
          isFlyerPrice: true,
          reusableRatio: 0.6,
          note: '税込386円・木曜の昼食＆非常用（1人なら複数週分）'
        },
        {
          id: 'gyomu_frozen',
          name: '冷凍ブロッコリー・冷凍ほうれん草・むきあさり',
          mode: 'pack',
          perPersonPacks: 0.5,
          packLabel: 'セット（各1袋）',
          unitPriceYen: 680,
          isFlyerPrice: false,
          reusableRatio: 0.45,
          note: '寮自炊の時短＆鉄＋ビタミンC補給の常備セット'
        }
      ]
    },
    {
      id: 'group_sundi_kansai',
      storeName: '③ 週末：サンディ＆関西スーパー 高石駅前店',
      timingHint: '12/5(土)関スーSポイント8倍＋サンディ常時特価',
      items: [
        {
          id: 'sundi_natto_tofu',
          name: '納豆（3P）×2・豆腐（3P）・厚揚げ',
          mode: 'linear',
          perPersonQty: 1,
          unit: 'セット',
          unitPriceYen: 320,
          isFlyerPrice: false,
          note: 'サンディ最安枠・たんぱく質＆鉄・カルシウム源'
        },
        {
          id: 'sundi_banana_bread',
          name: 'バナナ・食パン/ロールパン・100%オレンジジュース1L',
          mode: 'linear',
          perPersonQty: 1,
          unit: 'セット',
          unitPriceYen: 490,
          isFlyerPrice: false,
          note: 'サンディ補食セット・鉄吸収を助けるビタミンCも確保'
        },
        {
          id: 'kansai_yakisoba',
          name: 'マルちゃん焼そば（3食入）＆ツナ缶・しらす',
          mode: 'pack',
          perPersonPacks: 0.6,
          packLabel: 'セット',
          unitPriceYen: 360,
          isFlyerPrice: false,
          note: '関西スーパー総力セール・日曜昼＆月曜朝昼に使用'
        }
      ]
    },
    {
      id: 'group_konomiya',
      storeName: '④ 月曜（12/7）：コノミヤ アプラ高石店',
      timingHint: '毎週月曜 10％引きデー（9:00〜21:00）',
      items: [
        {
          id: 'konomiya_egg',
          name: '卵（10個入パック）',
          mode: 'linear',
          perPersonQty: 1,
          unit: 'パック',
          unitPriceYen: 235,
          isFlyerPrice: false,
          note: '月曜10％引き目安・毎日の朝・昼・丼で大活躍'
        },
        {
          id: 'konomiya_pork',
          name: '豚肩ロース・豚ひき肉・豚こま',
          mode: 'weight_g',
          perPersonG: 450,
          unitPricePer100g: 118,
          isFlyerPrice: false,
          note: '月曜10％引き目安・ビタミンB1で疲労回復（火・金の主菜＆豚汁）'
        },
        {
          id: 'konomiya_beef',
          name: '牛赤身切り落とし（鉄強化用）',
          mode: 'weight_g',
          perPersonG: 150,
          unitPricePer100g: 230,
          isFlyerPrice: false,
          note: '月曜10％引き目安・水曜ポイント練習の夕食に'
        },
        {
          id: 'konomiya_mikan',
          name: 'みかん（またはキウイ）',
          mode: 'pack',
          perPersonPacks: 0.6,
          packLabel: '袋',
          unitPriceYen: 340,
          isFlyerPrice: false,
          note: '月曜10％引き目安・食後のビタミンC補給に'
        }
      ]
    }
  ];

  function clampServings(servings) {
    const num = Number(servings);
    if (!Number.isFinite(num)) return 1;
    return Math.max(1, Math.min(20, Math.round(num)));
  }

  function formatWeight(totalGrams) {
    if (totalGrams >= 1000) {
      const kg = Math.round((totalGrams / 1000) * 10) / 10;
      return `${kg}kg`;
    }
    return `${Math.round(totalGrams)}g`;
  }

  /**
   * 1アイテムを人数に応じてスケーリングする
   */
  function scaleShoppingItem(item, servings) {
    const n = clampServings(servings);
    let quantityLabel = '';
    let purchaseYen = 0;
    let effectiveYen = 0;

    if (item.mode === 'weight_g') {
      const totalG = item.perPersonG * n;
      quantityLabel = formatWeight(totalG);
      purchaseYen = Math.round((totalG / 100) * item.unitPricePer100g);
      effectiveYen = purchaseYen;
    } else if (item.mode === 'pack') {
      const rawPacks = item.perPersonPacks * n;
      const packs = Math.max(1, Math.ceil(rawPacks));
      quantityLabel = `${packs}${item.packLabel}`;
      purchaseYen = Math.round(packs * item.unitPriceYen);
      // 1パックで複数週もつ常備品は消費割合で実質コストも算出
      const consumedFraction = Math.min(1, rawPacks / packs);
      effectiveYen = Math.round(purchaseYen * Math.max(consumedFraction, 1 - (item.reusableRatio || 0)));
    } else {
      const qty = Math.round(item.perPersonQty * n * 10) / 10;
      quantityLabel = `${qty}${item.unit}`;
      purchaseYen = Math.round(qty * item.unitPriceYen);
      effectiveYen = purchaseYen;
    }

    return {
      id: item.id,
      name: item.name,
      quantityLabel,
      purchaseYen,
      effectiveYen,
      isFlyerPrice: Boolean(item.isFlyerPrice),
      note: item.note
    };
  }

  /**
   * 人数に応じた1週間分の買い物リストとコスト概算を返す
   */
  function buildWeeklyShoppingPlan(servings) {
    const n = clampServings(servings);
    let totalPurchaseYen = 0;
    let totalEffectiveYen = 0;

    const groups = SHOPPING_GROUPS.map((group) => {
      const items = group.items.map((item) => scaleShoppingItem(item, n));
      const subtotalPurchaseYen = items.reduce((sum, i) => sum + i.purchaseYen, 0);
      const subtotalEffectiveYen = items.reduce((sum, i) => sum + i.effectiveYen, 0);
      totalPurchaseYen += subtotalPurchaseYen;
      totalEffectiveYen += subtotalEffectiveYen;

      return {
        id: group.id,
        storeName: group.storeName,
        timingHint: group.timingHint,
        items,
        subtotalPurchaseYen,
        subtotalEffectiveYen
      };
    });

    const riceKg = Math.round(WEEKLY_META.riceKgPerPersonWeek * n * 10) / 10;
    const riceYen = Math.round(WEEKLY_META.riceYenPerPersonWeek * n);
    const perPersonPerDayYen = Math.round(totalEffectiveYen / n / 7);
    const perPersonPerDayWithRiceYen = Math.round((totalEffectiveYen + riceYen) / n / 7);

    return {
      servings: n,
      meta: WEEKLY_META,
      stores: STORE_HIGHLIGHTS,
      days: WEEKLY_DAYS,
      ironBoostNotes: IRON_BOOST_NOTES,
      groups,
      summary: {
        totalPurchaseYen,
        totalEffectiveYen,
        perPersonPerDayYen,
        perPersonPerDayWithRiceYen,
        riceKg,
        riceYen
      }
    };
  }

  const exported = {
    WEEKLY_META,
    STORE_HIGHLIGHTS,
    WEEKLY_DAYS,
    IRON_BOOST_NOTES,
    SHOPPING_GROUPS,
    clampServings,
    scaleShoppingItem,
    buildWeeklyShoppingPlan
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.NutritionApp = root.NutritionApp || {};
    root.NutritionApp.WeeklyPlan = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
