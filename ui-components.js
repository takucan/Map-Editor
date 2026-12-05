'use strict';

// Reusable UI Field Helpers (with (?) hover tooltips!)
// ---------------------------------------------------------------------------
function helpTip(tip) {
  if (!tip) return '';
  return `<span class="help-tip" tabindex="0" aria-label="説明">?<span class="help-tip-bubble">${esc(tip)}</span></span>`;
}

function formatBaseDiffValue(val) {
  if (val === undefined) return '(未設定)';
  if (val === null) return '(null / 自動)';
  if (typeof val === 'boolean') return val ? 'ON (true)' : 'OFF (false)';
  if (Array.isArray(val)) return val.length ? val.join(', ') : '(空)';
  if (typeof val === 'object') return JSON.stringify(val);
  if (val === '') return '(空)';
  return String(val);
}

function valuesDifferForBase(baseVal, curVal, opts = {}) {
  if (opts.compareKind === 'bool') {
    return !!baseVal !== !!curVal;
  }
  if (opts.compareKind === 'tribool') {
    const norm = v => (v === true ? 'true' : v === false ? 'false' : 'null');
    return norm(baseVal) !== norm(curVal);
  }
  if (opts.compareKind === 'text') {
    return String(baseVal ?? opts.default ?? '') !== String(curVal ?? opts.default ?? '');
  }
  if (opts.compareKind === 'number') {
    const b = baseVal === undefined || baseVal === '' ? null : baseVal;
    const c = curVal === undefined || curVal === '' ? null : curVal;
    return b !== c;
  }
  if (opts.compareKind === 'select') {
    return String(baseVal ?? '') !== String(curVal ?? '');
  }
  if (opts.compareKind === 'array') {
    const normArr = v => Array.isArray(v) ? v : (v === undefined || v === null || v === '' ? [] : [v]);
    return JSON.stringify(normArr(baseVal)) !== JSON.stringify(normArr(curVal));
  }
  return diffValues(baseVal, curVal) !== undefined;
}

const REF_ARRAY_KEY_EXTRACTORS = {
  'content.weapons': item => item?.weaponId ? String(item.weaponId) : null,
  'content.mobs': item => item?.mobId ? String(item.mobId) : null,
  'content.motionStyles': item => item?.styleId ? String(item.styleId) : null,
  'content.ultimates': item => item?.weaponId ? `${item.weaponId}::${Number(item.level) || 1}` : null,
  'content.armorTiers': item => item?.tier != null && item.tier !== '' ? String(item.tier) : null,
  'content.perks': item => item?.perkId ? String(item.perkId) : null,
  'content.perks.[].levels': item => item?.level != null && item.level !== '' ? String(item.level) : null,
  'content.skills': item => item?.skillId ? String(item.skillId) : null,
  'content.powerUps': item => item?.powerUpId ? String(item.powerUpId) : null,
  'content.effectPresets': item => item?.presetId ? String(item.presetId) : null,
  'content.terrainEffectPresets': item => item?.presetId ? String(item.presetId) : null,
  'content.powerUpRoundPatterns': item => item?.powerUpId ? String(item.powerUpId) : null,
  'content.alwaysActivePotionEffects': item => item?.type ? String(item.type) : null,
  'content.rounds': item => item?.roundNumber != null && item.roundNumber !== '' ? String(item.roundNumber) : null,
  'spatial.areas': item => item?.areaId ? String(item.areaId) : null,
  'spatial.doors': item => item?.doorId ? String(item.doorId) : null,
  'spatial.windows': item => item?.windowId ? String(item.windowId) : null,
  'spatial.mobSpawns': item => item?.spawnId ? String(item.spawnId) : null,
  'spatial.shops': item => item?.shopId ? String(item.shopId) : null,
  'spatial.powerSwitches': item => item?.switchId ? String(item.switchId) : null,
  'spatial.teamMachines': item => item?.machineId ? String(item.machineId) : null,
  'spatial.teamMachines.[].options': item => item?.optionId ? String(item.optionId) : null,
  'spatial.ultimateMachines': item => item?.machineId ? String(item.machineId) : null,
  'spatial.luckyChests': item => item?.chestId ? String(item.chestId) : null,
  'spatial.leaderboardHolograms': item => item?.hologramId ? String(item.hologramId) : null,
  'spatial.scriptedInteractions': item => item?.interactionId ? String(item.interactionId) : null,
  'spatial.terrains': item => item?.specId ? String(item.specId) : null,
  'spatial.terrainTemplates': item => item?.templateId ? String(item.templateId) : null,
  'spatial.roundTerrainEvents': item => item?.eventId ? String(item.eventId) : null,
  'spatial.aiGraph.nodes': item => item?.id ? String(item.id) : null
};

function resolveRefValueForPath(refProject, curProject, path) {
  if (!path || refProject == null || curProject == null) {
    return { found: false, value: undefined };
  }
  const parts = path.split('.');
  let curNode = curProject;
  let refNode = refProject;
  for (let i = 0; i < parts.length; i++) {
    if (curNode == null || refNode == null) {
      return { found: false, value: undefined };
    }
    const seg = parts[i];
    if (Array.isArray(curNode) && Array.isArray(refNode) && /^\d+$/.test(seg)) {
      const idx = Number(seg);
      const curItem = curNode[idx];
      if (curItem === undefined) {
        return { found: false, value: undefined };
      }
      const normArrPath = parts.slice(0, i).map(p => (/^\d+$/.test(p) ? '[]' : p)).join('.');
      const keyFn = REF_ARRAY_KEY_EXTRACTORS[normArrPath];
      if (keyFn) {
        const key = keyFn(curItem);
        if (!key) {
          return { found: false, value: undefined };
        }
        const match = refNode.find(x => x && keyFn(x) === key);
        if (!match) {
          return { found: false, value: undefined };
        }
        curNode = curItem;
        refNode = match;
      } else {
        if (idx >= refNode.length) {
          return { found: false, value: undefined };
        }
        curNode = curItem;
        refNode = refNode[idx];
      }
    } else {
      if (typeof curNode !== 'object' || typeof refNode !== 'object') {
        return { found: false, value: undefined };
      }
      curNode = curNode[seg];
      refNode = refNode[seg];
    }
  }
  return { found: true, value: refNode };
}

