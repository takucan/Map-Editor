'use strict';

// 5.5 Roles & Role x Difficulty Matrix
// ---------------------------------------------------------------------------
const ROLE_KEYED_LIST_ID_MAP = {
  weapons: 'weaponId',
  skills: 'skillId',
  perks: 'perkId',
  ultimates: 'weaponId',
  armorTiers: 'tier',
  effectPresets: 'presetId',
  alwaysActivePotionEffects: 'type'
};

function roleOverrideGroupLabel(rootKey) {
  switch (rootKey) {
    case 'weapons': return '武器 (weapons)';
    case 'meleeWeapon': return '近接武器 (meleeWeapon)';
    case 'skills': return 'スキル (skills)';
    case 'perks': return 'パーク (perks)';
    case 'ultimates': return 'アルティメット (ultimates)';
    case 'progression': return '進行・スロット (progression)';
    case 'armorTiers':
    case 'armorMaterialPriority': return '防具 (armor)';
    case 'alwaysActivePotionEffects':
    case 'effectPresets': return '効果・ポーション';
    default: return 'その他設定';
  }
}

function formatOverrideScalar(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'string') return val.length > 24 ? `${val.slice(0, 21)}...` : val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) return `[${val.length}件]`;
  return '{...}';
}

function flattenOverrideEntries(overridesObj, baseProject) {
  const out = new Map(); // key -> { group, key, value }
  if (!overridesObj || typeof overridesObj !== 'object') return out;

  function walkObj(obj, prefix, group) {
    Object.entries(obj).forEach(([k, v]) => {
      const path = prefix ? `${prefix}.${k}` : k;
      if (isPlainObj(v)) {
        walkObj(v, path, group);
      } else {
        out.set(path, { group, key: path, value: formatOverrideScalar(v) });
      }
    });
  }

  Object.entries(overridesObj).forEach(([rootKey, val]) => {
    const group = roleOverrideGroupLabel(rootKey);
    const idField = ROLE_KEYED_LIST_ID_MAP[rootKey];
    if (idField && Array.isArray(val)) {
      const baseArr = baseProject?.content?.[rootKey] || [];
      const itemKeyOf = (item, fallback) => {
        if (rootKey === 'ultimates') {
          return item?.weaponId ? `${item.weaponId}#Lv${Number(item.level) || 1}` : String(fallback);
        }
        return String(item?.[idField] ?? fallback);
      };
      const baseById = new Map(baseArr.map((item, idx) => [itemKeyOf(item, idx), item]));
      val.forEach((item, idx) => {
        const itemId = itemKeyOf(item, idx);
        const baseItem = baseById.get(itemId);
        if (!baseItem) {
          out.set(`${rootKey}[${itemId}]`, { group, key: `${rootKey}[${itemId}]`, value: '追加/置換' });
        } else {
          const diff = diffValues(baseItem, item);
          if (diff && isPlainObj(diff)) {
            walkObj(diff, `${rootKey}[${itemId}]`, group);
          }
        }
      });
    } else if (isPlainObj(val)) {
      walkObj(val, rootKey, group);
    } else {
      out.set(rootKey, { group, key: rootKey, value: formatOverrideScalar(val) });
    }
  });
  return out;
}

function formatRoleModSummary(mods) {
  const m = { ...defaultRoleModifiers(), ...(mods || {}) };
  const f = v => Number(v ?? 1).toFixed(2).replace(/\.?0+$/, '');
  const fb = v => {
    const n = Number(v ?? 0);
    return n > 0 ? `+${f(n)}` : f(n);
  };
  const parts = [];
  if (m.gunDamageMultiplier !== 1 || m.gunDamageBonus !== 0) {
    parts.push(`銃x${f(m.gunDamageMultiplier)}${m.gunDamageBonus ? fb(m.gunDamageBonus) : ''}`);
  }
  if (m.meleeDamageMultiplier !== 1 || m.meleeDamageBonus !== 0) {
    parts.push(`近x${f(m.meleeDamageMultiplier)}${m.meleeDamageBonus ? fb(m.meleeDamageBonus) : ''}`);
  }
  if (m.moveSpeedMultiplier !== 1) parts.push(`速x${f(m.moveSpeedMultiplier)}`);
  if (m.reviveTimeMultiplier !== 1) parts.push(`蘇x${f(m.reviveTimeMultiplier)}`);
  if (m.maxHealthMultiplier !== 1 || m.maxHealthBonus !== 0) {
    parts.push(`HPx${f(m.maxHealthMultiplier)}${m.maxHealthBonus ? fb(m.maxHealthBonus) : ''}`);
  }
  if (m.goldMultiplier !== 1) parts.push(`金x${f(m.goldMultiplier)}`);
  return parts.length ? parts.join(' / ') : '標準 (x1.0)';
}

