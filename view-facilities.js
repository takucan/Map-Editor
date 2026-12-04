'use strict';

// 5. Facilities (Shops, PowerSwitches, TeamMachines, UltimateMachines, LuckyChests, Leaderboards, Scripted)
// ---------------------------------------------------------------------------
function renderFacilitiesView() {
  const tab = state.subtabs.facilities || 'shops';
  const tabs = [
    ['shops', 'ショップ', spatialArr('shops').length],
    ['powerSwitches', 'パワースイッチ', spatialArr('powerSwitches').length],
    ['teamMachines', 'チームマシン', spatialArr('teamMachines').length],
    ['ultimateMachines', 'アルティメット', spatialArr('ultimateMachines').length],
    ['luckyChests', 'ラッキーチェスト', spatialArr('luckyChests').length],
    ['leaderboardHolograms', 'ランキング表示', spatialArr('leaderboardHolograms').length],
    ['scriptedInteractions', 'スイッチ / スクリプト', spatialArr('scriptedInteractions').length],
    ['terrains', '地形定義', spatialArr('terrains').length],
    ['terrainTemplates', '建築アセット', spatialArr('terrainTemplates').length],
    ['roundTerrainEvents', 'ラウンド地形イベント', spatialArr('roundTerrainEvents').length],
    ['breachZones', '侵入敗北ゾーン', spatialArr('breachZones').length],
    ['zombieObjectives', 'ゾンビ目標地点', spatialArr('zombieObjectives').length],
    ['turretAssets', 'タレットアセット', spatialArr('turretAssets').length]
  ];
  const tabsHtml = `<div class="subtabs">${tabs.map(([k, l, c]) =>
    `<button class="subtab ${tab === k ? 'active' : ''}" data-action="subtab" data-group="facilities" data-tab="${k}">${l} <span class="chip">${c}</span></button>`
  ).join('')}</div>`;

  const configs = {
    shops: { key: 'shops', idKey: 'shopId', nameKey: 'displayName', icon: '▣', desc: '武器・弾薬・防具・パーク・スキルの販売所を設定します。', render: renderShopForm },
    powerSwitches: { key: 'powerSwitches', idKey: 'switchId', nameKey: 'displayName', icon: '⚡', desc: '電源スイッチの価格・エリア・動作を設定します。', render: renderPowerSwitchForm },
    teamMachines: { key: 'teamMachines', idKey: 'machineId', nameKey: 'displayName', icon: '⚙', desc: 'チームマシンのGUI構成と各オプションを設定します。', render: renderTeamMachineForm },
    ultimateMachines: { key: 'ultimateMachines', idKey: 'machineId', nameKey: 'machineId', icon: '★', desc: '武器強化マシンの価格と電源条件を設定します。', render: renderUltimateMachineForm },
    luckyChests: { key: 'luckyChests', idKey: 'chestId', nameKey: 'displayName', icon: '◈', desc: 'ラッキーチェストの価格・抽選武器プール・移動設定を編集します。', shared: state.shared.luckyChests, sharedLabel: '共有チェストテンプレート', render: renderLuckyChestForm },
    leaderboardHolograms: { key: 'leaderboardHolograms', idKey: 'hologramId', nameKey: 'hologramId', icon: '🏆', desc: '待機ロビーに設置するランキングホログラムを設定します。', render: renderLeaderboardForm },
    scriptedInteractions: { key: 'scriptedInteractions', idKey: 'interactionId', nameKey: 'displayName', icon: '✦', desc: 'ゲーム内に設置したスイッチに、地形の開閉やイベントを結びつけます。', render: renderScriptedForm },
    terrains: { key: 'terrains', idKey: 'specId', nameKey: 'displayName', icon: '🧱', desc: '一時壁・跳ね橋・耐久バリケードなどの地形定義を管理します（スイッチから結びつけて発動）。', render: renderTerrainDefForm },
    terrainTemplates: { key: 'terrainTemplates', idKey: 'templateId', nameKey: 'displayName', icon: '❖', desc: 'スキルや地形定義から呼び出すマップ固有の建築アセット（設計図）を管理します。', render: renderTerrainTemplateForm },
    roundTerrainEvents: { key: 'roundTerrainEvents', idKey: 'eventId', nameKey: 'eventId', icon: '◷', desc: '指定ラウンド開始時に地形を自動出現させるイベントを設定します。', render: renderRoundTerrainEventForm },
    breachZones: { key: 'breachZones', idKey: 'zoneId', nameKey: 'displayName', icon: '🚨', desc: '指定した範囲にモブが合計N体進入すると敗北する防衛ラインを設定します。', render: renderBreachZoneForm },
    zombieObjectives: { key: 'zombieObjectives', idKey: 'objectiveId', nameKey: 'displayName', icon: '🎯', desc: '体力の概念を持つゾンビの攻撃目標地点（コア・拠点）を設定します。', render: renderZombieObjectiveForm },
    turretAssets: { key: 'turretAssets', idKey: 'assetId', nameKey: 'displayName', icon: '🔫', desc: 'Display/ArmorStand群から登録したタレット外観アセットと発砲ポイントを管理します。', render: renderTurretAssetForm }
  };
  const cfg = configs[tab] || configs.shops;
  let extraGuide = '';
  if (tab === 'terrainTemplates') {
    extraGuide = card(
      '💡 建築アセット（設計図）の作り方',
      '凝った形の橋・砦・バリケードなどを「設計図」として保存し、スキルや地形定義から何度でも呼び出せます',
      `<p class="muted-note">• <strong>ゲーム内エディタで作る（おすすめ）：</strong> <code>/zombies edit</code> → 総合メニュー「地形」で2点選択し、「建築を保存・選択（ストラクチャーブロック）」を左クリックすると自動保存されます。<br>• <strong>Webだけで指定する：</strong> 下の「コピー元ワールド範囲」に、建築物が置いてあるワールド座標と基準点（Anchor）を入力すると、試合中にそこから形をコピーして配置します。</p>`
    );
  }
  return renderEntityCollection({
    root: 'spatial', key: cfg.key, idKey: cfg.idKey, nameKey: cfg.nameKey, icon: cfg.icon,
    title: 'ショップ・設置物', desc: cfg.desc, prefixHtml: tabsHtml + extraGuide,
    sharedList: cfg.shared, sharedLabel: cfg.sharedLabel,
    renderForm: cfg.render
  });
}

function renderShopForm(s, i) {
  const pfx = `spatial.shops.${i}`;
  const t = (s.type || 'WEAPON').toUpperCase();
  const isUpgrade = (s.purchaseMode || 'AUTO').toUpperCase() === 'UPGRADE';
  const hasArmorTiers = contentArr('armorTiers').length > 0;
  const hasDirectArmorPieces = Object.values(s.armorPieces || {}).some(v => String(v || '').trim().length > 0);
  const showPurchaseMode = !['AMMO', 'REPAIR', 'ROLE'].includes(t);
  return `<div class="field-grid three">
    ${textInput(`${pfx}.shopId`, 'ショップID', { mono: true, tip: '一意のショップID。' })}
    ${textInput(`${pfx}.displayName`, '表示名', { tip: 'ホログラム等に表示される名前。' })}
    ${selectInput(`${pfx}.type`, 'ショップ種別', ENUMS.shopType, { tip: 'このショップで販売する商品の種類です。\n・WEAPON: 武器（銃）\n・AMMO: 弾薬\n・ARMOR: 防具\n・PERK: パーク\n・SKILL: スキル\n・REPAIR: 修理\n・ROLE: 役職変更' })}
    ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true), { tip: 'このエリアが開いている時のみ有効になります。' })}
    ${numberInput(`${pfx}.price`, '購入価格 (Gold)', { min: 0, tip: '購入に必要なGoldです。\n・0: 「防具Tier」「パーク」「スキル」側の定義価格を使用\n・1以上: ショップ側のこの価格を優先' })}
    ${showPurchaseMode ? selectInput(`${pfx}.purchaseMode`, '購入モード', ENUMS.purchaseMode, { tip: '購入時の挙動を指定します。\n・AUTO: ショップ種別ごとの標準動作（防具はTier順に強化または指定Tier販売、パークは各パーク設定に従う）\n・SINGLE: 同じショップを1回だけ購入可能\n・UPGRADE: 防具ショップで現在Tierの次の段階を順番に購入' }) : ''}
    ${checkInput(`${pfx}.enabled`, '有効状態', { text: '購入可能にする' })}
    ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要', tip: 'trueにするとパワースイッチONまで購入・表示されません。' })}
  </div>
  <div class="section-title"><div><h2>販売対象 (${esc(t)})</h2></div></div>
  <div class="field-grid three">
    ${t === 'WEAPON' ? selectInput(`${pfx}.weaponId`, '販売武器ID', weaponChoices(true), { tip: '販売する銃。ローカルまたは共有武器から選択。' }) : ''}
    ${t === 'WEAPON' ? numberInput(`${pfx}.refillPrice`, '弾薬補充価格 (Gold)', { min: 0, tip: '既に同じ銃を手持ちしている時の弾薬補充価格。' }) : ''}
    ${t === 'AMMO' ? selectInput(`${pfx}.target`, '補充対象', ENUMS.ammoTarget, { tip: '弾薬を補充する対象です。\n・HELD_WEAPON: 手に持っている武器のみ\n・ALL_WEAPONS: 所持している全武器' }) : ''}
    ${t === 'ARMOR' && !isUpgrade ? numberInput(`${pfx}.armorTier`, '販売する防具Tier番号 (0=自動で次の段階)', { min: 0, tip: '「パーク・スキル・防具」タブの「防具Tier」で設定した番号を指定します。\n・1以上: 指定したTier番号の防具を販売\n・0: 所持防具の「次の段階」を自動で順番に販売' }) : ''}
    ${t === 'ARMOR' && !isUpgrade && (s.armorTierId || state.detailMode) ? textInput(`${pfx}.armorTierId`, '防具TierID (旧互換・通常空欄)', { mono: true, placeholder: 'tier_1 / next', tip: '旧バージョン互換用のID指定（例: tier_1, next）。通常は空欄のままにして、上の「販売する防具Tier番号」を使用してください。番号が1以上指定されている場合は番号が優先されます。' }) : ''}
    ${t === 'PERK' ? selectInput(`${pfx}.perkId`, 'パークID', perkChoices(), { tip: '販売するパーク。' }) : ''}
    ${t === 'SKILL' ? selectInput(`${pfx}.skillId`, 'スキルID', skillChoices(), { tip: '販売するアクティブスキル。' }) : ''}
    ${t === 'ROLE' ? selectInput(`${pfx}.roleId`, '役職ID (空欄で一覧GUI)', [['', '-- 役職一覧GUIを開く --'], ...contentArr('roleProfiles').filter(r => r.roleId).map(r => [r.roleId, `${r.roleId}${r.displayName ? ` (${r.displayName})` : ''}`])], { tip: '空欄にすると役職一覧GUIを開くショップになります。特定の役職を指定するとその役職へ直接切り替えます。' }) : ''}
    ${t === 'REPAIR' ? selectInput(`${pfx}.target`, '修理対象', ENUMS.repairTarget, { tip: '手に持っているアイテムのみ修理するか、所持中の修理可能な全アイテムを一括修理するかを選びます。' }) : ''}
    ${t === 'REPAIR' ? numberInput(`${pfx}.repairAmount`, '回復耐久値 (0=全回復)', { min: 0, tip: '1回の修理で回復する耐久値。0 にすると最大値まで全回復します。' }) : ''}
    ${t === 'REPAIR' ? selectInput(`${pfx}.weaponId`, '対象武器ID限定 (空で全種)', [['', '-- すべての武器/近接を対象 --'], ...weaponChoices(true)], { tip: '特定の銃だけ修理できる専用作業台にしたい場合に指定します。' }) : ''}
  </div>
  ${t === 'ARMOR' && isUpgrade ? '<p class="muted-note" style="margin-top:8px">※購入モードが UPGRADE のため、防具Tier番号の指定は無視され、「パーク・スキル・防具 → 防具Tier」の順番通りに次の段階が販売されます。</p>' : ''}
  ${t === 'ARMOR' && (!hasArmorTiers || (!isUpgrade && hasDirectArmorPieces)) ? `<div class="subcard" style="margin-top:10px"><div class="subcard-head"><strong>直指定防具パーツ (armorTiers未使用時のみ有効)</strong></div>${hasArmorTiers ? '<p class="muted-note" style="margin-bottom:8px">※現在「防具Tier」定義が存在するため、この直指定パーツは実行時に無視されます（防具Tier側を使用してください）。</p>' : ''}<div class="field-grid four">
    ${textInput(`${pfx}.armorPieces.helmet`, '頭', { mono: true, datalist: 'dl-materials' })}
    ${textInput(`${pfx}.armorPieces.chestplate`, '胴', { mono: true, datalist: 'dl-materials' })}
    ${textInput(`${pfx}.armorPieces.leggings`, '脚', { mono: true, datalist: 'dl-materials' })}
    ${textInput(`${pfx}.armorPieces.boots`, '足', { mono: true, datalist: 'dl-materials' })}
  </div></div>` : t === 'ARMOR' && hasArmorTiers && !isUpgrade ? '<p class="muted-note" style="margin-top:8px">※防具の中身と価格は「パーク・スキル・防具 → 防具Tier」で定義したものが参照されます。</p>' : ''}
  ${locationEditor(`${pfx}.location`, '設置座標', s.location)}
  ${hologramFields(`${pfx}.hologram`)}
  ${accordion(`sec:shop:cond:${i}`, '購入条件・購入時ストーリーアクション (変数連動)', `
    ${renderConditionEditor(`${pfx}.condition`, s.condition, '購入条件 (変数・役職・ドア等)', '条件一致時のみ購入可能', false)}
    <div class="field-grid one" style="margin-top:8px">${textInput(`${pfx}.conditionDeniedMessage`, '条件未達メッセージ (空で既定)', { placeholder: '&cまだ購入条件を満たしていません。' })}</div>
    ${typeof renderStoryActionList === 'function' ? renderStoryActionList(`${pfx}.onPurchaseActions`, s.onPurchaseActions, '購入成功時の実行アクション') : ''}
  `, {
    compact: true,
    badge: (s.condition || (s.onPurchaseActions || []).length) ? '設定あり' : 'なし',
    badgeActive: Boolean(s.condition || (s.onPurchaseActions || []).length),
    defaultOpen: false
  })}`;
}

