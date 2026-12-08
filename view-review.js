'use strict';

// 9. Validation & Review
// ---------------------------------------------------------------------------
function viewForSchemaPath(path) {
  const top = String(path).split(/[.\[(]/)[0];
  const map = {
    weapons: 'weapons', ultimates: 'weapons', meleeWeapon: 'weapons', mobs: 'mobs', rounds: 'rounds', roundSetId: 'rounds',
    perks: 'progression', skills: 'progression', turrets: 'progression', armorTiers: 'progression', powerUps: 'progression', progression: 'progression',
    shops: 'facilities', powerSwitches: 'facilities', teamMachines: 'facilities', ultimateMachines: 'facilities', luckyChests: 'facilities',
    breachZones: 'facilities', zombieObjectives: 'facilities', turretAssets: 'facilities',
    npcs: 'story', variables: 'story', eventListeners: 'story', variableListeners: 'story', onGameStartActions: 'story', onPlayerDownActions: 'story', onPlayerReviveActions: 'story',
    doors: 'spatial', windows: 'spatial', mobSpawns: 'spatial', areas: 'spatial', aiGraph: 'spatial', bounds: 'spatial'
  };
  return map[top] || 'overview';
}

function validate() {
  const p = state.project;
  if (!p) return { errors: [], warnings: [] };
  const c = p.content;
  const s = p.spatial;
  const errors = [];
  const warnings = [];
  const err = (msg, view) => errors.push({ msg, view });
  const warn = (msg, view) => warnings.push({ msg, view });

  if (!p.mapId || !/^[A-Za-z0-9_-]+$/.test(p.mapId)) err('mapId は半角英数字・_・- のみで必須です。', 'overview');
  if (!s.world) err('対象ワールド名 (spatial.world) が未設定です。', 'overview');
  if (c.schemaVersion !== 2) err('content.schemaVersion は 2 が必要です。', 'overview');
  if ((c.maxRounds || 0) < 1) err('最大ラウンド数 (maxRounds) は1以上が必要です。', 'overview');
  if ((c.requiredPlayers || 0) < 1 || (c.maxPlayers || 0) < (c.requiredPlayers || 0)) err('必要人数と最大定員の値が不正です。', 'overview');
  if ((c.lobbyCountdownSeconds ?? 90) < 1) err('ロビー待機時間は1秒以上が必要です。', 'overview');

  const checkUnique = (list, idKey, label, view) => {
    const ids = new Set();
    (list || []).forEach((item, idx) => {
      const id = item[idKey];
      if (id === '' || id == null) err(`${label} #${idx + 1} の ${idKey} が空です。`, view);
      else if (ids.has(String(id))) err(`${label} ID "${id}" が重複しています。`, view);
      else ids.add(String(id));
    });
    return ids;
  };

  const areaIds = checkUnique(s.areas, 'areaId', 'エリア', 'spatial');
  const weaponIds = new Set([...checkUnique(c.weapons, 'weaponId', '武器', 'weapons'), ...(state.shared.weapons || []).map(w => w.weaponId)]);
  const mobIds = new Set([...checkUnique(c.mobs, 'mobId', 'モブ', 'mobs'), ...(state.shared.mobs || []).map(m => m.mobId)]);
  const perkIds = new Set([...checkUnique(c.perks, 'perkId', 'パーク', 'progression'), ...(state.shared.perks || []).map(x => x.perkId)]);
  const skillIds = new Set([...checkUnique(c.skills, 'skillId', 'スキル', 'progression'), ...(state.shared.skills || []).map(x => x.skillId)]);
  checkUnique(s.doors, 'doorId', 'ドア', 'spatial');
  checkUnique(s.windows, 'windowId', '窓', 'spatial');
  checkUnique(s.mobSpawns, 'spawnId', 'モブスポーン', 'spatial');
  checkUnique(s.shops, 'shopId', 'ショップ', 'facilities');
  checkUnique(s.powerSwitches, 'switchId', 'パワースイッチ', 'facilities');
  checkUnique(s.teamMachines, 'machineId', 'チームマシン', 'facilities');
  checkUnique(s.ultimateMachines, 'machineId', 'アルティメットマシン', 'facilities');
  checkUnique(s.luckyChests, 'chestId', 'ラッキーチェスト', 'facilities');
  checkUnique(c.powerUps, 'powerUpId', 'パワーアップ', 'progression');

  (c.initialAreas || []).forEach(a => { if (!areaIds.has(a)) err(`初期エリア "${a}" が存在しません。`, 'overview'); });
  if (c.initialWeaponId && !weaponIds.has(c.initialWeaponId)) err(`初期武器 "${c.initialWeaponId}" の定義が見つかりません。`, 'overview');
  (c.initialWeaponIds || []).forEach(w => { if (!w || !weaponIds.has(w)) err(`初期銃 "${w || '空'}" の定義が見つかりません。`, 'overview'); });
  if ((c.initialArmorTier || 0) > 0 && !allArmorTiers().some(t => t.tier === c.initialArmorTier)) err(`初期防具 Tier ${c.initialArmorTier} の定義が見つかりません。`, 'overview');
  (c.initialPerkIds || []).forEach(pk => { if (!pk || !perkIds.has(pk)) err(`初期パーク "${pk || '空'}" の定義が見つかりません。`, 'overview'); });
  if (c.initialSkillId && !skillIds.has(c.initialSkillId)) err(`初期スキル "${c.initialSkillId}" の定義が見つかりません。`, 'overview');

  const roundNums = new Set();
  if (!(c.rounds || []).length && !c.roundSetId) err('ラウンドが1つ以上必要です。', 'rounds');
  if ((c.rounds || []).length > 0 && c.roundSetId) warn(`ローカルのラウンドが ${(c.rounds || []).length} 件あるため、共有ラウンドセット "${c.roundSetId}" は実行時に無視されます。`, 'overview');
  (c.rounds || []).forEach(r => {
    if (roundNums.has(r.roundNumber)) err(`ラウンド番号 ${r.roundNumber} が重複しています。`, 'rounds');
    roundNums.add(r.roundNumber);
    (r.waves || []).forEach((w, wi) => {
      if (w.spawnAtTick < 0) err(`Round ${r.roundNumber} Wave ${wi + 1} の開始tickが負です。`, 'rounds');
      (w.entries || []).forEach(e => {
        if (!mobIds.has(e.mobId)) err(`Round ${r.roundNumber} が未定義のモブ "${e.mobId || '空'}" を参照しています。`, 'rounds');
        if ((e.count || 0) < 1) err(`Round ${r.roundNumber} のモブ "${e.mobId}" の出現数は1以上が必要です。`, 'rounds');
      });
    });
  });
  if (!c.roundSetId) {
    for (let n = 1; n <= (c.maxRounds || 0); n++) {
      if (!roundNums.has(n)) err(`Round ${n} が不足しています (1〜${c.maxRounds} 連番)。`, 'rounds');
    }
  }

  if (!(s.playerSpawns || []).length && !s.playerSpawnFallbackToWorldSpawn && !c.proceduralGeneratorId) err('プレイヤースポーン地点が1つ以上必要です。', 'spatial');
  if (!s.lobbyLocation?.world && !s.playerSpawnFallbackToWorldSpawn) err('ロビー座標 (lobbyLocation) が未設定です。', 'spatial');
  if (!s.spectatorLocation?.world && !s.playerSpawnFallbackToWorldSpawn) err('観戦座標 (spectatorLocation) が未設定です。', 'spatial');
  if (!(s.windows || []).some(w => w.enabled) && !(s.mobSpawns || []).some(sp => sp.enabled)) {
    err('有効な窓またはモブスポーン地点が1つ以上必要です。', 'spatial');
  }
  (s.doors || []).forEach(d => {
    if (!areaIds.has(d.fromAreaId)) err(`ドア "${d.doorId}" の元エリア "${d.fromAreaId}" が存在しません。`, 'spatial');
    if (!areaIds.has(d.toAreaId)) err(`ドア "${d.doorId}" の先エリア "${d.toAreaId}" が存在しません。`, 'spatial');
    if (!(d.regions || []).length) err(`ドア "${d.doorId}" に範囲がありません。`, 'spatial');
    if (Boolean(d.fromAreaHologramLocation) !== Boolean(d.toAreaHologramLocation)) err(`ドア "${d.doorId}" のホログラムは両側を設定してください。`, 'spatial');
  });
  (s.windows || []).forEach(w => {
    if (!areaIds.has(w.areaId)) err(`窓 "${w.windowId}" のエリア "${w.areaId}" が存在しません。`, 'spatial');
    if (!w.zombieSpawnLocation?.world) err(`窓 "${w.windowId}" のゾンビ出現位置が未設定です。`, 'spatial');
    if (!w.targetLocation?.world) err(`窓 "${w.windowId}" の着地点が未設定です。`, 'spatial');
  });
  (s.shops || []).forEach(sh => {
    if (!areaIds.has(sh.areaId)) err(`ショップ "${sh.shopId}" のエリア "${sh.areaId}" が存在しません。`, 'facilities');
    if (sh.type === 'WEAPON' && (!sh.weaponId || !weaponIds.has(sh.weaponId))) err(`武器ショップ "${sh.shopId}" の武器 "${sh.weaponId}" が未定義です。`, 'facilities');
    if (sh.type === 'PERK' && (!sh.perkId || !perkIds.has(sh.perkId))) err(`パークショップ "${sh.shopId}" のパーク "${sh.perkId}" が未定義です。`, 'facilities');
    if (sh.type === 'SKILL' && (!sh.skillId || !skillIds.has(sh.skillId))) err(`スキルショップ "${sh.shopId}" のスキル "${sh.skillId}" が未定義です。`, 'facilities');
  });
  (s.teamMachines || []).forEach(tm => {
    if (!(tm.options || []).length) err(`チームマシン "${tm.machineId}" にはGUIオプションが1件以上必要です。`, 'facilities');
  });

  const vc = c.victoryCondition || {};
  const vcType = String(vc.type || '').trim();
  const validVictoryTypes = new Set(ENUMS.victoryConditionType.map(([k]) => k));
  if (!validVictoryTypes.has(vcType)) {
    err(`勝利条件 "${vcType || '(未設定)'}" は未対応です。`, 'rules');
  } else {
    if ((vcType === 'total_gold' || vcType === 'player_gold' || vcType === 'total_kills' || vcType === 'player_kills') && !(Number(vc.amount) > 0)) {
      err('勝利条件の目標数 (amount) は1以上にしてください。', 'rules');
    }
    if ((vcType === 'total_gold' || vcType === 'player_gold') && vc.goldMode && !['current', 'earned'].includes(vc.goldMode)) {
      err('勝利条件のゴールド集計方式 (goldMode) が不正です。', 'rules');
    }
    if (vcType === 'door_opened') {
      const doorId = String(vc.doorId || '').trim();
      if (!doorId) err('勝利条件の対象ドア (doorId) を指定してください。', 'rules');
      else if (!(s.doors || []).some(d => d.doorId === doorId)) err(`勝利条件のドア "${doorId}" が存在しません。`, 'rules');
    }
    if (vcType === 'shop_purchased') {
      const shopId = String(vc.shopId || '').trim();
      if (!shopId) err('勝利条件の対象ショップ (shopId) を指定してください。', 'rules');
      else if (!(s.shops || []).some(sh => sh.shopId === shopId)) err(`勝利条件のショップ "${shopId}" が存在しません。`, 'rules');
      if (vc.requiredCount != null && !(Number(vc.requiredCount) >= 1)) err('勝利条件の必要購入人数 (requiredCount) は1以上にしてください。', 'rules');
    }
    if ((vcType === 'survive_time' || vcType === 'final_round_survive') && !(Number(vc.seconds) > 0)) {
      err('勝利条件の生存時間 (seconds) は1秒以上にしてください。', 'rules');
    }
    if (vcType === 'power_enabled' && !(s.powerSwitches || []).length) {
      warn('勝利条件が power_enabled ですが、パワースイッチが配置されていません。', 'rules');
    }
  }

  const dc = c.defeatCondition || {};
  const dcType = String(dc.type || '').trim();
  const validDefeatTypes = new Set(ENUMS.defeatConditionType.map(([k]) => k));
  if (!validDefeatTypes.has(dcType)) {
    err(`敗北条件 "${dcType || '(未設定)'}" は未対応です。`, 'rules');
  } else {
    if ((dcType === 'time_limit' || dcType === 'final_round_time_limit') && !(Number(dc.seconds) > 0)) {
      err('敗北条件の制限時間 (seconds) は1秒以上にしてください。', 'rules');
    }
    if ((dcType === 'total_gold' || dcType === 'player_gold') && !(Number(dc.amount) > 0)) {
      err('敗北条件のゴールド (amount) は1以上にしてください。', 'rules');
    }
    if ((dcType === 'total_gold' || dcType === 'player_gold') && dc.goldMode && !['current', 'earned'].includes(dc.goldMode)) {
      err('敗北条件のゴールド集計方式 (goldMode) が不正です。', 'rules');
    }
    if (dcType === 'door_opened') {
      const doorId = String(dc.doorId || '').trim();
      if (!doorId) err('敗北条件の対象ドア (doorId) を指定してください。', 'rules');
      else if (!(s.doors || []).some(d => d.doorId === doorId)) err(`敗北条件のドア "${doorId}" が存在しません。`, 'rules');
    }
  }

  const needsPower = [...s.shops, ...s.doors, ...c.perks, ...c.skills, ...s.teamMachines, ...s.luckyChests].some(x => x.requiresPower);
  if (needsPower && !s.powerSwitches.length) err('requiresPower=true の要素がありますが、パワースイッチが配置されていません。', 'facilities');

  // Schema-driven checks: identical algorithm and data as the Paper plugin (schema-validator.js / validation-data.js).
  if (window.ZombiesSchemaValidator && window.ZOMBIES_VALIDATION) {
    const SV = window.ZombiesSchemaValidator;
    const view = path => viewForSchemaPath(path);
    const stripSection = path => path.replace(/^(content|spatial)\./, '');
    const run = (data, cls, base) => {
      const res = SV.validate(data, cls, base);
      res.errors.forEach(e => err(`${stripSection(e.path)} ${e.msg}`, view(stripSection(e.path))));
      res.warnings.forEach(e => warn(`${stripSection(e.path)} ${e.msg}`, view(stripSection(e.path))));
    };
    run(c, 'MapContentConfig', '');
    run(s, 'MapSpatialConfig', '');
    const sharedClasses = { weapons: 'WeaponConfig', ultimates: 'UltimateConfig', perks: 'PerkConfig', skills: 'SkillConfig', armorTiers: 'ArmorTierConfig', luckyChests: 'LuckyChestConfig', powerUps: 'PowerUpConfig', powerUpRoundPatternDefinitions: 'PowerUpRoundPatternDefinitionConfig', mobs: 'MobConfig', roundSets: 'RoundSetConfig', effectPresets: 'EffectPresetConfig' };
    for (const [key, cls] of Object.entries(sharedClasses)) {
      (state.shared[key] || []).forEach((item, i) => {
        const res = SV.validate(item, cls, `shared.${key}[${i}]`);
        res.errors.forEach(e => err(`${e.path} ${e.msg}`, view(key)));
        res.warnings.forEach(e => warn(`${e.path} ${e.msg}`, view(key)));
      });
    }
  }

  if (window.ZombiesChecks) {
    const checkCtx = { c, s, shared: state.shared, err, warn };
    for (const name of ['weapons', 'mobs', 'spatial', 'progression', 'global']) {
      if (typeof window.ZombiesChecks[name] === 'function') {
        window.ZombiesChecks[name](checkCtx);
      }
    }
  }

  return { errors, warnings };
}

function diffSummary() {
  if (!state.original || !state.project) return { added: 0, changed: 0, removed: 0 };
  let added = 0, changed = 0, removed = 0;
  const walk = (a, b) => {
    if (a === undefined) { added++; return; }
    if (b === undefined) { removed++; return; }
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
      if (JSON.stringify(a) !== JSON.stringify(b)) changed++;
      return;
    }
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => walk(a[k], b[k]));
  };
  walk(state.original, state.project);
  return { added, changed, removed };
}

