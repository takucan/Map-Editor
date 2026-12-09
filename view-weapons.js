'use strict';

// 4. Weapons & Ultimates
// ---------------------------------------------------------------------------
function renderWeaponsView() {
  const tab = state.subtabs.weapons || 'weapons';
  const meleeCount = state.project?.content?.meleeWeapon ? 1 : 0;
  const tabsHtml = `<div class="subtabs">
    <button class="subtab ${tab === 'weapons' ? 'active' : ''}" data-action="subtab" data-group="weapons" data-tab="weapons">武器 <span class="chip">${contentArr('weapons').length}</span></button>
    <button class="subtab ${tab === 'melee' ? 'active' : ''}" data-action="subtab" data-group="weapons" data-tab="melee">近接武器 <span class="chip">${meleeCount}</span></button>
    <button class="subtab ${tab === 'ultimates' ? 'active' : ''}" data-action="subtab" data-group="weapons" data-tab="ultimates">アルティメット段階 <span class="chip">${contentArr('ultimates').length}</span></button>
  </div>`;

  if (tab === 'melee') {
    return renderMeleeView(tabsHtml);
  }
  if (tab === 'ultimates') {
    return renderUltimatesView(tabsHtml);
  }
  return renderEntityCollection({
    root: 'content', key: 'weapons', idKey: 'weaponId', nameKey: 'displayName', icon: '⌁',
    title: '武器・近接・アルティメット', desc: '銃の性能・射撃方式・弾数・サウンド・特殊効果を設定します。',
    prefixHtml: tabsHtml,
    sharedList: state.shared.weapons, sharedLabel: '共有武器 (weapons.json)',
    renderForm: (w, i) => renderWeaponForm(w, i)
  });
}

function renderMeleeView(tabsHtml) {
  const melee = state.project?.content?.meleeWeapon;
  const header = pageHeader(
    'MELEE WEAPON',
    '武器・近接・アルティメット',
    'スロット0に常備される近接武器の性能・攻撃モジュール・右クリック動作・特殊効果を設定します。',
    btn('toggle-detail', state.detailMode ? '通常表示' : '詳細キー表示', 'secondary small') +
    btn('show-json', '{} JSONプレビュー', 'secondary small')
  );
  if (!melee) {
    return header + tabsHtml + card(
      '近接武器 (Melee)',
      '現在このマップでは近接武器が無効になっています',
      '<div class="empty-state"><div><strong>近接武器は無効です</strong><p>右上のボタンから有効化すると、銃と同じ操作感でカスタマイズできます。</p></div></div>',
      btn('toggle-melee', '＋ 有効にする', 'primary small')
    );
  }
  return header + tabsHtml + card(
    `${melee.displayName ? esc(melee.displayName) : esc(melee.meleeId || 'knife')} (${esc(melee.meleeId || 'knife')})`,
    `素材: ${esc(melee.material || 'IRON_SWORD')} / スロット ${Number(melee.slot ?? 0)} / 右クリック: ${esc(melee.rightClickAction || 'BLOCK')}`,
    renderMeleeForm(melee),
    btn('toggle-melee', '無効にする', 'danger small')
  );
}

