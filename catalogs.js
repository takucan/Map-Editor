'use strict';

// ---------------------------------------------------------------------------
// Catalogs & Constants (aligned with ConfigModels.kt & ConfigValidator.kt)
// ---------------------------------------------------------------------------
const ENUMS = {
  deliveryMode: [
    ['', '自動 (fireModeから推論)'],
    ['HITSCAN', 'HITSCAN (即時命中)'],
    ['PROJECTILE', 'PROJECTILE (飛翔体)'],
    ['SPECIAL', 'SPECIAL (周囲攻撃のみ)']
  ],
  fireMode: [
    ['SINGLE', 'SINGLE (通常・即着ヒットスキャン)'],
    ['PROJECTILE_EFFECT', 'PROJECTILE_EFFECT (飛翔体・実体弾)'],
    ['SPECIAL', 'SPECIAL (周囲衝撃波)']
  ],
  attributeOperation: [
    ['ADD_NUMBER', 'ADD_NUMBER (固定値加算)'],
    ['ADD_SCALAR', 'ADD_SCALAR (基礎値倍率加算)'],
    ['MULTIPLY_SCALAR_1', 'MULTIPLY_SCALAR_1 (乗算)']
  ],
  attributeSlot: [
    ['MAINHAND', '利き手 (MAINHAND)'],
    ['OFFHAND', '左手 (OFFHAND)'],
    ['HAND', '両手 (HAND)'],
    ['ANY', 'どこでも (ANY)'],
    ['HEAD', '頭 (HEAD)'],
    ['CHEST', '胴 (CHEST)'],
    ['LEGS', '脚 (LEGS)'],
    ['FEET', '足 (FEET)'],
    ['ARMOR', '防具全体 (ARMOR)']
  ],
  projectileType: [
    ['DEFAULT', '標準弾道 (DEFAULT)'],
    ['NONE', '弾道演出なし (NONE)'],
    ['SHOTGUN_SMOKE', 'ショットガン煙 (SHOTGUN_SMOKE)'],
    ['DOUBLE_BARREL_LAVA', '溶岩スパーク (DOUBLE_BARREL_LAVA)'],
    ['RAINBOW_DUST', '虹色ダスト (RAINBOW_DUST)'],
    ['ZAPPER_MAGIC', '魔法電撃 (ZAPPER_MAGIC)']
  ],
  mobTargetRule: [
    ['NEAREST_ALIVE', '最寄りの生存プレイヤー (NEAREST_ALIVE)'],
    ['LOWEST_HEALTH', '体力最小の生存プレイヤー (LOWEST_HEALTH)'],
    ['RANDOM_ALIVE', 'ランダムな生存プレイヤー (RANDOM_ALIVE)'],
    ['NEAREST_OBJECTIVE', '最寄りのゾンビ目標地点 (NEAREST_OBJECTIVE)'],
    ['LOWEST_HEALTH_OBJECTIVE', '体力最小のゾンビ目標地点 (LOWEST_HEALTH_OBJECTIVE)'],
    ['NEAREST_PLAYER_OR_OBJECTIVE', 'プレイヤー/目標地点のうち最寄り (NEAREST_PLAYER_OR_OBJECTIVE)'],
    ['NONE', '自動ターゲットなし (NONE)']
  ],
  mobTargetTiming: [
    ['ALWAYS', '常時再判定して切り替え (ALWAYS)'],
    ['ON_SPAWN', 'スポーン時点の対象を固定・無効時のみ再選定 (ON_SPAWN)']
  ],
  mobAiType: [
    ['VANILLA', 'バニラ標準AI (VANILLA)'],
    ['CUSTOM_CHASE', 'AIノード経路追跡 (CUSTOM_CHASE)'],
    ['NO_AI', '移動しない固定配置 (NO_AI)'],
    ['BOSS', 'ボス専用AI (BOSS)']
  ],
  mobMotionStyle: [
    ['STANDARD', '標準移動 (STANDARD)'],
    ['LEAP_CHASE', '跳躍追撃 (LEAP_CHASE)'],
    ['STRAFE_RANGED', '射撃ストレイフ・距離維持 (STRAFE_RANGED)'],
    ['ZIGZAG', 'ジグザグ回避移動 (ZIGZAG)'],
    ['CHARGE_DASH', '溜め突進ダッシュ (CHARGE_DASH)'],
    ['HOPPING', '連続ホッピング (HOPPING)'],
    ['HOVER_FLOAT', '浮遊ホバリング (HOVER_FLOAT)'],
    ['BLINK_STEP', '瞬間移動ステップ (BLINK_STEP)']
  ],
  motionRuleTrigger: [
    ['TICK', '常時 / 間隔判定 (TICK)'],
    ['DAMAGE', '被ダメージ時 (DAMAGE)'],
    ['ATTACK', '近接攻撃時 (ATTACK)']
  ],
  motionStepKind: [
    ['IMPULSE', '瞬間加速 (IMPULSE)'],
    ['VELOCITY', '継続移動速度 (VELOCITY)'],
    ['NAVIGATE', '経路追従・離脱 (NAVIGATE)'],
    ['HOLD_RANGE', '間合い維持 (HOLD_RANGE)'],
    ['ORBIT', '軌道旋回 (ORBIT)'],
    ['STOP_TELEGRAPH', '溜め・予兆停止 (STOP_TELEGRAPH)'],
    ['IDLE', '待機・硬直 (IDLE)'],
    ['TELEPORT', '瞬間移動 (TELEPORT)'],
    ['FORMULA_VELOCITY', '数式速度ベクトル (FORMULA_VELOCITY)']
  ],
  motionVelocityMode: [
    ['SET', '上書き (SET)'],
    ['ADD', '加算 (ADD)'],
    ['BLEND', '滑らか補間 (BLEND)']
  ],
  motionStepTransition: [
    ['NEXT', '次のステップへ (NEXT)'],
    ['ABORT', 'モーション中断 (ABORT)'],
    ['JUMP_STEP', '指定stepIdへジャンプ (JUMP_STEP)'],
    ['LOOP_STEP', 'このステップを繰り返す (LOOP_STEP)'],
    ['RESTART', '先頭ステップへ戻る (RESTART)']
  ],
  motionActionType: [
    ['PIPELINE', '★ 自由合成パイプライン (PIPELINE: 基準点→対象選択→任意効果列)'],
    ['MELEE_STRIKE', '簡易: 近接強攻撃 (MELEE_STRIKE)'],
    ['CLEAVE_ARC', '簡易: 前方扇状薙ぎ払い (CLEAVE_ARC)'],
    ['AOE_SLAM', '簡易: 周囲/リング衝撃波 (AOE_SLAM)'],
    ['LINE_THRUST', '簡易: 直線貫通突き (LINE_THRUST)'],
    ['PROJECTILE_VOLLEY', '簡易: 弾幕プロジェクタイル (PROJECTILE_VOLLEY)'],
    ['GUN_SHOT', '簡易: 銃撃 (GUN_SHOT)'],
    ['TELEGRAPH', '簡易: 攻撃予兆表示 (TELEGRAPH)'],
    ['SELF_EFFECT', '簡易: 自己回復・バフ (SELF_EFFECT)'],
    ['TRIGGER_ABILITY', '簡易: 既存アビリティ発動 (TRIGGER_ABILITY)']
  ],
  motionActionTrigger: [
    ['ON_START', 'ステップ開始時 (ON_START)'],
    ['ON_END', 'ステップ終了時 (ON_END)'],
    ['ON_CONDITION_MET', '遷移条件達成時 (ON_CONDITION_MET)'],
    ['ON_TICK', '指定tick時 (ON_TICK)'],
    ['EVERY_TICK', '毎tick / 間隔反復 (EVERY_TICK)'],
    ['WHEN_EXPR', '数式条件成立時 (WHEN_EXPR)']
  ],
  motionActionAnchor: [
    ['SELF', 'モブ自身 (SELF)'],
    ['TARGET', 'ターゲット位置 (TARGET)'],
    ['LOCKED_POINT', '記憶座標 (LOCKED_POINT)']
  ],
  motionActionSelector: [
    ['ARC', '前方扇状 (ARC)'],
    ['RING', '円 / ドーナツリング (RING)'],
    ['LINE', '直線回廊 (LINE)'],
    ['CURRENT_TARGET', '現在のターゲット単体 (CURRENT_TARGET)'],
    ['ALL_PLAYERS', '範囲内全プレイヤー (ALL_PLAYERS)'],
    ['SELF', 'モブ自身のみ (SELF)'],
    ['NONE', '対象選択なし (NONE: 座標記憶/変数/演出用)']
  ],
  motionActionSortBy: [
    ['NEAREST', '近い順 (NEAREST)'],
    ['FARTHEST', '遠い順 (FARTHEST)'],
    ['LOWEST_HP', 'HPが低い順 (LOWEST_HP)'],
    ['RANDOM', 'ランダム (RANDOM)']
  ],
  motionActionEffectKind: [
    ['DAMAGE', 'ダメージ (DAMAGE)'],
    ['IMPULSE', '速度・ノックバック・引き寄せ (IMPULSE)'],
    ['POTION', 'ポーション効果 (POTION)'],
    ['IGNITE', '炎上付与 (IGNITE)'],
    ['HEAL', '回復 (HEAL)'],
    ['LOCK_POINT', '現在Anchor座標を記憶 (LOCK_POINT)'],
    ['SET_VAR', 'ローカル変数を更新 (SET_VAR)'],
    ['TELEPORT', 'テレポート (TELEPORT)'],
    ['SPAWN_PROJECTILE', 'プロジェクタイル発射 (SPAWN_PROJECTILE)'],
    ['SPAWN_MOB', 'モブ/デコイ召喚 (SPAWN_MOB)'],
    ['PARTICLE_SHAPE', '形状パーティクル描画 (PARTICLE_SHAPE)'],
    ['SOUND', 'サウンド再生 (SOUND)'],
    ['ABILITY', '既存アビリティ実行 (ABILITY)']
  ],
  motionParticleShape: [
    ['RING', 'リング/円 (RING)'],
    ['ARC', '扇状 (ARC)'],
    ['LINE', '直線 (LINE)'],
    ['POINT', '点/バースト (POINT)']
  ],
  motionTelegraphShape: [
    ['CIRCLE', '円形 (CIRCLE)'],
    ['RING', 'リング/ドーナツ (RING)'],
    ['ARC', '前方扇状 (ARC)'],
    ['LINE', '前方直線 (LINE)']
  ],
  motionAimMode: [
    ['TARGET', 'ターゲット狙い (TARGET)'],
    ['FACING', 'モブの正面/固定方向 (FACING)']
  ],
  roundMidActionTrigger: [
    ['ELAPSED_TICKS', '経過時間 (ELAPSED_TICKS)'],
    ['ZOMBIES_LEFT_LTE', '残りゾンビ数以下 (ZOMBIES_LEFT_LTE)'],
    ['KILLS_IN_ROUND_GTE', 'ラウンド内撃破数以上 (KILLS_IN_ROUND_GTE)'],
    ['WAVE_CLEARED', '指定ウェーブ全滅時 (WAVE_CLEARED)']
  ],
  turretPartRotationMode: [
    ['AUTO', '自動 (AUTO: rotateMinY以上を回転)'],
    ['FIXED', '固定・回転しない (FIXED)'],
    ['YAW', '水平回転のみ (YAW)'],
    ['YAW_PITCH', '水平＋上下回転 (YAW_PITCH)']
  ],
  formulaSpace: [
    ['RELATIVE', '基準点からの相対座標 (RELATIVE)'],
    ['ABSOLUTE', 'ワールド絶対座標 (ABSOLUTE)']
  ],
  mobAttackDamageMode: [
    ['CONFIGURED_ONLY', '設定attackDamageのみ (CONFIGURED_ONLY)'],
    ['INCLUDE_EQUIPMENT', '手持ち装備攻撃力を含む (INCLUDE_EQUIPMENT)']
  ],
  bossBarColor: [
    ['RED', '赤 (RED)'],
    ['PINK', 'ピンク (PINK)'],
    ['BLUE', '青 (BLUE)'],
    ['GREEN', '緑 (GREEN)'],
    ['YELLOW', '黄 (YELLOW)'],
    ['PURPLE', '紫 (PURPLE)'],
    ['WHITE', '白 (WHITE)']
  ],
  bossBarStyle: [
    ['SOLID', '目盛りなし (SOLID)'],
    ['SEGMENTED_6', '6分割 (SEGMENTED_6)'],
    ['SEGMENTED_10', '10分割 (SEGMENTED_10)'],
    ['SEGMENTED_12', '12分割 (SEGMENTED_12)'],
    ['SEGMENTED_20', '20分割 (SEGMENTED_20)']
  ],
  abilityType: ['EXPLOSION', 'DAMAGE_AREA', 'SPAWN_MOBS', 'SPAWN_AT_TARGET', 'SUMMON_DECOYS', 'IGNITE_TARGET', 'POTION_EFFECT', 'BEAM', 'GUN_SHOT', 'PROJECTILE_BURST', 'TELEPORT_TO_TARGET', 'FIRE_TRAIL', 'ACCELERATE', 'DISGUISE_PLAYERS_AS_ZOMBIE', 'LUNGE', 'PULL_TARGET', 'SHOCKWAVE_JUMP', 'BACKSTEP'],
  abilityTrigger: ['DEATH', 'TICK', 'ATTACK', 'DAMAGE', 'PROJECTILE_HIT'],
  legacyMobHooks: ['FIRE_IMMUNE', 'EXPLODE_ON_DEATH', 'IGNITE_TARGET'],
  shopType: [
    ['WEAPON', '武器ショップ (WEAPON)'],
    ['AMMO', '弾薬補充 (AMMO)'],
    ['ARMOR', '防具ショップ (ARMOR)'],
    ['PERK', 'パークショップ (PERK)'],
    ['SKILL', 'スキルショップ (SKILL)'],
    ['REPAIR', '耐久値修理 (REPAIR)'],
    ['ROLE', '役職変更 (ROLE)']
  ],
  victoryConditionType: [
    ['final_round', '最終ラウンドクリア (final_round)'],
    ['total_gold', 'チーム合計ゴールド達成 (total_gold)'],
    ['player_gold', '誰かがゴールド達成 (player_gold)'],
    ['door_opened', '特定のドアを開放 (door_opened)'],
    ['shop_purchased', '特定のショップで購入 (shop_purchased)'],
    ['total_kills', 'チーム合計キル数達成 (total_kills)'],
    ['player_kills', '誰かがキル数達成 (player_kills)'],
    ['survive_time', '指定秒数生存 (survive_time)'],
    ['final_round_survive', '最終ラウンドで指定秒数耐える (final_round_survive)'],
    ['power_enabled', '電源を有効化 (power_enabled)'],
    ['variable', '変数が条件を満たす (variable)']
  ],
  defeatConditionType: [
    ['all_players_down_or_dead', '全員ダウンまたは死亡 (all_players_down_or_dead)'],
    ['time_limit', '制限時間経過 (time_limit)'],
    ['final_round_time_limit', '最終ラウンドの制限時間経過 (final_round_time_limit)'],
    ['total_gold', 'チーム合計ゴールド到達 (total_gold)'],
    ['player_gold', '誰かがゴールド到達 (player_gold)'],
    ['any_player_down', '誰か1人でもダウン/死亡 (any_player_down)'],
    ['any_player_dead', '誰か1人でも死亡 (any_player_dead)'],
    ['door_opened', '特定のドアを開放 (door_opened)'],
    ['mob_breach', '特定エリアへ合計N体侵入 (mob_breach)'],
    ['objective_destroyed', 'ゾンビ目標地点が破壊 (objective_destroyed)'],
    ['variable', '変数が条件を満たす (variable)']
  ],
  goldConditionMode: [
    ['current', '現在の所持ゴールド (current)'],
    ['earned', '累計獲得ゴールド (earned)']
  ],
  repairTarget: [['HELD_ITEM', '手に持っているアイテム (HELD_ITEM)'], ['ALL_ITEMS', '所持中の修理可能な全アイテム (ALL_ITEMS)']],
  purchaseMode: [['AUTO', '自動判定 (AUTO)'], ['SINGLE', '1回限り購入 (SINGLE)'], ['UPGRADE', '段階強化 (UPGRADE)']],
  ammoTarget: [
    ['HELD_WEAPON', '手に持っている銃のみ (HELD_WEAPON)'],
    ['ALL_WEAPONS', '所持している全ての銃 (ALL_WEAPONS)']
  ],
  perkEffectType: [
    ['MAX_HEALTH', '最大HP増加 (MAX_HEALTH)'],
    ['SPEED', '移動速度上昇 (SPEED)'],
    ['POTION_EFFECT', 'ポーション効果常時付与 (POTION_EFFECT)'],
    ['FIRE_BULLETS', '火炎弾化 (FIRE_BULLETS)'],
    ['FROZEN_BULLETS', '凍結・鈍足弾化 (FROZEN_BULLETS)'],
    ['QUICK_FIRE', '連射速度強化 (QUICK_FIRE)'],
    ['FAST_REVIVE', '蘇生時間短縮 (FAST_REVIVE)'],
    ['EXTRA_WEAPON', '追加武器スロット解放 (EXTRA_WEAPON)'],
    ['ACCURACY', '命中精度向上 (ACCURACY)'],
    ['DAMAGE_MULTIPLIER', '銃ダメージ倍率強化 (DAMAGE_MULTIPLIER)'],
    ['DAMAGE_BONUS', '銃ダメージ固定加算 (DAMAGE_BONUS)'],
    ['RELOAD_SPEED', 'リロード速度短縮 (RELOAD_SPEED)'],
    ['BURST_COUNT', 'バースト発射数増加 (BURST_COUNT)'],
    ['BURST_INTERVAL', 'バースト間隔調整 (BURST_INTERVAL)'],
    ['PELLET_COUNT', '散弾ペレット数増加 (PELLET_COUNT)'],
    ['PIERCE_COUNT', '貫通数増加 (PIERCE_COUNT)'],
    ['RANGE_MULTIPLIER', '射程倍率強化 (RANGE_MULTIPLIER)'],
    ['KNOCKBACK_MULTIPLIER', 'ノックバック倍率 (KNOCKBACK_MULTIPLIER)'],
    ['HEADSHOT_DAMAGE_MULTIPLIER', 'HSダメージ倍率強化 (HEADSHOT_DAMAGE_MULTIPLIER)'],
    ['GOLD_MULTIPLIER', '獲得ゴールド倍率 (GOLD_MULTIPLIER)'],
    ['NO_AMMO_CONSUME', '確率で弾薬無消費 (NO_AMMO_CONSUME)'],
    ['SELF_REVIVE', '致命傷時に自己蘇生 (SELF_REVIVE)']
  ],
  skillType: [
    ['HEAL', '周囲回復 (HEAL)'],
    ['LIGHTNING', '周囲落雷 (LIGHTNING)'],
    ['CUSTOM', 'カスタム効果のみ実行 (CUSTOM)']
  ],
  skillEffectType: [
    ['HEAL', 'HP回復 (HEAL)'],
    ['LIGHTNING', '落雷ダメージ (LIGHTNING)'],
    ['AOE_DAMAGE', '範囲ダメージ (AOE_DAMAGE)'],
    ['EXPLOSION', '爆発ダメージ＆演出 (EXPLOSION)'],
    ['IGNITE', '炎上付与 (IGNITE)'],
    ['DAMAGE_OVER_TIME', '継続ダメージ (DAMAGE_OVER_TIME)'],
    ['KNOCKBACK', 'ノックバック吹飛ばし (KNOCKBACK)'],
    ['POTION_EFFECT', 'ポーション効果付与 (POTION_EFFECT)'],
    ['DASH', '前方ダッシュ移動 (DASH)'],
    ['REFILL_AMMO', '弾薬補充 (REFILL_AMMO)'],
    ['REVIVE_NEARBY', '周囲の味方を即時蘇生 (REVIVE_NEARBY)'],
    ['DAMAGE_MULTIPLIER', '時限：銃ダメージ倍率 (DAMAGE_MULTIPLIER)'],
    ['DAMAGE_BONUS', '時限：銃ダメージ加算 (DAMAGE_BONUS)'],
    ['QUICK_FIRE', '時限：連射速度強化 (QUICK_FIRE)'],
    ['RELOAD_SPEED', '時限：リロード短縮 (RELOAD_SPEED)'],
    ['ACCURACY', '時限：精度向上 (ACCURACY)'],
    ['BURST_COUNT', '時限：バースト数増加 (BURST_COUNT)'],
    ['BURST_INTERVAL', '時限：バースト間隔変更 (BURST_INTERVAL)'],
    ['PELLET_COUNT', '時限：ペレット数増加 (PELLET_COUNT)'],
    ['PIERCE_COUNT', '時限：貫通数増加 (PIERCE_COUNT)'],
    ['RANGE_MULTIPLIER', '時限：射程倍率 (RANGE_MULTIPLIER)'],
    ['KNOCKBACK_MULTIPLIER', '時限：ノックバック倍率 (KNOCKBACK_MULTIPLIER)'],
    ['HEADSHOT_DAMAGE_MULTIPLIER', '時限：HSダメージ倍率 (HEADSHOT_DAMAGE_MULTIPLIER)'],
    ['GOLD_MULTIPLIER', '時限：ゴールド倍率 (GOLD_MULTIPLIER)'],
    ['FIRE_BULLETS', '時限：火炎弾化 (FIRE_BULLETS)'],
    ['FROZEN_BULLETS', '時限：凍結弾化 (FROZEN_BULLETS)'],
    ['NO_AMMO_CONSUME', '時限：弾薬無消費 (NO_AMMO_CONSUME)'],
    ['SELF_REVIVE', '時限：自己蘇生付与 (SELF_REVIVE)'],
    ['TERRAIN_PLACE', '地形・壁・建築を設置 (TERRAIN_PLACE)'],
    ['PLACE_TURRET', '自動射撃タレットを設置 (PLACE_TURRET)'],
    ['SET_VAR', '変数に値を代入 (SET_VAR)'],
    ['ADD_VAR', '数値変数に加算 (ADD_VAR)'],
    ['SUB_VAR', '数値変数から減算 (SUB_VAR)'],
    ['TOGGLE_VAR', 'フラグ変数を反転 (TOGGLE_VAR)']
  ],
  skillEffectTarget: [
    ['SELF', '自分のみ (SELF)'],
    ['ALLIES', '味方のみ (ALLIES)'],
    ['PLAYERS', '自分＋味方 (PLAYERS)'],
    ['MOBS', '敵モブ (MOBS)'],
    ['ALL', '全体 (ALL)']
  ],
  teamOptionType: [
    ['AMMO_SUPPLY', 'チーム全員の弾薬全補充 (AMMO_SUPPLY)'],
    ['FULL_REVIVE', '全員即時蘇生 (FULL_REVIVE)'],
    ['DRAGON_WRATH', 'ドラゴンズラス範囲落雷 (DRAGON_WRATH)'],
    ['CUSTOM', 'カスタム効果のみ実行 (CUSTOM)']
  ],
  slotFullPolicy: [
    ['REPLACE_HELD', '手に持っている銃と入替 (REPLACE_HELD)'],
    ['REPLACE_FIRST', '最初のスロットと入替 (REPLACE_FIRST)'],
    ['REJECT', 'スロット満杯時は受取拒否 (REJECT)']
  ],
  powerUpType: [
    ['MAX_AMMO', '全員弾薬全回復 (MAX_AMMO)'],
    ['INSTA_KILL', '時限：モブ即死 (INSTA_KILL)'],
    ['DOUBLE_GOLD', '時限：ゴールド2倍 (DOUBLE_GOLD)'],
    ['CARPENTER', '全窓修復＋ゴールド (CARPENTER)'],
    ['BONUS_GOLD', 'ボーナスゴールド付与 (BONUS_GOLD)'],
    ['CUSTOM', 'カスタム効果のみ実行 (CUSTOM)']
  ],
  powerUpEffectType: [
    ['MAX_AMMO', '全員弾薬全回復 (MAX_AMMO)'],
    ['INSTA_KILL', '時限：モブ即死 (INSTA_KILL)'],
    ['DOUBLE_GOLD', '時限：ゴールド2倍 (DOUBLE_GOLD)'],
    ['CARPENTER', '全バリケード修復 (CARPENTER)'],
    ['BONUS_GOLD', 'ボーナスゴールド付与 (BONUS_GOLD)'],
    ['HEAL', 'HP回復 (HEAL)'],
    ['AOE_DAMAGE', '範囲ダメージ (AOE_DAMAGE)'],
    ['EXPLOSION', '爆発ダメージ (EXPLOSION)'],
    ['IGNITE', '炎上付与 (IGNITE)'],
    ['DAMAGE_OVER_TIME', '継続ダメージ (DAMAGE_OVER_TIME)'],
    ['KNOCKBACK', 'ノックバック (KNOCKBACK)'],
    ['NUKE', '周囲の敵を一掃 (NUKE)'],
    ['REVIVE_ALL', 'ダウン/死亡味方を全員蘇生 (REVIVE_ALL)'],
    ['POTION_EFFECT', 'ポーション効果付与 (POTION_EFFECT)'],
    ['DAMAGE_MULTIPLIER', '時限：銃ダメージ倍率 (DAMAGE_MULTIPLIER)'],
    ['DAMAGE_BONUS', '時限：銃ダメージ加算 (DAMAGE_BONUS)'],
    ['QUICK_FIRE', '時限：連射速度強化 (QUICK_FIRE)'],
    ['RELOAD_SPEED', '時限：リロード短縮 (RELOAD_SPEED)'],
    ['ACCURACY', '時限：精度向上 (ACCURACY)'],
    ['BURST_COUNT', '時限：バースト数増加 (BURST_COUNT)'],
    ['BURST_INTERVAL', '時限：バースト間隔変更 (BURST_INTERVAL)'],
    ['PELLET_COUNT', '時限：ペレット数増加 (PELLET_COUNT)'],
    ['PIERCE_COUNT', '時限：貫通数増加 (PIERCE_COUNT)'],
    ['RANGE_MULTIPLIER', '時限：射程倍率 (RANGE_MULTIPLIER)'],
    ['KNOCKBACK_MULTIPLIER', '時限：ノックバック倍率 (KNOCKBACK_MULTIPLIER)'],
    ['HEADSHOT_DAMAGE_MULTIPLIER', '時限：HSダメージ倍率 (HEADSHOT_DAMAGE_MULTIPLIER)'],
    ['GOLD_MULTIPLIER', '時限：ゴールド倍率 (GOLD_MULTIPLIER)'],
    ['FIRE_BULLETS', '時限：火炎弾化 (FIRE_BULLETS)'],
    ['FROZEN_BULLETS', '時限：凍結弾化 (FROZEN_BULLETS)'],
    ['NO_AMMO_CONSUME', '時限：弾薬無消費 (NO_AMMO_CONSUME)'],
    ['SELF_REVIVE', '時限：自己蘇生付与 (SELF_REVIVE)'],
    ['SET_VAR', '変数に値を代入 (SET_VAR)'],
    ['ADD_VAR', '数値変数に加算 (ADD_VAR)'],
    ['SUB_VAR', '数値変数から減算 (SUB_VAR)'],
    ['TOGGLE_VAR', 'フラグ変数を反転 (TOGGLE_VAR)']
  ],
  powerUpEffectTarget: [
    ['TEAM', 'チーム全体 (TEAM)'],
    ['COLLECTOR', '取得/発動者のみ (COLLECTOR)'],
    ['MOBS', '敵モブ (MOBS)'],
    ['ALL', '全体 (ALL)']
  ],
  oneTimeScope: [
    ['NONE', '何度でも使用可能 (NONE)'],
    ['ARENA', '試合中チームで1回限り (ARENA)'],
    ['PLAYER', 'プレイヤーごとに1回限り (PLAYER)']
  ],
  scriptedActionType: [
    ['MESSAGE', 'チャットメッセージ送信 (MESSAGE)'],
    ['GOLD', 'ゴールド増減 (GOLD)'],
    ['RANDOM_GOLD', 'ランダムゴールド付与 (RANDOM_GOLD)'],
    ['POTION', 'ポーション効果付与 (POTION)'],
    ['TELEPORT', 'テレポート (TELEPORT)'],
    ['SOUND', '効果音を再生 (SOUND)'],
    ['TITLE', 'タイトル表示 (TITLE)'],
    ['TERRAIN_PLACE', '地形を設置・発動 (TERRAIN_PLACE)'],
    ['TERRAIN_TOGGLE', '地形の設置/撤去を切替 (TERRAIN_TOGGLE)'],
    ['TERRAIN_REVERT', '地形を撤去・復元 (TERRAIN_REVERT)'],
    ['SET_VAR', '変数に値を代入 (SET_VAR)'],
    ['ADD_VAR', '数値変数に加算 (ADD_VAR)'],
    ['SUB_VAR', '数値変数から減算 (SUB_VAR)'],
    ['TOGGLE_VAR', 'フラグ変数を反転 (TOGGLE_VAR)']
  ],
  terrainSourceType: [
    ['BOX', '範囲ブロック (BOX)'],
    ['TEMPLATE', '建築アセット (TEMPLATE)']
  ],
  terrainBuildOrder: [
    ['INSTANT', '一括即時設置 (INSTANT)'],
    ['BOTTOM_UP', '下から上へ順に設置 (BOTTOM_UP)'],
    ['TOP_DOWN', '上から下へ順に設置 (TOP_DOWN)'],
    ['DIRECTIONAL', '奥へ順に設置 (DIRECTIONAL)'],
    ['RANDOM_ORDER', 'ランダム順に設置 (RANDOM_ORDER)']
  ],
  terrainPlacementFilter: [
    ['AIR_ONLY', '空気ブロックのみ置換・安全 (AIR_ONLY)'],
    ['WHITELIST', '指定ブロックのみ置換 (WHITELIST)'],
    ['BLACKLIST', '指定ブロック以外を置換 (BLACKLIST)'],
    ['ANY', 'すべてのブロックを上書き (ANY)']
  ],
  terrainLifecycleType: [
    ['PERMANENT', '試合終了まで維持 (PERMANENT)'],
    ['DURATION', '時限消滅 (DURATION)'],
    ['DURABILITY', '耐久値・破壊/修復 (DURABILITY)'],
    ['TOGGLE', '開閉トグル (TOGGLE)'],
    ['ROUND_COUNT', 'ラウンド経過で消滅 (ROUND_COUNT)']
  ],
  terrainTemplateRotation: [
    ['NONE', '回転なし (NONE)'],
    ['CW_90', '時計回り90度 (CW_90)'],
    ['CW_180', '180度回転 (CW_180)'],
    ['CW_270', '時計回り270度 (CW_270)'],
    ['PLAYER_FACING', 'プレイヤーの向きに合わせる (PLAYER_FACING)']
  ],
  terrainPlacementMode: [
    ['LOOK_AT', '視線の先 (LOOK_AT)'],
    ['FEET', '自分の足元 (FEET)'],
    ['AROUND', '周囲ランダム位置 (AROUND)'],
    ['FIXED', '固定座標 (FIXED)']
  ],
  weaponTerrainPlacementMode: [
    ['HIT', '着弾地点 (HIT)'],
    ['LOOK_AT', '視線の先 (LOOK_AT)'],
    ['FEET', '自分の足元 (FEET)'],
    ['AROUND', '周囲ランダム位置 (AROUND)'],
    ['FIXED', '固定座標 (FIXED)']
  ],
  boundaryBehavior: [
    ['CANCEL', '移動をキャンセルして引き戻す (CANCEL)'],
    ['TELEPORT_TO_SPAWN', 'スポーン地点へ戻す (TELEPORT_TO_SPAWN)'],
    ['ELIMINATE', '境界外で即脱落 (ELIMINATE)']
  ],
  ammoPolicy: [
    ['KEEP', '死亡前の残弾を維持 (KEEP)'],
    ['FULL_REFILL', '全武器の弾薬を全回復 (FULL_REFILL)'],
    ['PARTIAL_REFILL', '一定割合のみ補充 (PARTIAL_REFILL)']
  ],
  goldPolicy: [
    ['KEEP', '所持ゴールドを維持 (KEEP)'],
    ['LOSE_ALL', '所持ゴールドを全没収 (LOSE_ALL)']
  ],
  weaponPolicy: [
    ['KEEP', '所持武器を維持 (KEEP)'],
    ['REMOVE_ALL', '所持武器をすべて没収 (REMOVE_ALL)']
  ],
  headshotMode: [
    ['RELATIVE_Y', '身長に対する高さ割合 (RELATIVE_Y)'],
    ['EYE_DISTANCE', '基準高さからの上下幅 (EYE_DISTANCE)'],
    ['SPHERE', '弱点位置からの半径球 (SPHERE)']
  ],
  headshotAnchor: [
    ['EYE', 'モブの目の位置基準 (EYE)'],
    ['FEET', 'モブの足元基準 (FEET)']
  ],
  lbMetric: [
    ['wins', '勝利回数 (wins)'],
    ['losses', '敗北回数 (losses)'],
    ['rounds', '累計クリアラウンド数 (rounds)'],
    ['kills', '累計キル数 (kills)'],
    ['knocks', '累計ダウン回数 (knocks)'],
    ['deaths', '累計死亡回数 (deaths)'],
    ['shots_fired', '累計発射数 (shots_fired)'],
    ['hits', '累計命中数 (hits)'],
    ['headshots', '累計ヘッドショット数 (headshots)'],
    ['players_revived', '味方を蘇生した回数 (players_revived)'],
    ['revives_received', '蘇生された回数 (revives_received)'],
    ['highest_round', '最高到達ラウンド (highest_round)'],
    ['fastest_win', '最速クリアタイム (fastest_win)'],
    ['fastest_round_10', 'R10到達最速タイム (fastest_round_10)'],
    ['fastest_round_20', 'R20到達最速タイム (fastest_round_20)']
  ],
  lbPeriod: [
    ['lifetime', '全期間 (lifetime)'],
    ['monthly', '月間 (monthly)'],
    ['weekly', '週間 (weekly)'],
    ['daily', '日間 (daily)']
  ],
  lbClickAction: [['period', '期間切替 (period)'], ['difficulty', '難易度切替 (difficulty)']],
  equipSlots: ['mainhand', 'offhand'],
  armorSlots: ['helmet', 'chestplate', 'leggings', 'boots'],
  entityTypes: ['ZOMBIE', 'HUSK', 'DROWNED', 'ZOMBIFIED_PIGLIN', 'SKELETON', 'STRAY', 'WITHER_SKELETON', 'SPIDER', 'CAVE_SPIDER', 'WOLF', 'BLAZE', 'MAGMA_CUBE', 'SLIME', 'ENDERMAN', 'ENDERMITE', 'GUARDIAN', 'ELDER_GUARDIAN', 'SILVERFISH', 'CREEPER', 'VINDICATOR', 'PILLAGER', 'RAVAGER', 'IRON_GOLEM', 'WITHER', 'MANNEQUIN']
};