const DEFAULT_TIPS_BY_KEY = {
  id: 'この項目を識別する一意のID（英数字・記号）。',
  displayName: 'ゲーム内（ショップ・UI・チャット等）で表示される名前。',
  name: '表示名または識別名。',
  description: 'アイテムやショップ・メニュー等に表示される説明文。',
  enabled: 'この機能・設定を有効にするかどうか。',
  price: '購入・利用に必要なゴールド量。',
  cost: '購入・発動に必要なゴールド量。',
  material: '表示やアイテム生成に使用するMinecraftマテリアル名。',
  iconMaterial: 'アイコンとして表示するMinecraftマテリアル名。',
  customModelData: 'リソースパック用のCustomModelData値（0で未設定）。',
  particle: '発生させるパーティクル種別。',
  particleCount: '1回の演出で発生させるパーティクル数。',
  sound: '再生するサウンド名（Minecraft Sound / キー）。',
  soundVolume: '再生するサウンドの音量（1.0が標準）。',
  soundPitch: '再生するサウンドの音程（1.0が標準）。',
  color: '表示色（#RRGGBB / R,G,B / 色名）。',
  chance: '発動・ドロップする確率（0.0〜1.0、1.0で100%）。',
  cooldownTicks: '再使用・再発動までのクールダウン時間（tick、20tick=1秒）。',
  cooldownSeconds: '再使用・再発動までのクールダウン時間（秒）。',
  durationTicks: '効果の持続時間（tick、20tick=1秒）。',
  durationSeconds: '効果の持続時間（秒）。',
  intervalTicks: '処理や判定を繰り返す間隔（tick、20tick=1秒）。',
  range: '効果が及ぶ範囲の半径（ブロック単位）。',
  radius: '効果や判定の半径（ブロック単位）。',
  amount: '効果量・回復量・ダメージ量などの数値。',
  damage: '与えるダメージ量。',
  damageMultiplier: 'ダメージ倍率（1.0で等倍）。',
  damageBonus: 'ダメージへの固定加算値。',
  knockback: 'ノックバックの強さ（0でノックバックなし）。',
  fireTicks: '対象を炎上させる時間（tick、20tick=1秒）。',
  level: '効果レベル・ティア（0始まりや1始まりは対象仕様に準拠）。',
  amplifier: 'ポーション効果などの強さ（0でレベルI）。',
  maxHealth: '最大体力（HP）。20でハート10個分。',
  moveSpeed: '移動速度の基本値。',
  attackDamage: '近接攻撃などで与えるダメージ量。',
  goldReward: '撃破時などに獲得できるゴールド量。',
  weight: '抽選時の重み（大きいほど選ばれやすい）。',
  count: 'スポーン数・回数・個数などの数量。',
  minCount: '最小の数量。',
  maxCount: '最大の数量。',
  delayTicks: '実行・出現までの待機時間（tick、20tick=1秒）。',
  trigger: '発動するタイミング・条件トリガー。',
  target: '効果・攻撃の対象となる相手。',
  type: '動作や効果の種別。',
  mode: '動作モード・判定方式。',
  requiredPowerSwitchId: '稼働に必要となる電源スイッチID（空欄で電源不要）。',
  requirePower: '電源ONのときのみ有効・利用可能にするかどうか。',
  maxPurchases: '購入できる最大回数（0または負値で無制限）。',
  ammoPrice: '弾薬補充時の価格（ゴールド）。',
  upgradePrice: 'アップグレード時の価格（ゴールド）。',
  maxAmmo: '所持できる最大予備弾数。',
  magazineSize: '1マガジンあたりの装弾数。',
  reloadTicks: 'リロード完了までにかかる時間（tick、20tick=1秒）。',
  fireRateTicks: '次の射撃までの間隔（tick、小さいほど連射が速い）。',
  recoilAmount: '射撃時のリコイル（反動）の強さ。',
  recoilVertical: '射撃時の縦方向の反動。',
  recoilHorizontal: '射撃時の横方向の反動。',
  recoilRecovery: '反動から視点が戻る速さ。',
  spread: '弾の拡散度（大きいほどばらける）。',
  pellets: '1回の射撃で同時に発射する弾数（散弾数）。',
  headshotMultiplier: 'ヘッドショット時のダメージ倍率。',
  pierceCount: '貫通できる敵の数（0で貫通なし）。',
  x: 'ワールドX座標。',
  y: 'ワールドY座標。',
  z: 'ワールドZ座標。',
  yaw: '水平方向の向き（Yaw角）。',
  pitch: '垂直方向の向き（Pitch角）。',
  world: '対象のワールド名。',
  conditionMode: '条件一致時の振る舞い（GATE=条件を満たした時のみ発動 / MODIFY=条件を満たした時に基本効果を変化）。',
  conditionalAmountMultiplier: '条件一致時に基本効果量(amount)へ掛ける倍率（1.0で等倍）。',
  conditionalAmountBonus: '条件一致時に基本効果量(amount)へ加算する値。',
  conditionalDurationMultiplier: '条件一致時に持続時間(durationTicks)へ掛ける倍率（1.0で等倍）。',
  conditionalRangeBonus: '条件一致時に効果範囲(range)へ加算する値（ブロック単位）。',
  amountMultiplier: 'この条件枝が一致した時に基本効果量(amount)へ掛ける倍率（空または1.0で等倍）。',
  amountBonus: 'この条件枝が一致した時に基本効果量(amount)へ加算する値（空または0で加算なし）。',
  durationMultiplier: 'この条件枝が一致した時に持続時間(durationTicks)へ掛ける倍率（空または1.0で等倍）。',
  rangeBonus: 'この条件枝が一致した時に効果範囲(range)へ加算する値（空または0で加算なし）。',
  cooldownTicksMultiplier: '条件一致時に連射間隔(cooldownTicks)へ掛ける倍率（例: 0.7で連射速度UP）。',
  fireTicksBonus: '条件一致時に炎上時間(fireTicks)へ加算するtick数。',
  knockbackBonus: '条件一致時にノックバック強度へ加算する値。',
  lockInitialTargets: 'ONで発動時に範囲内にいた対象だけに与え続けます。OFFにすると持続時間中に新しく範囲内へ入った対象にも適用します。',
  followCaster: 'ONで範囲の中心（およびノックバックの押し出し基準）をプレイヤーの現在位置に追従させます。OFFにすると発動時の座標に固定します。',
  autoOverflowToInventory: 'ONでアクティブスロット（ホットバー）に空きがない場合、自動的にインベントリ側（9〜35）の空き枠へ入れます。',
  activatePerksInInventory: 'ONでインベントリ（ホットバー外）に入っているパークの効果も発動します。OFFでホットバー内のパークのみ有効になります。',
  allowSlotSwapWithoutOverflow: 'ONでアクティブスロットからはみ出していない時でも、インベントリクリックによるスロット入れ替えを許可します。',
  exclusionGroup: '同じグループ名の武器・パーク・スキルは同時に1つしか所持できません。',
  incompatibleIds: '同時所持できない他の武器・パーク・スキルID（カンマ区切り）。双方向でブロックされます。',
  areaId: 'このエリアが開いている間だけ有効になります（空欄なら常時有効）。',
  requiresPower: 'ONにすると電源スイッチがONになるまで使用・表示されません。',
  oneTime: 'ONにすると1試合につき1回だけ起動でき、以降は操作不可になります。',
  oneTimeScope: '実行回数の制限範囲。NONE=無制限 / ARENA=試合全体で制限 / PLAYER=プレイヤーごとに制限。',
  maxTriggers: '発動できる最大回数。0ならスコープに応じて無制限または1回。',
  maxUses: '使用できる最大回数。0なら無制限（または既定1回）。',
  resetLimitOnRound: 'ONにすると新しいラウンドが始まるたびに使用回数がリセットされます。',
  showHologram: 'ONにすると設置座標に案内ホログラムを表示します。',
  hologramTitle: 'ホログラムに表示する見出し文字（空欄で自動表示）。',
  conditionDeniedMessage: '条件を満たしていない時にプレイヤーへ送る拒否メッセージ（空欄で既定文）。',
  entityType: '召喚されるMinecraftのエンティティ種別。見た目と当たり判定が変わります。',
  skinUuid: 'MANNEQUINに適用するスキンのプレイヤーUUIDまたは名前。',
  skinName: 'NPCに適用するスキンのプレイヤー名・UUID・URL（@randomでランダム）。',
  mimicRandomPlayer: 'ONにすると参加中のランダムなプレイヤーの見た目・名前をコピーします。',
  belowName: 'MANNEQUINの頭上ネームタグの下段に表示されるサブ文字。',
  motionStyle: '移動・追跡時のモーション挙動。STANDARD=通常歩行 / LEAP_CHASE=跳躍追跡 / ZIGZAG=ジグザグ接近 等。',
  motionIntervalTicks: '特殊モーション（跳躍・ダッシュ等）を発動する間隔（20tick=1秒）。',
  motionPower: '特殊モーションの移動速度・跳躍力の倍率。大きいほど激しく動きます。',
  preferredRange: 'STRAFE_RANGED時にターゲットと保とうとする理想距離（ブロック）。',
  attackable: 'ONにするとプレイヤーがNPCを殴ったり撃ったりしてダメージを与えられるようになります。',
  respawnTicks: 'NPCが倒された後に再出現するまでの時間（0で再出現しない）。',
  hitSound: 'NPCが攻撃された時に鳴る効果音。',
  dialogueMode: 'QUEUE=クリックごとに1行ずつ順番に表示 / ALL=全行を一度に表示。',
  autoAdvanceTicks: 'QUEUEモード時に自動で次のセリフへ進む待機時間（0で手動クリックのみ）。',
  showQueueProgress: 'ONにするとセリフ末尾に (1/3) のような進行度を表示します。',
  formulaEnabled: 'ONにすると数式(X/Y/Z)で計算した座標列に沿ってパーティクルを配置します。',
  formulaSpace: 'RELATIVE=発生点からの相対座標 / ABSOLUTE=ワールド絶対座標で数式を評価します。',
  formulaSamples: '1回の発生で数式を評価して配置する点の数（1〜256）。多いほど線が滑らかになります。',
  formulaX: 'X座標の数式。ox,oy,oz(発生基準点), t, u, angle(0〜2πラジアン) 等が使えます。※px../zx..はストーリー演出以外では基準点(ox,oy,oz)と同値になります。',
  formulaY: 'Y座標の数式。ox,oy,oz(発生基準点), t, u, angle(0〜2πラジアン) 等が使えます。※px../zx..はストーリー演出以外では基準点(ox,oy,oz)と同値になります。',
  formulaZ: 'Z座標の数式。ox,oy,oz(発生基準点), t, u, angle(0〜2πラジアン) 等が使えます。※px../zx..はストーリー演出以外では基準点(ox,oy,oz)と同値になります。',
  showCrackOverlay: 'ONにすると耐久値の減少に合わせてブロックにひび割れエフェクトを表示します。',
  repairCost: '耐久値を修復するのに必要なゴールド。',
  repairAmount: '1回の修復で回復する耐久値（0で修復不可）。',
  overheatMax: 'オーバーヒートするまでの蓄積熱量上限（0でオーバーヒートなし）。',
  heatPerShot: '1発撃つごとに増える熱量。',
  coolPerTick: '撃っていない間に1tickあたり冷える熱量。',
  yawArcDegrees: '砲台が左右に旋回できる角度幅（度）。360で全周囲。',
  minPitch: '砲台が上を向ける角度限界（負の値ほど真上を向ける）。',
  maxPitch: '砲台が下を向ける角度限界（正の値ほど真下を向ける）。',
  fireIntervalTicks: '次の射撃までの間隔（tick、小さいほど連射が速い）。',
  damageOverride: '使用する銃のダメージをこの値で上書きします（0で銃側の設定を使用）。',
  rotateMinY: 'この高さ(Y)以上のパーツだけが照準に合わせて回転し、未満は台座として固定されます。',
  seatOffset: '砲台に乗ったプレイヤーの座席位置オフセット。',
  firePoint: '弾が発射される砲口の相対座標。',
  maxActivePerPlayer: '1人のプレイヤーが同時に設置できる上限数（0で無制限）。',
  targetMode: 'ターゲットを選ぶ優先基準（最寄り・HP最小・HP最大など）。',
  rotateTowardTarget: 'ONにするとタレットの見た目が狙っている敵の方向へ回転します。',
  requireLineOfSight: 'ONにすると壁越しに敵を狙わなくなります。',
  placeSound: '設置した瞬間に鳴る効果音。',
  expireSound: '時間切れや弾切れで消滅する瞬間に鳴る効果音。',
  consumeOnUse: 'ONにすると1回使った瞬間に消費されて消滅します。',
  consumeOnTrigger: 'ONにすると効果が1回発動した時点で消費されて消滅します。',
  despawnTicks: '誰にも拾われずに地面から消えるまでの時間（20tick=1秒）。',
  flashTicks: '消滅直前に点滅して警告を始める残り時間（tick）。',
  teamWide: 'ONにすると拾った人だけでなくチーム全員に効果が適用されます。',
  bossBarColor: '画面上部のボスバーの色。',
  bossBarEnabled: 'ONにすると画面上部に残りHPや進行度のボスバーを表示します。',
  defeatOnDestroy: 'ONにするとこの目標地点が破壊された瞬間にゲーム敗北になります。',
  despawnOnEnter: 'ONにすると侵入ゾーンに入ったモブを即座に消滅させます。',
  priceIncreasePerUse: '1回使うごとに次回価格へ上乗せされるゴールド量。',
  rollTicks: 'ラッキーチェストの抽選演出にかかる時間（20tick=1秒）。',
  claimTicks: '抽選結果が出た後、武器を受け取れる猶予時間（時間切れで消滅）。',
  moveEnabled: 'ONにすると一定回数使った後に別のチェスト位置へ移動します。',
  moveAfterUses: '別のチェストへ移動するまでの使用回数目安（0で移動なし）。',
  interactionRange: 'プレイヤーがスイッチ等に反応できる最大距離（ブロック）。',
  guiTitle: '開いたインベントリGUIの上部に表示されるタイトル文字。',
  guiRows: '開いたインベントリGUIの行数（1〜6行）。',
  subtitle: 'タイトルやホログラムの下段に表示されるサブ文字。',
  lore: 'アイテムの説明欄（Lore）に表示されるテキスト（1行ずつ、&色コード可）。',
  particleOffsetX: '発生位置からのX方向のランダム拡散幅（ブロック）。',
  particleOffsetY: '発生位置からのY方向のランダム拡散幅（ブロック）。',
  particleOffsetZ: '発生位置からのZ方向のランダム拡散幅（ブロック）。',
  particleSpeed: 'パーティクルの移動速度（種類によっては色や広がり方に影響）。',
  particleSize: 'DUST系パーティクルの粒の大きさ（0.1〜4.0）。',
  particleColor: '色付きパーティクルの表示色（#RRGGBB / 色名 / RANDOM）。',
  aiType: 'モブの基本AI挙動。ZOMBIE=通常追跡 / NO_AI=その場から動かず攻撃もしない。',
  targetRule: 'モブが誰を狙うかのルール。NONEにすると誰も狙わなくなります。',
  targetTiming: 'ターゲットを再検索して切り替える頻度。',
  baby: 'ONにすると子供サイズ（小さく高速）のモブとして出現します。',
  slimeSize: 'スライム/マグマキューブ/ファントムの大きさ（大きいほどHPや当たり判定も変化）。',
  burnInSun: 'OFFにすると昼間の日光でも燃えなくなります。',
  knockbackResistance: 'ノックバック耐性（0.0=通常、1.0=一切ノックバックしない）。',
  boss: 'ONにするとボス扱いとなり、専用ボスバーやボスラウンド制限の対象になります。',
  bossBarTitle: 'ボスバーに表示する名前（空欄でモブ表示名）。',
  bossBarStyle: 'ボスバーの区切りスタイル（SOLID=一本線 / SEGMENTED_6〜20=目盛り付き）。',
  headshotDamageMultiplier: '頭部に命中した時のダメージ倍率（1.0で通常と同じ）。',
  headshotKnockbackMultiplier: '頭部に命中した時のノックバック倍率。',
  headshotGold: 'ヘッドショット時に獲得するゴールド（-1で通常の命中Goldと同額）。',
  goldPerHit: 'モブに1回命中するごとに獲得するゴールド。',
  recoilYaw: '発射ごとの横方向の視点跳ね角度（正で右、負で左）。',
  recoilPitch: '発射ごとの縦方向の視点跳ね角度（正で上向き）。',
  recoilYawSpread: '横方向リコイルに加えるランダムブレ幅（度）。',
  recoilPitchSpread: '縦方向リコイルに加えるランダムブレ幅（度）。',
  recoilPushForward: '発射時にプレイヤー自身を前後へ加速させる力（正で前進、負で後退）。',
  recoilPushRight: '発射時にプレイヤー自身を左右へ加速させる力（正で右、負で左）。',
  recoilPushUp: '発射時にプレイヤー自身を上下へ加速させる力（正で上昇）。',
  durabilityCostPerShot: '1発撃つごとに消費する耐久値。',
  durabilityCostPerHit: '1回命中するごとに消費する耐久値。',
  durabilityCostPerRightClick: '右クリックアクションを1回使うごとに消費する耐久値。',
  breakOnZeroDurability: 'ONにすると耐久0で武器が消滅します。OFFなら修理するまで使用不可になります。',
  repairable: 'ONにすると修理ショップで耐久値を回復できるようになります。',
  suppressNaturalMobSpawns: 'ONにするとバニラの自然な敵モブ湧きを禁止します。',
  commandDeniedMessage: '許可されていないコマンドを実行しようとした時に表示するメッセージ。',
  boundaryMessage: 'マップ境界から外に出ようとした時に表示する警告メッセージ。',
  losePerks: 'ONにすると死亡して次ラウンドへ復帰した時にパークをすべて失います。',
  loseSkills: 'ONにすると死亡して次ラウンドへ復帰した時にスキルを失います。',
  loseArmor: 'ONにすると死亡して次ラウンドへ復帰した時に防具を失います。',
  keepExtraWeaponSlot: 'ONにすると死亡復帰後も追加銃スロット（スロット4）を維持します。',
  ammoRefillFraction: 'PARTIAL_REFILL時に補充される弾薬の割合（0.5で最大弾数の50%）。',
  roundSubtitle: 'ラウンド開始タイトルの下に表示されるサブタイトル文字。',
  victoryTitle: '全ラウンドクリア（勝利）時に画面中央へ大きく表示されるタイトル。',
  victorySubtitle: '勝利タイトルの下に表示されるサブタイトル文字。',
  directChaseRange: 'AIノードを経由せずプレイヤーへ直線で向かう距離（ブロック）。',
  localPathChaseRange: 'ローカル経路探索を使ってプレイヤーを追う最大距離（ブロック）。',
  nodeReachDistance: 'ゾンビがAIノードに到達したとみなす判定半径（ブロック）。',
  repathIntervalTicks: 'AIルートを再計算する間隔（20tick=1秒）。',
  moveUpdateIntervalTicks: 'AIの移動目標を更新する間隔（tick）。',
  stuckCheckIntervalTicks: 'ゾンビが引っかかっていないか判定する間隔（tick）。',
  stuckDistanceThreshold: 'この距離未満しか動けていない場合にスタックしたとみなします。',
  priority: '数値が大きいルールほど先に評価されます。排他ルールが発動するとそれより低い優先度のルールは止まります。',
  exclusive: 'ONにすると、このルールが発動したtickは後続のモーションルールをすべてスキップします。OFFなら他ルールと同時重ね掛けされます。',
  minDistance: 'ターゲットとの距離がこの値(ブロック)以上の時だけ発動します（0で下限なし）。',
  maxDistance: 'ターゲットとの距離がこの値(ブロック)以下の時だけ発動します（0で上限なし）。',
  minHealthPercent: 'モブの残りHP割合がこの%(0〜100)以上の時だけ発動します。',
  maxHealthPercent: 'モブの残りHP割合がこの%(0〜100)以下の時だけ発動します。',
  requireOnGround: 'true=地面に足がついている時のみ / false=空中にいる時のみ / null=問わない。',
  targetLookingAtMob: 'true=ターゲットがモブの方を見ている時のみ / false=目を背けている時のみ / null=問わない。',
  minAliveTicks: 'スポーンしてからこのtick以上経過した後に発動します（0で制限なし）。',
  maxAliveTicks: 'スポーンしてからこのtick以内の間だけ発動します（0で上限なし）。',
  styleId: 'モブのモーション設定から参照する一意のスタイルID。',
  loop: 'ONにすると全ステップ終了後に待機時間なしで先頭から繰り返します。',
  defaultIntervalTicks: 'ループOFF時に次の行動シーケンスを開始するまでの基本待機時間（20tick=1秒）。',
  defaultPower: 'ルール側で強さ上書きがない場合に使われる基本倍率。',
  kind: 'このステップで行う動きの種類（加速・継続移動・軌道旋回・溜め停止・瞬間移動・数式速度）。',
  blendFactor: 'BLENDモード時に現在速度へどれだけ近づけるかの補間率（0.05〜1.0）。',
  forward: 'ターゲット方向への前進量（負の値で後退）。',
  right: 'ターゲット方向を正面とした右方向への移動量（負の値で左）。',
  up: '上方向への移動量（負の値で落下）。',
  alternateRight: 'ONにすると発動ごと・または一定間隔ごとに左右方向(right)を自動で反転します。',
  flipIntervalTicks: '継続移動中に左右方向を反転する間隔（20tick=1秒）。',
  keepVelocityY: 'ONにすると現在の落下・上昇速度(Y)を壊さずに水平移動だけを上書きします。',
  faceTarget: 'ONにすると毎tickターゲットの最新方向を基準に動きます。OFFで開始時の向きに固定します。',
  safeCheck: 'ONにすると壁の手前で止まり、足元と頭上が通れる場所だけへテレポートします。',
  forwardExpr: '前進速度の数式。hp, hp_ratio, on_ground, alive_ticks はモブ自身の値、px..puz はターゲットプレイヤーの値です（power が自動で乗算されます）。',
  rightExpr: '右方向速度の数式。hp, hp_ratio, on_ground はモブ自身の値です（power と sign が自動で乗算されます）。',
  upExpr: '上方向速度の数式。hp, hp_ratio, on_ground はモブ自身の値です（power が自動で乗算されます）。'
};