function renderPowerSwitchForm(sw, i) {
  const pfx = `spatial.powerSwitches.${i}`;
  return `<div class="field-grid three">
    ${textInput(`${pfx}.switchId`, 'スイッチID', { mono: true })}
    ${textInput(`${pfx}.displayName`, '表示名')}
    ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true))}
    ${numberInput(`${pfx}.price`, '起動価格 (Gold)', { min: 0 })}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '使用可能にする' })}
    ${checkInput(`${pfx}.oneTime`, '1回限り', { text: '1試合に1回のみ起動' })}
  </div>
  ${locationEditor(`${pfx}.location`, '設置座標', sw.location)}
  ${hologramFields(`${pfx}.hologram`)}
  ${accordion(`sec:power:cond:${i}`, '起動条件・電源ON時ストーリーアクション (変数連動)', `
    ${renderConditionEditor(`${pfx}.condition`, sw.condition, '起動条件 (変数・役職等)', '条件一致時のみ電源ON可能', false)}
    <div class="field-grid one" style="margin-top:8px">${textInput(`${pfx}.conditionDeniedMessage`, '条件未達メッセージ (空で既定)', { placeholder: '&cヒューズが足りません。' })}</div>
    ${typeof renderStoryActionList === 'function' ? renderStoryActionList(`${pfx}.onEnableActions`, sw.onEnableActions, '電源ON時の実行アクション') : ''}
  `, { compact: true, badge: (sw.condition || (sw.onEnableActions || []).length) ? '設定あり' : 'なし', badgeActive: Boolean(sw.condition || (sw.onEnableActions || []).length), defaultOpen: false })}`;
}

const SKILL_EFFECT_TYPE_TIP = [
  'スキル・プリセットで使える効果種別一覧（?上にマウスを乗せてスクロール可）:',
  '• HEAL: 対象プレイヤーのHPを回復（amount=自分、allyAmount=味方）。',
  '• LIGHTNING: 周囲の敵モブに落雷を落としてダメージ（amount=ダメージ）。',
  '• AOE_DAMAGE: 範囲内の敵モブにダメージ・ノックバック・炎上を与える。',
  '• EXPLOSION: 爆発演出とともに範囲内の敵モブへダメージ・ノックバック・炎上を与える（amount=0, knockback=0, fireTicks=0 で爆発パーティクル＋音のみ）。',
  '• IGNITE: 対象に火をつける（durationTicks=炎上時間tick）。',
  '• DAMAGE_OVER_TIME: 一定間隔で継続ダメージを与える（amount=1回ダメージ, durationTicks=持続時間, intervalTicks=間隔）。',
  '• KNOCKBACK: 範囲内の対象にノックバックを与える（knockback=強さ, durationTicks=持続時間[0で単発], intervalTicks=間隔）。',
  '• POTION_EFFECT: 対象へポーション効果を付与（potionType, durationTicks, amplifier）。',
  '• DASH: 向いている方向へ高速ダッシュ（amount=前進速度、allyAmount/knockback=上昇速度）。',
  '• REFILL_AMMO: 対象プレイヤーの銃弾薬を補充（amount=補充割合 0〜1、0以下で全回復）。',
  '• REVIVE_NEARBY: 範囲内のダウン中の味方を即座に蘇生（amount>0で蘇生後HP指定）。',
  '• DAMAGE_MULTIPLIER: 時限で銃ダメージを倍率強化（amount=倍率）。',
  '• DAMAGE_BONUS: 時限で銃ダメージに固定値を加算（amount=加算量）。',
  '• QUICK_FIRE: 時限で連射間隔（クールダウン）を短縮（amount=倍率、例: 0.7で速く）。',
  '• RELOAD_SPEED: 時限でリロード時間を短縮（amount=倍率、例: 0.5で半減）。',
  '• ACCURACY: 時限で銃の拡散（ブレ）を軽減（amount=倍率、例: 0.5で半分に）。',
  '• BURST_COUNT: 時限で1トリガーのバースト発射数を加算（amount=追加発射数）。',
  '• BURST_INTERVAL: 時限でバースト間隔tickを調整（amount=倍率）。',
  '• PELLET_COUNT: 時限で散弾（ペレット）数を加算（amount=追加弾数）。',
  '• PIERCE_COUNT: 時限で弾丸の貫通数を加算（amount=追加貫通数）。',
  '• RANGE_MULTIPLIER: 時限で銃の射程を倍率強化（amount=倍率）。',
  '• KNOCKBACK_MULTIPLIER: 時限でノックバック力を倍率強化（amount=倍率）。',
  '• HEADSHOT_DAMAGE_MULTIPLIER: 時限でヘッドショット倍率を強化（amount=倍率）。',
  '• GOLD_MULTIPLIER: 時限で獲得ゴールドを倍率強化（amount=倍率）。',
  '• FIRE_BULLETS: 時限で弾丸に炎上付与を追加（durationTicks, amount/fireTicks）。',
  '• FROZEN_BULLETS: 時限で弾丸に鈍足（凍結）付与を追加（amplifier, durationTicks）。',
  '• NO_AMMO_CONSUME: 時限で弾薬・マガジンを消費しなくなる。',
  '• SELF_REVIVE: 時限でダウン時に1回だけ自動蘇生して消費される。'
].join('\n');

