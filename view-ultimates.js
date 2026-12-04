'use strict';

function resolveUltimateStats(baseWeapon, u) {
  const b = baseWeapon || {};
  const numInherit = (val, fallback, minValid = 0) => (val != null && val >= minValid ? val : (fallback ?? val));
  const posInherit = (val, fallback) => (val != null && val > 0 ? val : (fallback ?? val));
  return {
    fireMode: (u.fireMode || b.fireMode || 'SINGLE').toUpperCase(),
    damage: u.damage ?? b.damage ?? 1,
    magazineSize: u.magazineSize ?? b.magazineSize ?? 1,
    reserveAmmo: u.reserveAmmo ?? b.reserveAmmo ?? 0,
    fireCooldownTicks: u.fireCooldownTicks ?? b.fireCooldownTicks ?? 10,
    reloadTicks: u.reloadTicks ?? b.reloadTicks ?? 40,
    range: u.range ?? b.range ?? 40,
    pierceCount: numInherit(u.pierceCount, b.pierceCount ?? 0, -1),
    knockback: numInherit(u.knockback, b.knockback ?? 0.5, 0),
    goldPerHit: u.goldPerHit ?? b.goldPerHit ?? 10,
    headshotGold: numInherit(u.headshotGold, b.headshotGold ?? -1, -1),
    headshotDamageMultiplier: posInherit(u.headshotDamageMultiplier, b.headshotDamageMultiplier ?? 1),
    headshotKnockbackMultiplier: numInherit(u.headshotKnockbackMultiplier, b.headshotKnockbackMultiplier ?? 1, 0),
    pelletCount: posInherit(u.pelletCount, b.pelletCount ?? 1),
    spreadDegrees: numInherit(u.spreadDegrees, b.spreadDegrees ?? 0, 0),
    centerYawSpread: numInherit(u.centerYawSpread, b.centerYawSpread ?? 0, 0),
    centerPitchSpread: numInherit(u.centerPitchSpread, b.centerPitchSpread ?? 0, 0),
    sneakSpreadMultiplier: numInherit(u.sneakSpreadMultiplier, b.sneakSpreadMultiplier ?? 1, 0),
    burstCount: posInherit(u.burstCount, b.burstCount ?? 1),
    burstIntervalTicks: posInherit(u.burstIntervalTicks, b.burstIntervalTicks ?? 2),
    chainTargets: numInherit(u.chainTargets, b.chainTargets ?? 0, 0),
    chainRadius: numInherit(u.chainRadius, b.chainRadius ?? 0, 0),
    chainDamageMultiplier: numInherit(u.chainDamageMultiplier, b.chainDamageMultiplier ?? 1, 0),
    chainDamage: numInherit(u.chainDamage, b.chainDamage ?? -1, -1),
    chainKnockback: numInherit(u.chainKnockback, b.chainKnockback ?? -1, -1),
    fireTicks: numInherit(u.fireTicks, b.fireTicks ?? 0, 0),
    targetMultiplier: numInherit(u.targetMultiplier, b.targetMultiplier ?? 1, 0),
    explosionRadius: numInherit(u.explosionRadius, b.explosionRadius ?? 0, 0),
    explosionDamage: numInherit(u.explosionDamage, b.explosionDamage ?? 0, 0),
    specialRadius: numInherit(u.specialRadius, b.specialRadius ?? 0, 0),
    specialMaxTargets: numInherit(u.specialMaxTargets, b.specialMaxTargets ?? 0, 0),
    specialCooldownTicks: numInherit(u.specialCooldownTicks, b.specialCooldownTicks ?? 100, 0),
    specialKnockback: numInherit(u.specialKnockback, b.specialKnockback ?? 2, 0),
    projectileSpeed: posInherit(u.projectileSpeed, b.projectileSpeed ?? 1.5)
  };
}

function computeUltimateDowngrades(baseWeapon, tiersSorted, tierIdxInSorted) {
  const u = tiersSorted[tierIdxInSorted];
  if (!u) return { prevLabel: '', downgrades: {} };
  const cur = resolveUltimateStats(baseWeapon, u);
  let prev = null;
  let prevLabel = '';
  if (tierIdxInSorted > 0) {
    const prevTier = tiersSorted[tierIdxInSorted - 1];
    prev = resolveUltimateStats(baseWeapon, prevTier);
    prevLabel = `Lv.${prevTier.level}`;
  } else if (baseWeapon) {
    prev = resolveUltimateStats(baseWeapon, baseWeapon);
    prevLabel = '元武器';
  }
  if (!prev) return { prevLabel: '', downgrades: {} };

  const downgrades = {};
  const higherBetter = [
    ['damage', 'ダメージ'],
    ['magazineSize', 'マガジン装弾数'],
    ['reserveAmmo', '予備弾薬数'],
    ['range', '射程距離'],
    ['knockback', 'ノックバック'],
    ['goldPerHit', '命中Gold'],
    ['headshotDamageMultiplier', 'HSダメージ倍率'],
    ['headshotKnockbackMultiplier', 'HSノックバック倍率'],
    ['pelletCount', 'ペレット数'],
    ['burstCount', 'バースト数'],
    ['chainTargets', '連鎖数'],
    ['chainRadius', '連鎖半径'],
    ['chainDamageMultiplier', '連鎖ダメージ倍率'],
    ['fireTicks', '炎上時間'],
    ['targetMultiplier', '特効ダメージ倍率'],
    ['explosionRadius', '爆発半径'],
    ['explosionDamage', '爆発ダメージ'],
    ['specialRadius', '周囲攻撃半径'],
    ['specialMaxTargets', '周囲攻撃最大対象数'],
    ['specialKnockback', '衝撃ノックバック'],
    ['projectileSpeed', '弾速']
  ];
  higherBetter.forEach(([key, label]) => {
    if (cur[key] != null && prev[key] != null && cur[key] < prev[key]) {
      downgrades[key] = { label, text: `下位(${prevLabel}: ${prev[key]})より低下` };
    }
  });

  // 貫通数: -1 は無制限なので最大扱い
  const curPierce = cur.pierceCount === -1 ? Infinity : cur.pierceCount;
  const prevPierce = prev.pierceCount === -1 ? Infinity : prev.pierceCount;
  if (curPierce < prevPierce) {
    const prevText = prev.pierceCount === -1 ? '無制限' : prev.pierceCount;
    downgrades.pierceCount = { label: '貫通数', text: `下位(${prevLabel}: ${prevText})より低下` };
  }

  // ヘッドショットGold: -1 は goldPerHit と同額
  const curHsGold = cur.headshotGold === -1 ? cur.goldPerHit : cur.headshotGold;
  const prevHsGold = prev.headshotGold === -1 ? prev.goldPerHit : prev.headshotGold;
  if (curHsGold < prevHsGold) {
    downgrades.headshotGold = { label: 'ヘッドショットGold', text: `下位(${prevLabel}: ${prevHsGold})より低下` };
  }

  // 連鎖固定ダメージ・連鎖ノックバック: 両方 >= 0 のときのみ比較
  if (cur.chainDamage >= 0 && prev.chainDamage >= 0 && cur.chainDamage < prev.chainDamage) {
    downgrades.chainDamage = { label: '連鎖固定ダメージ', text: `下位(${prevLabel}: ${prev.chainDamage})より低下` };
  }
  if (cur.chainKnockback >= 0 && prev.chainKnockback >= 0 && cur.chainKnockback < prev.chainKnockback) {
    downgrades.chainKnockback = { label: '連鎖ノックバック', text: `下位(${prevLabel}: ${prev.chainKnockback})より低下` };
  }

  // 小さいほど高性能な項目
  const lowerBetter = [
    ['fireCooldownTicks', '射撃間隔'],
    ['reloadTicks', 'リロード時間'],
    ['burstIntervalTicks', 'バースト間隔'],
    ['specialCooldownTicks', '周囲攻撃クールダウン'],
    ['spreadDegrees', '拡散角度'],
    ['centerYawSpread', '横ブレ幅'],
    ['centerPitchSpread', '縦ブレ幅'],
    ['sneakSpreadMultiplier', 'シフト時ブレ倍率']
  ];
  lowerBetter.forEach(([key, label]) => {
    if (cur[key] != null && prev[key] != null && cur[key] > prev[key]) {
      downgrades[key] = { label, text: `下位(${prevLabel}: ${prev[key]})より悪化` };
    }
  });

  return { prevLabel, downgrades };
}