function renderFormulaFunctionsDetails() {
  return `<details class="muted-note" style="margin-top:4px">
    <summary style="cursor:pointer">使える関数・定数・演算子一覧（クリックで開閉）</summary>
    <div style="margin-top:4px;line-height:1.55">
      <div><strong>定数:</strong> <code>pi</code>(π), <code>tau</code>(2π), <code>e</code> / <strong>演算子:</strong> <code>+ - * / % ^</code>（最大512文字・大小文字区別なし）</div>
      <div><strong>三角関数(ラジアン):</strong> <code>sin(x)</code>, <code>cos(x)</code>, <code>tan(x)</code>, <code>asin(x)</code>, <code>acos(x)</code>, <code>atan(x)</code>, <code>atan2(y,x)</code></div>
      <div><strong>指数・対数・丸め:</strong> <code>sqrt(x)</code>, <code>pow(a,b)</code>, <code>exp(x)</code>(-20..20), <code>log(x)</code>(自然対数), <code>abs(x)</code>, <code>sign(x)</code>, <code>floor(x)</code>, <code>ceil(x)</code>, <code>round(x)</code></div>
      <div><strong>補間・制限・乱数:</strong> <code>min(a,b)</code>, <code>max(a,b)</code>, <code>clamp(x,a,b)</code>, <code>mod(a,b)</code>, <code>lerp(a,b,t)</code>, <code>rand()</code>(0〜1未満)</div>
    </div>
  </details>`;
}

