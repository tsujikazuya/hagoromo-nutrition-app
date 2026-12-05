/**
 * 駅周辺スーパー（高石駅周辺／JR三国ヶ丘駅周辺／和泉中央駅周辺）
 * 最新WEBチラシ連動 コスパ1週間献立（夕食→翌日お弁当リレー設計）＆人数可変 買い物リスト
 * - ももこ(H001)選択時は「JR三国ヶ丘駅周辺」、ひとみ(H003)選択時は「和泉中央駅周辺」、他選手は「高石駅周辺」を自動表示
 * - すべての夕食主菜を「1.5倍作って翌日のお弁当へ取り分け」できる安全・時短メニューで構成
 * - 人数（1〜20人）に応じて食材量と概算予算を自動スケーリング
 * - 体重を減らす方向の表現は一切含まない
 */
(function (root) {
  'use strict';

  const BENTO_RELAY_TIPS = [
    '夕食の主菜を「1.5倍量」で作り、食べる前に清潔な保存容器へ翌日のお弁当分を取り分けて冷蔵しておくと、翌朝は詰めるだけ3分で完成します。',
    '翌朝は電子レンジで中心までしっかり再加熱し、粗熱が取れてからフタを閉めると安全です（生もののマグロ等は夕食で食べ切りにします）。',
    '冷凍ブロッコリー・ゆで卵・ミニトマトをすき間に詰めると、ビタミンCとたんぱく質・彩りが一気に整います。'
  ];

  const IRON_BOOST_NOTES = [
    '月経中・貧血サインがある日は、夕食の味噌汁やスープに「むきあさり／あさり水煮」を大さじ2（1食＋約30円）足すだけで手軽に鉄を底上げできます。',
    'お弁当のデザートにみかんや100%オレンジジュースを添えると、おかず（牛赤身・豚肉・小松菜・厚揚げ）の鉄吸収がぐっと高まります。',
    '食事中〜食後30分は濃い緑茶・コーヒーを控えめにして、水・麦茶・果汁にしましょう。'
  ];

  const AREA_PLANS = {
    takaishi: {
      key: 'takaishi',
      label: '高石駅周辺',
      leadCopy:
        '高石駅周辺5店舗（ライフ・業務スーパー・コノミヤ・関西スーパー・サンディ）の最新チラシを活用した、夕食→翌日お弁当リレー1週間メニューです。',
      meta: {
        periodLabel: '2026年12月5日(土)〜12月11日(金)',
        areaLabel: '高石駅周辺 5店舗（ライフ・業務スーパー・コノミヤ・関西スーパー・サンディ）',
        updatedLabel: '夕食→翌日お弁当リレー対応',
        riceKgPerPersonWeek: 2.0,
        riceYenPerPersonWeek: 1450,
        disclaimer:
          '※「チラシ特価」以外は高石駅周辺の一般的な店頭相場による概算です。実際の価格・在庫は当日各店舗でご確認ください。'
      },
      stores: [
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
            '丸大ロースハム4P 税込192円（お弁当＆朝食の万能おかず）',
            '冷凍ブロッコリー・冷凍ほうれん草・むきあさりで時短＆鉄補給'
          ]
        },
        {
          id: 'konomiya',
          name: 'コノミヤ アプラ高石店',
          hours: '9:00〜21:00',
          badge: '毎週月曜 10％引き',
          deals: [
            '12/7(月)の月曜10％引きで週後半のお弁当兼用肉（豚・牛赤身）・卵・みかんを補充',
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
            '22時まで営業なので夕練帰りの鮮魚・補食・しらす補充に便利'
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
      ],
      days: [
        {
          key: 'sat',
          dayLabel: '土',
          dateLabel: '12/5(土)',
          loadLabel: 'ポイント練習（高）',
          loadLevel: '高い',
          breakfast: 'ごはん、納豆＋卵、小松菜の味噌汁、北海道3.8牛乳(ライフ)＋ビヒダスヨーグルト(業スー)',
          lunch: '【初日スピード弁当】鮭おにぎり2個、ロースハム(業スー)卵焼き、冷凍ブロッコリー、みかん',
          snack: '練習前：生丸餅(ライフ)焼き餅2個 ／ 練習後：おにぎり＋牛乳',
          dinner: '鶏もも(ライフ98円/100g)とキャベツ・パプリカの甘辛照り焼き（1.5倍量）、ごはん大盛り、豆腐とわかめの味噌汁、いちご(ライフ)',
          bentoPrep: '鶏の甘辛照り焼き＆野菜を1人分取り分け → 日曜のお弁当メインに！',
          dealTag: 'ライフ大創業祭の鶏もも・牛乳・餅を活用'
        },
        {
          key: 'sun',
          dayLabel: '日',
          dateLabel: '12/6(日)',
          loadLabel: '距離走（高）',
          loadLevel: '高い',
          breakfast: 'ハムチーズトースト、コーンスープ、バナナ、牛乳',
          lunch: '【土曜夕からリレー】鶏もも甘辛照り焼きのっけ弁当、ゆで卵、ブロッコリー、みかん',
          snack: '練習前：おにぎり＋バナナ ／ 練習後：ビヒダスヨーグルト＋100%オレンジジュース',
          dinner: '豚こま・大根・厚揚げの甘辛照り煮（1.5倍量・汁気少なめ）、マグロ赤身(ライフ)漬け小鉢、ごはん大盛り、みかん',
          bentoPrep: '豚・大根・厚揚げの照り煮を汁気を切って取り分け → 月曜のお弁当メインに！（※マグロは夕食で食べ切り）',
          dealTag: '生ものは夕食限定＋照り煮を翌日お弁当へリレー'
        },
        {
          key: 'mon',
          dayLabel: '月',
          dateLabel: '12/7(月)',
          loadLabel: '休養・軽め（軽）',
          loadLevel: '軽い',
          breakfast: 'ごはん、納豆＋しらす、冷凍ほうれん草と卵のスープ、ビヒダスヨーグルト',
          lunch: '【日曜夕からリレー】豚・大根・厚揚げの照り煮弁当、ロースハム卵焼き、冷凍ほうれん草胡麻和え、牛乳',
          snack: '補食：バナナ＋ロールパン（または焼き餅）',
          dinner: '豚肩ロース(コノミヤ10%OFF)と玉ねぎの生姜焼き（1.5倍量）、ごはん、小松菜と豆腐の味噌汁、いちご',
          bentoPrep: '豚の生姜焼きを1人分取り分け → 火曜のお弁当メインに！',
          dealTag: 'コノミヤ月曜10％引きで週後半のお弁当兼用肉を補充'
        },
        {
          key: 'tue',
          dayLabel: '火',
          dateLabel: '12/8(火)',
          loadLabel: '通常ジョグ（普）',
          loadLevel: '普通',
          breakfast: '生丸餅2個入りの具だくさん味噌汁、卵かけごはん、100%オレンジジュース',
          lunch: '【月曜夕からリレー】豚の生姜焼き弁当、冷凍ブロッコリー、ミニトマト、みかん',
          snack: '練習前：焼き餅（きなこor醤油） ／ 練習後：おにぎり＋牛乳',
          dinner: '豚ひき肉(コノミヤ10%OFF)とニラの甘辛そぼろ＆炒り卵（1.5倍量）、ごはん、あさり(業スー)と小松菜の味噌汁、みかん',
          bentoPrep: '豚ニラそぼろ＋炒り卵を取り分け → 水曜の二色そぼろ弁当に！',
          dealTag: '冷めてもおいしい豚ニラそぼろ＋あさり汁で鉄補給'
        },
        {
          key: 'wed',
          dayLabel: '水',
          dateLabel: '12/9(水)',
          loadLabel: 'ポイント練習（高）',
          loadLevel: '高い',
          breakfast: 'ごはん大盛り、納豆＋ハムエッグ、わかめスープ、ビヒダスヨーグルト＋バナナ',
          lunch: '【火曜夕からリレー】豚ニラ＆炒り卵の二色そぼろ弁当、冷凍ブロッコリー、牛乳',
          snack: '練習前：おにぎり2個＋バナナ ／ 練習後：ツナおにぎり＋100%オレンジジュース',
          dinner: '牛赤身(コノミヤ10%OFF)と冷凍ブロッコリー・玉ねぎの焼肉炒め（1.5倍量）、ごはん大盛り、豆腐と卵の中華スープ、みかん',
          bentoPrep: '牛赤身とブロッコリーの焼肉炒めを汁気を切って取り分け → 木曜の鉄強化弁当に！',
          dealTag: '高負荷の日は牛赤身×ブロッコリーで鉄＆筋修復'
        },
        {
          key: 'thu',
          dayLabel: '木',
          dateLabel: '12/10(木)',
          loadLabel: '通常ジョグ（普）',
          loadLevel: '普通',
          breakfast: 'ハムチーズトースト、牛乳、ビヒダスヨーグルト＋はちみつバナナ',
          lunch: '【水曜夕からリレー】牛赤身＆ブロッコリー焼肉弁当、ロースハム卵焼き、100%オレンジジュース',
          snack: '練習前：ロールパンor焼き餅 ／ 練習後：おにぎり＋牛乳',
          dinner: '鮭(ライフ/関スー)のバター醤油焼き＆さつまいも・キャベツの甘辛炒め（1.5倍量）、ごはん、あさりと小松菜の味噌汁、みかん',
          bentoPrep: 'しっかり焼いた鮭とさつまいも甘辛炒めを取り分け → 金曜の鮭＆さつまいも弁当に！',
          dealTag: '焼き鮭＋さつまいもは冷めてもおいしくお弁当向き'
        },
        {
          key: 'fri',
          dayLabel: '金',
          dateLabel: '12/11(金)',
          loadLabel: '調整（軽〜普）',
          loadLevel: '普通',
          breakfast: '釜玉納豆ごはん、冷凍ほうれん草スープ、牛乳＋バナナ',
          lunch: '【木曜夕からリレー】焼き鮭＆さつまいも甘辛炒め弁当、冷凍ブロッコリー、ゆで卵、100%オレンジジュース',
          snack: '練習前：焼き餅orバナナ ／ 練習後：ビヒダスヨーグルト＋おにぎり',
          dinner: '鶏もも(ライフ・下味冷凍)と白菜・しめじのオイスター味噌炒め（1.5倍量）、ごはん、豆腐と卵のスープ、みかん',
          bentoPrep: '鶏と白菜のオイスター味噌炒めを取り分け → 翌土曜のお弁当メインにリレー！',
          dealTag: '下味冷凍の鶏ももと余り野菜を使い切り＆翌週へリレー'
        }
      ],
      groups: [
        {
          id: 'group_life',
          storeName: '① 土日（12/5〜6）：ライフ 高石店',
          timingHint: '65周年大創業祭（9:00〜21:00）',
          items: [
            {
              id: 'life_chicken',
              name: '国内産 若どりもも肉',
              mode: 'weight_g',
              perPersonG: 700,
              unitPricePer100g: 105,
              isFlyerPrice: true,
              note: '税込105円/100g・土曜夕(＋日弁当)と金曜夕(下味冷凍→翌土弁当)に活用'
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
              note: '税込645円・練習前の焼き餅や朝食味噌汁に（1人なら翌週も使える）'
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
              name: '鮭切身（3切）＆マグロ赤身（100g）',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 680,
              isFlyerPrice: false,
              note: '土曜おにぎり・日曜夕マグロ漬け・木曜夕焼き鮭(＋金曜弁当)用'
            },
            {
              id: 'life_veggies',
              name: '生鮮野菜セット（キャベツ・白菜・小松菜・ニラ・大根・さつまいも・ミニトマト等）',
              mode: 'linear',
              perPersonQty: 1,
              unit: '人分まとめ',
              unitPriceYen: 820,
              isFlyerPrice: false,
              note: '夕食＆お弁当の彩り兼用（1人なら半玉・カット野菜、複数人なら丸ごと購入がお得）'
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
              perPersonPacks: 0.9,
              packLabel: '束（4P）',
              unitPriceYen: 192,
              isFlyerPrice: true,
              note: '税込192円・朝食＆お弁当のハム卵焼きに大活躍'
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
              note: 'お弁当のすき間ビタミンC補給＆味噌汁の鉄ブースト用常備セット'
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
              unitPriceYen: 340,
              isFlyerPrice: false,
              note: 'サンディ最安枠・日曜夕(＋月曜弁当)の厚揚げ照り煮＆毎日のおかずに'
            },
            {
              id: 'sundi_banana_bread',
              name: 'バナナ・食パン/ロールパン・100%オレンジジュース1L',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 490,
              isFlyerPrice: false,
              note: 'サンディ補食セット・お弁当に添える100%果汁で鉄吸収アップ'
            },
            {
              id: 'kansai_pantry',
              name: 'ツナ缶（3P）＆しらす・乾燥わかめ',
              mode: 'pack',
              perPersonPacks: 0.5,
              packLabel: 'セット',
              unitPriceYen: 380,
              isFlyerPrice: false,
              reusableRatio: 0.4,
              note: '関西スーパー総力セール・補食おにぎり＆朝ごはんの鉄・カルシウム源'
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
              mode: 'pack',
              perPersonPacks: 1.3,
              packLabel: 'パック',
              unitPriceYen: 235,
              isFlyerPrice: false,
              note: '月曜10％引き目安・お弁当のゆで卵・卵焼き・炒り卵＆朝食にたっぷり使用'
            },
            {
              id: 'konomiya_pork',
              name: '豚肩ロース・豚ひき肉・豚こま',
              mode: 'weight_g',
              perPersonG: 600,
              unitPricePer100g: 118,
              isFlyerPrice: false,
              note: '月曜10％引き目安・日/月/火の夕食＆翌昼お弁当（照り煮・生姜焼き・そぼろ）に'
            },
            {
              id: 'konomiya_beef',
              name: '牛赤身切り落とし（鉄強化用）',
              mode: 'weight_g',
              perPersonG: 220,
              unitPricePer100g: 230,
              isFlyerPrice: false,
              note: '月曜10％引き目安・水曜夕＋木曜お弁当の牛赤身焼肉炒め用'
            },
            {
              id: 'konomiya_mikan',
              name: 'みかん（またはキウイ）',
              mode: 'pack',
              perPersonPacks: 0.7,
              packLabel: '袋',
              unitPriceYen: 340,
              isFlyerPrice: false,
              note: '月曜10％引き目安・お弁当デザート＆夕食後のビタミンC補給に'
            }
          ]
        }
      ]
    },

    mikunigaoka: {
      key: 'mikunigaoka',
      label: 'JR三国ヶ丘駅周辺',
      leadCopy:
        'JR三国ヶ丘駅周辺（ライフ百舌鳥店・ロピア堺三国ヶ丘店・サンプラザ向陵西/東店・ココカラファイン/サンディ）の最新チラシを活用した、夕食→翌日お弁当リレー1週間メニューです。',
      meta: {
        periodLabel: '2026年12月5日(土)〜12月11日(金)',
        areaLabel: 'JR三国ヶ丘駅周辺（ライフ百舌鳥・ロピア堺三国ヶ丘・サンプラザ・ココカラ/サンディ）',
        updatedLabel: 'ももこ最寄り・お弁当リレー対応',
        riceKgPerPersonWeek: 2.0,
        riceYenPerPersonWeek: 1450,
        disclaimer:
          '※「チラシ特価」以外はJR三国ヶ丘駅周辺の一般的な店頭相場による概算です。ロピアは現金払い中心のためご注意ください。'
      },
      stores: [
        {
          id: 'life_mozu',
          name: 'ライフ 百舌鳥店',
          hours: '9:00〜22:00（駅徒歩約7分）',
          badge: '12/5〜8 65周年大創業祭',
          deals: [
            '若どりもも肉 税込105円/100g・北海道3.8牛乳 税込213円',
            '生丸餅1kg 税込645円・いちご 税込645円',
            '22時まで営業＆12/5〜8大創業祭で鮭・マグロ・冬野菜もお買い得'
          ]
        },
        {
          id: 'lopia_mikuni',
          name: 'ロピア 堺三国ヶ丘店',
          hours: '10:00〜20:00（駅徒歩約4分）',
          badge: '精肉・大容量コスパ最強',
          deals: [
            'JR三国ヶ丘から徒歩約300m！精肉店発祥で豚・牛赤身・鶏の単価が抜群に安い',
            '週末に肉・ハム・冷凍野菜をまとめ買い→小分け冷凍で1週間のお弁当リレーが最安に（現金払い中心）'
          ]
        },
        {
          id: 'sunplaza_mikuni',
          name: 'サンプラザ 三国ヶ丘向陵西店／東店',
          hours: '9:00〜22:00',
          badge: '12/5〜11最新チラシ＆少量パック充実',
          deals: [
            '22時まで営業で夕練帰りにも寄りやすく、1人分の生鮮・卵・豆腐・納豆・果物が買いやすい'
          ]
        },
        {
          id: 'cocokara_sundi',
          name: 'ココカラファイン 三国ヶ丘店／サンディ 堺長曽根店',
          hours: '9:00〜21:00／10:00〜19:30',
          badge: '補食＆乳製品・果汁の節約枠',
          deals: [
            '駅前のココカラファインや自転車圏のサンディで、ヨーグルト・100%オレンジジュース・バナナ・パンを安く調達'
          ]
        }
      ],
      days: [
        {
          key: 'sat',
          dayLabel: '土',
          dateLabel: '12/5(土)',
          loadLabel: 'ポイント練習（高）',
          loadLevel: '高い',
          breakfast: 'ごはん、納豆＋卵、小松菜の味噌汁、北海道3.8牛乳(ライフ百舌鳥)＋プレーンヨーグルト',
          lunch: '【初日スピード弁当】鮭おにぎり2個、ロースハム(ロピア)卵焼き、ブロッコリー、みかん',
          snack: '練習前：生丸餅(ライフ百舌鳥)焼き餅2個 ／ 練習後：おにぎり＋牛乳',
          dinner: '鶏もも(ライフ百舌鳥98円/100g)とキャベツ・パプリカの甘辛照り焼き（1.5倍量）、ごはん大盛り、豆腐とわかめの味噌汁、いちご(ライフ百舌鳥)',
          bentoPrep: '鶏の甘辛照り焼き＆野菜を1人分取り分け → 日曜のお弁当メインに！',
          dealTag: 'ライフ百舌鳥の大創業祭（鶏もも・牛乳・餅）を活用'
        },
        {
          key: 'sun',
          dayLabel: '日',
          dateLabel: '12/6(日)',
          loadLabel: '距離走（高）',
          loadLevel: '高い',
          breakfast: 'ハムチーズトースト、コーンスープ、バナナ、牛乳',
          lunch: '【土曜夕からリレー】鶏もも甘辛照り焼きのっけ弁当、ゆで卵、ブロッコリー、みかん',
          snack: '練習前：おにぎり＋バナナ ／ 練習後：ヨーグルト＋100%オレンジジュース',
          dinner: '豚こま(ロピア)・大根・厚揚げの甘辛照り煮（1.5倍量・汁気少なめ）、マグロ赤身(ライフ百舌鳥)漬け小鉢、ごはん大盛り、みかん',
          bentoPrep: '豚・大根・厚揚げの照り煮を汁気を切って取り分け → 月曜のお弁当メインに！（※マグロは夕食で食べ切り）',
          dealTag: 'ロピアのお得な豚肉を小分け冷凍＆照り煮で弁当リレー'
        },
        {
          key: 'mon',
          dayLabel: '月',
          dateLabel: '12/7(月)',
          loadLabel: '休養・軽め（軽）',
          loadLevel: '軽い',
          breakfast: 'ごはん、納豆＋しらす(サンプラザ)、冷凍ほうれん草と卵のスープ、ヨーグルト',
          lunch: '【日曜夕からリレー】豚・大根・厚揚げの照り煮弁当、ロースハム卵焼き、ほうれん草胡麻和え、牛乳',
          snack: '補食：バナナ＋ロールパン（または焼き餅）',
          dinner: '豚肩ロース(ロピア)と玉ねぎの生姜焼き（1.5倍量）、ごはん、小松菜と豆腐の味噌汁、いちご',
          bentoPrep: '豚の生姜焼きを1人分取り分け → 火曜のお弁当メインに！',
          dealTag: 'ロピアの豚肩ロースでコスパ良くビタミンB1＆疲労回復'
        },
        {
          key: 'tue',
          dayLabel: '火',
          dateLabel: '12/8(火)',
          loadLabel: '通常ジョグ（普）',
          loadLevel: '普通',
          breakfast: '生丸餅2個入りの具だくさん味噌汁、卵かけごはん、100%オレンジジュース',
          lunch: '【月曜夕からリレー】豚の生姜焼き弁当、ブロッコリー、ミニトマト、みかん',
          snack: '練習前：焼き餅（きなこor醤油） ／ 練習後：おにぎり＋牛乳',
          dinner: '豚ひき肉(ロピア)とニラの甘辛そぼろ＆炒り卵（1.5倍量）、ごはん、あさり水煮と小松菜の味噌汁、みかん',
          bentoPrep: '豚ニラそぼろ＋炒り卵を取り分け → 水曜の二色そぼろ弁当に！',
          dealTag: 'ロピア豚ひき肉で冷めてもおいしい二色そぼろ弁当へ'
        },
        {
          key: 'wed',
          dayLabel: '水',
          dateLabel: '12/9(水)',
          loadLabel: 'ポイント練習（高）',
          loadLevel: '高い',
          breakfast: 'ごはん大盛り、納豆＋ハムエッグ、わかめスープ、ヨーグルト＋バナナ',
          lunch: '【火曜夕からリレー】豚ニラ＆炒り卵の二色そぼろ弁当、ブロッコリー、牛乳',
          snack: '練習前：おにぎり2個＋バナナ ／ 練習後：ツナおにぎり＋100%オレンジジュース',
          dinner: '牛赤身(ロピア)とブロッコリー・玉ねぎの焼肉炒め（1.5倍量）、ごはん大盛り、豆腐と卵の中華スープ、みかん',
          bentoPrep: '牛赤身とブロッコリーの焼肉炒めを汁気を切って取り分け → 木曜の鉄強化弁当に！',
          dealTag: '肉のロピアの牛赤身×ブロッコリーで鉄＆筋修復'
        },
        {
          key: 'thu',
          dayLabel: '木',
          dateLabel: '12/10(木)',
          loadLabel: '通常ジョグ（普）',
          loadLevel: '普通',
          breakfast: 'ハムチーズトースト、牛乳、ヨーグルト＋はちみつバナナ',
          lunch: '【水曜夕からリレー】牛赤身＆ブロッコリー焼肉弁当、ロースハム卵焼き、100%オレンジジュース',
          snack: '練習前：ロールパンor焼き餅 ／ 練習後：おにぎり＋牛乳',
          dinner: '鮭(ライフ百舌鳥/サンプラザ)のバター醤油焼き＆さつまいも・キャベツの甘辛炒め（1.5倍量）、ごはん、あさりと小松菜の味噌汁、みかん',
          bentoPrep: 'しっかり焼いた鮭とさつまいも甘辛炒めを取り分け → 金曜の鮭＆さつまいも弁当に！',
          dealTag: 'サンプラザ・ライフは22時営業で木曜の鮮魚補充も安心'
        },
        {
          key: 'fri',
          dayLabel: '金',
          dateLabel: '12/11(金)',
          loadLabel: '調整（軽〜普）',
          loadLevel: '普通',
          breakfast: '釜玉納豆ごはん、ほうれん草スープ、牛乳＋バナナ',
          lunch: '【木曜夕からリレー】焼き鮭＆さつまいも甘辛炒め弁当、ブロッコリー、ゆで卵、100%オレンジジュース',
          snack: '練習前：焼き餅orバナナ ／ 練習後：ヨーグルト＋おにぎり',
          dinner: '鶏もも(ライフ百舌鳥・下味冷凍)と白菜・しめじのオイスター味噌炒め（1.5倍量）、ごはん、豆腐と卵のスープ、みかん',
          bentoPrep: '鶏と白菜のオイスター味噌炒めを取り分け → 翌土曜のお弁当メインにリレー！',
          dealTag: '下味冷凍の鶏ももと余り野菜を使い切り＆翌週へリレー'
        }
      ],
      groups: [
        {
          id: 'mk_group_life',
          storeName: '① 土日（12/5〜6）：ライフ 百舌鳥店',
          timingHint: '駅徒歩約7分・65周年大創業祭（9:00〜22:00）',
          items: [
            {
              id: 'mk_life_chicken',
              name: '国内産 若どりもも肉',
              mode: 'weight_g',
              perPersonG: 700,
              unitPricePer100g: 105,
              isFlyerPrice: true,
              note: '税込105円/100g・土曜夕(＋日弁当)と金曜夕(下味冷凍→翌土弁当)に活用'
            },
            {
              id: 'mk_life_milk',
              name: '北海道3.8牛乳 1000ml',
              mode: 'linear',
              perPersonQty: 2,
              unit: '本',
              unitPriceYen: 213,
              isFlyerPrice: true,
              note: '税込213円・朝と練習後のカルシウム＆たんぱく質に'
            },
            {
              id: 'mk_life_mochi',
              name: 'スマイルライフ 生丸餅（1kg袋）',
              mode: 'pack',
              perPersonPacks: 0.4,
              packLabel: '袋（1kg）',
              unitPriceYen: 645,
              isFlyerPrice: true,
              reusableRatio: 0.5,
              note: '税込645円・練習前の焼き餅や朝食味噌汁に（1人なら翌週も使える）'
            },
            {
              id: 'mk_life_strawberry',
              name: 'いちご（ビタミンC用）',
              mode: 'pack',
              perPersonPacks: 0.7,
              packLabel: 'パック',
              unitPriceYen: 645,
              isFlyerPrice: true,
              note: '税込645円・節約重視ならみかんへ変更もOK'
            },
            {
              id: 'mk_life_fish',
              name: '鮭切身（3切）＆マグロ赤身（100g）',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 680,
              isFlyerPrice: false,
              note: '大創業祭チラシ掲載鮮魚・土曜おにぎり＆日曜夕マグロ＆木曜夕焼き鮭に'
            }
          ]
        },
        {
          id: 'mk_group_lopia',
          storeName: '② 週末まとめ買い：ロピア 堺三国ヶ丘店',
          timingHint: '駅徒歩約4分（10:00〜20:00・※現金払い中心）',
          items: [
            {
              id: 'mk_lopia_pork',
              name: '豚肩ロース・豚ひき肉・豚こま（小分け冷凍）',
              mode: 'weight_g',
              perPersonG: 600,
              unitPricePer100g: 108,
              isFlyerPrice: false,
              note: '肉のロピアの強み！日/月/火の夕食＆翌日お弁当用に小分け冷凍'
            },
            {
              id: 'mk_lopia_beef',
              name: '牛赤身切り落とし（鉄強化用）',
              mode: 'weight_g',
              perPersonG: 220,
              unitPricePer100g: 215,
              isFlyerPrice: false,
              note: '水曜ポイント練習の夕食＋木曜のお弁当（鉄強化焼肉炒め）用'
            },
            {
              id: 'mk_lopia_ham_frozen',
              name: 'ロースハム束＆冷凍ブロッコリー・ほうれん草・あさり水煮',
              mode: 'pack',
              perPersonPacks: 0.6,
              packLabel: 'セット',
              unitPriceYen: 840,
              isFlyerPrice: false,
              reusableRatio: 0.4,
              note: 'お弁当のすき間野菜＆ハム卵焼き・あさり味噌汁の鉄ブースト用'
            },
            {
              id: 'mk_lopia_veggies',
              name: '生鮮野菜セット（キャベツ・白菜・小松菜・ニラ・大根・さつまいも・ミニトマト等）',
              mode: 'linear',
              perPersonQty: 1,
              unit: '人分まとめ',
              unitPriceYen: 760,
              isFlyerPrice: false,
              note: '八百物屋あづま（ロピア青果）でまとめて調達、1人分はサンプラザ併用もOK'
            }
          ]
        },
        {
          id: 'mk_group_sunplaza',
          storeName: '③ 週中・夕練帰り補充：サンプラザ 三国ヶ丘向陵西店／東店',
          timingHint: '9:00〜22:00・12/5〜11最新チラシ実施中',
          items: [
            {
              id: 'mk_sunplaza_egg',
              name: '卵（10個入パック）',
              mode: 'pack',
              perPersonPacks: 1.3,
              packLabel: 'パック',
              unitPriceYen: 248,
              isFlyerPrice: false,
              note: 'お弁当のゆで卵・卵焼き・炒り卵＆朝食にたっぷり使用'
            },
            {
              id: 'mk_sunplaza_tofu',
              name: '納豆（3P）×2・豆腐（3P）・厚揚げ・しらす・ツナ缶',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 540,
              isFlyerPrice: false,
              note: '22時まで営業なので足りない分だけ少量パックで補充しやすい'
            },
            {
              id: 'mk_sunplaza_mikan',
              name: 'みかん（またはキウイ）',
              mode: 'pack',
              perPersonPacks: 0.7,
              packLabel: '袋',
              unitPriceYen: 360,
              isFlyerPrice: false,
              note: 'お弁当デザート＆夕食後のビタミンC補給に'
            }
          ]
        },
        {
          id: 'mk_group_cocokara',
          storeName: '④ 補食＆日配：ココカラファイン 三国ヶ丘／サンディ 堺長曽根',
          timingHint: '9:00〜21:00（駅前）／10:00〜19:30（自転車圏）',
          items: [
            {
              id: 'mk_daily_yogurt',
              name: 'プレーンヨーグルト 400g',
              mode: 'linear',
              perPersonQty: 2,
              unit: '個',
              unitPriceYen: 168,
              isFlyerPrice: false,
              note: '毎朝＆練習後のカルシウム・たんぱく質補給に'
            },
            {
              id: 'mk_daily_snacks',
              name: 'バナナ・食パン/ロールパン・100%オレンジジュース1L',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 500,
              isFlyerPrice: false,
              note: '練習前後の補食＆お弁当に添える100%果汁（鉄吸収アップ）'
            }
          ]
        }
      ]
    },

    izumichuo: {
      key: 'izumichuo',
      label: '和泉中央駅周辺',
      leadCopy:
        '南海泉北線・和泉中央駅周辺（イズミヤ和泉中央・コープ和泉中央・業務スーパー和泉のぞみ野・万代和泉中央・ディオ和泉／ロピア）の最新チラシを活用した、夕食→翌日お弁当リレー1週間メニューです。',
      meta: {
        periodLabel: '2026年12月5日(土)〜12月11日(金)',
        areaLabel: '和泉中央駅周辺（イズミヤ・コープ・業務スーパー・万代・ディオ／ロピア）',
        updatedLabel: 'ひとみ最寄り・お弁当リレー対応',
        riceKgPerPersonWeek: 2.0,
        riceYenPerPersonWeek: 1450,
        disclaimer:
          '※「チラシ特価」以外は和泉中央駅周辺の一般的な店頭相場による概算です。実際の価格・在庫は当日各店舗でご確認ください（ロピアは現金払い中心）。'
      },
      stores: [
        {
          id: 'izumiya_izumi',
          name: 'イズミヤ 和泉中央店（エコール・いずみ）／青果にしだ',
          hours: '10:00〜20:00（駅徒歩約2〜3分）',
          badge: '12/5号 大感謝祭・駅すぐ',
          deals: [
            '12/5(土)チラシ特価：国産若どりもも肉 税込107円/100g・ブルガリアヨーグルト400g 税込151円',
            'ほうれん草 税込151円・ブロッコリー 税込172円・本仕込食パン 税込151円・甘熟王バナナ 税込248円',
            '12/5(土)国産牛肉30％引＆併設「青果にしだ」の当日特価も活用しやすい'
          ]
        },
        {
          id: 'coop_izumi',
          name: 'いずみ市民生協 コープ和泉中央店',
          hours: '9:30〜22:00（駅徒歩約2分）',
          badge: '駅すぐ＆22時営業・少量補充',
          deals: [
            '駅から約145m＆22時まで営業なので夕練帰りでも寄りやすい',
            '1人分の鮮魚（鮭・マグロ・しらす）・牛乳・卵・豆腐・果物の補充に便利'
          ]
        },
        {
          id: 'gyomu_nozomino',
          name: '業務スーパー 和泉のぞみ野店',
          hours: '9:00〜20:00（駅約760m・自転車3分）',
          badge: '12月歳末セール＆冷凍常備',
          deals: [
            'ビヒダスヨーグルト400g 税込159円・丸大ロースハム4P束 税込192円',
            '冷凍ブロッコリー・冷凍ほうれん草・むきあさりで時短＆鉄補給を常備'
          ]
        },
        {
          id: 'mandai_dio_izumi',
          name: '万代 和泉中央店 ＆ ディオ（DIO）和泉店',
          hours: '万代9:00〜22:00／ディオ24時間（駅約800m）',
          badge: '週末目玉市＆24h超激安枠',
          deals: [
            '万代：12/4〜7週末目玉市＆12月度の得だ値50！＆12/8(火)火曜おすすめで豚肉・鮮魚・冬野菜が安い',
            'ディオ：万代から約200mの24時間営業ディスカウント！納豆・豆腐・100%果汁・パン・補食が最安級'
          ]
        },
        {
          id: 'okuwa_lopia_izumi',
          name: 'オークワ 和泉中央店 ／ ロピア 和泉中央ビバモール店',
          hours: 'オークワ9:00〜23:00／ロピア10:00〜20:00',
          badge: '23時営業＆週末精肉まとめ買い',
          deals: [
            'オークワは23時まで営業（12/4〜10チラシ実施中）で遅い時間の買い足しに安心',
            '自転車・車がある週末はビバモールのロピア（12/1〜7チラシ・現金中心）＋産直よってってで精肉＆野菜まとめ買いも◎'
          ]
        }
      ],
      days: [
        {
          key: 'sat',
          dayLabel: '土',
          dateLabel: '12/5(土)',
          loadLabel: 'ポイント練習（高）',
          loadLevel: '高い',
          breakfast: 'ごはん、納豆＋卵、ほうれん草(イズミヤ)の味噌汁、牛乳＋ブルガリアヨーグルト(イズミヤ)',
          lunch: '【初日スピード弁当】鮭おにぎり2個、ロースハム(業スー)卵焼き、ブロッコリー(イズミヤ)、みかん',
          snack: '練習前：焼き餅2個orバナナ(イズミヤ) ／ 練習後：おにぎり＋牛乳',
          dinner: '国産若どりもも肉(イズミヤ107円/100g)とキャベツ・ブロッコリーの甘辛照り焼き（1.5倍量）、ごはん大盛り、豆腐とわかめの味噌汁、みかん',
          bentoPrep: '鶏の甘辛照り焼き＆野菜を1人分取り分け → 日曜のお弁当メインに！',
          dealTag: 'イズミヤ12/5大感謝祭の鶏もも・ブロッコリー・ヨーグルトを活用'
        },
        {
          key: 'sun',
          dayLabel: '日',
          dateLabel: '12/6(日)',
          loadLabel: '距離走（高）',
          loadLevel: '高い',
          breakfast: '本仕込食パン(イズミヤ)のハムチーズトースト、コーンスープ、甘熟王バナナ(イズミヤ)、牛乳',
          lunch: '【土曜夕からリレー】鶏もも甘辛照り焼きのっけ弁当、ゆで卵、ブロッコリー、みかん',
          snack: '練習前：おにぎり＋バナナ ／ 練習後：ヨーグルト＋100%オレンジジュース(ディオ)',
          dinner: '豚こま(万代週末目玉市)・大根・厚揚げの甘辛照り煮（1.5倍量・汁気少なめ）、マグロ赤身(コープ)漬け小鉢、ごはん大盛り、みかん',
          bentoPrep: '豚・大根・厚揚げの照り煮を汁気を切って取り分け → 月曜のお弁当メインに！（※マグロは夕食で食べ切り）',
          dealTag: '万代週末目玉市の豚肉＋駅近コープのマグロで距離走後リカバリー'
        },
        {
          key: 'mon',
          dayLabel: '月',
          dateLabel: '12/7(月)',
          loadLabel: '休養・軽め（軽）',
          loadLevel: '軽い',
          breakfast: 'ごはん、納豆＋しらす(コープ)、ほうれん草と卵のスープ、ビヒダスヨーグルト(業スー)',
          lunch: '【日曜夕からリレー】豚・大根・厚揚げの照り煮弁当、ロースハム卵焼き、ほうれん草胡麻和え、牛乳',
          snack: '補食：甘熟王バナナ＋本仕込トースト（または焼き餅）',
          dinner: '豚肩ロース(万代)と玉ねぎの生姜焼き（1.5倍量）、ごはん、小松菜と豆腐の味噌汁、みかん',
          bentoPrep: '豚の生姜焼きを1人分取り分け → 火曜のお弁当メインに！',
          dealTag: '万代・ディオで揃えた豚肉と豆腐でコスパ良く疲労回復'
        },
        {
          key: 'tue',
          dayLabel: '火',
          dateLabel: '12/8(火)',
          loadLabel: '通常ジョグ（普）',
          loadLevel: '普通',
          breakfast: '焼き餅2個入りの具だくさん味噌汁、卵かけごはん、100%オレンジジュース(ディオ)',
          lunch: '【月曜夕からリレー】豚の生姜焼き弁当、冷凍ブロッコリー(業スー)、ミニトマト、みかん',
          snack: '練習前：焼き餅（きなこor醤油） ／ 練習後：おにぎり＋牛乳',
          dinner: '豚ひき肉(万代火曜おすすめ)とニラの甘辛そぼろ＆炒り卵（1.5倍量）、ごはん、むきあさり(業スー)と小松菜の味噌汁、みかん',
          bentoPrep: '豚ニラそぼろ＋炒り卵を取り分け → 水曜の二色そぼろ弁当に！',
          dealTag: '万代12/8(火)火曜おすすめ＋業スーあさりで鉄補給'
        },
        {
          key: 'wed',
          dayLabel: '水',
          dateLabel: '12/9(水)',
          loadLabel: 'ポイント練習（高）',
          loadLevel: '高い',
          breakfast: 'ごはん大盛り、納豆＋ハムエッグ、わかめスープ、ビヒダスヨーグルト＋バナナ',
          lunch: '【火曜夕からリレー】豚ニラ＆炒り卵の二色そぼろ弁当、冷凍ブロッコリー、牛乳',
          snack: '練習前：おにぎり2個＋バナナ ／ 練習後：ツナおにぎり＋100%オレンジジュース',
          dinner: '牛赤身(イズミヤ30%引orロピア/万代・下味冷凍)とブロッコリー・玉ねぎの焼肉炒め（1.5倍量）、ごはん大盛り、豆腐と卵の中華スープ、みかん',
          bentoPrep: '牛赤身とブロッコリーの焼肉炒めを汁気を切って取り分け → 木曜の鉄強化弁当に！',
          dealTag: 'ポイント練習の日は牛赤身×ブロッコリーで鉄＆筋修復'
        },
        {
          key: 'thu',
          dayLabel: '木',
          dateLabel: '12/10(木)',
          loadLabel: '通常ジョグ（普）',
          loadLevel: '普通',
          breakfast: '本仕込食パンのハムチーズトースト、牛乳、ヨーグルト＋はちみつバナナ',
          lunch: '【水曜夕からリレー】牛赤身＆ブロッコリー焼肉弁当、ロースハム卵焼き、100%オレンジジュース',
          snack: '練習前：ロールパンor焼き餅 ／ 練習後：おにぎり＋牛乳',
          dinner: '鮭(コープ/万代)のバター醤油焼き＆さつまいも・キャベツの甘辛炒め（1.5倍量）、ごはん、あさりと小松菜の味噌汁、みかん',
          bentoPrep: 'しっかり焼いた鮭とさつまいも甘辛炒めを取り分け → 金曜の鮭＆さつまいも弁当に！',
          dealTag: 'コープ・万代は22時営業で週後半の鮮魚補充も安心'
        },
        {
          key: 'fri',
          dayLabel: '金',
          dateLabel: '12/11(金)',
          loadLabel: '調整（軽〜普）',
          loadLevel: '普通',
          breakfast: '釜玉納豆ごはん、冷凍ほうれん草スープ、牛乳＋バナナ',
          lunch: '【木曜夕からリレー】焼き鮭＆さつまいも甘辛炒め弁当、冷凍ブロッコリー、ゆで卵、100%オレンジジュース',
          snack: '練習前：焼き餅orバナナ ／ 練習後：ヨーグルト＋おにぎり',
          dinner: '鶏もも(イズミヤ・下味冷凍)と白菜・しめじのオイスター味噌炒め（1.5倍量）、ごはん、豆腐と卵のスープ、みかん',
          bentoPrep: '鶏と白菜のオイスター味噌炒めを取り分け → 翌土曜のお弁当メインにリレー！',
          dealTag: '下味冷凍の鶏ももと余り野菜を使い切り＆翌週へリレー'
        }
      ],
      groups: [
        {
          id: 'iz_group_izumiya',
          storeName: '① 土日（12/5〜6）：イズミヤ 和泉中央店／青果にしだ',
          timingHint: '駅徒歩2〜3分・12/5号 大感謝祭（10:00〜20:00）',
          items: [
            {
              id: 'iz_izumiya_chicken',
              name: '国産若どりもも肉',
              mode: 'weight_g',
              perPersonG: 700,
              unitPricePer100g: 107,
              isFlyerPrice: true,
              note: '税込107円/100g・土曜夕(＋日弁当)と金曜夕(下味冷凍→翌土弁当)に活用'
            },
            {
              id: 'iz_izumiya_yogurt',
              name: '明治ブルガリアヨーグルトLB81 400g',
              mode: 'linear',
              perPersonQty: 1,
              unit: '個',
              unitPriceYen: 151,
              isFlyerPrice: true,
              note: '12/5当日特価 税込151円・前半の朝食＆練習後リカバリー用'
            },
            {
              id: 'iz_izumiya_greens',
              name: 'ほうれん草（1袋）＆ブロッコリー（1株）',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 323,
              isFlyerPrice: true,
              note: '12/5青果大市特価（税込151円＋172円）・鉄＆ビタミンCのお弁当彩りに'
            },
            {
              id: 'iz_izumiya_bread_banana',
              name: 'フジパン本仕込食パン＆甘熟王バナナ',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 399,
              isFlyerPrice: true,
              note: '12/5当日特価（税込151円＋248円）・朝食トースト＆練習前の糖質補食に'
            },
            {
              id: 'iz_izumiya_veggies',
              name: 'その他生鮮野菜（キャベツ・白菜・小松菜・ニラ・大根・さつまいも・ミニトマト等）',
              mode: 'linear',
              perPersonQty: 1,
              unit: '人分まとめ',
              unitPriceYen: 520,
              isFlyerPrice: false,
              note: '併設「青果にしだ」の当日特価もチェック！1人分はカット野菜・半玉併用がお得'
            }
          ]
        },
        {
          id: 'iz_group_gyomu',
          storeName: '② 週末：業務スーパー 和泉のぞみ野店',
          timingHint: '駅約760m・12月歳末セール（9:00〜20:00）',
          items: [
            {
              id: 'iz_gyomu_yogurt',
              name: '森永ビヒダスヨーグルト 400g',
              mode: 'linear',
              perPersonQty: 1,
              unit: '個',
              unitPriceYen: 159,
              isFlyerPrice: true,
              note: '税込159円・週後半の朝食＆練習後のカルシウム補給に'
            },
            {
              id: 'iz_gyomu_ham',
              name: '丸大ロースハム（4パック束）',
              mode: 'pack',
              perPersonPacks: 0.9,
              packLabel: '束（4P）',
              unitPriceYen: 192,
              isFlyerPrice: true,
              note: '税込192円・朝食＆お弁当のハム卵焼きに大活躍'
            },
            {
              id: 'iz_gyomu_frozen',
              name: '冷凍ブロッコリー・冷凍ほうれん草・むきあさり',
              mode: 'pack',
              perPersonPacks: 0.5,
              packLabel: 'セット（各1袋）',
              unitPriceYen: 680,
              isFlyerPrice: false,
              reusableRatio: 0.45,
              note: 'お弁当すき間のビタミンC＆味噌汁の鉄ブースト常備セット'
            },
            {
              id: 'iz_gyomu_mochi',
              name: '切り餅・丸餅（1kg袋）',
              mode: 'pack',
              perPersonPacks: 0.4,
              packLabel: '袋（1kg）',
              unitPriceYen: 598,
              isFlyerPrice: false,
              reusableRatio: 0.5,
              note: '練習前の焼き餅や朝食味噌汁に（1人なら翌週も使える）'
            }
          ]
        },
        {
          id: 'iz_group_mandai_dio',
          storeName: '③ 週末・火曜：万代 和泉中央店 ＆ ディオ 和泉店',
          timingHint: '万代9:00〜22:00（12/4〜7週末目玉市・12/8火曜特売）／ディオ24時間',
          items: [
            {
              id: 'iz_mandai_pork',
              name: '豚肩ロース・豚ひき肉・豚こま',
              mode: 'weight_g',
              perPersonG: 600,
              unitPricePer100g: 112,
              isFlyerPrice: false,
              note: '万代週末目玉市＆火曜特売（週末にロピアでまとめ買いもOK）・日/月/火の夕食＆翌弁当用'
            },
            {
              id: 'iz_mandai_beef',
              name: '牛赤身切り落とし（鉄強化用）',
              mode: 'weight_g',
              perPersonG: 220,
              unitPricePer100g: 225,
              isFlyerPrice: false,
              note: '水曜夕＋木曜お弁当の鉄強化焼肉炒め用（12/5イズミヤ国産牛30%引で確保し冷凍も◎）'
            },
            {
              id: 'iz_dio_daily',
              name: '納豆（3P）×2・豆腐（3P）・厚揚げ・100%オレンジジュース1L',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 440,
              isFlyerPrice: false,
              note: '24時間営業ディオの超激安枠！お弁当に添える100%果汁で鉄吸収アップ'
            },
            {
              id: 'iz_dio_egg',
              name: '卵（10個入パック）',
              mode: 'pack',
              perPersonPacks: 1.3,
              packLabel: 'パック',
              unitPriceYen: 230,
              isFlyerPrice: false,
              note: 'ディオ／万代特売目安・お弁当のゆで卵・卵焼き・炒り卵＆朝食にたっぷり使用'
            }
          ]
        },
        {
          id: 'iz_group_coop',
          storeName: '④ 駅帰り・週中補充：コープ和泉中央店（またはオークワ）',
          timingHint: 'コープ9:30〜22:00（駅徒歩2分）／オークワ9:00〜23:00',
          items: [
            {
              id: 'iz_coop_milk',
              name: '牛乳 1000ml',
              mode: 'linear',
              perPersonQty: 2,
              unit: '本',
              unitPriceYen: 218,
              isFlyerPrice: false,
              note: '重い牛乳は駅すぐのコープで練習帰りに1本ずつ補充すると持ち帰りやすい'
            },
            {
              id: 'iz_coop_fish',
              name: '鮭切身（3切）・マグロ赤身（100g）・しらす・ツナ缶',
              mode: 'linear',
              perPersonQty: 1,
              unit: 'セット',
              unitPriceYen: 860,
              isFlyerPrice: false,
              note: 'コープ＆万代の鮮魚・補食枠。日曜夕マグロ漬け・木曜夕焼き鮭(＋金曜弁当)に'
            },
            {
              id: 'iz_coop_mikan',
              name: 'みかん（またはキウイ）',
              mode: 'pack',
              perPersonPacks: 0.7,
              packLabel: '袋',
              unitPriceYen: 350,
              isFlyerPrice: false,
              note: 'お弁当デザート＆夕食後のビタミンC補給に'
            }
          ]
        }
      ]
    }
  };

  function getDefaultAreaForAthlete(athleteCode) {
    if (typeof athleteCode === 'string') {
      const normalized = athleteCode.trim().toUpperCase();
      if (normalized === 'H001') return 'mikunigaoka';
      if (normalized === 'H003') return 'izumichuo';
    }
    return 'takaishi';
  }

  function resolveAreaKey(areaKey) {
    return AREA_PLANS[areaKey] ? areaKey : 'takaishi';
  }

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
   * 人数・エリアに応じた1週間分の献立・買い物リスト・コスト概算を返す
   */
  function buildWeeklyShoppingPlan(servings, areaKey) {
    const n = clampServings(servings);
    const resolvedArea = resolveAreaKey(areaKey);
    const areaData = AREA_PLANS[resolvedArea];

    let totalPurchaseYen = 0;
    let totalEffectiveYen = 0;

    const groups = areaData.groups.map((group) => {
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

    const riceKg = Math.round(areaData.meta.riceKgPerPersonWeek * n * 10) / 10;
    const riceYen = Math.round(areaData.meta.riceYenPerPersonWeek * n);
    const perPersonPerDayYen = Math.round(totalEffectiveYen / n / 7);
    const perPersonPerDayWithRiceYen = Math.round((totalEffectiveYen + riceYen) / n / 7);

    return {
      areaKey: resolvedArea,
      areaLabel: areaData.label,
      leadCopy: areaData.leadCopy,
      servings: n,
      meta: areaData.meta,
      bentoRelayTips: BENTO_RELAY_TIPS,
      stores: areaData.stores,
      days: areaData.days,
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
    AREA_PLANS,
    WEEKLY_META: AREA_PLANS.takaishi.meta,
    BENTO_RELAY_TIPS,
    STORE_HIGHLIGHTS: AREA_PLANS.takaishi.stores,
    WEEKLY_DAYS: AREA_PLANS.takaishi.days,
    IRON_BOOST_NOTES,
    SHOPPING_GROUPS: AREA_PLANS.takaishi.groups,
    getDefaultAreaForAthlete,
    resolveAreaKey,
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