function renderMeleeForm(m) {
  const pfx = 'content.meleeWeapon';
  const rcAction = (m.rightClickAction || 'BLOCK').toUpperCase();

  const activeModules = {
    sweep: (m.sweepRadius || 0) > 0,
    block: m.blockEnabled === true,
    chain: (m.chainTargets || 0) > 0 || (m.chainRadius || 0) > 0,
    explosion: (m.explosionRadius || 0) > 0,
    fire: (m.fireTicks || 0) > 0,
    typeEffective: (m.targetMobIds || []).length > 0 || (m.targetMultiplier != null && m.targetMultiplier !== 1),
    recoil: (m.recoilYaw || 0) !== 0 || (m.recoilPitch || 0) !== 0 || (m.recoilYawSpread || 0) > 0 || (m.recoilPitchSpread || 0) > 0,
    recoilPush: (m.recoilPushForward || 0) !== 0 || (m.recoilPushRight || 0) !== 0 || (m.recoilPushUp || 0) !== 0,
    attackEffects: (m.attackEffects || []).length > 0 || (m.attackEffectPresetIds || []).length > 0
  };

  const moduleCards = [];
  if (activeModules.sweep) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>薙ぎ払い（範囲斬撃） ${helpTip('近接命中時に周囲の敵へも範囲ダメージを与えます（近接特化）。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="sweep" data-enable="false">×</button></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.sweepRadius`, '薙ぎ払い半径', { min: 0, step: 0.5, tip: '命中した敵を中心にダメージが広がる半径（ブロック）。' })}
        ${numberInput(`${pfx}.sweepMaxTargets`, '最大対象数 (0=無制限)', { min: 0, tip: '同時に巻き込める追加の敵数上限。0で無制限。' })}
        ${numberInput(`${pfx}.sweepDamageMultiplier`, '薙ぎ払いダメージ倍率', { min: 0, step: 0.05, tip: '本体への最終ダメージに対する倍率（例: 0.75で75%）。' })}
      </div>
    </div>`);
  }
  if (activeModules.block && rcAction === 'BLOCK') {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>ガード軽減（BLOCK） ${helpTip('右クリック動作が BLOCK の時に有効になるシールドガードの軽減率を設定します（近接特化）。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="block" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.blockDamageFactor`, 'ガード時被ダメ倍率', { min: 0, max: 1, step: 0.05, tip: '0.5 で被ダメージ半減、0 で完全ガード。' })}
      </div>
    </div>`);
  }
  if (activeModules.chain) {
    const useChainFixed = (m.chainDamage ?? -1) >= 0;
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>連鎖電撃 ${helpTip('斬りつけた敵から周囲の別の敵へ電撃のように追加ヒットが連鎖します。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="chain" data-enable="false">×</button></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.chainTargets`, '連鎖数', { min: 0, tip: '初撃後に連鎖する最大敵数。' })}
        ${numberInput(`${pfx}.chainRadius`, '連鎖半径', { min: 0, step: 0.5, tip: '次の敵を探す距離（ブロック）。' })}
        ${numberInput(`${pfx}.chainDamage`, '連鎖固定ダメージ (-1で倍率使用)', { min: -1, step: 0.5, tip: '0以上で固定ダメージを指定、-1なら下の倍率を使用。' })}
        ${!useChainFixed ? numberInput(`${pfx}.chainDamageMultiplier`, '連鎖ダメージ倍率', { min: 0, step: 0.1, tip: '連鎖固定ダメージが -1 のときに最終ダメージへ掛ける倍率。' }) : ''}
        ${numberInput(`${pfx}.chainKnockback`, '連鎖ノックバック (-1で通常)', { min: -1, step: 0.1, tip: '連鎖ヒット時のノックバック。-1で近接の通常ノックバックを使用。' })}
        ${checkInput(`${pfx}.chainGold`, '連鎖Gold', { text: '連鎖ヒットでもGold付与', tip: 'ONにすると連鎖で当たった敵からも命中Goldを獲得します。' })}
      </div>
    </div>`);
  }
  if (activeModules.explosion) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>命中爆発 ${helpTip('近接攻撃が当たった敵の周囲に爆発を起こし、範囲ダメージを与えます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="explosion" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.explosionRadius`, '爆発半径', { min: 0, step: 0.5, tip: '爆発ダメージが届く半径（ブロック）。' })}
        ${numberInput(`${pfx}.explosionDamage`, '爆発ダメージ (0で基礎ダメ)', { min: 0, step: 0.5, tip: '0を指定すると近接攻撃のダメージが使われます。' })}
      </div>
    </div>`);
  }
  if (activeModules.fire) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>炎上付与 ${helpTip('斬りつけた敵を炎上させ、継続ダメージを与えます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="fire" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.fireTicks`, '炎上時間', { min: 0, hint: ticks(m.fireTicks), tip: '命中した敵が燃え続ける時間（20tick=1秒）。' })}
      </div>
    </div>`);
  }
  if (activeModules.typeEffective) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>特効倍率 ${helpTip('指定したモブIDに対して与えるダメージを倍率で増減させます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="typeEffective" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${arrayInput(`${pfx}.targetMobIds`, '特効対象モブID', { mono: true, tip: '倍率を適用するモブID（カンマ区切り）。' })}
        ${numberInput(`${pfx}.targetMultiplier`, '特効ダメージ倍率', { min: 0, step: 0.1, tip: '対象モブに命中したときのダメージ倍率（例: 1.5で1.5倍）。' })}
      </div>
    </div>`);
  }
  if (activeModules.recoil) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>リコイル（視点跳ね） ${helpTip('攻撃ごとにプレイヤーの視点を跳ね上げます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="recoil" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.recoilYaw`, 'Yaw基準', { step: 0.5 })}
        ${numberInput(`${pfx}.recoilYawSpread`, 'Yawランダム幅 (度)', { min: 0, step: 0.5 })}
        ${numberInput(`${pfx}.recoilPitch`, 'Pitch基準', { step: 0.5 })}
        ${numberInput(`${pfx}.recoilPitchSpread`, 'Pitchランダム幅 (度)', { min: 0, step: 0.5 })}
      </div>
    </div>`);
  }
  if (activeModules.recoilPush) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>反動吹き飛び（踏み込み／跳ね返り） ${helpTip('攻撃した瞬間にプレイヤー自身を視点基準の向きへ加速させます（正で前踏み込み、負で跳ね返り）。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="recoilPush" data-enable="false">×</button></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.recoilPushForward`, '前後 (正で踏み込み)', { step: 0.1, tip: '正で前方へ踏み込み、負で後方へ跳ね返ります。' })}
        ${numberInput(`${pfx}.recoilPushRight`, '左右 (正で右)', { step: 0.1 })}
        ${numberInput(`${pfx}.recoilPushUp`, '上下 (正で上)', { step: 0.1 })}
      </div>
    </div>`);
  }
  if (activeModules.attackEffects) {
    moduleCards.push(renderSkillEffectModule({
      asSubcard: true,
      title: '命中時効果',
      tip: '近接攻撃が命中したとき、当たったモブ・自分・味方・周囲の敵に効果を発動します。',
      headerActionsHtml: `<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="attackEffects" data-enable="false">×</button>`,
      presetIdsPath: `${pfx}.attackEffectPresetIds`,
      listPath: `${pfx}.attackEffects`,
      list: m.attackEffects,
      kind: 'skillEffect',
      includeHitTarget: true
    }));
  }

  const addModuleButtons = [
    ['sweep', '薙ぎ払い', '命中時に周囲の敵へ範囲斬撃ダメージを与えます'],
    ['block', 'ガード設定', 'BLOCK時のガード有効化と被ダメージ倍率を設定します'],
    ['chain', '連鎖', '命中した敵から周囲の敵へ電撃を連鎖させます'],
    ['explosion', '爆発', '命中地点で範囲爆発ダメージを与えます'],
    ['fire', '炎上', '命中した敵を炎上させます'],
    ['typeEffective', '特効', '特定のモブIDへのダメージ倍率を設定します'],
    ['recoil', 'リコイル', '攻撃ごとにプレイヤーの視点を跳ねさせます'],
    ['recoilPush', '反動吹き飛び', '攻撃時に視点基準の方向へ踏み込み・跳ね返りを与えます'],
    ['attackEffects', '命中時効果', '命中時に当たったモブや自分・周囲へ効果を発動します']
  ].filter(([k]) => !activeModules[k] && (k !== 'block' || rcAction === 'BLOCK'))
   .map(([k, label, titleText]) => btn('toggle-weapon-module', `＋ ${label}`, 'secondary small', `data-path="${pfx}" data-module="${k}" data-enable="true" title="${esc(titleText)}"`))
   .join('');

  const rcNeedsParams = rcAction !== 'NONE' && rcAction !== 'BLOCK';
  const rcAreaFields = (rcAction === 'DASH' || rcAction === 'SWEEP') ? `
    ${numberInput(`${pfx}.rightClickDamage`, '右クリダメージ', { min: 0, step: 0.5 })}
    ${numberInput(`${pfx}.rightClickRadius`, '右クリ範囲半径', { min: 0, step: 0.5 })}
    ${numberInput(`${pfx}.rightClickMaxTargets`, '右クリ最大対象数 (0=無制限)', { min: 0 })}
    ${numberInput(`${pfx}.rightClickKnockback`, '右クリノックバック', { min: 0, step: 0.1 })}
    ${numberInput(`${pfx}.rightClickFireTicks`, '右クリ炎上tick', { min: 0 })}
  ` : '';
  const rcDashFields = rcAction === 'DASH' ? `
    ${numberInput(`${pfx}.rightClickPushForward`, 'ダッシュ前進速度', { step: 0.1 })}
    ${numberInput(`${pfx}.rightClickPushUp`, 'ダッシュ上昇速度', { step: 0.1 })}
  ` : '';
  const rcWeaponField = rcAction === 'WEAPON_FIRE' ? `
    ${selectInput(`${pfx}.rightClickWeaponId`, '発射武器ID', [['', '-- 選択 --'], ...weaponChoices(true)], { tip: '右クリック時に弾として発射する銃IDを選択します。' })}
  ` : '';
  const rcSkillFields = rcAction === 'SKILL_EFFECTS' ? `
    ${numberInput(`${pfx}.rightClickDamage`, 'デフォルト効果ダメージ', { min: 0, step: 0.5 })}
    ${numberInput(`${pfx}.rightClickRadius`, 'デフォルト効果半径', { min: 0, step: 0.5 })}
  ` : '';

  const rcColorable = isColorableParticle(m.rightClickParticle, m.rightClickParticleColor);
  const rcDustSized = isDustSizedParticle(m.rightClickParticle);
  const rcSoundOn = isSoundSet(m.rightClickSound);
  const hasDurability = (m.maxDurability || 0) > 0;
  const heldCount = (m.itemAttributes || []).length + (m.heldPotionEffects || []).length + (m.heldSounds || []).length;
  const condModCount = (m.conditionalModifiers || []).length;
  const meleeColorable = isColorableParticle(m.particle, m.particleColor);
  const meleeDustSized = isDustSizedParticle(m.particle);
  const meleeSoundOn = isSoundSet(m.sound);
  const meleeFxCount = (m.effectCues || []).length;

  const basicBody = `
  ${segment('識別・見た目', `
    <div class="field-grid three">
      ${textInput(`${pfx}.meleeId`, '近接ID', { mono: true, tip: '近接武器の識別ID（例: knife）。' })}
      ${textInput(`${pfx}.displayName`, '表示名', { tip: '&記号の色コードが使えます（例: &fKnife）。' })}
      ${textInput(`${pfx}.material`, '素材', { mono: true, datalist: 'dl-materials', tip: 'Bukkit Material名（例: IRON_SWORD）。' })}
      ${fieldBox(`${pfx}.slot`, '配置スロット (1〜36 / 空でなし)', `<input class="control mono" data-melee-slot-1based="true" type="number" min="1" max="36" value="${esc(m.enabled !== false && m.slot != null && Number(m.slot) >= 0 ? String(Number(m.slot) + 1) : '')}" placeholder="空でなし (例: 1)">`, { tip: '近接武器を配置するスロット番号（1〜36）。空欄にすると近接武器を付与しません。' })}
    </div>
    <div class="field-grid" style="margin-top:8px">
      ${textareaLinesInput(`${pfx}.lore`, '武器Lore（任意・1行ごと）', { span: 2, rows: 2, placeholder: '空欄可（&色コード可）。耐久値表示の上に追加されます。' })}
    </div>
  `)}
  ${segment('攻撃・報酬', `
    <div class="field-grid four">
      ${numberInput(`${pfx}.damage`, '基礎ダメージ', { min: 0.1, step: 0.5, tip: '近接攻撃1回の基礎ダメージ。' })}
      ${numberInput(`${pfx}.cooldownTicks`, '攻撃間隔', { min: 0, hint: ticks(m.cooldownTicks), tip: '再攻撃できるまでのクールダウンtick（20tick=1秒）。' })}
      ${numberInput(`${pfx}.knockback`, 'ノックバック', { min: 0, step: 0.1, tip: '命中時にモブを押し戻す強さ。' })}
      ${numberInput(`${pfx}.jumpCriticalMultiplier`, 'ジャンプクリティカル倍率', { min: 0.1, step: 0.1, tip: '落下中に攻撃した時のクリティカル倍率（既定 1.5）。' })}
    </div>
  `)}
  ${segment('ヘッドショット・報酬・動作フラグ', `
    <div class="field-grid four">
      ${numberInput(`${pfx}.headshotDamageMultiplier`, 'HSダメージ倍率', { min: 0.1, step: 0.1, tip: '敵の頭部を狙って斬った時のダメージ倍率。' })}
      ${numberInput(`${pfx}.headshotKnockbackMultiplier`, 'HSノックバック倍率', { min: 0, step: 0.1 })}
      ${numberInput(`${pfx}.goldPerHit`, '命中Gold', { min: 0, tip: 'モブに命中した時に獲得するGold。' })}
      ${numberInput(`${pfx}.headshotGold`, 'ヘッドショットGold (-1で通常と同じ)', { min: -1 })}
    </div>
    <div class="field-grid two" style="margin-top:8px">
      ${checkInput(`${pfx}.headshotArmorPierce`, 'HS防具貫通', { text: 'HS時に防具無視', tip: 'ヘッドショット時に敵の防御を貫通します。' })}
      ${checkInput(`${pfx}.canHitPlayersDisguisedAsZombies`, 'ゾンビ姿プレイヤー攻撃', { text: 'ゾンビ姿のプレイヤーへ攻撃可能', tip: 'ONにすると、ゾンビ擬態中の味方プレイヤーもこの近接武器で攻撃できるようになります（friendlyFireがOFFでも有効）。' })}
    </div>
  `)}`;

  const rcBody = `
    <div class="field-grid three">
      ${selectInput(`${pfx}.rightClickAction`, '右クリック動作', [['BLOCK', 'BLOCK (ガード)'], ['NONE', 'NONE (なし)'], ['DASH', 'DASH (前方ダッシュ＋斬撃)'], ['SWEEP', 'SWEEP (周囲薙ぎ払い)'], ['WEAPON_FIRE', 'WEAPON_FIRE (銃/弾発射)'], ['SKILL_EFFECTS', 'SKILL_EFFECTS (カスタム効果リスト)']], { tip: '近接武器を右クリックした時の動作を選びます。BLOCK以外にするとガードの代わりに独自アクションが発動します。' })}
      ${rcNeedsParams ? numberInput(`${pfx}.rightClickCooldownTicks`, '右クリCD', { min: 0, hint: ticks(m.rightClickCooldownTicks) }) : ''}
      ${rcDashFields}
      ${rcAreaFields}
      ${rcWeaponField}
      ${rcSkillFields}
      ${rcNeedsParams ? `
        ${numberInput(`${pfx}.rightClickRecoilYaw`, '右クリYaw反動', { step: 0.5 })}
        ${numberInput(`${pfx}.rightClickRecoilPitch`, '右クリPitch反動', { step: 0.5 })}
        ${textInput(`${pfx}.rightClickParticle`, '右クリパーティクル', { mono: true, datalist: 'dl-particles' })}
        ${rcColorable ? colorInput(`${pfx}.rightClickParticleColor`, '右クリパーティクル色') : ''}
        ${rcDustSized ? numberInput(`${pfx}.rightClickParticleSize`, '右クリ粒子サイズ (DUST用)', { min: 0.1, step: 0.1, max: 4, default: 1 }) : ''}
        ${textInput(`${pfx}.rightClickSound`, '右クリサウンド', { mono: true, datalist: 'dl-sounds' })}
        ${rcSoundOn ? numberInput(`${pfx}.rightClickSoundVolume`, '右クリ音量', { min: 0, step: 0.05 }) : ''}
        ${rcSoundOn ? numberInput(`${pfx}.rightClickSoundPitch`, '右クリピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
      ` : ''}
    </div>
    ${rcAction === 'SKILL_EFFECTS' ? renderSkillEffectModule({
      presetIdsPath: `${pfx}.rightClickPresetIds`,
      listPath: `${pfx}.rightClickEffects`,
      list: m.rightClickEffects,
      kind: 'skillEffect'
    }) : ''}`;

  const modulesBody = `
    ${moduleCards.length ? moduleCards.join('') : '<div class="muted-row">追加モジュールはありません（下のボタンから追加できます）。</div>'}
    ${addModuleButtons ? `<div class="header-actions" style="margin-top:4px">${addModuleButtons}</div>` : ''}`;

  const heldBody = `
    ${renderWeaponItemAttributes(pfx, m.itemAttributes)}
    ${renderWeaponHeldPotionEffects(pfx, m.heldPotionEffects)}
    ${renderWeaponHeldSounds(pfx, m.heldSounds)}`;

  const durabilityBody = `
    <div class="field-grid three">
      ${numberInput(`${pfx}.maxDurability`, '最大耐久値 (0=無制限)', { min: 0, tip: '0より大きくするとプラグイン管理の耐久値が有効になります（Loreに表示）。' })}
      ${hasDurability ? numberInput(`${pfx}.durabilityCostPerHit`, '命中毎の耐久消費', { min: 0 }) : ''}
      ${hasDurability && rcAction !== 'NONE' ? numberInput(`${pfx}.durabilityCostPerRightClick`, '右クリ毎の耐久消費', { min: 0 }) : ''}
      ${hasDurability ? checkInput(`${pfx}.breakOnZeroDurability`, '耐久0で消滅', { text: '0になると壊れて消える（OFFなら修理まで使用不可）' }) : ''}
      ${hasDurability ? checkInput(`${pfx}.repairable`, '修理可能', { text: '修理ショップで修理できる' }) : ''}
      ${hasDurability && m.repairable !== false ? arrayInput(`${pfx}.repairShopIds`, '修理可能ショップID (空で全修理所)', { mono: true, tip: '特定の修理ショップ（shopId）でしか修理できないように制限したい場合に指定します。' }) : ''}
    </div>`;

  const fxBody = `
    <div class="field-grid three">
      ${textInput(`${pfx}.particle`, '命中パーティクル', { mono: true, datalist: 'dl-particles', tip: 'Bukkit Particle名。色付きにする場合は DUST 等を指定してください。' })}
      ${meleeColorable ? colorInput(`${pfx}.particleColor`, 'パーティクル色') : ''}
      ${meleeDustSized ? numberInput(`${pfx}.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1 }) : ''}
      ${textInput(`${pfx}.sound`, '命中サウンド', { mono: true, datalist: 'dl-sounds', tip: 'Bukkit Sound名。' })}
      ${meleeSoundOn ? numberInput(`${pfx}.soundVolume`, '命中音量', { min: 0, step: 0.05 }) : ''}
      ${meleeSoundOn ? numberInput(`${pfx}.soundPitch`, '命中ピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
    </div>
    ${renderEffectCuesEditor(pfx, m.effectCues, '追加演出キュー（近接）')}`;

  return `
  ${accordionToolbar('melee')}
  <div class="section-title"><div><h2>基本性能</h2></div></div>
  ${basicBody}
  ${accordion('sec:melee:rc', '右クリック時アクション（近接特化）', rcBody, {
    scope: 'melee',
    subtitle: 'ガード・ダッシュ・薙ぎ払い・銃発射・カスタム効果',
    badge: rcAction,
    badgeActive: rcAction !== 'NONE',
    defaultOpen: rcAction !== 'NONE' && rcAction !== 'BLOCK'
  })}
  ${accordion('sec:melee:modules', '攻撃モジュール', modulesBody, {
    scope: 'melee',
    subtitle: '複数同時組み合わせ可能（薙ぎ払い・連鎖・爆発・炎上等）',
    badge: moduleCards.length ? `${moduleCards.length}個有効` : 'なし',
    badgeActive: moduleCards.length > 0,
    defaultOpen: moduleCards.length > 0
  })}
  ${accordion('sec:melee:held', '装備時パッシブ', heldBody, {
    scope: 'melee',
    subtitle: 'Attribute・所持時ポーション・所持時サウンド',
    badge: heldCount ? `${heldCount}件` : 'なし',
    badgeActive: heldCount > 0,
    defaultOpen: false
  })}
  ${accordion('sec:melee:durability', '耐久値・修理制限', durabilityBody, {
    scope: 'melee',
    subtitle: '0 にすると耐久値なし（無限）になります',
    badge: hasDurability ? `最大 ${m.maxDurability}` : '無制限',
    badgeActive: hasDurability,
    defaultOpen: hasDurability
  })}
  ${accordion('sec:melee:condMod', '条件付き補正', renderWeaponConditionalModifiers(pfx, m.conditionalModifiers), {
    scope: 'melee',
    subtitle: '体力・所持パーク・周囲モブ数などの条件で性能変化',
    badge: condModCount ? `${condModCount}件` : 'なし',
    badgeActive: condModCount > 0,
    defaultOpen: condModCount > 0
  })}
  ${accordion('sec:melee:fx', '演出・サウンド', fxBody, {
    scope: 'melee',
    subtitle: '命中パーティクル・サウンド・追加演出キュー',
    badge: meleeFxCount ? `追加演出 ${meleeFxCount}件` : (meleeSoundOn || isParticleSet(m.particle) ? '設定あり' : '標準'),
    badgeActive: meleeFxCount > 0 || meleeSoundOn || isParticleSet(m.particle),
    defaultOpen: false
  })}`;
}

function nestedPrevFieldOpts(prevItem, curItem, key, prevLabel) {
  if (!prevItem || !(key in prevItem)) return {};
  const prevRaw = prevItem[key];
  const curRaw = curItem ? curItem[key] : undefined;
  const same = (prevRaw ?? null) === (curRaw ?? null);
  const disp = prevRaw === null || prevRaw === undefined ? '(未設定)' : typeof prevRaw === 'boolean' ? (prevRaw ? 'ON' : 'OFF') : (prevRaw === '' ? '(空)' : String(prevRaw));
  return {
    hasPrev: true,
    prevLabel: prevLabel || '前段階',
    prevRaw: prevRaw === undefined ? null : prevRaw,
    prevDisplay: disp,
    canRestore: !same
  };
}

function nestedItemRestoreBtn(path, curItem, prevItem, prevLabel) {
  if (!prevItem) return '';
  if (JSON.stringify(curItem || {}) === JSON.stringify(prevItem || {})) return '';
  return `<button type="button" class="tiny-button restore-btn" data-action="restore-field" data-path="${path}" data-value="${esc(JSON.stringify(prevItem))}" title="この項目を${esc(prevLabel || '前段階')}の値に戻します">↺ 復元</button>`;
}

function nestedArrayRestoreBtn(path, curList, prevInfo) {
  if (!prevInfo || !Array.isArray(prevInfo.list)) return '';
  if (JSON.stringify(curList || []) === JSON.stringify(prevInfo.list)) return '';
  return `<button type="button" class="button secondary small" data-action="restore-field" data-path="${path}" data-value="${esc(JSON.stringify(prevInfo.list))}">↺ ${esc(prevInfo.label || '前段階')} (${prevInfo.list.length}件) に復元</button>`;
}

function renderWeaponConditionalModifiers(pfx, list) {
  const mods = list || [];
  const rows = mods.map((cm, ci) => `<div class="subcard">
    <div class="subcard-head"><strong>条件付き補正 #${ci + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.conditionalModifiers" data-index="${ci}">×</button></div>
    ${renderConditionEditor(`${pfx}.conditionalModifiers.${ci}.condition`, cm.condition || {}, '発動条件', summarizeWeaponModOutcome(cm), false)}
    <div class="field-grid four" style="margin-top:8px">
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.damageMultiplier`, '与ダメ倍率 (1.0=等倍)', { min: 0, step: 0.05 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.damageBonus`, '与ダメ加算', { step: 0.5 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.fireCooldownMultiplier`, '連射間隔倍率 (0.5=2倍速)', { min: 0.05, step: 0.05 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.reloadTicksMultiplier`, 'リロード時間倍率', { min: 0.05, step: 0.05 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.spreadMultiplier`, '拡散倍率', { min: 0, step: 0.05 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.headshotDamageMultiplier`, 'HSダメ倍率', { min: 0, step: 0.05 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.knockbackMultiplier`, 'ノックバック倍率', { min: 0, step: 0.05 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.pelletBonus`, 'ペレット追加数', { step: 1 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.pierceBonus`, '貫通追加数', { step: 1 })}
      ${numberInput(`${pfx}.conditionalModifiers.${ci}.rangeMultiplier`, '射程倍率', { min: 0.1, step: 0.05 })}
    </div>
  </div>`).join('');
  return `<div class="section-title"><div><h2>条件付き補正 (${mods.length}) ${helpTip('体力・所持パーク・所持スキル・周囲モブ数などの条件を満たしたときだけ武器性能を強化します。')}</h2></div>${btn('add-nested-arr', '＋ 条件付き補正追加', 'secondary small', `data-path="${pfx}.conditionalModifiers" data-kind="weaponCondMod"`)}</div>
  ${rows || '<div class="muted-row">条件付き補正はありません。</div>'}`;
}

function renderWeaponItemAttributes(pfx, attrs, prevInfo = null) {
  const list = attrs || [];
  const prevList = prevInfo?.list || [];
  const rows = list.map((a, ai) => {
    const prevItem = prevList[ai] || null;
    const f = k => nestedPrevFieldOpts(prevItem, a, k, prevInfo?.label);
    return `<div class="subcard">
      <div class="subcard-head"><strong>Attribute #${ai + 1}: ${esc(a.attribute || '未設定')}</strong><div class="inline-actions">${nestedItemRestoreBtn(`${pfx}.itemAttributes.${ai}`, a, prevItem, prevInfo?.label)}<button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.itemAttributes" data-index="${ai}">×</button></div></div>
      <div class="field-grid four">
        ${textInput(`${pfx}.itemAttributes.${ai}.attribute`, 'Attribute名', { mono: true, datalist: 'dl-attributes', tip: 'Bukkit Attribute名（例: MOVEMENT_SPEED, ATTACK_SPEED, MAX_HEALTH, ARMOR）。', ...f('attribute') })}
        ${numberInput(`${pfx}.itemAttributes.${ai}.amount`, '数値', { step: 0.01, tip: '加減算・乗算する数値（例: MOVEMENT_SPEED に -0.02 で重装武器、0.03 で軽量武器）。', ...f('amount') })}
        ${selectInput(`${pfx}.itemAttributes.${ai}.operation`, '演算方式', ENUMS.attributeOperation, f('operation'))}
        ${selectInput(`${pfx}.itemAttributes.${ai}.slot`, '適用スロット', ENUMS.attributeSlot, f('slot'))}
      </div>
    </div>`;
  }).join('');
  return `<div class="section-title"><div><h2>アイテム Attribute (${list.length})</h2><p>武器アイテム自体に付与する属性補正（移動速度・攻撃速度など）</p></div><div class="inline-actions">${nestedArrayRestoreBtn(`${pfx}.itemAttributes`, list, prevInfo)}${btn('add-nested-arr', '＋ Attribute追加', 'secondary small', `data-path="${pfx}.itemAttributes" data-kind="itemAttribute"`)}</div></div>
  ${rows || '<div class="muted-row">アイテム Attribute はありません。</div>'}`;
}

function renderWeaponHeldPotionEffects(pfx, effects, prevInfo = null) {
  const list = effects || [];
  const prevList = prevInfo?.list || [];
  const rows = list.map((ef, ei) => {
    const prevItem = prevList[ei] || null;
    const f = k => nestedPrevFieldOpts(prevItem, ef, k, prevInfo?.label);
    return `<div class="subcard">
      <div class="subcard-head"><strong>所持時ポーション #${ei + 1}: ${esc(ef.type || '未設定')}</strong><div class="inline-actions">${nestedItemRestoreBtn(`${pfx}.heldPotionEffects.${ei}`, ef, prevItem, prevInfo?.label)}<button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.heldPotionEffects" data-index="${ei}">×</button></div></div>
      <div class="field-grid four">
        ${textInput(`${pfx}.heldPotionEffects.${ei}.type`, 'ポーション種別', { mono: true, datalist: 'dl-potions', tip: 'メインハンドに持っている間だけ付与されるポーション効果（例: SPEED, NIGHT_VISION, JUMP_BOOST）。', ...f('type') })}
        ${numberInput(`${pfx}.heldPotionEffects.${ei}.amplifier`, 'レベル (0=Lv1)', { min: 0, ...f('amplifier') })}
        ${checkInput(`${pfx}.heldPotionEffects.${ei}.particles`, 'パーティクル', { text: '粒子を表示', ...f('particles') })}
        ${checkInput(`${pfx}.heldPotionEffects.${ei}.icon`, 'アイコン', { text: 'HUDに表示', ...f('icon') })}
      </div>
    </div>`;
  }).join('');
  return `<div class="section-title"><div><h2>所持時ポーション効果 (${list.length})</h2><p>この武器を手に持っている間だけプレイヤーに付与される効果</p></div><div class="inline-actions">${nestedArrayRestoreBtn(`${pfx}.heldPotionEffects`, list, prevInfo)}${btn('add-nested-arr', '＋ 所持効果追加', 'secondary small', `data-path="${pfx}.heldPotionEffects" data-kind="heldPotion"`)}</div></div>
  ${rows || '<div class="muted-row">所持時ポーション効果はありません。</div>'}`;
}

function renderWeaponHeldSounds(pfx, sounds, prevInfo = null) {
  const list = sounds || [];
  const prevList = prevInfo?.list || [];
  const rows = list.map((hs, si) => {
    const prevItem = prevList[si] || null;
    const f = k => nestedPrevFieldOpts(prevItem, hs, k, prevInfo?.label);
    return `<div class="subcard">
      <div class="subcard-head"><strong>所持時サウンド #${si + 1}: ${esc(hs.sound || '未設定')}</strong><div class="inline-actions">${nestedItemRestoreBtn(`${pfx}.heldSounds.${si}`, hs, prevItem, prevInfo?.label)}<button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.heldSounds" data-index="${si}">×</button></div></div>
      <div class="field-grid four">
        ${textInput(`${pfx}.heldSounds.${si}.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds', tip: '手に持っている間、設定間隔で鳴らす Bukkit Sound 名。', ...f('sound') })}
        ${numberInput(`${pfx}.heldSounds.${si}.intervalTicks`, '再生間隔 (tick)', { min: 1, hint: ticks(hs.intervalTicks ?? 20), tip: '何tickごとに鳴らすか（20tick=1秒）。', ...f('intervalTicks') })}
        ${numberInput(`${pfx}.heldSounds.${si}.intervalRandomTicks`, '間隔ランダム (±tick)', { min: 0, tip: '再生間隔に ±指定tick のゆらぎを加えます。', ...f('intervalRandomTicks') })}
        ${numberInput(`${pfx}.heldSounds.${si}.chance`, '再生確率 (0.0-1.0)', { min: 0, max: 1, step: 0.05, tip: '各タイミングで鳴る確率（1.0=毎回）。', ...f('chance') })}
        ${numberInput(`${pfx}.heldSounds.${si}.volume`, '音量', { min: 0, step: 0.05, ...f('volume') })}
        ${numberInput(`${pfx}.heldSounds.${si}.volumeRandom`, '音量ランダム (±)', { min: 0, step: 0.05, tip: '音量に ± のランダム幅を加えます。', ...f('volumeRandom') })}
        ${numberInput(`${pfx}.heldSounds.${si}.pitch`, 'ピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, ...f('pitch') })}
        ${numberInput(`${pfx}.heldSounds.${si}.pitchRandom`, 'ピッチランダム (±)', { min: 0, step: 0.05, tip: 'ピッチに ± のランダム幅を加えます。', ...f('pitchRandom') })}
        ${checkInput(`${pfx}.heldSounds.${si}.selfOnly`, '本人のみに再生', { text: '所持者本人にだけ聞こえる', tip: 'ONにすると所持者本人のみに再生され、OFFにすると周囲にも聞こえます。', ...f('selfOnly') })}
      </div>
    </div>`;
  }).join('');
  return `<div class="section-title"><div><h2>所持時サウンド (${list.length})</h2><p>この武器を手に持っている間、設定した間隔・ランダム性で音を鳴らします</p></div><div class="inline-actions">${nestedArrayRestoreBtn(`${pfx}.heldSounds`, list, prevInfo)}${btn('add-nested-arr', '＋ 所持サウンド追加', 'secondary small', `data-path="${pfx}.heldSounds" data-kind="heldSound"`)}</div></div>
  ${rows || '<div class="muted-row">所持時サウンドはありません。</div>'}`;
}

function describeEffectCueFormulaContext(cuePath) {
  let originDesc = '演出の発生地点';
  let hasEntityProviders = false;
  if (cuePath.includes('.hitEffectCues') || cuePath.includes('.criticalHitEffectCues')) {
    originDesc = '銃弾の着弾・ヒット地点';
  } else if (cuePath.startsWith('content.weapons.') || cuePath.startsWith('content.ultimates.')) {
    originDesc = '射撃プレイヤーの目線位置';
  } else if (cuePath.startsWith('content.meleeWeapon')) {
    originDesc = '攻撃プレイヤー足元（ヒット時は対象位置+Y1.0）';
  } else if (cuePath.startsWith('content.skills.')) {
    originDesc = 'スキル発動プレイヤーの足元';
  } else if (cuePath.startsWith('content.powerUps.')) {
    originDesc = 'パワーアップ取得プレイヤーの足元';
  } else if (cuePath.startsWith('content.teamMachines.')) {
    originDesc = 'マシン使用プレイヤーの足元';
  } else if (cuePath.startsWith('content.mobs.')) {
    originDesc = 'モブの現在位置（アビリティは目線、その他は足元）';
  } else if (cuePath.startsWith('content.motionStyles.')) {
    originDesc = cuePath.includes('.actions.')
      ? 'アクションの基準点 Anchor（SELFかつオフセット0時はモブ足元追従、TARGET/LOCKED_POINT/オフセットあり時は基準点固定）'
      : 'ステップ開始時のモブ足元（継続再生時はモブ追従）';
    hasEntityProviders = true;
  } else if (cuePath.includes('effectPresets')) {
    originDesc = 'ストーリー/地形イベントの指定座標（未指定時は対象NPC/プレイヤー）';
    hasEntityProviders = true;
  }
  const fallbackNote = hasEntityProviders
    ? '<code>px..puz</code>=プレイヤー、<code>zx..zdz</code>(<code>mx..mdz</code>)=対象NPC（未指定時は <code>ox,oy,oz</code> にフォールバック）。'
    : '<strong>注意:</strong> この設定箇所では <code>px..puz</code> や <code>zx..zdz</code>(<code>mx..mdz</code>) に個別対象が渡されないため、すべて <code>ox,oy,oz</code>（基準点）と同値になります。';
  return `<div class="muted-note" style="margin-top:6px;line-height:1.5">
    <div><strong>この欄の基準点 (<code>ox,oy,oz</code>):</strong> ${originDesc} ／ ${fallbackNote}</div>
    <div><strong>時間・サンプル変数:</strong> <code>t</code>(0〜1進行率), <code>tick</code>, <code>sec</code>, <code>i</code>(0〜n-1), <code>n</code>(サンプル数), <code>u</code>(0〜1), <code>angle</code>(<strong>0〜2π ラジアン</strong>: 2π×i/n)</div>
  </div>${renderFormulaFunctionsDetails()}`;
}

function renderEffectCuesEditor(pfx, cues, title = '追加演出キュー（複数同時・継続/ランダム）', prevInfo = null, cueKey = 'effectCues') {
  const list = cues || [];
  const prevList = prevInfo?.list || [];
  const cuePath = `${pfx}.${cueKey}`;
  const rows = list.map((c, ci) => {
    const prevItem = prevList[ci] || null;
    const f = k => nestedPrevFieldOpts(prevItem, c, k, prevInfo?.label);
    const labelParts = [c.particle, c.sound].filter(Boolean).join(' + ') || '未設定';
    const hasDuration = Number(c.durationTicks || 0) > 0;
    const soundActive = isSoundSet(c.sound);
    const particleActive = isParticleSet(c.particle);
    const colorable = isColorableParticle(c.particle, c.particleColor);
    const dustSized = isDustSizedParticle(c.particle);
    return `<div class="subcard">
      <div class="subcard-head"><strong>演出 #${ci + 1}: ${esc(labelParts)}</strong><div class="inline-actions">${nestedItemRestoreBtn(`${cuePath}.${ci}`, c, prevItem, prevInfo?.label)}<button class="tiny-button danger" data-action="del-nested-arr" data-path="${cuePath}" data-index="${ci}">×</button></div></div>
      <div class="field-grid four">
        ${numberInput(`${cuePath}.${ci}.delayTicks`, '開始遅延 (経過時間)', { min: 0, hint: ticks(c.delayTicks), tip: '発動から鳴り始める（発生し始める）までの待機tick（20tick=1秒）。', ...f('delayTicks') })}
        ${numberInput(`${cuePath}.${ci}.durationTicks`, '継続時間 (0=1回)', { min: 0, hint: ticks(c.durationTicks), tip: '0で1回のみ発生。1以上にするとこのtick数の間、設定間隔で繰り返し発生します。', ...f('durationTicks') })}
        ${hasDuration ? numberInput(`${cuePath}.${ci}.intervalTicks`, '発生間隔', { min: 1, hint: ticks(c.intervalTicks), tip: '継続時間中に何tickごとに発生させるか。', ...f('intervalTicks') }) : ''}
        ${hasDuration ? numberInput(`${cuePath}.${ci}.intervalRandomTicks`, '間隔ランダム (±tick)', { min: 0, tip: '毎回の発生間隔に ±指定tick のランダムなゆらぎを加えます。', ...f('intervalRandomTicks') }) : ''}
        ${numberInput(`${cuePath}.${ci}.chance`, '発生確率 (0.0-1.0)', { min: 0, max: 1, step: 0.05, tip: '各タイミングで実際に発生する確率（1.0=毎回、0.5=50%）。', ...f('chance') })}
        ${textInput(`${cuePath}.${ci}.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds', tip: '再生する Bukkit Sound 名（空欄で音なし）。', ...f('sound') })}
        ${soundActive ? numberInput(`${cuePath}.${ci}.soundVolume`, '音量', { min: 0, step: 0.05, ...f('soundVolume') }) : ''}
        ${soundActive ? numberInput(`${cuePath}.${ci}.soundVolumeRandom`, '音量ランダム (±)', { min: 0, step: 0.05, tip: '音量に ± のランダム幅を加えます。', ...f('soundVolumeRandom') }) : ''}
        ${soundActive ? numberInput(`${cuePath}.${ci}.soundPitch`, 'ピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, ...f('soundPitch') }) : ''}
        ${soundActive ? numberInput(`${cuePath}.${ci}.soundPitchRandom`, 'ピッチランダム (±)', { min: 0, step: 0.05, tip: '音程に ± のランダム幅を加えます。', ...f('soundPitchRandom') }) : ''}
        ${textInput(`${cuePath}.${ci}.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles', tip: '発生させる Bukkit Particle 名（空欄でパーティクルなし）。色付きにする場合は DUST 等を指定してください。', ...f('particle') })}
        ${colorable ? colorInput(`${cuePath}.${ci}.particleColor`, 'パーティクル色', f('particleColor')) : ''}
        ${dustSized ? numberInput(`${cuePath}.${ci}.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1, ...f('particleSize') }) : ''}
        ${particleActive ? numberInput(`${cuePath}.${ci}.particleCount`, '粒子数', { min: 1, ...f('particleCount') }) : ''}
        ${particleActive ? numberInput(`${cuePath}.${ci}.particleOffsetX`, '拡散 X', { min: 0, step: 0.1, ...f('particleOffsetX') }) : ''}
        ${particleActive ? numberInput(`${cuePath}.${ci}.particleOffsetY`, '拡散 Y', { min: 0, step: 0.1, ...f('particleOffsetY') }) : ''}
        ${particleActive ? numberInput(`${cuePath}.${ci}.particleOffsetZ`, '拡散 Z', { min: 0, step: 0.1, ...f('particleOffsetZ') }) : ''}
        ${particleActive ? numberInput(`${cuePath}.${ci}.particleSpeed`, '粒子速度', { min: 0, step: 0.02, ...f('particleSpeed') }) : ''}
      </div>
      ${particleActive ? (() => {
        const hasFormula = Boolean(c.formulaEnabled || c.formulaX || c.formulaY || c.formulaZ);
        return accordion(`cue:formula:${cuePath}:${ci}`, '数式パーティクル (方程式で座標指定)', `
          <div class="header-actions" style="margin-bottom:8px">
            ${hasFormula
              ? btn('toggle-particle-formula', '× 数式指定を解除', 'danger small', `data-path="${cuePath}.${ci}" data-enable="false"`)
              : btn('toggle-particle-formula', '＋ 数式で座標を指定', 'primary small', `data-path="${cuePath}.${ci}" data-enable="true"`)}
            ${btn('apply-particle-formula-preset', '魔法陣リング', 'secondary small', `data-path="${cuePath}.${ci}" data-preset="ring"`)}
            ${btn('apply-particle-formula-preset', '螺旋オーラ', 'secondary small', `data-path="${cuePath}.${ci}" data-preset="helix"`)}
            ${btn('apply-particle-formula-preset', '視点レーザー', 'secondary small', `data-path="${cuePath}.${ci}" data-preset="laser"`)}
            ${btn('apply-particle-formula-preset', 'プレイヤー→ゾンビ線', 'secondary small', `data-path="${cuePath}.${ci}" data-preset="beam"`)}
            ${btn('apply-particle-formula-preset', '波紋リング', 'secondary small', `data-path="${cuePath}.${ci}" data-preset="ripple"`)}
          </div>
          ${hasFormula ? `
            <div class="field-grid two">
              ${selectInput(`${cuePath}.${ci}.formulaSpace`, '座標モード', ENUMS.formulaSpace)}
              ${numberInput(`${cuePath}.${ci}.formulaSamples`, 'サンプル数 (1〜256)', { min: 1, max: 256 })}
            </div>
            <div class="field-grid three">
              ${textInput(`${cuePath}.${ci}.formulaX`, 'X式 (formulaX)', { mono: true, placeholder: 'cos(angle)*2' })}
              ${textInput(`${cuePath}.${ci}.formulaY`, 'Y式 (formulaY)', { mono: true, placeholder: '0.2' })}
              ${textInput(`${cuePath}.${ci}.formulaZ`, 'Z式 (formulaZ)', { mono: true, placeholder: 'sin(angle)*2' })}
            </div>
            ${describeEffectCueFormulaContext(cuePath)}
          ` : '<p class="muted-row">上のボタンまたはプリセットを押すと方程式エディタが開きます。</p>'}
        `, { compact: true, badge: hasFormula ? 'ON' : 'OFF', badgeActive: hasFormula, defaultOpen: hasFormula });
      })() : ''}
    </div>`;
  }).join('');
  return `<div class="section-title"><div><h2>${esc(title)} (${list.length})</h2><p>複数の音・パーティクルを同時に、開始遅延・継続時間・間隔・ランダムさ付きで再生できます</p></div><div class="inline-actions">${nestedArrayRestoreBtn(cuePath, list, prevInfo)}${btn('add-nested-arr', '＋ 演出追加', 'secondary small', `data-path="${cuePath}" data-kind="effectCue"`)}</div></div>
  ${rows || '<div class="muted-row">追加演出キューはありません。</div>'}`;
}

function renderWeaponPotionEffects(pfx, effects, emptyMessage = '命中時ポーション効果はありません。', prevInfo = null) {
  const list = effects || [];
  const prevList = prevInfo?.list || [];
  const rows = list.map((ef, ei) => {
    const prevItem = prevList[ei] || null;
    const f = k => nestedPrevFieldOpts(prevItem, ef, k, prevInfo?.label);
    return `<div class="subcard">
      <div class="subcard-head"><strong>命中効果 #${ei + 1}</strong><div class="inline-actions">${nestedItemRestoreBtn(`${pfx}.onHitPotionEffects.${ei}`, ef, prevItem, prevInfo?.label)}<button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.onHitPotionEffects" data-index="${ei}">×</button></div></div>
      <div class="field-grid three">
        ${textInput(`${pfx}.onHitPotionEffects.${ei}.type`, '効果タイプ', { mono: true, datalist: 'dl-potions', ...f('type') })}
        ${numberInput(`${pfx}.onHitPotionEffects.${ei}.durationTicks`, '持続時間', { min: 1, hint: ticks(ef.durationTicks), ...f('durationTicks') })}
        ${numberInput(`${pfx}.onHitPotionEffects.${ei}.amplifier`, 'レベル (0=Lv1)', { min: 0, ...f('amplifier') })}
      </div>
      <div style="margin-top:8px">
        ${checkInput(`${pfx}.onHitPotionEffects.${ei}.criticalOnly`, '発動条件', { text: 'クリティカルヒット（HS）時のみ適用', tip: 'ONにするとヘッドショット（クリティカルヒット）時のみ付与します。OFFなら通常命中時にも付与されます。', ...f('criticalOnly') })}
      </div>
    </div>`;
  }).join('');
  return `<div class="section-title"><div><h2>命中時ポーション効果 (${list.length})</h2></div><div class="inline-actions">${nestedArrayRestoreBtn(`${pfx}.onHitPotionEffects`, list, prevInfo)}${btn('add-nested-arr', '＋ 効果追加', 'secondary small', `data-path="${pfx}.onHitPotionEffects" data-kind="weaponPotion"`)}</div></div>
  ${rows || `<div class="muted-row">${esc(emptyMessage)}</div>`}`;
}

function fireModeChoices(currentVal, allowInherit = false) {
  const base = allowInherit ? [['', '元武器から継承 (空)'], ...ENUMS.fireMode] : [...ENUMS.fireMode];
  const cur = currentVal ?? '';
  if (cur && !base.some(([v]) => v === cur)) {
    base.push([cur, `${cur} (カスタム / 既存値)`]);
  }
  return base;
}

const FIRE_MODE_TIP = [
  '射撃の基本動作（排他）を選択します：',
  '・SINGLE: 即着ヒットスキャン弾（散弾・バースト・連鎖・炎上等は下のモジュールで追加）',
  '・PROJECTILE_EFFECT: 雪玉などの飛翔体を飛ばす（着弾爆発は爆発モジュールで追加）',
  '・SPECIAL: 弾を飛ばさず周囲の敵へ衝撃波攻撃（範囲等は周囲攻撃モジュールで設定）',
  '※ パークやスキルの「対象fireMode」絞り込みにも使われます。'
].join('\n');

const FIRE_MODE_ULTIMATE_TIP = [
  '射撃の基本動作（排他）を選択します：',
  '・空欄: 元武器の射撃モードをそのまま継承',
  '・SINGLE: 即着ヒットスキャン弾（散弾・バースト・連鎖・炎上等は下のモジュールで追加）',
  '・PROJECTILE_EFFECT: 雪玉などの飛翔体を飛ばす（着弾爆発は爆発モジュールで追加）',
  '・SPECIAL: 弾を飛ばさず周囲の敵へ衝撃波攻撃（範囲等は周囲攻撃モジュールで設定）'
].join('\n');

function renderWeaponForm(w, i) {
  const pfx = `content.weapons.${i}`;
  const mode = (w.fireMode || 'SINGLE').toUpperCase();
  const delivery = (w.deliveryMode || '').toUpperCase();

  const isProj = delivery === 'PROJECTILE' || (!delivery && (mode === 'PROJECTILE_EXPLOSIVE' || mode === 'PROJECTILE_EFFECT'));
  const activeModules = {
    shotgun: (w.pelletCount || 1) > 1 || (w.spreadDegrees || 0) > 0,
    centerSpread: (w.centerYawSpread || 0) > 0 || (w.centerPitchSpread || 0) > 0,
    burst: (w.burstCount || 1) > 1,
    chain: (w.chainTargets || 0) > 0 || (w.chainRadius || 0) > 0,
    explosion: (w.explosionRadius || 0) > 0,
    special: (w.specialRadius || 0) > 0 || delivery === 'SPECIAL' || (!delivery && mode === 'SPECIAL'),
    fire: (w.fireTicks || 0) > 0,
    typeEffective: (w.targetMobIds || []).length > 0 || (w.targetMultiplier != null && w.targetMultiplier !== 1),
    recoil: (w.recoilYaw || 0) !== 0 || (w.recoilPitch || 0) !== 0 || (w.recoilYawSpread || 0) > 0 || (w.recoilPitchSpread || 0) > 0,
    recoilPush: (w.recoilPushForward || 0) !== 0 || (w.recoilPushRight || 0) !== 0 || (w.recoilPushUp || 0) !== 0,
    fireEffects: (w.fireEffects || []).length > 0 || (w.fireEffectPresetIds || []).length > 0,
    onHitEffects: (w.onHitEffects || []).length > 0 || (w.onHitEffectPresetIds || []).length > 0,
    terrainTriggers: (w.terrainTriggers || []).length > 0
  };

  const moduleCards = [];
  if (isProj) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>飛翔体パラメータ ${helpTip('雪玉などの飛翔体を飛ばす際の外見や速度を設定します。')}</strong></div>
      <div class="field-grid two">
        ${textInput(`${pfx}.projectileVisualMaterial`, '飛翔体見た目素材', { mono: true, datalist: 'dl-materials', tip: 'ロケット弾などの飛翔体アイテム素材。空欄で標準の雪玉になります。' })}
        ${numberInput(`${pfx}.projectileSpeed`, '弾速', { min: 0.1, step: 0.1, tip: '1tickあたりの飛翔速度の倍率（1.5前後が標準）。' })}
      </div>
    </div>`);
  }
  if (activeModules.shotgun) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>散弾（マルチペレット） ${helpTip('1回の射撃で複数の弾をランダムに拡散させて同時発射します。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="shotgun" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.pelletCount`, 'ペレット数', { min: 1, tip: '1射撃で発射する弾数。' })}
        ${numberInput(`${pfx}.spreadDegrees`, '拡散角度', { min: 0, step: 0.5, tip: '弾が広がる最大角度（度）。' })}
      </div>
    </div>`);
  }
  if (activeModules.centerSpread) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>射撃精度 ${helpTip('発射ごとに弾を打ち出す中心軸（基準方向）がランダムにずれるようになります。\n単発・散弾・飛翔体すべてに適用され、散弾ではペレット全体の基準軸がズレます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="centerSpread" data-enable="false">×</button></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.centerYawSpread`, '横ブレ幅 (度)', { min: 0, step: 0.5, tip: '左右（Yaw）方向の中心軸ズレ幅（度）です。\n・0: 横ブレなし\n・例 4: ±2度の範囲で左右にランダムにズレます' })}
        ${numberInput(`${pfx}.centerPitchSpread`, '縦ブレ幅 (度)', { min: 0, step: 0.5, tip: '上下（Pitch）方向の中心軸ズレ幅（度）です。\n・0: 縦ブレなし\n・例 4: ±2度の範囲で上下にランダムにズレます' })}
        ${numberInput(`${pfx}.sneakSpreadMultiplier`, 'シフト時ブレ倍率', { min: 0, step: 0.05, tip: 'シフト（スニーク）中に縦横のブレ幅をどれだけ軽減するかの倍率です。\n・0: シフト時は完全にブレなし\n・0.5: ブレ幅を半分に軽減\n・1: 軽減なし（通常と同じ）' })}
      </div>
    </div>`);
  }
  if (activeModules.burst) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>バースト連射 ${helpTip('1回のクリックで指定回数だけ一定間隔で自動連射します（弾薬も都度消費）。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="burst" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.burstCount`, 'バースト数', { min: 1, tip: '1クリックで連射する回数。' })}
        ${numberInput(`${pfx}.burstIntervalTicks`, 'バースト間隔', { min: 1, hint: ticks(w.burstIntervalTicks), tip: '連射中の各発の間隔tick（20tick=1秒）。' })}
      </div>
    </div>`);
  }
  if (activeModules.chain) {
    const useChainFixed = (w.chainDamage ?? -1) >= 0;
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>連鎖電撃 ${helpTip('命中した敵から周囲の別の敵へ電撃のように追加ヒットが連鎖します。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="chain" data-enable="false">×</button></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.chainTargets`, '連鎖数', { min: 0, tip: '初弾後に連鎖する最大敵数。' })}
        ${numberInput(`${pfx}.chainRadius`, '連鎖半径', { min: 0, step: 0.5, tip: '次の敵を探す距離（ブロック）。' })}
        ${numberInput(`${pfx}.chainDamage`, '連鎖固定ダメージ (-1で倍率使用)', { min: -1, step: 0.5, tip: '0以上で固定ダメージを指定、-1なら下の倍率を使用。' })}
        ${!useChainFixed ? numberInput(`${pfx}.chainDamageMultiplier`, '連鎖ダメージ倍率', { min: 0, step: 0.1, tip: '連鎖固定ダメージが -1 のときに基礎ダメージへ掛ける倍率。' }) : ''}
        ${numberInput(`${pfx}.chainKnockback`, '連鎖ノックバック (-1で通常)', { min: -1, step: 0.1, tip: '連鎖ヒット時のノックバック。-1で武器の通常ノックバックを使用。' })}
        ${checkInput(`${pfx}.chainGold`, '連鎖Gold', { text: '連鎖ヒットでもGold付与', tip: 'ONにすると連鎖で当たった敵からも命中Goldを獲得します。' })}
      </div>
    </div>`);
  }
  if (activeModules.explosion) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>着弾爆発 ${helpTip('弾や飛翔体が当たった地点（または最大射程）で爆発を起こし、周囲の敵に範囲ダメージを与えます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="explosion" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.explosionRadius`, '爆発半径', { min: 0, step: 0.5, tip: '爆発ダメージが届く半径（ブロック）。' })}
        ${numberInput(`${pfx}.explosionDamage`, '爆発ダメージ (0で基礎ダメ)', { min: 0, step: 0.5, tip: '0を指定すると武器の基礎ダメージが使われます。' })}
      </div>
    </div>`);
  }
  if (activeModules.special) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>周囲攻撃（衝撃波） ${helpTip('発射時に自分の周囲にいる敵へダメージと強いノックバックを与えます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="special" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.specialRadius`, '攻撃半径', { min: 0, step: 0.5, tip: '自分の周囲で攻撃が届く半径（ブロック）。' })}
        ${numberInput(`${pfx}.specialMaxTargets`, '最大対象数', { min: 0, tip: '1回の発動で巻き込める最大モブ数（近い順）。' })}
        ${numberInput(`${pfx}.specialCooldownTicks`, 'ノックバッククールダウン', { min: 0, hint: ticks(w.specialCooldownTicks), tip: '強い吹き飛ばしノックバックが再発動するまでの待機tick。' })}
        ${numberInput(`${pfx}.specialKnockback`, '衝撃ノックバック', { min: 0, step: 0.1, tip: 'クールダウン完了時に敵を吹き飛ばす強さ。' })}
      </div>
    </div>`);
  }
  if (activeModules.fire) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>炎上付与 ${helpTip('命中した敵を炎上させ、継続ダメージを与えます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="fire" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.fireTicks`, '炎上時間', { min: 0, hint: ticks(w.fireTicks), tip: '命中した敵が燃え続ける時間（20tick=1秒）。' })}
      </div>
    </div>`);
  }
  if (activeModules.typeEffective) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>特効倍率 ${helpTip('指定したモブIDに対して与えるダメージを倍率で増減させます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="typeEffective" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${arrayInput(`${pfx}.targetMobIds`, '特効対象モブID', { mono: true, tip: '倍率を適用するモブID（カンマ区切り）。' })}
        ${numberInput(`${pfx}.targetMultiplier`, '特効ダメージ倍率', { min: 0, step: 0.1, tip: '対象モブに命中したときのダメージ倍率（例: 1.5で1.5倍）。' })}
      </div>
    </div>`);
  }
  if (activeModules.recoil) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>リコイル（視点跳ね） ${helpTip('発射ごとにプレイヤーの視点を跳ね上げます。ランダム幅を指定すると散弾のようにブレます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="recoil" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.recoilYaw`, 'Yaw基準', { step: 0.5, tip: '発射ごとの左右角度変化（正で右、負で左）。' })}
        ${numberInput(`${pfx}.recoilYawSpread`, 'Yawランダム幅 (度)', { min: 0, step: 0.5, tip: '散弾と同じく ±(幅/2) の範囲で左右にランダムブレを加えます。' })}
        ${numberInput(`${pfx}.recoilPitch`, 'Pitch基準', { step: 0.5, tip: '発射ごとの上下角度変化（正で上向き）。' })}
        ${numberInput(`${pfx}.recoilPitchSpread`, 'Pitchランダム幅 (度)', { min: 0, step: 0.5, tip: '散弾と同じく ±(幅/2) の範囲で上下にランダムブレを加えます。' })}
      </div>
    </div>`);
  }
  if (activeModules.recoilPush) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>反動吹き飛び（視点基準） ${helpTip('発射した瞬間にプレイヤー自身を視点基準の向きへ加速させます（後方ノックバックやロケットジャンプ等）。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="recoilPush" data-enable="false">×</button></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.recoilPushForward`, '前後 (負で後方)', { step: 0.1, tip: '視点の正面方向への加速度（負で後ろへノックバック、正で前へ突進）。' })}
        ${numberInput(`${pfx}.recoilPushRight`, '左右 (正で右)', { step: 0.1, tip: '視点の右方向への加速度（正で右、負で左）。' })}
        ${numberInput(`${pfx}.recoilPushUp`, '上下 (正で上)', { step: 0.1, tip: '視点の上方向への加速度（正で上方向へ浮く）。' })}
      </div>
    </div>`);
  }
  if (activeModules.fireEffects) {
    moduleCards.push(renderSkillEffectModule({
      asSubcard: true,
      title: '発射時効果',
      tip: 'この銃を発射したとき、自分・味方・周囲の敵に効果を発動します。',
      headerActionsHtml: `<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="fireEffects" data-enable="false">×</button>`,
      presetIdsPath: `${pfx}.fireEffectPresetIds`,
      listPath: `${pfx}.fireEffects`,
      list: w.fireEffects,
      kind: 'skillEffect'
    }));
  }
  if (activeModules.onHitEffects) {
    moduleCards.push(renderSkillEffectModule({
      asSubcard: true,
      title: '命中時効果',
      tip: '弾が敵に命中したとき、当たったモブ・自分・味方・周囲に効果を発動します。',
      headerActionsHtml: `<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="onHitEffects" data-enable="false">×</button>`,
      presetIdsPath: `${pfx}.onHitEffectPresetIds`,
      listPath: `${pfx}.onHitEffects`,
      list: w.onHitEffects,
      kind: 'skillEffect',
      includeHitTarget: true
    }));
  }
  if (activeModules.terrainTriggers) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>射撃時・ランダム地形発動 ${helpTip('銃を撃ったとき、設定した確率と揺らぎ幅で壁や足場などを生成できます。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="terrainTriggers" data-enable="false">×</button></div>
      ${renderWeaponTerrainTriggersEditor(`${pfx}.terrainTriggers`, w.terrainTriggers)}
    </div>`);
  }

  const addModuleButtons = [
    ['shotgun', '散弾', '1回の射撃で複数ペレットを拡散発射します'],
    ['centerSpread', '射撃精度', '発射ごとに弾を打ち出す中心軸をランダムにずらします（シフト軽減対応）'],
    ['burst', 'バースト', '1クリックで複数回自動連射します'],
    ['chain', '連鎖', '命中した敵から周囲の敵へ電撃を連鎖させます'],
    ['explosion', '爆発', '着弾地点で範囲爆発ダメージを与えます'],
    ['special', '周囲攻撃', '発射時に周囲の敵へ衝撃波ダメージとノックバックを与えます'],
    ['fire', '炎上', '命中した敵を炎上させます'],
    ['typeEffective', '特効', '特定のモブIDへのダメージ倍率を設定します'],
    ['recoil', 'リコイル', '発射ごとにプレイヤーの視点を跳ねさせます'],
    ['recoilPush', '反動吹き飛び', '発射時に視点基準の方向へ自分を吹き飛ばします'],
    ['fireEffects', '発射時効果', '発射時に自分や周囲へ効果を発動します'],
    ['onHitEffects', '命中時効果', '命中時に当たったモブや自分・周囲へ効果を発動します']
  ].filter(([k]) => !activeModules[k])
   .map(([k, label, titleText]) => btn('toggle-weapon-module', `＋ ${label}`, 'secondary small', `data-path="${pfx}" data-module="${k}" data-enable="true" title="${esc(titleText)}"`))
   .join('');

  const resolvedDelivery = delivery || (mode === 'PROJECTILE_EXPLOSIVE' || mode === 'PROJECTILE_EFFECT' ? 'PROJECTILE' : mode === 'SPECIAL' ? 'SPECIAL' : 'HITSCAN');
  const isSpecialDelivery = resolvedDelivery === 'SPECIAL';
  const hasDurability = (w.maxDurability || 0) > 0;
  const heldCount = (w.itemAttributes || []).length + (w.heldPotionEffects || []).length + (w.heldSounds || []).length + (w.exclusionGroup ? 1 : 0) + (w.incompatibleIds || []).length;
  const condModCount = (w.conditionalModifiers || []).length;
  const fxCount = (w.effectCues || []).length + (w.hitEffectCues || []).length + (w.criticalHitEffectCues || []).length;
  const fxBadge = fxCount ? `追加演出 ${fxCount}件` : (isSoundSet(w.sound) || isParticleSet(w.particle) ? '設定あり' : '標準');

  const basicBody = `
  ${segment('識別・見た目', `
    <div class="field-grid three">
      ${textInput(`${pfx}.weaponId`, '武器ID', { mono: true, tip: 'ショップや初期武器で参照するID。' })}
      ${textInput(`${pfx}.displayName`, '表示名', { tip: 'アイテム名やショップ表示名（&色コード可）。' })}
      ${textInput(`${pfx}.material`, '素材', { mono: true, datalist: 'dl-materials', tip: '銃アイコンとなるBukkit Material名。' })}
    </div>
    <div class="field-grid" style="margin-top:8px">
      ${textareaLinesInput(`${pfx}.lore`, '武器Lore（任意・1行ごと）', { span: 2, rows: 2, placeholder: '空欄可（&色コード可）。下の自動ステータス行の上に表示されます。' })}
    </div>
  `)}
  ${segment('射撃・弾薬・性能', `
    <div class="field-grid three">
      ${selectInput(`${pfx}.fireMode`, '射撃モード', fireModeChoices(w.fireMode, false), { tip: FIRE_MODE_TIP })}
      ${selectInput(`${pfx}.deliveryMode`, '発射方式（排他）', ENUMS.deliveryMode, { tip: '排他的な弾の発射方式を選択します：\n・自動: 射撃モード名から自動推論\n・HITSCAN: 即着弾（通常の銃・散弾・バースト・連鎖等）\n・PROJECTILE: 飛翔体（雪玉などの実体弾を発射）\n・SPECIAL: 周囲攻撃（弾を飛ばさず周囲に衝撃波）' })}
      ${numberInput(`${pfx}.damage`, '基礎ダメージ', { min: 0.1, step: 0.5, tip: '1発（ショットガンは1ペレット）あたりのダメージ。' })}
      ${numberInput(`${pfx}.fireCooldownTicks`, '射撃間隔', { min: 0, hint: ticks(w.fireCooldownTicks), tip: '発射ごとのクールダウンtick（20tick=1秒）。' })}
      ${numberInput(`${pfx}.magazineSize`, 'マガジン装弾数', { min: 1, tip: '1リロードで撃てる弾数。' })}
      ${!w.infiniteAmmo ? numberInput(`${pfx}.reserveAmmo`, '予備弾薬数', { min: 0, tip: '所持できる予備弾薬の最大数。' }) : ''}
      ${numberInput(`${pfx}.reloadTicks`, 'リロード時間', { min: 1, hint: ticks(w.reloadTicks), tip: 'リロード完了までにかかるtick。' })}
      ${!isSpecialDelivery ? numberInput(`${pfx}.range`, '射程距離', { min: 1, step: 1, tip: '弾が届く最大距離（ブロック）。' }) : ''}
      ${!isSpecialDelivery ? numberInput(`${pfx}.pierceCount`, '貫通数 (-1で無制限)', { min: -1, tip: '1発の弾が敵を貫通できる回数です。\n・0: 貫通しない（1体のみ命中）\n・1: 1回貫通して最大2体に命中\n・-1: 射程内の敵すべてを無制限に貫通' }) : ''}
      ${numberInput(`${pfx}.knockback`, 'ノックバック', { min: 0, step: 0.1, tip: '命中時にモブを押し戻す強さ。' })}
    </div>
  `)}
  ${segment('ヘッドショット・報酬・動作フラグ', `
    <div class="field-grid four">
      ${numberInput(`${pfx}.headshotDamageMultiplier`, 'HSダメージ倍率', { min: 0.1, step: 0.1, tip: 'ヘッドショット時のダメージ倍率。' })}
      ${numberInput(`${pfx}.headshotKnockbackMultiplier`, 'HSノックバック倍率', { min: 0, step: 0.1, tip: 'ヘッドショット時のノックバック倍率。' })}
      ${numberInput(`${pfx}.goldPerHit`, '命中Gold', { min: 0, tip: '命中時に獲得するGold。' })}
      ${numberInput(`${pfx}.headshotGold`, 'ヘッドショットGold (-1で通常と同じ)', { min: -1, tip: 'ヘッドショットで命中したときに獲得するGoldです。-1 にすると通常の「命中Gold」と同じ金額になります。' })}
    </div>
    <div class="field-grid four" style="margin-top:8px">
      ${checkInput(`${pfx}.infiniteAmmo`, '無限弾薬', { text: '弾薬を消費しない', tip: '予備弾が減らなくなります。' })}
      ${checkInput(`${pfx}.autoReloadOnEmpty`, '自動リロード', { text: '弾切れ時に自動リロード', tip: 'マガジン0になった瞬間に自動でリロード開始します。' })}
      ${checkInput(`${pfx}.headshotArmorPierce`, 'HS防具貫通', { text: 'HS時に防具無視', tip: 'ヘッドショット時に敵の防御を貫通します。' })}
      ${checkInput(`${pfx}.canHitPlayersDisguisedAsZombies`, 'ゾンビ姿プレイヤー攻撃', { text: 'ゾンビ姿のプレイヤーを撃てる', tip: 'ONにすると、ゾンビ擬態中の味方プレイヤーにも弾が当たりダメージを与えられるようになります（friendlyFireがOFFでも有効）。' })}
    </div>
  `)}`;

  const modulesBody = `
    ${moduleCards.length ? moduleCards.join('') : '<div class="muted-row">追加モジュールはありません（下のボタンから追加できます）。</div>'}
    ${addModuleButtons ? `<div class="header-actions" style="margin-top:4px">${addModuleButtons}</div>` : ''}`;

  const heldBody = `
    ${segment('所持制限・排他グループ', `
      <div class="field-grid two">
        ${textInput(`${pfx}.exclusionGroup`, '排他グループ名', { mono: true, placeholder: '例: heavy_weapon' })}
        ${arrayInput(`${pfx}.incompatibleIds`, '同時所持不可ID (武器/パーク/スキル)', { mono: true, placeholder: '例: rocket_launcher, minigun' })}
      </div>
    `)}
    ${renderWeaponItemAttributes(pfx, w.itemAttributes)}
    ${renderWeaponHeldPotionEffects(pfx, w.heldPotionEffects)}
    ${renderWeaponHeldSounds(pfx, w.heldSounds)}`;

  const durabilityBody = `
    <div class="field-grid three">
      ${numberInput(`${pfx}.maxDurability`, '最大耐久値 (0=無制限)', { min: 0, tip: '0より大きくするとプラグイン管理の耐久値が有効になります（銃のリロードバーとは別でLoreに表示）。' })}
      ${hasDurability ? numberInput(`${pfx}.durabilityCostPerShot`, '1発あたりの耐久消費', { min: 0 }) : ''}
      ${hasDurability ? checkInput(`${pfx}.breakOnZeroDurability`, '耐久0で消滅', { text: '0になると壊れて消える（OFFなら修理まで撃てない）' }) : ''}
      ${hasDurability ? checkInput(`${pfx}.repairable`, '修理可能', { text: '修理ショップで修理できる' }) : ''}
      ${hasDurability ? checkInput(`${pfx}.restoreDurabilityOnRepurchase`, '再購入で耐久値回復', { text: '銃ショップ再購入（弾補充）時に耐久も全回復', tip: 'ONにすると、同じ銃のショップを再購入したときに耐久値が最大まで復活します。' }) : ''}
      ${hasDurability && w.repairable !== false ? arrayInput(`${pfx}.repairShopIds`, '修理可能ショップID (空で全修理所)', { mono: true, tip: 'ここで指定した shopId の REPAIR ショップでのみ修理できるようになります。空欄なら全ての修理所で修理可能です。' }) : ''}
    </div>`;

  const fireColorable = isColorableParticle(w.particle, w.particleColor);
  const fireDustSized = isDustSizedParticle(w.particle);
  const fireSoundOn = isSoundSet(w.sound);
  const emptySoundOn = isSoundSet(w.emptySound);

  const hitSelfSoundOn = isSoundNotNone(w.hitSelfSound);
  const hitWorldSoundOn = isSoundSet(w.hitWorldSound);
  const hitPartOn = isParticleSet(w.hitParticle);
  const hitColorable = isColorableParticle(w.hitParticle, w.hitParticleColor);
  const hitDustSized = isDustSizedParticle(w.hitParticle);

  const critSelfSoundOn = isSoundNotNone(w.criticalHitSelfSound);
  const critWorldSoundOn = isSoundNotNone(w.criticalHitWorldSound) && (isSoundSet(w.criticalHitWorldSound) || hitWorldSoundOn);
  const critEffectiveParticle = String(w.criticalHitParticle || '').trim().toUpperCase() === 'NONE'
    ? 'NONE'
    : (w.criticalHitParticle || w.hitParticle || '');
  const critPartOn = isParticleSet(critEffectiveParticle);
  const critColorable = critPartOn && isColorableParticle(critEffectiveParticle, w.criticalHitParticleColor);
  const critDustSized = critPartOn && isDustSizedParticle(critEffectiveParticle);

  const fxBody = `
    ${segment('射撃時演出・サウンド', `
      <div class="field-grid three">
        ${!isSpecialDelivery ? selectInput(`${pfx}.projectile.type`, '弾道トレイル演出', ENUMS.projectileType, { tip: '銃弾パーティクルの見た目プリセット。' }) : ''}
        ${textInput(`${pfx}.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles', tip: 'Bukkit Particle名。色付きにする場合は DUST 等を指定してください。' })}
        ${fireColorable ? colorInput(`${pfx}.particleColor`, 'パーティクル色') : ''}
        ${fireDustSized ? numberInput(`${pfx}.particleSize`, '粒子サイズ (DUST用)', { min: 0.1, max: 4, step: 0.1, default: 1 }) : ''}
        ${textInput(`${pfx}.sound`, '射撃サウンド', { mono: true, datalist: 'dl-sounds', tip: 'Bukkit Sound名。' })}
        ${fireSoundOn ? numberInput(`${pfx}.soundVolume`, '射撃音量', { min: 0, step: 0.05 }) : ''}
        ${fireSoundOn ? numberInput(`${pfx}.soundPitch`, '射撃ピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
        ${textInput(`${pfx}.emptySound`, '空撃ちサウンド', { mono: true, datalist: 'dl-sounds' })}
        ${emptySoundOn ? numberInput(`${pfx}.emptySoundVolume`, '空撃ち音量', { min: 0, step: 0.05 }) : ''}
        ${emptySoundOn ? numberInput(`${pfx}.emptySoundPitch`, '空撃ちピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
      </div>
      ${renderEffectCuesEditor(pfx, w.effectCues, '追加演出キュー（射撃時）')}
    `)}
    ${segment('通常ヒット時演出・サウンド', `
      <div class="field-grid three">
        ${textInput(`${pfx}.hitSelfSound`, 'ヒット音（自分に再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄=既定 / NONE=無音', tip: '撃ったプレイヤー本人にのみ聞こえるヒット音。空欄でグローバル設定（ヒット/HS音）、NONE で無音になります。' })}
        ${hitSelfSoundOn ? numberInput(`${pfx}.hitSelfSoundVolume`, '自分ヒット音量', { min: 0, step: 0.05, default: 1 }) : ''}
        ${hitSelfSoundOn ? numberInput(`${pfx}.hitSelfSoundPitch`, '自分ヒットピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, default: 1 }) : ''}
        ${textInput(`${pfx}.hitWorldSound`, 'ヒット音（ヒット場所で再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄でなし', tip: '命中した地点で周囲のプレイヤーにも聞こえるサウンド（空欄で再生しません）。' })}
        ${hitWorldSoundOn ? numberInput(`${pfx}.hitWorldSoundVolume`, '場所ヒット音量', { min: 0, step: 0.05, default: 1 }) : ''}
        ${hitWorldSoundOn ? numberInput(`${pfx}.hitWorldSoundPitch`, '場所ヒットピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, default: 1 }) : ''}
        ${textInput(`${pfx}.hitParticle`, 'ヒットパーティクル', { mono: true, datalist: 'dl-particles', placeholder: '空欄でなし', tip: '命中地点で発生させる Bukkit Particle 名。' })}
        ${hitPartOn && hitColorable ? colorInput(`${pfx}.hitParticleColor`, 'ヒットパーティクル色') : ''}
        ${hitPartOn && hitDustSized ? numberInput(`${pfx}.hitParticleSize`, 'ヒット粒子サイズ (DUST用)', { min: 0.1, step: 0.1, max: 4, default: 1 }) : ''}
        ${hitPartOn ? numberInput(`${pfx}.hitParticleCount`, 'ヒット粒子数', { min: 1, default: 5 }) : ''}
      </div>
      ${renderEffectCuesEditor(pfx, w.hitEffectCues, 'ヒット時追加演出キュー（ヒット場所）', null, 'hitEffectCues')}
    `)}
    ${segment('クリティカル（HS）ヒット時演出・サウンド', `
      <div class="field-grid three">
        ${textInput(`${pfx}.criticalHitSelfSound`, 'HSヒット音（自分に再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄=通常ヒット継承 / NONE=無音', tip: 'ヘッドショット時に撃った本人にのみ聞こえる音。空欄なら上の通常ヒット設定（またはグローバルHS音）、NONE で無音になります。' })}
        ${critSelfSoundOn ? numberInput(`${pfx}.criticalHitSelfSoundVolume`, 'HS自分ヒット音量', { min: 0, step: 0.05, default: 1 }) : ''}
        ${critSelfSoundOn ? numberInput(`${pfx}.criticalHitSelfSoundPitch`, 'HS自分ヒットピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, default: 1 }) : ''}
        ${textInput(`${pfx}.criticalHitWorldSound`, 'HSヒット音（ヒット場所で再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄=通常ヒット継承 / NONE=無音', tip: 'ヘッドショット時に命中地点で周囲に聞こえるサウンド。' })}
        ${critWorldSoundOn ? numberInput(`${pfx}.criticalHitWorldSoundVolume`, 'HS場所ヒット音量', { min: 0, step: 0.05, default: 1 }) : ''}
        ${critWorldSoundOn ? numberInput(`${pfx}.criticalHitWorldSoundPitch`, 'HS場所ヒットピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05, default: 1 }) : ''}
        ${textInput(`${pfx}.criticalHitParticle`, 'HSヒットパーティクル', { mono: true, datalist: 'dl-particles', placeholder: '空欄=通常ヒット継承 / NONE=なし' })}
        ${critColorable ? colorInput(`${pfx}.criticalHitParticleColor`, 'HSヒットパーティクル色') : ''}
        ${critDustSized ? numberInput(`${pfx}.criticalHitParticleSize`, 'HSヒット粒子サイズ (DUST用)', { min: 0.1, step: 0.1, max: 4, default: 1 }) : ''}
        ${critPartOn ? numberInput(`${pfx}.criticalHitParticleCount`, 'HSヒット粒子数', { min: 1, default: 5 }) : ''}
      </div>
      ${renderEffectCuesEditor(pfx, w.criticalHitEffectCues, 'HSヒット時追加演出キュー（空で通常ヒット継承）', null, 'criticalHitEffectCues')}
    `)}`;

  return `
  ${accordionToolbar('weapon')}
  <div class="section-title"><div><h2>基本性能</h2></div></div>
  ${basicBody}
  ${accordion('sec:weapon:modules', '攻撃モジュール', modulesBody, {
    scope: 'weapon',
    subtitle: '複数同時組み合わせ可能（散弾・バースト・連鎖・爆発・炎上・リコイル等）',
    badge: moduleCards.length ? `${moduleCards.length}個有効` : 'なし',
    badgeActive: moduleCards.length > 0,
    defaultOpen: moduleCards.length > 0
  })}
  ${accordion('sec:weapon:held', '装備時パッシブ・所持制限', heldBody, {
    scope: 'weapon',
    subtitle: '排他グループ・Attribute・所持時ポーション・所持時サウンド',
    badge: heldCount ? `${heldCount}件` : 'なし',
    badgeActive: heldCount > 0,
    defaultOpen: false
  })}
  ${accordion('sec:weapon:durability', '耐久値・修理設定', durabilityBody, {
    scope: 'weapon',
    subtitle: '0 にすると耐久値なし（無限）になります',
    badge: hasDurability ? `最大 ${w.maxDurability}` : '無制限',
    badgeActive: hasDurability,
    defaultOpen: hasDurability
  })}
  ${accordion('sec:weapon:condMod', '条件付き補正', renderWeaponConditionalModifiers(pfx, w.conditionalModifiers), {
    scope: 'weapon',
    subtitle: '体力・所持パーク・周囲モブ数などの条件で性能変化',
    badge: condModCount ? `${condModCount}件` : 'なし',
    badgeActive: condModCount > 0,
    defaultOpen: condModCount > 0
  })}
  ${accordion('sec:weapon:fx', '演出・サウンド', fxBody, {
    scope: 'weapon',
    subtitle: '射撃時・通常ヒット・クリティカル(HS)のパーティクルとサウンド',
    badge: fxBadge,
    badgeActive: fxCount > 0 || isSoundSet(w.sound) || isParticleSet(w.particle),
    defaultOpen: false
  })}`;
}