function resolveFieldTip(key, title, opts = {}) {
  if (opts.tip) return opts.tip;
  if (key && DEFAULT_TIPS_BY_KEY[key]) return DEFAULT_TIPS_BY_KEY[key];
  const cleanTitle = String(title || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
  return cleanTitle ? `${cleanTitle}を設定します。` : 'この項目の設定値です。';
}

function fieldBox(path, title, controlHtml, opts = {}) {
  const key = opts.key || path.split('.').pop();
  const labelHtml = state.detailMode ? `${esc(title)} <code>${esc(key)}</code>` : esc(title);
  const hintHtml = opts.hint ? `<span class="hint">${esc(opts.hint)}</span>` : '';
  const dangerClass = opts.danger ? 'field-danger' : '';
  const dangerNote = opts.dangerText ? `<div class="field-error-note">${esc(opts.dangerText)}</div>` : '';
  const tipText = resolveFieldTip(key, title, opts);
  let prevBar = '';
  if (opts.hasPrev) {
    const restoreBtn = opts.canRestore
      ? `<button type="button" class="tiny-button restore-btn" data-action="restore-field" data-path="${path}" data-value="${esc(JSON.stringify(opts.prevRaw ?? null))}" title="${esc(opts.prevLabel || '前段階')}の値 (${esc(opts.prevDisplay)}) に復元">↺ 復元</button>`
      : '';
    prevBar = `<div class="field-prev-bar"><span class="prev-ref" title="${esc(opts.prevLabel || '前段階')}: ${esc(opts.prevDisplay)}">${esc(opts.prevLabel || '前')}: ${esc(opts.prevDisplay)}</span>${restoreBtn}</div>`;
  }
  let baseDiffBar = '';
  let overriddenClass = '';
  const isRoleForbidden = Boolean(state.activeRoleId && isRoleForbiddenPath(path));
  const refProject = state._scopeRefProject || state.baseProject;
  const refLabel = state._scopeRefLabel || 'ベース';
  if (
    (state.activeDifficultyId || state.activeRoleId) &&
    refProject &&
    !isRoleForbidden &&
    path &&
    (path.startsWith('content.') || path.startsWith('spatial.')) &&
    !path.startsWith('content.difficultyProfiles') &&
    !path.startsWith('content.roleProfiles') &&
    path !== 'content.defaultRole'
  ) {
    const refRes = resolveRefValueForPath(refProject, state.project, path);
    const curVal = pathGet(state.project, path);
    if (refRes.found && valuesDifferForBase(refRes.value, curVal, opts)) {
      const baseVal = refRes.value;
      overriddenClass = 'field-overridden';
      const baseDisp = formatBaseDiffValue(baseVal);
      const payload = baseVal === undefined ? '__UNDEFINED__' : JSON.stringify(baseVal);
      baseDiffBar = `<div class="field-base-diff-bar"><span class="base-ref" title="${esc(refLabel)}の設定値: ${esc(baseDisp)}">${esc(refLabel)}: ${esc(baseDisp)}</span><button type="button" class="tiny-button restore-base-btn" data-action="restore-base-field" data-path="${path}" data-value="${esc(payload)}" title="${esc(refLabel)}の値 (${esc(baseDisp)}) に戻す">↺ 戻す</button></div>`;
    }
  }
  const forbiddenClass = isRoleForbidden ? 'field-role-forbidden' : '';
  const forbiddenBadge = isRoleForbidden ? '<span class="role-field-lock-badge" title="この項目はマップ共通設定のため役職では変更できません">🔒 共通</span>' : '';
  return `<div class="field ${opts.span ? `span-${opts.span}` : ''} ${dangerClass} ${overriddenClass} ${forbiddenClass}">
    <div class="field-label"><span class="field-title">${labelHtml}${helpTip(tipText)}${forbiddenBadge}</span>${hintHtml}</div>
    ${controlHtml}
    ${baseDiffBar}
    ${prevBar}
    ${dangerNote}
  </div>`;
}

function textInput(path, title, opts = {}) {
  const val = pathGet(state.project, path);
  const listAttr = opts.datalist ? `list="${opts.datalist}"` : '';
  return fieldBox(path, title, `<input class="control ${opts.mono ? 'mono' : ''}" data-path="${path}" type="text" value="${esc(val ?? opts.default ?? '')}" placeholder="${esc(opts.placeholder || '')}" ${listAttr}>`, { compareKind: 'text', ...opts });
}

function resolveColorPreviewHex(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(s)) return s;
  if (/^[0-9A-F]{6}$/.test(s)) return `#${s}`;
  const named = { RED: '#FF0000', ORANGE: '#FFA500', YELLOW: '#FFFF00', GREEN: '#008000', LIME: '#00FF00', AQUA: '#00FFFF', CYAN: '#00FFFF', BLUE: '#0000FF', PURPLE: '#800080', MAGENTA: '#FF00FF', FUCHSIA: '#FF00FF', PINK: '#FF69B4', WHITE: '#FFFFFF', BLACK: '#000000', GRAY: '#808080', SILVER: '#C0C0C0' };
  if (named[s]) return named[s];
  if (s.includes(',')) {
    const parts = s.split(',').map(x => Number(x.trim()));
    if (parts.length === 3 && parts.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) {
      return '#' + parts.map(n => n.toString(16).padStart(2, '0')).join('');
    }
  }
  return '#ff0000';
}