function renderUltimatesView(tabsHtml) {
  const ultimates = contentArr('ultimates');
  const mapWeapons = contentArr('weapons');
  const sharedWeapons = state.shared.weapons || [];

  // 元武器リストを構築（マップ武器＋アルティメットでのみ参照されている武器＋空weaponIdの孤立データ）
  const weaponMap = new Map();
  mapWeapons.forEach(w => { if (w.weaponId) weaponMap.set(w.weaponId, w); });
  ultimates.forEach(u => {
    if (!u || typeof u !== 'object') return;
    const wid = u.weaponId || '';
    if (!weaponMap.has(wid)) {
      if (wid) {
        const sh = sharedWeapons.find(w => w.weaponId === wid);
        weaponMap.set(wid, sh || { weaponId: wid, displayName: wid });
      } else {
        weaponMap.set('', { weaponId: '', displayName: '⚠ 元武器未設定（空データ）' });
      }
    }
  });
  let baseList = [...weaponMap.values()];
  if (state.query) {
    const q = state.query.toLowerCase();
    baseList = baseList.filter(w => {
      const wid = w.weaponId || '';
      const tiers = ultimates.filter(u => u && (u.weaponId || '') === wid);
      return JSON.stringify(w).toLowerCase().includes(q) || JSON.stringify(tiers).toLowerCase().includes(q);
    });
  }
  if (state.sort === 'name') {
    baseList.sort((a, b) => String(a.displayName || a.weaponId).localeCompare(String(b.displayName || b.weaponId)));
  }

  let curWeaponId = state.selected['content.ultimates.weapon'];
  if (curWeaponId === undefined || curWeaponId === null || !baseList.some(w => (w.weaponId || '') === curWeaponId)) {
    curWeaponId = baseList.length ? (baseList[0].weaponId || '') : null;
    if (curWeaponId !== null) state.selected['content.ultimates.weapon'] = curWeaponId;
  }

  const getTiersFor = wid => ultimates
    .map((u, idx) => ({ u, idx }))
    .filter(({ u }) => u && (u.weaponId || '') === wid)
    .sort((a, b) => (Number(a.u.level) || 0) - (Number(b.u.level) || 0));

  const listRows = baseList.map(w => {
    const wid = w.weaponId || '';
    const tiers = getTiersFor(wid);
    const hasDowngrade = wid !== '' && tiers.some((_, ti) => Object.keys(computeUltimateDowngrades(w, tiers.map(t => t.u), ti).downgrades).length > 0);
    const badge = wid === ''
      ? `<span class="chip red">空 ${tiers.length}件</span>`
      : (hasDowngrade ? '<span class="chip red">低下あり</span>' : `<span class="chip">${tiers.length}段階</span>`);
    return `<button class="item-row ${wid === curWeaponId ? 'active' : ''}" data-action="select-ultimate-weapon" data-weapon-id="${esc(wid)}">
      <span class="item-avatar">★</span>
      <span class="item-main"><strong>${esc(w.displayName || wid || '元武器未設定')}</strong><span>${esc(wid || '(weaponId空)')}</span></span>
      <span class="item-meta">${badge}</span>
    </button>`;
  }).join('') || `<div class="empty-state"><div><div class="empty-icon">★</div><strong>元武器がありません</strong><p>先に「武器」タブで武器を追加してください。</p></div></div>`;

  const selectedBase = curWeaponId !== null ? (weaponMap.get(curWeaponId) || null) : null;
  const tiers = selectedBase ? getTiersFor(selectedBase.weaponId || '') : [];
  const selectedRawIdx = state.selected['content.ultimates.idx'];
  const selectedArrayIdx = selectedRawIdx !== undefined && selectedRawIdx !== null && selectedRawIdx !== '' ? Number(selectedRawIdx) : -1;
  let tierSortedIdx = tiers.findIndex(({ idx }) => idx === selectedArrayIdx);
  if (tierSortedIdx < 0 && tiers.length) tierSortedIdx = 0;

  let formHtml = '';
  if (!selectedBase) {
    formHtml = '<div class="card"><div class="empty-state"><div><strong>左から元武器を選択してください</strong></div></div></div>';
  } else if (!tiers.length) {
    formHtml = card(
      `${esc(selectedBase.displayName || selectedBase.weaponId)} のアルティメット`,
      `元武器ID: ${esc(selectedBase.weaponId || '(未設定)')}`,
      `<div class="empty-state"><div><div class="empty-icon">★</div><strong>アルティメット段階がまだありません</strong><p>下のボタンから Lv.1 を作成すると、通常の武器エディタと同じ操作感で強化設定を行えます。</p><div style="margin-top:12px">${btn('add-ultimate-tier', '＋ Lv.1 アルティメットを作成', 'primary', `data-weapon-id="${esc(selectedBase.weaponId)}"`)}</div></div></div>`
    );
  } else {
    const currentEntry = tiers[tierSortedIdx];
    const u = currentEntry.u;
    const arrayIdx = currentEntry.idx;
    state.selected['content.ultimates.idx'] = String(arrayIdx);

    const prevSource = tierSortedIdx > 0 ? tiers[tierSortedIdx - 1].u : (selectedBase.weaponId ? selectedBase : null);
    const { prevLabel, downgrades } = selectedBase.weaponId
      ? computeUltimateDowngrades(selectedBase, tiers.map(t => t.u), tierSortedIdx)
      : { prevLabel: '', downgrades: {} };
    const tierOptions = tiers.map(({ u: t, idx }, ti) => {
      const dgCount = selectedBase.weaponId ? Object.keys(computeUltimateDowngrades(selectedBase, tiers.map(x => x.u), ti).downgrades).length : 0;
      const warnMark = dgCount > 0 ? ` ⚠(${dgCount}件低下)` : '';
      const lvText = t.level != null && t.level !== '' ? `Lv.${t.level}` : 'Lv.(未設定)';
      return `<option value="${idx}" ${ti === tierSortedIdx ? 'selected' : ''}>${esc(lvText)} — ${esc(t.displayName || selectedBase.weaponId || '(表示名なし)')}${warnMark}</option>`;
    }).join('');

    const tierControls = `<div class="tier-toolbar">
      <select class="control" data-role="ultimate-tier-select" aria-label="編集するティアを選択">${tierOptions}</select>
      ${selectedBase.weaponId ? btn('add-ultimate-tier', '＋ ティア追加', 'primary small', `data-weapon-id="${esc(selectedBase.weaponId)}"`) : ''}
      ${btn('dup-ultimate-tier', '複製', 'secondary small', `data-index="${arrayIdx}"`)}
    </div>`;

    formHtml = card(
      `${esc(selectedBase.displayName || selectedBase.weaponId || '元武器未設定')} · Lv.${esc(u.level ?? '?')}`,
      `元武器ID: ${esc(selectedBase.weaponId || '(未設定)')}`,
      renderUltimateForm(u, arrayIdx, selectedBase, prevSource, prevLabel, downgrades) +
        `<div class="form-footer"><span class="muted-note">変更は自動で下書き保存されます</span>${btn('del-ultimate-tier', 'このティアを削除', 'danger small', `data-index="${arrayIdx}"`)}</div>`,
      tierControls
    );
  }

  const sharedUltimates = state.shared.ultimates || [];
  let sharedHtml = '';
  if (sharedUltimates.length) {
    const chips = sharedUltimates.slice(0, 40).map((sh, si) => `<button class="button secondary small" data-action="import-shared" data-key="ultimates" data-idkey="weaponId" data-index="${si}">＋ ${esc(sh.displayName || sh.weaponId)} Lv.${esc(sh.level)} (${esc(sh.weaponId)}) を取り込む</button>`).join('');
    sharedHtml = card(`共有アルティメット (weapons.json) (${sharedUltimates.length}件)`, 'マップに取り込んで独自にカスタマイズできます', `<div class="header-actions">${chips}</div>`);
  }

  return pageHeader('EDITOR', '武器・近接・アルティメット', '元武器ごとに強化ティア（Lv.1〜）を通常の武器作成と同じモジュール操作で設定します。',
    btn('toggle-detail', state.detailMode ? '通常表示' : '詳細キー表示', 'secondary small') +
    (selectedBase ? btn('add-ultimate-tier', '＋ ティア追加', 'primary', `data-weapon-id="${esc(selectedBase.weaponId)}"`) : '')
  ) + tabsHtml + `
  <div class="toolbar">
    <div class="toolbar-left">
      <div class="search-box"><span>⌕</span><input class="control" data-role="search" value="${esc(state.query)}" placeholder="元武器ID・表示名で検索"></div>
      <select class="control filter-select" data-role="sort">
        <option value="default" ${state.sort === 'default' ? 'selected' : ''}>JSON配列順</option>
        <option value="name" ${state.sort === 'name' ? 'selected' : ''}>名前順</option>
      </select>
    </div>
    <div class="toolbar-right"><span class="chip">${baseList.length} 武器 / ${ultimates.length} ティア</span></div>
  </div>
  <div class="list-layout">
    <div class="card"><div class="item-list">${listRows}</div></div>
    <div class="form-card">${formHtml}</div>
  </div>
  ${sharedHtml}`;
}