const SUGGESTIONS = {
  materials: ['PLAYER_HEAD', 'WOODEN_HOE', 'STONE_HOE', 'IRON_HOE', 'GOLDEN_HOE', 'DIAMOND_HOE', 'NETHERITE_HOE', 'IRON_SWORD', 'DIAMOND_SWORD', 'WOODEN_AXE', 'STONE_AXE', 'IRON_AXE', 'FLINT_AND_STEEL', 'BLAZE_ROD', 'STICK', 'BONE', 'SUGAR', 'REDSTONE', 'GOLDEN_APPLE', 'BLAZE_POWDER', 'SNOWBALL', 'CLOCK', 'CHEST', 'NETHER_STAR', 'GOLD_INGOT', 'GOLD_BLOCK', 'ARROW', 'OAK_SLAB', 'OAK_PLANKS', 'TNT', 'TOTEM_OF_UNDYING', 'AMETHYST_SHARD', 'LEATHER_HELMET', 'LEATHER_CHESTPLATE', 'LEATHER_LEGGINGS', 'LEATHER_BOOTS', 'COPPER_HELMET', 'COPPER_CHESTPLATE', 'COPPER_LEGGINGS', 'COPPER_BOOTS', 'GOLDEN_HELMET', 'GOLDEN_CHESTPLATE', 'GOLDEN_LEGGINGS', 'GOLDEN_BOOTS', 'CHAINMAIL_HELMET', 'CHAINMAIL_CHESTPLATE', 'CHAINMAIL_LEGGINGS', 'CHAINMAIL_BOOTS', 'IRON_HELMET', 'IRON_CHESTPLATE', 'IRON_LEGGINGS', 'IRON_BOOTS', 'DIAMOND_HELMET', 'DIAMOND_CHESTPLATE', 'DIAMOND_LEGGINGS', 'DIAMOND_BOOTS', 'NETHERITE_HELMET', 'NETHERITE_CHESTPLATE', 'NETHERITE_LEGGINGS', 'NETHERITE_BOOTS'],
  sounds: ['ENTITY_FIREWORK_ROCKET_BLAST', 'ENTITY_FIREWORK_ROCKET_LARGE_BLAST', 'ENTITY_IRON_GOLEM_HURT', 'ENTITY_GENERIC_EXPLODE', 'ENTITY_WITHER_SPAWN', 'ENTITY_ENDER_DRAGON_DEATH', 'ENTITY_LIGHTNING_BOLT_THUNDER', 'BLOCK_NOTE_BLOCK_HAT', 'ENTITY_EXPERIENCE_ORB_PICKUP', 'UI_TOAST_CHALLENGE_COMPLETE', 'ITEM_TOTEM_USE', 'ENTITY_PLAYER_LEVELUP'],
  particles: ['CRIT', 'ELECTRIC_SPARK', 'FLAME', 'SMOKE', 'LARGE_SMOKE', 'EXPLOSION', 'EXPLOSION_EMITTER', 'ENCHANT', 'DUST', 'ENTITY_EFFECT', 'TINTED_LEAVES', 'DUST_COLOR_TRANSITION', 'HEART', 'SOUL_FIRE_FLAME', 'WITCH'],
  particleColors: ['#FF0000', '#FF8800', '#FFFF00', '#00FF00', '#00FFFF', '#0088FF', '#AA00FF', '#FF00AA', '#FFFFFF', 'RANDOM'],
  potions: ['SPEED', 'SLOWNESS', 'HASTE', 'MINING_FATIGUE', 'STRENGTH', 'INSTANT_HEALTH', 'INSTANT_DAMAGE', 'JUMP_BOOST', 'NAUSEA', 'REGENERATION', 'RESISTANCE', 'FIRE_RESISTANCE', 'WATER_BREATHING', 'INVISIBILITY', 'BLINDNESS', 'NIGHT_VISION', 'HUNGER', 'WEAKNESS', 'POISON', 'WITHER', 'HEALTH_BOOST', 'ABSORPTION', 'SATURATION', 'GLOWING', 'LEVITATION', 'SLOW_FALLING'],
  attributes: ['MOVEMENT_SPEED', 'ATTACK_SPEED', 'ATTACK_DAMAGE', 'MAX_HEALTH', 'ARMOR', 'ARMOR_TOUGHNESS', 'KNOCKBACK_RESISTANCE', 'SCALE', 'GRAVITY', 'JUMP_STRENGTH', 'STEP_HEIGHT'],
  fireModes: ['SINGLE', 'PROJECTILE_EFFECT', 'SPECIAL']
};

function populateDatalists() {
  const map = {
    'dl-materials': SUGGESTIONS.materials,
    'dl-entities': ENUMS.entityTypes,
    'dl-sounds': SUGGESTIONS.sounds,
    'dl-particles': SUGGESTIONS.particles,
    'dl-particle-colors': SUGGESTIONS.particleColors,
    'dl-potions': SUGGESTIONS.potions,
    'dl-attributes': SUGGESTIONS.attributes,
    'dl-firemodes': SUGGESTIONS.fireModes
  };
  Object.entries(map).forEach(([id, items]) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = items.map(v => `<option value="${esc(v)}">`).join('');
  });
}

// ---------------------------------------------------------------------------
// Utilities & Defaults
// ---------------------------------------------------------------------------
const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ticks = v => `${Number(v || 0)} tick (${(Number(v || 0) / 20).toFixed(2)}秒)`;
const nextId = (prefix, ids) => { let n = 1; while (ids.includes(`${prefix}_${n}`)) n++; return `${prefix}_${n}`; };

