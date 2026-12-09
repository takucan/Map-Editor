'use strict';

// 3. Mobs
// ---------------------------------------------------------------------------
function exprNumInput(numPath, exprPath, label, opts = {}) {
  const exprVal = String(pathGet(state.project, exprPath) || '').trim();
  const numVal = pathGet(state.project, numPath);
  const shown = exprVal !== '' ? exprVal : (numVal ?? opts.default ?? 0);
  const ph = opts.placeholder ? ` placeholder="${esc(opts.placeholder)}"` : '';
  return fieldBox(
    numPath,
    label,
    `<input type="text" class="control mono" data-expr-num-path="${esc(numPath)}" data-expr-path="${esc(exprPath)}" value="${esc(shown)}"${ph}>`,
    opts
  );
}

function renderRawJsonEditor(idKey, path, value, label = 'JSON直書き編集', expectArray = false) {
  const safeJson = esc(JSON.stringify(value ?? (expectArray ? [] : {}), null, 2));
  const areaId = `raw-json-${idKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const errId = `${areaId}-err`;
  return accordion(`rawjson:${idKey}`, `{ } ${label}`, `
    <div class="muted-note" style="margin-bottom:6px">JSONを直接編集・ペーストして「JSONを適用」を押すとGUIへ即座に反映されます（${expectArray ? '配列 [...] 形式' : 'オブジェクト {...} 形式'}）。</div>
    <textarea id="${areaId}" class="control mono" rows="12" spellcheck="false" style="width:100%;font-size:12px;line-height:1.45;resize:vertical">${safeJson}</textarea>
    <div id="${errId}" style="color:#ff7b7b;font-size:12px;margin-top:4px;min-height:16px"></div>
    <div class="inline-actions" style="margin-top:6px;gap:6px">
      ${btn('apply-raw-json', '✓ JSONを適用', 'primary small', `data-path="${esc(path)}" data-area="${areaId}" data-err="${errId}" data-expect-array="${expectArray ? '1' : '0'}"`)}
      ${btn('format-raw-json', '整形', 'secondary small', `data-area="${areaId}" data-err="${errId}"`)}
      ${btn('copy-raw-json', 'コピー', 'secondary small', `data-area="${areaId}" data-err="${errId}"`)}
    </div>
  `, { compact: true, defaultOpen: false });
}

function renderMobs() {
  const tab = state.subtabs.mobs || 'mobs';
  const tabsHtml = `<div class="subtabs" style="align-items:center">
    <button class="subtab ${tab === 'mobs' ? 'active' : ''}" data-action="subtab" data-group="mobs" data-tab="mobs">モブ定義 <span class="chip">${contentArr('mobs').length}</span></button>
    <button class="subtab ${tab === 'motionStyles' ? 'active' : ''}" data-action="subtab" data-group="mobs" data-tab="motionStyles">カスタムモーション <span class="chip">${contentArr('motionStyles').length}</span></button>
    <a class="button secondary small" href="./motion-guide.html" target="_blank" rel="noopener" style="margin-left:auto;text-decoration:none" title="モーション・攻撃パイプライン・数式・能力モジュールの設計ガイドを別タブで開きます">📖 モーション・攻撃ガイド ↗</a>
  </div>`;
  if (tab === 'motionStyles') {
    return renderEntityCollection({
      root: 'content',
      key: 'motionStyles',
      idKey: 'styleId',
      nameKey: 'displayName',
      icon: '〰',
      title: 'カスタムモーションスタイル',
      desc: '複数ステップや数式速度を組み合わせた独自の移動・攻撃モーションを作成し、モブへ割り当てられます。',
      prefixHtml: tabsHtml,
      renderForm: (st, i) => renderMotionStyleForm(st, i)
    });
  }
  return renderEntityCollection({
    root: 'content',
    key: 'mobs',
    idKey: 'mobId',
    nameKey: 'displayName',
    icon: '♟',
    title: 'モブ定義',
    desc: '体力・速度・装備・特殊能力・ラウンド補正などをGUIで細かく設定できます。',
    prefixHtml: tabsHtml,
    sharedList: state.shared.mobs,
    sharedLabel: '共有モブ定義 (globals/mobs.json)',
    renderForm: (m, i) => renderMobForm(m, i)
  });
}

function renderMotionStyleForm(st, i) {
  const pfx = `content.motionStyles.${i}`;
  const steps = st.steps || [];
  const presetBar = `<div class="subcard" style="padding:8px 10px;margin-bottom:10px">
    <div class="inline-actions" style="flex-wrap:wrap;gap:6px;align-items:center">
      <span style="font-size:12px;opacity:.8">構築例（雛形）:</span>
      ${btn('apply-motion-style-preset', '⚔ 接近→強撃→後退', 'secondary small', `data-path="${pfx}" data-preset="hit_and_run_heavy"`)}
      ${btn('apply-motion-style-preset', '🎯 遅延ロック爆破', 'secondary small', `data-path="${pfx}" data-preset="delayed_locked_aoe"`)}
      ${btn('apply-motion-style-preset', '🌊 拡大衝撃波リング', 'secondary small', `data-path="${pfx}" data-preset="expanding_wave"`)}
      ${btn('apply-motion-style-preset', '💥 跳躍スタンプ衝撃波', 'secondary small', `data-path="${pfx}" data-preset="jump_slam_shockwave"`)}
      ${btn('apply-motion-style-preset', '⚡ 溜め→貫通突進', 'secondary small', `data-path="${pfx}" data-preset="telegraph_dash"`)}
      ${btn('apply-motion-style-preset', '🌀 軌道旋回', 'secondary small', `data-path="${pfx}" data-preset="orbit_strafe"`)}
      ${btn('apply-motion-style-preset', '👻 背後ワープ強襲', 'secondary small', `data-path="${pfx}" data-preset="behind_blink"`)}
      ${btn('apply-motion-style-preset', '🦋 空中ホバー波状', 'secondary small', `data-path="${pfx}" data-preset="hover_wave"`)}
      ${btn('apply-motion-style-preset', '🗡 フェイント2連', 'secondary small', `data-path="${pfx}" data-preset="feint_zigzag"`)}
    </div>
  </div>`;

  const stepCards = steps.map((sp, si) => {
    const spfx = `${pfx}.steps.${si}`;
    const kind = String(sp.kind || 'IMPULSE').toUpperCase();
    const isTelegraph = kind === 'STOP_TELEGRAPH' || kind === 'IDLE';
    const isFormula = kind === 'FORMULA_VELOCITY';
    const isTeleport = kind === 'TELEPORT';
    const isNavigate = kind === 'NAVIGATE';
    const isHoldRange = kind === 'HOLD_RANGE';
    const isVec = !isTelegraph && !isFormula && !isTeleport && !isNavigate;
    const isBlend = !isTelegraph && !isTeleport && !isNavigate && String(sp.mode || 'SET').toUpperCase() === 'BLEND';
    const soundOn = isSoundSet(sp.sound);
    const partOn = isParticleSet(sp.particle);
    const partColor = isColorableParticle(sp.particle, sp.particleColor);
    const partDust = isDustSizedParticle(sp.particle);
    const actions = sp.actions || [];
    const hasEarlyExit = Number(sp.stopWhenDistanceLte || 0) > 0 || Number(sp.stopWhenDistanceGte || 0) > 0 || !!sp.stopOnGround;
    const stepLabel = sp.stepId ? `#${si + 1} [${sp.stepId}]: ${kind}` : `#${si + 1}: ${kind}`;

    const actionCards = actions.map((ac, ai) => {
      const apfx = `${spfx}.actions.${ai}`;
      const aType = String(ac.type || 'PIPELINE').toUpperCase();
      const aTrig = String(ac.trigger || 'ON_START').toUpperCase();
      const isPipeline = aType === 'PIPELINE' || (ac.effects && ac.effects.length > 0);
      const aSel = String(ac.selector || 'ARC').toUpperCase();
      const isMeleeOrCleave = !isPipeline && (aType === 'MELEE_STRIKE' || aType === 'CLEAVE_ARC');
      const isAoe = !isPipeline && aType === 'AOE_SLAM';
      const isLine = !isPipeline && aType === 'LINE_THRUST';
      const isProj = !isPipeline && aType === 'PROJECTILE_VOLLEY';
      const isGun = !isPipeline && aType === 'GUN_SHOT';
      const isSelf = !isPipeline && aType === 'SELF_EFFECT';
      const isTele = !isPipeline && aType === 'TELEGRAPH';
      const isAb = !isPipeline && aType === 'TRIGGER_ABILITY';
      const aSoundOn = isSoundSet(ac.sound);
      const aPartOn = isParticleSet(ac.particle);
      const aPartColor = isColorableParticle(ac.particle, ac.particleColor);
      const aPartDust = isDustSizedParticle(ac.particle);
      const effs = ac.effects || [];
      const aCueCount = (ac.effectCues || []).length;
      const effectCards = isPipeline ? effs.map((ef, ei) => {
        const epfx = `${apfx}.effects.${ei}`;
        const ek = String(ef.kind || 'DAMAGE').toUpperCase();
        const efPartColor = isColorableParticle(ef.particle, ef.particleColor);
        const efPartDust = isDustSizedParticle(ef.particle);
        return `<div class="subcard" style="margin-top:4px;padding:6px 8px;background:rgba(255,255,255,0.03)">
          <div class="subcard-head">
            <strong style="font-size:12px">効果 #${ei + 1}: ${esc(ek)}</strong>
            <button class="tiny-button danger" data-action="del-nested-arr" data-path="${apfx}.effects" data-index="${ei}">×</button>
          </div>
          <div class="field-grid four">
            ${selectInput(`${epfx}.kind`, '効果種別', ENUMS.motionActionEffectKind, { tip: '選択した対象（またはAnchor）に実行する効果の種類。DAMAGE=ダメージ、IMPULSE=ノックバック/引き寄せ/自機加速、LOCK_POINT=座標記憶、SET_VAR=変数更新など。' })}
            ${(ek === 'DAMAGE' || ek === 'HEAL' || ek === 'SET_VAR' || ek === 'ABILITY') ? exprNumInput(`${epfx}.amount`, `${epfx}.amountExpr`, '量 / 数式', { placeholder: '例: 8 または mob_atk * 2.0', tip: '数値（例: 8）でも数式（例: mob_atk * 2.5 や var_combo + 1）でもそのまま1欄で入力できます。DAMAGEで0の場合はモブのattackDamageを使用。使える変数: mob_atk, hp, hp_ratio, dist, t, step_hit_count, total_hit_count, var_変数名。' }) : ''}
            ${ek === 'SET_VAR' ? textInput(`${epfx}.varName`, '変数名 (var_XXX)', { mono: true, placeholder: 'combo', tip: 'モブ固有のローカル変数名。ここで "combo" を設定すると、同じモブ内の移動式・遷移式・ダメージ式から var_combo として参照できます。' }) : ''}
            ${(ek === 'IMPULSE' || ek === 'TELEPORT') ? numberInput(`${epfx}.forward`, '前後/放射強度 (forward)', { step: 0.1, tip: '前向き（＋）または後ろ向き（－）の速度/距離。IMPULSEで「放射方向」ONの場合はAnchorから外向き（＋＝吹き飛ばし、－＝引き寄せ）の強度になります。' }) : ''}
            ${(ek === 'IMPULSE' || ek === 'TELEPORT') ? numberInput(`${epfx}.right`, '左右 (right)', { step: 0.1, tip: 'モブ正面から見て右方向（＋）／左方向（－）の速度またはテレポート相対距離（ブロック）。' }) : ''}
            ${(ek === 'IMPULSE' || ek === 'TELEPORT') ? numberInput(`${epfx}.up`, '上下 (up)', { step: 0.1, tip: '上向き（＋＝打ち上げ/跳躍）／下向き（－）の速度または相対高度。0.35前後で軽く浮きます。' }) : ''}
            ${ek === 'IMPULSE' ? checkInput(`${epfx}.radial`, '放射方向 (負で引き寄せ)', { text: 'Anchorから外向き', tip: 'ONにすると、Anchor（基準点）から対象へ向かう放射方向に forward の強度を適用します。forward を負にするとAnchorへ引き寄せます。' }) : ''}
            ${ek === 'IMPULSE' ? selectInput(`${epfx}.velocityMode`, '速度モード', [['ADD', '加算 (ADD)'], ['SET', '上書き (SET)']], { tip: 'ADD=現在の移動速度に加算（自然なノックバック向き）、SET=速度を完全に上書き（強制吹き飛ばし・急停止向き）。' }) : ''}
            ${ek === 'POTION' ? textInput(`${epfx}.effect`, 'ポーション種別', { mono: true, datalist: 'dl-potions', placeholder: 'SLOWNESS / BLINDNESS', tip: '付与するBukkit PotionEffectType名（例: SLOWNESS, BLINDNESS, POISON, RESISTANCE, SPEED）。' }) : ''}
            ${(ek === 'POTION' || ek === 'IGNITE' || ek === 'SPAWN_MOB' || ek === 'ABILITY') ? numberInput(`${epfx}.durationTicks`, '継続時間 (tick)', { min: 1, tip: '効果や炎上・デコイの持続時間（20tick = 1秒）。' }) : ''}
            ${ek === 'POTION' ? numberInput(`${epfx}.amplifier`, '強さ (amplifier)', { min: 0, tip: 'ポーションのレベル（0 = Lv.1、1 = Lv.2、2 = Lv.3）。' }) : ''}
            ${(ek === 'SPAWN_PROJECTILE' || ek === 'SPAWN_MOB' || ek === 'ABILITY') ? numberInput(`${epfx}.count`, '数 (count)', { min: 1, max: 24, tip: '1回の発動で発射する弾数または召喚するモブ数（1〜24）。' }) : ''}
            ${ek === 'SPAWN_PROJECTILE' ? textInput(`${epfx}.projectileType`, '飛翔体種別', { mono: true, placeholder: 'SMALL_FIREBALL', tip: '発射するEntityType名（例: SMALL_FIREBALL, ARROW, SNOWBALL, WIND_CHARGE, WITHER_SKULL）。' }) : ''}
            ${ek === 'SPAWN_PROJECTILE' ? numberInput(`${epfx}.projectileSpeed`, '弾速', { min: 0.1, max: 4.0, step: 0.1, tip: '飛翔体の初速度（1.0が標準、2.0で高速）。' }) : ''}
            ${ek === 'SPAWN_PROJECTILE' ? numberInput(`${epfx}.spreadDegrees`, '拡散角', { min: 0, max: 180, step: 2, tip: 'countが2以上のとき、この合計角度（度）の扇状に均等拡散して発射します。' }) : ''}
            ${ek === 'SPAWN_PROJECTILE' ? selectInput(`${epfx}.aimMode`, '照準', ENUMS.motionAimMode, { tip: 'TARGET=ターゲットプレイヤーの目線を狙う、FACING=モブの正面または固定方向へ撃つ。' }) : ''}
            ${(ek === 'SPAWN_MOB' || ek === 'ABILITY') ? textInput(`${epfx}.mobId`, 'モブID', { mono: true, tip: '召喚するモブ定義のmobId。空欄時は発動元モブと同種を召喚します。' }) : ''}
            ${ek === 'SPAWN_MOB' ? checkInput(`${epfx}.isDecoy`, 'デコイ扱い', { text: 'ウェーブ数に含めない', tip: 'ONにするとウェーブ撃破数にカウントされず、durationTicks経過後に自動消滅するデコイとして召喚します。' }) : ''}
            ${ek === 'PARTICLE_SHAPE' ? selectInput(`${epfx}.shape`, '描画形状', ENUMS.motionParticleShape, { tip: 'Anchorを中心に描画するパーティクルの形状。アクションの 射程 / 半径 / 内側半径 / 角度 の値をそのまま反映します。' }) : ''}
            ${ek === 'PARTICLE_SHAPE' ? textInput(`${epfx}.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles', tip: '描画するBukkit Particle名（例: FLAME, CRIT, SWEEP_ATTACK, SOUL_FIRE_FLAME, EXPLOSION, DUST）。' }) : ''}
            ${ek === 'PARTICLE_SHAPE' ? numberInput(`${epfx}.particleCount`, '粒子数', { min: 1, max: 64, tip: '形状に沿って配置するパーティクルのサンプル数（多いほど線が滑らかになります）。' }) : ''}
            ${ek === 'PARTICLE_SHAPE' && efPartColor ? colorInput(`${epfx}.particleColor`, '粒子色') : ''}
            ${ek === 'PARTICLE_SHAPE' && efPartDust ? numberInput(`${epfx}.particleSize`, '粒子サイズ (DUST用)', { min: 0.05, max: 4.0, step: 0.1 }) : ''}
            ${ek === 'SOUND' ? textInput(`${epfx}.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds', tip: 'Anchor位置で再生するBukkit Sound名（例: ENTITY_PLAYER_ATTACK_CRIT, ENTITY_GENERIC_EXPLODE）。' }) : ''}
            ${ek === 'SOUND' ? numberInput(`${epfx}.soundVolume`, '音量', { min: 0, step: 0.1, tip: '音の大きさ（1.0が標準）。' }) : ''}
            ${ek === 'SOUND' ? numberInput(`${epfx}.soundPitch`, 'ピッチ', { min: 0.5, max: 2.0, step: 0.1, tip: '音の高さ（0.5=低い、1.0=標準、2.0=高い）。' }) : ''}
            ${ek === 'ABILITY' ? textInput(`${epfx}.abilityType`, 'アビリティ種別', { mono: true, placeholder: 'EXPLOSION / BEAM / GUN_SHOT', tip: '既存のモブ能力処理を呼び出します（EXPLOSION, BEAM, GUN_SHOT, SPAWN_MOBS, SUMMON_DECOYS, FIRE_TRAIL, DISGUISE_PLAYERS_AS_ZOMBIE）。' }) : ''}
            ${ek === 'ABILITY' ? textInput(`${epfx}.weaponId`, '武器ID (GUN_SHOT用)', { mono: true, tip: 'abilityTypeがGUN_SHOTのとき参照する武器ID。空欄時はカスタム値で射撃します。' }) : ''}
            ${ek === 'ABILITY' ? textInput(`${epfx}.sound`, 'サウンド (任意)', { mono: true, datalist: 'dl-sounds', placeholder: '空欄で既定' }) : ''}
            ${ek === 'ABILITY' ? textInput(`${epfx}.particle`, 'パーティクル (任意)', { mono: true, datalist: 'dl-particles', placeholder: '空欄で既定' }) : ''}
            ${ek === 'ABILITY' && efPartColor ? colorInput(`${epfx}.particleColor`, '粒子色') : ''}
            ${ek === 'ABILITY' && efPartDust ? numberInput(`${epfx}.particleSize`, '粒子サイズ (DUST用)', { min: 0.05, max: 4.0, step: 0.1 }) : ''}
            ${(ek === 'DAMAGE' || ek === 'IMPULSE' || ek === 'POTION' || ek === 'IGNITE' || ek === 'HEAL' || ek === 'TELEPORT') ? checkInput(`${epfx}.applyToSelf`, 'モブ自身に適用', { text: '選択対象ではなく自分に適用', tip: 'ONにするとSelectorで選んだプレイヤーではなくモブ自身にこの効果を適用します（例: 攻撃命中時の反動バックステップ、自己回復、自己バフ）。' }) : ''}
          </div>
        </div>`;
      }).join('') : '';

      return `<div class="subcard" style="margin-top:6px;background:rgba(255,255,255,0.02)">
        <div class="subcard-head">
          <strong>アクション #${ai + 1}: ${esc(aType)} (${esc(aTrig)}${isPipeline ? ` / ${esc(ac.anchor || 'SELF')}→${esc(aSel)}→効果${effs.length}` : ''})</strong>
          <div class="inline-actions">
            <button class="tiny-button danger" data-action="del-nested-arr" data-path="${spfx}.actions" data-index="${ai}">×</button>
          </div>
        </div>
        <div class="field-grid four">
          ${selectInput(`${apfx}.type`, '構成モード', ENUMS.motionActionType, { tip: 'PIPELINE（推奨）は「基準点→対象選択→任意の効果列」を自由に組み合わせられます。それ以外は素早く設定できる簡易プリセットです。' })}
          ${selectInput(`${apfx}.trigger`, '発動タイミング', ENUMS.motionActionTrigger, { tip: 'このステップ内のいつ実行するか。ON_START=開始時、ON_END=終了時、ON_CONDITION_MET=遷移条件達成時、ON_TICK=指定tick、EVERY_TICK=一定間隔、WHEN_EXPR=数式条件成立時。' })}
          ${aTrig === 'ON_TICK' ? numberInput(`${apfx}.triggerTick`, '発動tick', { min: 0, tip: 'ステップ開始から何tick目に実行するか（0が開始直後の最初のtick）。' }) : ''}
          ${aTrig === 'EVERY_TICK' ? numberInput(`${apfx}.repeatIntervalTicks`, '反復間隔 (tick)', { min: 1, tip: 'EVERY_TICK時に何tickごとに実行するか（1=毎tick、3=3tickごと）。' }) : ''}
          ${aTrig === 'WHEN_EXPR' ? textInput(`${apfx}.whenExpr`, '発動条件式 (whenExpr)', { mono: true, placeholder: '例: dist <= 4 && var_combo >= 1', tip: '結果が0より大きい（真）時だけアクションを実行します。比較(<=,>=,==,!=)と論理(&&,||,!)対応。変数: dist, hp, hp_ratio, mob_atk, t, step_tick, step_hit_count, total_hit_count, target_looking, var_変数名。' }) : ''}
          ${numberInput(`${apfx}.chance`, '発動確率 (0〜1)', { min: 0, max: 1, step: 0.05, tip: 'タイミングと条件を満たした際に実際に発動する確率（1.0=100%、0.5=50%）。' })}
          ${isPipeline ? selectInput(`${apfx}.anchor`, '① 基準点 (Anchor)', ENUMS.motionActionAnchor, { tip: '当たり判定や演出の中心となる座標。SELF=モブ足元、TARGET=ターゲット位置、LOCKED_POINT=前ステップのLOCK_POINTで記憶した座標（回避可能な遅延範囲攻撃に最適）。' }) : ''}
          ${isPipeline ? selectInput(`${apfx}.selector`, '② 対象選択 (Selector)', ENUMS.motionActionSelector, { tip: 'Anchor周辺から誰を対象に選ぶか。ARC=前方扇状、RING=円/ドーナツ、LINE=直線回廊、CURRENT_TARGET=現ターゲット、ALL_PLAYERS=範囲内全員、SELF=モブ自身、NONE=対象なし（座標記憶/変数/予兆表示用）。' }) : ''}
          ${(isPipeline && (aSel === 'ARC' || aSel === 'LINE' || aSel === 'CURRENT_TARGET') || isMeleeOrCleave || isLine || isGun || (isTele && (ac.telegraphShape === 'ARC' || ac.telegraphShape === 'LINE')) || isAb) ? exprNumInput(`${apfx}.range`, `${apfx}.rangeExpr`, '射程 / 距離', { placeholder: '例: 3.5 または 2 + t*4', tip: '前方扇状(ARC)・直線(LINE)・射撃の射程（ブロック）。数値でも数式（t: 0〜1 など）でも1欄で入力できます。' }) : ''}
          ${(isPipeline && (aSel === 'RING' || aSel === 'ALL_PLAYERS' || aSel === 'NONE') || isAoe || (isTele && (ac.telegraphShape === 'CIRCLE' || ac.telegraphShape === 'RING' || !ac.telegraphShape)) || isAb) ? exprNumInput(`${apfx}.radius`, `${apfx}.radiusExpr`, '半径', { placeholder: '例: 4.0 または t*7 + 1.5', tip: '円形/リング判定の外側半径（ブロック）。数値でも数式でも1欄で入力できます。' }) : ''}
          ${(isPipeline && (aSel === 'RING' || aSel === 'NONE') || isAoe || (isTele && ac.telegraphShape === 'RING')) ? exprNumInput(`${apfx}.minRadius`, `${apfx}.minRadiusExpr`, '内側除外半径', { placeholder: '0（ドーナツ用: 例 t*7）', tip: 'この半径より内側を除外します（0で通常の円、0より大きくするとドーナツ型リング）。数値・数式どちらも入力可。' }) : ''}
          ${(isPipeline && aSel === 'LINE' || isLine) ? exprNumInput(`${apfx}.width`, `${apfx}.widthExpr`, '判定幅', { placeholder: '例: 1.4', tip: '直線回廊(LINE)の横幅（ブロック）。中心線から左右 width/2 以内が命中範囲。数値・数式どちらも入力可。' }) : ''}
          ${(isPipeline && (aSel === 'ARC' || aSel === 'NONE') || isMeleeOrCleave || (isTele && ac.telegraphShape === 'ARC')) ? exprNumInput(`${apfx}.arcDegrees`, `${apfx}.arcDegreesExpr`, '前方角度 (度)', { placeholder: '例: 120', tip: '扇状判定(ARC)の合計角度（度）。120なら正面左右60度ずつ、360なら全周囲。数値・数式どちらも入力可。' }) : ''}
          ${isTele ? selectInput(`${apfx}.telegraphShape`, '予兆形状', ENUMS.motionTelegraphShape, { tip: '地面に表示する攻撃予兆パーティクルの形状。' }) : ''}
          ${(!isPipeline && !isTele && !isSelf) ? numberInput(`${apfx}.damage`, '固定ダメージ (0で倍率計算)', { min: 0, step: 0.5, tip: '与える固定ダメージ量。0にするとモブのattackDamage × 攻撃力倍率で計算されます。' }) : ''}
          ${(!isPipeline && !isTele && !isSelf && !isGun && Number(ac.damage || 0) <= 0) ? numberInput(`${apfx}.damageMultiplier`, '攻撃力倍率', { min: 0, step: 0.1, tip: '固定ダメージが0のとき、モブのattackDamageに掛ける倍率（例: 2.5 = 2.5倍の強攻撃）。' }) : ''}
          ${(isMeleeOrCleave || isAoe || isLine || isGun) ? numberInput(`${apfx}.knockback`, 'ノックバック (負で引き寄せ)', { step: 0.1, tip: '命中時の水平ノックバック強度。負の値にすると自分の方へ引き寄せます。' }) : ''}
          ${(isMeleeOrCleave || isAoe || isLine) ? numberInput(`${apfx}.knockbackUp`, '打ち上げY', { step: 0.05, tip: '命中時の上方向ノックバック強度（0.3〜0.5で軽く打ち上げ）。' }) : ''}
          ${(isMeleeOrCleave || isAoe || isLine || isProj || isGun) ? numberInput(`${apfx}.fireTicks`, '炎上時間 (tick)', { min: 0, tip: '命中した対象を燃やす時間（20tick = 1秒、0でなし）。' }) : ''}
          ${isSelf ? numberInput(`${apfx}.healAmount`, '自己回復量', { min: 0, step: 1, tip: 'モブ自身のHPを回復する量（最大HP上限）。' }) : ''}
          ${(isProj || isGun || isAb) ? numberInput(`${apfx}.count`, '発射/召喚数', { min: 1, max: 24, tip: '1回の発動で発射または召喚する数。' }) : ''}
          ${isProj ? textInput(`${apfx}.projectileType`, '飛翔体種別', { mono: true, placeholder: 'SMALL_FIREBALL / ARROW / SNOWBALL', tip: '発射するBukkit EntityType名。' }) : ''}
          ${isProj ? numberInput(`${apfx}.projectileSpeed`, '弾速', { min: 0.1, max: 4.0, step: 0.1, tip: '飛翔体の速度倍率。' }) : ''}
          ${(isProj || isGun) ? numberInput(`${apfx}.spreadDegrees`, '拡散角 (度)', { min: 0, max: 180, step: 2, tip: '複数発射時の扇状拡散角度（度）。' }) : ''}
          ${isProj ? selectInput(`${apfx}.aimMode`, '照準モード', ENUMS.motionAimMode, { tip: 'TARGET=ターゲット狙い、FACING=モブの正面/固定方向。' }) : ''}
          ${(isGun || isAb) ? textInput(`${apfx}.weaponId`, '参照武器ID', { mono: true, placeholder: '空欄でカスタム値', tip: '武器設定を引き継ぐ場合のweaponId。' }) : ''}
          ${isAb ? textInput(`${apfx}.abilityType`, 'アビリティ種別', { mono: true, placeholder: 'EXPLOSION / BEAM / SPAWN_MOBS など', tip: '呼び出す既存モブアビリティ種別名。' }) : ''}
          ${isAb ? textInput(`${apfx}.mobId`, '召喚モブID', { mono: true, placeholder: 'SPAWN_MOBS / SUMMON_DECOYS用', tip: '召喚系アビリティで出現させるmobId。' }) : ''}
        </div>
        ${accordion(`mob:mact:adv:${apfx}`, '詳細オプション (オフセット・対象数・視線・追加条件)', `
          <div class="field-grid four">
            ${aTrig !== 'WHEN_EXPR' ? textInput(`${apfx}.whenExpr`, '追加発動条件式 (whenExpr)', { mono: true, placeholder: '例: dist <= 4 && var_combo >= 1', tip: '結果が0より大きい（真）時だけ実行する追加ガード条件。' }) : ''}
            ${(isPipeline || isMeleeOrCleave || isAoe || isLine || isTele) ? exprNumInput(`${apfx}.offsetForward`, `${apfx}.offsetForwardExpr`, '前方オフセット', { placeholder: '0', tip: 'Anchor座標をモブの前方（＋）／後方（－）へずらす距離（数値・数式可）。' }) : ''}
            ${isPipeline && aSel !== 'NONE' && aSel !== 'SELF' ? selectInput(`${apfx}.sortBy`, 'ソート順', ENUMS.motionActionSortBy, { tip: '最大対象数で絞る前の優先順（近い順/遠い順/低HP順/ランダム）。' }) : ''}
            ${isPipeline && aSel !== 'NONE' && aSel !== 'SELF' ? numberInput(`${apfx}.maxTargets`, '最大対象数 (0で無制限)', { min: 0, tip: '1回の発動でヒットする最大プレイヤー数。0で無制限。' }) : ''}
            ${(isPipeline || isMeleeOrCleave || isAoe || isLine) ? checkInput(`${apfx}.hitOncePerTarget`, '同一ステップ1回のみヒット', { default: true, text: '連続多段ヒットを防止', tip: 'ONにするとEVERY_TICKの突進攻撃や拡大リングでも同じプレイヤーにはこのステップ中1回しか当たりません。' }) : ''}
            ${(isPipeline || isMeleeOrCleave || isAoe || isLine || isGun) ? checkInput(`${apfx}.requireLineOfSight`, '視線(LOS)必須', { text: '壁越しヒットを防止', tip: 'ONにすると壁越しにはヒットしません。' }) : ''}
            ${(!isTele && !isSelf) ? checkInput(`${apfx}.swingHand`, '腕振りモーション', { default: true, text: '発動時に腕を振る', tip: 'ONにすると実行時にモブが腕を振るアニメーションを再生します。' }) : ''}
          </div>
        `, { compact: true, defaultOpen: false })}
        ${isPipeline ? `<div style="margin-top:8px;padding-top:6px;border-top:1px dashed rgba(255,255,255,0.1)">
          <div class="inline-actions" style="justify-content:space-between;align-items:center;margin-bottom:4px">
            <span style="font-size:12px;opacity:.9"><strong>③ 実行効果列 (${effs.length})</strong> — 選択対象/Anchorに上から順適用</span>
            ${btn('add-nested-arr', '＋ 効果追加', 'secondary small', `data-path="${apfx}.effects" data-kind="motionActionEffect"`)}
          </div>
          ${effectCards || '<div class="muted-note" style="font-size:12px">DAMAGE / IMPULSE / POTION / LOCK_POINT / SET_VAR / PARTICLE_SHAPE 等を自由に組み合わせられます。</div>'}
        </div>
        ${accordion(`mob:mact:av:${apfx}`, 'アクション演出・サウンド / 追加演出キュー', `
          <div class="field-grid four" style="margin-bottom:8px">
            ${textInput(`${apfx}.sound`, '共通発動サウンド', { mono: true, datalist: 'dl-sounds', placeholder: '空欄でなし', tip: '効果列の実行完了時にAnchor位置で鳴らすサウンド（個別タイミングで鳴らす場合は効果列に SOUND を追加）。' })}
            ${aSoundOn ? numberInput(`${apfx}.soundVolume`, '音量', { min: 0, step: 0.1 }) : ''}
            ${aSoundOn ? numberInput(`${apfx}.soundPitch`, 'ピッチ (0.5-2.0)', { min: 0.5, max: 2.0, step: 0.1 }) : ''}
          </div>
          ${renderEffectCuesEditor(apfx, ac.effectCues, '追加演出キュー（遅延・継続・数式パーティクル対応）')}
        `, { compact: true, badge: (aCueCount > 0 || aSoundOn) ? `${aCueCount > 0 ? `キュー${aCueCount}` : ''}${aCueCount > 0 && aSoundOn ? ' / ' : ''}${aSoundOn ? '音あり' : ''}` : '未設定', badgeActive: aCueCount > 0 || aSoundOn, defaultOpen: false })}` : `<div class="field-grid four" style="margin-top:6px">
          ${textInput(`${apfx}.sound`, '発動サウンド', { mono: true, datalist: 'dl-sounds', placeholder: '空欄でなし' })}
          ${aSoundOn ? numberInput(`${apfx}.soundVolume`, '音量', { min: 0, step: 0.1 }) : ''}
          ${aSoundOn ? numberInput(`${apfx}.soundPitch`, 'ピッチ', { min: 0.5, max: 2.0, step: 0.1 }) : ''}
          ${textInput(`${apfx}.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles', placeholder: '空欄で既定/なし' })}
          ${aPartOn ? numberInput(`${apfx}.particleCount`, '粒子数', { min: 1, max: 64 }) : ''}
          ${aPartColor ? colorInput(`${apfx}.particleColor`, '粒子色') : ''}
          ${aPartDust ? numberInput(`${apfx}.particleSize`, '粒子サイズ', { min: 0.05, max: 4.0, step: 0.1 }) : ''}
        </div>
        ${accordion(`mob:mact:cues:${apfx}`, '追加演出キュー（遅延・継続・数式パーティクル対応）', renderEffectCuesEditor(apfx, ac.effectCues, '追加演出キュー'), { compact: true, badge: aCueCount > 0 ? `${aCueCount}件` : '0件', badgeActive: aCueCount > 0, defaultOpen: false })}`}
      </div>`;
    }).join('');

    const transitions = sp.transitions || [];
    const transitionCards = transitions.map((tr, ti) => {
      const tpfx = `${spfx}.transitions.${ti}`;
      return `<div class="field-grid four" style="margin-top:4px;align-items:end">
        ${textInput(`${tpfx}.whenExpr`, `遷移条件式 #${ti + 1} (whenExpr)`, { mono: true, placeholder: '例: dist <= 2.8 / step_hit_count >= 1 / hp_ratio < 0.5', tip: '毎tick評価され、結果が0より大きい（真）になった瞬間に即座に指定先へ遷移します。変数: dist, hp, hp_ratio, on_ground, los, target_looking, step_tick, t, step_hit_count, last_hit_count, total_hit_count, var_変数名。' })}
        ${selectInput(`${tpfx}.target`, '遷移先', ENUMS.motionStepTransition, { tip: '条件成立時の移動先。NEXT=次のステップ、ABORT=モーション全体を中断、JUMP_STEP=指定stepIdへジャンプ、LOOP_STEP=このステップを最初から反復、RESTART=先頭ステップへ戻る。' })}
        ${tr.target === 'JUMP_STEP' ? textInput(`${tpfx}.targetStepId`, 'ジャンプ先 stepId', { mono: true, tip: '遷移先のステップに設定した「ステップID (stepId)」を入力します。' }) : '<div></div>'}
        <div><button class="tiny-button danger" data-action="del-nested-arr" data-path="${spfx}.transitions" data-index="${ti}">削除</button></div>
      </div>`;
    }).join('');

    return `<div class="subcard">
      <div class="subcard-head">
        <strong>ステップ ${esc(stepLabel)} (${Number(sp.durationTicks || 1)}t / アクション:${actions.length})</strong>
        <div class="inline-actions">
          <button class="tiny-button" data-action="move-nested-arr" data-path="${pfx}.steps" data-index="${si}" data-dir="-1" title="上へ"${si === 0 ? ' disabled' : ''}>↑</button>
          <button class="tiny-button" data-action="move-nested-arr" data-path="${pfx}.steps" data-index="${si}" data-dir="1" title="下へ"${si === steps.length - 1 ? ' disabled' : ''}>↓</button>
          <button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.steps" data-index="${si}">×</button>
        </div>
      </div>
      <div class="field-grid four">
        ${textInput(`${spfx}.stepId`, 'ステップID (分岐先用)', { mono: true, placeholder: '任意 (例: approach)', tip: '遷移ルールの JUMP_STEP からジャンプ先として指定するための識別名（任意）。' })}
        ${selectInput(`${spfx}.kind`, '動きの種類', ENUMS.motionStepKind, { tip: 'IMPULSE/VELOCITY=指定ベクトル移動、NAVIGATE=障害物を避けて経路追従/離脱、HOLD_RANGE=適正距離を維持、ORBIT=旋回、STOP_TELEGRAPH=停止して溜め、IDLE=自然な待機、TELEPORT=瞬間移動、FORMULA_VELOCITY=数式で自由移動。' })}
        ${!isTeleport ? numberInput(`${spfx}.durationTicks`, '最大継続時間 (tick)', { min: 1, hint: ticks(sp.durationTicks), tip: 'このステップが続く最大時間（20tick = 1秒）。遷移条件が先に成立した場合はそれより早く次へ進みます。' }) : ''}
        ${!isTelegraph ? checkInput(`${spfx}.faceTarget`, 'ターゲット基準', { default: true, text: '毎tickターゲット方向を追従', tip: 'ON=毎tickターゲットの現在方向を基準に前進・判定します。OFF=開始時に記憶した固定方向へ直進・攻撃します（避けられる突進攻撃向き）。' }) : ''}
        ${checkInput(`${spfx}.lockDirectionOnStart`, '開始時に方向固定', { text: 'このステップ開始時の向きを記憶', tip: 'ONにすると、このステップが始まった瞬間のターゲット方向を固定方向として記憶します。次ステップで「ターゲット基準」をOFFにすると、その記憶方向へ突進します。' })}
        ${checkInput(`${spfx}.rotateBody`, '体の向きを合わせる', { text: '進行/固定方向へモブを回転', tip: 'ONにするとモブの体の向き（Yaw）をターゲットまたは固定方向へ同期させます。' })}
        ${checkInput(`${spfx}.noGravity`, '無重力 (空中維持)', { text: 'ステップ中のみ重力を無効化', tip: 'ONにするとこのステップ中だけモブの重力を無効化します（ステップ終了・死亡・アリーナ終了時に自動復元）。' })}
        ${isTeleport ? checkInput(`${spfx}.safeCheck`, '安全チェック', { default: true, text: '壁・窒息を避けて移動', tip: 'ONにするとブロックの壁手前で止まり、移動先が窒息しない空間の場合のみテレポートします。' }) : ''}
        ${isNavigate ? numberInput(`${spfx}.speedMultiplier`, '移動速度倍率', { min: 0.1, max: 4.0, step: 0.1, tip: 'NAVIGATE時の経路移動速度倍率（1.0=通常速度、1.35=速く接近）。' }) : ''}
        ${isNavigate ? numberInput(`${spfx}.forward`, '方向 (+接近 / -離脱)', { step: 0.5, tip: '0以上でターゲットへ接近、負の値にするとターゲットと逆方向へ経路探索で離脱します。' }) : ''}
        ${isHoldRange ? numberInput(`${spfx}.preferredRange`, '維持する距離 (m)', { min: 0.5, step: 0.5, tip: 'HOLD_RANGE時にモブが保とうとするターゲットとの距離（ブロック）。遠ければ接近し、近ければ後退します。' }) : ''}
        ${!isTelegraph && !isTeleport && !isNavigate ? selectInput(`${spfx}.mode`, '速度適用モード', ENUMS.motionVelocityMode, { tip: 'SET=速度を上書き、ADD=現在速度に加算、BLEND=現在速度から滑らかに補間。' }) : ''}
        ${isBlend ? numberInput(`${spfx}.blendFactor`, '補間率 (0.05〜1.0)', { min: 0.05, max: 1.0, step: 0.05, tip: 'BLEND時の追従の強さ。小さいほど慣性が強く滑らか、1.0に近いほど即座に目標速度になります。' }) : ''}
        ${!isTelegraph && !isTeleport && !isNavigate ? checkInput(`${spfx}.keepVelocityY`, '落下速度(Y)を維持', { text: '垂直速度を上書きしない', tip: 'ONにすると上下の速度(Y)を上書きせず、重力やジャンプの自然な軌道を維持します。' }) : ''}
        ${(isVec || isTeleport) ? numberInput(`${spfx}.forward`, '前後 (forward)', { step: 0.1, tip: 'ターゲット方向への速度（またはテレポート距離）。正で前進、負で後退（例: -0.9でバックステップ）。' }) : ''}
        ${(isVec || isTeleport) ? numberInput(`${spfx}.right`, '左右 (right)', { step: 0.1, tip: 'ターゲット方向に対して右（＋）／左（－）への速度または距離。' }) : ''}
        ${(isVec || isTeleport) ? numberInput(`${spfx}.up`, '上下 (up)', { step: 0.1, tip: '上方向（＋）／下方向（－）の速度または距離。0.35で小ジャンプ、0.85で大跳躍。' }) : ''}
        ${!isTelegraph && !isNavigate ? checkInput(`${spfx}.alternateRight`, '左右交互反転', { text: '左右方向を交互に反転', tip: 'ONにするとステップ開始時や指定間隔ごとに right の左右方向を自動で反転します（ジグザグ・旋回向き）。' }) : ''}
        ${!isTelegraph && !isTeleport && !isNavigate && sp.alternateRight && Number(sp.durationTicks || 1) > 1 ? numberInput(`${spfx}.flipIntervalTicks`, '反転間隔 (tick)', { min: 1, hint: ticks(sp.flipIntervalTicks), tip: '左右交互反転を切り替える間隔（20tick = 1秒）。' }) : ''}
      </div>
      ${hasEarlyExit ? `<div class="field-grid four" style="margin-top:8px">
        ${numberInput(`${spfx}.stopWhenDistanceLte`, '接近終了距離 (<= m, 旧互換)', { min: 0, step: 0.2, tip: 'ターゲットとの距離がこの値以下になったら即遷移（通常は下の「遷移ルール」で dist <= 2.8 と書く方が統一的でおすすめです）。' })}
        ${numberInput(`${spfx}.stopWhenDistanceGte`, '離脱終了距離 (>= m, 旧互換)', { min: 0, step: 0.2, tip: 'ターゲットとの距離がこの値以上になったら即遷移。' })}
        ${checkInput(`${spfx}.stopOnGround`, '着地で終了 (旧互換)', { text: '接地したら即次へ遷移', tip: '着地したら即遷移（遷移ルールでは on_ground == 1 で表現できます）。' })}
        ${selectInput(`${spfx}.onConditionMet`, '旧条件達成時の遷移', ENUMS.motionStepTransition, { tip: '上の旧互換条件を満たした時の遷移先。' })}
        ${sp.onConditionMet === 'JUMP_STEP' ? textInput(`${spfx}.nextStepId`, 'ジャンプ先 stepId', { mono: true, tip: '条件達成時にジャンプする先ステップの stepId。' }) : ''}
      </div>` : ''}
      ${isFormula ? `<div class="field-grid three" style="margin-top:8px">
        ${textInput(`${spfx}.forwardExpr`, '前進式 (forwardExpr)', { mono: true, placeholder: '0.24' })}
        ${textInput(`${spfx}.rightExpr`, '右方向式 (rightExpr)', { mono: true, placeholder: 'sin(step_sec*4)*0.28' })}
        ${textInput(`${spfx}.upExpr`, '上方向式 (upExpr)', { mono: true, placeholder: '0.04 + cos(step_sec*5)*0.06' })}
      </div>
      <div class="muted-note" style="margin-top:6px;line-height:1.5">
        <div><strong>モブ自身の値:</strong> <code>hp</code>(現在HP), <code>hp_ratio</code>(HP割合 0〜1), <code>on_ground</code>(接地 1/0), <code>alive_ticks</code>(生存tick), <code>ox..oz</code>/<code>mx..mz</code>/<code>zx..zz</code>(モブ足元), <code>mex..mez</code>/<code>zex..zez</code>(モブ目線), <code>mdx..mdz</code>/<code>zdx..zdz</code>(モブ視線)</div>
        <div><strong>ターゲットプレイヤーの値:</strong> <code>px..pz</code>(足元), <code>pex..pez</code>(目線), <code>pdx..pdz</code>(視線), <code>prx..puz</code>(右・上) ※プレイヤー不在時はモブ位置にフォールバック</div>
        <div><strong>距離・時間・倍率:</strong> <code>dist</code>(モブ↔ターゲット距離), <code>los</code>(視線通し 1/0), <code>step_tick</code>/<code>tick</code>, <code>step_sec</code>/<code>sec</code>, <code>t</code>(0〜1) ／ <code>power</code> と <code>sign</code>(rightExprのみ) は式の結果に<strong>自動乗算</strong>されます</div>
      </div>
      ${renderFormulaFunctionsDetails()}` : ''}
      <div class="field-grid four" style="margin-top:8px">
        ${textInput(`${spfx}.sound`, '開始サウンド', { mono: true, datalist: 'dl-sounds', placeholder: '空欄でなし' })}
        ${soundOn ? numberInput(`${spfx}.soundVolume`, '音量', { min: 0, step: 0.1 }) : ''}
        ${soundOn ? numberInput(`${spfx}.soundPitch`, 'ピッチ (0.5-2.0)', { min: 0.5, max: 2.0, step: 0.1 }) : ''}
        ${textInput(`${spfx}.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles', placeholder: '空欄でなし' })}
        ${partOn ? numberInput(`${spfx}.particleCount`, '粒子数', { min: 1, max: 64 }) : ''}
        ${partColor ? colorInput(`${spfx}.particleColor`, '粒子色') : ''}
        ${partDust ? numberInput(`${spfx}.particleSize`, '粒子サイズ', { min: 0.05, max: 4.0, step: 0.1 }) : ''}
      </div>
      <div style="margin-top:6px">
        ${accordion(`mob:mstep:cues:${spfx}`, 'ステップ追加演出キュー（遅延・継続・数式パーティクル対応）', renderEffectCuesEditor(spfx, sp.effectCues, 'ステップ追加演出キュー'), { compact: true, badge: (sp.effectCues || []).length > 0 ? `${(sp.effectCues || []).length}件` : '0件', badgeActive: (sp.effectCues || []).length > 0, defaultOpen: false })}
      </div>
      <div style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.08)">
        <div class="inline-actions" style="justify-content:space-between;align-items:center;margin-bottom:4px">
          <strong style="font-size:12px">遷移・終了設定 (ルール:${transitions.length})</strong>
          ${btn('add-nested-arr', '＋ 遷移ルール追加', 'secondary small', `data-path="${spfx}.transitions" data-kind="motionStepTransition"`)}
        </div>
        <div class="field-grid four" style="margin-bottom:4px">
          ${selectInput(`${spfx}.onTimeout`, '時間切れ時の遷移', ENUMS.motionStepTransition, { tip: '最大継続時間に達した時の遷移先。接近ステップで ABORT にすると、時間内に届かなかった時に空振りせずモーションを中断します。' })}
          ${sp.onTimeout === 'JUMP_STEP' ? textInput(`${spfx}.timeoutStepId`, '時間切れジャンプ先 stepId', { mono: true, tip: '時間切れ時にジャンプする先ステップの stepId。' }) : ''}
        </div>
        ${transitionCards || '<div class="muted-note" style="font-size:12px">早期終了・分岐が必要な場合のみ追加: 例 <code>dist <= 2.8</code>（接近で次へ）、<code>on_ground == 1</code>（着地で次へ）、<code>step_hit_count >= 1</code>（ヒット確認で強派生）。</div>'}
      </div>
      <div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08)">
        <div class="inline-actions" style="justify-content:space-between;align-items:center;margin-bottom:4px">
          <strong style="font-size:12px">ステップ内アクション・攻撃 (${actions.length})</strong>
          ${btn('add-nested-arr', '＋ 攻撃/アクション追加', 'secondary small', `data-path="${spfx}.actions" data-kind="motionStepAction"`)}
        </div>
        ${actionCards || '<div class="muted-note" style="font-size:12px">基準点(Anchor)→対象選択(Selector)→効果列(Effects)で攻撃・予兆・変数・座標記憶を自由に構築できます。</div>'}
      </div>
    </div>`;
  }).join('');

  return `${presetBar}
  ${segment('基本設定', `
    <div class="field-grid three">
      ${textInput(`${pfx}.styleId`, 'スタイルID', { mono: true, tip: 'モブの「行動モーションルール」や「基本モーションスタイル」から参照する識別ID（半角英数字・アンダースコア推奨）。' })}
      ${textInput(`${pfx}.displayName`, '表示名', { tip: 'エディタ上の一覧や選択肢に表示される分かりやすい名前。' })}
      ${textInput(`${pfx}.description`, 'メモ・説明', { tip: 'どんな挙動・コンボかの管理用メモ。' })}
      ${checkInput(`${pfx}.loop`, 'ループ再生', { text: '終了後に待機せず先頭から繰り返す', tip: 'ONにすると最終ステップ完了後、間隔を空けずにすぐステップ#1から繰り返します（常時ホバーや旋回向き）。' })}
      ${!st.loop ? numberInput(`${pfx}.defaultIntervalTicks`, '既定間隔 (tick)', { min: 5, hint: ticks(st.defaultIntervalTicks), tip: 'モブ側のルールで間隔を未指定（0）にした場合に使われる再発動までのクールダウン（20tick = 1秒）。' }) : ''}
      ${numberInput(`${pfx}.defaultPower`, '既定強度倍率', { min: 0.1, max: 4.0, step: 0.1, tip: 'モブ側のルールで強度倍率を未指定にした場合に使われる移動・跳躍・テレポートの既定倍率（1.0が標準）。' })}
      ${checkInput(`${pfx}.suppressVanillaAttack`, '通常近接を抑制', { text: 'このモーション実行中はバニラ通常攻撃を無効化', tip: 'ONにするとこのカスタムモーション実行中のバニラ近接ヒットをキャンセルします。独自の溜め攻撃・強撃モーション中に通常パンチが割り込むのを防ぎます。' })}
      ${checkInput(`${pfx}.pausePathfinding`, '経路追従を一時停止', { text: 'モーション中の通常AI移動を抑止（NAVIGATEステップ除く）', tip: 'ONにするとモーション実行中は通常AIの経路追従を止めます（NAVIGATEステップのみ移動可能）。溜め・後退・空中移動がAI移動に上書きされるのを防ぎます。' })}
    </div>
  `)}
  <div class="section-title" style="margin-top:12px">
    <div><h2>ステップ列 (${steps.length})</h2><p>上から順番に実行されます（遷移ルールで早期終了や分岐も可能）</p></div>
    ${btn('add-nested-arr', '＋ ステップ追加', 'secondary small', `data-path="${pfx}.steps" data-kind="motionStep"`)}
  </div>
  ${stepCards || '<div class="muted-row">ステップがありません。上のボタンか雛形から追加してください。</div>'}
  <div style="margin-top:12px">${renderRawJsonEditor(`motion-style-${i}`, pfx, st, 'カスタムモーション JSON直書き編集 / 貼付', false)}</div>`;
}

function renderMobMotionRulesEditor(pfx, rules) {
  const list = rules || [];
  const customIds = new Set(contentArr('motionStyles').filter(s => s && s.styleId).map(s => String(s.styleId).toUpperCase()));
  const rows = list.map((r, ri) => {
    const rpfx = `${pfx}.motionRules.${ri}`;
    const styleVal = String(r.style || 'LEAP_CHASE').toUpperCase();
    const trigVal = String(r.trigger || 'TICK').toUpperCase();
    const isCustom = customIds.has(styleVal);
    const usesInterval = isCustom || ['LEAP_CHASE', 'ZIGZAG', 'CHARGE_DASH', 'HOPPING', 'BLINK_STEP'].includes(styleVal);
    const condBadges = [
      trigVal !== 'TICK' ? `トリガー:${trigVal}` : '',
      r.exclusive ? '排他' : '同時',
      `優先:${Number(r.priority || 0)}`,
      (Number(r.minDamageTaken || 0) > 0 || Number(r.maxDamageTaken || 0) > 0) ? `被ダメ:${r.minDamageTaken || 0}〜${r.maxDamageTaken || '∞'}` : '',
      (Number(r.minHealth || 0) > 0 || Number(r.maxHealth || 0) > 0) ? `HP:${r.minHealth || 0}〜${r.maxHealth || '∞'}` : '',
      (Number(r.minHealthPercent || 0) > 0 || Number(r.maxHealthPercent ?? 100) < 100) ? `HP%:${r.minHealthPercent ?? 0}〜${r.maxHealthPercent ?? 100}%` : '',
      (Number(r.minDistance || 0) > 0 || Number(r.maxDistance || 0) > 0) ? `距離:${r.minDistance || 0}〜${r.maxDistance || '∞'}m` : '',
      r.whenExpr ? '数式あり' : ''
    ].filter(Boolean).join(' · ');
    return `<div class="subcard">
      <div class="subcard-head">
        <strong>ルール #${ri + 1}: ${esc(r.label || r.style || 'LEAP_CHASE')} <span class="hint">(${esc(condBadges)})</span></strong>
        <div class="inline-actions">
          <button class="tiny-button" data-action="move-nested-arr" data-path="${pfx}.motionRules" data-index="${ri}" data-dir="-1" title="上へ"${ri === 0 ? ' disabled' : ''}>↑</button>
          <button class="tiny-button" data-action="move-nested-arr" data-path="${pfx}.motionRules" data-index="${ri}" data-dir="1" title="下へ"${ri === list.length - 1 ? ' disabled' : ''}>↓</button>
          <button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.motionRules" data-index="${ri}">×</button>
        </div>
      </div>
      <div class="field-grid four">
        ${selectInput(`${rpfx}.trigger`, '発動トリガー', ENUMS.motionRuleTrigger, { tip: 'このモーションルールをいつ判定・起動するか。TICK=一定間隔ごとに判定、DAMAGE=モブがダメージを受けた瞬間に判定、ATTACK=モブが近接攻撃を当てた瞬間に判定。' })}
        ${selectInput(`${rpfx}.style`, 'モーションスタイル', motionStyleChoices(false), { tip: '実行する動きのスタイル。上部の「カスタムモーション」タブで自作したテンプレートもここに表示され選択できます。' })}
        ${textInput(`${rpfx}.label`, 'ルール名 (任意)', { placeholder: '被弾時バックステップ / 接近強撃コンボ', tip: 'エディタ上で見分けやすくするための管理用メモ名（ゲーム挙動には影響しません）。' })}
        ${numberInput(`${rpfx}.priority`, '優先度', { step: 1, tip: '数値が大きいルールから先に評価されます。「排他」ONのルールが発動すると、より優先度の低いルールはスキップされます。' })}
        ${checkInput(`${rpfx}.exclusive`, '排他 (他ルールを止める)', { text: '発動時は後続ルールをスキップ', tip: 'ONにすると、このルールが発動したtickでは優先度の低い他のモーションルールを実行しません。' })}
        ${usesInterval ? numberInput(`${rpfx}.intervalTicks`, '発動間隔 / CD (tick)', { min: 5, hint: ticks(r.intervalTicks), tip: '再発動までのクールダウン時間（20tick = 1秒）。DAMAGE/ATTACKトリガー時の連続発動防止にも使われます。' }) : ''}
        ${styleVal !== 'STANDARD' ? numberInput(`${rpfx}.power`, '強度倍率', { min: 0.1, max: 4.0, step: 0.1, tip: '移動速度・跳躍力・テレポート距離に掛ける倍率（1.0が標準）。' }) : ''}
        ${styleVal === 'STRAFE_RANGED' ? numberInput(`${rpfx}.preferredRange`, '適正距離 (m)', { min: 2, max: 32, step: 0.5, tip: 'STRAFE_RANGED時にターゲットと維持しようとする距離（ブロック）。' }) : ''}
        ${numberInput(`${rpfx}.chance`, '発動確率 (0〜1)', { min: 0, max: 1, step: 0.05, tip: '条件をすべて満たした際に実際に発動する確率（1.0 = 100%、0.3 = 30%）。' })}
      </div>
      ${accordion(`mob:mrule:cond:${pfx}:${ri}`, '発動条件 (被ダメ・HP・距離・視線・数式・汎用条件)', `
        <div class="field-grid four">
          ${trigVal === 'DAMAGE' ? numberInput(`${rpfx}.minDamageTaken`, '最小被ダメージ量', { min: 0, step: 0.5, tip: '1回の被弾でこのダメージ以上を受けた時のみ発動します（0で下限なし）。例: 4.0 で強い攻撃を受けた時だけ反応。' }) : ''}
          ${trigVal === 'DAMAGE' ? numberInput(`${rpfx}.maxDamageTaken`, '最大被ダメージ量 (0=無制限)', { min: 0, step: 0.5, tip: '1回の被弾ダメージがこの値以下の時のみ発動します（0で上限なし）。' }) : ''}
          ${numberInput(`${rpfx}.minHealth`, '最小HP (実数値)', { min: 0, step: 1, tip: 'モブの現在HP（実数値）がこの値以上の時のみ発動します（0で下限なし）。' })}
          ${numberInput(`${rpfx}.maxHealth`, '最大HP (実数値 / 0=無制限)', { min: 0, step: 1, tip: 'モブの現在HP（実数値）がこの値以下の時のみ発動します（0で上限なし）。例: 10 で残りHP10以下の時だけ発動。' })}
          ${numberInput(`${rpfx}.minHealthPercent`, '最小HP (%)', { min: 0, max: 100, step: 5, tip: 'モブの現在HP割合（0〜100%）がこの値以上の時のみ発動します。' })}
          ${numberInput(`${rpfx}.maxHealthPercent`, '最大HP (%)', { min: 0, max: 100, step: 5, tip: 'モブの現在HP割合（0〜100%）がこの値以下の時のみ発動します（例: 50でHP半分以下）。' })}
          ${numberInput(`${rpfx}.minDistance`, '最小距離 (m)', { min: 0, step: 0.5, tip: 'ターゲットとの距離がこの値（ブロック）以上の時のみ発動します（0で下限なし）。' })}
          ${numberInput(`${rpfx}.maxDistance`, '最大距離 (m / 0=無制限)', { min: 0, step: 0.5, tip: 'ターゲットとの距離がこの値（ブロック）以下の時のみ発動します（0で上限なし）。' })}
          ${triBoolInput(`${rpfx}.requireOnGround`, '接地状態', { tip: '自動=問わない、true=地面にいる時のみ発動、false=空中にいる時のみ発動。' })}
          ${triBoolInput(`${rpfx}.requireLineOfSight`, '視線通過', { tip: '自動=問わない、true=壁を挟まずターゲットが見えている時のみ、false=壁越し・視線外の時のみ。' })}
          ${triBoolInput(`${rpfx}.targetLookingAtMob`, '敵がこちらを向いている', { tip: '自動=問わない、true=ターゲットプレイヤーがモブの方を見ている時のみ、false=目を逸らしている時のみ。' })}
          ${numberInput(`${rpfx}.minAliveTicks`, '最小生存時間 (tick)', { min: 0, tip: 'スポーンからこの時間（20tick=1秒）以上経過した後にのみ発動します。' })}
          ${numberInput(`${rpfx}.maxAliveTicks`, '最大生存時間 (0=無制限)', { min: 0, tip: 'スポーンからこの時間以内のみ発動します（0で無制限）。' })}
        </div>
        <div style="margin-top:8px">
          ${textInput(`${rpfx}.whenExpr`, '数式条件 (whenExpr)', { mono: true, placeholder: '例: damage_taken >= 4 && hp <= 12 && dist <= 6', tip: '結果が0より大きい（真）時のみ発動します。比較(<=,>=,<,>,==,!=)と論理(&&,||,!)対応。使える変数: damage_taken(今回受けたダメージ), hp(現在HP), max_hp, hp_ratio(0〜1), dist(距離), on_ground(1/0), los(1/0), target_looking(1/0), alive_ticks, var_変数名。' })}
        </div>
        ${renderConditionEditor(`${rpfx}.condition`, r.condition, '追加条件 (変数・ラウンド等)', '条件一致時にこのモーションを実行', false)}
      `, { compact: true, defaultOpen: false })}
    </div>`;
  }).join('');
  return `<div class="section-title" style="margin-top:10px">
    <div><h2>行動モーションルール (${list.length})</h2><p>条件を満たすルールを複数重ね掛けできます（排他ONで優先度順に1つだけ切替）。独自の攻撃・移動テンプレートは上部の「カスタムモーション」タブで作成でき、ここから選択できます（<a href="./motion-guide.html" target="_blank" rel="noopener">ガイドを見る ↗</a>）。</p></div>
    ${btn('add-nested-arr', '＋ ルール追加', 'secondary small', `data-path="${pfx}.motionRules" data-kind="mobMotionRule"`)}
  </div>
  ${rows || '<div class="muted-row">ルールなし（上の基本モーションスタイルのみ使用）。</div>'}
  <div style="margin-top:8px">${renderRawJsonEditor(`mob-mrules-${pfx}`, `${pfx}.motionRules`, list, '行動モーションルール JSON直書き編集', true)}</div>`;
}

function defaultMobGunAttack() {
  return {
    weaponId: allWeapons()[0]?.weaponId || '',
    equipWeaponInHand: true,
    cooldownTicks: -1,
    distance: -1,
    damage: -1,
    knockback: -1,
    pelletCount: -1,
    spreadDegrees: -1,
    burstCount: -1,
    burstIntervalTicks: -1,
    fireTicks: -1,
    explosionRadius: -1,
    explosionDamage: -1,
    targetMode: 'NEAREST',
    requireLineOfSight: true,
    sound: '',
    soundVolume: -1,
    soundPitch: -1,
    particle: '',
    particleColor: '',
    particleSize: -1,
    onHitPotionEffects: [],
    effectCues: []
  };
}

function renderMobGunEditor(gunPath, gun) {
  const g = gun || {};
  const showBurstInterval = g.burstCount == null || Number(g.burstCount) < 0 || Number(g.burstCount) > 1;
  const showExplosionDamage = g.explosionRadius == null || Number(g.explosionRadius) !== 0;
  const soundOn = isSoundNotNone(g.sound);
  const partColorable = isColorableParticle(g.particle, g.particleColor);
  const partDustSized = isDustSizedParticle(g.particle);
  return `
    <div class="field-grid three" style="margin-top:8px">
      ${selectInput(`${gunPath}.weaponId`, '使用する銃', [['', '-- カスタム (銃IDなし) --'], ...weaponChoices(true)], { tip: '選択した銃の見た目・性能（-1/空欄の項目）を継承して撃ちます。' })}
      ${g.weaponId ? checkInput(`${gunPath}.equipWeaponInHand`, '銃を手に持つ', { text: 'スポーン時にメインハンドに自動装備', tip: '選択した銃のアイテムをゾンビの右手に持たせます。' }) : ''}
      ${selectInput(`${gunPath}.targetMode`, 'ターゲット方式', ['NEAREST', 'ALL'], { tip: 'NEAREST=最寄りの生存プレイヤー1人、ALL=射程内の全員。' })}
      ${checkInput(`${gunPath}.requireLineOfSight`, '視線判定', { text: '視線が通る時のみ射撃', tip: '壁越しに撃たないようにします。' })}
    </div>
    <div class="section-title" style="margin-top:12px"><div><h2>射撃パラメータ (-1 で銃の設定を継承)</h2></div></div>
    <div class="field-grid four">
      ${numberInput(`${gunPath}.cooldownTicks`, '射撃間隔 (tick)', { min: -1, hint: (g.cooldownTicks ?? -1) >= 0 ? ticks(g.cooldownTicks) : '銃の設定を使用' })}
      ${numberInput(`${gunPath}.distance`, '射程距離', { min: -1, step: 1 })}
      ${numberInput(`${gunPath}.damage`, 'ダメージ', { min: -1, step: 0.5 })}
      ${numberInput(`${gunPath}.knockback`, 'ノックバック (-1でなし)', { min: -1, step: 0.1 })}
      ${numberInput(`${gunPath}.pelletCount`, 'ペレット数 (散弾)', { min: -1 })}
      ${numberInput(`${gunPath}.spreadDegrees`, '拡散ブレ角度', { min: -1, step: 0.5, tip: '大きくすると弾がばらけて当たりにくくなります。' })}
      ${numberInput(`${gunPath}.burstCount`, 'バースト連射数', { min: -1 })}
      ${showBurstInterval ? numberInput(`${gunPath}.burstIntervalTicks`, 'バースト間隔 (tick)', { min: -1, hint: (g.burstIntervalTicks ?? -1) > 0 ? ticks(g.burstIntervalTicks) : '銃の設定を使用' }) : ''}
    </div>
    <div class="section-title" style="margin-top:12px"><div><h2>特殊効果・爆発 (-1 で銃の設定を継承)</h2></div></div>
    <div class="field-grid three">
      ${numberInput(`${gunPath}.fireTicks`, '炎上時間 (tick)', { min: -1, hint: (g.fireTicks ?? -1) >= 0 ? ticks(g.fireTicks) : '銃の設定を使用' })}
      ${numberInput(`${gunPath}.explosionRadius`, '着弾爆発半径 (0でなし)', { min: -1, step: 0.5 })}
      ${showExplosionDamage ? numberInput(`${gunPath}.explosionDamage`, '爆発ダメージ (0で通常ダメ)', { min: -1, step: 0.5 }) : ''}
    </div>
    ${renderWeaponPotionEffects(gunPath, g.onHitPotionEffects, '命中時ポーション効果はありません（空欄時は銃の設定を継承）。')}
    <div class="section-title" style="margin-top:12px"><div><h2>演出・サウンド (空欄 / -1 で銃の設定を継承)</h2></div></div>
    <div class="field-grid four">
      ${textInput(`${gunPath}.particle`, '弾道パーティクル', { mono: true, datalist: 'dl-particles' })}
      ${partColorable ? colorInput(`${gunPath}.particleColor`, 'パーティクル色') : ''}
      ${partDustSized ? numberInput(`${gunPath}.particleSize`, '粒子サイズ (-1で継承)', { min: -1, max: 4, step: 0.1 }) : ''}
      ${textInput(`${gunPath}.sound`, '射撃サウンド', { mono: true, datalist: 'dl-sounds' })}
      ${soundOn ? numberInput(`${gunPath}.soundVolume`, '音量', { min: -1, step: 0.05 }) : ''}
      ${soundOn ? numberInput(`${gunPath}.soundPitch`, 'ピッチ (0.5-2.0)', { min: -1, max: 2, step: 0.05 }) : ''}
    </div>
    ${renderEffectCuesEditor(gunPath, g.effectCues, '銃撃演出キュー')}
  `;
}

function renderMobItemEditor(prefix, title, slotMap, slots, subtitle = '', mobIdx = null, mobObj = null) {
  const slotLabels = {
    mainhand: '右手 (mainhand)',
    offhand: '左手 (offhand)',
    helmet: '頭 (helmet)',
    chestplate: '胴 (chestplate)',
    leggings: '脚 (leggings)',
    boots: '足 (boots)'
  };
  const rows = slots.map(slot => {
    const label = slotLabels[slot] || slot;
    const item = slotMap?.[slot];
    const supportsGunMode = mobObj != null && slot === 'mainhand';
    const isGunMode = supportsGunMode && !!mobObj.gunAttack;

    if (!item && !isGunMode) {
      return `<div class="subcard"><div class="subcard-head"><strong>${esc(label)} · 未装備</strong><div class="inline-actions"><button class="button secondary small" data-action="init-mob-item" data-path="${prefix}.${slot}">＋ 装備を設定</button>${supportsGunMode ? `<button class="button secondary small" data-action="toggle-mob-sub" data-mob="${mobIdx}" data-field="gunAttack">＋ 銃を持たせる (銃モード)</button>` : ''}</div></div></div>`;
    }

    if (isGunMode) {
      const gunPath = `content.mobs.${mobIdx}.gunAttack`;
      return `<div class="subcard">
        <div class="subcard-head">
          <strong>スロット: ${esc(slot)} · 銃モード</strong>
          <div class="inline-actions">
            <select class="control" style="width:auto;min-width:190px;padding:4px 8px" data-mob-mainhand-mode="${mobIdx}">
              <option value="ITEM">普通のアイテム</option>
              <option value="GUN" selected>銃モード（定期射撃）</option>
            </select>
            <button class="tiny-button danger" data-action="clear-mob-mainhand" data-mob="${mobIdx}">解除</button>
          </div>
        </div>
        ${renderMobGunEditor(gunPath, mobObj.gunAttack)}
      </div>`;
    }

    const enchEntries = Object.entries(item.enchantments || {});
    const enchHtml = enchEntries.map(([ek, ev]) => `<div class="field-grid three" style="margin-top:6px">
      <input class="control mono" data-ench-key="${prefix}.${slot}" data-old-key="${esc(ek)}" value="${esc(ek)}" placeholder="SHARPNESS">
      <input class="control mono" type="number" min="1" data-ench-val="${prefix}.${slot}.${ek}" value="${esc(ev)}">
      <button class="tiny-button danger" data-action="del-mob-ench" data-path="${prefix}.${slot}" data-key="${esc(ek)}">×</button>
    </div>`).join('');
    return `<div class="subcard">
      <div class="subcard-head">
        <strong>スロット: ${esc(slot)}</strong>
        <div class="inline-actions">
          ${supportsGunMode ? `<select class="control" style="width:auto;min-width:190px;padding:4px 8px" data-mob-mainhand-mode="${mobIdx}">
            <option value="ITEM" selected>普通のアイテム</option>
            <option value="GUN">銃モード（定期射撃）</option>
          </select>` : ''}
          <button class="tiny-button danger" data-action="clear-mob-item" data-path="${prefix}.${slot}">解除</button>
        </div>
      </div>
      <div class="field-grid three">
        ${textInput(`${prefix}.${slot}.material`, '素材', { mono: true, datalist: 'dl-materials', tip: '装備アイテムのMaterial名。' })}
        ${textInput(`${prefix}.${slot}.displayName`, '表示名', { tip: '任意のアイテム表示名。' })}
        ${String(item.material || '').toUpperCase().startsWith('LEATHER_') ? textInput(`${prefix}.${slot}.leatherColor`, '革防具カラー (#RRGGBB)', { mono: true, placeholder: '#000000', tip: '革防具の染色カラーコード（#RRGGBB）。' }) : ''}
        ${numberInput(`${prefix}.${slot}.customModelData`, 'CustomModelData', { nullable: true, min: 0, tip: 'リソースパック用ID。空欄で未使用。' })}
        ${String(item.material || '').toUpperCase() === 'PLAYER_HEAD' ? textInput(`${prefix}.${slot}.headTexture`, 'Skullテクスチャ', { mono: true, tip: 'PLAYER_HEAD用のテクスチャ。UUID / プレイヤー名 / Base64 / 画像URLに対応。' }) : ''}
        ${checkInput(`${prefix}.${slot}.glint`, 'エンチャント輝き', { text: '光らせる', tip: 'エンチャントオーラを付与します。' })}
        ${checkInput(`${prefix}.${slot}.unbreakable`, '耐久無限', { text: '耐久減らない', tip: '通常true。' })}
      </div>
      <div style="margin-top:8px">
        <div class="subcard-head"><span class="muted-row">エンチャント (${enchEntries.length})</span><button class="tiny-button" data-action="add-mob-ench" data-path="${prefix}.${slot}">＋ 追加</button></div>
        ${enchHtml}
      </div>
    </div>`;
  }).join('');
  return `<div class="section-title"><div><h2>${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div></div>${rows}`;
}

const ABILITY_CARD_META = {
  EXPLOSION: { title: '爆発', triggers: ['DEATH', 'TICK'], tip: '爆発を起こして範囲ダメージを与えます。' },
  DAMAGE_AREA: { title: '範囲ダメージ', triggers: ['DEATH', 'TICK', 'DAMAGE'], tip: '範囲内の生存プレイヤーにダメージを与えます。' },
  SPAWN_MOBS: { title: '定期召喚', triggers: ['TICK', 'DEATH', 'DAMAGE'], tip: '自身の周囲に指定モブを召喚します。' },
  SPAWN_AT_TARGET: { title: '着弾時 / 足元召喚', triggers: ['PROJECTILE_HIT', 'DEATH'], tip: 'ターゲットの足元に指定モブを召喚します。' },
  SUMMON_DECOYS: { title: '偽物召喚 (イリュージョナー)', triggers: ['TICK', 'DAMAGE', 'ATTACK'], tip: '自身の周囲に見た目そっくりの偽物（攻撃力0・HP1・ウェーブ非加算）を召喚します。' },
  IGNITE_TARGET: { title: '攻撃時 / 反撃炎上', triggers: ['ATTACK', 'DAMAGE'], tip: '対象プレイヤーを炎上させます。' },
  POTION_EFFECT: { title: 'ポーション付与', triggers: ['ATTACK', 'DAMAGE', 'TICK'], tip: '対象プレイヤーへポーション効果を付与します。' },
  BEAM: { title: 'ビーム攻撃', triggers: ['TICK'], tip: 'ターゲットへビーム演出＋ダメージを発射します。' },
  GUN_SHOT: { title: '銃撃', triggers: ['TICK'], tip: '銃弾や特殊弾を発射して攻撃します。' },
  PROJECTILE_BURST: { title: '飛翔体連射', triggers: ['TICK'], tip: '矢や火球などの飛翔体を連続発射します。' },
  TELEPORT_TO_TARGET: { title: 'テレポート', triggers: ['TICK', 'DAMAGE'], tip: 'ターゲットの近くへ瞬間移動します。' },
  FIRE_TRAIL: { title: '炎の足跡', triggers: ['TICK'], tip: '移動した足元に炎を残します。' },
  ACCELERATE: { title: '被弾加速', triggers: ['DAMAGE'], tip: 'ダメージを受けると移動速度が一時上昇します。' },
  DISGUISE_PLAYERS_AS_ZOMBIE: { title: 'ゾンビ擬態', triggers: ['TICK', 'ATTACK', 'DAMAGE'], tip: '対象プレイヤーを他プレイヤーからゾンビ見た目にします。' },
  LUNGE: { title: '飛びかかり突進', triggers: ['TICK', 'DAMAGE'], tip: 'ターゲット方向へ高速で飛びかかります。' },
  PULL_TARGET: { title: '引き寄せ', triggers: ['TICK', 'ATTACK', 'DAMAGE'], tip: '周囲のプレイヤーを自分の方へ引き寄せます。' },
  SHOCKWAVE_JUMP: { title: '跳躍衝撃波', triggers: ['TICK', 'DAMAGE'], tip: 'ジャンプと同時に周囲へ衝撃波ダメージを与えます。' },
  BACKSTEP: { title: '後方ステップ', triggers: ['TICK', 'DAMAGE', 'ATTACK'], tip: 'ターゲットから距離を取るため後方へ素早く跳び退きます。' }
};

function abilityTargetChoices(type, trigger) {
  if (['BEAM', 'GUN_SHOT'].includes(type)) {
    return [['NEAREST', '最寄り1人 (NEAREST)'], ['ALL', '範囲内の全員 (ALL)']];
  }
  if (['IGNITE_TARGET', 'POTION_EFFECT', 'DISGUISE_PLAYERS_AS_ZOMBIE', 'BACKSTEP', 'LUNGE'].includes(type)) {
    if (trigger === 'ATTACK') {
      return [['ATTACK_TARGET', '攻撃対象 (殴った相手)'], ['ALL', '範囲内の全員 (ALL)'], ['NEAREST', '最寄り1人 (NEAREST)']];
    }
    if (trigger === 'DAMAGE') {
      return [['ATTACKER', '攻撃者 (攻撃してきた相手)'], ['ALL', '範囲内の全員 (ALL)'], ['NEAREST', '最寄り1人 (NEAREST)']];
    }
    return [['ALL', '範囲内の全員 (ALL)'], ['NEAREST', '最寄り1人 (NEAREST)'], ['ATTACK_TARGET', '現在のターゲット']];
  }
  return null;
}

const ABILITY_TRIGGER_LABELS = {
  DEATH: '死亡時 (DEATH)',
  TICK: '一定間隔ごと (TICK)',
  ATTACK: '近接攻撃時 (ATTACK)',
  DAMAGE: '被ダメージ時 (DAMAGE)',
  PROJECTILE_HIT: '飛翔体命中時 (PROJECTILE_HIT)'
};

function renderAbilityCard(ab, prefix, onDeleteAttr) {
  const t = (ab.type || 'EXPLOSION').toUpperCase();
  const meta = ABILITY_CARD_META[t] || { title: t, triggers: ENUMS.abilityTrigger, tip: '' };
  const trig = (ab.trigger || meta.triggers[0] || 'TICK').toUpperCase();
  const triggerChoices = meta.triggers.includes(trig) ? meta.triggers : [trig, ...meta.triggers];
  const triggerLabeled = triggerChoices.map(k => [k, ABILITY_TRIGGER_LABELS[k] || k]);
  const triggerControl = triggerChoices.length > 1
    ? selectInput(`${prefix}.trigger`, '発動タイミング', triggerLabeled, { tip: 'この能力が発動するタイミングです。' })
    : fieldBox(`${prefix}.trigger`, '発動タイミング', `<div class="control" style="background:transparent;border-color:transparent;padding-left:0"><strong>${esc(ABILITY_TRIGGER_LABELS[trig] || trig)}</strong></div>`, { tip: 'この能力の固定発動タイミングです。' });
  const isTick = trig === 'TICK';
  const showCooldown = trig !== 'DEATH';
  const targetChoices = abilityTargetChoices(t, trig);
  const currentTargetMode = (ab.targetMode || (trig === 'ATTACK' ? 'ATTACK_TARGET' : trig === 'DAMAGE' ? 'ATTACKER' : 'NEAREST')).toUpperCase();
  const showRadius = ['EXPLOSION', 'DAMAGE_AREA', 'SUMMON_DECOYS', 'PULL_TARGET', 'SHOCKWAVE_JUMP'].includes(t) ||
    (['POTION_EFFECT', 'IGNITE_TARGET', 'DISGUISE_PLAYERS_AS_ZOMBIE'].includes(t) && ['ALL', 'NEAREST'].includes(currentTargetMode));
  const abCondBadges = [
    (Number(ab.minDamageTaken || 0) > 0 || Number(ab.maxDamageTaken || 0) > 0) ? `被ダメ:${ab.minDamageTaken || 0}〜${ab.maxDamageTaken || '∞'}` : '',
    (Number(ab.minHealth || 0) > 0 || Number(ab.maxHealth || 0) > 0) ? `HP:${ab.minHealth || 0}〜${ab.maxHealth || '∞'}` : '',
    (Number(ab.minHealthPercent || 0) > 0 || Number(ab.maxHealthPercent ?? 100) < 100) ? `HP%:${ab.minHealthPercent ?? 0}〜${ab.maxHealthPercent ?? 100}%` : '',
    (Number(ab.minDistance || 0) > 0 || Number(ab.maxDistance || 0) > 0) ? `距離:${ab.minDistance || 0}〜${ab.maxDistance || '∞'}m` : '',
    ab.requireOnGround != null ? (ab.requireOnGround ? '接地必須' : '空中必須') : '',
    ab.whenExpr ? '数式あり' : '',
    ab.condition ? '追加条件あり' : ''
  ].filter(Boolean);
  const abCondTitle = abCondBadges.length
    ? `発動条件 (${abCondBadges.join(' · ')})`
    : '発動条件 (被ダメ量・HP・距離・接地・数式・汎用条件)';

  return `<div class="subcard">
    <div class="subcard-head">
      <strong>${esc(meta.title)} ${meta.tip ? helpTip(meta.tip) : ''}</strong>
      <button class="tiny-button danger" ${onDeleteAttr}>×</button>
    </div>
    <div class="field-grid three">
      ${triggerControl}
      ${numberInput(`${prefix}.chance`, '発動確率 (0.0〜1.0)', { min: 0, max: 1, step: 0.05, default: 1.0, tip: 'トリガー発生後に実際に発動する確率（1.0 = 100%、0.25 = 25%）。' })}
      ${showCooldown ? numberInput(`${prefix}.cooldownTicks`, isTick ? '発動間隔 (tick)' : 'クールダウン (tick)', { min: 0, hint: ticks(ab.cooldownTicks), tip: isTick ? '再発動までの基本間隔（20tick=1秒）。' : '発動後の再発動禁止時間（0で連続発動可）。' }) : ''}
      ${showCooldown && Number(ab.cooldownTicks || 0) > 0 ? numberInput(`${prefix}.cooldownRandomTicks`, '間隔ランダム幅 (tick)', { min: 0, hint: ticks(ab.cooldownRandomTicks), tip: '基本間隔に 0〜指定値 tick のランダムな揺らぎを加えます。' }) : ''}
      ${targetChoices ? selectInput(`${prefix}.targetMode`, '対象プレイヤー', targetChoices, { tip: 'この能力を適用するプレイヤー対象を選びます。' }) : ''}
      ${showRadius ? numberInput(`${prefix}.radius`, t === 'SUMMON_DECOYS' ? '出現半径' : '範囲半径', { min: 0, step: 0.5, tip: t === 'SUMMON_DECOYS' ? '偽物を周囲に散らす半径（ブロック）。' : '効果範囲の半径（ブロック）。' }) : ''}
      ${['EXPLOSION', 'DAMAGE_AREA', 'BEAM', 'GUN_SHOT', 'FIRE_TRAIL', 'PROJECTILE_BURST', 'SHOCKWAVE_JUMP'].includes(t) ? numberInput(`${prefix}.damage`, 'ダメージ', { min: -1, step: 0.5, tip: '与えるダメージ量（GUN_SHOT時は -1 で銃の設定を使用）。' }) : ''}
      ${['IGNITE_TARGET', 'POTION_EFFECT', 'FIRE_TRAIL', 'ACCELERATE', 'DISGUISE_PLAYERS_AS_ZOMBIE', 'SUMMON_DECOYS'].includes(t) ? numberInput(`${prefix}.durationTicks`, t === 'SUMMON_DECOYS' ? '偽物の持続時間' : '持続時間', { min: 0, hint: ticks(ab.durationTicks), tip: t === 'SUMMON_DECOYS' ? '偽物が自動で消滅するまでの時間（tick）。' : '効果の持続時間（tick）。' }) : ''}
      ${t === 'DISGUISE_PLAYERS_AS_ZOMBIE' ? checkInput(`${prefix}.persistAfterDeath`, '撃破後も持続', { text: '発動元ゾンビが倒されても維持する', tip: 'ON（既定）でゾンビが倒されても効果時間終了まで擬態が持続します。OFFにすると発動元ゾンビの撃破時に即解除されます。' }) : ''}
      ${t === 'POTION_EFFECT' ? textInput(`${prefix}.effect`, 'ポーション効果', { mono: true, datalist: 'dl-potions', tip: 'PotionEffectType名（例: SLOWNESS, BLINDNESS）。' }) : ''}
      ${t === 'POTION_EFFECT' ? numberInput(`${prefix}.amplifier`, '増幅レベル', { min: 0, tip: 'ポーション効果の強さ（0 が Lv1、1 が Lv2）。' }) : ''}
      ${['SPAWN_MOBS', 'SPAWN_AT_TARGET', 'SUMMON_DECOYS'].includes(t) ? selectInput(`${prefix}.mobId`, t === 'SUMMON_DECOYS' ? '偽物モブID (空で自身と同種)' : '召喚モブID', t === 'SUMMON_DECOYS' ? [['', '-- 発動元モブと同じ見た目 --'], ...mobChoices(true)] : mobChoices(true), { tip: t === 'SUMMON_DECOYS' ? '空欄で発動元と同じ見た目・装備の偽物を召喚します。' : '召喚するモブのID。' }) : ''}
      ${['SPAWN_MOBS', 'SPAWN_AT_TARGET', 'SUMMON_DECOYS'].includes(t) ? numberInput(`${prefix}.count`, '召喚数', { min: 1, tip: '1回で召喚する数。' }) : ''}
      ${t === 'GUN_SHOT' ? selectInput(`${prefix}.weaponId`, '使用する銃', [['', '-- カスタム (銃IDなし) --'], ...weaponChoices(true)], { tip: '選択した銃の弾・バースト・拡散・音・パーティクル等を使用します。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.spreadDegrees`, '拡散ブレ角度 (-1で銃の設定)', { min: -1, step: 0.5, tip: '弾のばらつき角度。-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.pelletCount`, 'ペレット数 (-1で銃の設定)', { min: -1, tip: '1射撃あたりの弾数（散弾）。-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.knockback`, 'ノックバック (-1でなし)', { min: -1, step: 0.1, tip: '命中時のノックバック強度。-1または0でなし。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.burstCount`, 'バースト連射数 (-1で銃の設定)', { min: -1, tip: '1回で連続発射する弾数。-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.burstIntervalTicks`, 'バースト間隔 (-1で銃の設定)', { min: -1, hint: (ab.burstIntervalTicks ?? -1) > 0 ? ticks(ab.burstIntervalTicks) : '銃の設定を使用', tip: '連射時の発射間隔（tick）。-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.fireTicks`, '炎上時間 (-1で銃の設定)', { min: -1, tip: '命中対象を燃やす時間（tick）。-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.explosionRadius`, '着弾爆発半径 (-1で銃の設定)', { min: -1, step: 0.5, tip: '着弾時の爆発半径（ブロック）。0でなし、-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.explosionDamage`, '爆発ダメージ (-1で銃の設定)', { min: -1, step: 0.5, tip: '着弾爆発のダメージ。0で通常ダメージと同値、-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.soundVolume`, '音量 (-1で銃の設定)', { min: -1, step: 0.05, tip: '射撃音の音量。-1で銃の設定を継承。' }) : ''}
      ${t === 'GUN_SHOT' ? numberInput(`${prefix}.soundPitch`, 'ピッチ (-1で銃の設定)', { min: -1, max: 2, step: 0.05, tip: '射撃音の高さ（0.5〜2.0）。-1で銃の設定を継承。' }) : ''}
      ${['LUNGE', 'PULL_TARGET', 'SHOCKWAVE_JUMP', 'BACKSTEP'].includes(t) ? numberInput(`${prefix}.amount`, '跳躍・引き寄せ強度', { step: 0.1, tip: '移動速度や引き寄せ/跳躍の強さ（0.8〜2.0程度が目安）。' }) : ''}
      ${['LUNGE', 'BACKSTEP'].includes(t) ? numberInput(`${prefix}.distance`, '発動距離 (ブロック)', { min: 0, step: 0.5, tip: 'ターゲットとの距離がこの条件に合う時に発動します。' }) : ''}
      ${t === 'ACCELERATE' ? numberInput(`${prefix}.amount`, '速度加算量', { step: 0.01, tip: '被弾ごとに加算される移動速度。' }) : ''}
      ${t === 'ACCELERATE' ? numberInput(`${prefix}.maxValue`, '最大速度上限', { step: 0.01, tip: '加速後の移動速度の上限。' }) : ''}
      ${['BEAM', 'GUN_SHOT', 'TELEPORT_TO_TARGET'].includes(t) ? numberInput(`${prefix}.distance`, '有効距離', { min: -1, step: 1, tip: '射程やテレポート反応距離（GUN_SHOT時は -1 で銃の射程）。' }) : ''}
      ${['BEAM', 'GUN_SHOT'].includes(t) ? checkInput(`${prefix}.requireLineOfSight`, '視線判定', { text: '視線が通る時のみ', tip: '壁越しに照射/射撃しない場合はON。' }) : ''}
      ${t === 'PROJECTILE_BURST' ? textInput(`${prefix}.projectileType`, '弾種 EntityType', { mono: true, placeholder: 'SMALL_FIREBALL', tip: 'Projectileエンティティ種別（例: SMALL_FIREBALL, ARROW, SNOWBALL）。' }) : ''}
      ${t === 'PROJECTILE_BURST' ? numberInput(`${prefix}.projectileSpeed`, '弾速', { min: 0.1, step: 0.1, tip: '弾の飛行速度。' }) : ''}
      ${t === 'PROJECTILE_BURST' ? numberInput(`${prefix}.burstCount`, '連射数', { min: 1, tip: '1回のバーストで撃つ弾数。' }) : ''}
      ${t === 'PROJECTILE_BURST' ? numberInput(`${prefix}.burstIntervalTicks`, '連射間隔', { min: 0, hint: ticks(ab.burstIntervalTicks), tip: '弾ごとの間隔tick。' }) : ''}
      ${textInput(`${prefix}.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds', tip: '発動時のBukkit Sound名。' })}
      ${textInput(`${prefix}.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles', tip: '発動時のBukkit Particle名（DUST等で色指定可）。' })}
      ${isColorableParticle(ab.particle, ab.particleColor) ? colorInput(`${prefix}.particleColor`, 'パーティクル色') : ''}
      ${isDustSizedParticle(ab.particle) ? numberInput(`${prefix}.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1 }) : ''}
      ${['DAMAGE_AREA', 'BEAM', 'PROJECTILE_BURST'].includes(t) ? checkInput(`${prefix}.setFire`, '炎上付与', { text: '命中時に相手を燃やす', tip: '発動時にターゲットへ炎上を付与します。' }) : ''}
    </div>
    ${t === 'GUN_SHOT' ? renderWeaponPotionEffects(prefix, ab.onHitPotionEffects, '命中時ポーション効果はありません（空欄時は銃の設定を継承）。') : ''}
    ${accordion(`mob:ab:cond:${prefix}`, abCondTitle, `
      <div class="field-grid four">
        ${trig === 'DAMAGE' ? numberInput(`${prefix}.minDamageTaken`, '最小被ダメージ量', { min: 0, step: 0.5, tip: '1回の被弾でこのダメージ以上を受けた時のみ発動します（0で下限なし）。例: 4.0 にすると高火力武器で撃たれた時だけ後方ステップ。' }) : ''}
        ${trig === 'DAMAGE' ? numberInput(`${prefix}.maxDamageTaken`, '最大被ダメージ量 (0=無制限)', { min: 0, step: 0.5, tip: '1回の被弾ダメージがこの値以下の時のみ発動します（0で上限なし）。' }) : ''}
        ${numberInput(`${prefix}.minHealth`, '最小HP (実数値)', { min: 0, step: 1, tip: 'モブの現在HP（実数値）がこの値以上の時のみ発動します（0で下限なし）。' })}
        ${numberInput(`${prefix}.maxHealth`, '最大HP (実数値 / 0=無制限)', { min: 0, step: 1, tip: 'モブの現在HP（実数値）がこの値以下の時のみ発動します（0で上限なし）。例: 10 で残りHP10以下の時だけ発動。' })}
        ${numberInput(`${prefix}.minHealthPercent`, '最小HP (%)', { min: 0, max: 100, step: 5, tip: 'モブの残りHP割合（0〜100%）がこの値以上の時のみ発動します。' })}
        ${numberInput(`${prefix}.maxHealthPercent`, '最大HP (%)', { min: 0, max: 100, step: 5, tip: 'モブの残りHP割合（0〜100%）がこの値以下の時のみ発動します（例: 50でHP半分以下）。' })}
        ${numberInput(`${prefix}.minDistance`, '最小距離 (m)', { min: 0, step: 0.5, tip: '対象プレイヤーとの距離がこの値（ブロック）以上の時のみ発動します（0で下限なし）。' })}
        ${numberInput(`${prefix}.maxDistance`, '最大距離 (m / 0=無制限)', { min: 0, step: 0.5, tip: '対象プレイヤーとの距離がこの値（ブロック）以下の時のみ発動します（0で上限なし）。' })}
        ${triBoolInput(`${prefix}.requireOnGround`, '接地状態', { tip: '自動=問わない、true=地面にいる時のみ発動、false=空中にいる時のみ発動。' })}
        ${numberInput(`${prefix}.minAliveTicks`, '最小生存時間 (tick)', { min: 0, tip: 'モブがスポーンしてからこの時間（20tick=1秒）以上経過している時のみ発動します。' })}
        ${numberInput(`${prefix}.maxAliveTicks`, '最大生存時間 (0=無制限)', { min: 0, tip: 'モブがスポーンしてからこの時間以内のみ発動します（0で無制限）。' })}
      </div>
      <div style="margin-top:8px">
        ${textInput(`${prefix}.whenExpr`, '数式条件 (whenExpr)', { mono: true, placeholder: '例: damage_taken >= 4 && hp <= 10 && dist <= 5', tip: '結果が0より大きい（真）時のみ発動します。比較(<=,>=,<,>,==,!=)と論理(&&,||,!)対応。使える変数: damage_taken(今回受けたダメージ), hp(現在HP), max_hp, hp_ratio(0〜1), hp_percent(0〜100), dist(距離), on_ground(1/0), los(視線1/0), alive_ticks。' })}
      </div>
      ${renderConditionEditor(`${prefix}.condition`, ab.condition, '追加条件 (変数・ラウンド等)', '条件一致時にこの能力を発動', false)}
    `, { compact: true, defaultOpen: false })}
    ${renderEffectCuesEditor(prefix, ab.effectCues, '追加演出キュー')}
  </div>`;
}

function renderMobForm(m, i) {
  const pfx = `content.mobs.${i}`;
  const hookSet = new Set(m.abilities || []);
  const deprecatedHooks = ['EXPLODE_ON_DEATH', 'IGNITE_TARGET'].filter(h => hookSet.has(h));
  const legacyWarnHtml = deprecatedHooks.length
    ? `<div class="callout warn" style="margin-top:10px"><strong>旧能力フックが有効になっています:</strong> 上の「爆発」「火炎」設定と重複するため通常はOFF推奨です。<div class="check-pills" style="margin-top:6px">${deprecatedHooks.map(h => `<label class="check-pill checked"><input type="checkbox" data-mob-hook="${i}:${h}" checked>${h}（旧互換）</label>`).join('')}</div></div>`
    : '';

  const modRows = (m.roundModifiers || []).map((rm, rmi) => `<div class="subcard">
    <div class="subcard-head"><strong>ラウンド補正 #${rmi + 1} (R${rm.minRound}〜${rm.maxRound > 9999 ? '∞' : rm.maxRound})</strong>
      <button class="tiny-button danger" data-action="del-mob-modifier" data-mob="${i}" data-mod="${rmi}">×</button>
    </div>
    <div class="field-grid three">
      ${numberInput(`${pfx}.roundModifiers.${rmi}.minRound`, '開始ラウンド', { min: 1, tip: 'この補正が適用される最小ラウンド。' })}
      ${numberInput(`${pfx}.roundModifiers.${rmi}.maxRound`, '終了ラウンド', { min: 1, tip: 'この補正が適用される最終ラウンド番号です（例: 999 のような大きな数値にすると事実上上限なしになります）。' })}
      ${numberInput(`${pfx}.roundModifiers.${rmi}.minWave`, '開始ウェーブ', { min: 0, tip: '最小ウェーブ番号（0から）。' })}
      ${numberInput(`${pfx}.roundModifiers.${rmi}.maxWave`, '終了ウェーブ', { min: 0, tip: '最大ウェーブ番号。' })}
      ${numberInput(`${pfx}.roundModifiers.${rmi}.healthMultiplier`, '体力倍率', { min: 0.1, step: 0.1, tip: '基礎体力に乗算する倍率。' })}
      ${numberInput(`${pfx}.roundModifiers.${rmi}.movementSpeed`, '上書き速度', { nullable: true, min: 0, step: 0.01, tip: '空欄にするとモブの基本移動速度をそのまま使います。数値を入力すると、このラウンド範囲だけその速度に上書きされます。' })}
      ${numberInput(`${pfx}.roundModifiers.${rmi}.attackDamage`, '上書き攻撃力', { nullable: true, min: 0, step: 0.5, tip: '空欄にするとモブの基本攻撃力をそのまま使います。数値を入力すると、このラウンド範囲だけその攻撃力に上書きされます。' })}
    </div>
    ${renderMobItemEditor(`${pfx}.roundModifiers.${rmi}.equipmentItems`, '上書き装備', rm.equipmentItems, ENUMS.equipSlots)}
    ${renderMobItemEditor(`${pfx}.roundModifiers.${rmi}.armorItems`, '上書き防具', rm.armorItems, ENUMS.armorSlots)}
    <div style="margin-top:8px">
      <div class="subcard-head"><strong>追加アビリティ (${(rm.addAbilities || []).length})</strong><button class="tiny-button" data-action="add-mod-ability" data-mob="${i}" data-mod="${rmi}">＋ 能力追加</button></div>
      ${(rm.addAbilities || []).map((ab, ai) => renderAbilityCard(ab, `${pfx}.roundModifiers.${rmi}.addAbilities.${ai}`, `data-action="del-mod-ability" data-mob="${i}" data-mod="${rmi}" data-ab="${ai}"`)).join('')}
    </div>
  </div>`).join('');

  const isMannequin = String(m.entityType || '').toUpperCase() === 'MANNEQUIN';
  const showSlimeSize = isSlimeSizedEntity(m.entityType, m.size);
  const showNameTagAlways = m.showNameTag !== false && (m.showNameTag === true || Boolean(m.nameTag) || (isMannequin && m.mimicRandomPlayer));
  const aiVal = String(m.aiType || 'ZOMBIE').toUpperCase();
  const isNoAi = aiVal === 'NO_AI';
  const targetVal = String(m.targetRule || 'NEAREST_ALIVE').toUpperCase();
  const motionVal = String(m.motionStyle || 'STANDARD').toUpperCase();
  const usesMotionInterval = ['LEAP_CHASE', 'ZIGZAG', 'CHARGE_DASH', 'HOPPING', 'BLINK_STEP'].includes(motionVal);

  const basicBody = `
  ${segment('識別・見た目・ネームタグ', `
    <div class="field-grid three">
      ${textInput(`${pfx}.mobId`, 'モブID', { mono: true, tip: 'ウェーブや召喚で参照する一意ID。' })}
      ${textInput(`${pfx}.displayName`, '表示名', { tip: 'ボスバー・メッセージ等に使う名前（&色コード可）。' })}
      ${textInput(`${pfx}.entityType`, 'EntityType', { mono: true, datalist: 'dl-entities', tip: 'スポーンする生存EntityType（ZOMBIE, HUSK, WOLF, MANNEQUIN等）。MANNEQUINでプレイヤー見た目になります。' })}
      ${isMannequin && !m.mimicRandomPlayer ? textInput(`${pfx}.skinUuid`, 'マネキンスキン', { mono: true, placeholder: 'UUID / 名前 / Base64 / URL / RANDOM_PLAYER', tip: 'MANNEQUINに適用するスキン（UUID・プレイヤー名・Base64・URL・RANDOM_PLAYER対応）。' }) : ''}
      ${isMannequin ? checkInput(`${pfx}.mimicRandomPlayer`, '参加プレイヤー模倣', { text: '参加中のランダムなプレイヤーをコピー', tip: 'ONにすると参加中のランダムなプレイヤーの見た目と名前をコピーします。' }) : ''}
      ${isMannequin ? textInput(`${pfx}.belowName`, 'マネキン BelowName', { tip: 'MANNEQUINのネームタグ下に表示するサブ文字（&色コード、{player}可）。' }) : ''}
      ${numberInput(`${pfx}.scale`, 'サイズ倍率', { min: 0.1, step: 0.1, tip: '見た目のスケール倍率（標準1.0）。' })}
      ${showSlimeSize ? numberInput(`${pfx}.size`, 'Slime系サイズ (-1で自動)', { min: -1, tip: 'スライム/マグマキューブ用サイズ。-1で自動。' }) : ''}
      ${textInput(`${pfx}.nameTag`, 'ネームタグ', { tip: '頭上に表示するネームタグ（&色コード、{player}, {displayName}, {mobId}可）。' })}
      ${triBoolInput(`${pfx}.showNameTag`, 'ネームタグ表示', { tip: '未指定(自動)ではnameTag指定時やMANNEQUIN模倣時に表示します。' })}
      ${showNameTagAlways ? checkInput(`${pfx}.nameTagAlwaysVisible`, 'ネームタグ常時表示', { text: '遠距離からでもネームタグを表示する', tip: 'ONにすると視線を合わせていなくても常時表示されます。' }) : ''}
    </div>
  `)}
  ${segment('戦闘・行動・報酬', `
    <div class="field-grid four">
      ${numberInput(`${pfx}.maxHealth`, '最大体力', { min: 0.5, step: 1, tip: '初期HP。20がプレイヤーと同じハート10個分。' })}
      ${numberInput(`${pfx}.movementSpeed`, '移動速度', { min: 0, step: 0.01, tip: '通常ゾンビは0.23程度。' })}
      ${numberInput(`${pfx}.attackDamage`, '攻撃力', { min: 0, step: 0.5, tip: '近接攻撃ダメージ（ハート0.5個=1.0）。' })}
      ${numberInput(`${pfx}.goldReward`, '撃破報酬 Gold', { min: 0, tip: '倒したプレイヤーに付与されるGold。' })}
      ${selectInput(`${pfx}.targetRule`, 'ターゲット規則', ENUMS.mobTargetRule, { tip: '誰を狙うかの規則。NONEにすると自動ターゲットしません。' })}
      ${targetVal !== 'NONE' ? selectInput(`${pfx}.targetTiming`, 'ターゲット更新タイミング', ENUMS.mobTargetTiming, { tip: 'ALWAYS=常に最適対象へ切替 / ON_SPAWN=出現時の対象を固定。' }) : ''}
      ${selectInput(`${pfx}.aiType`, 'AIタイプ', ENUMS.mobAiType, { tip: 'VANILLA=通常AI / CUSTOM_CHASE=AIノード経路追跡 / NO_AI=不動 / BOSS=ボスAI。' })}
      ${!isNoAi ? selectInput(`${pfx}.motionStyle`, '基本モーションスタイル', motionStyleChoices(true)) : ''}
      ${!isNoAi && usesMotionInterval ? numberInput(`${pfx}.motionIntervalTicks`, 'モーション間隔 (tick)', { min: 5 }) : ''}
      ${!isNoAi && motionVal !== 'STANDARD' ? numberInput(`${pfx}.motionPower`, 'モーション強度倍率', { min: 0.1, max: 4.0, step: 0.1 }) : ''}
      ${!isNoAi && motionVal === 'STRAFE_RANGED' ? numberInput(`${pfx}.preferredRange`, '適正距離 (STRAFE用)', { min: 2, max: 32, step: 0.5 }) : ''}
      ${numberInput(`${pfx}.despawnTicks`, '自動消滅時間', { min: 0, hint: ticks(m.despawnTicks), tip: '0で無効。正の値で指定tick後に自動消滅。' })}
    </div>
    ${!isNoAi ? renderMobMotionRulesEditor(pfx, m.motionRules) : ''}
  `)}`;

  const flagCount = [m.baby, m.silent, m.glowing, m.persistentFire, hookSet.has('FIRE_IMMUNE'), m.boss, m.ignoreArmorDefense].filter(Boolean).length + (m.immuneWeaponEffectsFrom || []).length + (m.immunePotionEffects || []).length + (m.tags || []).length;
  const flagsBody = `
  ${segment('見た目・挙動フラグ', `
    <div class="field-grid three">
      ${checkInput(`${pfx}.baby`, '子供', { text: '子供形態 (Baby)', tip: 'ゾンビ等を子供サイズにします。' })}
      ${checkInput(`${pfx}.silent`, '無音', { text: '鳴き声を消す (Silent)', tip: 'モブの環境音を消します。' })}
      ${checkInput(`${pfx}.glowing`, '発光', { text: '発光輪郭 (Glowing)', tip: '壁越しでも輪郭が光ります。' })}
      ${checkInput(`${pfx}.persistentFire`, '常時炎上', { text: '炎をまとう', tip: '視覚的に常に燃えます。' })}
      ${checkInput(`${pfx}.awardsHitGold`, '命中Gold付与', { text: '銃命中Goldを許可', tip: 'falseにすると撃ってもGoldが入りません。' })}
    </div>
  `)}
  ${segment('ボス・耐性', `
    <div class="field-grid three">
      ${checkInput(`${pfx}.boss`, 'ボス扱い', { text: 'ボスフラグ', tip: 'ボス専用処理・デフォルト即死無効等に連動します。' })}
      ${fieldBox(`${pfx}.abilities`, '火・炎上耐性', `<div class="check-control"><input id="chk-mob-fire-immune-${i}" type="checkbox" data-mob-hook="${i}:FIRE_IMMUNE" ${hookSet.has('FIRE_IMMUNE') ? 'checked' : ''}><label for="chk-mob-fire-immune-${i}">火・溶岩による炎上を無効化</label></div>`, { tip: '炎・溶岩ダメージと延焼を無効化します (FIRE_IMMUNE)。' })}
      ${triBoolInput(`${pfx}.immuneToInstaKill`, 'Insta-Kill無効', { tip: 'Insta-Kill（一撃必殺）パワーアップの効果をこのモブに対して無効にするか設定します。「未指定(自動)」にすると、上の「ボス扱い」が ON のモブだけ自動で無効になります。' })}
      ${triBoolInput(`${pfx}.disableGunKnockback`, '銃ノックバック無効', { tip: '銃で撃ったときのノックバック（押し戻し）を無効にするか設定します。「未指定(自動)」にすると、上の「ボス扱い」が ON のモブだけ自動で無効になります。' })}
      ${checkInput(`${pfx}.ignoreArmorDefense`, '防具防御力無視', { text: '防具の防御力を考慮しない', tip: 'ONにすると、見た目として装備している防具の防御力（ARMOR / ARMOR_TOUGHNESS）を0として扱い、防具によるダメージ軽減を無効化します。' })}
    </div>
  `)}
  ${segment('無効化・タグ', `
    <div class="field-grid three">
      ${arrayInput(`${pfx}.immuneWeaponEffectsFrom`, '無効化する武器ID', { mono: true, tip: '火炎弾などの武器特殊効果を無効化する武器ID（カンマ区切り）。' })}
      ${arrayInput(`${pfx}.immunePotionEffects`, '無効化するポーション', { mono: true, tip: '氷結弾のSLOWNESS等を無効化するポーション名（カンマ区切り）。' })}
      ${arrayInput(`${pfx}.tags`, 'タグ', { mono: true, tip: '任意の識別タグ（カンマ区切り）。' })}
    </div>
  `)}`;

  const equipCount = Object.keys(m.equipmentItems || {}).filter(k => m.equipmentItems[k]).length + Object.keys(m.armorItems || {}).filter(k => m.armorItems[k]).length + (m.gunAttack ? 1 : 0);
  const equipBody = `
    ${renderMobItemEditor(`${pfx}.equipmentItems`, '手持ち装備 (右手・左手)', m.equipmentItems, ENUMS.equipSlots, '右手はドロップダウンで「普通のアイテム」と「銃モード（定期射撃）」を切り替えられます。', i, m)}
    ${renderMobItemEditor(`${pfx}.armorItems`, '防具装備 (頭・胴・脚・足)', m.armorItems, ENUMS.armorSlots, '素材名のみの指定も、革防具カラー・エンチャント・頭テクスチャもここで一元設定できます。')}`;

  const hasSpawnOrDeathMsg = Boolean(String(m.spawnMessage || '').trim() || String(m.deathMessage || '').trim());
  const hasRandomMsgs = (m.randomMessages || []).length > 0;
  const hasAnyMsg = hasSpawnOrDeathMsg || hasRandomMsgs;
  const canStackAnyMsg = hasSpawnOrDeathMsg || (hasRandomMsgs && !m.randomMessageAsRandomPlayer);
  const msgCount = (m.spawnMessage ? 1 : 0) + (m.deathMessage ? 1 : 0) + (m.randomMessages || []).length;
  const messagesBody = `
    ${segment('出現・撃破チャットメッセージ', `
      <div class="field-grid two">
        ${textInput(`${pfx}.spawnMessage`, '出現チャットメッセージ', { tip: '出現時にアリーナ内全員へ送るメッセージ（空欄でなし）。' })}
        ${textInput(`${pfx}.deathMessage`, '撃破チャットメッセージ', { tip: '撃破時にアリーナ内全員へ送るメッセージ（空欄でなし）。' })}
      </div>
    `)}
    ${segment('生存中ランダムチャットメッセージ', `
      <div class="field-grid two">
        ${arrayInput(`${pfx}.randomMessages`, 'ランダムチャットメッセージ', { tip: '生存中にランダム間隔で出力するメッセージ候補（カンマ区切り、{name}/{player}/{mob}可）。' })}
        ${hasRandomMsgs ? checkInput(`${pfx}.randomMessageAsRandomPlayer`, 'ランダムプレイヤー名義で送信', { text: '参加中のランダムなプレイヤーとして発言', tip: 'ONにすると、randomMessagesを参加中のランダムなプレイヤーのチャット発言形式で送信します。' }) : ''}
        ${hasRandomMsgs ? checkInput(`${pfx}.randomMessageSharedByType`, '同種モブで間隔を共有', { text: '複数体いる場合は同種からランダムな1体だけ発言', tip: 'ONにすると、同じ種類のモブが複数体いても間隔タイマーを1つだけ共有し、生存中の同種モブからランダムに1体選んで発言させます。' }) : ''}
        ${hasRandomMsgs ? numberInput(`${pfx}.randomMessageMinIntervalTicks`, 'ランダム発言最小間隔 (tick)', { min: 10, hint: ticks(m.randomMessageMinIntervalTicks), tip: 'ランダムメッセージの最小間隔（tick）。' }) : ''}
        ${hasRandomMsgs ? numberInput(`${pfx}.randomMessageMaxIntervalTicks`, 'ランダム発言最大間隔 (tick)', { min: 10, hint: ticks(m.randomMessageMaxIntervalTicks), tip: 'ランダムメッセージの最大間隔（tick）。' }) : ''}
      </div>
    `)}
    ${hasAnyMsg ? segment('共通の出力制御（出現・撃破・ランダム発言に適用）', `
      <div class="field-grid two">
        ${numberInput(`${pfx}.messageRateLimitTicks`, '出力レート制限 (tick)', { min: 0, hint: ticks(m.messageRateLimitTicks), tip: '0で無制限。出現・撃破・ランダム発言それぞれ個別にカウントされ、指定時間（tick）内に同種メッセージが再発生した場合に出力をスキップします。' })}
        ${canStackAnyMsg ? checkInput(`${pfx}.stackMessages`, '同時出力スタック', { text: '同時に複数発生したら x3 のようにまとめる', tip: 'ONにすると、同じタイミングで複数回発生した同一メッセージを「メッセージ x3」のように1行にまとめて出力します（※ランダムプレイヤー名義のランダム発言はスタックされません）。' }) : ''}
      </div>
    `) : ''}`;

  const ambSet = isSoundSet(m.voice?.ambientSound);
  const hurtSet = isSoundSet(m.voice?.hurtSound);
  const deathSet = isSoundSet(m.voice?.deathSound);
  const voiceCount = [ambSet, hurtSet, deathSet].filter(Boolean).length;
  const voiceBody = `
    <p class="muted-note" style="margin:0 0 8px">いずれか1つでもサウンドを設定するとバニラの鳴き声は自動で消音され、設定した音のみ再生されます（空欄の項目は無音）。</p>
    ${segment('普段の鳴き声 (Ambient)', `
      <div class="field-grid three">
        ${textInput(`${pfx}.voice.ambientSound`, 'サウンド', { mono: true, datalist: 'dl-sounds', placeholder: '例: ENTITY_WOLF_GROWL', tip: '生存中に一定間隔で再生する Bukkit Sound 名。空欄でバニラ既定。' })}
        ${ambSet ? numberInput(`${pfx}.voice.ambientVolume`, '鳴き声音量', { min: 0, step: 0.05, default: 1 }) : ''}
        ${ambSet ? numberInput(`${pfx}.voice.ambientPitch`, '鳴き声ピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, default: 1 }) : ''}
        ${ambSet ? numberInput(`${pfx}.voice.ambientPitchRandom`, 'ピッチランダム (±)', { min: 0, step: 0.05, default: 0.1 }) : ''}
        ${ambSet ? numberInput(`${pfx}.voice.ambientMinIntervalTicks`, '最小間隔 (tick)', { min: 10, hint: ticks(m.voice?.ambientMinIntervalTicks ?? 60), default: 60 }) : ''}
        ${ambSet ? numberInput(`${pfx}.voice.ambientMaxIntervalTicks`, '最大間隔 (tick)', { min: 10, hint: ticks(m.voice?.ambientMaxIntervalTicks ?? 140), default: 140 }) : ''}
      </div>
    `)}
    ${segment('被弾時の声 (Hurt)', `
      <div class="field-grid four">
        ${textInput(`${pfx}.voice.hurtSound`, 'サウンド', { mono: true, datalist: 'dl-sounds', placeholder: '例: ENTITY_WOLF_HURT', tip: 'ダメージを受けた時に再生する Bukkit Sound 名。' })}
        ${hurtSet ? numberInput(`${pfx}.voice.hurtVolume`, '被弾音量', { min: 0, step: 0.05, default: 1 }) : ''}
        ${hurtSet ? numberInput(`${pfx}.voice.hurtPitch`, '被弾ピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, default: 1 }) : ''}
        ${hurtSet ? numberInput(`${pfx}.voice.hurtPitchRandom`, '被弾ピッチランダム (±)', { min: 0, step: 0.05, default: 0.1 }) : ''}
      </div>
    `)}
    ${segment('死亡時の声 (Death)', `
      <div class="field-grid four">
        ${textInput(`${pfx}.voice.deathSound`, 'サウンド', { mono: true, datalist: 'dl-sounds', placeholder: '例: ENTITY_WOLF_DEATH', tip: '倒された時に再生する Bukkit Sound 名。' })}
        ${deathSet ? numberInput(`${pfx}.voice.deathVolume`, '死亡音量', { min: 0, step: 0.05, default: 1 }) : ''}
        ${deathSet ? numberInput(`${pfx}.voice.deathPitch`, '死亡ピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, default: 1 }) : ''}
        ${deathSet ? numberInput(`${pfx}.voice.deathPitchRandom`, '死亡ピッチランダム (±)', { min: 0, step: 0.05, default: 0.1 }) : ''}
      </div>
    `)}`;

  const bossBarEnabled = Boolean(m.bossBar?.enabled);
  const bossBarBody = `
    <div class="field-grid three">
      ${checkInput(`${pfx}.bossBar.enabled`, 'ボスバー表示', { text: 'ボスバーを有効化', tip: '有効にすると画面上部にHPバーが表示されます（bossフラグに関わらず表示）。' })}
      ${bossBarEnabled ? textInput(`${pfx}.bossBar.title`, 'バータイトル', { tip: 'ボスバーに表示する名前。' }) : ''}
      ${bossBarEnabled ? selectInput(`${pfx}.bossBar.color`, '色', ENUMS.bossBarColor, { tip: 'ボスバーの色。' }) : ''}
      ${bossBarEnabled ? selectInput(`${pfx}.bossBar.style`, 'スタイル', ENUMS.bossBarStyle, { tip: 'バーの分割目盛り。' }) : ''}
      ${bossBarEnabled ? checkInput(`${pfx}.bossBar.visibleToTeam`, 'チーム表示', { text: 'チーム全員に表示', tip: 'アリーナ参加者全員へ表示します。' }) : ''}
    </div>`;

  const abilitiesHtml = (() => {
    const mobModuleCards = [];
    if (m.explosion) {
      const expTrigger = String(m.explosion.trigger || 'DEATH').toUpperCase();
      mobModuleCards.push(`<div class="subcard">
        <div class="subcard-head"><strong>爆発 (explosion) ${helpTip('死亡時または一定間隔で爆発ダメージを与えます。')}</strong>
          <button class="tiny-button danger" data-action="toggle-mob-sub" data-mob="${i}" data-field="explosion">×</button>
        </div>
        <div class="field-grid three">
          ${selectInput(`${pfx}.explosion.trigger`, 'トリガー', ['DEATH', 'TICK'], { tip: '爆発が発動するタイミングです。DEATH にするとモブが倒された瞬間に爆発し、TICK にすると生きている間クールダウンごとに繰り返し爆発します。' })}
          ${numberInput(`${pfx}.explosion.radius`, '半径', { min: 0, step: 0.5 })}
          ${numberInput(`${pfx}.explosion.damage`, 'ダメージ', { min: 0, step: 0.5 })}
          ${expTrigger === 'TICK' ? numberInput(`${pfx}.explosion.cooldownTicks`, '間隔 (TICK)', { min: 0, hint: ticks(m.explosion.cooldownTicks) }) : ''}
          ${textInput(`${pfx}.explosion.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds' })}
          ${textInput(`${pfx}.explosion.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles' })}
          ${isColorableParticle(m.explosion.particle, m.explosion.particleColor) ? colorInput(`${pfx}.explosion.particleColor`, 'パーティクル色') : ''}
          ${isDustSizedParticle(m.explosion.particle) ? numberInput(`${pfx}.explosion.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1 }) : ''}
        </div>
        ${renderEffectCuesEditor(`${pfx}.explosion`, m.explosion.effectCues, '爆発演出キュー')}
      </div>`);
    }
    if (m.beam) {
      mobModuleCards.push(`<div class="subcard">
        <div class="subcard-head"><strong>ビーム (beam) ${helpTip('ガーディアン系などの周期ビーム攻撃。')}</strong>
          <button class="tiny-button danger" data-action="toggle-mob-sub" data-mob="${i}" data-field="beam">×</button>
        </div>
        <div class="field-grid three">
          ${numberInput(`${pfx}.beam.cooldownTicks`, '間隔', { min: 1, hint: ticks(m.beam.cooldownTicks) })}
          ${numberInput(`${pfx}.beam.distance`, '射程距離', { min: 1, step: 1 })}
          ${numberInput(`${pfx}.beam.damage`, 'ダメージ', { min: 0, step: 0.5 })}
          ${selectInput(`${pfx}.beam.targetMode`, '対象', ['NEAREST', 'ALL'])}
          ${checkInput(`${pfx}.beam.requireLineOfSight`, '視線判定', { text: '視線が必要' })}
          ${textInput(`${pfx}.beam.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds' })}
          ${textInput(`${pfx}.beam.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles' })}
          ${isColorableParticle(m.beam.particle, m.beam.particleColor) ? colorInput(`${pfx}.beam.particleColor`, 'パーティクル色') : ''}
          ${isDustSizedParticle(m.beam.particle) ? numberInput(`${pfx}.beam.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1 }) : ''}
        </div>
        ${renderEffectCuesEditor(`${pfx}.beam`, m.beam.effectCues, 'ビーム演出キュー')}
      </div>`);
    }
    if (m.fire) {
      const fireTrigger = String(m.fire.trigger || 'ATTACK').toUpperCase();
      mobModuleCards.push(`<div class="subcard">
        <div class="subcard-head"><strong>火炎 (fire) ${helpTip('攻撃時の着火または足元の炎トレイル。')}</strong>
          <button class="tiny-button danger" data-action="toggle-mob-sub" data-mob="${i}" data-field="fire">×</button>
        </div>
        <div class="field-grid four">
          ${selectInput(`${pfx}.fire.trigger`, 'トリガー', ['ATTACK', 'TICK'])}
          ${numberInput(`${pfx}.fire.durationTicks`, '炎上時間', { min: 0, hint: ticks(m.fire.durationTicks) })}
          ${fireTrigger === 'TICK' ? numberInput(`${pfx}.fire.cooldownTicks`, '発生間隔 (TICK)', { min: 1, hint: ticks(m.fire.cooldownTicks) }) : ''}
          ${numberInput(`${pfx}.fire.damage`, 'ダメージ', { min: 0, step: 0.5 })}
          ${textInput(`${pfx}.fire.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles' })}
          ${isColorableParticle(m.fire.particle, m.fire.particleColor) ? colorInput(`${pfx}.fire.particleColor`, 'パーティクル色') : ''}
          ${isDustSizedParticle(m.fire.particle) ? numberInput(`${pfx}.fire.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1 }) : ''}
        </div>
        ${renderEffectCuesEditor(`${pfx}.fire`, m.fire.effectCues, '火炎演出キュー')}
      </div>`);
    }
    if (m.deathSummon) {
      mobModuleCards.push(`<div class="subcard">
        <div class="subcard-head"><strong>死亡時召喚 (deathSummon) ${helpTip('撃破された時に子モブを召喚します（Endermite等）。')}</strong>
          <button class="tiny-button danger" data-action="toggle-mob-sub" data-mob="${i}" data-field="deathSummon">×</button>
        </div>
        <div class="field-grid four">
          ${selectInput(`${pfx}.deathSummon.mobId`, '召喚モブID', mobChoices(true))}
          ${numberInput(`${pfx}.deathSummon.count`, '召喚数', { min: 1 })}
          ${selectInput(`${pfx}.deathSummon.locationMode`, '召喚位置', ['SELF', 'TARGET'])}
          ${textInput(`${pfx}.deathSummon.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds' })}
          ${textInput(`${pfx}.deathSummon.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles' })}
          ${isColorableParticle(m.deathSummon.particle, m.deathSummon.particleColor) ? colorInput(`${pfx}.deathSummon.particleColor`, 'パーティクル色') : ''}
          ${isDustSizedParticle(m.deathSummon.particle) ? numberInput(`${pfx}.deathSummon.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1 }) : ''}
        </div>
        ${renderEffectCuesEditor(`${pfx}.deathSummon`, m.deathSummon.effectCues, '召喚演出キュー')}
      </div>`);
    }
    if (m.gunAttack) {
      mobModuleCards.push(`<div class="subcard">
        <div class="subcard-head"><strong>銃撃 (gunAttack) · 右手装備で設定中</strong>
          <button class="tiny-button danger" data-action="toggle-mob-sub" data-mob="${i}" data-field="gunAttack">×</button>
        </div>
        <div class="muted-row">使用する銃: <strong>${esc(m.gunAttack.weaponId || 'カスタム')}</strong> ／ 上の「手持ち・防具装備」の銃モードから詳細設定を編集できます。</div>
      </div>`);
    }
    if (m.headshot) {
      mobModuleCards.push(`<div class="subcard">
        <div class="subcard-head"><strong>ヘッドショット判定上書き (headshot)</strong>
          <button class="tiny-button danger" data-action="toggle-mob-sub" data-mob="${i}" data-field="headshot">×</button>
        </div>
        ${renderHeadshotFields(`${pfx}.headshot`, m.headshot, true, m.entityType || 'ZOMBIE')}
      </div>`);
    }
    if (m.powerUpDrop) {
      mobModuleCards.push(`<div class="subcard">
        <div class="subcard-head"><strong>パワーアップ確率ドロップ (powerUpDrop)</strong>
          <button class="tiny-button danger" data-action="toggle-mob-sub" data-mob="${i}" data-field="powerUpDrop">×</button>
        </div>
        <div class="field-grid three">
          ${numberInput(`${pfx}.powerUpDrop.chance`, 'ドロップ確率 (0.0〜1.0)', { min: 0, max: 1, step: 0.05, tip: '撃破時にパワーアップをドロップする確率（0でドロップなし、1.0で100%確定）。' })}
          ${Number(m.powerUpDrop.chance || 0) > 0 ? arrayInput(`${pfx}.powerUpDrop.powerUpIds`, '落とすパワーアップID (空で全体から抽選)', { mono: true, tip: '落とすパワーアップID（カンマ区切り）。空欄時は有効な全種から抽選。' }) : ''}
          ${Number(m.powerUpDrop.chance || 0) > 0 ? arrayInput(`${pfx}.powerUpDrop.allowedWaves`, '落とすウェーブ番号 (空で全ウェーブ)', { mono: true, numeric: true, placeholder: '例: 1, 2', tip: 'ドロップ可能なウェーブ番号（カンマ区切り）。空欄で全ウェーブ対象。' }) : ''}
          ${Number(m.powerUpDrop.chance || 0) > 0 ? numberInput(`${pfx}.powerUpDrop.minRound`, '開始ラウンド', { min: 1, tip: 'このラウンド以降のみドロップします。' }) : ''}
          ${Number(m.powerUpDrop.chance || 0) > 0 ? numberInput(`${pfx}.powerUpDrop.maxRound`, '終了ラウンド', { min: 1, tip: 'このラウンドまでドロップします。' }) : ''}
        </div>
      </div>`);
    }
    const abilityPresetButtons = [
      ['DAMAGE_AREA', '範囲ダメージ', '周囲のプレイヤーに定期的または死亡時にダメージを与えます'],
      ['POTION_EFFECT', 'ポーション付与', '近接攻撃命中時にターゲットへポーション効果を付与します'],
      ['PROJECTILE_BURST', '飛翔体連射', 'ターゲットに向けて矢や火球などの飛翔体を連続発射します'],
      ['TELEPORT_TO_TARGET', 'テレポート', 'ターゲットの近くへ一定間隔で瞬間移動します'],
      ['ACCELERATE', '被弾加速', 'ダメージを受けるたびに移動速度を一時的に上昇させます'],
      ['DISGUISE_PLAYERS_AS_ZOMBIE', 'ゾンビ擬態', '対象プレイヤーを他プレイヤーからゾンビ見た目にします'],
      ['SUMMON_DECOYS', '偽物召喚', 'イリュージョナーのように自身の周囲へ偽物を複数体召喚します'],
      ['SPAWN_MOBS_TICK', '定期召喚', '生存中に一定間隔で周囲に別モブを召喚します'],
      ['SPAWN_AT_TARGET', '着弾時召喚', '弾命中時や死亡時にターゲットの足元へ別モブを召喚します'],
      ['LUNGE', '飛びかかり突進', 'ターゲット方向へ高速で飛びかかります'],
      ['PULL_TARGET', '引き寄せ', '周囲のプレイヤーを自分の方へ引き寄せます'],
      ['SHOCKWAVE_JUMP', '跳躍衝撃波', 'ジャンプと同時に周囲へ衝撃波ダメージを与えます'],
      ['BACKSTEP', '後方ステップ', 'ターゲットから距離を取るため後方へ跳び退きます']
    ].map(([presetKey, label, tipText]) => btn('add-mob-ability-preset', `＋ ${label}`, 'secondary small', `data-mob="${i}" data-preset="${presetKey}" title="${esc(tipText)}"`))
     .join('');
    const addMobModuleButtons = [
      ['explosion', '爆発', '死亡時または一定間隔で爆発ダメージを与えます'],
      ['beam', 'ビーム', '周期的にビーム攻撃を行います'],
      ['gunAttack', '銃撃', '銃を持たせて定期的にプレイヤーへ射撃させます'],
      ['fire', '火炎', '攻撃時の着火または足元の炎トレイルを発生させます'],
      ['deathSummon', '死亡時召喚', '撃破された時に子モブを召喚します'],
      ['headshot', 'ヘッドショット上書き', 'このモブ専用のヘッドショット判定モードや弱点位置・角度を設定します'],
      ['powerUpDrop', 'パワーアップドロップ', 'このモブを倒した時のパワーアップドロップ確率や種類を設定します']
    ].filter(([k]) => !m[k])
     .map(([k, label, tipText]) => btn('toggle-mob-sub', `＋ ${label}`, 'secondary small', `data-mob="${i}" data-field="${k}" title="${esc(tipText)}"`))
     .join('') + abilityPresetButtons;
    const abilityCards = (m.abilityConfigs || []).map((ab, ai) =>
      renderAbilityCard(ab, `${pfx}.abilityConfigs.${ai}`, `data-action="del-mob-ability" data-mob="${i}" data-ab="${ai}"`)
    );
    const allCards = [...mobModuleCards, ...abilityCards];
    return accordion(
      'sec:mob:abilities',
      '能力モジュール',
      `${allCards.length ? allCards.join('') : '<div class="muted-row">能力モジュールはありません（下のボタンから追加できます）。</div>'}
       <div class="header-actions" style="margin-top:4px">${addMobModuleButtons}</div>
       <div style="margin-top:8px">${renderRawJsonEditor(`mob-abilities-${pfx}`, `${pfx}.abilityConfigs`, m.abilityConfigs || [], '能力モジュール (abilityConfigs) JSON直書き編集', true)}</div>`,
      {
        scope: 'mob',
        subtitle: '必要な能力だけ追加して組み込めます',
        badge: allCards.length ? `${allCards.length}個有効` : 'なし',
        badgeActive: allCards.length > 0,
        defaultOpen: allCards.length > 0
      }
    );
  })();

  const roundModsCount = (m.roundModifiers || []).length;
  const roundModsBody = `${modRows || '<div class="muted-row">ラウンド補正なし。</div>'}`;

  return `
  ${accordionToolbar('mob')}
  <div class="section-title"><div><h2>基本ステータス</h2></div></div>
  ${basicBody}
  ${accordion('sec:mob:flags', 'フラグ・耐性・タグ', flagsBody, {
    scope: 'mob',
    subtitle: '子供/無音/発光・ボス設定・炎上/即死/ノックバック耐性・無効化',
    badge: flagCount ? `${flagCount}件設定` : '標準',
    badgeActive: flagCount > 0,
    defaultOpen: false
  })}
  ${accordion('sec:mob:equip', '手持ち・防具装備', equipBody, {
    scope: 'mob',
    subtitle: '右手・左手（銃モード対応）・頭/胴/脚/足防具',
    badge: equipCount ? `${equipCount}枠装備` : '未装備',
    badgeActive: equipCount > 0,
    defaultOpen: equipCount > 0
  })}
  ${abilitiesHtml}
  ${accordion('sec:mob:bossbar', 'ボスバー設定', bossBarBody, {
    scope: 'mob',
    subtitle: '画面上部のHPバー表示',
    badge: bossBarEnabled ? '有効' : '無効',
    badgeActive: bossBarEnabled,
    defaultOpen: bossBarEnabled
  })}
  ${accordion('sec:mob:messages', 'チャットメッセージ', messagesBody, {
    scope: 'mob',
    subtitle: '出現/撃破通知・生存中ランダム発言',
    badge: msgCount ? `${msgCount}件` : 'なし',
    badgeActive: msgCount > 0,
    defaultOpen: false
  })}
  ${accordion('sec:mob:voice', '鳴き声・サウンド設定', voiceBody, {
    scope: 'mob',
    subtitle: '普段・被弾・死亡時のカスタムサウンド',
    badge: voiceCount ? `${voiceCount}/3 設定` : 'バニラ既定',
    badgeActive: voiceCount > 0,
    defaultOpen: false
  })}
  ${accordion('sec:mob:roundMods', 'ラウンド・ウェーブ補正', roundModsBody, {
    scope: 'mob',
    subtitle: '特定ラウンド/ウェーブでのHP・速度・攻撃力・装備・能力追加',
    badge: roundModsCount ? `${roundModsCount}件` : 'なし',
    badgeActive: roundModsCount > 0,
    actions: btn('add-mob-modifier', '＋ ラウンド補正追加', 'secondary small', `data-mob="${i}"`),
    defaultOpen: roundModsCount > 0
  })}
  ${typeof renderStoryActionList === 'function' ? accordion('sec:mob:onKill', '撃破時ストーリー・変数アクション (onKillActions)', renderStoryActionList(`${pfx}.onKillActions`, m.onKillActions, 'このモブを倒した時のアクション'), {
    scope: 'mob',
    subtitle: '倒した瞬間に変数を加算/設定したりイベントを発動',
    badge: (m.onKillActions || []).length ? `${(m.onKillActions || []).length}件` : 'なし',
    badgeActive: (m.onKillActions || []).length > 0,
    defaultOpen: (m.onKillActions || []).length > 0
  }) : ''}
  ${legacyWarnHtml}`;
}

// ---------------------------------------------------------------------------