const POWERUP_EFFECT_TYPE_TIP = [
  'パワーアップ・チームマシンで使える効果種別一覧（?上にマウスを乗せてスクロール可）:',
  '• MAX_AMMO: 対象プレイヤーの全銃の弾薬・マガジンを全回復。',
  '• INSTA_KILL: 一定時間、通常モブへの攻撃が即死になる（durationTicks）。',
  '• DOUBLE_GOLD: 一定時間、獲得ゴールドが2倍になる（durationTicks）。',
  '• CARPENTER: 全バリケードを修復し、必要に応じゴールドを付与（amount=ゴールド）。',
  '• BONUS_GOLD: 対象プレイヤーにボーナスゴールドを付与（amount=ゴールド）。',
  '• HEAL: 生存中の対象プレイヤーのHPを回復（amount=回復量）。',
  '• AOE_DAMAGE: 範囲内の敵モブにダメージ・ノックバック・炎上を与える。',
  '• NUKE: 範囲内（0で全体）の敵モブを爆発演出とともに撃破（amount>0で固定ダメージ）。',
  '• REVIVE_ALL: ダウン中の全味方を即座に蘇生する。',
  '• POTION_EFFECT: 対象へポーション効果を付与（potionType, durationTicks, amplifier）。',
  '• DAMAGE_MULTIPLIER: 時限で銃ダメージを倍率強化（amount=倍率）。',
  '• DAMAGE_BONUS: 時限で銃ダメージに固定値を加算（amount=加算量）。',
  '• QUICK_FIRE: 時限で連射間隔（クールダウン）を短縮（amount=倍率）。',
  '• RELOAD_SPEED: 時限でリロード時間を短縮（amount=倍率）。',
  '• ACCURACY: 時限で銃の拡散（ブレ）を軽減（amount=倍率）。',
  '• BURST_COUNT: 時限でバースト発射数を加算（amount=追加発射数）。',
  '• BURST_INTERVAL: 時限でバースト間隔tickを調整（amount=倍率）。',
  '• PELLET_COUNT: 時限で散弾（ペレット）数を加算（amount=追加弾数）。',
  '• PIERCE_COUNT: 時限で弾丸の貫通数を加算（amount=追加貫通数）。',
  '• RANGE_MULTIPLIER: 時限で銃の射程を倍率強化（amount=倍率）。',
  '• KNOCKBACK_MULTIPLIER: 時限でノックバック力を倍率強化（amount=倍率）。',
  '• HEADSHOT_DAMAGE_MULTIPLIER: 時限でヘッドショット倍率を強化（amount=倍率）。',
  '• GOLD_MULTIPLIER: 時限で獲得ゴールドを倍率強化（amount=倍率）。',
  '• FIRE_BULLETS: 時限で弾丸に炎上付与を追加。',
  '• FROZEN_BULLETS: 時限で弾丸に鈍足（凍結）付与を追加。',
  '• NO_AMMO_CONSUME: 時限で弾薬を消費しなくなる。',
  '• SELF_REVIVE: 時限でダウン時に1回だけ自動蘇生する。'
].join('\n');

const PERK_EFFECT_TYPE_TIP = [
  'パークで使える効果種別一覧（?上にマウスを乗せてスクロール可）:',
  '• MAX_HEALTH: 最大HPを加算（amount=増加HP量、例: 4でハート2個分）。',
  '• SPEED: 移動速度ポーション効果を常時付与（amplifier=Lv、0でLv1）。',
  '• POTION_EFFECT: 任意のポーション効果を常時付与（potionType, amplifier）。',
  '• FIRE_BULLETS: 弾丸ヒット時に敵を炎上させる（fireTicks）。',
  '• FROZEN_BULLETS: 弾丸ヒット時に敵へ鈍足（凍結）を付与（amplifier）。',
  '• QUICK_FIRE: 銃の連射クールダウンを短縮（amount=倍率、例: 0.75）。',
  '• FAST_REVIVE: 味方の蘇生にかかる時間を短縮（amount=倍率、例: 0.5で半分）。',
  '• EXTRA_WEAPON: 銃スロット4（5番目）を追加解放する。',
  '• ACCURACY: 銃の拡散（ブレ）を軽減（amount=倍率、例: 0.5で半分）。',
  '• DAMAGE_MULTIPLIER: 銃ダメージを倍率強化（amount=倍率）。',
  '• DAMAGE_BONUS: 銃ダメージに固定値を加算（amount=加算量）。',
  '• RELOAD_SPEED: リロード時間を短縮（amount=倍率、例: 0.5で半減）。',
  '• BURST_COUNT: バースト発射数を加算（amount=追加発射数）。',
  '• BURST_INTERVAL: バースト間隔tickを調整（amount=倍率）。',
  '• PELLET_COUNT: 散弾（ペレット）数を加算（amount=追加弾数）。',
  '• PIERCE_COUNT: 弾丸の貫通数を加算（amount=追加貫通数）。',
  '• RANGE_MULTIPLIER: 銃の射程を倍率強化（amount=倍率）。',
  '• KNOCKBACK_MULTIPLIER: ノックバック力を倍率強化（amount=倍率）。',
  '• HEADSHOT_DAMAGE_MULTIPLIER: ヘッドショット倍率を強化（amount=倍率）。',
  '• GOLD_MULTIPLIER: 獲得ゴールドを倍率強化（amount=倍率）。',
  '• NO_AMMO_CONSUME: 弾薬を消費しない（一定確率/常時）。',
  '• SELF_REVIVE: ダウン時に1回だけ自動蘇生して消費される。'
].join('\n');

const EFFECT_CONDITION_MODE_CHOICES = [
  ['GATE', 'GATE: 条件一致時のみ発動'],
  ['MODIFY', 'MODIFY: 条件一致時に基本効果を変化']
];

function renderEffectConditionSection(itemPath, item, includeRangeBonus = true) {
  const cond = item?.condition;
  const mode = String(item?.conditionMode || 'GATE').toUpperCase();
  const modeFields = cond ? `<div class="field-grid four" style="margin-top:8px">
    ${selectInput(`${itemPath}.conditionMode`, '条件適用モード', EFFECT_CONDITION_MODE_CHOICES)}
    ${mode === 'MODIFY' ? numberInput(`${itemPath}.conditionalAmountMultiplier`, '条件時 効果量倍率', { min: 0, step: 0.05 }) : ''}
    ${mode === 'MODIFY' ? numberInput(`${itemPath}.conditionalAmountBonus`, '条件時 効果量加算', { step: 0.5 }) : ''}
    ${mode === 'MODIFY' ? numberInput(`${itemPath}.conditionalDurationMultiplier`, '条件時 持続倍率', { min: 0, step: 0.05 }) : ''}
    ${mode === 'MODIFY' && includeRangeBonus ? numberInput(`${itemPath}.conditionalRangeBonus`, '条件時 範囲加算', { step: 0.5 }) : ''}
  </div>` : '';
  return `${modeFields}${renderConditionEditor(`${itemPath}.condition`, cond, '発動/変化条件', summarizeEffectOutcome(item))}`;
}

function renderTeamMachineForm(tm, i) {
  const pfx = `spatial.teamMachines.${i}`;
  const optRows = (tm.options || []).map((o, oi) => {
    const optType = String(o.type || '').toUpperCase();
    const isDragon = optType === 'DRAGON_WRATH';
    const optSoundOn = isSoundNotNone(o.sound);
    return `<div class="subcard">
    <div class="subcard-head"><strong>オプション #${oi + 1}: ${esc(o.displayName || o.optionId)}</strong>
      <button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.options" data-index="${oi}">×</button>
    </div>
    <div class="field-grid three">
      ${textInput(`${pfx}.options.${oi}.optionId`, 'オプションID', { mono: true })}
      ${textInput(`${pfx}.options.${oi}.displayName`, '表示名')}
      ${selectInput(`${pfx}.options.${oi}.type`, '効果タイプ', ENUMS.teamOptionType, { tip: [
        'チームマシンの購入オプション種別:',
        '• AMMO_SUPPLY: チーム全員の銃弾薬を全補充。',
        '• FULL_REVIVE: ダウン中の味方全員を蘇生。',
        '• DRAGON_WRATH: 範囲内（0で全体）の敵モブに大ダメージを与える。',
        '• CUSTOM: 固有効果を使わず、下の効果リスト・プリセットのみで自由に構成する。'
      ].join('\n') })}
      ${textInput(`${pfx}.options.${oi}.material`, 'GUIアイコン素材', { mono: true, datalist: 'dl-materials' })}
      ${numberInput(`${pfx}.options.${oi}.slot`, 'GUIスロット', { min: 0, max: 53, tip: 'インベントリGUI内の配置番号（0始まり）。重複不可。' })}
      ${numberInput(`${pfx}.options.${oi}.price`, '基本価格 (Gold)', { min: 0 })}
      ${numberInput(`${pfx}.options.${oi}.priceIncreasePerUse`, '使用毎の値上げ', { min: 0 })}
      ${numberInput(`${pfx}.options.${oi}.delayTicks`, '発動遅延', { min: 0, hint: ticks(o.delayTicks) })}
      ${numberInput(`${pfx}.options.${oi}.cooldownTicks`, 'クールダウン', { min: 0, hint: ticks(o.cooldownTicks) })}
      ${isDragon ? numberInput(`${pfx}.options.${oi}.range`, '効果範囲 (0=全体)', { min: 0, step: 0.5 }) : ''}
      ${isDragon ? numberInput(`${pfx}.options.${oi}.damage`, 'ダメージ', { min: 0, step: 1 }) : ''}
      ${arrayInput(`${pfx}.options.${oi}.presetIds`, '効果プリセットID', { mono: true, tip: 'effectPresets で定義したプリセットIDをカンマ区切りで指定します。' })}
      ${textInput(`${pfx}.options.${oi}.sound`, '発動サウンド (空で既定)', { mono: true, datalist: 'dl-sounds' })}
      ${optSoundOn ? numberInput(`${pfx}.options.${oi}.soundVolume`, '音量', { min: 0, step: 0.1 }) : ''}
      ${optSoundOn ? numberInput(`${pfx}.options.${oi}.soundPitch`, 'ピッチ', { min: 0.5, max: 2, step: 0.1 }) : ''}
    </div>
    ${textareaLinesInput(`${pfx}.options.${oi}.lore`, '説明文 (1行ずつ)', { rows: 2 })}
    ${renderSkillEffectList(`${pfx}.options.${oi}.effects`, o.effects, 'powerUpEffect')}
    ${renderEffectCuesEditor(`${pfx}.options.${oi}`, o.effectCues, '追加演出キュー')}
    ${accordion(`sec:tm:opt:${i}:${oi}:story`, '使用条件・使用時ストーリーアクション (変数連動)', `
      ${renderConditionEditor(`${pfx}.options.${oi}.condition`, o.condition, '使用条件 (変数・役職等)', '条件一致時のみ購入可能', false)}
      <div class="field-grid one" style="margin-top:8px">${textInput(`${pfx}.options.${oi}.conditionDeniedMessage`, '条件未達メッセージ (空で既定)')}</div>
      ${typeof renderStoryActionList === 'function' ? renderStoryActionList(`${pfx}.options.${oi}.onUseActions`, o.onUseActions, '使用時の実行アクション') : ''}
    `, { compact: true, badge: (o.condition || (o.onUseActions || []).length) ? '設定あり' : 'なし', badgeActive: Boolean(o.condition || (o.onUseActions || []).length), defaultOpen: false })}
  </div>`;
  }).join('');

  return `<div class="field-grid three">
    ${textInput(`${pfx}.machineId`, 'マシンID', { mono: true })}
    ${textInput(`${pfx}.displayName`, '表示名')}
    ${textInput(`${pfx}.type`, 'マシン種別', { mono: true, placeholder: 'DEFAULT' })}
    ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true))}
    ${numberInput(`${pfx}.price`, '基本価格', { min: 0 })}
    ${textInput(`${pfx}.guiTitle`, 'GUIタイトル')}
    ${numberInput(`${pfx}.guiRows`, 'GUI行数 (1-6)', { min: 1, max: 6 })}
    ${numberInput(`${pfx}.cooldownTicks`, 'マシン共通CD', { min: 0, hint: ticks(tm.cooldownTicks) })}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '使用可能にする' })}
    ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要' })}
  </div>
  <div class="section-title"><div><h2>GUIオプション (${(tm.options || []).length})</h2></div>${btn('add-nested-arr', '＋ オプション追加', 'secondary small', `data-path="${pfx}.options" data-kind="teamOption"`)}</div>
  ${optRows || '<div class="muted-row">少なくとも1つのGUIオプションが必要です。</div>'}
  ${locationEditor(`${pfx}.location`, '設置座標', tm.location)}
  ${hologramFields(`${pfx}.hologram`)}`;
}

