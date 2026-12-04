/**
 * Reusable SkillEffect / PowerUpEffect editor module for Zombies Map Editor.
 * Provides `renderSkillEffectModule(opts)` and `renderSkillEffectList(listPath, list, kind, opts)`
 * so skills, presets, power-ups, team machines, guns, ultimates, and melee weapons
 * share a single, extensible effect configuration UI.
 */
function defaultSkillEffectConfig(defaultTarget = 'SELF') {
  return {
    type: 'POTION_EFFECT',
    target: defaultTarget,
    range: -1,
    amount: 1.0,
    allyAmount: -1,
    durationTicks: 100,
    intervalTicks: 20,
    amplifier: 0,
    potionType: 'SPEED',
    maxTargets: 0,
    knockback: 0,
    fireTicks: 0,
    lockInitialTargets: true,
    followCaster: true,
    targetWeaponIds: [],
    targetFireModes: [],
    targetMobIds: [],
    conditionMode: 'GATE',
    conditionalAmountMultiplier: 1.0,
    conditionalAmountBonus: 0,
    conditionalDurationMultiplier: 1.0,
    conditionalRangeBonus: 0,
    condition: null,
    criticalOnly: false
  };
}

function renderSkillEffectList(listPath, list, kind = 'skillEffect', opts = {}) {
  const isPowerUp = kind === 'powerUpEffect';
  const types = isPowerUp ? ENUMS.powerUpEffectType : ENUMS.skillEffectType;
  const baseTargets = isPowerUp ? ENUMS.powerUpEffectTarget : ENUMS.skillEffectTarget;
  const targets = (!isPowerUp && opts.includeHitTarget)
    ? [...baseTargets, ['HIT_TARGET', 'HIT_TARGET (当たったモブ/対象)']]
    : baseTargets;
  const typeTip = isPowerUp ? POWERUP_EFFECT_TYPE_TIP : SKILL_EFFECT_TYPE_TIP;
  const rows = (list || []).map((e, ei) => {
    const t = String(e.type || '').toUpperCase();
    const targetUpper = String(e.target || '').toUpperCase();
    const isWeaponBuff = [
      'DAMAGE_MULTIPLIER', 'DAMAGE_BONUS', 'QUICK_FIRE', 'RELOAD_SPEED', 'ACCURACY',
      'BURST_COUNT', 'BURST_INTERVAL', 'PELLET_COUNT', 'PIERCE_COUNT', 'RANGE_MULTIPLIER',
      'KNOCKBACK_MULTIPLIER', 'HEADSHOT_DAMAGE_MULTIPLIER', 'GOLD_MULTIPLIER',
      'FIRE_BULLETS', 'FROZEN_BULLETS', 'NO_AMMO_CONSUME', 'SELF_REVIVE'
    ].includes(t);
    const isTerrainPlace = t === 'TERRAIN_PLACE';
    const isTurretPlace = t === 'PLACE_TURRET';
    const isVarOp = ['SET_VAR', 'ADD_VAR', 'SUB_VAR', 'TOGGLE_VAR'].includes(t);
    const needsTarget = !isTerrainPlace && !isTurretPlace && (['HEAL', 'IGNITE', 'DAMAGE_OVER_TIME', 'KNOCKBACK', 'POTION_EFFECT', 'REFILL_AMMO', 'MAX_AMMO', 'CARPENTER', 'BONUS_GOLD'].includes(t) || isWeaponBuff || isVarOp);
    const needsRange = !isTerrainPlace && !isTurretPlace && !isVarOp && (targetUpper !== 'HIT_TARGET' || ['AOE_DAMAGE', 'EXPLOSION'].includes(t)) && (['HEAL', 'LIGHTNING', 'AOE_DAMAGE', 'EXPLOSION', 'IGNITE', 'DAMAGE_OVER_TIME', 'KNOCKBACK', 'NUKE', 'POTION_EFFECT', 'REVIVE_NEARBY', 'REFILL_AMMO'].includes(t) || isWeaponBuff);
    const needsAmount = !isTerrainPlace && !isTurretPlace && !['SET_VAR', 'TOGGLE_VAR', 'IGNITE', 'KNOCKBACK', 'POTION_EFFECT', 'REVIVE_ALL', 'REVIVE_NEARBY', 'INSTA_KILL', 'DOUBLE_GOLD', 'MAX_AMMO', 'FIRE_BULLETS', 'FROZEN_BULLETS', 'SELF_REVIVE'].includes(t);
    const needsAllyAmount = !isPowerUp && ['HEAL', 'DASH'].includes(t);
    const needsDuration = ['POTION_EFFECT', 'IGNITE', 'DAMAGE_OVER_TIME', 'KNOCKBACK', 'FIRE_BULLETS', 'FROZEN_BULLETS', 'INSTA_KILL', 'DOUBLE_GOLD'].includes(t) || isWeaponBuff;
    const needsInterval = t === 'DAMAGE_OVER_TIME' || (t === 'KNOCKBACK' && Number(e.durationTicks || 0) > 0);
    const needsAmplifier = ['POTION_EFFECT', 'FROZEN_BULLETS'].includes(t);
    const needsPotionType = t === 'POTION_EFFECT';
    const needsMobControls = ['LIGHTNING', 'AOE_DAMAGE', 'EXPLOSION', 'IGNITE', 'DAMAGE_OVER_TIME', 'KNOCKBACK', 'POTION_EFFECT', 'NUKE'].includes(t);
    const needsKnockback = ['AOE_DAMAGE', 'EXPLOSION', 'KNOCKBACK', 'DASH'].includes(t);
    const needsFireTicks = ['AOE_DAMAGE', 'EXPLOSION'].includes(t);
    const needsOverTimeOptions = t === 'DAMAGE_OVER_TIME' || (t === 'KNOCKBACK' && Number(e.durationTicks || 0) > 0);
    const amountLabel = t === 'DAMAGE_OVER_TIME'
      ? '1回ダメージ量'
      : t === 'ADD_VAR'
        ? '加算する値'
        : t === 'SUB_VAR'
          ? '減算する値'
          : '効果量 / 倍率';
    return `<div class="subcard">
      <div class="subcard-head"><strong>効果 #${ei + 1}: ${esc(e.type || '未設定')}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${listPath}" data-index="${ei}">×</button></div>
      <div class="field-grid four">
        ${selectInput(`${listPath}.${ei}.type`, '効果種別', types, { tip: typeTip })}
        ${needsTarget ? selectInput(`${listPath}.${ei}.target`, '対象範囲', targets) : ''}
        ${isVarOp ? textInput(`${listPath}.${ei}.variableKey`, '対象変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'trust / charge / flag_a', tip: '「ストーリー / NPC / 変数」で定義した変数キー（未定義キーも動的作成可）。変更すると対応する変数リスナーも自動発動します。' }) : ''}
        ${t === 'SET_VAR' ? textInput(`${listPath}.${ei}.variableValue`, '代入する値 ({var:...}可)', { placeholder: '1 / true / route_b' }) : ''}
        ${needsRange ? numberInput(`${listPath}.${ei}.range`, '効果半径 (-1で全体/親値)', { min: -1, step: 0.5 }) : ''}
        ${needsAmount ? numberInput(`${listPath}.${ei}.amount`, amountLabel, { step: isVarOp ? 1 : 0.05 }) : ''}
        ${isVarOp ? selectInput(`${listPath}.${ei}.variableScope`, '変数スコープ (空で定義に従う)', [['', '-- 既定 --'], ['ARENA', 'ARENA (チーム共通)'], ['PLAYER', 'PLAYER (個人別)']]) : ''}
        ${needsAllyAmount ? numberInput(`${listPath}.${ei}.allyAmount`, t === 'DASH' ? '上方向速度' : '味方回復量 (-1でamountと同値)', { min: -1, step: 0.1 }) : ''}
        ${needsDuration ? numberInput(`${listPath}.${ei}.durationTicks`, t === 'KNOCKBACK' ? '持続時間 (tick / 0=単発)' : '持続時間 (tick)', { min: t === 'KNOCKBACK' ? 0 : 1, hint: ticks(e.durationTicks) }) : ''}
        ${needsInterval ? numberInput(`${listPath}.${ei}.intervalTicks`, t === 'KNOCKBACK' ? 'ノックバック間隔 (tick)' : 'ダメージ間隔 (tick)', { min: 1, hint: ticks(e.intervalTicks), tip: t === 'KNOCKBACK' ? '持続ノックバックを繰り返し与える間隔（20tick = 1秒）。' : '継続ダメージを与える間隔（20tick = 1秒）。' }) : ''}
        ${needsAmplifier ? numberInput(`${listPath}.${ei}.amplifier`, 'ポーションLv (0=Lv1)', { min: 0 }) : ''}
        ${needsPotionType ? textInput(`${listPath}.${ei}.potionType`, 'ポーション種別', { mono: true, datalist: 'dl-potions', placeholder: 'SPEED / REGENERATION' }) : ''}
        ${needsMobControls ? numberInput(`${listPath}.${ei}.maxTargets`, '最大対象数 (0で無制限)', { min: 0, tip: '範囲内モブへの最大適用数。0で無制限。' }) : ''}
        ${needsKnockback ? numberInput(`${listPath}.${ei}.knockback`, 'ノックバック', { min: 0, step: 0.1 }) : ''}
        ${needsFireTicks ? numberInput(`${listPath}.${ei}.fireTicks`, '炎上時間 (tick)', { min: 0 }) : ''}
        ${needsOverTimeOptions ? checkInput(`${listPath}.${ei}.lockInitialTargets`, '対象固定', { default: true, text: '発動時のみに固定' }) : ''}
        ${needsOverTimeOptions ? checkInput(`${listPath}.${ei}.followCaster`, '範囲追従', { default: true, text: 'プレイヤーに追従' }) : ''}
        ${isWeaponBuff ? arrayInput(`${listPath}.${ei}.targetWeaponIds`, '対象武器ID (空で全武器)', { mono: true }) : ''}
        ${isWeaponBuff ? arrayInput(`${listPath}.${ei}.targetFireModes`, '対象fireMode (空で全種)', { mono: true }) : ''}
        ${isTerrainPlace ? selectInput(`${listPath}.${ei}.terrainPlacementMode`, '配置基準', ENUMS.terrainPlacementMode, { tip: 'LOOK_AT=視線の先のブロック面 / FEET=プレイヤーの足元 / AROUND=周囲ランダム / FIXED=下の固定座標。' }) : ''}
        ${isTerrainPlace && ['LOOK_AT', 'AROUND'].includes(String(e.terrainPlacementMode || 'LOOK_AT').toUpperCase()) ? numberInput(`${listPath}.${ei}.terrainMaxDistance`, '視線最大距離 (ブロック)', { min: 1, max: 32, step: 0.5, tip: 'LOOK_ATモード時に最大何ブロック先まで設置できるか、またはAROUND時の半径。' }) : ''}
        ${isTerrainPlace && String(e.terrainPlacementMode || 'LOOK_AT').toUpperCase() === 'LOOK_AT' ? checkInput(`${listPath}.${ei}.terrainLookAtIncludeEntities`, 'エンティティも視線判定', { text: 'Mob/プレイヤーにも当てる', tip: 'ONにすると、ブロックだけでなく視線上のモブにもレイキャストが当たり、その足元に設置します。' }) : ''}
        ${isTurretPlace ? selectInput(`${listPath}.${ei}.turretId`, '設置するタレットID', typeof turretChoices === 'function' ? turretChoices() : [['', '-- 選択 --']], { tip: '「パーク・スキル・防具 → タレット」で作成したタレット定義を選びます。' }) : ''}
        ${isTurretPlace ? selectInput(`${listPath}.${ei}.turretPlacementMode`, '設置位置', [['LOOK_AT', 'LOOK_AT (視線の先)'], ['FEET', 'FEET (足元)']]) : ''}
        ${isTurretPlace && String(e.turretPlacementMode || 'LOOK_AT').toUpperCase() === 'LOOK_AT' ? numberInput(`${listPath}.${ei}.turretMaxDistance`, '設置最大距離 (ブロック)', { min: 1.5, max: 24, step: 0.5 }) : ''}
        ${needsMobControls ? arrayInput(`${listPath}.${ei}.targetMobIds`, '対象モブID (空で全モブ)', { mono: true }) : ''}
        ${opts.includeHitTarget ? checkInput(`${listPath}.${ei}.criticalOnly`, '発動条件', { text: 'クリティカルヒット（HS）時のみ適用', tip: 'ONにするとヘッドショット（クリティカルヒット）時のみ発動します。OFFなら通常命中時にも発動します。' }) : ''}
      </div>
      ${isTerrainPlace ? renderTerrainSpecEditor(`${listPath}.${ei}.terrain`, e.terrain || defaultTerrainSpecObj(), { forSkill: true }) : ''}
      ${renderEffectConditionSection(`${listPath}.${ei}`, e, true)}
    </div>`;
  }).join('');

  const addBtnAttrs = `data-path="${listPath}" data-kind="${kind}"${opts.includeHitTarget ? ' data-default-target="HIT_TARGET"' : ''}`;
  const addButtonHtml = btn('add-nested-arr', '＋ 効果追加', 'secondary small', addBtnAttrs);
  const listTitle = opts.listTitle || `効果リスト (${(list || []).length})`;
  const emptyText = opts.emptyText || '追加効果はありません（上の「効果追加」から自由に組み合わせられます）。';
  const headerHtml = opts.showTitle === false
    ? `<div class="header-actions" style="margin-top:8px">${addButtonHtml}</div>`
    : `<div class="section-title" style="margin-top:10px"><div><h2>${esc(listTitle)}</h2></div>${addButtonHtml}</div>`;

  return `${headerHtml}
  ${rows || `<div class="muted-row">${esc(emptyText)}</div>`}`;
}