function renderUltimateForm(u, i, baseWeapon, prevSource, prevLabel, downgrades = {}) {
  const pfx = `content.ultimates.${i}`;
  const dg = key => downgrades[key] ? { danger: true, dangerText: downgrades[key].text } : {};
  const formatPrevVal = val => {
    if (val === null || val === undefined) return '継承 (null)';
    if (Array.isArray(val)) return val.length ? val.join(', ') : '(空)';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    if (val === '') return '(空)';
    return String(val);
  };
  const inheritSentinels = {
    fireMode: '', deliveryMode: '', projectileVisualMaterial: '',
    lore: [], targetMobIds: [],
    infiniteAmmo: null, autoReloadOnEmpty: null, headshotArmorPierce: null, canHitPlayersDisguisedAsZombies: null, chainGold: null,
    recoilYaw: null, recoilPitch: null, recoilPushForward: null, recoilPushRight: null, recoilPushUp: null,
    pierceCount: -2, headshotGold: -2, chainDamage: -2, chainKnockback: -2,
    knockback: -1, headshotDamageMultiplier: -1, headshotKnockbackMultiplier: -1,
    soundVolume: -1, soundPitch: -1, pelletCount: -1, spreadDegrees: -1,
    centerYawSpread: -1, centerPitchSpread: -1, sneakSpreadMultiplier: -1,
    burstCount: -1, burstIntervalTicks: -1, chainTargets: -1, chainRadius: -1,
    chainDamageMultiplier: -1, fireTicks: -1, targetMultiplier: -1,
    explosionRadius: -1, explosionDamage: -1, specialRadius: -1,
    specialMaxTargets: -1, specialCooldownTicks: -1, specialKnockback: -1,
    recoilYawSpread: -1, recoilPitchSpread: -1, projectileSpeed: -1,
    fireEffects: null, fireEffectPresetIds: null,
    onHitEffects: null, onHitEffectPresetIds: null
  };
  const isComparingToBase = prevSource && prevSource === baseWeapon;
  const restoreTargetFor = key => {
    if (isComparingToBase && key in inheritSentinels) return inheritSentinels[key];
    return prevSource[key] === undefined ? null : prevSource[key];
  };
  const valuesEqual = (a, b) => (Array.isArray(a) || Array.isArray(b))
    ? JSON.stringify(a ?? []) === JSON.stringify(b ?? [])
    : (a ?? null) === (b ?? null);

  const prevOpt = key => {
    if (!prevSource || !(key in prevSource)) return {};
    const prevRaw = prevSource[key];
    const restoreVal = restoreTargetFor(key);
    const curRaw = u[key];
    const isSame = valuesEqual(curRaw, restoreVal) || (isComparingToBase && valuesEqual(curRaw, prevRaw));
    const inheritingNow = isComparingToBase && (key in inheritSentinels) && valuesEqual(curRaw, inheritSentinels[key]);
    return {
      hasPrev: true,
      prevLabel: prevLabel || '前段階',
      prevRaw: restoreVal,
      prevDisplay: formatPrevVal(prevRaw) + (inheritingNow ? ' (継承中)' : ''),
      canRestore: !isSame
    };
  };
  const fOpts = key => ({ ...dg(key), ...prevOpt(key) });
  const resolvedMode = (u.fireMode || baseWeapon?.fireMode || 'SINGLE').toUpperCase();
  const resolvedDelivery = (u.deliveryMode || baseWeapon?.deliveryMode || '').toUpperCase();
  const isProj = resolvedDelivery === 'PROJECTILE' || (!resolvedDelivery && (resolvedMode === 'PROJECTILE_EXPLOSIVE' || resolvedMode === 'PROJECTILE_EFFECT'));

  const activeModules = {
    shotgun: (u.pelletCount != null && u.pelletCount > 1) || (u.spreadDegrees != null && u.spreadDegrees > 0),
    centerSpread: (u.centerYawSpread != null && u.centerYawSpread >= 0) || (u.centerPitchSpread != null && u.centerPitchSpread >= 0) || (u.sneakSpreadMultiplier != null && u.sneakSpreadMultiplier >= 0),
    burst: (u.burstCount != null && u.burstCount > 1) || (u.burstIntervalTicks != null && u.burstIntervalTicks > 0),
    chain: (u.chainTargets != null && u.chainTargets >= 0) || (u.chainRadius != null && u.chainRadius >= 0),
    explosion: (u.explosionRadius != null && u.explosionRadius >= 0) || (u.explosionDamage != null && u.explosionDamage >= 0),
    special: (u.specialRadius != null && u.specialRadius >= 0) || (u.specialMaxTargets != null && u.specialMaxTargets >= 0) || resolvedDelivery === 'SPECIAL' || (!resolvedDelivery && resolvedMode === 'SPECIAL'),
    fire: u.fireTicks != null && u.fireTicks >= 0,
    typeEffective: (u.targetMobIds || []).length > 0 || (u.targetMultiplier != null && u.targetMultiplier >= 0),
    recoil: u.recoilYaw != null || u.recoilPitch != null || (u.recoilYawSpread != null && u.recoilYawSpread >= 0) || (u.recoilPitchSpread != null && u.recoilPitchSpread >= 0),
    recoilPush: u.recoilPushForward != null || u.recoilPushRight != null || u.recoilPushUp != null,
    fireEffects: u.fireEffects != null || u.fireEffectPresetIds != null,
    onHitEffects: u.onHitEffects != null || u.onHitEffectPresetIds != null
  };

  const moduleFieldGroups = {
    projectile: ['projectileVisualMaterial', 'projectileSpeed'],
    shotgun: ['pelletCount', 'spreadDegrees'],
    centerSpread: ['centerYawSpread', 'centerPitchSpread', 'sneakSpreadMultiplier'],
    burst: ['burstCount', 'burstIntervalTicks'],
    chain: ['chainTargets', 'chainRadius', 'chainDamageMultiplier', 'chainDamage', 'chainKnockback', 'chainGold'],
    explosion: ['explosionRadius', 'explosionDamage'],
    special: ['specialRadius', 'specialMaxTargets', 'specialCooldownTicks', 'specialKnockback'],
    fire: ['fireTicks'],
    typeEffective: ['targetMobIds', 'targetMultiplier'],
    recoil: ['recoilYaw', 'recoilPitch', 'recoilYawSpread', 'recoilPitchSpread'],
    recoilPush: ['recoilPushForward', 'recoilPushRight', 'recoilPushUp'],
    fireEffects: ['fireEffects', 'fireEffectPresetIds'],
    onHitEffects: ['onHitEffects', 'onHitEffectPresetIds']
  };
  const buildRestorePatch = keys => {
    if (!prevSource) return null;
    const patch = {};
    let changed = false;
    keys.forEach(k => {
      if (!(k in prevSource)) return;
      const pv = prevSource[k];
      const restoreVal = restoreTargetFor(k);
      const cv = u[k];
      const same = valuesEqual(cv, restoreVal) || (isComparingToBase && valuesEqual(cv, pv));
      if (!same) changed = true;
      patch[k] = restoreVal;
    });
    return changed ? patch : null;
  };
  const moduleRestoreBtn = modKey => {
    const patch = buildRestorePatch(moduleFieldGroups[modKey] || []);
    if (!patch) return '';
    return `<button type="button" class="tiny-button restore-btn" data-action="restore-fields" data-path="${pfx}" data-values="${esc(JSON.stringify(patch))}" title="このモジュールの全項目を${esc(prevLabel || '前段階')}の値に戻します">↺ 復元</button>`;
  };

  const moduleCards = [];
  if (isProj) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>飛翔体パラメータ ${helpTip('空欄または -1 で元武器から継承します。')}</strong>${moduleRestoreBtn('projectile')}</div>
      <div class="field-grid two">
        ${textInput(`${pfx}.projectileVisualMaterial`, '飛翔体見た目素材 (空で継承)', { mono: true, datalist: 'dl-materials', ...fOpts('projectileVisualMaterial') })}
        ${numberInput(`${pfx}.projectileSpeed`, '弾速 (-1で継承)', { min: -1, step: 0.1, ...fOpts('projectileSpeed') })}
      </div>
    </div>`);
  }
  if (activeModules.shotgun) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>散弾（マルチペレット） ${helpTip('×で元武器からの継承（-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('shotgun')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="shotgun" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.pelletCount`, 'ペレット数 (-1で継承)', { min: -1, ...fOpts('pelletCount') })}
        ${numberInput(`${pfx}.spreadDegrees`, '拡散角度 (-1で継承)', { min: -1, step: 0.5, ...fOpts('spreadDegrees') })}
      </div>
    </div>`);
  }
  if (activeModules.centerSpread) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>射撃精度 ${helpTip('×で元武器からの継承（-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('centerSpread')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="centerSpread" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.centerYawSpread`, '横ブレ幅 (-1で継承)', { min: -1, step: 0.5, ...fOpts('centerYawSpread') })}
        ${numberInput(`${pfx}.centerPitchSpread`, '縦ブレ幅 (-1で継承)', { min: -1, step: 0.5, ...fOpts('centerPitchSpread') })}
        ${numberInput(`${pfx}.sneakSpreadMultiplier`, 'シフト時ブレ倍率 (-1で継承)', { min: -1, step: 0.05, ...fOpts('sneakSpreadMultiplier') })}
      </div>
    </div>`);
  }
  if (activeModules.burst) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>バースト連射 ${helpTip('×で元武器からの継承（-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('burst')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="burst" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.burstCount`, 'バースト数 (-1で継承)', { min: -1, ...fOpts('burstCount') })}
        ${numberInput(`${pfx}.burstIntervalTicks`, 'バースト間隔 (-1で継承)', { min: -1, hint: u.burstIntervalTicks > 0 ? ticks(u.burstIntervalTicks) : '', ...fOpts('burstIntervalTicks') })}
      </div>
    </div>`);
  }
  if (activeModules.chain) {
    const useChainFixed = (u.chainDamage ?? -2) >= 0;
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>連鎖電撃 ${helpTip('×で元武器からの継承（-1 / -2 / null）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('chain')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="chain" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.chainTargets`, '連鎖数 (-1で継承)', { min: -1, ...fOpts('chainTargets') })}
        ${numberInput(`${pfx}.chainRadius`, '連鎖半径 (-1で継承)', { min: -1, step: 0.5, ...fOpts('chainRadius') })}
        ${numberInput(`${pfx}.chainDamage`, '連鎖固定ダメージ (-2継承/-1倍率)', { min: -2, step: 0.5, ...fOpts('chainDamage') })}
        ${!useChainFixed ? numberInput(`${pfx}.chainDamageMultiplier`, '連鎖ダメージ倍率 (-1で継承)', { min: -1, step: 0.1, ...fOpts('chainDamageMultiplier') }) : ''}
        ${numberInput(`${pfx}.chainKnockback`, '連鎖ノックバック (-2継承/-1通常)', { min: -2, step: 0.1, ...fOpts('chainKnockback') })}
        ${triBoolInput(`${pfx}.chainGold`, '連鎖Gold (nullで継承)', fOpts('chainGold'))}
      </div>
    </div>`);
  }
  if (activeModules.explosion) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>着弾爆発 ${helpTip('×で元武器からの継承（-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('explosion')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="explosion" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.explosionRadius`, '爆発半径 (-1で継承)', { min: -1, step: 0.5, ...fOpts('explosionRadius') })}
        ${numberInput(`${pfx}.explosionDamage`, '爆発ダメージ (-1で継承/0基礎)', { min: -1, step: 0.5, ...fOpts('explosionDamage') })}
      </div>
    </div>`);
  }
  if (activeModules.special) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>周囲攻撃（衝撃波） ${helpTip('×で元武器からの継承（-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('special')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="special" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.specialRadius`, '攻撃半径 (-1で継承)', { min: -1, step: 0.5, ...fOpts('specialRadius') })}
        ${numberInput(`${pfx}.specialMaxTargets`, '最大対象数 (-1で継承)', { min: -1, ...fOpts('specialMaxTargets') })}
        ${numberInput(`${pfx}.specialCooldownTicks`, 'ノックバックCD (-1で継承)', { min: -1, hint: u.specialCooldownTicks >= 0 ? ticks(u.specialCooldownTicks) : '', ...fOpts('specialCooldownTicks') })}
        ${numberInput(`${pfx}.specialKnockback`, '衝撃ノックバック (-1で継承)', { min: -1, step: 0.1, ...fOpts('specialKnockback') })}
      </div>
    </div>`);
  }
  if (activeModules.fire) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>炎上付与 ${helpTip('×で元武器からの継承（-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('fire')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="fire" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.fireTicks`, '炎上時間 (-1で継承)', { min: -1, hint: u.fireTicks > 0 ? ticks(u.fireTicks) : '', ...fOpts('fireTicks') })}
      </div>
    </div>`);
  }
  if (activeModules.typeEffective) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>特効倍率 ${helpTip('×で元武器からの継承（空/-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('typeEffective')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="typeEffective" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid two">
        ${arrayInput(`${pfx}.targetMobIds`, '特効対象モブID (空で継承)', { mono: true, ...fOpts('targetMobIds') })}
        ${numberInput(`${pfx}.targetMultiplier`, '特効ダメージ倍率 (-1で継承)', { min: -1, step: 0.1, ...fOpts('targetMultiplier') })}
      </div>
    </div>`);
  }
  if (activeModules.recoil) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>リコイル（視点跳ね） ${helpTip('×で元武器からの継承（空/-1）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('recoil')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="recoil" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid two">
        ${numberInput(`${pfx}.recoilYaw`, 'Yaw基準 (空で継承)', { nullable: true, step: 0.5, ...fOpts('recoilYaw') })}
        ${numberInput(`${pfx}.recoilYawSpread`, 'Yawランダム幅 (-1で継承)', { min: -1, step: 0.5, ...fOpts('recoilYawSpread') })}
        ${numberInput(`${pfx}.recoilPitch`, 'Pitch基準 (空で継承)', { nullable: true, step: 0.5, ...fOpts('recoilPitch') })}
        ${numberInput(`${pfx}.recoilPitchSpread`, 'Pitchランダム幅 (-1で継承)', { min: -1, step: 0.5, ...fOpts('recoilPitchSpread') })}
      </div>
    </div>`);
  }
  if (activeModules.recoilPush) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>反動吹き飛び（視点基準） ${helpTip('×で元武器からの継承（空）に戻します。')}</strong><div class="inline-actions">${moduleRestoreBtn('recoilPush')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="recoilPush" data-enable="false" data-ultimate="true">×</button></div></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.recoilPushForward`, '前後 (空で継承)', { nullable: true, step: 0.1, ...fOpts('recoilPushForward') })}
        ${numberInput(`${pfx}.recoilPushRight`, '左右 (空で継承)', { nullable: true, step: 0.1, ...fOpts('recoilPushRight') })}
        ${numberInput(`${pfx}.recoilPushUp`, '上下 (空で継承)', { nullable: true, step: 0.1, ...fOpts('recoilPushUp') })}
      </div>
    </div>`);
  }
  if (activeModules.fireEffects) {
    moduleCards.push(renderSkillEffectModule({
      asSubcard: true,
      title: '発射時効果',
      tip: '×で元武器からの継承（null）に戻します。',
      headerActionsHtml: `<div class="inline-actions">${moduleRestoreBtn('fireEffects')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="fireEffects" data-enable="false" data-ultimate="true">×</button></div>`,
      presetIdsPath: `${pfx}.fireEffectPresetIds`,
      presetIdsFieldOpts: fOpts('fireEffectPresetIds'),
      listPath: `${pfx}.fireEffects`,
      list: u.fireEffects || [],
      kind: 'skillEffect'
    }));
  }
  if (activeModules.onHitEffects) {
    moduleCards.push(renderSkillEffectModule({
      asSubcard: true,
      title: '命中時効果',
      tip: '×で元武器からの継承（null）に戻します。',
      headerActionsHtml: `<div class="inline-actions">${moduleRestoreBtn('onHitEffects')}<button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="onHitEffects" data-enable="false" data-ultimate="true">×</button></div>`,
      presetIdsPath: `${pfx}.onHitEffectPresetIds`,
      presetIdsFieldOpts: fOpts('onHitEffectPresetIds'),
      listPath: `${pfx}.onHitEffects`,
      list: u.onHitEffects || [],
      kind: 'skillEffect',
      includeHitTarget: true
    }));
  }

  const allModuleKeys = Object.values(moduleFieldGroups).flat();
  const allModulesPatch = buildRestorePatch(allModuleKeys);
  const restoreAllModulesBtn = allModulesPatch
    ? `<button type="button" class="button secondary small" data-action="restore-fields" data-path="${pfx}" data-values="${esc(JSON.stringify(allModulesPatch))}">↺ モジュール全体を${esc(prevLabel || '前段階')}に復元</button>`
    : '';

  const addModuleButtons = [
    ['shotgun', '散弾', '散弾パラメータを上書き設定します'],
    ['centerSpread', '射撃精度', '射撃ブレとシフト時軽減率を上書き設定します'],
    ['burst', 'バースト', 'バースト連射を上書き設定します'],
    ['chain', '連鎖', '連鎖電撃を上書き設定します'],
    ['explosion', '爆発', '着弾爆発を上書き設定します'],
    ['special', '周囲攻撃', '周囲攻撃（衝撃波）を上書き設定します'],
    ['fire', '炎上', '炎上時間を上書き設定します'],
    ['typeEffective', '特効', '特効対象モブと倍率を上書き設定します'],
    ['recoil', 'リコイル', '発射ごとの視点跳ねを上書き設定します'],
    ['recoilPush', '反動吹き飛び', '発射時の自分への吹き飛びを上書き設定します'],
    ['fireEffects', '発射時効果', '発射時に発動する効果を上書き設定します'],
    ['onHitEffects', '命中時効果', '命中時に発動する効果を上書き設定します']
  ].filter(([k]) => !activeModules[k])
   .map(([k, label, titleText]) => btn('toggle-weapon-module', `＋ ${label}`, 'secondary small', `data-path="${pfx}" data-module="${k}" data-enable="true" data-ultimate="true" title="${esc(titleText)}"`))
   .join('');

  const dgList = Object.values(downgrades);
  const downgradeBanner = dgList.length
    ? `<div class="callout error" style="margin-bottom:12px"><strong>⚠ 下位段階（${esc(prevLabel)}）より低性能な項目が ${dgList.length} 件あります:</strong> ${dgList.map(d => esc(d.label)).join(' / ')}</div>`
    : '';

  const basicKeys = ['fireMode', 'deliveryMode', 'damage', 'magazineSize', 'reserveAmmo', 'fireCooldownTicks', 'reloadTicks', 'range', 'pierceCount', 'knockback', 'goldPerHit', 'headshotGold', 'headshotDamageMultiplier', 'headshotKnockbackMultiplier', 'infiniteAmmo', 'autoReloadOnEmpty', 'headshotArmorPierce', 'canHitPlayersDisguisedAsZombies', 'lore'];
  const basicPatch = buildRestorePatch(basicKeys);
  const restoreBasicBtn = basicPatch
    ? `<button type="button" class="button secondary small" data-action="restore-fields" data-path="${pfx}" data-values="${esc(JSON.stringify(basicPatch))}">↺ 基本性能を${esc(prevLabel || '前段階')}に復元</button>`
    : '';
  const soundKeys = ['particle', 'particleColor', 'particleSize', 'sound', 'soundVolume', 'soundPitch'];
  const soundPatch = buildRestorePatch(soundKeys);
  const restoreSoundBtn = soundPatch
    ? `<button type="button" class="button secondary small" data-action="restore-fields" data-path="${pfx}" data-values="${esc(JSON.stringify(soundPatch))}">↺ 演出・サウンドを${esc(prevLabel || '前段階')}に復元</button>`
    : '';
  const prevArrInfo = key => prevSource && Array.isArray(prevSource[key]) ? { label: prevLabel || '前段階', list: prevSource[key] } : null;

  const isSpecialDelivery = resolvedDelivery === 'SPECIAL' || (!resolvedDelivery && resolvedMode === 'SPECIAL');
  const effInfinite = u.infiniteAmmo != null ? u.infiniteAmmo === true : Boolean(baseWeapon?.infiniteAmmo);
  const heldCount = (u.itemAttributes || []).length + (u.heldPotionEffects || []).length + (u.heldSounds || []).length;
  const fxCount = (u.effectCues || []).length + (u.hitEffectCues || []).length + (u.criticalHitEffectCues || []).length;

  const fireEffParticle = u.particle || baseWeapon?.particle || '';
  const fireColorable = isColorableParticle(fireEffParticle, u.particleColor);
  const fireDustSized = isDustSizedParticle(fireEffParticle);
  const fireSoundOn = isSoundNotNone(u.sound);

  const hitSelfSoundOn = isSoundNotNone(u.hitSelfSound);
  const hitWorldSoundOn = isSoundNotNone(u.hitWorldSound);
  const hitEffParticle = u.hitParticle || baseWeapon?.hitParticle || '';
  const hitPartNotNone = String(u.hitParticle || '').trim().toUpperCase() !== 'NONE';
  const hitColorable = hitPartNotNone && isColorableParticle(hitEffParticle, u.hitParticleColor);
  const hitDustSized = hitPartNotNone && isDustSizedParticle(hitEffParticle);

  const critSelfSoundOn = isSoundNotNone(u.criticalHitSelfSound);
  const critWorldSoundOn = isSoundNotNone(u.criticalHitWorldSound);
  const critEffParticle = u.criticalHitParticle || u.hitParticle || baseWeapon?.criticalHitParticle || baseWeapon?.hitParticle || '';
  const critPartNotNone = String(u.criticalHitParticle || '').trim().toUpperCase() !== 'NONE';
  const critColorable = critPartNotNone && isColorableParticle(critEffParticle, u.criticalHitParticleColor);
  const critDustSized = critPartNotNone && isDustSizedParticle(critEffParticle);

  const basicBody = `
  ${segment('識別・見た目', `
    <div class="field-grid three">
      ${!u.weaponId ? selectInput(`${pfx}.weaponId`, '元武器ID（未設定）', weaponChoices(true), { tip: 'この空データに元武器を割り当てるか、下の「このティアを削除」で削除できます。' }) : ''}
      ${numberInput(`${pfx}.level`, '強化レベル (1〜)', { min: 1, tip: '1から連番で段階を設定します。' })}
      ${textInput(`${pfx}.displayName`, '強化後表示名', { tip: 'アイテム名やショップ表示名（&色コード可）。例: &6Ultimate Pistol', ...fOpts('displayName') })}
    </div>
    <div class="field-grid" style="margin-top:8px">
      ${textareaLinesInput(`${pfx}.lore`, '強化後Lore（空で元武器から継承）', { span: 2, rows: 2, placeholder: '空欄で元武器のLoreを継承します。', ...fOpts('lore') })}
    </div>
  `)}
  ${segment('射撃・弾薬・性能', `
    <div class="field-grid three">
      ${selectInput(`${pfx}.fireMode`, '射撃モード (空で継承)', fireModeChoices(u.fireMode, true), { tip: FIRE_MODE_ULTIMATE_TIP, ...fOpts('fireMode') })}
      ${selectInput(`${pfx}.deliveryMode`, '発射方式（排他・空で継承）', ENUMS.deliveryMode, { tip: '排他的な弾の発射方式を指定します：\n・自動: 射撃モード名から自動推論（空欄時は元武器継承）\n・HITSCAN: 即着弾\n・PROJECTILE: 飛翔体\n・SPECIAL: 周囲攻撃', ...fOpts('deliveryMode') })}
      ${numberInput(`${pfx}.damage`, '基礎ダメージ', { min: 0.1, step: 0.5, tip: '1発（ショットガンは1ペレット）あたりの基礎ダメージ。', ...fOpts('damage') })}
      ${numberInput(`${pfx}.fireCooldownTicks`, '射撃間隔', { min: 0, hint: ticks(u.fireCooldownTicks), tip: '発射ごとのクールダウンtick（20tick=1秒）。', ...fOpts('fireCooldownTicks') })}
      ${numberInput(`${pfx}.magazineSize`, 'マガジン装弾数', { min: 1, tip: '1リロードで撃てる弾数。', ...fOpts('magazineSize') })}
      ${effInfinite !== true ? numberInput(`${pfx}.reserveAmmo`, '予備弾薬数', { min: 0, tip: '所持できる予備弾薬の最大数。', ...fOpts('reserveAmmo') }) : ''}
      ${numberInput(`${pfx}.reloadTicks`, 'リロード時間', { min: 1, hint: ticks(u.reloadTicks), tip: 'リロード完了までにかかるtick（20tick=1秒）。', ...fOpts('reloadTicks') })}
      ${!isSpecialDelivery ? numberInput(`${pfx}.range`, '射程距離', { min: 1, step: 1, tip: '弾が届く最大距離（ブロック）。', ...fOpts('range') }) : ''}
      ${!isSpecialDelivery ? numberInput(`${pfx}.pierceCount`, '貫通数 (-2で継承/-1無制限)', { min: -2, tip: '1発の弾が敵を貫通できる回数です。\n・-2: 元武器から継承\n・0: 貫通しない\n・1以上: 指定回数貫通\n・-1: 無制限に貫通', ...fOpts('pierceCount') }) : ''}
      ${numberInput(`${pfx}.knockback`, 'ノックバック (-1で継承)', { min: -1, step: 0.1, tip: '命中時にモブを押し戻す強さ（-1で元武器から継承）。', ...fOpts('knockback') })}
    </div>
  `)}
  ${segment('ヘッドショット・報酬・動作フラグ', `
    <div class="field-grid four">
      ${numberInput(`${pfx}.headshotDamageMultiplier`, 'HSダメージ倍率 (-1で継承)', { min: -1, step: 0.1, tip: 'ヘッドショット時のダメージ倍率（-1で元武器から継承）。', ...fOpts('headshotDamageMultiplier') })}
      ${numberInput(`${pfx}.headshotKnockbackMultiplier`, 'HSノックバック倍率 (-1で継承)', { min: -1, step: 0.1, tip: 'ヘッドショット時のノックバック倍率（-1で元武器から継承）。', ...fOpts('headshotKnockbackMultiplier') })}
      ${numberInput(`${pfx}.goldPerHit`, '命中Gold', { min: 0, tip: '命中時に獲得するGold。', ...fOpts('goldPerHit') })}
      ${numberInput(`${pfx}.headshotGold`, 'HS Gold (-2継承/-1通常)', { min: -2, tip: 'ヘッドショット命中時の獲得Gold（-2で元武器継承、-1で命中Goldと同額）。', ...fOpts('headshotGold') })}
    </div>
    <div class="field-grid four" style="margin-top:8px">
      ${triBoolInput(`${pfx}.infiniteAmmo`, '無限弾薬 (nullで継承)', { tip: 'trueにすると予備弾が減らなくなります（nullで元武器から継承）。', ...fOpts('infiniteAmmo') })}
      ${triBoolInput(`${pfx}.autoReloadOnEmpty`, '自動リロード (nullで継承)', { tip: 'trueにするとマガジン0で自動リロードを開始します（nullで元武器から継承）。', ...fOpts('autoReloadOnEmpty') })}
      ${triBoolInput(`${pfx}.headshotArmorPierce`, 'HS防具貫通 (nullで継承)', { tip: 'trueにするとヘッドショット時に敵の防具を貫通します（nullで元武器から継承）。', ...fOpts('headshotArmorPierce') })}
      ${triBoolInput(`${pfx}.canHitPlayersDisguisedAsZombies`, 'ゾンビ姿プレイヤー攻撃 (nullで継承)', { tip: 'trueにするとゾンビ擬態中の味方プレイヤーにも弾が当たりダメージを与えられます（nullで元武器から継承）。', ...fOpts('canHitPlayersDisguisedAsZombies') })}
    </div>
  `)}`;

  const modulesBody = `
    ${moduleCards.length ? moduleCards.join('') : '<div class="muted-row">上書きモジュールはありません（元武器のモジュール設定を継承中）。</div>'}
    ${addModuleButtons ? `<div class="header-actions" style="margin-top:4px">${addModuleButtons}</div>` : ''}`;

  const heldBody = `
    ${renderWeaponItemAttributes(pfx, u.itemAttributes, prevArrInfo('itemAttributes'))}
    ${renderWeaponHeldPotionEffects(pfx, u.heldPotionEffects, prevArrInfo('heldPotionEffects'))}
    ${renderWeaponHeldSounds(pfx, u.heldSounds, prevArrInfo('heldSounds'))}`;

  const fxBody = `
    ${segment('射撃時演出・サウンド', `
      <div class="field-grid three">
        ${textInput(`${pfx}.particle`, 'パーティクル', { mono: true, datalist: 'dl-particles', tip: '銃弾トレイルや命中時に表示する Bukkit Particle 名。色付きにする場合は DUST 等を指定してください。', ...fOpts('particle') })}
        ${fireColorable ? colorInput(`${pfx}.particleColor`, 'パーティクル色', fOpts('particleColor')) : ''}
        ${fireDustSized ? numberInput(`${pfx}.particleSize`, '粒子サイズ (-1で継承)', { min: -1, max: 4, step: 0.1, ...fOpts('particleSize') }) : ''}
        ${textInput(`${pfx}.sound`, '射撃サウンド', { mono: true, datalist: 'dl-sounds', tip: '射撃時に再生する Bukkit Sound 名。', ...fOpts('sound') })}
        ${fireSoundOn ? numberInput(`${pfx}.soundVolume`, '射撃音量 (-1で継承)', { min: -1, step: 0.05, tip: '射撃サウンドの音量（-1で元武器から継承）。', ...fOpts('soundVolume') }) : ''}
        ${fireSoundOn ? numberInput(`${pfx}.soundPitch`, '射撃ピッチ (-1で継承)', { min: -1, max: 2, step: 0.05, tip: '射撃サウンドの音程 0.5〜2.0（-1で元武器から継承）。', ...fOpts('soundPitch') }) : ''}
      </div>
      ${renderEffectCuesEditor(pfx, u.effectCues, '追加演出キュー（射撃時・空で元武器継承）', prevArrInfo('effectCues'))}
    `)}
    ${segment('通常ヒット時演出・サウンド（空欄 / -1 で元武器継承）', `
      <div class="field-grid three">
        ${textInput(`${pfx}.hitSelfSound`, 'ヒット音（自分に再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄で継承 / NONE=無音', ...fOpts('hitSelfSound') })}
        ${hitSelfSoundOn ? numberInput(`${pfx}.hitSelfSoundVolume`, '自分ヒット音量 (-1で継承)', { min: -1, step: 0.05, ...fOpts('hitSelfSoundVolume') }) : ''}
        ${hitSelfSoundOn ? numberInput(`${pfx}.hitSelfSoundPitch`, '自分ヒットピッチ (-1で継承)', { min: -1, max: 2, step: 0.05, ...fOpts('hitSelfSoundPitch') }) : ''}
        ${textInput(`${pfx}.hitWorldSound`, 'ヒット音（ヒット場所で再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄で継承', ...fOpts('hitWorldSound') })}
        ${hitWorldSoundOn ? numberInput(`${pfx}.hitWorldSoundVolume`, '場所ヒット音量 (-1で継承)', { min: -1, step: 0.05, ...fOpts('hitWorldSoundVolume') }) : ''}
        ${hitWorldSoundOn ? numberInput(`${pfx}.hitWorldSoundPitch`, '場所ヒットピッチ (-1で継承)', { min: -1, max: 2, step: 0.05, ...fOpts('hitWorldSoundPitch') }) : ''}
        ${textInput(`${pfx}.hitParticle`, 'ヒットパーティクル', { mono: true, datalist: 'dl-particles', ...fOpts('hitParticle') })}
        ${hitColorable ? colorInput(`${pfx}.hitParticleColor`, 'ヒットパーティクル色', fOpts('hitParticleColor')) : ''}
        ${hitDustSized ? numberInput(`${pfx}.hitParticleSize`, 'ヒット粒子サイズ (-1で継承)', { min: -1, step: 0.1, ...fOpts('hitParticleSize') }) : ''}
        ${hitPartNotNone ? numberInput(`${pfx}.hitParticleCount`, 'ヒット粒子数 (-1で継承)', { min: -1, ...fOpts('hitParticleCount') }) : ''}
      </div>
      ${renderEffectCuesEditor(pfx, u.hitEffectCues, 'ヒット時追加演出キュー（ヒット場所・空で元武器継承）', prevArrInfo('hitEffectCues'), 'hitEffectCues')}
    `)}
    ${segment('クリティカル（HS）ヒット時演出・サウンド（空欄 / -1 で元武器継承）', `
      <div class="field-grid three">
        ${textInput(`${pfx}.criticalHitSelfSound`, 'HSヒット音（自分に再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄で継承 / NONE=無音', ...fOpts('criticalHitSelfSound') })}
        ${critSelfSoundOn ? numberInput(`${pfx}.criticalHitSelfSoundVolume`, 'HS自分ヒット音量 (-1で継承)', { min: -1, step: 0.05, ...fOpts('criticalHitSelfSoundVolume') }) : ''}
        ${critSelfSoundOn ? numberInput(`${pfx}.criticalHitSelfSoundPitch`, 'HS自分ヒットピッチ (-1で継承)', { min: -1, max: 2, step: 0.05, ...fOpts('criticalHitSelfSoundPitch') }) : ''}
        ${textInput(`${pfx}.criticalHitWorldSound`, 'HSヒット音（ヒット場所で再生）', { mono: true, datalist: 'dl-sounds', placeholder: '空欄で継承 / NONE=無音', ...fOpts('criticalHitWorldSound') })}
        ${critWorldSoundOn ? numberInput(`${pfx}.criticalHitWorldSoundVolume`, 'HS場所ヒット音量 (-1で継承)', { min: -1, step: 0.05, ...fOpts('criticalHitWorldSoundVolume') }) : ''}
        ${critWorldSoundOn ? numberInput(`${pfx}.criticalHitWorldSoundPitch`, 'HS場所ヒットピッチ (-1で継承)', { min: -1, max: 2, step: 0.05, ...fOpts('criticalHitWorldSoundPitch') }) : ''}
        ${textInput(`${pfx}.criticalHitParticle`, 'HSヒットパーティクル', { mono: true, datalist: 'dl-particles', ...fOpts('criticalHitParticle') })}
        ${critColorable ? colorInput(`${pfx}.criticalHitParticleColor`, 'HSヒットパーティクル色', fOpts('criticalHitParticleColor')) : ''}
        ${critDustSized ? numberInput(`${pfx}.criticalHitParticleSize`, 'HSヒット粒子サイズ (-1で継承)', { min: -1, step: 0.1, ...fOpts('criticalHitParticleSize') }) : ''}
        ${critPartNotNone ? numberInput(`${pfx}.criticalHitParticleCount`, 'HSヒット粒子数 (-1で継承)', { min: -1, ...fOpts('criticalHitParticleCount') }) : ''}
      </div>
      ${renderEffectCuesEditor(pfx, u.criticalHitEffectCues, 'HSヒット時追加演出キュー（空で元武器継承）', prevArrInfo('criticalHitEffectCues'), 'criticalHitEffectCues')}
    `)}`;

  return `${downgradeBanner}
  <div class="callout"><strong>継承ルール:</strong> <code>-1</code>（貫通数・HS Gold・連鎖ダメ等は <code>-2</code>）または空欄の項目は、元武器の定義を自動継承します。各欄の下に <strong>${esc(prevLabel || '前段階')}</strong> の値を表示しており、変更時は「↺ 復元」で戻せます。</div>
  ${accordionToolbar('ultimate')}
  <div class="section-title"><div><h2>基本性能</h2></div>${restoreBasicBtn}</div>
  ${basicBody}
  ${accordion('sec:ult:modules', '攻撃モジュール', modulesBody, {
    scope: 'ultimate',
    subtitle: '変更したいモジュールだけ追加して上書きできます（×で元武器継承に戻ります）',
    badge: moduleCards.length ? `${moduleCards.length}個上書き` : '継承中',
    badgeActive: moduleCards.length > 0,
    actions: restoreAllModulesBtn,
    defaultOpen: moduleCards.length > 0
  })}
  ${accordion('sec:ult:held', '装備時パッシブ', heldBody, {
    scope: 'ultimate',
    subtitle: 'Attribute・所持時ポーション・所持時サウンド',
    badge: heldCount ? `${heldCount}件` : '継承/なし',
    badgeActive: heldCount > 0,
    defaultOpen: false
  })}
  ${accordion('sec:ult:fx', '演出・サウンド', fxBody, {
    scope: 'ultimate',
    subtitle: '射撃時・通常ヒット・クリティカル(HS)のパーティクルとサウンド',
    badge: fxCount ? `追加演出 ${fxCount}件` : '設定/継承',
    badgeActive: fxCount > 0,
    actions: restoreSoundBtn,
    defaultOpen: false
  })}`;
}

// ---------------------------------------------------------------------------