function renderUltimateMachineForm(um, i) {
  const pfx = `spatial.ultimateMachines.${i}`;
  return `<div class="field-grid three">
    ${textInput(`${pfx}.machineId`, 'マシンID', { mono: true })}
    ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true))}
    ${numberInput(`${pfx}.price`, '強化価格 (Gold)', { min: 0 })}
    ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要' })}
  </div>
  ${locationEditor(`${pfx}.location`, '設置座標', um.location)}
  ${hologramFields(`${pfx}.hologram`)}`;
}

function renderLuckyChestForm(ch, i) {
  const pfx = `spatial.luckyChests.${i}`;
  const tmplChoices = [['', '-- マップ固有設定を使用 --'], ...(state.shared.luckyChests || []).map(c => [c.chestId, `${c.displayName || c.chestId} (${c.chestId}) [共有]`])];
  const poolRows = (ch.weaponPool || []).map((w, wi) => `<tr>
    <td><select class="control" data-path="${pfx}.weaponPool.${wi}.weaponId">${weaponChoices(true).map(([v, l]) => `<option value="${esc(v)}" ${v === w.weaponId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td>
    <td><input class="control mono inline-number" type="number" min="0.1" step="0.1" data-path="${pfx}.weaponPool.${wi}.weight" value="${esc(w.weight ?? 1)}"></td>
    <td><button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.weaponPool" data-index="${wi}">×</button></td>
  </tr>`).join('');

  return `<div class="field-grid three">
    ${textInput(`${pfx}.chestId`, 'チェストID', { mono: true })}
    ${textInput(`${pfx}.displayName`, '表示名')}
    ${selectInput(`${pfx}.globalTemplateId`, '共有テンプレート参照', tmplChoices, { tip: 'グローバル設定で作成したテンプレートを参照します。選択すると抽選中身や設定をテンプレート側から読み込み、設置座標だけをこのマップ側の設定で使用します。' })}
    ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true))}
    ${numberInput(`${pfx}.price`, '抽選価格 (Gold)', { min: 0 })}
    ${numberInput(`${pfx}.rollTicks`, '抽選演出時間', { min: 1, hint: ticks(ch.rollTicks) })}
    ${numberInput(`${pfx}.claimTicks`, '受取猶予時間', { min: 1, hint: ticks(ch.claimTicks) })}
    ${ch.moveEnabled === true ? numberInput(`${pfx}.moveAfterUses`, '移動回数目安 (0で移動なし)', { min: 0 }) : ''}
    ${selectInput(`${pfx}.slotFullPolicy`, 'スロット満杯時', ENUMS.slotFullPolicy, { tip: '銃スロットがすべて埋まっている状態で新しい銃を入手したときの動作です。\n・REPLACE_HELD: 今手に持っている銃と入れ替える\n・REPLACE_FIRST: 最初のスロットの銃と入れ替える\n・REJECT: 受け取らず拒否する' })}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '使用可能にする' })}
    ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要' })}
    ${checkInput(`${pfx}.moveEnabled`, '場所移動あり', { text: '他チェストへ移動する' })}
  </div>
  <div class="section-title"><div><h2>抽選武器プール (${(ch.weaponPool || []).length})</h2></div>${btn('add-nested-arr', '＋ 武器追加', 'secondary small', `data-path="${pfx}.weaponPool" data-kind="chestWeapon"`)}</div>
  <div class="table-wrap"><table><thead><tr><th>武器</th><th>重み (確率比率)</th><th></th></tr></thead><tbody>${poolRows || '<tr><td colspan="3" class="muted-row">武器を1つ以上追加してください。</td></tr>'}</tbody></table></div>
  ${locationEditor(`${pfx}.location`, '設置座標', ch.location)}
  ${hologramFields(`${pfx}.hologram`)}
  ${accordion(`sec:chest:cond:${i}`, '使用条件・抽選時ストーリーアクション (変数連動)', `
    ${renderConditionEditor(`${pfx}.condition`, ch.condition, '使用条件 (変数・役職等)', '条件一致時のみ抽選可能', false)}
    <div class="field-grid one" style="margin-top:8px">${textInput(`${pfx}.conditionDeniedMessage`, '条件未達メッセージ (空で既定)')}</div>
    ${typeof renderStoryActionList === 'function' ? renderStoryActionList(`${pfx}.onRollActions`, ch.onRollActions, '抽選開始時の実行アクション') : ''}
  `, { compact: true, badge: (ch.condition || (ch.onRollActions || []).length) ? '設定あり' : 'なし', badgeActive: Boolean(ch.condition || (ch.onRollActions || []).length), defaultOpen: false })}`;
}

function renderLeaderboardForm(lb, i) {
  const pfx = `spatial.leaderboardHolograms.${i}`;
  return `<div class="field-grid three">
    ${textInput(`${pfx}.hologramId`, 'ホログラムID', { mono: true })}
    ${selectInput(`${pfx}.metric`, '集計指標', ENUMS.lbMetric, { tip: [
      'ランキングに集計・表示する指標（スクロール可）:',
      '• wins: 勝利（クリア）回数',
      '• losses: 敗北回数',
      '• rounds: 累計クリアラウンド数',
      '• kills: 累計モブ撃破数',
      '• knocks: 累計ダウン回数',
      '• deaths: 累計死亡回数',
      '• shots_fired: 累計発射数',
      '• hits: 累計命中数',
      '• headshots: 累計ヘッドショット数',
      '• players_revived: 味方を蘇生した回数',
      '• revives_received: 味方に蘇生された回数',
      '• highest_round: 最高到達ラウンド',
      '• fastest_win: 最速クリアタイム',
      '• fastest_round_10: ラウンド10到達最速タイム',
      '• fastest_round_20: ラウンド20到達最速タイム'
    ].join('\n') })}
    ${textInput(`${pfx}.difficultyId`, '難易度フィルタ (空/*で全難易度)', { mono: true })}
    ${selectInput(`${pfx}.period`, '初期表示期間', ENUMS.lbPeriod, { tip: '• lifetime: 全期間\n• monthly: 今月\n• weekly: 今週\n• daily: 今日' })}
    ${selectInput(`${pfx}.clickAction`, 'クリック動作', ENUMS.lbClickAction, { tip: 'ホログラムを右クリックしたときの切替動作:\n• period: 集計期間（全期間/月間/週間/日間）を切り替え\n• difficulty: 難易度フィルタを切り替え' })}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '表示する' })}
  </div>
  ${locationEditor(`${pfx}.location`, '設置座標', lb.location)}
  ${hologramFields(`${pfx}.hologram`)}`;
}

function renderScriptedActionsList(actions, prefix, listKey) {
  const rows = (actions || []).map((a, ai) => {
    const t = (a.type || 'MESSAGE').toUpperCase();
    return `<div class="subcard">
      <div class="subcard-head"><strong>アクション #${ai + 1}: ${esc(t)}</strong>
        <button class="tiny-button danger" data-action="del-nested-arr" data-path="${prefix}.${listKey}" data-index="${ai}">×</button>
      </div>
      <div class="field-grid three">
        ${selectInput(`${prefix}.${listKey}.${ai}.type`, 'アクション種別', ENUMS.scriptedActionType, { tip: [
          'スクリプト発動時に実行するアクション:',
          '• MESSAGE: チャットメッセージを送信',
          '• GOLD: 固定額のゴールドを増減（負数で減少）',
          '• RANDOM_GOLD: 指定範囲のランダムゴールドを付与',
          '• POTION: ポーション効果を付与',
          '• TELEPORT: 指定座標へテレポート',
          '• SOUND: 効果音を再生',
          '• TITLE: 画面中央にタイトル・サブタイトルを表示',
          '• TERRAIN_PLACE: 地形（壁・橋・アセット）を設置',
          '• TERRAIN_TOGGLE: 押すたびに設置/撤去を切替（跳ね橋に最適）',
          '• TERRAIN_REVERT: 指定IDの地形を強制撤去'
        ].join('\n') })}
        ${numberInput(`${prefix}.${listKey}.${ai}.delayTicks`, '遅延時間', { min: 0, hint: ticks(a.delayTicks) })}
        ${t === 'MESSAGE' ? textInput(`${prefix}.${listKey}.${ai}.message`, 'メッセージ', { span: 2 }) : ''}
        ${t === 'GOLD' ? numberInput(`${prefix}.${listKey}.${ai}.amount`, 'Gold変化量', {}) : ''}
        ${t === 'RANDOM_GOLD' ? numberInput(`${prefix}.${listKey}.${ai}.minAmount`, '最小Gold', { min: 0 }) : ''}
        ${t === 'RANDOM_GOLD' ? numberInput(`${prefix}.${listKey}.${ai}.maxAmount`, '最大Gold', { min: 0 }) : ''}
        ${t === 'POTION' ? textInput(`${prefix}.${listKey}.${ai}.effect`, 'ポーション', { mono: true, datalist: 'dl-potions' }) : ''}
        ${t === 'POTION' ? numberInput(`${prefix}.${listKey}.${ai}.durationTicks`, '持続tick', { min: 1 }) : ''}
        ${t === 'POTION' ? numberInput(`${prefix}.${listKey}.${ai}.amplifier`, 'レベル (0=Lv1)', { min: 0 }) : ''}
        ${t === 'SOUND' ? textInput(`${prefix}.${listKey}.${ai}.sound`, 'サウンド', { mono: true, datalist: 'dl-sounds' }) : ''}
        ${t === 'TITLE' ? textInput(`${prefix}.${listKey}.${ai}.title`, 'タイトル') : ''}
        ${t === 'TITLE' ? textInput(`${prefix}.${listKey}.${ai}.subtitle`, 'サブタイトル') : ''}
        ${['SET_VAR', 'ADD_VAR', 'SUB_VAR', 'TOGGLE_VAR'].includes(t) ? textInput(`${prefix}.${listKey}.${ai}.variableKey`, '対象変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'flag_switch / count' }) : ''}
        ${t === 'SET_VAR' ? textInput(`${prefix}.${listKey}.${ai}.variableValue`, '代入する値', { placeholder: '1 / true / route_a' }) : ''}
        ${t === 'ADD_VAR' || t === 'SUB_VAR' ? numberInput(`${prefix}.${listKey}.${ai}.amount`, t === 'ADD_VAR' ? '加算値' : '減算値', { step: 1 }) : ''}
        ${['SET_VAR', 'ADD_VAR', 'SUB_VAR', 'TOGGLE_VAR'].includes(t) ? selectInput(`${prefix}.${listKey}.${ai}.variableScope`, 'スコープ (空で既定)', [['', '-- 既定 --'], ['ARENA', 'ARENA (チーム共通)'], ['PLAYER', 'PLAYER (個人別)']]) : ''}
      </div>
      ${t === 'TELEPORT' ? locationEditor(`${prefix}.${listKey}.${ai}.destination`, 'テレポート先座標', a.destination) : ''}
      ${['TERRAIN_PLACE', 'TERRAIN_TOGGLE', 'TERRAIN_REVERT', 'TERRAIN_ACTIVATE'].includes(t) ? (() => {
        const terrainChoices = [['', '-- 直接設定 (カスタム) --'], ...spatialArr('terrains').map(tr => [tr.specId, `${tr.specId}${tr.displayName ? ` (${tr.displayName})` : ''}`])];
        const linkedId = String(a.terrainId || '').trim();
        const linkedObj = linkedId ? spatialArr('terrains').find(tr => tr.specId === linkedId) : null;
        return `<div class="field-grid two" style="margin-top:8px">
          ${selectInput(`${prefix}.${listKey}.${ai}.terrainId`, '結びつける地形 (terrainId)', terrainChoices, { tip: '「地形定義」タブ（またはゲーム内エディタの地形スコープ）で登録した地形を選びます。複数のスイッチから同じ地形を操作できます。' })}
        </div>` + (linkedId
          ? `<div class="muted-row">✓ 登録済み地形 <strong>${esc(linkedObj?.displayName || linkedId)}</strong> (<code>${esc(linkedId)}</code>) に結び付け中（範囲やブロック等の設定は「地形定義」タブで編集します）</div>`
          : renderTerrainSpecEditor(`${prefix}.${listKey}.${ai}.terrain`, a.terrain || defaultTerrainSpecObj()));
      })() : ''}
    </div>`;
  }).join('');
  return `<div class="section-title"><div><h2>${listKey === 'actions' ? '通常/正解アクション' : '不正解アクション'} (${(actions || []).length})</h2></div>${btn('add-nested-arr', '＋ アクション追加', 'secondary small', `data-path="${prefix}.${listKey}" data-kind="scriptedAction"`)}</div>
  ${rows || '<div class="muted-row">アクションなし。</div>'}`;
}

function renderScriptedForm(sc, i) {
  const pfx = `spatial.scriptedInteractions.${i}`;
  const wrongCount = (sc.wrongActions || []).length;
  return `<div class="field-grid four">
    ${textInput(`${pfx}.interactionId`, 'スクリプトID', { mono: true })}
    ${textInput(`${pfx}.displayName`, '表示名 (任意)', { tip: 'ホログラム等に使う名前です。' })}
    ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true))}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '有効化する' })}
    ${numberInput(`${pfx}.price`, '必要ゴールド (0=無料)', { min: 0, tip: '有料スイッチ・跳ね橋・有料バリケードにする場合は価格を設定します。' })}
    ${checkInput(`${pfx}.requiresPower`, '電源必須', { text: '電源ONが必要' })}
    ${numberInput(`${pfx}.cooldownTicks`, 'クールダウン (tick)', { min: 0, hint: ticks(sc.cooldownTicks) })}
    ${numberInput(`${pfx}.interactionRange`, '反応距離', { min: 0.5, step: 0.5 })}
    ${selectInput(`${pfx}.oneTimeScope`, '1回制限スコープ', ENUMS.oneTimeScope, { tip: '実行回数の制限範囲:\n• NONE: 制限なし（何度でも実行可能・トグルスイッチ向け）\n• ARENA: 1ゲーム中に誰かが1回実行すると終了\n• PLAYER: 各プレイヤーにつき1回まで実行可能' })}
    ${textInput(`${pfx}.randomGroup`, 'ランダムグループID (任意)', { mono: true, tip: '複数の選択肢をランダムに切り替えたいときに同じグループIDを入力します。' })}
    ${checkInput(`${pfx}.showHologram`, 'ホログラム表示', { text: 'スイッチ位置に案内表示' })}
    ${sc.showHologram === true ? textInput(`${pfx}.hologramTitle`, 'ホログラムタイトル (任意)') : ''}
  </div>
  ${locationEditor(`${pfx}.location`, '反応座標', sc.location)}
  ${accordion(`sec:scripted:cond:${i}`, '発動条件 (変数・役職・ドア等)', `
    ${renderConditionEditor(`${pfx}.condition`, sc.condition, 'スイッチ発動条件', '条件一致時のみ起動可能', false)}
    <div class="field-grid one" style="margin-top:8px">${textInput(`${pfx}.conditionDeniedMessage`, '条件未達メッセージ (空で既定)', { placeholder: '&cこのスイッチはまだ作動しません。' })}</div>
  `, { compact: true, badge: sc.condition ? '条件あり' : 'なし', badgeActive: Boolean(sc.condition), defaultOpen: Boolean(sc.condition) })}
  ${renderScriptedActionsList(sc.actions, pfx, 'actions')}
  ${accordion(`sec:scripted:wrong:${i}`, '不正解アクション', renderScriptedActionsList(sc.wrongActions, pfx, 'wrongActions'), {
    compact: true,
    badge: wrongCount ? `${wrongCount}件` : 'なし',
    badgeActive: wrongCount > 0,
    defaultOpen: wrongCount > 0
  })}`;
}

function renderTerrainCueHooksEditor(pfx, cues = {}, options = {}) {
  const primaryHooks = [
    ['onActivate', '発動時 (onActivate) — 設置・発動の瞬間に1回再生'],
    ['onBlockRevert', '消滅・復元時 (onBlockRevert) — 時間切れ等で元に戻る際に再生'],
    ['onDestroy', '破壊時 (onDestroy) — 耐久値が0になって壊れた瞬間に再生']
  ];
  const advancedHooks = [
    ['onStage', '段階ごと (onStage) — 段階ビルドが1ステップ進むごとに再生'],
    ['onBlockPlace', '1ブロック設置ごと (onBlockPlace) — ブロックが置かれた座標で再生'],
    ['onActiveLoop', '維持中ループ (onActiveLoop) — 設置されている間、継続パーティクル/音を再生'],
    ['onExpireWarning', '消滅予兆 (onExpireWarning) — 時間切れ直前に警告音を再生'],
    ['onDamage', '被弾時 (onDamage) — 耐久ありの壁がゾンビに殴られた時に再生']
  ];
  const renderHookList = list => list.map(([k, label]) => {
    const items = cues[k] || [];
    const count = items.length;
    return accordion(
      `tcue:${pfx}:${k}`,
      esc(label),
      renderEffectCuesEditor(pfx, items, label, null, k),
      { compact: true, badge: count ? `${count}件` : 'なし', badgeActive: count > 0, defaultOpen: count > 0 }
    );
  }).join('');
  const advCount = advancedHooks.reduce((sum, [k]) => sum + ((cues[k] || []).length), 0);
  const throttleHtml = segment(
    `演出スロットリング・進行ピッチ設定 ${helpTip('大量のブロックを同時に置いたときの音割れ・負荷防止や、段階ビルドで音程を上げる設定です。')}`,
    `<div class="field-grid three">
      ${numberInput(`${pfx}.options.maxSoundsPerTick`, '1tick最大サウンド数 (0=無制限)', { min: 0, tip: '同時に何十ブロックも置いたとき、1tickあたりに鳴らす音の最大数です。3〜5程度にすると音割れを防げます。' })}
      ${numberInput(`${pfx}.options.maxParticlesPerTick`, '1tick最大パーティクル数 (0=無制限)', { min: 0, tip: '1tickあたりに出すパーティクルの最大数です。重くなりすぎないよう32前後を推奨します。' })}
      ${numberInput(`${pfx}.options.progressPitchStart`, '進行度ピッチ開始 (0=無効)', { min: 0, max: 2, step: 0.05, tip: '段階ビルドの最初(0%)のサウンド音程(例: 0.8)。開始・終了の両方を0より大きくすると音程が徐々に変化します。' })}
      ${numberInput(`${pfx}.options.progressPitchEnd`, '進行度ピッチ終了 (0=無効)', { min: 0, max: 2, step: 0.05, tip: '段階ビルドの完了時(100%)のサウンド音程(例: 1.5)。橋が架かりきる演出に最適です。' })}
      ${checkInput(`${pfx}.options.emitPlacedBlockBreakParticle`, '設置時ブロック破片パーティクル', { text: '置いたブロックの破片を表示', tip: 'ONにすると、指定パーティクルとは別に、設置したブロック自身の破片(BLOCK)パーティクルが出ます。' })}
      ${checkInput(`${pfx}.options.emitDestroyedBlockBreakParticle`, '破壊時ブロック破片パーティクル', { text: '壊れたブロックの破片を表示', default: true, tip: 'ONにすると、ゾンビに破壊されたときにそのブロックの破片が飛び散ります。' })}
    </div>`
  );
  return renderHookList(primaryHooks) + accordion(
    `tcue:adv:${pfx}`,
    '詳細演出フック・スロットリング (上級)',
    renderHookList(advancedHooks) + throttleHtml,
    { compact: true, badge: advCount ? `${advCount}件` : '標準', badgeActive: advCount > 0, defaultOpen: false }
  );
}

function renderTerrainPaletteEditor(listPath, palette = []) {
  const rows = (palette || []).map((entry, idx) => `<div class="subcard">
    <div class="subcard-head"><strong>パレット #${idx + 1}: ${esc(entry.material || 'STONE')}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${listPath}" data-index="${idx}">×</button></div>
    <div class="field-grid three">
      ${textInput(`${listPath}.${idx}.material`, 'ブロックの種類 (Material)', { mono: true, datalist: 'dl-materials', tip: '設置するブロック名（例: OAK_PLANKS, STONE_BRICKS, IRON_BARS）。' })}
      ${textInput(`${listPath}.${idx}.blockData`, '詳細向き等 BlockData (任意)', { mono: true, tip: '階段の向きやハーフブロックの上下などを指定したい場合のみ入力します（通常は空でOK）。' })}
      ${numberInput(`${listPath}.${idx}.weight`, '出現比率 (重み)', { min: 1, tip: '複数登録したときの選ばれやすさ。例: 石=3, 苔石=1 なら75%が石、25%が苔石になります。' })}
    </div>
  </div>`).join('');
  return `<div class="section-title"><div><h2>ブロックパレット (${(palette || []).length}) ${helpTip('配置するブロックの種類と混ぜ方のレシピです。1つだけ登録すれば単一ブロックになり、複数登録すると重み比率でランダムに混ざります。')}</h2></div>${btn('add-nested-arr', '＋ ブロック種類を追加', 'secondary small', `data-path="${listPath}" data-kind="terrainPalette"`)}</div>${rows || '<div class="muted-row">パレット未設定（デフォルトの STONE_BRICKS が使われます）。</div>'}`;
}

function renderTerrainDefForm(spec, i) {
  const pfx = `spatial.terrains.${i}`;
  return `<div class="field-grid two">
    ${textInput(`${pfx}.specId`, '地形ID (specId)', { mono: true, tip: 'スイッチの「結びつける地形」から選ぶときの識別ID（例: bridge_1, wall_1）。' })}
    ${textInput(`${pfx}.displayName`, '表示名', { tip: 'エディタ上で分かりやすく表示するための名前です。' })}
  </div>
  ${renderTerrainSpecEditor(pfx, spec)}`;
}

function renderTerrainTemplateForm(tpl, i) {
  const pfx = `spatial.terrainTemplates.${i}`;
  const blocks = tpl.blocks || [];
  return `<div class="field-grid two">
    ${textInput(`${pfx}.templateId`, 'アセットID (templateId)', { mono: true, tip: '地形ギミックの TEMPLATE 設定から参照する識別ID（例: wooden_bridge, mini_wall）。' })}
    ${textInput(`${pfx}.displayName`, '表示名', { tip: 'エディタ上で分かりやすく表示するための名前です。' })}
  </div>
  <div class="subcard">
    <div class="subcard-head"><strong>基準点 (Anchor) ${helpTip('このアセットを「どこを中心（足元）にして設置するか」の基準座標です。ゲーム内エディタでは登録時のプレイヤー位置になります。')}</strong></div>
    <div class="field-grid four">
      ${textInput(`${pfx}.anchor.world`, 'ワールド (空でマップ既定)', { mono: true })}
      ${numberInput(`${pfx}.anchor.x`, 'Anchor X', { tip: '基準点のX座標（整数）。' })}
      ${numberInput(`${pfx}.anchor.y`, 'Anchor Y', { tip: '基準点のY座標（足元の高さ）。' })}
      ${numberInput(`${pfx}.anchor.z`, 'Anchor Z', { tip: '基準点のZ座標（整数）。' })}
    </div>
  </div>
  ${regionEditor(`${pfx}.sourceRegion`, 'コピー元ワールド範囲 (任意・ゲーム内未登録時用)', tpl.sourceRegion || { world: state.project?.spatial?.world || 'world', min: { world: '', x: 0, y: 64, z: 0 }, max: { world: '', x: 2, y: 66, z: 2 } })}
  <div class="muted-row">保存済みブロック数: <strong>${blocks.length}</strong> ブロック（ゲーム内エディタ「選択範囲をアセット登録」で保存済みなら、上のコピー元範囲は空でも動作します）</div>`;
}

function defaultTerrainSpecObj(world = state.project?.spatial?.world || 'world') {
  return {
    specId: '',
    sourceType: 'BOX',
    box: { region: { world, min: { world, x: -1, y: 0, z: -1 }, max: { world, x: 1, y: 2, z: 1 } }, palette: [{ material: 'OAK_PLANKS', blockData: '', weight: 1 }] },
    template: { templateId: '', origin: { world, x: 0, y: 64, z: 0 }, rotation: 'PLAYER_FACING', includeAir: false },
    buildOrder: 'INSTANT',
    stageIntervalTicks: 2,
    blocksPerStage: 4,
    placementFilter: 'AIR_ONLY',
    filterMaterials: [],
    protectInteractiveAreas: true,
    pushEntitiesUp: true,
    avoidSelfOverlap: false,
    positionRandomX: 0.0,
    positionRandomY: 0.0,
    positionRandomZ: 0.0,
    lifecycle: 'DURATION',
    durationTicks: 200,
    expireWarningTicks: 60,
    maxDurability: 100,
    damageStages: [],
    repairCost: 50,
    repairAmount: 50,
    durationRounds: 1,
    ai: { linkedGateId: '', zombieTargetable: false, zombieAttackRange: 2.0, zombieAttackDamage: 10.0, zombieAttackIntervalTicks: 20 },
    effectPresetIds: [],
    effects: { onActivate: [], onStage: [], onBlockPlace: [], onBlockRevert: [], onActiveLoop: [], onExpireWarning: [], onDamage: [], onDestroy: [] },
    effectOptions: { maxSoundsPerTick: 3, maxParticlesPerTick: 32, progressPitchStart: 0.0, progressPitchEnd: 0.0, emitPlacedBlockBreakParticle: false, emitDestroyedBlockBreakParticle: true }
  };
}

function renderTerrainSpecEditor(pfx, spec, opts = {}) {
  const tf = spec || defaultTerrainSpecObj();
  const srcType = String(tf.sourceType || 'BOX').toUpperCase() === 'TEMPLATE' ? 'TEMPLATE' : 'BOX';
  const lifeType = String(tf.lifecycle || 'DURATION').toUpperCase();
  const tplChoices = [['', '--'], ...spatialArr('terrainTemplates').map(t => [t.templateId, `${t.templateId} (${t.displayName || ''})`])];

  const presetBar = `<div class="subcard" style="padding:8px 10px;margin-bottom:8px">
    <div class="inline-actions" style="flex-wrap:wrap;gap:6px;align-items:center">
      <span style="font-size:12px;opacity:.8">クイックプリセット:</span>
      <button type="button" class="tiny-button" data-action="apply-terrain-preset" data-path="${pfx}" data-preset="temp_wall">🧱 一時的な壁 (10秒)</button>
      <button type="button" class="tiny-button" data-action="apply-terrain-preset" data-path="${pfx}" data-preset="bridge">🌉 跳ね橋 (トグル)</button>
      <button type="button" class="tiny-button" data-action="apply-terrain-preset" data-preset="barricade" data-path="${pfx}">🛡 耐久バリケード</button>
      <button type="button" class="tiny-button" data-action="apply-terrain-preset" data-path="${pfx}" data-preset="asset">❖ 建築アセット設置</button>
    </div>
  </div>`;

  const boxHtml = srcType === 'BOX' ? `<div class="subcard">
    <div class="subcard-head"><strong>範囲ブロック設定 (BOX) ${helpTip('指定した四角い範囲（min〜max）を、下のブロックパレットで埋め尽くします。通路を塞ぐ壁や平らな橋・足場に最適です。')}</strong></div>
    ${regionEditor(`${pfx}.box.region`, opts.forSkill ? '生成サイズ・範囲 (スキル時は相対サイズとして使用)' : '対象範囲 (BlockRegion)', tf.box?.region, '壁や橋を生成する範囲です。スキルから視線先に出す場合は -1〜1 のような相対サイズとして扱われます。')}
    ${renderTerrainPaletteEditor(`${pfx}.box.palette`, tf.box?.palette)}
  </div>` : '';

  const tplHtml = srcType === 'TEMPLATE' ? `<div class="subcard">
    <div class="subcard-head"><strong>建築アセット設定 (TEMPLATE) ${helpTip('「建築アセット」タブに保存した凝った建築（橋・やぐら・バリケード等）を呼び出して配置します。')}</strong></div>
    <div class="field-grid three">
      ${selectInput(`${pfx}.template.templateId`, '使用するアセットID', tplChoices, { tip: '「地形アセット」タブで作成したテンプレートを選択します。' })}
      ${selectInput(`${pfx}.template.rotation`, '回転モード', ENUMS.terrainTemplateRotation, { tip: 'NONE=そのまま / CW_90・180・270=時計回りに回転 / PLAYER_FACING=発動したプレイヤーの向きに自動で合わせる。' })}
      ${checkInput(`${pfx}.template.includeAir`, '空気も含める', { text: 'AIRブロックで上書きする', tip: 'ONにするとアセット内の「空気」部分も元のブロックを消して上書きします。通常はOFFでOKです。' })}
    </div>
    ${opts.forSkill ? '' : `<div class="field-grid four">
      ${textInput(`${pfx}.template.origin.world`, '配置原点ワールド', { mono: true })}
      ${numberInput(`${pfx}.template.origin.x`, '配置原点 X', {})}
      ${numberInput(`${pfx}.template.origin.y`, '配置原点 Y', {})}
      ${numberInput(`${pfx}.template.origin.z`, '配置原点 Z', {})}
    </div>`}
  </div>` : '';

  const damageStagesHtml = lifeType === 'DURABILITY' ? (() => {
    const stages = tf.damageStages || [];
    const rows = stages.map((st, si) => `<div class="subcard">
      <div class="subcard-head"><strong>損傷段階 #${si + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.damageStages" data-index="${si}">×</button></div>
      <div class="field-grid three">
        ${numberInput(`${pfx}.damageStages.${si}.maxHealthRatio`, '発動HP割合以下 (0.0-1.0)', { min: 0, max: 1, step: 0.05 })}
        ${textInput(`${pfx}.damageStages.${si}.material`, '変化後マテリアル', { mono: true, datalist: 'dl-materials' })}
        ${textInput(`${pfx}.damageStages.${si}.blockData`, 'BlockData (任意)', { mono: true })}
      </div>
    </div>`).join('');
    return `<div class="section-title"><div><h2>損傷見た目段階 (${stages.length})</h2></div>${btn('add-nested-arr', '＋ 損傷段階追加', 'secondary small', `data-path="${pfx}.damageStages" data-kind="terrainDamageStage"`)}</div>${rows}`;
  })() : '';

  const buildOrder = String(tf.buildOrder || 'INSTANT').toUpperCase();
  const isInstantBuild = buildOrder === 'INSTANT';
  const placementFilter = String(tf.placementFilter || 'AIR_ONLY').toUpperCase();
  const needsFilterMaterials = ['WHITELIST', 'BLACKLIST'].includes(placementFilter);
  const totalTerrainCues = Object.values(tf.effects || {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
  const presetCount = (tf.effectPresetIds || []).length;

  const basicBody = `
    <div class="field-grid four">
      ${selectInput(`${pfx}.sourceType`, '配置タイプ', ENUMS.terrainSourceType, { tip: '• 範囲ブロック (BOX): 四角い範囲をブロックで埋める\n• 建築アセット (TEMPLATE): ワールドから保存した建築を置く' })}
      ${selectInput(`${pfx}.lifecycle`, '消え方 (ライフサイクル)', ENUMS.terrainLifecycleType)}
      ${lifeType === 'DURATION' ? numberInput(`${pfx}.durationTicks`, '持続時間 (tick)', { min: 1, hint: ticks(tf.durationTicks) }) : ''}
      ${lifeType === 'ROUND_COUNT' ? numberInput(`${pfx}.durationRounds`, '持続ラウンド数', { min: 1 }) : ''}
      ${lifeType === 'DURABILITY' ? numberInput(`${pfx}.maxDurability`, '最大耐久値 (HP)', { min: 1 }) : ''}
      ${lifeType === 'DURABILITY' ? numberInput(`${pfx}.repairCost`, '修復コスト (Gold)', { min: 0 }) : ''}
      ${lifeType === 'DURABILITY' ? numberInput(`${pfx}.repairAmount`, '修復量 (HP)', { min: 0 }) : ''}
      ${lifeType === 'DURABILITY' ? checkInput(`${pfx}.ai.zombieTargetable`, 'ゾンビの攻撃対象', { text: '耐久壁をゾンビが破壊' }) : ''}
      ${lifeType === 'DURABILITY' && tf.ai?.zombieTargetable ? numberInput(`${pfx}.ai.zombieAttackRange`, 'ゾンビ攻撃距離', { min: 0.5, step: 0.5 }) : ''}
      ${lifeType === 'DURABILITY' && tf.ai?.zombieTargetable ? numberInput(`${pfx}.ai.zombieAttackDamage`, 'ゾンビ攻撃ダメージ', { min: 1 }) : ''}
      ${lifeType === 'DURABILITY' && tf.ai?.zombieTargetable ? numberInput(`${pfx}.ai.zombieAttackIntervalTicks`, 'ゾンビ攻撃間隔 (tick)', { min: 1 }) : ''}
    </div>
    ${boxHtml}${tplHtml}${damageStagesHtml}`;

  const advBadges = [];
  if (!isInstantBuild) advBadges.push(buildOrder);
  if (tf.specId) advBadges.push(`ID:${tf.specId}`);
  if (placementFilter !== 'AIR_ONLY') advBadges.push(placementFilter);

  const advancedBody = `
    <div class="field-grid four">
      ${textInput(`${pfx}.specId`, '識別キー (任意)', { mono: true, tip: '空欄で自動割り当て。別のアクションから TERRAIN_REVERT で撤去したい場合だけ同じキーを指定します。' })}
      ${selectInput(`${pfx}.buildOrder`, '段階ビルド順序', ENUMS.terrainBuildOrder, { tip: '• INSTANT: 一瞬で全設置\n• BOTTOM_UP: 下からせり上がる\n• DIRECTIONAL: 順に伸びる（橋に最適）\n• RANDOM_ORDER: ランダム順' })}
      ${!isInstantBuild ? numberInput(`${pfx}.stageIntervalTicks`, '段階間隔 (tick)', { min: 1 }) : ''}
      ${!isInstantBuild ? numberInput(`${pfx}.blocksPerStage`, '1段階あたりブロック数', { min: 1 }) : ''}
      ${lifeType === 'DURATION' ? numberInput(`${pfx}.expireWarningTicks`, '消滅予兆 (残りtick)', { min: 0, hint: ticks(tf.expireWarningTicks) }) : ''}
      ${selectInput(`${pfx}.placementFilter`, '置換フィルタ', ENUMS.terrainPlacementFilter, { tip: 'AIR_ONLY推奨（既存のマップ建築を壊さないための安全ルール）。' })}
      ${needsFilterMaterials ? arrayInput(`${pfx}.filterMaterials`, 'フィルタ対象マテリアル', { mono: true }) : ''}
      ${checkInput(`${pfx}.protectInteractiveAreas`, '重要座標を保護', { text: 'ドア/スポーン上書き防止', default: true })}
      ${checkInput(`${pfx}.pushEntitiesUp`, 'エンティティ押し出し', { text: '埋まり防止で上へ移動', default: true })}
      ${checkInput(`${pfx}.avoidSelfOverlap`, '自分に被らない (AIR以外)', { text: '自分の体と重なる固体ブロックを除外', tip: 'ONにすると、設置するブロックのうちプレイヤー自身の体（足元〜頭）に重なる固体ブロックをスキップします。' })}
      ${numberInput(`${pfx}.positionRandomX`, '位置揺らぎ幅 (±X)', { min: 0, step: 0.5, tip: '設置基準のX座標に ±このブロック数 のランダム揺れ幅を加えます（0で固定）。' })}
      ${numberInput(`${pfx}.positionRandomY`, '位置揺らぎ幅 (±Y)', { min: 0, step: 0.5, tip: '設置基準のY座標（高さ）に ±このブロック数 のランダム揺れ幅を加えます（0で固定）。' })}
      ${numberInput(`${pfx}.positionRandomZ`, '位置揺らぎ幅 (±Z)', { min: 0, step: 0.5, tip: '設置基準のZ座標に ±このブロック数 のランダム揺れ幅を加えます（0で固定）。' })}
    </div>`;

  const fxBody = `
    <div class="field-grid two">
      ${arrayInput(`${pfx}.effectPresetIds`, '地形演出プリセットID (カンマ区切り)', { mono: true })}
    </div>
    ${renderTerrainCueHooksEditor(`${pfx}.effects`, tf.effects, tf.effectOptions).replaceAll(`${pfx}.effects.options.`, `${pfx}.effectOptions.`)}`;

  return `
    ${presetBar}
    ${accordion(`tspec:basic:${pfx}`, `基本設定（何を・どう消すか） ${helpTip('配置タイプ・範囲/アセット・消え方を設定します。')}`, basicBody, { compact: true, badge: `${srcType} / ${lifeType}`, badgeActive: true, defaultOpen: true })}
    ${accordion(`tspec:adv:${pfx}`, `詳細ルール・段階ビルド ${helpTip('段階ビルド、置換フィルタ、位置揺らぎなどの詳細オプションです（AIの壁迂回・橋開閉は自動で連動します）。')}`, advancedBody, { compact: true, badge: advBadges.length ? advBadges.join('・') : '標準', badgeActive: advBadges.length > 0, defaultOpen: false })}
    ${accordion(`tspec:fx:${pfx}`, '演出設定 (音・パーティクル)', fxBody, { compact: true, badge: (presetCount + totalTerrainCues) ? `プリセット${presetCount} / キュー${totalTerrainCues}` : '未設定', badgeActive: (presetCount + totalTerrainCues) > 0, defaultOpen: false })}`;
}

function renderWeaponTerrainTriggersEditor(listPath, triggers = []) {
  const rows = (triggers || []).map((tr, ti) => {
    const pm = String(tr.placementMode || 'HIT').toUpperCase();
    const needsDist = ['LOOK_AT', 'AROUND'].includes(pm);
    const hasCd = Number(tr.cooldownTicks || 0) > 0;
    return `<div class="subcard">
    <div class="subcard-head"><strong>射撃時地形発動 #${ti + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${listPath}" data-index="${ti}">×</button></div>
    <div class="field-grid four">
      ${checkInput(`${listPath}.${ti}.enabled`, '有効', { text: '有効化する', default: true })}
      ${numberInput(`${listPath}.${ti}.chance`, '基本確率 (0.0-1.0)', { min: 0, max: 1, step: 0.05, tip: '射撃時に発動する基本の確率です。例: 0.25 = 25%。' })}
      ${numberInput(`${listPath}.${ti}.chanceRandom`, '確率ランダム幅 (±)', { min: 0, max: 1, step: 0.05, tip: '基本確率に ±この幅 のランダム揺らぎを加えます。例: 基本0.3・幅0.1 → 20%〜40%の間で毎回変動。' })}
      ${selectInput(`${listPath}.${ti}.placementMode`, '配置基準', ENUMS.weaponTerrainPlacementMode, { tip: 'HIT=着弾地点（銃弾が当たった場所） / LOOK_AT=視線の先 / FEET=自分の足元 / AROUND=周囲ランダム / FIXED=固定座標。' })}
      ${pm === 'LOOK_AT' ? checkInput(`${listPath}.${ti}.lookAtIncludeEntities`, 'エンティティも視線判定', { text: 'Mob等にも視線を当てる' }) : ''}
      ${needsDist ? numberInput(`${listPath}.${ti}.maxDistance`, '最大距離 / 半径 (ブロック)', { min: 1, max: 32, step: 0.5, tip: 'LOOK_AT時の最大距離、またはAROUND時の半径。' }) : ''}
      ${numberInput(`${listPath}.${ti}.cooldownTicks`, '基本クールダウン (tick)', { min: 0, hint: ticks(tr.cooldownTicks), tip: '1回発動した後の待機時間（20tick = 1秒）。0で連射ごとに判定。' })}
      ${hasCd ? numberInput(`${listPath}.${ti}.cooldownRandomTicks`, 'クールダウン揺らぎ幅 (±tick)', { min: 0, tip: 'クールダウンに ±このtick数 のランダム幅を加えます。' }) : ''}
    </div>
    ${renderTerrainSpecEditor(`${listPath}.${ti}.terrain`, tr.terrain || defaultTerrainSpecObj(), { forSkill: true })}
  </div>`;
  }).join('');
  return `<div class="section-title" style="margin-top:12px"><div><h2>射撃時・ランダム地形発動 (${(triggers || []).length}) ${helpTip('銃を撃ったとき、設定した確率と揺らぎ幅で壁や足場などを生成できます。')}</h2></div>${btn('add-nested-arr', '＋ 地形発動を追加', 'secondary small', `data-path="${listPath}" data-kind="weaponTerrainTrigger"`)}</div>${rows || '<div class="muted-row">設定なし（通常の銃として動作します）。</div>'}`;
}

function renderPerkTerrainTriggersEditor(listPath, triggers = []) {
  const rows = (triggers || []).map((tr, ti) => {
    const pm = String(tr.placementMode || 'AROUND').toUpperCase();
    const needsDist = ['LOOK_AT', 'AROUND'].includes(pm);
    return `<div class="subcard">
    <div class="subcard-head"><strong>所持中ランダム地形発動 #${ti + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${listPath}" data-index="${ti}">×</button></div>
    <div class="field-grid four">
      ${checkInput(`${listPath}.${ti}.enabled`, '有効', { text: '有効化する', default: true })}
      ${numberInput(`${listPath}.${ti}.intervalTicks`, '基本発生間隔 (tick)', { min: 1, hint: ticks(tr.intervalTicks), tip: 'パーク所持中に発生する基本間隔（20tick = 1秒）。例: 200 = 10秒ごと。' })}
      ${numberInput(`${listPath}.${ti}.intervalRandomTicks`, '間隔ランダム幅 (±tick)', { min: 0, tip: '基本間隔に ±このtick数 の揺らぎを加えます。例: 基本200・幅60 → 7秒〜13秒のランダム間隔で発生。' })}
      ${numberInput(`${listPath}.${ti}.chance`, '基本確率 (0.0-1.0)', { min: 0, max: 1, step: 0.05, tip: '間隔が来たときに発動する基本確率です。1.0なら毎回発生。' })}
      ${numberInput(`${listPath}.${ti}.chanceRandom`, '確率ランダム幅 (±)', { min: 0, max: 1, step: 0.05, tip: '基本確率に ±この幅 のランダム揺らぎを加えます。' })}
      ${selectInput(`${listPath}.${ti}.placementMode`, '配置基準', ENUMS.terrainPlacementMode, { tip: 'AROUND=プレイヤー周囲のランダム位置（おすすめ） / FEET=足元 / LOOK_AT=視線の先 / FIXED=固定座標。' })}
      ${pm === 'LOOK_AT' ? checkInput(`${listPath}.${ti}.lookAtIncludeEntities`, 'エンティティも視線判定', { text: 'Mob等にも視線を当てる' }) : ''}
      ${needsDist ? numberInput(`${listPath}.${ti}.maxDistance`, '最大距離 / 半径 (ブロック)', { min: 1, max: 24, step: 0.5, tip: 'AROUND時の発生半径、またはLOOK_AT時の最大距離。' }) : ''}
    </div>
    ${renderTerrainSpecEditor(`${listPath}.${ti}.terrain`, tr.terrain || defaultTerrainSpecObj(), { forSkill: true })}
  </div>`;
  }).join('');
  return `<div class="section-title" style="margin-top:12px"><div><h2>所持中・ランダムtick地形発動 (${(triggers || []).length}) ${helpTip('このパークを持っている間、基本間隔±揺らぎ幅のランダムなタイミングで壁や障害物などを自動生成します。')}</h2></div>${btn('add-nested-arr', '＋ ランダム地形発動を追加', 'secondary small', `data-path="${listPath}" data-kind="perkTerrainTrigger"`)}</div>${rows || '<div class="muted-row">設定なし。</div>'}`;
}

function renderRoundTerrainEventForm(ev, i) {
  const pfx = `spatial.roundTerrainEvents.${i}`;
  return `<div class="field-grid four">
    ${textInput(`${pfx}.eventId`, 'イベントID', { mono: true })}
    ${selectInput(`${pfx}.areaId`, '必要エリア', areaChoices(true))}
    ${arrayInput(`${pfx}.roundNumbers`, '発動ラウンド番号 (空で毎R)', { mono: true })}
    ${numberInput(`${pfx}.chance`, '発動確率 (0.0-1.0)', { min: 0, max: 1, step: 0.05 })}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '有効化する' })}
  </div>
  ${renderTerrainSpecEditor(`${pfx}.terrain`, ev.terrain)}`;
}

function renderBreachZoneForm(z, i) {
  const pfx = `spatial.breachZones.${i}`;
  return `<div class="field-grid four">
    ${textInput(`${pfx}.zoneId`, 'ゾーンID', { mono: true })}
    ${textInput(`${pfx}.displayName`, '表示名')}
    ${selectInput(`${pfx}.areaId`, '必要エリア (空で常時)', areaChoices(true))}
    ${numberInput(`${pfx}.maxBreaches`, '敗北侵入上限 (0で敗北条件側制御)', { min: 0, tip: 'この体数以上モブが進入すると即敗北します。' })}
    ${checkInput(`${pfx}.despawnOnEnter`, '進入時消滅', { text: '進入したモブを消去する' })}
    ${checkInput(`${pfx}.showHologram`, 'ホログラム表示', { text: 'ゾーン上部に侵入数を表示' })}
    ${checkInput(`${pfx}.bossBarEnabled`, 'ボスバー表示', { text: '防衛ラインのボスバーを表示' })}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '有効化する' })}
  </div>
  ${segment('範囲座標 (bounds)', `
    <div class="field-grid four">
      ${textInput(`${pfx}.bounds.world`, 'ワールド', { mono: true })}
      ${numberInput(`${pfx}.bounds.minX`, 'minX')}
      ${numberInput(`${pfx}.bounds.minY`, 'minY')}
      ${numberInput(`${pfx}.bounds.minZ`, 'minZ')}
      ${numberInput(`${pfx}.bounds.maxX`, 'maxX')}
      ${numberInput(`${pfx}.bounds.maxY`, 'maxY')}
      ${numberInput(`${pfx}.bounds.maxZ`, 'maxZ')}
    </div>
  `)}
  <div class="field-grid one" style="margin-top:8px">
    ${arrayInput(`${pfx}.allowedMobIds`, '対象モブID (空で全モブ)', { mono: true, tip: '指定すると該当モブIDのみ侵入としてカウントします。' })}
  </div>
  ${typeof renderStoryActionList === 'function' ? accordion(`sec:breach:act:${i}`, '侵入時ストーリー・変数アクション (onBreachActions)', renderStoryActionList(`${pfx}.onBreachActions`, z.onBreachActions, 'モブ侵入時の実行アクション'), { compact: true, badge: (z.onBreachActions || []).length ? `${(z.onBreachActions || []).length}件` : 'なし', badgeActive: (z.onBreachActions || []).length > 0, defaultOpen: false }) : ''}`;
}

function renderZombieObjectiveForm(obj, i) {
  const pfx = `spatial.zombieObjectives.${i}`;
  return `<div class="field-grid four">
    ${textInput(`${pfx}.objectiveId`, '目標地点ID', { mono: true })}
    ${textInput(`${pfx}.displayName`, '表示名')}
    ${selectInput(`${pfx}.areaId`, 'エリア (任意)', areaChoices(true))}
    ${numberInput(`${pfx}.maxHealth`, '最大HP', { min: 1, step: 10 })}
    ${numberInput(`${pfx}.attackRange`, '攻撃受付距離 (ブロック)', { min: 1, step: 0.5 })}
    ${numberInput(`${pfx}.attackIntervalTicks`, '攻撃間隔 (tick)', { min: 1, hint: ticks(obj.attackIntervalTicks) })}
    ${numberInput(`${pfx}.defaultMobDamage`, '標準被ダメージ', { min: 0.5, step: 0.5, tip: 'モブ側の攻撃力が0以下の場合に使われるダメージ値。' })}
    ${textInput(`${pfx}.visualMaterial`, '見た目ブロック (NONEで非表示)', { mono: true, placeholder: 'BEACON' })}
    ${checkInput(`${pfx}.defeatOnDestroy`, '破壊で即敗北', { text: 'HPが0になったら敗北する' })}
    ${checkInput(`${pfx}.showHologram`, 'ホログラムHP表示', { text: 'HPバーのホログラムを表示' })}
    ${checkInput(`${pfx}.showBossBar`, 'ボスバーHP表示', { text: '上部ボスバーにHPを表示' })}
    ${checkInput(`${pfx}.enabled`, '有効', { text: '有効化する' })}
  </div>
  ${locationEditor(`${pfx}.location`, '目標地点の座標', obj.location)}
  ${typeof renderStoryActionList === 'function' ? accordion(`sec:obj:act:${i}`, '破壊時ストーリー・変数アクション (onDestroyActions)', renderStoryActionList(`${pfx}.onDestroyActions`, obj.onDestroyActions, '目標破壊時の実行アクション'), { compact: true, badge: (obj.onDestroyActions || []).length ? `${(obj.onDestroyActions || []).length}件` : 'なし', badgeActive: (obj.onDestroyActions || []).length > 0, defaultOpen: false }) : ''}`;
}

function renderTurretAssetForm(asset, i) {
  const pfx = `spatial.turretAssets.${i}`;
  const count = (asset.entities || []).length;
  return `<div class="callout" style="margin-bottom:10px">
    <strong>ゲーム内エディタでの登録手順:</strong><br>
    1. <code>/zombies editor</code> の総合メニューから「タレットアセット」を開く<br>
    2. 任意で範囲選択の斧で Display系 / ArmorStand 群を囲み（未選択時は周囲5m）、基準点に立ってスロット1「基準点＆エンティティ登録」を左クリック（右クリックでアセット一覧GUI）<br>
    3. 発砲ポイントの位置へ移動してスロット2「発砲ポイント設定」を左クリック（右クリックで追加銃口）<br>
    4. スロット3「プレビュー確認」で見た目と発砲ポイントを確認！
  </div>
  <div class="field-grid two">
    ${textInput(`${pfx}.assetId`, 'アセットID', { mono: true })}
    ${textInput(`${pfx}.displayName`, '表示名')}
  </div>
  ${segment('発砲ポイント (基準点からの相対オフセット)', `
    <div class="field-grid three">
      ${numberInput(`${pfx}.firePoint.x`, 'ローカル X (右/左)', { step: 0.05 })}
      ${numberInput(`${pfx}.firePoint.y`, 'ローカル Y (高さ)', { step: 0.05 })}
      ${numberInput(`${pfx}.firePoint.z`, 'ローカル Z (正面方向)', { step: 0.05 })}
    </div>
  `)}
  <p class="muted-note" style="margin-top:8px">登録済み構成エンティティ数: <strong>${count}体</strong> / 追加発砲ポイント: <strong>${(asset.extraFirePoints || []).length}個</strong></p>`;
}

// ---------------------------------------------------------------------------