function colorInput(path, title, opts = {}) {
  const val = pathGet(state.project, path) ?? opts.default ?? '';
  const pickerHex = resolveColorPreviewHex(val);
  const tip = opts.tip || 'DUST / ENTITY_EFFECT / TINTED_LEAVES 等の色付きパーティクル用。#RRGGBB、R,G,B、色名 (RED 等)、RANDOM が指定できます。';
  return fieldBox(path, title, `<div style="display:flex;gap:6px;align-items:center">
    <input type="color" data-color-picker="${path}" value="${esc(pickerHex)}" title="カラーピッカーで選択" style="width:36px;height:32px;padding:2px;border-radius:6px;border:1px solid var(--border);background:transparent;cursor:pointer;flex:0 0 auto">
    <input class="control mono" data-path="${path}" type="text" value="${esc(val)}" placeholder="${esc(opts.placeholder || '#FF5500 / RANDOM')}" list="dl-particle-colors" style="min-width:0;flex:1">
  </div>`, { compareKind: 'text', ...opts, tip });
}

function numberInput(path, title, opts = {}) {
  const val = pathGet(state.project, path);
  const shown = val === null || val === undefined ? '' : val;
  const nullableAttr = opts.nullable ? 'data-nullable="true"' : '';
  return fieldBox(path, title, `<input class="control mono" data-path="${path}" ${nullableAttr} type="number" value="${esc(shown)}" placeholder="${esc(opts.placeholder ?? '')}" ${opts.step != null ? `step="${opts.step}"` : ''} ${opts.min != null ? `min="${opts.min}"` : ''} ${opts.max != null ? `max="${opts.max}"` : ''}>`, { compareKind: 'number', ...opts });
}