function renderReview() {
  const issue = state.lastIssues;
  const diff = diffSummary();
  const errHtml = issue.errors.map(e => `<div class="issue error"><span class="issue-icon">!</span><p>${esc(e.msg)}</p><button data-action="go-view" data-view="${e.view}">修正へ移動 →</button></div>`).join('') || '<div class="issue"><span class="issue-icon">✓</span><p>エラーはありません！完成版として書き出せます。</p></div>';
  const warnHtml = issue.warnings.map(w => `<div class="issue warning"><span class="issue-icon">△</span><p>${esc(w.msg)}</p><button data-action="go-view" data-view="${w.view}">確認 →</button></div>`).join('') || '<div class="issue"><span class="issue-icon">✓</span><p>警告はありません。</p></div>';

  return pageHeader('QUALITY GATE', '検証・保存前レビュー', 'Paperサーバーへ反映する前の整合性チェックと送信・ファイル書き出しを行います。',
    btn('download', '✓ 完成版JSON書き出し', 'secondary') + btn('paste-upload', '↑ サーバーへ送信', 'primary')) + `
  <div class="review-columns">
    ${card('検証結果', 'エラー 0 件で完成版を書き出せます', `
      <div class="issue-group"><h4><span>エラー</span><span class="chip ${issue.errors.length ? 'red' : 'green'}">${issue.errors.length}</span></h4><div class="issue-list">${errHtml}</div></div>
      <div class="issue-group" style="margin-top:16px"><h4><span>警告</span><span class="chip ${issue.warnings.length ? 'yellow' : 'green'}">${issue.warnings.length}</span></h4><div class="issue-list">${warnHtml}</div></div>
    `)}
    ${card('反映手順', 'Paperサーバーでの読み込み方法', `
      <div class="diff-summary">
        <div class="diff-pill add"><strong>${diff.added}</strong><span>追加</span></div>
        <div class="diff-pill change"><strong>${diff.changed}</strong><span>変更</span></div>
        <div class="diff-pill remove"><strong>${diff.removed}</strong><span>削除</span></div>
      </div>
        <div class="callout">
        <strong>参照コードでサーバーへ送信する（推奨）:</strong><br>
        1. 「↑ サーバーへ送信」で参照コードを発行<br>
        2. ゲーム内の総合メニュー「ウェブから取り込む」または <code>/zombies editor import &lt;参照コード&gt;</code> を実行<br>
        <strong>ローカルファイルで管理・手動配置する場合:</strong><br>
        「完成版JSON書き出し」で保存したファイルを <code>plugins/Zombies/maps/${esc(state.project.mapId)}.json</code> へ配置し <code>/zombies reload</code>（途中保存は「📁 ファイル → 下書きJSONを保存」）
      </div>
    `)}
  </div>
  ${card('生成される MapProjectConfig JSON プレビュー', '共有定義カタログ(shared)は自動的に除外されます（アドバンスド難易度の overrides を含むベースJSON）', `<pre class="json-preview">${esc(JSON.stringify(canonicalProject(), null, 2))}</pre>`)}`;
}

