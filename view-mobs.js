'use strict';

// 3. Mobs
// ---------------------------------------------------------------------------
function renderMobs() {
  const tab = state.subtabs.mobs || 'mobs';
  const tabsHtml = `<div class="subtabs">
    <button class="subtab ${tab === 'mobs' ? 'active' : ''}" data-action="subtab" data-group="mobs" data-tab="mobs">モブ定義 <span class="chip">${contentArr('mobs').length}</span></button>
    <button class="subtab ${tab === 'motionStyles' ? 'active' : ''}" data-action="subtab" data-group="mobs" data-tab="motionStyles">カスタムモーション <span class="chip">${contentArr('motionStyles').length}</span></button>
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
      <span style="font-size:12px;opacity:.8">ワンクリック雛形:</span>
      ${btn('apply-motion-style-preset', '⚡ 溜め→高速突進', 'secondary small', `data-path="${pfx}" data-preset="telegraph_dash"`)}
      ${btn('apply-motion-style-preset', '🌀 軌道旋回', 'secondary small', `data-path="${pfx}" data-preset="orbit_strafe"`)}
      ${btn('apply-motion-style-preset', '👻 背後ワープ強襲', 'secondary small', `data-path="${pfx}" data-preset="behind_blink"`)}
      ${btn('apply-motion-style-preset', '🦋 空中ホバー波状', 'secondary small', `data-path="${pfx}" data-preset="hover_wave"`)}
      ${btn('apply-motion-style-preset', '⚔ フェイント2連', 'secondary small', `data-path="${pfx}" data-preset="feint_zigzag"`)}
    </div>
  </div>`;

  const stepCards = steps.map((sp, si) => {
    const spfx = `${pfx}.steps.${si}`;
    const kind = String(sp.kind || 'IMPULSE').toUpperCase();
    const isTelegraph = kind === 'STOP_TELEGRAPH';
    const isFormula = kind === 'FORMULA_VELOCITY';
    const isTeleport = kind === 'TELEPORT';
    const isVec = !isTelegraph && !isFormula && !isTeleport;
    const isBlend = !isTelegraph && !isTeleport && String(sp.mode || 'SET').toUpperCase() === 'BLEND';
    const soundOn = isSoundSet(sp.sound);
    const partOn = isParticleSet(sp.particle);
    const partColor = isColorableParticle(sp.particle, sp.particleColor);
    const partDust = isDustSizedParticle(sp.particle);
    return `<div class="subcard">
      <div class="subcard-head">
        <strong>ステップ #${si + 1}: ${esc(kind)} (${Number(sp.durationTicks || 1)}t)</strong>
        <div class="inline-actions">
          <button class="tiny-button" data-action="move-nested-arr" data-path="${pfx}.steps" data-index="${si}" data-dir="-1" title="上へ"${si === 0 ? ' disabled' : ''}>↑</button>
          <button class="tiny-button" data-action="move-nested-arr" data-path="${pfx}.steps" data-index="${si}" data-dir="1" title="下へ"${si === steps.length - 1 ? ' disabled' : ''}>↓</button>
          <button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.steps" data-index="${si}">×</button>
        </div>
      </div>
      <div class="field-grid four">
        ${selectInput(`${spfx}.kind`, '動きの種類', ENUMS.motionStepKind)}
        ${!isTeleport ? numberInput(`${spfx}.durationTicks`, '継続時間 (tick)', { min: 1, hint: ticks(sp.durationTicks) }) : ''}
        ${!isTelegraph ? checkInput(`${spfx}.faceTarget`, 'ターゲット基準', { default: true, text: '毎tickターゲット方向を追従' }) : ''}
        ${isTeleport ? checkInput(`${spfx}.safeCheck`, '安全チェック', { default: true, text: '壁・窒息を避けて移動' }) : ''}
        ${!isTelegraph && !isTeleport ? selectInput(`${spfx}.mode`, '速度適用モード', ENUMS.motionVelocityMode) : ''}
        ${isBlend ? numberInput(`${spfx}.blendFactor`, '補間率 (0.05〜1.0)', { min: 0.05, max: 1.0, step: 0.05 }) : ''}
        ${!isTelegraph && !isTeleport ? checkInput(`${spfx}.keepVelocityY`, '落下速度(Y)を維持', { text: '垂直速度を上書きしない' }) : ''}
        ${(isVec || isTeleport) ? numberInput(`${spfx}.forward`, '前後 (forward)', { step: 0.1 }) : ''}
        ${(isVec || isTeleport) ? numberInput(`${spfx}.right`, '左右 (right)', { step: 0.1 }) : ''}
        ${(isVec || isTeleport) ? numberInput(`${spfx}.up`, '上下 (up)', { step: 0.1 }) : ''}
        ${!isTelegraph ? checkInput(`${spfx}.alternateRight`, '左右交互反転', { text: '左右方向を交互に反転' }) : ''}
        ${!isTelegraph && !isTeleport && sp.alternateRight && Number(sp.durationTicks || 1) > 1 ? numberInput(`${spfx}.flipIntervalTicks`, '反転間隔 (tick)', { min: 1, hint: ticks(sp.flipIntervalTicks) }) : ''}
      </div>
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
    </div>`;
  }).join('');

  return `${presetBar}
  ${segment('基本設定', `
    <div class="field-grid three">
      ${textInput(`${pfx}.styleId`, 'スタイルID', { mono: true, tip: 'モブのモーション設定から参照するID。' })}
      ${textInput(`${pfx}.displayName`, '表示名', { tip: 'エディタ上での分かりやすい名前。' })}
      ${textInput(`${pfx}.description`, 'メモ・説明', { tip: 'どんな動きかのメモ。' })}
      ${checkInput(`${pfx}.loop`, 'ループ再生', { text: '終了後に待機せず先頭から繰り返す' })}
      ${!st.loop ? numberInput(`${pfx}.defaultIntervalTicks`, '既定間隔 (tick)', { min: 5, hint: ticks(st.defaultIntervalTicks) }) : ''}
      ${numberInput(`${pfx}.defaultPower`, '既定強度倍率', { min: 0.1, max: 4.0, step: 0.1 })}
    </div>
  `)}
  <div class="section-title" style="margin-top:12px">
    <div><h2>ステップ列 (${steps.length})</h2><p>上から順番に実行されます</p></div>
    ${btn('add-nested-arr', '＋ ステップ追加', 'secondary small', `data-path="${pfx}.steps" data-kind="motionStep"`)}
  </div>
  ${stepCards || '<div class="muted-row">ステップがありません。上のボタンか雛形から追加してください。</div>'}`;
}