function renderSkillEffectModule(opts = {}) {
  const {
    listPath,
    list,
    kind = 'skillEffect',
    presetIdsPath = null,
    presetIdsLabel = '効果プリセットID',
    presetIdsTip = 'effectPresets で定義したプリセットIDをカンマ区切りで指定します。',
    presetIdsFieldOpts = {},
    title = '発動時効果',
    tip = '',
    asSubcard = false,
    headerActionsHtml = '',
    includeHitTarget = false,
    emptyText = '追加効果はありません（上の「効果追加」から自由に組み合わせられます）。'
  } = opts;

  const presetHtml = presetIdsPath
    ? `<div class="field-grid two" style="margin-bottom:8px">${arrayInput(presetIdsPath, presetIdsLabel, { mono: true, tip: presetIdsTip, ...presetIdsFieldOpts })}</div>`
    : '';
  const listHtml = renderSkillEffectList(listPath, list, kind, { emptyText, includeHitTarget });

  if (!asSubcard) {
    return `${presetHtml}${listHtml}`;
  }

  return `<div class="subcard">
    <div class="subcard-head"><strong>${esc(title)} ${tip ? helpTip(tip) : ''}</strong>${headerActionsHtml}</div>
    ${presetHtml}
    ${listHtml}
  </div>`;
}
