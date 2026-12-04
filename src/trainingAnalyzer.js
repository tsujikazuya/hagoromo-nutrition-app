/**
 * 今日の練習内容テキストの自動分析モジュール（アプリ内完結・静的サイト動作）
 * - 選手が自由記述した練習メニュー（例：「1000m×5本」「18km距離走」「60分ジョグ」「二部練」「5000m記録会」「休養」）を解析
 * - 練習負荷（軽い／普通／高い／試合）を自動判定し、食事・補食への反映ポイントを返す
 * - 体重を減らす方向の表現は一切含まない
 */
(function (root) {
  'use strict';

  function normalizeText(raw) {
    if (typeof raw !== 'string') return '';
    return raw
      .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/．/g, '.')
      .replace(/[×✕✖＊]/g, 'x')
      .replace(/[＋]/g, '+')
      .replace(/[ー―－]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * テキストから総距離(km)・時間(分)・インターバル本数などを抽出する
   */
  function extractMetrics(normalized) {
    const lower = normalized.toLowerCase();
    let distanceKm = 0;
    let hasIntervalRep = false;
    let intervalLabel = '';

    // インターバル表記（例: 1000mx5, 400x10, 3000m x 2本）
    // ただし「流し」「ws」の直後はスピード本練と区別する
    const intervalRegex = /(\d{3,4})\s*m?\s*x\s*(\d{1,2})\s*本?/gi;
    let match;
    while ((match = intervalRegex.exec(lower)) !== null) {
      const meters = Number(match[1]);
      const reps = Number(match[2]);
      if (meters >= 200 && meters <= 10000 && reps >= 1 && reps <= 30) {
        const prefix = lower.slice(Math.max(0, match.index - 8), match.index);
        const isStride = /流し|ws|ウインド|ウィンド/.test(prefix);
        distanceKm += (meters * reps) / 1000;
        if (!isStride && meters >= 300) {
          hasIntervalRep = true;
          intervalLabel = `${meters}m×${reps}本`;
        }
      }
    }

    // km / キロ 表記（例: 12km, 15キロ, 8.5k）
    const kmRegex = /(\d+(?:\.\d+)?)\s*(?:km|キロ|k(?=\b|[^a-z]))/gi;
    while ((match = kmRegex.exec(lower)) !== null) {
      const km = Number(match[1]);
      if (km > 0 && km <= 60) {
        distanceKm += km;
      }
    }

    // 単発のトラック距離（例: 5000m, 3000m, 1500m ※すでにx本数で拾ったものは除く）
    const withoutIntervals = lower.replace(intervalRegex, ' ');
    const singleMeterRegex = /(1500|3000|5000|10000)\s*m/gi;
    while ((match = singleMeterRegex.exec(withoutIntervals)) !== null) {
      const meters = Number(match[1]);
      distanceKm += meters / 1000;
    }

    // 時間（分）表記（例: 60分, 90分）
    let durationMin = 0;
    const minRegex = /(\d{1,3})\s*分/g;
    while ((match = minRegex.exec(lower)) !== null) {
      const mins = Number(match[1]);
      if (mins > 0 && mins <= 300) {
        durationMin += mins;
      }
    }

    return {
      distanceKm: Math.round(distanceKm * 10) / 10,
      durationMin,
      hasIntervalRep,
      intervalLabel
    };
  }

  /**
   * 練習テキストを分析し、推奨負荷と食事・献立への反映アドバイスを返す
   */
  function analyzeTrainingText(rawText) {
    const normalized = normalizeText(rawText);
    if (!normalized) {
      return {
        hasInput: false,
        matched: false,
        rawText: '',
        recommendedLoad: null,
        focus: null,
        focusLabel: '',
        reason: '',
        metricsSummary: '',
        isDoubleSession: false,
        hasStrength: false,
        preferredPatternIndex: 0,
        mealAdjustments: [],
        timingExtras: { pre: '', post30: '', dinner: '' }
      };
    }

    const lower = normalized.toLowerCase();
    const metrics = extractMetrics(normalized);

    const isDoubleSession =
      /二部|2部/.test(lower) ||
      (/朝練|朝ジョグ|朝ラン|am/.test(lower) && /午後|本練|夕練|pm/.test(lower));

    const hasStrength = /補強|筋トレ|ウエイト|ウェイト|体幹|スクワット|サーキット/.test(lower);

    const isRace = /試合|レース|駅伝|記録会|大会|予選|選手権|タイムトライアル|トライアル|本番|\btt\b/.test(lower);
    const isSpeedPoint =
      metrics.hasIntervalRep ||
      /インターバル|ポイント|レペ|変化走|ペース走|ビルドアップ|閾値|テンポ走|坂ダッシュ|ヒル|クロカン|ファルトレク|ペースメイク|追い込み|トラック練|pr走/.test(lower);
    const isLongEndurance =
      /距離走|ロング|lsd|長距離走|持久走/.test(lower) ||
      isDoubleSession ||
      metrics.distanceKm >= 15 ||
      metrics.durationMin >= 85;
    const isLightRecovery =
      /完全休養|休養|オフ|\boff\b|レスト|\brest\b|回復|リカバリー|軽ジョグ|軽め|ゆっくり|調整|刺激入れ|ストレッチ|ケア|ウォーキング|バイク|プール|別メニュー|補強のみ|体幹のみ/.test(lower);
    const isStandardJog =
      /ジョグ|\bjog\b|ベース|流し|\bws\b|ウインド|ウィンド|ドリル|通常|ラン/.test(lower) ||
      hasStrength ||
      metrics.distanceKm > 0 ||
      metrics.durationMin > 0;

    const metricParts = [];
    if (metrics.intervalLabel) metricParts.push(metrics.intervalLabel);
    if (metrics.distanceKm > 0) metricParts.push(`計 ${metrics.distanceKm}km`);
    if (metrics.durationMin > 0) metricParts.push(`${metrics.durationMin}分`);
    if (isDoubleSession) metricParts.push('二部練');
    if (hasStrength) metricParts.push('補強・筋トレあり');
    const metricsSummary = metricParts.join('・');

    let recommendedLoad = null;
    let focus = null;
    let focusLabel = '';
    let reason = '';
    let preferredPatternIndex = 0;
    const mealAdjustments = [];
    const timingExtras = { pre: '', post30: '', dinner: '' };

    if (isRace) {
      recommendedLoad = '試合';
      focus = 'race';
      focusLabel = '試合・記録会';
      preferredPatternIndex = 0;
      reason = '試合・記録会の内容を読み取り、負荷を「試合」に自動設定しました。';
      mealAdjustments.push(
        'スタート前は揚げ物や生野菜を控えめにして、おにぎり・うどん・切り餅・カステラなど消化のよい高糖質を中心にしましょう。'
      );
      mealAdjustments.push(
        'レース直後は固形物が入りにくいこともあるため、まず100%果汁ジュース＋飲むヨーグルト等で素早く糖質とたんぱく質を補給しましょう。'
      );
      timingExtras.pre = '【練習内容反映】試合前は食べ慣れた高糖質（おにぎり・うどん・餅）を中心に、脂質を控えめにして胃に負担をかけないようにしましょう。';
      timingExtras.post30 = '【練習内容反映】レース直後は果汁ジュース・ゼリー・飲むヨーグルトで素早く回復をスタートし、落ち着いてからおにぎりを追加しましょう。';
    } else if (isSpeedPoint) {
      recommendedLoad = '高い';
      focus = 'speed_point';
      focusLabel = 'スピード・ポイント練習';
      preferredPatternIndex = 0;
      reason = metrics.intervalLabel
        ? `「${metrics.intervalLabel}」から高負荷のポイント練習と判定し、負荷を「高い」に自動設定しました。`
        : 'ポイント練習・高強度メニューと判定し、負荷を「高い」に自動設定しました。';
      mealAdjustments.push(
        'スピード・ポイント練習は筋グリコーゲン消費が大きいため、練習2〜3時間前の主食＋直前30〜60分前のゼリーやバナナで2段階補給しましょう。'
      );
      mealAdjustments.push(
        '練習後30分以内の「糖質＋たんぱく質（おにぎり＋飲むヨーグルト／プロテイン等）」を最優先にして筋修復を早めましょう。'
      );
      timingExtras.pre = '【練習内容反映】ポイント練習を最後まで粘るため、練習前2〜3時間前の主食に加えて直前のバナナ・ゼリー・カステラを忘れずに。';
      timingExtras.post30 = '【練習内容反映】スピード練習後は筋肉の修復需要が高いので、30分以内に糖質＋たんぱく質をセットで確保しましょう。';
      timingExtras.dinner = '【練習内容反映】高強度の日の夕食はごはん大盛り＋赤身肉や魚でたんぱく質・鉄・ビタミンB群をしっかり補いましょう。';
    } else if (isLongEndurance) {
      recommendedLoad = '高い';
      focus = isDoubleSession ? 'double_session' : 'endurance_long';
      focusLabel = isDoubleSession ? '二部練・高ボリューム' : '距離走・ロング走';
      preferredPatternIndex = isDoubleSession ? 2 : 1;
      reason = isDoubleSession
        ? '二部練と判定し、負荷を「高い」に自動設定しました。練習間の補食を強化します。'
        : `距離・時間が長めの持久トレーニング${metricsSummary ? `（${metricsSummary}）` : ''}と判定し、負荷を「高い」に自動設定しました。`;
      if (isDoubleSession) {
        mealAdjustments.push(
          '二部練の日は、朝練直後におにぎり＋乳製品をすぐ入れ、昼食のごはんをしっかり食べた上で、午後練1〜2時間前にもバナナやカステラを追加しましょう。'
        );
        timingExtras.pre = '【練習内容反映】二部練では朝練と午後練のあいだのエネルギー切れ防止が最優先。午後練1〜2時間前に必ず補食を入れましょう。';
      } else {
        mealAdjustments.push(
          '距離走・ロング走は総エネルギー消費と発汗が大きくなります。夕食のごはんを普段より多め＋具だくさん汁物で水分と塩分も同時に補給しましょう。'
        );
        timingExtras.pre = '【練習内容反映】長い距離を走り切るため、スタート2〜3時間前に主食（おにぎり2個・うどん等）をしっかり満たしておきましょう。';
      }
      timingExtras.dinner = '【練習内容反映】距離走・二部練の日の夕食は、主食たっぷり＋豚汁やあさり汁などの温かい汁物で水分・塩分・エネルギーをまとめて回復しましょう。';
    } else if (isLightRecovery) {
      recommendedLoad = '軽い';
      focus = 'recovery';
      focusLabel = 'リカバリー・休養';
      preferredPatternIndex = 0;
      reason = '軽めの調整・休養メニューと判定し、負荷を「軽い」に自動設定しました。';
      mealAdjustments.push(
        '休養・軽めの練習日は「傷んだ筋肉とエネルギーを満タンに戻す日」。主食を控えすぎず、たんぱく質・鉄・カルシウム・果物をバランスよくそろえましょう。'
      );
      timingExtras.dinner = '【練習内容反映】リカバリーの日の夕食こそ、主食・主菜・副菜・汁物・乳製品/果物の5点セットで体の修復を進めましょう。';
    } else if (isStandardJog) {
      if (
        (metrics.distanceKm > 0 && metrics.distanceKm <= 6 && !hasStrength) ||
        (metrics.durationMin > 0 && metrics.durationMin <= 35 && !hasStrength)
      ) {
        recommendedLoad = '軽い';
        focus = 'recovery';
        focusLabel = '短時間・軽めジョグ';
        preferredPatternIndex = 1;
        reason = `短めのジョグ（${metricsSummary}）と判定し、負荷を「軽い」に自動設定しました。`;
        mealAdjustments.push(
          '軽めの練習の日もエネルギー不足にしないよう、3食の主食＋たんぱく質と果物・乳製品をきちんとそろえましょう。'
        );
      } else {
        recommendedLoad = '普通';
        focus = 'standard_jog';
        focusLabel = '通常ジョグ・基礎練習';
        preferredPatternIndex = 0;
        reason = metricsSummary
          ? `通常練習（${metricsSummary}）と判定し、負荷を「普通」に自動設定しました。`
          : '通常練習と判定し、負荷を「普通」に自動設定しました。';
        mealAdjustments.push(
          '基礎練習を積み上げる日は、毎食の主食（ごはん・麺）とたんぱく質・野菜を安定してそろえることが故障予防につながります。'
        );
      }
    }

    // 補強・筋トレが含まれる場合はたんぱく質＆カルシウム強化アドバイスを追加
    if (hasStrength && recommendedLoad) {
      mealAdjustments.push(
        '補強・筋トレが入っているため、練習後30分以内のたんぱく質（牛乳・ヨーグルト・プロテイン・卵など）と夕食のカルシウム（乳製品・豆腐・小魚）を意識しましょう。'
      );
      if (!timingExtras.post30) {
        timingExtras.post30 = '【練習内容反映】補強・筋トレ後は筋肉づくりのチャンス。30分以内に糖質＋たんぱく質（牛乳・飲むヨーグルト・プロテイン等）を補給しましょう。';
      }
    }

    if (!recommendedLoad) {
      return {
        hasInput: true,
        matched: false,
        rawText: normalized,
        recommendedLoad: null,
        focus: null,
        focusLabel: '',
        reason: '練習名や距離・時間（例：1000m×5、15km、60分ジョグ、二部練、休養）を入れると負荷を自動判定します。',
        metricsSummary,
        isDoubleSession,
        hasStrength,
        preferredPatternIndex: 0,
        mealAdjustments: [],
        timingExtras
      };
    }

    return {
      hasInput: true,
      matched: true,
      rawText: normalized,
      recommendedLoad,
      focus,
      focusLabel,
      reason,
      metricsSummary,
      isDoubleSession,
      hasStrength,
      preferredPatternIndex,
      mealAdjustments,
      timingExtras
    };
  }

  const exported = {
    normalizeText,
    extractMetrics,
    analyzeTrainingText
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.NutritionApp = root.NutritionApp || {};
    root.NutritionApp.TrainingAnalyzer = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