function renderRolesView() {
  const base = state.baseProject || state.project;
  const roles = contentArr('roleProfiles');
  const roleOptions = [
    ['', '-- なし (未選択/手動) --'],
    ...roles.filter(r => r.roleId).map(r => [r.roleId, `${r.roleId}${r.displayName ? ` (${r.displayName})` : ''}`])
  ];

  const headerHtml = pageHeader(
    'ROLE PROFILES',
    '役職 (Roles) 設定',
    'プレイヤーが選択できる役職のステータス補正・初期装備・使用禁止武器・専用詳細上書きを管理します。',
    btn('add-role-profile', '＋ 役職追加', 'primary')
  );

  const rawIdx = state.selectedIndices.roles ?? 0;
  const safeIdx = rawIdx >= 0 && rawIdx < roles.length ? rawIdx : (roles.length ? 0 : -1);
  const role = safeIdx >= 0 ? roles[safeIdx] : null;

  const listHtml = roles.map((r, i) => {
    const ovCount = r.advanced && r.overrides ? flattenOverrideEntries(r.overrides, base).size : 0;
    const isDefault = base?.content?.defaultRole && base.content.defaultRole === r.roleId;
    const isScopeNow = state.activeRoleId && state.activeRoleId === r.roleId;
    return `<button class="item-row ${i === safeIdx ? 'active' : ''}" data-action="select-role" data-index="${i}">
      <span class="item-avatar">♛</span>
      <span class="item-main">
        <strong>${esc(r.displayName || r.roleId || '未設定')}${isDefault ? ' <span class="badge green">標準</span>' : ''}${isScopeNow ? ' <span class="badge blue">編集中</span>' : ''}</strong>
        <span class="mono">${esc(r.roleId || '(ID未設定)')} · ${esc(formatRoleModSummary(r.modifiers))}</span>
        <span class="role-list-badges">
          ${r.advanced && ovCount ? `<span class="badge blue">詳細:${ovCount}</span>` : ''}
          ${(r.disabledWeaponIds || []).length ? `<span class="badge warn">禁止:${r.disabledWeaponIds.length}</span>` : ''}
        </span>
      </span>
      <span class="item-meta">
        <span class="tiny-button" data-action="move-arr" data-root="content" data-key="roleProfiles" data-index="${i}" data-dir="-1" title="上へ">↑</span>
        <span class="tiny-button" data-action="move-arr" data-root="content" data-key="roleProfiles" data-index="${i}" data-dir="1" title="下へ">↓</span>
      </span>
    </button>`;
  }).join('') || '<div class="empty-state"><div><strong>役職がありません</strong><p>右上の「＋ 役職追加」から作成します。</p></div></div>';

  let formHtml = '<div class="card"><div class="empty-state"><div><strong>役職を選択または追加してください</strong><p>左の一覧から役職を選ぶと、ステータス補正・初期装備・使用禁止武器などを編集できます。</p></div></div></div>';
  if (role) {
    const i = safeIdx;
    const pfx = `content.roleProfiles.${i}`;
    const ov = (role.advanced && role.overrides) ? role.overrides : {};

    // Quick initial loadout overrides (stored directly in role.overrides)
    const baseContent = base?.content || {};
    const hasInitWeaponOv = Object.prototype.hasOwnProperty.call(ov, 'initialWeaponId') || Object.prototype.hasOwnProperty.call(ov, 'initialWeaponIds');
    const quickWeaponVal = hasInitWeaponOv
      ? (Array.isArray(ov.initialWeaponIds) && ov.initialWeaponIds.length ? ov.initialWeaponIds[0] : (ov.initialWeaponId || ''))
      : '__BASE__';
    const baseWeaponLabel = (Array.isArray(baseContent.initialWeaponIds) && baseContent.initialWeaponIds.length ? baseContent.initialWeaponIds[0] : baseContent.initialWeaponId) || 'なし';

    const hasInitArmorOv = Object.prototype.hasOwnProperty.call(ov, 'initialArmorTier');
    const quickArmorVal = hasInitArmorOv ? String(ov.initialArmorTier ?? 0) : '__BASE__';
    const baseArmorLabel = Number(baseContent.initialArmorTier || 0) > 0 ? `Tier ${baseContent.initialArmorTier}` : 'なし';

    const hasInitSkillOv = Object.prototype.hasOwnProperty.call(ov, 'initialSkillId');
    const quickSkillVal = hasInitSkillOv ? String(ov.initialSkillId || '') : '__BASE__';
    const baseSkillLabel = baseContent.initialSkillId || 'なし';

    const hasGunSlotsOv = Object.prototype.hasOwnProperty.call(ov, 'initialGunSlots');
    const quickGunSlotsVal = hasGunSlotsOv ? (Array.isArray(ov.initialGunSlots) ? ov.initialGunSlots.join(', ') : '') : '';
    const baseGunSlotsLabel = Array.isArray(baseContent.initialGunSlots) ? baseContent.initialGunSlots.join(', ') : '2, 3';

    const hasAnyQuickLoadout = hasInitWeaponOv || hasInitArmorOv || hasInitSkillOv || hasGunSlotsOv;

    const weaponSelectHtml = `<select class="control" data-role-quick-ov="initialWeaponId" data-role-index="${i}">
      <option value="__BASE__" ${quickWeaponVal === '__BASE__' ? 'selected' : ''}>-- ベース設定のまま (${esc(baseWeaponLabel)}) --</option>
      ${weaponChoices(true).map(([v, l]) => `<option value="${esc(v)}" ${quickWeaponVal === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>`;

    const armorSelectHtml = `<select class="control" data-role-quick-ov="initialArmorTier" data-role-index="${i}">
      <option value="__BASE__" ${quickArmorVal === '__BASE__' ? 'selected' : ''}>-- ベース設定のまま (${esc(baseArmorLabel)}) --</option>
      ${armorTierChoices().map(([v, l]) => `<option value="${esc(String(v))}" ${quickArmorVal === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>`;

    const skillSelectHtml = `<select class="control" data-role-quick-ov="initialSkillId" data-role-index="${i}">
      <option value="__BASE__" ${quickSkillVal === '__BASE__' ? 'selected' : ''}>-- ベース設定のまま (${esc(baseSkillLabel)}) --</option>
      ${skillChoices().map(([v, l]) => `<option value="${esc(v)}" ${quickSkillVal === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}
    </select>`;

    const gunSlotsInputHtml = `<input class="control mono" type="text" data-role-quick-ov="initialGunSlots" data-role-index="${i}" value="${esc(quickGunSlotsVal)}" placeholder="空欄でベースのまま (${esc(baseGunSlotsLabel)})">`;

    // Disabled weapons picker (checkbox pills)
    const weapons = allWeapons();
    const ownDisabled = new Set((role.disabledWeaponIds || []).map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
    const knownWeaponIds = new Set(weapons.map(w => String(w.weaponId || '').trim().toLowerCase()));
    const unknownDisabled = (role.disabledWeaponIds || []).filter(id => id && !knownWeaponIds.has(String(id).trim().toLowerCase()));
    const weaponPillsHtml = weapons.length
      ? weapons.map(w => {
          const wKey = String(w.weaponId || '').trim().toLowerCase();
          const checked = ownDisabled.has(wKey);
          return `<label class="check-pill ${checked ? 'is-checked-warn' : ''}" title="武器ID: ${esc(w.weaponId)}">
            <input type="checkbox" data-toggle-role-disabled-weapon="${esc(w.weaponId)}" data-role-index="${i}" ${checked ? 'checked' : ''}>
            <span>${esc(w.displayName || w.weaponId)}</span>
          </label>`;
        }).join('')
      : '<span class="muted-note">マップに武器が定義されていません。</span>';

    // Advanced overrides summary chips
    const ownOverridesMap = role.advanced && role.overrides ? flattenOverrideEntries(role.overrides, base) : new Map();
    const overrideSummaryHtml = ownOverridesMap.size
      ? `<div class="role-ov-chips">${Array.from(ownOverridesMap.values()).slice(0, 12).map(e =>
          `<span class="role-ov-chip"><span class="mono">${esc(e.key)}</span> = <strong>${esc(e.value)}</strong></span>`
        ).join('')}${ownOverridesMap.size > 12 ? `<span class="role-ov-chip muted">ほか +${ownOverridesMap.size - 12} 件</span>` : ''}</div>`
      : '<p class="muted-note" style="margin-top:6px">武器性能・パーク・スキル・防具・常時ポーション等をこの役職専用に調整したい場合は、右上の「⚡ 詳細編集」を押してください。</p>';

    formHtml = `<div class="card">
      <div class="card-head">
        <div>
          <strong>♛ ${esc(role.displayName || role.roleId || '未設定')}</strong>
          <span class="mono" style="margin-left:8px;color:var(--muted)">${esc(role.roleId)}</span>
          ${role.advanced && ownOverridesMap.size ? `<span class="badge blue" style="margin-left:6px">詳細上書き ${ownOverridesMap.size}件</span>` : ''}
        </div>
        <div class="inline-actions">
          ${role.roleId ? btn('open-role-advanced-scope', '⚡ 武器・パーク等を詳細編集', 'primary small', `data-role="${esc(role.roleId)}"`) : ''}
          ${btn('dup-role-profile', '複製', 'secondary small', `data-index="${i}"`)}
          <button class="tiny-button danger" data-action="del-role-profile" data-index="${i}" title="この役職を削除">削除</button>
        </div>
      </div>

      <div class="field-grid three">
        ${textInput(`${pfx}.roleId`, '役職ID', { mono: true, tip: 'ショップ等で参照する一意のID（例: medic, sniper）。' })}
        ${textInput(`${pfx}.displayName`, '表示名', { tip: 'GUIやチャットに表示される名前。' })}
        ${textInput(`${pfx}.iconMaterial`, 'アイコンMaterial', { mono: true, datalist: 'dl-materials' })}
      </div>
      <div class="field-grid" style="margin-top:8px">
        ${textInput(`${pfx}.description`, '説明文', { tip: '役職選択GUIのLoreに表示されます。' })}
      </div>

      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <div>
            <strong>ステータス補正（簡易設定）</strong>
            <span class="muted-note" style="margin-left:8px"><span class="mono">${esc(formatRoleModSummary(role.modifiers))}</span></span>
          </div>
          ${btn('reset-role-simple-mods', '↺ 数値リセット', 'secondary small', `data-index="${i}"`)}
        </div>
        <div class="field-grid three">
          ${numberInput(`${pfx}.modifiers.gunDamageMultiplier`, '銃威力倍率', { step: 0.05, min: 0 })}
          ${numberInput(`${pfx}.modifiers.gunDamageBonus`, '銃威力加算', { step: 0.5 })}
          ${numberInput(`${pfx}.modifiers.meleeDamageMultiplier`, '近接攻撃力倍率', { step: 0.05, min: 0 })}
          ${numberInput(`${pfx}.modifiers.meleeDamageBonus`, '近接攻撃力加算', { step: 0.5 })}
          ${numberInput(`${pfx}.modifiers.moveSpeedMultiplier`, '移動速度倍率', { step: 0.05, min: 0.1 })}
          ${numberInput(`${pfx}.modifiers.reviveTimeMultiplier`, 'リバイブ時間倍率', { step: 0.05, min: 0.05, tip: '小さいほど速く蘇生できます（例: 0.5 で2倍速）。' })}
          ${numberInput(`${pfx}.modifiers.maxHealthMultiplier`, '最大体力倍率', { step: 0.05, min: 0.1 })}
          ${numberInput(`${pfx}.modifiers.maxHealthBonus`, '最大体力加算', { step: 1 })}
          ${numberInput(`${pfx}.modifiers.goldMultiplier`, 'ゴールド取得倍率', { step: 0.05, min: 0 })}
        </div>
      </div>

      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <div>
            <strong>初期装備・スロット（この役職専用）</strong>
            <span class="muted-note" style="margin-left:8px">変更すると自動で詳細上書きに記録されます</span>
          </div>
          ${hasAnyQuickLoadout ? btn('clear-role-quick-loadout', '↺ ベースに戻す', 'secondary small', `data-index="${i}"`) : ''}
        </div>
        <div class="field-grid two">
          <div class="field ${hasInitWeaponOv ? 'field-overridden' : ''}">
            <div class="field-label"><span class="field-title">初期銃</span></div>
            ${weaponSelectHtml}
          </div>
          <div class="field ${hasInitArmorOv ? 'field-overridden' : ''}">
            <div class="field-label"><span class="field-title">初期防具 Tier</span></div>
            ${armorSelectHtml}
          </div>
          <div class="field ${hasInitSkillOv ? 'field-overridden' : ''}">
            <div class="field-label"><span class="field-title">初期スキル</span></div>
            ${skillSelectHtml}
          </div>
          <div class="field ${hasGunSlotsOv ? 'field-overridden' : ''}">
            <div class="field-label"><span class="field-title">銃スロット (カンマ区切り・空でベース)</span></div>
            ${gunSlotsInputHtml}
          </div>
        </div>
      </div>

      ${accordion(`sec:role:disabledWeapons:${i}`, '使用禁止武器', `
        <div class="check-pills">${weaponPillsHtml}</div>
        ${(unknownDisabled.length || state.detailMode) ? `<div style="margin-top:8px">${arrayInput(`${pfx}.disabledWeaponIds`, '使用禁止武器ID (直接編集・カンマ区切り)', { mono: true })}</div>` : ''}
      `, {
        subtitle: 'クリックで使用禁止をON/OFF',
        badge: (role.disabledWeaponIds || []).length ? `${role.disabledWeaponIds.length}件` : 'なし',
        badgeActive: (role.disabledWeaponIds || []).length > 0,
        defaultOpen: (role.disabledWeaponIds || []).length > 0
      })}

      ${(state.project?.content?.friendlyFire || baseContent.friendlyFire || ov.friendlyFire) ? (() => {
        const ownAttackable = new Set((role.attackableRoleIds || []).map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
        const knownRoleIds = new Set(roles.map(r => String(r.roleId || '').trim().toLowerCase()).filter(Boolean));
        const unknownAttackable = (role.attackableRoleIds || []).filter(id => id && !knownRoleIds.has(String(id).trim().toLowerCase()));
        const rolePillsHtml = roles.filter(r => r.roleId).length
          ? roles.filter(r => r.roleId).map(r => {
              const rKey = String(r.roleId || '').trim().toLowerCase();
              const checked = ownAttackable.has(rKey);
              return `<label class="check-pill ${checked ? 'is-checked-warn' : ''}" title="役職ID: ${esc(r.roleId)}">
                <input type="checkbox" data-toggle-role-attackable-role="${esc(r.roleId)}" data-role-index="${i}" ${checked ? 'checked' : ''}>
                <span>${esc(r.displayName || r.roleId)}</span>
              </label>`;
            }).join('')
          : '<span class="muted-note">役職が定義されていません。</span>';
        return accordion(`sec:role:attackable:${i}`, '攻撃可能な役職 (FF=ON 時)', `
          <div class="check-pills">${rolePillsHtml}</div>
          ${(unknownAttackable.length || state.detailMode) ? `<div style="margin-top:8px">${arrayInput(`${pfx}.attackableRoleIds`, '攻撃可能役職ID (直接編集・カンマ区切り)', { mono: true })}</div>` : ''}
        `, {
          subtitle: '未選択（0件）なら全役職を攻撃可能。1件以上選ぶと選択した役職のみ攻撃できます。',
          badge: (role.attackableRoleIds || []).length ? `${role.attackableRoleIds.length}件選択` : '制限なし・全役職',
          badgeActive: (role.attackableRoleIds || []).length > 0,
          defaultOpen: (role.attackableRoleIds || []).length > 0
        });
      })() : ''}

      ${accordion(`sec:role:advanced:${i}`, '詳細上書き（武器性能・パーク・スキル・常時ポーション等）', `
        ${checkInput(`${pfx}.advanced`, 'この役職専用の詳細上書きを有効にする', { text: 'ONにすると、役職プロファイルへ切り替えて武器・防具・パーク・スキル等を個別に変更できます' })}
        ${overrideSummaryHtml}
      `, {
        badge: role.advanced ? `ON (${ownOverridesMap.size}項目)` : 'OFF',
        badgeActive: Boolean(role.advanced),
        actions: `${role.roleId ? btn('open-role-advanced-scope', '⚡ 詳細編集モードへ', 'primary small', `data-role="${esc(role.roleId)}"`) : ''}${role.advanced && ownOverridesMap.size ? btn('clear-role-card-overrides', '↺ 詳細変更を全リセット', 'secondary small', `data-index="${i}"`) : ''}`,
        defaultOpen: Boolean(role.advanced || ownOverridesMap.size)
      })}
    </div>`;
  }

  return headerHtml + `
    <div class="card" style="margin-bottom:12px;padding:12px 16px">
      <div class="field-grid two" style="align-items:end">
        ${selectInput('content.defaultRole', 'デフォルト役職', roleOptions, { tip: 'ゲーム開始時に役職未選択のプレイヤーへ適用される初期役職。' })}
        <div class="muted-note" style="padding-bottom:6px">※ 役職は全難易度共通で適用されます（難易度設定とは独立して動作します）。</div>
      </div>
    </div>
    <div class="list-layout">
      <div class="card"><div class="item-list">${listHtml}</div></div>
      <div class="form-card">${formHtml}</div>
    </div>`;
}

// ---------------------------------------------------------------------------
// 6. Progression & PowerUps
// ---------------------------------------------------------------------------
function renderProgressionView() {
  const tab = state.subtabs.progression || 'armorTiers';
  const tabs = [
    ['armorTiers', '防具Tier', contentArr('armorTiers').length],
    ['perks', 'パーク', contentArr('perks').length],
    ['skills', 'スキル', contentArr('skills').length],
    ['turrets', 'タレット', contentArr('turrets').length],
    ['powerUps', 'パワーアップ', contentArr('powerUps').length],
    ['effectPresets', '効果プリセット', contentArr('effectPresets').length],
    ['terrainEffectPresets', '地形演出プリセット', contentArr('terrainEffectPresets').length]
  ];
  const tabsHtml = `<div class="subtabs">${tabs.map(([k, l, c]) => {
    const locked = Boolean(state.activeRoleId && ROLE_BLACKLISTED_PROGRESSION_TABS.has(k));
    return `<button class="subtab ${tab === k ? 'active' : ''} ${locked ? 'subtab-role-locked' : ''}" data-action="subtab" data-group="progression" data-tab="${k}" title="${locked ? '役職では変更不可（マップ共通設定）' : ''}">${locked ? '🔒 ' : ''}${l} <span class="chip">${c}</span></button>`;
  }).join('')}</div>`;

  if (tab === 'turrets') {
    return renderEntityCollection({
      root: 'content', key: 'turrets', idKey: 'turretId', nameKey: 'displayName', icon: '🔫',
      title: 'パーク・スキル・防具・タレット', desc: 'スキル効果 (PLACE_TURRET) 等から設置できる自動射撃タレットを定義します。',
      prefixHtml: tabsHtml,
      renderForm: (t, i) => {
        const pfx = `content.turrets.${i}`;
        return `<div class="field-grid four">
          ${textInput(`${pfx}.turretId`, 'タレットID', { mono: true })}
          ${textInput(`${pfx}.displayName`, '表示名')}
          ${selectInput(`${pfx}.assetId`, '外観アセット (空で標準)', turretAssetChoices())}
          ${selectInput(`${pfx}.weaponId`, '使用する銃 (空で標準弾)', weaponChoices(true))}
          ${numberInput(`${pfx}.range`, '射程距離 (ブロック)', { min: 2, step: 1 })}
          ${numberInput(`${pfx}.fireIntervalTicks`, '発射間隔 (tick / 0で銃設定)', { min: 0, hint: ticks(t.fireIntervalTicks) })}
          ${numberInput(`${pfx}.damageOverride`, 'ダメージ上書き (0で銃設定)', { min: 0, step: 0.5 })}
          ${numberInput(`${pfx}.durationTicks`, '設置持続時間 (tick / 0で無制限)', { min: 0, hint: ticks(t.durationTicks) })}
          ${numberInput(`${pfx}.maxAmmo`, '最大発射数 (0で無制限)', { min: 0 })}
          ${numberInput(`${pfx}.maxActivePerPlayer`, '1人あたり最大設置数 (0で無制限)', { min: 0 })}
          ${selectInput(`${pfx}.targetMode`, '索敵優先度', [['NEAREST', 'NEAREST (最寄り)'], ['LOWEST_HEALTH', 'LOWEST_HEALTH (体力最小)'], ['HIGHEST_HEALTH', 'HIGHEST_HEALTH (体力最大)']])}
          ${checkInput(`${pfx}.rotateTowardTarget`, 'ターゲット追尾回転', { text: 'ターゲット方向へ水平回転する' })}
          ${checkInput(`${pfx}.requireLineOfSight`, '視線チェック', { text: '壁越しには撃たない' })}
          ${checkInput(`${pfx}.showHologram`, '残時間/残弾表示', { text: '頭上ホログラムを表示' })}
          ${textInput(`${pfx}.placeSound`, '設置効果音', { mono: true, datalist: 'dl-sounds' })}
          ${textInput(`${pfx}.expireSound`, '消滅効果音', { mono: true, datalist: 'dl-sounds' })}
        </div>`;
      }
    });
  }
  if (tab === 'armorTiers') {
    const priorityCard = card(
      '防具素材の強さ優先度 (マップ別設定)',
      'ショップで購入・アップグレードする際、「今の装備より強いか」を判定する素材順序（左が最弱、右が最強）',
      `<div class="field-grid">${arrayInput('content.armorMaterialPriority', '素材優先度 (弱い順・カンマ区切り)', { mono: true, tip: '左から弱い順に素材プレフィックス（または完全なMaterial名）を並べます。\n例: LEATHER, COPPER, GOLDEN, CHAINMAIL, IRON, DIAMOND, NETHERITE' })}</div>`
    );
    return renderEntityCollection({
      root: 'content', key: 'armorTiers', idKey: 'tier', nameKey: 'tier', icon: '🛡',
      title: 'パーク・スキル・防具・パワーアップ', desc: '防具の段階的Tier構成を定義します。',
      prefixHtml: tabsHtml + priorityCard,
      sharedList: state.shared.armorTiers, sharedLabel: '共有防具Tier',
      labelFn: t => `Tier ${t.tier}`, subLabelFn: t => `${t.price} Gold`,
      renderForm: (t, i) => `<div class="field-grid">
        ${numberInput(`content.armorTiers.${i}.tier`, 'Tier番号 (1-99)', { min: 0, max: 99 })}
        ${numberInput(`content.armorTiers.${i}.price`, '価格 (Gold)', { min: 0 })}
      </div>
      <div class="subcard" style="margin-top:12px"><div class="subcard-head"><strong>防具パーツ</strong></div><div class="field-grid four">
        ${textInput(`content.armorTiers.${i}.armorPieces.helmet`, '頭', { mono: true, datalist: 'dl-materials' })}
        ${textInput(`content.armorTiers.${i}.armorPieces.chestplate`, '胴', { mono: true, datalist: 'dl-materials' })}
        ${textInput(`content.armorTiers.${i}.armorPieces.leggings`, '脚', { mono: true, datalist: 'dl-materials' })}
        ${textInput(`content.armorTiers.${i}.armorPieces.boots`, '足', { mono: true, datalist: 'dl-materials' })}
      </div></div>`
    });
  }
  if (tab === 'perks') {
    return renderEntityCollection({
      root: 'content', key: 'perks', idKey: 'perkId', nameKey: 'displayName', icon: '✦',
      title: 'パーク・スキル・防具・パワーアップ', desc: 'プレイヤーが購入して装着できるパッシブパークを編集します。',
      prefixHtml: tabsHtml,
      sharedList: state.shared.perks, sharedLabel: '共有パーク定義',
      renderForm: (p, i) => {
        const pfx = `content.perks.${i}`;
        const renderEffectRows = (listPath, list) => (list || []).map((e, ei) => {
          const t = String(e.type || '').toUpperCase();
          const isWeaponBuff = [
            'DAMAGE_MULTIPLIER', 'DAMAGE_BONUS', 'QUICK_FIRE', 'RELOAD_SPEED', 'ACCURACY',
            'BURST_COUNT', 'BURST_INTERVAL', 'PELLET_COUNT', 'PIERCE_COUNT', 'RANGE_MULTIPLIER',
            'KNOCKBACK_MULTIPLIER', 'HEADSHOT_DAMAGE_MULTIPLIER', 'GOLD_MULTIPLIER',
            'FIRE_BULLETS', 'FROZEN_BULLETS', 'NO_AMMO_CONSUME', 'SELF_REVIVE'
          ].includes(t);
          const needsAmount = !['SPEED', 'POTION_EFFECT', 'EXTRA_WEAPON', 'FIRE_BULLETS', 'FROZEN_BULLETS'].includes(t);
          const needsAmplifier = ['SPEED', 'POTION_EFFECT', 'FROZEN_BULLETS'].includes(t);
          const needsDuration = ['FIRE_BULLETS', 'FROZEN_BULLETS', 'SELF_REVIVE'].includes(t);
          const needsPotionType = t === 'POTION_EFFECT';
          return `<div class="subcard">
            <div class="subcard-head"><strong>効果 #${ei + 1}: ${esc(e.type || '未設定')}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${listPath}" data-index="${ei}">×</button></div>
            <div class="field-grid four">
              ${selectInput(`${listPath}.${ei}.type`, '効果種別', ENUMS.perkEffectType, { tip: PERK_EFFECT_TYPE_TIP })}
              ${needsAmount ? numberInput(`${listPath}.${ei}.amount`, '効果量 / 倍率', { step: 0.05, tip: '効果の強さです。\n・MAX_HEALTH: 増えるHP量（2=ハート1個分）\n・QUICK_FIRE / RELOAD_SPEED: 間隔倍率（0.75なら25%短縮）\n・ACCURACY: ブレ軽減割合（0.25なら25%軽減）\n・SELF_REVIVE: 復活時HP（既定10）\n・DAMAGE_MULTIPLIER / BURST_COUNT 等: 倍率や加算数' }) : ''}
              ${needsAmplifier ? numberInput(`${listPath}.${ei}.amplifier`, 'ポーションLv (0=Lv1)', { min: 0 }) : ''}
              ${needsDuration ? numberInput(`${listPath}.${ei}.durationTicks`, '持続 / 無敵tick', { min: 1 }) : ''}
              ${needsPotionType ? textInput(`${listPath}.${ei}.potionType`, 'ポーション種別', { mono: true, datalist: 'dl-potions', placeholder: 'REGENERATION' }) : ''}
              ${isWeaponBuff ? arrayInput(`${listPath}.${ei}.targetWeaponIds`, '対象武器ID (空で全武器)', { mono: true }) : ''}
              ${isWeaponBuff ? arrayInput(`${listPath}.${ei}.targetFireModes`, '対象fireMode (空で全種)', { mono: true }) : ''}
              ${checkInput(`${listPath}.${ei}.consumeOnTrigger`, '発動時消費', { text: '発動したらパークを失う' })}
            </div>
            ${renderEffectConditionSection(`${listPath}.${ei}`, e, false)}
          </div>`;
        }).join('');
        const levels = p.levels || [];
        const hasLevels = levels.length > 0;
        const levelRows = levels.map((lv, li) => `<div class="subcard">
          <div class="subcard-head"><strong>レベル ${lv.level || (li + 1)}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.levels" data-index="${li}">×</button></div>
          <div class="field-grid two">
            ${numberInput(`${pfx}.levels.${li}.level`, 'レベル番号 (1〜)', { min: 1, tip: '何段階目の効果か指定します（1, 2, 3...）。' })}
            ${numberInput(`${pfx}.levels.${li}.price`, 'このレベルへの購入価格 (Gold)', { min: 0, tip: 'このレベルを購入するときの価格です。0 にするとパーク側のデフォルト価格が使われます。' })}
          </div>
          <div class="section-title" style="margin-top:8px"><div><h2>Lv${lv.level || (li + 1)} の効果 (${(lv.effects || []).length})</h2></div>${btn('add-nested-arr', '＋ 効果追加', 'secondary small', `data-path="${pfx}.levels.${li}.effects" data-kind="perkEffect"`)}</div>
          ${renderEffectRows(`${pfx}.levels.${li}.effects`, lv.effects) || '<div class="muted-row">効果がありません。</div>'}
        </div>`).join('');
        const effRows = renderEffectRows(`${pfx}.effects`, p.effects);
        const terrCount = (p.terrainTriggers || []).length;
        return `
        ${segment('識別・価格・上限', `
          <div class="field-grid three">
            ${textInput(`${pfx}.perkId`, 'パークID', { mono: true })}
            ${textInput(`${pfx}.displayName`, '表示名')}
            ${textInput(`${pfx}.icon`, 'アイコン素材', { mono: true, datalist: 'dl-materials' })}
            ${numberInput(`${pfx}.price`, 'デフォルト価格 (Gold)', { min: 0, tip: 'レベル別設定で価格が0（またはレベル別設定未使用）のときに使われる価格です。' })}
            ${numberInput(`${pfx}.maxLevel`, '最大レベル', { min: 1, tip: '2以上にすると同じパークを繰り返し購入してレベルアップできます。' })}
            ${!p.consumeOnTrigger ? numberInput(`${pfx}.maxUses`, '使用回数上限 (0=無制限 / -1=明示無制限)', { min: -1, tip: '発動時に消費される回数。1以上でその回数発動後にパークを失います。' }) : ''}
          </div>
        `)}
        ${segment('制限・状態・プリセット', `
          <div class="field-grid three">
            ${arrayInput(`${pfx}.presetIds`, '効果プリセットID', { mono: true })}
            ${textInput(`${pfx}.exclusionGroup`, '排他グループ名', { mono: true, placeholder: '例: jugg_group' })}
            ${arrayInput(`${pfx}.incompatibleIds`, '同時所持不可ID (武器/パーク/スキル)', { mono: true, placeholder: '例: speed_cola' })}
            ${checkInput(`${pfx}.consumeOnTrigger`, '発動時消費', { text: '1回発動で消滅' })}
            ${checkInput(`${pfx}.enabled`, '有効', { text: '有効化' })}
            ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要' })}
          </div>
        `)}
        ${accordion(
          `sec:perk:levels:${i}`,
          `レベル別設定 ${helpTip('防具Tierのように、Lv1・Lv2・Lv3ごとの価格と効果を個別に明示したい場合に追加します。\nここに指定した値がそのレベル到達時の確定スペックになります。')}`,
          `${levelRows || '<div class="muted-row">レベル別設定なし（下の基本効果をレベルごとに累積適用します）。</div>'}
           ${hasLevels ? '<p class="muted-note" style="margin-top:8px">※レベル別設定が存在するため、実行時は上の各レベルに定義した効果と価格が優先されます。</p>' : ''}`,
          {
            badge: levels.length ? `${levels.length}段階` : 'なし',
            badgeActive: levels.length > 0,
            actions: btn('add-nested-arr', '＋ レベル追加', 'secondary small', `data-path="${pfx}.levels" data-kind="perkLevel"`),
            defaultOpen: hasLevels
          }
        )}
        ${accordion(
          `sec:perk:effects:${i}`,
          '基本パーク効果',
          effRows || '<div class="muted-row">効果がありません。</div>',
          {
            badge: hasLevels ? 'レベル別が優先' : `${(p.effects || []).length}件`,
            badgeActive: !hasLevels && (p.effects || []).length > 0,
            actions: btn('add-nested-arr', '＋ 効果追加', 'secondary small', `data-path="${pfx}.effects" data-kind="perkEffect"`),
            defaultOpen: !hasLevels
          }
        )}
        ${accordion(
          `sec:perk:terrain:${i}`,
          '所持中ランダム地形発動',
          renderPerkTerrainTriggersEditor(`${pfx}.terrainTriggers`, p.terrainTriggers),
          {
            badge: terrCount ? `${terrCount}件` : 'なし',
            badgeActive: terrCount > 0,
            defaultOpen: terrCount > 0
          }
        )}
        ${typeof renderStoryActionList === 'function' ? accordion(
          `sec:perk:acquire:${i}`,
          '取得時ストーリー・変数アクション (onAcquireActions)',
          renderStoryActionList(`${pfx}.onAcquireActions`, p.onAcquireActions, 'パーク取得・強化時のアクション'),
          { compact: true, badge: (p.onAcquireActions || []).length ? `${(p.onAcquireActions || []).length}件` : 'なし', badgeActive: (p.onAcquireActions || []).length > 0, defaultOpen: false }
        ) : ''}`;
      }
    });
  }
  if (tab === 'skills') {
    return renderEntityCollection({
      root: 'content', key: 'skills', idKey: 'skillId', nameKey: 'displayName', icon: '✧',
      title: 'パーク・スキル・防具・パワーアップ', desc: 'アクティブスキル（Healing / Lightning / CUSTOM等）を編集します。購入時は既存スキルと置換できます。',
      prefixHtml: tabsHtml,
      sharedList: state.shared.skills, sharedLabel: '共有スキル定義',
      renderForm: (sk, i) => {
        const pfx = `content.skills.${i}`;
        const skType = String(sk.type || 'HEAL').toUpperCase();
        const showRestoreUses = (sk.maxUses || 0) > 0 || sk.consumeOnUse === true;
        const skSoundOn = isSoundNotNone(sk.sound);
        const skCueCount = (sk.effectCues || []).length;
        return `<div class="field-grid three">
          ${textInput(`${pfx}.skillId`, 'スキルID', { mono: true })}
          ${textInput(`${pfx}.displayName`, '表示名')}
          ${selectInput(`${pfx}.type`, '種類 (effects使用時はCUSTOM)', ENUMS.skillType, { tip: 'スキルの基本動作:\n• HEAL: 自分と周囲の味方を回復（healAmount / allyHealAmount）\n• LIGHTNING: 周囲の敵に落雷ダメージ（range / damage）\n• CUSTOM: 基本効果を使わず下の効果リスト・プリセットのみを実行' })}
          ${textInput(`${pfx}.icon`, 'アイコン素材', { mono: true, datalist: 'dl-materials' })}
          ${numberInput(`${pfx}.price`, '購入価格 (Gold)', { min: 0 })}
          ${numberInput(`${pfx}.usePrice`, '使用価格 (Gold / 0=無料)', { min: 0, tip: 'スキルを発動するたびに消費するGold（0で無料）。不足時は使用できません。' })}
          ${numberInput(`${pfx}.cooldownTicks`, 'クールダウン', { min: 0, hint: ticks(sk.cooldownTicks) })}
          ${skType !== 'CUSTOM' ? numberInput(`${pfx}.range`, '効果範囲', { min: 0.5, step: 0.5 }) : ''}
          ${skType === 'HEAL' ? numberInput(`${pfx}.healAmount`, '自己回復量 (HEAL)', { min: 0, step: 0.5 }) : ''}
          ${skType === 'HEAL' ? numberInput(`${pfx}.allyHealAmount`, '味方回復量 (HEAL)', { min: 0, step: 0.5 }) : ''}
          ${skType === 'LIGHTNING' ? numberInput(`${pfx}.damage`, 'ダメージ (LIGHTNING)', { min: 0, step: 1 }) : ''}
          ${!sk.consumeOnUse ? numberInput(`${pfx}.maxUses`, '使用回数上限 (0=無制限)', { min: 0, tip: '1以上にすると指定回数使った後にスキルが消滅します。' }) : ''}
          ${arrayInput(`${pfx}.presetIds`, '効果プリセットID', { mono: true })}
          ${textInput(`${pfx}.sound`, '発動サウンド', { mono: true, datalist: 'dl-sounds' })}
          ${skSoundOn ? numberInput(`${pfx}.soundVolume`, '音量', { min: 0, step: 0.1 }) : ''}
          ${skSoundOn ? numberInput(`${pfx}.soundPitch`, 'ピッチ', { min: 0.5, max: 2, step: 0.1 }) : ''}
          ${checkInput(`${pfx}.consumeOnUse`, '1回使い切り', { text: '1回使用で消滅' })}
          ${showRestoreUses ? checkInput(`${pfx}.restoreUsesOnRepurchase`, '再購入で回数回復', { text: '所持中の再購入で使用回数を全回復', tip: 'ON（既定）にすると、回数制限付きスキルをショップで買い直した際に残回数が最大まで復活します。OFFにすると所持中は再購入できません。' }) : ''}
          ${checkInput(`${pfx}.enabled`, '有効', { text: '有効化' })}
          ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要' })}
          ${textInput(`${pfx}.exclusionGroup`, '排他グループ名', { mono: true, placeholder: '例: support_skill' })}
          ${arrayInput(`${pfx}.incompatibleIds`, '同時所持不可ID (武器/パーク/スキル)', { mono: true, placeholder: '例: lightning' })}
        </div>
        ${renderSkillEffectList(`${pfx}.effects`, sk.effects, 'skillEffect')}
        ${accordion(`sec:skill:cond:${i}`, '発動条件・発動時ストーリーアクション (変数連動)', `
          ${renderConditionEditor(`${pfx}.condition`, sk.condition, 'スキル発動条件 (変数・ゲージ・役職等)', '条件一致時のみ発動可能', false)}
          ${sk.condition ? `<div class="field-grid one" style="margin-top:8px">${textInput(`${pfx}.conditionDeniedMessage`, '条件未達メッセージ (空で既定)', { placeholder: '&cチャージが足りません！' })}</div>` : ''}
          ${typeof renderStoryActionList === 'function' ? renderStoryActionList(`${pfx}.onUseActions`, sk.onUseActions, 'スキル使用時の実行アクション') : ''}
        `, { compact: true, badge: (sk.condition || (sk.onUseActions || []).length) ? '設定あり' : 'なし', badgeActive: Boolean(sk.condition || (sk.onUseActions || []).length), defaultOpen: false })}
        ${accordion(`sec:skill:cues:${i}`, '追加演出キュー', renderEffectCuesEditor(pfx, sk.effectCues, '追加演出キュー'), {
          compact: true,
          badge: skCueCount ? `${skCueCount}件` : 'なし',
          badgeActive: skCueCount > 0,
          defaultOpen: skCueCount > 0
        })}`;
      }
    });
  }
  if (tab === 'effectPresets') {
    return renderEntityCollection({
      root: 'content', key: 'effectPresets', idKey: 'presetId', nameKey: 'presetId', icon: '❖',
      title: 'パーク・スキル・防具・パワーアップ', desc: 'パーク・スキル・パワーアップ・チームマシンで共通利用できる効果プリセットを定義します。',
      prefixHtml: tabsHtml,
      sharedList: state.shared.effectPresets, sharedLabel: '共有効果プリセット',
      labelFn: pr => pr.presetId || '新規プリセット', subLabelFn: pr => `${(pr.effects || []).length} 効果`,
      renderForm: (pr, i) => {
        const pfx = `content.effectPresets.${i}`;
        return `<div class="field-grid two">
          ${textInput(`${pfx}.presetId`, 'プリセットID', { mono: true, tip: '他の設定の「効果プリセットID」欄から参照するID。' })}
        </div>
        ${renderSkillEffectList(`${pfx}.effects`, pr.effects, 'skillEffect')}`;
      }
    });
  }
  if (tab === 'terrainEffectPresets') {
    return renderEntityCollection({
      root: 'content', key: 'terrainEffectPresets', idKey: 'presetId', nameKey: 'presetId', icon: '🧱',
      title: 'パーク・スキル・防具・パワーアップ', desc: '地形編集ギミックで使い回せるパーティクル/サウンド演出プリセットを定義します。',
      prefixHtml: tabsHtml,
      labelFn: pr => pr.presetId || '新規地形演出プリセット', subLabelFn: pr => '8フック演出セット',
      renderForm: (pr, i) => {
        const pfx = `content.terrainEffectPresets.${i}`;
        return `<div class="field-grid two">
          ${textInput(`${pfx}.presetId`, 'プリセットID', { mono: true })}
        </div>
        ${renderTerrainCueHooksEditor(`${pfx}.cues`, pr.cues, pr.options).replaceAll(`${pfx}.cues.options.`, `${pfx}.options.`)}`;
      }
    });
  }
  // PowerUps + Round Patterns
  const patDefinitions = state.shared.powerUpRoundPatternDefinitions || [];
  const patterns = contentArr('powerUpRoundPatterns');
  const patternCards = patterns.map((sel, si) => {
    const pfx = `content.powerUpRoundPatterns.${si}`;
    const selectedPatIds = new Set(sel.patternIds || []);
    const sharedPills = patDefinitions.map(d =>
      `<label class="check-pill ${selectedPatIds.has(d.patternId) ? 'checked' : ''}"><input type="checkbox" data-powerup-pat="${si}:${esc(d.patternId)}" ${selectedPatIds.has(d.patternId) ? 'checked' : ''}>${esc(d.patternId)} [${(d.rounds || []).join(',')}]</label>`
    ).join('');
    const customRows = (sel.customPatterns || []).map((arrVals, ci) => `<div class="field-grid" style="margin-top:6px">
      <input class="control mono" data-custom-pat="${si}:${ci}" value="${esc((arrVals || []).join(', '))}" placeholder="例: 2, 5, 8">
      <button class="tiny-button danger" data-action="del-custom-pat" data-sel="${si}" data-idx="${ci}">×</button>
    </div>`).join('');
    return `<div class="subcard">
      <div class="subcard-head"><strong>出現パターン: ${esc(sel.powerUpId || '未設定')}</strong><button class="tiny-button danger" data-action="del-arr" data-root="content" data-key="powerUpRoundPatterns" data-index="${si}">×</button></div>
      <div class="field-grid">${selectInput(`${pfx}.powerUpId`, '対象パワーアップID', [['', '-- 選択 --'], ...allPowerUps().map(pu => [pu.powerUpId, `${pu.displayName || pu.powerUpId} (${pu.powerUpId})`])])}</div>
      ${patDefinitions.length ? `<div style="margin-top:8px"><div class="field-label"><span>共有ラウンドパターン候補</span></div><div class="check-pills">${sharedPills}</div></div>` : ''}
      <div style="margin-top:8px"><div class="subcard-head"><span class="muted-row">マップ専用カスタムパターン</span><button class="tiny-button" data-action="add-custom-pat" data-sel="${si}">＋ パターン追加</button></div>${customRows}</div>
    </div>`;
  }).join('');

  const footerHtml = `
    ${accordion('sec:pu:dropRules', 'パワーアップドロップ全体ルール (powerUpDropRules)', `
      <div class="field-grid three">
        ${arrayInput('content.powerUpDropRules.patternWaves', 'パターン落とし対象ウェーブ (空でWave 1のみ)', { mono: true, numeric: true, placeholder: '例: 1, 2, 3', tip: 'ラウンドパターンで予定されたパワーアップを割り当てるウェーブ番号（カンマ区切り）。空欄時は従来どおり Wave 1 のみです。' })}
        ${numberInput('content.powerUpDropRules.maxDropsPerWave', 'ウェーブ毎の最大ドロップ数 (0=無制限)', { min: 0, tip: '1つのウェーブ中に落とせる合計パワーアップ数上限。0で無制限。' })}
        ${numberInput('content.powerUpDropRules.maxDropsPerRound', 'ラウンド毎の最大ドロップ数 (0=無制限)', { min: 0, tip: '1ラウンド中に落とせる合計パワーアップ数上限。0で無制限。' })}
        ${numberInput('content.powerUpDropRules.dropCooldownTicks', 'ドロップ間クールダウン (tick)', { min: 0, hint: ticks(state.project.content.powerUpDropRules?.dropCooldownTicks), tip: '連続でパワーアップが落ちすぎないようにする最短間隔（20tick=1秒）。' })}
        ${numberInput('content.powerUpDropRules.maxActiveDropsOnGround', '地面の同時最大数 (0=無制限)', { min: 0, tip: '拾われずに地面に残っているパワーアップの上限数。' })}
        ${checkInput('content.powerUpDropRules.enableMobDrops', 'モブ確率ドロップ', { text: 'モブごとの確率ドロップを有効にする' })}
        ${checkInput('content.powerUpDropRules.allowInBossRounds', 'ボスラウンド許可', { text: 'ボスラウンドでもドロップを許可する' })}
      </div>
    `, { subtitle: 'ウェーブ制限・最大ドロップ数・モブ確率ドロップ・クールダウン等の共通制御', defaultOpen: false })}
    ${accordion('sec:pu:mobDrops', 'モブごとのパワーアップドロップ確率', mobDropRows
      ? `<table class="data-table"><thead><tr><th>モブ</th><th>ドロップ確率 (0.0〜1.0)</th><th>落とすパワーアップID</th><th>対象ウェーブ</th></tr></thead><tbody>${mobDropRows}</tbody></table>`
      : '<div class="muted-row">マップにモブが定義されていません（モブ設定から追加してください）。</div>',
      { subtitle: 'モブ設定側の「パワーアップドロップ」と連動しています', badge: `${contentArr('mobs').length}体`, defaultOpen: false }
    )}
    ${accordion('sec:pu:patterns', 'パワーアップ出現ラウンドパターン', patternCards || '<div class="muted-row">出現パターンが未設定です。</div>', {
      subtitle: '各パワーアップがどのラウンドでドロップするかを選択・定義します',
      badge: patterns.length ? `${patterns.length}件` : '未設定',
      badgeActive: patterns.length > 0,
      actions: btn('add-arr', '＋ 出現パターン設定追加', 'secondary small', 'data-root="content" data-key="powerUpRoundPatterns"'),
      defaultOpen: patterns.length > 0
    })}`;

  return renderEntityCollection({
    root: 'content', key: 'powerUps', idKey: 'powerUpId', nameKey: 'displayName', icon: '✹',
    title: 'パーク・スキル・防具・パワーアップ', desc: 'パワーアップ定義と出現ラウンドパターン・ドロップルールを設定します。',
    prefixHtml: tabsHtml,
    sharedList: state.shared.powerUps, sharedLabel: '共有パワーアップ定義',
    footerHtml,
    renderForm: (pu, i) => {
      const puType = String(pu.type || 'MAX_AMMO').toUpperCase();
      const hasTimedBase = ['INSTA_KILL', 'DOUBLE_GOLD', 'CUSTOM'].includes(puType);
      const hasGoldAmount = ['BONUS_GOLD', 'CARPENTER'].includes(puType);
      const puSoundOn = isSoundNotNone(pu.sound);
      const puCueCount = (pu.effectCues || []).length;
      const puEffCount = (pu.effects || []).length;
      return `<div class="field-grid three">
      ${textInput(`content.powerUps.${i}.powerUpId`, 'パワーアップID', { mono: true })}
      ${textInput(`content.powerUps.${i}.displayName`, '表示名')}
      ${textInput(`content.powerUps.${i}.color`, '装飾色コード', { mono: true, placeholder: '&a' })}
      ${selectInput(`content.powerUps.${i}.type`, '効果種別 (effects使用時はCUSTOM)', ENUMS.powerUpType, { tip: [
        'パワーアップ取得時の基本効果:',
        '• MAX_AMMO: チーム全員の弾薬を全補充',
        '• INSTA_KILL: 一定時間、通常モブを即死させる',
        '• DOUBLE_GOLD: 一定時間、獲得ゴールド2倍',
        '• CARPENTER: 全バリケード修復＋ゴールド付与',
        '• BONUS_GOLD: ゴールドを付与（goldAmount）',
        '• CUSTOM: 基本効果を使わず下の効果リスト・プリセットのみを実行'
      ].join('\n') })}
      ${textInput(`content.powerUps.${i}.item`, 'ドロップアイテム素材', { mono: true, datalist: 'dl-materials' })}
      ${hasTimedBase ? numberInput(`content.powerUps.${i}.durationTicks`, '効果持続時間 (0で即時)', { min: 0, hint: ticks(pu.durationTicks) }) : ''}
      ${hasGoldAmount ? numberInput(`content.powerUps.${i}.goldAmount`, 'Gold量', { min: 0 }) : ''}
      ${numberInput(`content.powerUps.${i}.despawnTicks`, 'ドロップ消滅時間', { min: 1, hint: ticks(pu.despawnTicks) })}
      ${Number(pu.despawnTicks || 0) > 0 ? numberInput(`content.powerUps.${i}.flashTicks`, '点滅開始時間', { min: 0, hint: ticks(pu.flashTicks) }) : ''}
      ${hasTimedBase ? selectInput(`content.powerUps.${i}.bossBarColor`, 'ボスバー色 (空で既定)', [['', '-- 既定 --'], ...ENUMS.bossBarColor]) : ''}
      ${arrayInput(`content.powerUps.${i}.presetIds`, '効果プリセットID', { mono: true })}
      ${textInput(`content.powerUps.${i}.sound`, '発動サウンド', { mono: true, datalist: 'dl-sounds' })}
      ${puSoundOn ? numberInput(`content.powerUps.${i}.soundVolume`, '音量', { min: 0, step: 0.1 }) : ''}
      ${puSoundOn ? numberInput(`content.powerUps.${i}.soundPitch`, 'ピッチ', { min: 0.5, max: 2, step: 0.1 }) : ''}
      ${arrayInput(`content.powerUps.${i}.allowedWaves`, '出現ウェーブ制限 (空で全ウェーブ)', { mono: true, numeric: true, placeholder: '例: 1, 2', tip: 'このパワーアップがドロップ可能なウェーブ番号（カンマ区切り）。空欄時は制限なし。' })}
      ${numberInput(`content.powerUps.${i}.dropWeight`, 'ランダム抽選重み', { min: 0, step: 0.1, tip: 'モブ確率ドロップでランダム選出される際の重み。0にするとランダム抽選から除外され、ラウンドパターンのみで出現します。' })}
      ${checkInput(`content.powerUps.${i}.teamWide`, 'チーム共有', { text: 'チーム全員に適用' })}
      ${checkInput(`content.powerUps.${i}.enabled`, '有効', { text: '有効化' })}
    </div>
    <div class="field-grid two" style="margin-top:10px">
      ${textInput(`content.powerUps.${i}.activationTitle`, '発動タイトル')}
      ${textInput(`content.powerUps.${i}.activationSubtitle`, '発動サブタイトル')}
      ${textInput(`content.powerUps.${i}.activationMessage`, '発動チャット通知')}
      ${hasTimedBase ? textInput(`content.powerUps.${i}.expirationMessage`, '終了チャット通知') : ''}
    </div>
    ${accordion(`sec:pu:cues:${i}`, '追加演出キュー', renderEffectCuesEditor(`content.powerUps.${i}`, pu.effectCues, '追加演出キュー'), {
      compact: true,
      badge: puCueCount ? `${puCueCount}件` : 'なし',
      badgeActive: puCueCount > 0,
      defaultOpen: puCueCount > 0
    })}
    ${accordion(`sec:pu:eff:${i}`, '追加効果リスト', renderSkillEffectList(`content.powerUps.${i}.effects`, pu.effects, 'powerUpEffect'), {
      compact: true,
      badge: puEffCount ? `${puEffCount}件` : 'なし',
      badgeActive: puEffCount > 0,
      defaultOpen: puEffCount > 0
    })}
    ${typeof renderStoryActionList === 'function' ? accordion(`sec:pu:story:${i}`, '取得時ストーリー・変数アクション (onCollectActions)', renderStoryActionList(`content.powerUps.${i}.onCollectActions`, pu.onCollectActions, 'パワーアップ取得時の実行アクション'), {
      compact: true,
      badge: (pu.onCollectActions || []).length ? `${(pu.onCollectActions || []).length}件` : 'なし',
      badgeActive: (pu.onCollectActions || []).length > 0,
      defaultOpen: false
    }) : ''}`;
    }
  });
}

// ---------------------------------------------------------------------------