function selectInput(path, title, choices, opts = {}) {
  const val = pathGet(state.project, path);
  const numAttr = opts.numeric ? 'data-num="true"' : '';
  const optionsHtml = choices.map(c => {
    const [v, label] = Array.isArray(c) ? c : [c, c];
    return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(label)}</option>`;
  }).join('');
  return fieldBox(path, title, `<select class="control" data-path="${path}" ${numAttr}>${optionsHtml}</select>`, { compareKind: 'select', ...opts });
}

function triBoolInput(path, title, opts = {}) {
  const val = pathGet(state.project, path);
  const current = val === true ? 'true' : val === false ? 'false' : 'null';
  return fieldBox(path, title, `<select class="control" data-path="${path}" data-tribool="true">
    <option value="null" ${current === 'null' ? 'selected' : ''}>自動 / デフォルト (null)</option>
    <option value="true" ${current === 'true' ? 'selected' : ''}>有効 (true)</option>
    <option value="false" ${current === 'false' ? 'selected' : ''}>無効 (false)</option>
  </select>`, { compareKind: 'tribool', ...opts });
}

function checkInput(path, title, opts = {}) {
  const raw = pathGet(state.project, path);
  const val = raw === undefined ? !!opts.default : !!raw;
  const id = `chk-${path.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  return fieldBox(path, title, `<div class="check-control"><input id="${id}" data-path="${path}" type="checkbox" ${val ? 'checked' : ''}><label for="${id}">${esc(opts.text || title)}</label></div>`, { compareKind: 'bool', ...opts });
}

function arrayInput(path, title, opts = {}) {
  const val = pathGet(state.project, path);
  const str = Array.isArray(val) ? val.join(', ') : (val ?? '');
  return fieldBox(path, title, `<input class="control ${opts.mono ? 'mono' : ''}" data-path="${path}" data-array="true" ${opts.numeric ? 'data-array-num="true"' : ''} type="text" value="${esc(str)}" placeholder="${esc(opts.placeholder || 'カンマ区切りで入力')}">`, { compareKind: 'array', ...opts });
}

function textareaLinesInput(path, title, opts = {}) {
  const val = pathGet(state.project, path);
  const str = Array.isArray(val) ? val.join('\n') : (val ?? '');
  return fieldBox(path, title, `<textarea class="control" data-path="${path}" data-lines="true" rows="${opts.rows || 3}" placeholder="${esc(opts.placeholder || '1行ずつ入力')}">${esc(str)}</textarea>`, { compareKind: 'array', ...opts });
}

function locationEditor(prefix, title, locObj, opts = {}) {
  const l = locObj || defaultLocation();
  const rotHtml = opts.hideRotation ? '' :
    `${numberInput(`${prefix}.yaw`, 'Yaw (横向き)', { step: 1, tip: 'プレイヤーやMobの向く水平角度（度）。' })}
     ${numberInput(`${prefix}.pitch`, 'Pitch (上下向き)', { step: 1, tip: 'プレイヤーやMobの向く上下角度（度）。' })}`;
  return `<div class="subcard">
    <div class="subcard-head"><strong>${esc(title)} ${helpTip(opts.tip || 'ワールド名とXYZ座標。ゲーム内エディタでも設定・更新できます。')}</strong>${opts.actions || ''}</div>
    <div class="field-grid ${opts.hideRotation ? 'four' : 'three'}">
      ${textInput(`${prefix}.world`, 'ワールド名', { mono: true, placeholder: state.project?.spatial?.world || 'world', tip: '空欄時はマップのデフォルトワールドを使用します。' })}
      ${numberInput(`${prefix}.x`, 'X座標', { step: 0.1, tip: '東西方向の座標。' })}
      ${numberInput(`${prefix}.y`, 'Y座標', { step: 0.1, tip: '高さ方向の座標。' })}
      ${numberInput(`${prefix}.z`, 'Z座標', { step: 0.1, tip: '南北方向の座標。' })}
      ${rotHtml}
    </div>
  </div>`;
}

function regionEditor(prefix, title, regObj, tip) {
  return `<div class="subcard">
    <div class="subcard-head"><strong>${esc(title)} ${helpTip(tip || '対角となる2つの座標（min と max）で囲まれた直方体の範囲を指定します。ゲーム内エディタの斧（pos1/pos2）でも設定できます。')}</strong></div>
    <div class="field-grid four">
      ${textInput(`${prefix}.world`, 'ワールド名', { mono: true, placeholder: state.project?.spatial?.world || 'world', tip: '空欄時はマップのデフォルトワールドを使用します。' })}
      ${numberInput(`${prefix}.min.x`, '最小 X (minX)', { tip: '範囲の始点X座標（整数）。' })}
      ${numberInput(`${prefix}.min.y`, '最小 Y (minY)', { tip: '範囲の始点Y座標（高さ）。' })}
      ${numberInput(`${prefix}.min.z`, '最小 Z (minZ)', { tip: '範囲の始点Z座標（整数）。' })}
      <span></span>
      ${numberInput(`${prefix}.max.x`, '最大 X (maxX)', { tip: '範囲の終点X座標（整数）。' })}
      ${numberInput(`${prefix}.max.y`, '最大 Y (maxY)', { tip: '範囲の終点Y座標（高さ）。' })}
      ${numberInput(`${prefix}.max.z`, '最大 Z (maxZ)', { tip: '範囲の終点Z座標（整数）。' })}
    </div>
  </div>`;
}

function hologramFields(prefix) {
  const holo = pathGet(state.project, prefix);
  const enabled = holo?.enabled !== false;
  const body = `<div class="field-grid three">
    ${checkInput(`${prefix}.enabled`, '表示', { text: 'ホログラムを表示する', tip: 'falseにすると表示されません。' })}
    ${enabled ? numberInput(`${prefix}.yOffset`, '高さオフセット', { step: 0.05, tip: '設置基準座標からの高さ（ブロック）。標準: 1.25' }) : ''}
    ${enabled ? numberInput(`${prefix}.lineSpacing`, '行間隔', { step: 0.05, min: 0.05, tip: '複数行表示の縦間隔（ブロック）。標準: 0.25' }) : ''}
  </div>`;
  return accordion(
    `holo:${prefix}`,
    `ホログラム表示設定 ${helpTip('ワールド上のアーマースタンドホログラムの有効化と高さ・行間隔。')}`,
    body,
    { compact: true, badge: enabled ? '表示ON' : '非表示', badgeActive: enabled, defaultOpen: false }
  );
}

function btn(action, text, cls = 'secondary', attrs = '') {
  return `<button class="button ${cls}" data-action="${action}" ${attrs}>${text}</button>`;
}

function card(title, subtitle, body, actions = '') {
  return `<section class="card">
    <div class="card-header"><div><h3>${title}</h3>${subtitle ? `<p>${subtitle}</p>` : ''}</div><div class="inline-actions">${actions}</div></div>
    <div class="card-body">${body}</div>
  </section>`;
}

function pageHeader(_kicker, title, desc, actions = '') {
  return `<div class="page-header">
    <div class="page-header-copy"><h2 class="page-title">${title}</h2>${desc ? `<p class="page-description">${desc}</p>` : ''}</div>
    ${actions ? `<div class="header-actions">${actions}</div>` : ''}
  </div>`;
}

function accordion(key, title, body, opts = {}) {
  const {
    subtitle = '',
    badge = '',
    badgeActive = false,
    actions = '',
    defaultOpen = false,
    compact = false,
    scope = ''
  } = opts;
  const isOpen = Object.prototype.hasOwnProperty.call(state.accordionState, key)
    ? Boolean(state.accordionState[key])
    : Boolean(defaultOpen);
  return `<details class="acc-section${compact ? ' compact' : ''}" data-acc-key="${esc(key)}"${scope ? ` data-acc-scope="${esc(scope)}"` : ''}${isOpen ? ' open' : ''}>
    <summary class="acc-summary">
      <span class="acc-chevron" aria-hidden="true">▸</span>
      <span class="acc-title-wrap">
        <strong>${title}</strong>
        ${subtitle ? `<span class="acc-subtitle">${subtitle}</span>` : ''}
      </span>
      ${badge ? `<span class="acc-badge ${badgeActive ? 'is-active' : 'is-muted'}">${esc(badge)}</span>` : ''}
      ${actions ? `<span class="acc-actions">${actions}</span>` : ''}
    </summary>
    <div class="acc-body">${body}</div>
  </details>`;
}

function segment(title, body, opts = {}) {
  const { subtitle = '', actions = '' } = opts;
  return `<div class="field-segment">
    <div class="field-segment-head">
      <div><span>${esc(title)}</span>${subtitle ? ` <span class="muted-note">${esc(subtitle)}</span>` : ''}</div>
      ${actions ? `<div class="inline-actions">${actions}</div>` : ''}
    </div>
    ${body}
  </div>`;
}

function accordionToolbar(scope) {
  return `<div class="acc-toolbar">
    <button type="button" class="tiny-button" data-action="acc-expand-all" data-scope="${esc(scope)}">▾ すべて展開</button>
    <button type="button" class="tiny-button" data-action="acc-collapse-all" data-scope="${esc(scope)}">▸ すべて折りたたむ</button>
  </div>`;
}

function isSoundSet(val) {
  const v = String(val || '').trim().toUpperCase();
  return Boolean(v && v !== 'NONE');
}

function isSoundNotNone(val) {
  return String(val || '').trim().toUpperCase() !== 'NONE';
}

function isParticleSet(val) {
  const v = String(val || '').trim().toUpperCase();
  return Boolean(v && v !== 'NONE');
}

function isColorableParticle(particleVal, _existingColorVal = '') {
  const p = String(particleVal || '').trim().toUpperCase();
  if (!p || p === 'NONE') return false;
  return ['DUST', 'DUST_COLOR_TRANSITION', 'REDSTONE', 'ENTITY_EFFECT', 'SPELL_MOB', 'TINTED_LEAVES', 'FLASH'].includes(p) || p.includes('DUST');
}

function isDustSizedParticle(particleVal) {
  const p = String(particleVal || '').trim().toUpperCase();
  if (!p) return false;
  return ['DUST', 'DUST_COLOR_TRANSITION', 'REDSTONE'].includes(p) || p.includes('DUST');
}

function isSlimeSizedEntity(entityType, _currentSize) {
  const e = String(entityType || '').trim().toUpperCase();
  return ['SLIME', 'MAGMA_CUBE', 'PHANTOM'].includes(e);
}

// ---------------------------------------------------------------------------
// Option Builders (Local + Shared!)
// ---------------------------------------------------------------------------
function allWeapons() {
  const local = contentArr('weapons');
  const shared = state.shared.weapons || [];
  return [...local, ...shared.filter(g => !local.some(l => l.weaponId === g.weaponId))];
}

function allMobs() {
  const local = contentArr('mobs');
  const shared = state.shared.mobs || [];
  return [...local, ...shared.filter(g => !local.some(l => l.mobId === g.mobId))];
}

function allPerks() {
  const local = contentArr('perks');
  const shared = state.shared.perks || [];
  return [...local, ...shared.filter(g => !local.some(l => l.perkId === g.perkId))];
}

function allSkills() {
  const local = contentArr('skills');
  const shared = state.shared.skills || [];
  return [...local, ...shared.filter(g => !local.some(l => l.skillId === g.skillId))];
}

function allPowerUps() {
  const local = contentArr('powerUps');
  const shared = state.shared.powerUps || [];
  return [...local, ...shared.filter(g => !local.some(l => l.powerUpId === g.powerUpId))];
}

function areaChoices(includeBlank = true) {
  const list = spatialArr('areas').map(a => [a.areaId, `${a.displayName || a.areaId} (${a.areaId})`]);
  return includeBlank ? [['', '-- 未選択 --'], ...list] : list;
}

function weaponChoices(includeBlank = true) {
  const localIds = new Set(contentArr('weapons').map(w => w.weaponId));
  const list = allWeapons().map(w => [w.weaponId, `${w.displayName || w.weaponId} (${w.weaponId})${localIds.has(w.weaponId) ? '' : ' [共有]'}`]);
  return includeBlank ? [['', '-- 選択 --'], ...list] : list;
}

function motionStyleChoices(includeStandard = true) {
  const builtin = includeStandard ? ENUMS.mobMotionStyle : ENUMS.mobMotionStyle.filter(([v]) => v !== 'STANDARD');
  const custom = contentArr('motionStyles').filter(s => s && s.styleId).map(s => [s.styleId, `★ ${s.displayName || s.styleId} (${s.styleId})`]);
  return [...builtin, ...custom];
}

function mobChoices(includeBlank = true) {
  const localIds = new Set(contentArr('mobs').map(m => m.mobId));
  const list = allMobs().map(m => [m.mobId, `${m.displayName || m.mobId} (${m.mobId})${localIds.has(m.mobId) ? '' : ' [共有]'}`]);
  return includeBlank ? [['', '-- 選択 --'], ...list] : list;
}

function perkChoices() {
  const localIds = new Set(contentArr('perks').map(p => p.perkId));
  return [['', '-- 選択 --'], ...allPerks().map(p => [p.perkId, `${p.displayName || p.perkId} (${p.perkId})${localIds.has(p.perkId) ? '' : ' [共有]'}`])];
}

function skillChoices() {
  const localIds = new Set(contentArr('skills').map(s => s.skillId));
  return [['', '-- 選択 --'], ...allSkills().map(s => [s.skillId, `${s.displayName || s.skillId} (${s.skillId})${localIds.has(s.skillId) ? '' : ' [共有]'}`])];
}

function roleChoices(blankLabel = '-- いずれかの役職 --') {
  const roles = (state.baseProject?.content?.roleProfiles || contentArr('roleProfiles') || []).filter(r => r && r.roleId);
  return [['', blankLabel], ...roles.map(r => [r.roleId, `${r.displayName || r.roleId} (${r.roleId})`])];
}

function turretChoices() {
  return [['', '-- タレット選択 --'], ...contentArr('turrets').filter(t => t && t.turretId).map(t => [t.turretId, `${t.displayName || t.turretId} (${t.turretId})`])];
}

function turretAssetChoices() {
  return [['', '-- 標準モデル (デフォルト) --'], ...spatialArr('turretAssets').filter(a => a && a.assetId).map(a => [a.assetId, `${a.displayName || a.assetId} (${a.assetId} / ${(a.entities || []).length}体)`])];
}

function allArmorTiers() {
  const local = contentArr('armorTiers');
  const shared = state.shared.armorTiers || [];
  return [...local, ...shared.filter(g => !local.some(l => l.tier === g.tier))].sort((a, b) => (a.tier || 0) - (b.tier || 0));
}

function armorTierChoices() {
  const localTiers = new Set(contentArr('armorTiers').map(t => t.tier));
  return [['0', '-- なし (Tier 0) --'], ...allArmorTiers().map(t => [String(t.tier), `Tier ${t.tier}${localTiers.has(t.tier) ? '' : ' [共有]'}`])];
}

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------
let lastRenderedViewKey = '';