function renderMobMotionRulesEditor(pfx, rules) {
  const list = rules || [];
  const customIds = new Set(contentArr('motionStyles').filter(s => s && s.styleId).map(s => String(s.styleId).toUpperCase()));
  const rows = list.map((r, ri) => {
    const rpfx = `${pfx}.motionRules.${ri}`;
    const styleVal = String(r.style || 'LEAP_CHASE').toUpperCase();
    const isCustom = customIds.has(styleVal);
    const usesInterval = isCustom || ['LEAP_CHASE', 'ZIGZAG', 'CHARGE_DASH', 'HOPPING', 'BLINK_STEP'].includes(styleVal);
    const condBadges = [
      r.exclusive ? '排他' : '同時',
      `優先:${Number(r.priority || 0)}`,
      (Number(r.minHealthPercent || 0) > 0 || Number(r.maxHealthPercent ?? 100) < 100) ? `HP:${r.minHealthPercent ?? 0}〜${r.maxHealthPercent ?? 100}%` : '',
      (Number(r.minDistance || 0) > 0 || Number(r.maxDistance || 0) > 0) ? `距離:${r.minDistance || 0}〜${r.maxDistance || '∞'}m` : ''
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
        ${selectInput(`${rpfx}.style`, 'モーションスタイル', motionStyleChoices(false))}
        ${textInput(`${rpfx}.label`, 'ルール名 (任意)', { placeholder: '低HP時ダッシュ / 遠距離ジグザグ' })}
        ${numberInput(`${rpfx}.priority`, '優先度', { step: 1 })}
        ${checkInput(`${rpfx}.exclusive`, '排他 (他ルールを止める)', { text: '発動時は後続ルールをスキップ' })}
        ${usesInterval ? numberInput(`${rpfx}.intervalTicks`, '発動間隔 (tick)', { min: 5, hint: ticks(r.intervalTicks) }) : ''}
        ${styleVal !== 'STANDARD' ? numberInput(`${rpfx}.power`, '強度倍率', { min: 0.1, max: 4.0, step: 0.1 }) : ''}
        ${styleVal === 'STRAFE_RANGED' ? numberInput(`${rpfx}.preferredRange`, '適正距離 (m)', { min: 2, max: 32, step: 0.5 }) : ''}
        ${numberInput(`${rpfx}.chance`, '発動確率 (0〜1)', { min: 0, max: 1, step: 0.05 })}
      </div>
      ${accordion(`mob:mrule:cond:${pfx}:${ri}`, '発動条件 (距離・HP%・視線・汎用条件)', `
        <div class="field-grid four">
          ${numberInput(`${rpfx}.minDistance`, '最小距離 (m)', { min: 0, step: 0.5 })}
          ${numberInput(`${rpfx}.maxDistance`, '最大距離 (m / 0=無制限)', { min: 0, step: 0.5 })}
          ${numberInput(`${rpfx}.minHealthPercent`, '最小HP (%)', { min: 0, max: 100, step: 5 })}
          ${numberInput(`${rpfx}.maxHealthPercent`, '最大HP (%)', { min: 0, max: 100, step: 5 })}
          ${triBoolInput(`${rpfx}.requireOnGround`, '接地状態')}
          ${triBoolInput(`${rpfx}.requireLineOfSight`, '視線通過')}
          ${triBoolInput(`${rpfx}.targetLookingAtMob`, '敵がこちらを向いている')}
          ${numberInput(`${rpfx}.minAliveTicks`, '最小生存時間 (tick)', { min: 0 })}
          ${numberInput(`${rpfx}.maxAliveTicks`, '最大生存時間 (0=無制限)', { min: 0 })}
        </div>
        ${renderConditionEditor(`${rpfx}.condition`, r.condition, '追加条件 (変数・ラウンド等)', '条件一致時にこのモーションを実行', false)}
      `, { compact: true, defaultOpen: false })}
    </div>`;
  }).join('');
  return `<div class="section-title" style="margin-top:10px">
    <div><h2>行動モーションルール (${list.length})</h2><p>条件を満たすルールを複数同時に重ね掛けできます（排他ONで優先度順に1つだけ切替）</p></div>
    ${btn('add-nested-arr', '＋ ルール追加', 'secondary small', `data-path="${pfx}.motionRules" data-kind="mobMotionRule"`)}
  </div>
  ${rows || '<div class="muted-row">ルールなし（上の基本モーションスタイルのみ使用）。</div>'}`;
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
  if (['IGNITE_TARGET', 'POTION_EFFECT', 'DISGUISE_PLAYERS_AS_ZOMBIE'].includes(type)) {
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
  const targetChoices = abilityTargetChoices(t, trig);
  const currentTargetMode = (ab.targetMode || (trig === 'ATTACK' ? 'ATTACK_TARGET' : trig === 'DAMAGE' ? 'ATTACKER' : 'NEAREST')).toUpperCase();
  const showRadius = ['EXPLOSION', 'DAMAGE_AREA', 'SUMMON_DECOYS', 'PULL_TARGET', 'SHOCKWAVE_JUMP'].includes(t) ||
    (['POTION_EFFECT', 'IGNITE_TARGET', 'DISGUISE_PLAYERS_AS_ZOMBIE'].includes(t) && ['ALL', 'NEAREST'].includes(currentTargetMode));

  return `<div class="subcard">
    <div class="subcard-head">
      <strong>${esc(meta.title)} ${meta.tip ? helpTip(meta.tip) : ''}</strong>
      <button class="tiny-button danger" ${onDeleteAttr}>×</button>
    </div>
    <div class="field-grid three">
      ${triggerControl}
      ${numberInput(`${prefix}.chance`, '発動確率 (0.0〜1.0)', { min: 0, max: 1, step: 0.05, default: 1.0, tip: 'トリガー発生後に実際に発動する確率（1.0 = 100%、0.25 = 25%）。' })}
      ${isTick ? numberInput(`${prefix}.cooldownTicks`, '発動間隔 (tick)', { min: 0, hint: ticks(ab.cooldownTicks), tip: '再発動までの基本間隔（20tick=1秒）。' }) : ''}
      ${isTick && Number(ab.cooldownTicks || 0) > 0 ? numberInput(`${prefix}.cooldownRandomTicks`, '間隔ランダム幅 (tick)', { min: 0, hint: ticks(ab.cooldownRandomTicks), tip: '基本間隔に 0〜指定値 tick のランダムな揺らぎを加えます。' }) : ''}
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
       <div class="header-actions" style="margin-top:4px">${addMobModuleButtons}</div>`,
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