// ---------------------------------------------------------------------------
// Event Binding & Actions
// ---------------------------------------------------------------------------
function makeDefaultObject(kind) {
  const world = state.project?.spatial?.world || 'world';
  const area0 = state.project?.spatial?.areas?.[0]?.areaId || '';
  const weapon0 = allWeapons()[0]?.weaponId || 'pistol';
  const mob0 = allMobs()[0]?.mobId || 'normal_zombie';
  const map = {
    difficultyProfiles: () => ({ difficultyId: nextId('diff', contentArr('difficultyProfiles').map(x => x.difficultyId)), mobHealthMultiplier: 1, mobSpeedMultiplier: 1, mobDamageMultiplier: 1, spawnCountMultiplier: 1, advanced: false, overrides: null }),
    roleProfiles: () => ({ roleId: nextId('role', contentArr('roleProfiles').map(x => x.roleId)), displayName: '新しい役職', description: '', iconMaterial: 'IRON_SWORD', modifiers: defaultRoleModifiers(), disabledWeaponIds: [], attackableRoleIds: [], advanced: false, overrides: null }),
    alwaysActivePotionEffects: () => ({ type: 'SPEED', amplifier: 0 }),
    mobs: () => defaultMob(nextId('mob', contentArr('mobs').map(x => x.mobId))),
    motionStyles: () => ({ styleId: nextId('style', contentArr('motionStyles').map(x => x.styleId)), displayName: '新しいモーション', description: '', loop: false, defaultIntervalTicks: 40, defaultPower: 1.0, steps: [{ kind: 'IMPULSE', durationTicks: 1, mode: 'SET', blendFactor: 0.35, forward: 0.8, right: 0.0, up: 0.35, alternateRight: false, flipIntervalTicks: 30, keepVelocityY: false, faceTarget: true, safeCheck: true, forwardExpr: '', rightExpr: '', upExpr: '', sound: '', soundVolume: 0.8, soundPitch: 1.0, particle: '', particleCount: 6, particleColor: '', particleSize: 1.0 }] }),
    weapons: () => defaultWeapon(nextId('weapon', contentArr('weapons').map(x => x.weaponId))),
    ultimates: () => ({ weaponId: weapon0, level: 1, displayName: 'Ultimate Weapon', lore: [], fireMode: '', deliveryMode: '', magazineSize: 15, reserveAmmo: 120, infiniteAmmo: null, damage: 10, fireCooldownTicks: 8, reloadTicks: 25, range: 50, pierceCount: -2, knockback: -1, goldPerHit: 10, headshotGold: -2, headshotDamageMultiplier: -1, headshotKnockbackMultiplier: -1, autoReloadOnEmpty: null, headshotArmorPierce: null, canHitPlayersDisguisedAsZombies: null, particle: 'CRIT', particleColor: '', particleSize: -1, sound: 'ENTITY_FIREWORK_ROCKET_BLAST', soundVolume: -1, soundPitch: -1, pelletCount: -1, spreadDegrees: -1, centerYawSpread: -1, centerPitchSpread: -1, sneakSpreadMultiplier: -1, burstCount: -1, burstIntervalTicks: -1, chainTargets: -1, chainRadius: -1, chainDamageMultiplier: -1, chainDamage: -2, chainKnockback: -2, chainGold: null, fireTicks: -1, targetMobIds: [], targetMultiplier: -1, explosionRadius: -1, explosionDamage: -1, specialRadius: -1, specialMaxTargets: -1, specialCooldownTicks: -1, specialKnockback: -1, recoilYaw: null, recoilPitch: null, recoilYawSpread: -1, recoilPitchSpread: -1, recoilPushForward: null, recoilPushRight: null, recoilPushUp: null, projectileVisualMaterial: '', projectileSpeed: -1, itemAttributes: [], heldPotionEffects: [], effectCues: [] }),
    armorTiers: () => ({ tier: (contentArr('armorTiers').reduce((m, t) => Math.max(m, t.tier || 0), 0) + 1), price: 1000, armorPieces: { helmet: 'IRON_HELMET', chestplate: 'IRON_CHESTPLATE', leggings: 'IRON_LEGGINGS', boots: 'IRON_BOOTS' } }),
    perks: () => ({ perkId: nextId('perk', contentArr('perks').map(x => x.perkId)), displayName: '新しいパーク', icon: 'NETHER_STAR', effects: [], presetIds: [], price: 1000, enabled: true, requiresPower: false, maxLevel: 1, maxUses: 0, consumeOnTrigger: false }),
    skills: () => ({ skillId: nextId('skill', contentArr('skills').map(x => x.skillId)), displayName: '新しいスキル', icon: 'BLAZE_POWDER', type: 'HEAL', price: 1000, usePrice: 0, cooldownTicks: 400, range: 5, healAmount: 16, allyHealAmount: 8, damage: 0, enabled: true, requiresPower: false, effects: [], presetIds: [], maxUses: 0, consumeOnUse: false, restoreUsesOnRepurchase: true, sound: '', soundVolume: 1, soundPitch: 1 }),
    turrets: () => ({ turretId: nextId('turret', contentArr('turrets').map(x => x.turretId)), displayName: 'オートタレット', assetId: '', weaponId: weapon0, range: 18, fireIntervalTicks: 10, damageOverride: 0, durationTicks: 600, maxAmmo: 0, maxActivePerPlayer: 2, rotateTowardTarget: true, targetMode: 'NEAREST', requireLineOfSight: true, showHologram: true, placeSound: 'BLOCK_ANVIL_PLACE', expireSound: 'ENTITY_ITEM_BREAK' }),
    variables: () => defaultStoryVariable(),
    eventListeners: () => defaultEventListener(),
    variableListeners: () => defaultVariableListener(),
    powerUps: () => ({ powerUpId: nextId('powerup', contentArr('powerUps').map(x => x.powerUpId)), displayName: '新しいパワーアップ', color: '&a', type: 'MAX_AMMO', item: 'NETHER_STAR', enabled: true, durationTicks: 0, goldAmount: 0, despawnTicks: 1200, flashTicks: 200, teamWide: true, activationTitle: '', activationSubtitle: '&a{displayName}', activationMessage: '', expirationMessage: '', bossBarColor: '', sound: '', soundVolume: 1, soundPitch: 1, effects: [], presetIds: [] }),
    effectPresets: () => ({ presetId: nextId('preset', contentArr('effectPresets').map(x => x.presetId)), effects: [] }),
    terrainEffectPresets: () => ({ presetId: nextId('terrain_fx', contentArr('terrainEffectPresets').map(x => x.presetId)), cues: { onActivate: [], onStage: [], onBlockPlace: [], onBlockRevert: [], onActiveLoop: [], onExpireWarning: [], onDamage: [], onDestroy: [] }, options: { maxSoundsPerTick: 3, maxParticlesPerTick: 32, progressPitchStart: 0.0, progressPitchEnd: 0.0, emitPlacedBlockBreakParticle: false, emitDestroyedBlockBreakParticle: true } }),
    powerUpRoundPatterns: () => ({ powerUpId: allPowerUps()[0]?.powerUpId || '', patternIds: [], customPatterns: [[2, 5]] }),
    playerSpawns: () => defaultLocation(world),
    areas: () => ({ areaId: nextId('area', spatialArr('areas').map(x => x.areaId)), displayName: '新しいエリア', bounds: [] }),
    doors: () => ({ doorId: nextId('door', spatialArr('doors').map(x => x.doorId)), displayName: 'Door', price: 1000, fromAreaId: area0, toAreaId: spatialArr('areas')[1]?.areaId || area0, regions: [{ world, minX: 0, minY: 64, minZ: 0, maxX: 0, maxY: 66, maxZ: 2 }], requiresPower: false, hologram: defaultHologram(), fromAreaHologramLocation: null, toAreaHologramLocation: null }),
    windows: () => ({ windowId: nextId('window', spatialArr('windows').map(x => x.windowId)), areaId: area0, barricadeRegion: { world, min: { world, x: 0, y: 64, z: 0 }, max: { world, x: 0, y: 65, z: 1 } }, zombieSpawnLocation: defaultLocation(world), targetLocation: defaultLocation(world), enabled: true }),
    mobSpawns: () => ({ spawnId: nextId('spawn', spatialArr('mobSpawns').map(x => x.spawnId)), location: defaultLocation(world), areaId: area0, enabled: true }),
    shops: () => ({ shopId: nextId('shop', spatialArr('shops').map(x => x.shopId)), type: 'WEAPON', displayName: 'Weapon Shop', areaId: area0, location: defaultLocation(world), price: 1000, enabled: true, requiresPower: false, weaponId: weapon0, refillPrice: 500, target: 'HELD_WEAPON', armorTierId: '', armorTier: 0, armorPieces: { helmet: '', chestplate: '', leggings: '', boots: '' }, perkId: '', skillId: '', roleId: '', hologram: defaultHologram(), purchaseMode: 'AUTO' }),
    powerSwitches: () => ({ switchId: nextId('switch', spatialArr('powerSwitches').map(x => x.switchId)), displayName: 'Power Switch', areaId: area0, location: defaultLocation(world), price: 1000, enabled: true, oneTime: true, hologram: defaultHologram() }),
    teamMachines: () => ({ machineId: nextId('machine', spatialArr('teamMachines').map(x => x.machineId)), displayName: 'Team Machine', type: 'DEFAULT', areaId: area0, location: defaultLocation(world), price: 1000, enabled: true, requiresPower: false, cooldownTicks: 200, range: 8, damage: 100, guiTitle: 'Team Machine', guiRows: 3, options: [{ optionId: 'ammo_supply', displayName: 'Ammo Supply', type: 'AMMO_SUPPLY', material: 'NETHER_STAR', slot: 13, price: 1000, priceIncreasePerUse: 0, delayTicks: 0, cooldownTicks: 0, range: 0, damage: 0, lore: [] }], hologram: defaultHologram() }),
    ultimateMachines: () => ({ machineId: nextId('ultimate', spatialArr('ultimateMachines').map(x => x.machineId)), areaId: area0, location: defaultLocation(world), price: 1000, requiresPower: false, hologram: defaultHologram() }),
    luckyChests: () => ({ chestId: nextId('chest', spatialArr('luckyChests').map(x => x.chestId)), globalTemplateId: '', displayName: 'Lucky Chest', areaId: area0, location: defaultLocation(world), price: 1000, enabled: true, requiresPower: false, rollTicks: 80, claimTicks: 100, moveEnabled: true, moveAfterUses: 0, slotFullPolicy: 'REPLACE_HELD', weaponPool: [{ weaponId: weapon0, weight: 1 }], hologram: defaultHologram() }),
    leaderboardHolograms: () => ({ hologramId: nextId('lb', spatialArr('leaderboardHolograms').map(x => x.hologramId)), location: defaultLocation(world), metric: 'wins', difficultyId: '', period: 'lifetime', clickAction: 'period', enabled: true, hologram: defaultHologram(3.25) }),
    scriptedInteractions: () => ({ interactionId: nextId('script', spatialArr('scriptedInteractions').map(x => x.interactionId)), displayName: '', areaId: area0, location: defaultLocation(world), interactionRange: 2.0, enabled: true, price: 0, requiresPower: false, cooldownTicks: 0, showHologram: false, hologramTitle: '', oneTimeScope: 'ARENA', randomGroup: '', actions: [], wrongActions: [] }),
    terrains: () => Object.assign(defaultTerrainSpecObj(world), { specId: nextId('terrain', spatialArr('terrains').map(x => x.specId)), displayName: '新しい地形' }),
    terrainTemplates: () => ({ templateId: nextId('asset', spatialArr('terrainTemplates').map(x => x.templateId)), displayName: '新しいアセット', anchor: { world, x: 0, y: 64, z: 0 }, sourceRegion: null, blocks: [] }),
    roundTerrainEvents: () => ({ eventId: nextId('round_terrain', spatialArr('roundTerrainEvents').map(x => x.eventId)), enabled: true, areaId: area0, roundNumbers: [], chance: 1.0, terrain: defaultTerrainSpecObj(world) }),
    breachZones: () => ({ zoneId: nextId('breach', spatialArr('breachZones').map(x => x.zoneId)), displayName: '防衛ライン', areaId: '', bounds: { world, minX: 0, minY: 64, minZ: 0, maxX: 4, maxY: 68, maxZ: 4 }, maxBreaches: 5, despawnOnEnter: true, enabled: true, allowedMobIds: [], showHologram: true, bossBarEnabled: true }),
    zombieObjectives: () => ({ objectiveId: nextId('objective', spatialArr('zombieObjectives').map(x => x.objectiveId)), displayName: '防衛コア', areaId: '', location: defaultLocation(world), maxHealth: 200, attackRange: 2.5, attackIntervalTicks: 20, defaultMobDamage: 5, defeatOnDestroy: true, showHologram: true, showBossBar: true, visualMaterial: 'BEACON', enabled: true }),
    turretAssets: () => ({ assetId: nextId('turret_asset', spatialArr('turretAssets').map(x => x.assetId)), displayName: 'タレット外観', firePoint: { x: 0, y: 1.2, z: 0.8 }, extraFirePoints: [], entities: [] }),
    npcs: () => defaultNpcObj(world),
    terrainPalette: () => ({ material: 'STONE_BRICKS', blockData: '', weight: 1 }),
    terrainDamageStage: () => ({ maxHealthRatio: 0.5, material: 'CRACKED_STONE_BRICKS', blockData: '' }),
    weaponTerrainTrigger: () => ({ enabled: true, chance: 0.25, chanceRandom: 0.0, cooldownTicks: 20, cooldownRandomTicks: 0, placementMode: 'HIT', maxDistance: 12.0, lookAtIncludeEntities: false, terrain: defaultTerrainSpecObj(world) }),
    perkTerrainTrigger: () => ({ enabled: true, intervalTicks: 200, intervalRandomTicks: 60, chance: 1.0, chanceRandom: 0.0, placementMode: 'AROUND', maxDistance: 6.0, lookAtIncludeEntities: false, terrain: defaultTerrainSpecObj(world) }),
    weaponPotion: () => ({ type: 'SLOWNESS', durationTicks: 100, amplifier: 0, criticalOnly: false }),
    effectCue: () => ({ particle: 'CRIT', particleColor: '', particleSize: 1.0, particleCount: 5, particleOffsetX: 0.2, particleOffsetY: 0.2, particleOffsetZ: 0.2, particleSpeed: 0.02, sound: '', soundVolume: 1.0, soundPitch: 1.0, soundVolumeRandom: 0.0, soundPitchRandom: 0.0, delayTicks: 0, durationTicks: 0, intervalTicks: 2, intervalRandomTicks: 0, chance: 1.0 }),
    itemAttribute: () => ({ attribute: 'MOVEMENT_SPEED', amount: 0.0, operation: 'ADD_NUMBER', slot: 'MAINHAND' }),
    heldPotion: () => ({ type: 'SPEED', amplifier: 0, ambient: true, particles: false, icon: true }),
    heldSound: () => ({ sound: 'BLOCK_NOTE_BLOCK_HAT', volume: 0.5, pitch: 1.0, volumeRandom: 0.0, pitchRandom: 0.0, intervalTicks: 20, intervalRandomTicks: 0, chance: 1.0, selfOnly: false }),
    skillEffect: () => defaultSkillEffectConfig(),
    powerUpEffect: () => ({ type: 'POTION_EFFECT', target: 'TEAM', range: -1, amount: 1.0, durationTicks: 200, intervalTicks: 20, amplifier: 0, potionType: 'SPEED', maxTargets: 0, knockback: 0, fireTicks: 0, lockInitialTargets: true, followCaster: true, targetWeaponIds: [], targetFireModes: [], targetMobIds: [], conditionMode: 'GATE', conditionalAmountMultiplier: 1.0, conditionalAmountBonus: 0, conditionalDurationMultiplier: 1.0, conditionalRangeBonus: 0, condition: null }),
    teamOption: () => ({ optionId: 'opt', displayName: 'New Option', type: 'AMMO_SUPPLY', material: 'NETHER_STAR', slot: 13, price: 1000, priceIncreasePerUse: 0, delayTicks: 0, cooldownTicks: 0, range: 0, damage: 0, lore: [], effects: [], presetIds: [], sound: '', soundVolume: 1, soundPitch: 1.5 }),
    chestWeapon: () => ({ weaponId: weapon0, weight: 1 }),
    scriptedAction: () => ({ type: 'MESSAGE', delayTicks: 0, message: '', amount: 0, minAmount: 0, maxAmount: 0, effect: 'SPEED', durationTicks: 100, amplifier: 0, destination: defaultLocation(world), sound: 'ENTITY_EXPERIENCE_ORB_PICKUP', title: '', subtitle: '' }),
    perkEffect: () => ({ type: 'MAX_HEALTH', amount: 4, amplifier: 0, durationTicks: 40, potionType: '', targetWeaponIds: [], targetFireModes: [], consumeOnTrigger: false, conditionMode: 'GATE', conditionalAmountMultiplier: 1.0, conditionalAmountBonus: 0, conditionalDurationMultiplier: 1.0, condition: null }),
    weaponCondMod: () => ({ condition: defaultConditionNode('AND'), damageMultiplier: 1.0, damageBonus: 0.0, fireCooldownMultiplier: 1.0, reloadTicksMultiplier: 1.0, spreadMultiplier: 1.0, headshotDamageMultiplier: 1.0, knockbackMultiplier: 1.0, pelletBonus: 0, pierceBonus: 0, rangeMultiplier: 1.0 }),
    perkLevel: () => ({ level: 1, price: 500, effects: [{ type: 'MAX_HEALTH', amount: 4, amplifier: 0, durationTicks: 40 }] }),
    bounds: () => ({ min: { world, x: 0, y: 64, z: 0, yaw: 0, pitch: 0 }, max: { world, x: 10, y: 70, z: 10, yaw: 0, pitch: 0 } }),
    doorRegion: () => ({ world, minX: 0, minY: 64, minZ: 0, maxX: 0, maxY: 66, maxZ: 2 }),
    aiNode: () => ({ id: nextId('node', (state.project.spatial.aiGraph?.nodes || []).map(n => n.id)), areaId: area0, location: defaultLocation(world), tags: ['NORMAL'] }),
    aiEdge: () => { const ns = state.project.spatial.aiGraph?.nodes || []; return { from: ns[0]?.id || '', to: ns[1]?.id || ns[0]?.id || '', bidirectional: true, cost: null, requiredOpenDoor: null, requiredOpenArea: null }; },
    windowBinding: () => ({ windowId: spatialArr('windows')[0]?.windowId || '', nodeId: (state.project.spatial.aiGraph?.nodes || [])[0]?.id || '' }),
    storyAction: () => defaultStoryAction(),
    roundMidAction: () => ({ triggerType: 'ELAPSED_TICKS', atTick: 200, threshold: 5, condition: null, actions: [defaultStoryAction('BROADCAST')] }),
    mobMotionRule: () => ({ ruleId: '', label: '', enabled: true, trigger: 'TICK', style: 'LEAP_CHASE', priority: 0, exclusive: false, intervalTicks: 40, power: 1.0, preferredRange: 8.0, chance: 1.0, minDamageTaken: 0, maxDamageTaken: 0, minDistance: 0, maxDistance: 0, minHealth: 0, maxHealth: 0, minHealthPercent: 0, maxHealthPercent: 100, requireOnGround: null, requireLineOfSight: null, targetLookingAtMob: null, minAliveTicks: 0, maxAliveTicks: 0, whenExpr: '', condition: null }),
    motionStep: () => ({ stepId: '', kind: 'IMPULSE', durationTicks: 1, mode: 'SET', blendFactor: 0.35, forward: 0.7, right: 0.0, up: 0.35, speedMultiplier: 1.0, preferredRange: 4.0, alternateRight: false, flipIntervalTicks: 30, keepVelocityY: false, faceTarget: true, lockDirectionOnStart: false, rotateBody: false, pausePathfinding: null, suppressVanillaAttack: null, noGravity: false, safeCheck: true, stopWhenDistanceLte: 0.0, stopWhenDistanceGte: 0.0, stopOnGround: false, onConditionMet: 'NEXT', nextStepId: '', onTimeout: 'NEXT', timeoutStepId: '', transitions: [], forwardExpr: '', rightExpr: '', upExpr: '', sound: '', soundVolume: 0.8, soundPitch: 1.0, particle: '', particleCount: 6, particleColor: '', particleSize: 1.0, effectCues: [], actions: [] }),
    motionStepTransition: () => ({ whenExpr: 'dist <= 3.0', condition: null, target: 'NEXT', targetStepId: '' }),
    motionStepAction: () => ({ type: 'PIPELINE', trigger: 'ON_START', triggerTick: 0, repeatIntervalTicks: 1, whenExpr: '', hitOncePerTarget: true, chance: 1.0, anchor: 'SELF', selector: 'ARC', sortBy: 'NEAREST', range: 3.5, rangeExpr: '', radius: 4.0, radiusExpr: '', minRadius: 0.0, minRadiusExpr: '', width: 1.4, widthExpr: '', arcDegrees: 120.0, arcDegreesExpr: '', offsetForward: 0.0, offsetForwardExpr: '', offsetRight: 0.0, offsetRightExpr: '', offsetUp: 0.0, offsetUpExpr: '', maxTargets: 0, requireLineOfSight: false, aimMode: 'TARGET', telegraphShape: 'CIRCLE', damage: 0.0, damageMultiplier: 1.8, knockback: 0.7, knockbackUp: 0.25, fireTicks: 0, healAmount: 0.0, potionEffects: [], count: 1, projectileType: 'SMALL_FIREBALL', projectileSpeed: 1.1, spreadDegrees: 12.0, weaponId: '', abilityType: '', mobId: '', durationTicks: 60, swingHand: true, sound: '', soundVolume: 0.9, soundPitch: 1.0, particle: '', particleCount: 12, particleColor: '', particleSize: 1.0, effectCues: [], effects: [{ kind: 'DAMAGE', amount: 0.0, amountExpr: 'mob_atk * 1.8', forward: 0.0, right: 0.0, up: 0.0, radial: false, velocityMode: 'ADD', applyToSelf: false, effect: '', durationTicks: 60, amplifier: 0, count: 1, projectileType: 'SMALL_FIREBALL', projectileSpeed: 1.1, spreadDegrees: 12.0, aimMode: 'TARGET', mobId: '', isDecoy: false, varName: '', shape: 'RING', particle: '', particleCount: 12, particleColor: '', particleSize: 1.0, sound: '', soundVolume: 0.9, soundPitch: 1.0, abilityType: '', weaponId: '' }] }),
    motionActionEffect: () => ({ kind: 'DAMAGE', amount: 0.0, amountExpr: 'mob_atk * 1.5', forward: 0.0, right: 0.0, up: 0.0, radial: false, velocityMode: 'ADD', applyToSelf: false, effect: '', durationTicks: 60, amplifier: 0, count: 1, projectileType: 'SMALL_FIREBALL', projectileSpeed: 1.1, spreadDegrees: 12.0, aimMode: 'TARGET', mobId: '', isDecoy: false, varName: '', shape: 'RING', particle: '', particleCount: 12, particleColor: '', particleSize: 1.0, sound: '', soundVolume: 0.9, soundPitch: 1.0, abilityType: '', weaponId: '' }),
    mountedTurret: () => ({ turretId: nextId('mg', spatialArr('mountedTurrets').map(x => x.turretId)), displayName: '&6固定機関銃', areaId: '', location: defaultLocation(state.project?.spatial?.world || 'world'), assetId: '', weaponId: '', damageOverride: 0, fireIntervalTicks: 3, range: 32, maxAmmo: 0, reloadTicks: 60, overheatMax: 0, heatPerShot: 4, coolPerTick: 1, yawArcDegrees: 180, minPitch: -35, maxPitch: 45, price: 0, requiresPower: false, enabled: true, showHologram: true, onMountActions: [] }),
    npcChoice: () => defaultNpcDialogueChoice(),
    npcRule: () => defaultNpcInteractionRule(),
    roundBranch: () => defaultRoundBranch(),
    roundWave: () => ({ spawnAtTick: 40, entries: [{ mobId: mob0, count: 5, fixedSpawn: null }] }),
    waveEntry: () => ({ mobId: mob0, count: 5, fixedSpawn: null })
  };
  return (map[kind] ? map[kind]() : {});
}

