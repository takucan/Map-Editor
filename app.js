/* Zombies Map Studio — Complete GUI MapProjectConfig v1 Editor (no raw JSON required). */
'use strict';

const app = document.querySelector('#app');
const toastRegion = document.querySelector('#toastRegion');
const modalRoot = document.querySelector('#modalRoot');

const DRAFT_STORAGE_KEY = 'zombies-map-studio-project-draft-v1';
const PASTE_API = 'https://dpaste.com/api/v2/';
const PASTE_ORIGIN = 'https://dpaste.com';

const state = {
  project: null,       // Active view project (base or merged advanced difficulty/role view)
  baseProject: null,   // Canonical base MapProjectConfig (always serialized/saved)
  activeDifficultyId: '', // '' = base difficulty, non-empty = selected difficulty
  activeRoleId: '',       // '' = no role, non-empty = selected role (combined with activeDifficultyId for Role x Difficulty)
  original: null,
  filename: '',
  shared: {
    weapons: [], ultimates: [], perks: [], skills: [], armorTiers: [],
    luckyChests: [], powerUps: [], powerUpRoundPatternDefinitions: [], mobs: [], roundSets: [],
    effectPresets: []
  },
  view: 'overview',
  subtabs: {
    weapons: 'weapons',
    facilities: 'shops',
    progression: 'armorTiers',
    spatial: 'basic'
  },
  selected: {},
  selectedIndices: { rounds: 0 },
  query: '',
  sort: 'default',
  detailMode: false,
  roleMatrixDetailed: false,
  accordionState: {},
  history: [],
  future: [],
  lastIssues: { errors: [], warnings: [] }
};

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
  attributeSlot: ['MAINHAND', 'OFFHAND', 'HAND', 'ANY', 'HEAD', 'CHEST', 'LEGS', 'FEET', 'ARMOR'],
  projectileType: ['DEFAULT', 'NONE', 'SHOTGUN_SMOKE', 'DOUBLE_BARREL_LAVA', 'RAINBOW_DUST', 'ZAPPER_MAGIC'],
  mobTargetRule: ['NEAREST_ALIVE', 'RANDOM_ALIVE', 'LOWEST_HEALTH', 'NONE'],
  mobAiType: ['VANILLA', 'NO_AI', 'CUSTOM_CHASE', 'BOSS'],
  mobAttackDamageMode: [
    ['CONFIGURED_ONLY', 'CONFIGURED_ONLY (設定attackDamageのみ)'],
    ['INCLUDE_EQUIPMENT', 'INCLUDE_EQUIPMENT (手持ち装備攻撃力を含む)']
  ],
  bossBarColor: ['PINK', 'BLUE', 'RED', 'GREEN', 'YELLOW', 'PURPLE', 'WHITE'],
  bossBarStyle: ['SOLID', 'SEGMENTED_6', 'SEGMENTED_10', 'SEGMENTED_12', 'SEGMENTED_20'],
  abilityType: ['EXPLOSION', 'DAMAGE_AREA', 'SPAWN_MOBS', 'SPAWN_AT_TARGET', 'SUMMON_DECOYS', 'IGNITE_TARGET', 'POTION_EFFECT', 'BEAM', 'GUN_SHOT', 'PROJECTILE_BURST', 'TELEPORT_TO_TARGET', 'FIRE_TRAIL', 'ACCELERATE', 'DISGUISE_PLAYERS_AS_ZOMBIE'],
  abilityTrigger: ['DEATH', 'TICK', 'ATTACK', 'DAMAGE', 'PROJECTILE_HIT'],
  legacyMobHooks: ['FIRE_IMMUNE', 'EXPLODE_ON_DEATH', 'IGNITE_TARGET'],
  shopType: ['WEAPON', 'AMMO', 'ARMOR', 'PERK', 'SKILL', 'REPAIR', 'ROLE'],
  victoryConditionType: [
    ['final_round', 'final_round (最終ラウンドクリア)'],
    ['total_gold', 'total_gold (チーム合計ゴールド達成)'],
    ['player_gold', 'player_gold (誰かがゴールド達成)'],
    ['door_opened', 'door_opened (特定のドアを開放)'],
    ['shop_purchased', 'shop_purchased (特定のショップで購入)'],
    ['total_kills', 'total_kills (チーム合計キル数達成)'],
    ['player_kills', 'player_kills (誰かがキル数達成)'],
    ['survive_time', 'survive_time (指定秒数生存)'],
    ['final_round_survive', 'final_round_survive (最終ラウンドで指定秒数耐える)'],
    ['power_enabled', 'power_enabled (電源を有効化)']
  ],
  defeatConditionType: [
    ['all_players_down_or_dead', 'all_players_down_or_dead (全員ダウンまたは死亡)'],
    ['time_limit', 'time_limit (制限時間経過)'],
    ['final_round_time_limit', 'final_round_time_limit (最終ラウンドの制限時間経過)'],
    ['total_gold', 'total_gold (チーム合計ゴールド到達)'],
    ['player_gold', 'player_gold (誰かがゴールド到達)'],
    ['any_player_down', 'any_player_down (誰か1人でもダウン/死亡)'],
    ['any_player_dead', 'any_player_dead (誰か1人でも死亡)'],
    ['door_opened', 'door_opened (特定のドアを開放)']
  ],
  goldConditionMode: [
    ['current', 'current (現在の所持ゴールド)'],
    ['earned', 'earned (累計獲得ゴールド)']
  ],
  repairTarget: [['HELD_ITEM', 'HELD_ITEM (手に持っているアイテム)'], ['ALL_ITEMS', 'ALL_ITEMS (所持中の修理可能な全アイテム)']],
  purchaseMode: [['AUTO', 'AUTO (自動判定)'], ['SINGLE', 'SINGLE (1回購入)'], ['UPGRADE', 'UPGRADE (段階強化)']],
  ammoTarget: ['HELD_WEAPON', 'ALL_WEAPONS'],
  perkEffectType: [
    'MAX_HEALTH', 'SPEED', 'POTION_EFFECT', 'FIRE_BULLETS', 'FROZEN_BULLETS', 'QUICK_FIRE', 'FAST_REVIVE',
    'EXTRA_WEAPON', 'ACCURACY', 'DAMAGE_MULTIPLIER', 'DAMAGE_BONUS', 'RELOAD_SPEED', 'BURST_COUNT',
    'BURST_INTERVAL', 'PELLET_COUNT', 'PIERCE_COUNT', 'RANGE_MULTIPLIER', 'KNOCKBACK_MULTIPLIER',
    'HEADSHOT_DAMAGE_MULTIPLIER', 'GOLD_MULTIPLIER', 'NO_AMMO_CONSUME', 'SELF_REVIVE'
  ],
  skillType: ['HEAL', 'LIGHTNING', 'CUSTOM'],
  skillEffectType: [
    'HEAL', 'LIGHTNING', 'AOE_DAMAGE', 'EXPLOSION', 'IGNITE', 'DAMAGE_OVER_TIME', 'KNOCKBACK', 'POTION_EFFECT', 'DASH', 'REFILL_AMMO', 'REVIVE_NEARBY',
    'DAMAGE_MULTIPLIER', 'DAMAGE_BONUS', 'QUICK_FIRE', 'RELOAD_SPEED', 'ACCURACY', 'BURST_COUNT',
    'BURST_INTERVAL', 'PELLET_COUNT', 'PIERCE_COUNT', 'RANGE_MULTIPLIER', 'KNOCKBACK_MULTIPLIER',
    'HEADSHOT_DAMAGE_MULTIPLIER', 'GOLD_MULTIPLIER', 'FIRE_BULLETS', 'FROZEN_BULLETS', 'NO_AMMO_CONSUME', 'SELF_REVIVE', 'TERRAIN_PLACE'
  ],
  skillEffectTarget: [
    ['SELF', 'SELF (自分のみ)'],
    ['ALLIES', 'ALLIES (味方のみ)'],
    ['PLAYERS', 'PLAYERS (自分＋味方)'],
    ['MOBS', 'MOBS (敵モブ)'],
    ['ALL', 'ALL (全体)']
  ],
  teamOptionType: ['AMMO_SUPPLY', 'FULL_REVIVE', 'DRAGON_WRATH', 'CUSTOM'],
  slotFullPolicy: ['REPLACE_HELD', 'REPLACE_FIRST', 'REJECT'],
  powerUpType: ['MAX_AMMO', 'INSTA_KILL', 'DOUBLE_GOLD', 'CARPENTER', 'BONUS_GOLD', 'CUSTOM'],
  powerUpEffectType: [
    'MAX_AMMO', 'INSTA_KILL', 'DOUBLE_GOLD', 'CARPENTER', 'BONUS_GOLD', 'HEAL', 'AOE_DAMAGE', 'EXPLOSION', 'IGNITE', 'DAMAGE_OVER_TIME', 'KNOCKBACK', 'NUKE',
    'REVIVE_ALL', 'POTION_EFFECT', 'DAMAGE_MULTIPLIER', 'DAMAGE_BONUS', 'QUICK_FIRE', 'RELOAD_SPEED',
    'ACCURACY', 'BURST_COUNT', 'BURST_INTERVAL', 'PELLET_COUNT', 'PIERCE_COUNT', 'RANGE_MULTIPLIER',
    'KNOCKBACK_MULTIPLIER', 'HEADSHOT_DAMAGE_MULTIPLIER', 'GOLD_MULTIPLIER', 'FIRE_BULLETS',
    'FROZEN_BULLETS', 'NO_AMMO_CONSUME', 'SELF_REVIVE'
  ],
  powerUpEffectTarget: [
    ['TEAM', 'TEAM (チーム全体)'],
    ['COLLECTOR', 'COLLECTOR (取得/発動者のみ)'],
    ['MOBS', 'MOBS (敵モブ)'],
    ['ALL', 'ALL (全体)']
  ],
  oneTimeScope: ['NONE', 'ARENA', 'PLAYER'],
  scriptedActionType: ['MESSAGE', 'GOLD', 'RANDOM_GOLD', 'POTION', 'TELEPORT', 'SOUND', 'TITLE', 'TERRAIN_PLACE', 'TERRAIN_TOGGLE', 'TERRAIN_REVERT'],
  terrainSourceType: [
    ['BOX', 'BOX (範囲ボックス)'],
    ['TEMPLATE', 'TEMPLATE (アセット配置)'],
    ['PROCEDURAL', 'PROCEDURAL (ランダム生成)']
  ],
  terrainBuildOrder: ['INSTANT', 'BOTTOM_UP', 'TOP_DOWN', 'DIRECTIONAL', 'RANDOM_ORDER'],
  terrainPlacementFilter: ['AIR_ONLY', 'WHITELIST', 'BLACKLIST', 'ANY'],
  terrainLifecycleType: [
    ['PERMANENT', 'PERMANENT (試合終了まで維持)'],
    ['DURATION', 'DURATION (時限消滅)'],
    ['DURABILITY', 'DURABILITY (耐久値・破壊/修復)'],
    ['TOGGLE', 'TOGGLE (開閉トグル)'],
    ['ROUND_COUNT', 'ROUND_COUNT (ラウンド経過で消滅)']
  ],
  terrainTemplateRotation: ['NONE', 'CW_90', 'CW_180', 'CW_270', 'PLAYER_FACING'],
  terrainPlacementMode: [
    ['LOOK_AT', 'LOOK_AT (視線の先)'],
    ['FEET', 'FEET (自分の足元)'],
    ['AROUND', 'AROUND (周囲ランダム位置)'],
    ['FIXED', 'FIXED (固定座標)']
  ],
  weaponTerrainPlacementMode: [
    ['HIT', 'HIT (着弾地点)'],
    ['LOOK_AT', 'LOOK_AT (視線の先)'],
    ['FEET', 'FEET (自分の足元)'],
    ['AROUND', 'AROUND (周囲ランダム位置)'],
    ['FIXED', 'FIXED (固定座標)']
  ],
  boundaryBehavior: ['CANCEL', 'TELEPORT_TO_SPAWN', 'ELIMINATE'],
  ammoPolicy: ['KEEP', 'FULL_REFILL', 'PARTIAL_REFILL'],
  goldPolicy: ['KEEP', 'LOSE_ALL'],
  weaponPolicy: ['KEEP', 'REMOVE_ALL'],
  headshotMode: [
    ['RELATIVE_Y', 'RELATIVE_Y (身長に対する高さ割合)'],
    ['EYE_DISTANCE', 'EYE_DISTANCE (基準高さからの上下幅)'],
    ['SPHERE', 'SPHERE (弱点位置からの半径球)']
  ],
  headshotAnchor: [
    ['EYE', 'EYE (モブの目の位置基準)'],
    ['FEET', 'FEET (モブの足元基準)']
  ],
  lbMetric: ['wins', 'losses', 'rounds', 'kills', 'knocks', 'deaths', 'shots_fired', 'hits', 'headshots', 'players_revived', 'revives_received', 'highest_round', 'fastest_win', 'fastest_round_10', 'fastest_round_20'],
  lbPeriod: ['lifetime', 'monthly', 'weekly', 'daily'],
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

function pathGet(obj, path) {
  if (!path) return obj;
  return path.split('.').reduce((cur, k) => (cur == null ? undefined : cur[k]), obj);
}

function pathSet(obj, path, value) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (cur[k] == null || typeof cur[k] !== 'object') {
      cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    }
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
}

function pathDelete(obj, path) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (cur == null || typeof cur !== 'object') return;
    cur = cur[keys[i]];
  }
  if (cur == null || typeof cur !== 'object') return;
  const last = keys[keys.length - 1];
  if (Array.isArray(cur) && /^\d+$/.test(last)) {
    const idx = Number(last);
    if (idx >= 0 && idx < cur.length) cur.splice(idx, 1);
  } else {
    delete cur[last];
  }
}

const contentArr = key => (state.project?.content?.[key] ?? []);
const spatialArr = key => (state.project?.spatial?.[key] ?? []);
const ensureContentArr = key => { state.project.content[key] ??= []; return state.project.content[key]; };
const ensureSpatialArr = key => { state.project.spatial[key] ??= []; return state.project.spatial[key]; };

function defaultLocation(world) {
  return { world: world || state.project?.spatial?.world || 'world', x: 0.5, y: 64, z: 0.5, yaw: 0, pitch: 0 };
}

function defaultHologram(yOffset = 1.25) {
  return { enabled: true, yOffset, lineSpacing: 0.25 };
}

function defaultWeapon(weaponId = 'pistol') {
  return {
    weaponId, displayName: weaponId === 'pistol' ? 'Pistol' : '新しい武器', material: 'WOODEN_HOE',
    fireMode: 'SINGLE', deliveryMode: '', magazineSize: 10, reserveAmmo: 70, infiniteAmmo: false, damage: 6,
    fireCooldownTicks: 10, reloadTicks: 30, range: 50, pierceCount: 0, knockback: 0.5,
    goldPerHit: 10, headshotGold: -1, headshotDamageMultiplier: 1, headshotKnockbackMultiplier: 1,
    particle: 'CRIT', sound: 'ENTITY_FIREWORK_ROCKET_BLAST', soundVolume: 0.5, soundPitch: 1.4,
    autoReloadOnEmpty: true, emptySound: 'BLOCK_NOTE_BLOCK_HAT', emptySoundVolume: 0.45, emptySoundPitch: 1.8,
    headshotArmorPierce: true, canHitPlayersDisguisedAsZombies: false, pelletCount: 1, spreadDegrees: 0, burstCount: 1, burstIntervalTicks: 2,
    chainTargets: 0, chainRadius: 0, chainDamageMultiplier: 1, chainDamage: -1, chainKnockback: -1, chainGold: false,
    fireTicks: 0, targetMobIds: [], targetMultiplier: 1, explosionRadius: 0, explosionDamage: 0,
    specialRadius: 0, specialMaxTargets: 0, specialCooldownTicks: 100, specialKnockback: 2,
    recoilYaw: 0, recoilPitch: 0, recoilYawSpread: 0, recoilPitchSpread: 0, recoilPushForward: 0, recoilPushRight: 0, recoilPushUp: 0,
    projectileVisualMaterial: '', projectileSpeed: 1.5, itemAttributes: [], heldPotionEffects: [], heldSounds: [], maxDurability: 0, durabilityCostPerShot: 1, breakOnZeroDurability: false, repairable: true, restoreDurabilityOnRepurchase: false, repairShopIds: [], conditionalModifiers: [], projectile: { type: 'DEFAULT' }
  };
}

function defaultMob(mobId = 'normal_zombie') {
  return {
    mobId, displayName: mobId === 'normal_zombie' ? 'Normal Zombie' : '新しいモブ',
    nameTag: '', showNameTag: null, nameTagAlwaysVisible: true,
    spawnMessage: '', deathMessage: '', randomMessages: [], randomMessageMinIntervalTicks: 200, randomMessageMaxIntervalTicks: 600, randomMessageAsRandomPlayer: false, randomMessageSharedByType: false,
    messageRateLimitTicks: 0, stackMessages: false, entityType: 'ZOMBIE', skinUuid: '', mimicRandomPlayer: false, belowName: '', maxHealth: 20, movementSpeed: 0.23,
    attackDamage: 3, size: -1, baby: false, silent: false, glowing: false, persistentFire: false,
    scale: 1, awardsHitGold: true, immuneWeaponEffectsFrom: [], immunePotionEffects: [],
    immuneToInstaKill: null, goldReward: 10, equipment: {}, armor: {}, equipmentItems: {}, armorItems: {},
    disableGunKnockback: null, ignoreArmorDefense: false, despawnTicks: 0, boss: false,
    bossBar: { enabled: false, title: '', color: 'RED', style: 'SOLID', visibleToTeam: true },
    abilities: [], abilityConfigs: [], explosion: null, beam: null, fire: null, deathSummon: null, gunAttack: null,
    roundModifiers: [], tags: [], targetRule: 'NEAREST_ALIVE', aiType: 'VANILLA'
  };
}

function createEmptyProject(mapId = 'new_map', displayName = '新しいマップ', world = 'world') {
  return {
    format: 'oyasai-zombies.map-project',
    formatVersion: 1,
    mapId,
    displayName,
    contentRevision: 0,
    spatialRevision: 0,
    content: {
      schemaVersion: 2, maxRounds: 1, barricadeTickIntervalTicks: 20, windowBreakPower: 100, windowBreakRange: 2.0,
      windowEscapeTicks: 300, interruptRepairWhenMobNearBarricade: true, repairIntervalTicks: 20,
      repairGold: 10, barricadeMaterial: 'OAK_SLAB', mobSpawnRange: 50, requiredPlayers: 1, maxPlayers: 4, lobbyCountdownSeconds: 90,
      defaultDifficulty: 'normal', difficultyProfiles: [], defaultRole: '', roleProfiles: [], mobAttackDamageMode: 'CONFIGURED_ONLY',
      initialAreas: ['spawn'], initialGunSlots: [2, 3], initialWeaponId: 'pistol',
      initialWeaponIds: [], initialArmorTier: 0, initialArmorPieces: null,
      armorMaterialPriority: ['LEATHER', 'COPPER', 'GOLDEN', 'CHAINMAIL', 'IRON', 'DIAMOND', 'NETHERITE'],
      initialPerkIds: [], initialSkillId: '',
      resetInventory: true, playerCollision: false, friendlyFire: false, trackStats: false, roundSetId: '', proceduralGeneratorId: '', alwaysActivePotionEffects: [], effectPresets: [], terrainEffectPresets: [],
      meleeWeapon: { enabled: true, meleeId: 'knife', displayName: '&fKnife', material: 'IRON_SWORD', slot: 0, damage: 6, cooldownTicks: 10, goldPerHit: 10, knockback: 0.4, blockEnabled: true, blockDamageFactor: 0.5 },
      rounds: [{ roundNumber: 1, waves: [{ spawnAtTick: 40, entries: [{ mobId: 'normal_zombie', count: 5, fixedSpawn: null }] }] }],
      weapons: [defaultWeapon('pistol')],
      mobs: [defaultMob('normal_zombie')],
      progression: { maxPerks: 3, skillSlot: 5, maxSkills: 1, skillSlots: [5], perkSlots: [7, 8, 9], extraGunSlot: 4, autoOverflowToInventory: true, activatePerksInInventory: true, allowSlotSwapWithoutOverflow: true },
      armorTiers: [], perks: [], skills: [], ultimates: [], powerUps: [], powerUpRoundPatterns: [],
      powerUpDropRules: { patternWaves: [], maxDropsPerWave: 0, maxDropsPerRound: 0, enableMobDrops: true, allowInBossRounds: false, dropCooldownTicks: 0, maxActiveDropsOnGround: 0 },
      ui: { scoreboardTitle: '', scoreboardLines: [], roundTitle: '&cRound {round}', roundSubtitle: '', roundSound: 'ENTITY_WITHER_SPAWN', roundSoundVolume: 1, roundSoundPitch: 0.8, victoryTitle: '&aYou Win!', victorySubtitle: '&7You made it to Round {round}!', victorySound: 'ENTITY_ENDER_DRAGON_DEATH', victorySoundVolume: 1, victorySoundPitch: 0.8, hitGoldSound: 'ENTITY_EXPERIENCE_ORB_PICKUP', hitGoldSoundVolume: 0.4, hitGoldSoundPitch: 2, criticalHitGoldSound: 'ENTITY_EXPERIENCE_ORB_PICKUP', criticalHitGoldSoundVolume: 0.4, criticalHitGoldSoundPitch: 1.5, goldHitMessage: '&6+{gold} Gold', goldCriticalHitMessage: '&6+{gold} Gold (Critical Hit)' },
      arenaRules: { allowedCommands: ['zombies', 'z'], commandDeniedMessage: 'You cannot use that command while in a Zombies arena.', boundaryBehavior: 'CANCEL', boundaryMessage: 'You cannot leave the Zombies arena.', suppressNaturalMobSpawns: true },
      deathPolicy: { losePerks: true, loseSkills: false, loseArmor: false, ammoPolicy: 'KEEP', ammoRefillFraction: 0.5, goldPolicy: 'KEEP', weaponPolicy: 'KEEP', keepExtraWeaponSlot: false },
      headshot: { enabled: true, mode: 'RELATIVE_Y', upwardAimAlwaysHeadshot: true, upwardAimMinDirectionY: 0, minRelativeY: 0.84, eyeHeightTolerance: 0.35, anchor: 'EYE', offsetForward: 0, offsetUp: 0, offsetRight: 0, radius: 0.45, maxFacingAngleDegrees: -1, facingAngleOffsetDegrees: 0 },
      victoryCondition: { type: 'final_round' },
      defeatCondition: { type: 'all_players_down_or_dead' },
      mapRules: {}
    },
    spatial: {
      world, bounds: null, lobbyLocation: defaultLocation(world), playerSpawns: [defaultLocation(world)],
      playerSpawnFallbackToWorldSpawn: false, spectatorLocation: { ...defaultLocation(world), y: 70 },
      areas: [{ areaId: 'spawn', displayName: 'Spawn', bounds: [] }],
      doors: [], windows: [], mobSpawns: [], shops: [], powerSwitches: [],
      teamMachines: [], ultimateMachines: [], luckyChests: [], leaderboardHolograms: [], scriptedInteractions: [], terrainTemplates: [], roundTerrainEvents: [],
      aiGraph: {
        enabled: true,
        settings: { directChaseRange: 16, localPathChaseRange: 20, nodeReachDistance: 1.4, repathIntervalTicks: 30, moveUpdateIntervalTicks: 10, stuckCheckIntervalTicks: 20, stuckDistanceThreshold: 0.4 },
        nodes: [], edges: [], windowExitBindings: []
      }
    }
  };
}

function normalizeProjectInput(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('JSONオブジェクトではありません。');
  if (raw.shared && typeof raw.shared === 'object') {
    mergeSharedCatalog(raw.shared);
  }
  const base = createEmptyProject(raw.mapId || 'map', raw.displayName || raw.mapId || 'Map', raw.spatial?.world || raw.world || 'world');
  if (raw.format === 'oyasai-zombies.map-project' && raw.content && raw.spatial) {
    base.mapId = raw.mapId ?? base.mapId;
    base.displayName = raw.displayName ?? base.displayName;
    if (typeof raw.ownerUuid === 'string') base.ownerUuid = raw.ownerUuid;
    if (typeof raw.ownerName === 'string') base.ownerName = raw.ownerName;
    if (Array.isArray(raw.collaborators)) base.collaborators = clone(raw.collaborators);
    base.contentRevision = raw.contentRevision ?? 0;
    base.spatialRevision = raw.spatialRevision ?? 0;
    Object.assign(base.content, raw.content);
    Object.assign(base.spatial, raw.spatial);
  } else {
    throw new Error('oyasai-zombies.map-project 形式（content / spatial を含む）のJSONを指定してください。');
  }
  // Ensure nested defaults exist
  base.content.progression = { maxPerks: 3, skillSlot: 5, ...(base.content.progression || {}) };
  base.content.ui = { ...createEmptyProject().content.ui, ...(base.content.ui || {}) };
  base.content.arenaRules = { ...createEmptyProject().content.arenaRules, ...(base.content.arenaRules || {}) };
  base.content.deathPolicy = { ...createEmptyProject().content.deathPolicy, ...(base.content.deathPolicy || {}) };
  base.content.headshot = { ...createEmptyProject().content.headshot, ...(base.content.headshot || {}) };
  base.content.powerUpDropRules = { ...createEmptyProject().content.powerUpDropRules, ...(base.content.powerUpDropRules || {}) };
  base.content.victoryCondition = { type: 'final_round', ...(base.content.victoryCondition || {}) };
  base.content.defeatCondition = { type: 'all_players_down_or_dead', ...(base.content.defeatCondition || {}) };
  base.content.mapRules = base.content.mapRules || {};
  ['rounds', 'weapons', 'mobs', 'difficultyProfiles', 'roleProfiles', 'initialAreas', 'initialGunSlots', 'initialWeaponIds', 'initialPerkIds', 'alwaysActivePotionEffects', 'armorTiers', 'perks', 'skills', 'ultimates', 'powerUps', 'powerUpRoundPatterns', 'effectPresets', 'terrainEffectPresets'].forEach(k => {
    base.content[k] ??= [];
  });
  if (!Array.isArray(base.content.armorMaterialPriority) || base.content.armorMaterialPriority.length === 0) {
    base.content.armorMaterialPriority = ['LEATHER', 'COPPER', 'GOLDEN', 'CHAINMAIL', 'IRON', 'DIAMOND', 'NETHERITE'];
  }
  base.content.initialArmorTier ??= 0;
  base.content.initialSkillId ??= '';
  ['playerSpawns', 'areas', 'doors', 'windows', 'mobSpawns', 'shops', 'powerSwitches', 'teamMachines', 'ultimateMachines', 'luckyChests', 'leaderboardHolograms', 'scriptedInteractions', 'terrainTemplates', 'roundTerrainEvents'].forEach(k => {
    base.spatial[k] ??= [];
  });
  base.spatial.areas.forEach(a => { a.bounds ??= []; });
  base.spatial.aiGraph = {
    enabled: true,
    settings: { directChaseRange: 16, localPathChaseRange: 20, nodeReachDistance: 1.4, repathIntervalTicks: 30, moveUpdateIntervalTicks: 10, stuckCheckIntervalTicks: 20, stuckDistanceThreshold: 0.4, ...(base.spatial.aiGraph?.settings || {}) },
    nodes: base.spatial.aiGraph?.nodes || [],
    edges: base.spatial.aiGraph?.edges || [],
    windowExitBindings: base.spatial.aiGraph?.windowExitBindings || [],
    ...(base.spatial.aiGraph || {})
  };
  base.content.mobs.forEach(promoteLegacyMobFields);
  base.content.weapons.forEach(w => normalizeLegacyFireMode(w, false));
  base.content.ultimates.forEach(u => normalizeLegacyFireMode(u, true));
  migrateLegacyWeaponEffectsInContainer(base.content);
  return base;
}

function migrateLegacyWeaponEffectsInContainer(container) {
  if (!container || typeof container !== 'object') return;
  if (Array.isArray(container.weapons)) container.weapons.forEach(w => migrateLegacyWeaponEffects(w, 'onHitEffects'));
  if (Array.isArray(container.ultimates)) container.ultimates.forEach(u => migrateLegacyWeaponEffects(u, 'onHitEffects'));
  if (container.meleeWeapon && typeof container.meleeWeapon === 'object') migrateLegacyWeaponEffects(container.meleeWeapon, 'attackEffects');
  ['difficultyProfiles', 'roleProfiles'].forEach(key => {
    if (!Array.isArray(container[key])) return;
    container[key].forEach(profile => {
      if (profile && typeof profile.overrides === 'object' && profile.overrides) {
        migrateLegacyWeaponEffectsInContainer(profile.overrides);
      }
    });
  });
}

function migrateLegacyWeaponEffects(obj, targetField) {
  if (!obj || typeof obj !== 'object') return;
  const legacy = obj.onHitPotionEffects;
  delete obj.onHitPotionEffects;
  if (!Array.isArray(legacy) || legacy.length === 0) return;
  if (!Array.isArray(obj[targetField])) obj[targetField] = [];
  legacy.forEach(ef => {
    if (!ef || typeof ef !== 'object') return;
    const potionType = String(ef.type || '').trim();
    if (!potionType) return;
    obj[targetField].push({
      type: 'POTION_EFFECT',
      target: 'HIT_TARGET',
      potionType,
      durationTicks: ef.durationTicks ?? 100,
      amplifier: ef.amplifier ?? 0,
      criticalOnly: Boolean(ef.criticalOnly)
    });
  });
}

function normalizeLegacyFireMode(w, allowEmpty = false) {
  if (!w || typeof w !== 'object') return;
  const raw = String(w.fireMode || '').trim();
  if (!raw && !allowEmpty) {
    w.fireMode = 'SINGLE';
  }
}

function promoteLegacyMobFields(m) {
  if (!m || typeof m !== 'object') return m;
  const promoteSlots = target => {
    target.equipmentItems = target.equipmentItems && typeof target.equipmentItems === 'object' ? { ...target.equipmentItems } : {};
    target.armorItems = target.armorItems && typeof target.armorItems === 'object' ? { ...target.armorItems } : {};
    const equipAlias = { hand: 'mainhand', weapon: 'mainhand', mainhand: 'mainhand', offhand: 'offhand' };
    const armorAlias = { head: 'helmet', helmet: 'helmet', chest: 'chestplate', chestplate: 'chestplate', legs: 'leggings', leggings: 'leggings', feet: 'boots', boots: 'boots' };
    const ingest = (rawMap) => {
      if (!rawMap || typeof rawMap !== 'object') return;
      Object.entries(rawMap).forEach(([k, mat]) => {
        const cleanMat = String(mat || '').trim();
        if (!cleanMat) return;
        const lower = k.toLowerCase();
        if (equipAlias[lower]) {
          const slot = equipAlias[lower];
          if (!target.equipmentItems[slot]?.material) {
            target.equipmentItems[slot] = { material: cleanMat, displayName: '', leatherColor: '', customModelData: null, unbreakable: true, glint: false, enchantments: {}, headTexture: '', ...(target.equipmentItems[slot] || {}) };
          }
        } else if (armorAlias[lower]) {
          const slot = armorAlias[lower];
          if (!target.armorItems[slot]?.material) {
            target.armorItems[slot] = { material: cleanMat, displayName: '', leatherColor: '', customModelData: null, unbreakable: true, glint: false, enchantments: {}, headTexture: '', ...(target.armorItems[slot] || {}) };
          }
        }
      });
    };
    ingest(target.equipment);
    ingest(target.armor);
    target.equipment = {};
    target.armor = {};
  };
  promoteSlots(m);
  (m.roundModifiers || []).forEach(promoteSlots);

  if (Array.isArray(m.abilities)) {
    const remaining = [];
    m.abilities.forEach(hook => {
      const upper = String(hook || '').toUpperCase();
      if (upper === 'BABY') m.baby = true;
      else if (upper === 'GLOWING') m.glowing = true;
      else if (upper === 'SILENT') m.silent = true;
      else if (upper === 'NO_AI') { if (!m.aiType || m.aiType === 'VANILLA') m.aiType = 'NO_AI'; }
      else if (upper) remaining.push(upper);
    });
    m.abilities = [...new Set(remaining)];
  } else {
    m.abilities = [];
  }
  return m;
}

function mergeSharedCatalog(shared) {
  const keys = ['weapons', 'ultimates', 'perks', 'skills', 'armorTiers', 'luckyChests', 'powerUps', 'powerUpRoundPatternDefinitions', 'mobs', 'roundSets', 'effectPresets'];
  keys.forEach(k => {
    if (Array.isArray(shared[k])) {
      state.shared[k] = clone(shared[k]);
    }
  });
  if (Array.isArray(state.shared.weapons)) state.shared.weapons.forEach(w => normalizeLegacyFireMode(w, false));
  if (Array.isArray(state.shared.ultimates)) state.shared.ultimates.forEach(u => normalizeLegacyFireMode(u, true));
  migrateLegacyWeaponEffectsInContainer(state.shared);
}

// ---------------------------------------------------------------------------
// History, Difficulty Overrides & Mutation
// ---------------------------------------------------------------------------
function canonicalProject() {
  return state.baseProject || state.project;
}

function isPlainObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function deepMergeInto(target, source) {
  Object.entries(source || {}).forEach(([k, v]) => {
    if (isPlainObj(v) && isPlainObj(target[k])) {
      deepMergeInto(target[k], v);
    } else {
      target[k] = clone(v);
    }
  });
  return target;
}

const ROLE_FORBIDDEN_ROOT_KEYS = new Set([
  'schemaVersion', 'mapId', 'displayName', 'ownerUuid', 'ownerName', 'collaborators', 'trackStats', 'proceduralGeneratorId',
  'world', 'bounds', 'lobbyLocation', 'playerSpawns', 'playerSpawnFallbackToWorldSpawn', 'spectatorLocation',
  'areas', 'doors', 'windows', 'mobSpawns', 'shops', 'powerSwitches', 'teamMachines', 'ultimateMachines',
  'luckyChests', 'leaderboardHolograms', 'scriptedInteractions', 'aiGraph', 'terrainTemplates', 'terrainEffectPresets', 'roundTerrainEvents',
  'maxRounds', 'rounds', 'roundSetId', 'mobs', 'mobSpawnRange', 'mobAttackDamageMode',
  'requiredPlayers', 'maxPlayers', 'lobbyCountdownSeconds', 'defaultDifficulty', 'difficultyProfiles', 'defaultRole', 'roleProfiles',
  'barricadeTickIntervalTicks', 'windowBreakPower', 'windowBreakRange', 'windowEscapeTicks',
  'interruptRepairWhenMobNearBarricade', 'repairIntervalTicks', 'barricadeMaterial',
  'powerUps', 'powerUpRoundPatterns', 'powerUpDropRules', 'victoryCondition', 'defeatCondition',
  'arenaRules', 'mapRules', 'ui', 'playerCollision', 'friendlyFire', 'initialAreas', 'resetInventory'
]);

const ROLE_BLACKLISTED_VIEWS = new Set(['rounds', 'mobs', 'facilities', 'spatial', 'rules']);
const ROLE_BLACKLISTED_PROGRESSION_TABS = new Set(['powerUps', 'terrainEffectPresets']);

function isRoleForbiddenPath(path) {
  if (!path) return false;
  if (path === 'mapId' || path === 'displayName') return true;
  if (path.startsWith('spatial.')) {
    const rootKey = path.slice(8).split('.')[0];
    return ROLE_FORBIDDEN_ROOT_KEYS.has(rootKey);
  }
  if (path.startsWith('content.')) {
    const rootKey = path.slice(8).split('.')[0];
    if (rootKey === 'roleProfiles' || rootKey === 'defaultRole') return false;
    return ROLE_FORBIDDEN_ROOT_KEYS.has(rootKey);
  }
  return ROLE_FORBIDDEN_ROOT_KEYS.has(path.split('.')[0]);
}

function defaultRoleModifiers() {
  return {
    meleeDamageMultiplier: 1, meleeDamageBonus: 0,
    gunDamageMultiplier: 1, gunDamageBonus: 0,
    reviveTimeMultiplier: 1, moveSpeedMultiplier: 1,
    maxHealthBonus: 0, maxHealthMultiplier: 1,
    goldMultiplier: 1
  };
}

function findRoleProfile(base, roleId) {
  const key = String(roleId || '').trim().toLowerCase();
  if (!key) return null;
  return (base?.content?.roleProfiles || []).find(r => String(r.roleId || '').trim().toLowerCase() === key) || null;
}

function applyFlatOverridesToProject(baseProj, flatOverrides, forbiddenKeys = null) {
  const copy = clone(baseProj);
  Object.entries(flatOverrides || {}).forEach(([k, val]) => {
    if (k === 'difficultyProfiles' || k === 'roleProfiles') return;
    if (forbiddenKeys && forbiddenKeys.has(k)) return;
    const container = Object.prototype.hasOwnProperty.call(copy.spatial, k) ? copy.spatial : copy.content;
    if (isPlainObj(val) && isPlainObj(container[k])) {
      deepMergeInto(container[k], val);
    } else {
      container[k] = clone(val);
    }
  });
  return copy;
}

function diffValues(baseVal, editedVal) {
  if (JSON.stringify(baseVal) === JSON.stringify(editedVal)) return undefined;
  if (isPlainObj(baseVal) && isPlainObj(editedVal)) {
    const out = {};
    const keys = new Set([...Object.keys(baseVal), ...Object.keys(editedVal)]);
    keys.forEach(k => {
      const d = diffValues(baseVal[k], editedVal[k]);
      if (d !== undefined) out[k] = d;
    });
    return Object.keys(out).length ? out : undefined;
  }
  return clone(editedVal);
}

function computeFlatOverrides(baseProj, editedProj, forbiddenKeys = null) {
  const out = {};
  ['content', 'spatial'].forEach(section => {
    const bSec = baseProj[section] || {};
    const eSec = editedProj[section] || {};
    const keys = new Set([...Object.keys(bSec), ...Object.keys(eSec)]);
    keys.forEach(k => {
      if (section === 'content' && (k === 'difficultyProfiles' || k === 'roleProfiles')) return;
      if (forbiddenKeys && forbiddenKeys.has(k)) return;
      const d = diffValues(bSec[k], eSec[k]);
      if (d !== undefined) out[k] = d;
    });
  });
  return out;
}

function getCurrentScopeReferenceProject() {
  return state.baseProject || null;
}

function getCurrentScopeRefLabel() {
  return 'ベース';
}

function isCurrentScopeAdvancedEnabled() {
  const base = state.baseProject;
  if (!base) return false;
  if (state.activeRoleId) {
    const role = findRoleProfile(base, state.activeRoleId);
    return Boolean(role && role.advanced);
  }
  if (state.activeDifficultyId) {
    const prof = (base.content.difficultyProfiles || []).find(d => d.difficultyId === state.activeDifficultyId);
    return Boolean(prof && prof.advanced);
  }
  return true;
}

function rebuildActiveProjectView() {
  const base = state.baseProject;
  if (!base) {
    state.project = null;
    return;
  }
  if (state.activeRoleId) {
    state.activeDifficultyId = '';
    const role = findRoleProfile(base, state.activeRoleId);
    if (!role) {
      state.activeRoleId = '';
      state.project = base;
      return;
    }
    state.project = role.advanced
      ? applyFlatOverridesToProject(base, role.overrides || {}, ROLE_FORBIDDEN_ROOT_KEYS)
      : clone(base);
    return;
  }
  if (!state.activeDifficultyId) {
    state.project = base;
    return;
  }
  const prof = (base.content.difficultyProfiles || []).find(d => d.difficultyId === state.activeDifficultyId);
  if (!prof) {
    state.activeDifficultyId = '';
    state.project = base;
    return;
  }
  state.project = prof.advanced
    ? applyFlatOverridesToProject(base, prof.overrides || {})
    : clone(base);
}

function switchDifficultyScope(difficultyId) {
  state.activeDifficultyId = difficultyId || '';
  state.activeRoleId = '';
  rebuildActiveProjectView();
  render();
}

function switchProfileScope(scopeValue) {
  const raw = String(scopeValue || '');
  if (raw.startsWith('role:')) {
    state.activeDifficultyId = '';
    state.activeRoleId = raw.slice(5);
  } else if (raw.startsWith('diff:')) {
    state.activeDifficultyId = raw.slice(5);
    state.activeRoleId = '';
  } else if (raw) {
    state.activeDifficultyId = raw;
    state.activeRoleId = '';
  } else {
    state.activeDifficultyId = '';
    state.activeRoleId = '';
  }
  rebuildActiveProjectView();
  render();
}

function pushHistory() {
  const base = canonicalProject();
  if (!base) return;
  state.history.push(clone(base));
  if (state.history.length > 50) state.history.shift();
  state.future = [];
}

function syncSharedProfileDefinitionsToBase() {
  if (!state.baseProject || !state.project) return;
  if (JSON.stringify(state.project.content.roleProfiles) !== JSON.stringify(state.baseProject.content.roleProfiles)) {
    state.baseProject.content.roleProfiles = clone(state.project.content.roleProfiles || []);
  }
  if ((state.project.content.defaultRole || '') !== (state.baseProject.content.defaultRole || '')) {
    state.baseProject.content.defaultRole = state.project.content.defaultRole || '';
  }
  if (JSON.stringify(state.project.content.difficultyProfiles) !== JSON.stringify(state.baseProject.content.difficultyProfiles)) {
    state.baseProject.content.difficultyProfiles = clone(state.project.content.difficultyProfiles || []);
  }
}

function mutate(fn) {
  pushHistory();
  fn(state.project);
  if (state.activeRoleId && state.baseProject) {
    syncSharedProfileDefinitionsToBase();
    const role = findRoleProfile(state.baseProject, state.activeRoleId);
    if (role && role.advanced) {
      const ov = computeFlatOverrides(state.baseProject, state.project, ROLE_FORBIDDEN_ROOT_KEYS);
      role.overrides = Object.keys(ov).length ? ov : null;
      const viewRole = findRoleProfile(state.project, state.activeRoleId);
      if (viewRole) viewRole.overrides = clone(role.overrides);
    }
  } else if (state.activeDifficultyId && state.baseProject) {
    syncSharedProfileDefinitionsToBase();
    const prof = (state.baseProject.content.difficultyProfiles || []).find(
      d => d.difficultyId === state.activeDifficultyId && d.advanced
    );
    if (prof) {
      const ov = computeFlatOverrides(state.baseProject, state.project);
      prof.overrides = Object.keys(ov).length ? ov : null;
      const viewProf = (state.project.content.difficultyProfiles || []).find(
        d => d.difficultyId === state.activeDifficultyId && d.advanced
      );
      if (viewProf) viewProf.overrides = clone(prof.overrides);
    }
  } else {
    state.baseProject = state.project;
  }
  render();
}

function undo() {
  const base = canonicalProject();
  if (!base || !state.history.length) return toast('これ以上元に戻せません。', 'warn');
  state.future.push(clone(base));
  state.baseProject = state.history.pop();
  rebuildActiveProjectView();
  render();
}

function redo() {
  const base = canonicalProject();
  if (!base || !state.future.length) return toast('これ以上やり直せません。', 'warn');
  state.history.push(clone(base));
  state.baseProject = state.future.pop();
  rebuildActiveProjectView();
  render();
}

function isDirty() {
  const base = canonicalProject();
  return base && state.original && JSON.stringify(base) !== JSON.stringify(state.original);
}

function persistDraft() {
  const base = canonicalProject();
  if (!base || !isDirty()) return;
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
      filename: state.filename,
      project: base,
      shared: state.shared,
      savedAt: new Date().toISOString()
    }));
  } catch (_) { /* ignore storage errors */ }
}

// ---------------------------------------------------------------------------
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
  exclusionGroup: '排他グループ名。同じグループ名を持つ武器・パーク・スキルは同時に1つしか所持できません。',
  incompatibleIds: '同時所持できない他の武器ID・パークID・スキルIDのリスト（カンマ区切り）。双方向でブロックされます。'
};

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

function isColorableParticle(particleVal, existingColorVal = '') {
  if (existingColorVal) return true;
  const p = String(particleVal || '').trim().toUpperCase();
  if (!p) return false;
  return ['DUST', 'DUST_COLOR_TRANSITION', 'REDSTONE', 'ENTITY_EFFECT', 'SPELL_MOB', 'TINTED_LEAVES', 'FLASH'].includes(p) || p.includes('DUST');
}

function isDustSizedParticle(particleVal) {
  const p = String(particleVal || '').trim().toUpperCase();
  if (!p) return false;
  return ['DUST', 'DUST_COLOR_TRANSITION', 'REDSTONE'].includes(p) || p.includes('DUST');
}

function isSlimeSizedEntity(entityType, currentSize) {
  const e = String(entityType || '').trim().toUpperCase();
  return ['SLIME', 'MAGMA_CUBE', 'PHANTOM'].includes(e) || (currentSize != null && Number(currentSize) >= 0);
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

function captureScrollPositions() {
  const win = { x: window.scrollX, y: window.scrollY };
  const elements = [];
  const counts = new Map();
  app.querySelectorAll('*').forEach(el => {
    const keyBase = el.dataset?.scrollKey || el.id || (typeof el.className === 'string' ? el.className : '') || el.tagName;
    const idx = counts.get(keyBase) || 0;
    counts.set(keyBase, idx + 1);
    if (el.scrollTop > 0 || el.scrollLeft > 0) {
      elements.push({ key: `${keyBase}::${idx}`, top: el.scrollTop, left: el.scrollLeft });
    }
  });
  return { win, elements };
}

function restoreScrollPositions(saved) {
  if (!saved) return;
  const counts = new Map();
  const byKey = new Map();
  app.querySelectorAll('*').forEach(el => {
    const keyBase = el.dataset?.scrollKey || el.id || (typeof el.className === 'string' ? el.className : '') || el.tagName;
    const idx = counts.get(keyBase) || 0;
    counts.set(keyBase, idx + 1);
    byKey.set(`${keyBase}::${idx}`, el);
  });
  saved.elements.forEach(({ key, top, left }) => {
    const el = byKey.get(key);
    if (el) {
      el.scrollTop = top;
      el.scrollLeft = left;
    }
  });
  window.scrollTo(saved.win.x, saved.win.y);
}

function render() {
  const currentViewKey = `${state.view}:${state.subtabs?.[state.view] || ''}`;
  const sameView = state.project && currentViewKey === lastRenderedViewKey;
  const savedScroll = sameView ? captureScrollPositions() : null;
  persistDraft();
  renderNav();
  if (!state.project) {
    lastRenderedViewKey = '';
    app.innerHTML = renderWelcome();
    bindDynamic();
    return;
  }
  const pages = {
    overview: renderOverview,
    rounds: renderRounds,
    mobs: renderMobs,
    weapons: renderWeaponsView,
    facilities: renderFacilitiesView,
    progression: renderProgressionView,
    roles: renderRolesView,
    rules: renderRulesView,
    spatial: renderSpatialView,
    review: renderReview
  };
  state._scopeRefProject = getCurrentScopeReferenceProject();
  state._scopeRefLabel = getCurrentScopeRefLabel();
  let bannerHtml = '';
  const advEnabled = isCurrentScopeAdvancedEnabled();
  const isRoleViewBlacklisted = Boolean(
    state.activeRoleId && (
      ROLE_BLACKLISTED_VIEWS.has(state.view) ||
      (state.view === 'progression' && ROLE_BLACKLISTED_PROGRESSION_TABS.has(state.subtabs.progression || 'armorTiers'))
    )
  );
  const isPreviewLocked = Boolean(
    (state.activeRoleId || state.activeDifficultyId) &&
    !advEnabled &&
    !isRoleViewBlacklisted &&
    state.view !== 'roles' &&
    state.view !== 'review'
  );
  if (state.activeRoleId) {
    const roleObj = findRoleProfile(state.baseProject, state.activeRoleId);
    const roleDisplay = roleObj?.displayName ? `${state.activeRoleId} (${roleObj.displayName})` : state.activeRoleId;
    const scopeTitle = `役職「${esc(roleDisplay)}」`;
    const quickLinks = `<div class="scope-quick-links">
      <span class="scope-quick-label">編集可能タブ:</span>
      <button type="button" class="tiny-button ${state.view === 'overview' ? 'is-current' : ''}" data-action="nav-jump" data-view="overview">初期装備・スロット</button>
      <button type="button" class="tiny-button ${state.view === 'weapons' ? 'is-current' : ''}" data-action="nav-jump" data-view="weapons">武器・近接</button>
      <button type="button" class="tiny-button ${state.view === 'progression' ? 'is-current' : ''}" data-action="nav-jump" data-view="progression">防具・パーク・スキル</button>
      <button type="button" class="tiny-button ${state.view === 'roles' ? 'is-current' : ''}" data-action="nav-jump" data-view="roles">役職設定へ</button>
    </div>`;
    bannerHtml = `<div class="diff-scope-banner ${advEnabled ? '' : 'is-preview'}">
      <div>
        <strong>♛ ${scopeTitle} ${advEnabled ? '詳細編集中' : 'プレビュー表示中（詳細上書き OFF）'}</strong><br>
        <span>${advEnabled ? '初期装備・武器・防具・パーク・スキル等の変更はこの役職だけに記録されます。' : '現在はプレビュー表示です。この役職専用に値を上書きするには右のボタンで有効化してください。'}</span>
        ${quickLinks}
      </div>
      <div class="inline-actions">
        ${!advEnabled ? btn('enable-scope-advanced', '⚡ 詳細上書きを有効化', 'primary small') : btn('reset-role-overrides', '↺ 専用変更をリセット', 'secondary small')}
        ${btn('switch-profile-scope', 'ベース設定 (共通) に戻る', 'secondary small', 'data-scope=""')}
      </div>
    </div>`;
    if (isRoleViewBlacklisted) {
      bannerHtml += `<div class="role-blacklist-banner">
        <strong>🔒 役職では変更できないセクション（マップ共通設定）</strong><br>
        マップ配置・ショップ・ラウンド・モブ・パワーアップ・空間・全体ルールは全プレイヤー共通のため、役職プロファイルでは上書きできません。上の「編集可能タブ」または「ベース設定 (共通) に戻る」から編集してください。
      </div>`;
    }
  } else if (state.activeDifficultyId) {
    bannerHtml = `<div class="diff-scope-banner ${advEnabled ? '' : 'is-preview'}">
        <div>
          <strong>⚡ 難易度「${esc(state.activeDifficultyId)}」${advEnabled ? '詳細編集中' : 'プレビュー表示中（アドバンスド OFF）'}</strong><br>
          <span>${advEnabled ? `ここで変更した内容はこの難易度（<code>${esc(state.activeDifficultyId)}</code>）だけに記録されます。元の「ベース設定 (共通)」は変更されません。` : '現在この難易度の「アドバンスド設定」は OFF です。詳細編集するには右のボタンで有効にしてください。'}</span>
        </div>
        <div class="inline-actions">
          ${!advEnabled ? btn('enable-scope-advanced', '⚡ 詳細上書きを有効化', 'primary small') : btn('reset-difficulty-overrides', '↺ この難易度の専用変更をリセット', 'secondary small')}
          ${btn('switch-difficulty-scope', 'ベース設定 (共通) に戻る', 'secondary small', 'data-difficulty=""')}
        </div>
      </div>`;
  }
  const pageHtml = (pages[state.view] || renderOverview)();
  const isLocked = isRoleViewBlacklisted || isPreviewLocked;
  app.innerHTML = bannerHtml + (isLocked ? `<div class="role-blacklist-locked">${pageHtml}</div>` : pageHtml);
  const mobTitle = document.querySelector('#mobileViewName');
  if (mobTitle) mobTitle.textContent = viewTitle(state.view);
  bindDynamic();
  lastRenderedViewKey = currentViewKey;
  if (savedScroll) {
    restoreScrollPositions(savedScroll);
  } else {
    window.scrollTo(0, 0);
  }
}

function viewTitle(view) {
  return {
    overview: '概要・基本設定',
    rounds: 'ラウンド・ウェーブ',
    mobs: 'モブ定義',
    weapons: '武器・近接・アルティメット',
    facilities: 'ショップ・設置物',
    progression: 'パーク・スキル・防具',
    roles: '役職 (Roles)',
    rules: 'ルール・UI・窓設定',
    spatial: 'エリア・ドア・窓・AI',
    review: '検証・保存前レビュー'
  }[view] || '概要';
}

function renderNav() {
  const issue = validate();
  state.lastIssues = issue;
  const p = state.project;
  document.querySelector('#projectName').textContent = p ? `${state.filename || p.mapId || 'map.json'}` : 'No map';
  const save = document.querySelector('#saveState');
  save.className = `save-state ${p ? (issue.errors.length ? 'dirty' : 'ready') : ''}`;
  const statusText = !p
    ? 'Ready.'
    : isDirty()
      ? '未保存の変更あり'
      : '変更なし';
  save.innerHTML = `<span class="status-dot"></span>${statusText}`;

  if (p) {
    const badges = {
      overview: `v${p.content.schemaVersion}`,
      rounds: contentArr('rounds').length,
      mobs: contentArr('mobs').length,
      weapons: contentArr('weapons').length + contentArr('ultimates').length,
      facilities: spatialArr('shops').length + spatialArr('powerSwitches').length + spatialArr('teamMachines').length + spatialArr('ultimateMachines').length + spatialArr('luckyChests').length + spatialArr('leaderboardHolograms').length + spatialArr('scriptedInteractions').length + spatialArr('terrainTemplates').length + spatialArr('roundTerrainEvents').length,
      progression: contentArr('armorTiers').length + contentArr('perks').length + contentArr('skills').length + contentArr('powerUps').length,
      roles: contentArr('roleProfiles').length,
      spatial: spatialArr('areas').length + spatialArr('doors').length + spatialArr('windows').length + spatialArr('mobSpawns').length + (p.spatial.aiGraph?.nodes?.length || 0),
      review: issue.errors.length + issue.warnings.length
    };
    Object.entries(badges).forEach(([k, val]) => {
      const el = document.querySelector(`#${k}Badge`);
      if (el) el.textContent = val;
    });
    const rb = document.querySelector('#reviewBadge');
    if (rb) rb.classList.toggle('warning', issue.errors.length > 0 || issue.warnings.length > 0);
  }
  document.querySelectorAll('.nav-item').forEach(el => {
    const v = el.dataset.view;
    el.classList.toggle('active', v === state.view);
    const lockedForRole = Boolean(state.activeRoleId && ROLE_BLACKLISTED_VIEWS.has(v));
    el.classList.toggle('nav-role-locked', lockedForRole);
    el.title = lockedForRole ? '役職プロファイルでは変更不可（マップ共通設定）' : '';
  });

  const scopeSel = document.querySelector('#profileScopeSelect');
  const base = canonicalProject();
  if (scopeSel) {
    const pickerWrap = scopeSel.closest('.diff-scope-picker');
    if (!base) {
      scopeSel.innerHTML = '<option value="">-- マップ未読込 --</option>';
      scopeSel.disabled = true;
      pickerWrap?.classList.remove('active');
    } else {
      const curVal = state.activeRoleId
        ? `role:${state.activeRoleId}`
        : (state.activeDifficultyId ? `diff:${state.activeDifficultyId}` : '');
      const diffs = (base.content.difficultyProfiles || []).filter(d => d.difficultyId);
      const roles = (base.content.roleProfiles || []).filter(r => r.roleId);
      let html = `<option value="" ${curVal === '' ? 'selected' : ''}>ベース設定 (共通)</option>`;
      if (diffs.length) {
        html += `<optgroup label="難易度 (Difficulty)">${diffs.map(d => {
          const val = `diff:${d.difficultyId}`;
          const label = `${d.advanced ? '⚡' : '○'} ${d.difficultyId}${d.advanced ? '' : ' (簡易)'}`;
          return `<option value="${esc(val)}" ${val === curVal ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('')}</optgroup>`;
      }
      if (roles.length) {
        html += `<optgroup label="役職 (Role)">${roles.map(r => {
          const val = `role:${r.roleId}`;
          const name = r.displayName ? ` (${r.displayName})` : '';
          const label = `${r.advanced ? '♛' : '○'} ${r.roleId}${name}`;
          return `<option value="${esc(val)}" ${val === curVal ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('')}</optgroup>`;
      }
      scopeSel.innerHTML = html;
      scopeSel.disabled = false;
      pickerWrap?.classList.toggle('active', Boolean(curVal));
    }
  }
}

function renderWelcome() {
  let draftInfo = null;
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null');
    if (saved?.project) draftInfo = saved.filename || saved.project.mapId || '前回の編集';
  } catch (_) {}
  const draftBanner = draftInfo ? `
    <div class="status-banner draft-banner">
      <div class="draft-banner-main">
        <div class="status-symbol">↺</div>
        <div><strong>前回の自動バックアップがあります（${esc(draftInfo)}）</strong><p>ブラウザに自動保存された前回の作業状態から再開できます。</p></div>
      </div>
      ${btn('restore-draft', '復元する', 'secondary small')}
    </div>` : '';

  return pageHeader('', 'プロジェクトを開く', 'サーバーの参照コード、またはローカルのマップJSONから編集を開始します。') + draftBanner + `
    <div class="welcome">
      <section class="card start-card">
        <div class="card-header"><div><h3>サーバーから読み込む</h3><p>ゲーム内の「ウェブエディタに移る」で発行された参照コードや共有URLを読み込みます</p></div></div>
        <div class="card-body">
          <div class="welcome-stack">
            ${btn('paste-open', '↓ 参照コードで読み込む', 'primary')}
            <p class="muted-note">編集後は右上の「↑ サーバーへ送信」で参照コードを発行し、ゲーム内で取り込めます。編集中の変更は自動でブラウザにバックアップされます。</p>
          </div>
        </div>
      </section>
      <div class="drop-zone" id="dropZone">
        <div class="drop-icon">📁</div>
        <strong>ローカルファイルで作業する</strong>
        <span>maps/*.json をドロップして開くこともできます</span>
        <div class="welcome-local-actions">
          ${btn('open-map', 'マップJSONを開く', 'secondary small')}
          ${btn('new-map', '＋ 新規マップ作成', 'secondary small')}
        </div>
        <button class="text-button welcome-aux-link" data-action="open-shared">共有定義 (weapons / globals) を追加読込</button>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// 1. Overview & General Settings
// ---------------------------------------------------------------------------
function renderOverview() {
  const p = state.project;
  const issue = state.lastIssues;
  const banner = issue.errors.length === 0
    ? `<div class="status-banner ok"><div class="status-symbol">✓</div><div><strong>検証エラー 0 件（プレイ可能）</strong><p>右上の「↑ サーバーへ送信」で参照コードを発行するか、「📁 ファイル → 完成版JSONを書き出す」で保存してください。</p></div></div>`
    : `<div class="status-banner error"><div class="status-symbol">!</div><div><strong>${issue.errors.length} 件のエラーがあります</strong><p>「検証・保存前レビュー」タブから該当項目へジャンプして修正できます。</p></div></div>`;

  const areas = spatialArr('areas');
  const initialAreasSet = new Set(p.content.initialAreas || []);
  const gunSlotsSet = new Set(p.content.initialGunSlots || []);

  const areaPills = areas.length
    ? areas.map(a => `<label class="check-pill ${initialAreasSet.has(a.areaId) ? 'checked' : ''}"><input type="checkbox" data-toggle-initial-area="${esc(a.areaId)}" ${initialAreasSet.has(a.areaId) ? 'checked' : ''}>${esc(a.displayName || a.areaId)} (${esc(a.areaId)})</label>`).join('')
    : '<span class="muted-row">エリアが未作成です（「エリア・ドア・窓・AI」で作成できます）。</span>';

  function renderInventorySlotPreview(content) {
    const overflowOrder = [
      27, 28, 29, 30, 31, 32, 33, 34, 35,
      18, 19, 20, 21, 22, 23, 24, 25, 26,
      9, 10, 11, 12, 13, 14, 15, 16, 17,
      0, 1, 2, 3, 4, 5, 6, 7, 8
    ];
    const used = new Set();
    const map = new Array(36).fill(null);
    const claim = (preferredZeroBased, info) => {
      let target = (preferredZeroBased != null && preferredZeroBased >= 0 && preferredZeroBased <= 35 && !used.has(preferredZeroBased))
        ? preferredZeroBased
        : overflowOrder.find(s => !used.has(s));
      if (target == null) return null;
      used.add(target);
      map[target] = info;
      return target;
    };
    const meleeCfg = content.meleeWeapon;
    if (meleeCfg && meleeCfg.enabled !== false && meleeCfg.slot != null && Number(meleeCfg.slot) >= 0) {
      claim(Math.max(0, Math.min(35, Number(meleeCfg.slot))), { kind: 'melee', label: '近接', color: '#f59e0b' });
    }
    (content.initialGunSlots || []).forEach((oneBased, idx) => {
      claim(Number(oneBased) - 1, { kind: 'gun', label: `銃${idx + 1}`, color: '#38bdf8' });
    });
    const prog = content.progression || {};
    const skillList = Array.isArray(prog.skillSlots) && prog.skillSlots.length
      ? prog.skillSlots
      : (Number(prog.maxSkills ?? 1) > 0 ? [prog.skillSlot ?? 5] : []);
    const maxSkills = Array.isArray(prog.skillSlots) && prog.skillSlots.length
      ? prog.skillSlots.length
      : Math.max(0, Math.min(36, Number(prog.maxSkills ?? 1)));
    for (let i = 0; i < maxSkills; i++) {
      claim(skillList[i] != null ? Number(skillList[i]) - 1 : null, { kind: 'skill', label: `スキル${i + 1}`, color: '#a78bfa' });
    }
    const perkList = Array.isArray(prog.perkSlots) && prog.perkSlots.length
      ? prog.perkSlots.map(Number).map(x => x - 1)
      : [6, 7, 8];
    const maxPerks = Array.isArray(prog.perkSlots) && prog.perkSlots.length
      ? prog.perkSlots.length
      : Math.max(0, Math.min(36, Number(prog.maxPerks ?? 3)));
    for (let i = 0; i < maxPerks; i++) {
      claim(perkList[i] != null ? perkList[i] : null, { kind: 'perk', label: `パーク${i + 1}`, color: '#34d399' });
    }
    const extraOne = Number(prog.extraGunSlot ?? 4);
    const extraZero = (extraOne >= 1 && extraOne <= 36 && !used.has(extraOne - 1)) ? (extraOne - 1) : overflowOrder.find(s => !used.has(s));
    if (extraZero != null) {
      map[extraZero] = { kind: 'extra', label: '追加銃', color: '#0284c7', dashed: true };
    }
    const rows = [
      { title: '上段', range: [9, 17] },
      { title: '中段', range: [18, 26] },
      { title: '下段', range: [27, 35] },
      { title: 'ホットバー', range: [0, 8] }
    ];
    return `<div style="margin-top:12px;padding:10px;border-radius:8px;background:rgba(255,255,255,0.02);border:1px solid var(--border-soft)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong style="font-size:12px">インベントリ配置プレビュー</strong>
      </div>
      ${rows.map(r => {
        const cells = [];
        for (let s = r.range[0]; s <= r.range[1]; s++) {
          const item = map[s];
          const bg = item ? `${item.color}22` : 'rgba(255,255,255,0.03)';
          const bd = item ? (item.dashed ? `1px dashed ${item.color}` : `1px solid ${item.color}88`) : '1px solid var(--border-soft)';
          cells.push(`<div style="padding:4px 3px;border-radius:6px;background:${bg};border:${bd};text-align:center;min-height:40px;display:flex;flex-direction:column;justify-content:center">
            <div style="font-size:10px;color:var(--muted)">${s + 1}</div>
            <div style="font-size:11px;font-weight:600;color:${item ? item.color : 'var(--muted)'}">${item ? esc(item.label) : '空'}</div>
          </div>`);
        }
        return `<div style="margin-bottom:6px">
          <div style="font-size:10px;color:var(--muted);margin-bottom:3px">${esc(r.title)}</div>
          <div style="display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:4px">${cells.join('')}</div>
        </div>`;
      }).join('')}
    </div>`;
  }

  const diffProfiles = contentArr('difficultyProfiles');
  const diffRows = (state.activeDifficultyId || state.activeRoleId)
    ? `<div class="muted-row">※ 難易度プロファイル一覧の追加・削除・アドバンスド切替は「ベース設定 (共通)」に戻ってから編集してください。</div>`
    : diffProfiles.map((d, i) => {
      const ovCount = Object.keys(d.overrides || {}).length;
      return `<div class="subcard">
        <div class="subcard-head">
          <strong>難易度: ${esc(d.difficultyId || '未設定')}${d.advanced ? ` <span class="badge blue">アドバンスド (${ovCount}項目上書き)</span>` : ''}</strong>
          <div class="inline-actions">
            ${d.advanced && d.difficultyId ? btn('switch-difficulty-scope', '⚡ この難易度を編集', 'primary small', `data-difficulty="${esc(d.difficultyId)}"`) : ''}
            <button class="tiny-button" data-action="move-arr" data-root="content" data-key="difficultyProfiles" data-index="${i}" data-dir="-1" title="上へ"${i === 0 ? ' disabled' : ''}>↑</button>
            <button class="tiny-button" data-action="move-arr" data-root="content" data-key="difficultyProfiles" data-index="${i}" data-dir="1" title="下へ"${i === diffProfiles.length - 1 ? ' disabled' : ''}>↓</button>
            <button class="tiny-button danger" data-action="del-arr" data-root="content" data-key="difficultyProfiles" data-index="${i}">×</button>
          </div>
        </div>
        <div class="field-grid three">
          ${textInput(`content.difficultyProfiles.${i}.difficultyId`, '難易度ID', { mono: true, tip: '投票やdefaultDifficultyで参照するID（例: normal, hard, rip）。' })}
          ${numberInput(`content.difficultyProfiles.${i}.mobHealthMultiplier`, '体力倍率', { step: 0.1, min: 0.1, tip: 'モブ最大HPへの倍率。' })}
          ${numberInput(`content.difficultyProfiles.${i}.mobSpeedMultiplier`, '速度倍率', { step: 0.05, min: 0.1, tip: 'モブ移動速度への倍率。' })}
          ${numberInput(`content.difficultyProfiles.${i}.mobDamageMultiplier`, '攻撃力倍率', { step: 0.1, min: 0.1, tip: 'モブ攻撃力への倍率。' })}
          ${numberInput(`content.difficultyProfiles.${i}.spawnCountMultiplier`, '出現数倍率', { step: 0.1, min: 0.1, tip: '各ウェーブのモブ数への倍率。' })}
          ${checkInput(`content.difficultyProfiles.${i}.advanced`, 'アドバンスド設定', { text: 'この難易度専用の上書き設定を有効にする', tip: 'ONにすると、元のベース設定（共通）を書き換えずに「この難易度専用の差分設定」を作れます。右上のプロファイル切替から選ぶと、すべての項目をこの難易度専用として編集できます。' })}
        </div>
      </div>`;
    }).join('');

  const potionEffects = contentArr('alwaysActivePotionEffects');
  const potionRows = potionEffects.map((ef, i) => `<div class="subcard">
    <div class="subcard-head"><strong>常時ポーション #${i + 1}</strong><button class="tiny-button danger" data-action="del-arr" data-root="content" data-key="alwaysActivePotionEffects" data-index="${i}">×</button></div>
    <div class="field-grid">
      ${textInput(`content.alwaysActivePotionEffects.${i}.type`, '効果タイプ', { mono: true, datalist: 'dl-potions', placeholder: 'SPEED', tip: 'ゲーム中ずっとプレイヤーに付与され続けるポーション効果の種類です（Bukkit の PotionEffectType 名。例: SPEED, NIGHT_VISION, JUMP_BOOST）。' })}
      ${numberInput(`content.alwaysActivePotionEffects.${i}.amplifier`, 'レベル (0=Lv1)', { min: 0, tip: 'ポーション効果の強さ（レベル）です。Minecraft の内部仕様上、0 が Lv1、1 が Lv2、2 が Lv3 になります。' })}
    </div>
  </div>`).join('');

  const melee = p.content.meleeWeapon;
  const meleeSummaryBody = melee ? `
    <div class="field-grid four">
      <div class="field"><span class="field-label"><span class="field-title">近接ID / 表示名</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0"><strong>${esc(melee.meleeId || 'knife')}</strong> (${esc(melee.displayName || '')})</div></div>
      <div class="field"><span class="field-label"><span class="field-title">素材 / スロット</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0">${esc(melee.material || 'IRON_SWORD')} / スロット ${Number(melee.slot ?? 0)}</div></div>
      <div class="field"><span class="field-label"><span class="field-title">基礎ダメージ / CD</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0">${Number(melee.damage ?? 6)} / ${Number(melee.cooldownTicks ?? 10)}t</div></div>
      <div class="field"><span class="field-label"><span class="field-title">右クリック動作</span></span><div class="control" style="background:transparent;border-color:transparent;padding-left:0">${esc(melee.rightClickAction || 'BLOCK')}</div></div>
    </div>
    <p class="muted-row" style="margin-top:8px">詳細なモジュール（薙ぎ払い・連鎖・爆発・炎上・特効・リコイル・属性・演出等）は「武器・近接・アルティメット」タブから銃と同じ操作感で編集できます。</p>
  ` : '<div class="empty-state"><div><strong>近接武器は無効です</strong><p>右上のボタンから有効化できます。</p></div></div>';

  const roundSetChoices = [['', '-- マップ固有のroundsを使用 --'], ...(state.shared.roundSets || []).map(r => [r.roundSetId, `${r.roundSetId} (${r.rounds?.length || 0}ラウンド) [共有]`])];

  const resolvedInitWeapons = (p.content.initialWeaponIds && p.content.initialWeaponIds.length)
    ? p.content.initialWeaponIds
    : (p.content.initialWeaponId ? [p.content.initialWeaponId] : []);
  const initWeaponRows = resolvedInitWeapons.map((wId, wi) => {
    const opts = weaponChoices(false).map(([v, label]) => `<option value="${esc(v)}" ${v === wId ? 'selected' : ''}>${esc(label)}</option>`).join('');
    return `<div class="subcard" style="padding:8px 10px"><div style="display:flex;gap:8px;align-items:center">
      <strong style="min-width:52px">銃 #${wi + 1}</strong>
      <select class="control" data-init-weapon-idx="${wi}">${opts}</select>
      <button class="tiny-button danger" data-action="del-init-weapon" data-index="${wi}">×</button>
    </div></div>`;
  }).join('');

  const initPerks = p.content.initialPerkIds || [];
  const initPerkRows = initPerks.map((pId, pi) => {
    const opts = perkChoices().map(([v, label]) => `<option value="${esc(v)}" ${v === pId ? 'selected' : ''}>${esc(label)}</option>`).join('');
    return `<div class="subcard" style="padding:8px 10px"><div style="display:flex;gap:8px;align-items:center">
      <strong style="min-width:68px">パーク #${pi + 1}</strong>
      <select class="control" data-init-perk-idx="${pi}">${opts}</select>
      <button class="tiny-button danger" data-action="del-init-perk" data-index="${pi}">×</button>
    </div></div>`;
  }).join('');

  const initArmorPieces = p.content.initialArmorPieces;
  const initArmorPiecesBody = initArmorPieces ? `
    <div class="field-grid four" style="margin-top:8px">
      ${textInput('content.initialArmorPieces.helmet', '頭 (helmet)', { mono: true, datalist: 'dl-materials' })}
      ${textInput('content.initialArmorPieces.chestplate', '胴 (chestplate)', { mono: true, datalist: 'dl-materials' })}
      ${textInput('content.initialArmorPieces.leggings', '脚 (leggings)', { mono: true, datalist: 'dl-materials' })}
      ${textInput('content.initialArmorPieces.boots', '足 (boots)', { mono: true, datalist: 'dl-materials' })}
    </div>
  ` : '';

  const meleeSlot1Based = (melee && melee.enabled !== false && melee.slot != null && Number(melee.slot) >= 0)
    ? String(Number(melee.slot) + 1)
    : '';
  const meleeSlotInputHtml = melee ? fieldBox(
    'content.meleeWeapon.slot',
    '近接スロット (1〜36 / 空でなし)',
    `<input class="control mono" data-melee-slot-1based="true" type="number" min="1" max="36" value="${esc(meleeSlot1Based)}" placeholder="空でなし (例: 1)">`,
    { tip: '近接武器を配置するスロット番号（1〜36、プレビュー番号と一致）。空欄にすると近接武器を付与しません。' }
  ) : '';

  const isRoleScope = Boolean(state.activeRoleId);
  const metadataCardHtml = card(
    isRoleScope ? '基本メタデータ (🔒 役職では変更不可)' : '基本メタデータ',
    isRoleScope ? 'マップ全体で共通の設定です。変更するには「ベース設定 (共通) に戻る」を押してください。' : 'マップ識別と参加人数・難易度・ワールド設定',
    `<div class="${isRoleScope ? 'role-blacklist-locked' : ''}">
      ${segment('マップ基本情報', `
        <div class="field-grid three">
          ${textInput('mapId', 'マップID', { mono: true, tip: '半角英数字・_・- のみ使用可。コマンドの指定名になります。' })}
          ${textInput('displayName', '表示名', { tip: 'スコアボードやタイトル等に表示される名前。' })}
          ${textInput('spatial.world', 'ワールド名', { mono: true, tip: 'このマップが存在するMinecraftワールド名。' })}
        </div>
      `)}
      ${segment('参加人数・進行', `
        <div class="field-grid three">
          ${numberInput('content.maxRounds', '最大ラウンド数', { min: 1, tip: 'このラウンドをクリアすると勝利になります。1〜maxRoundsのラウンド定義が必要です。' })}
          ${numberInput('content.requiredPlayers', '必要人数', { min: 1, tip: '自動開始カウントダウンに必要な最小人数。' })}
          ${numberInput('content.maxPlayers', '最大定員', { min: 1, tip: 'アリーナに参加できる最大人数（通常4人）。' })}
          ${numberInput('content.lobbyCountdownSeconds', 'ロビー待機時間 (秒)', { min: 1, tip: '必要人数に達してからゲームが自動開始するまでの待機秒数（初期値: 90秒）。' })}
          ${textInput('content.defaultDifficulty', '標準難易度ID', { mono: true, tip: '投票無し・同数時に適用される難易度ID（例: normal）。' })}
          ${selectInput('content.roundSetId', '共有ラウンドセット', roundSetChoices, { tip: '共通のラウンド構成（globals/rounds.json）を流用したい場合に指定します。マップ独自の「ラウンド」が1つも設定されていない（空の）ときだけこの共通セットが使われます。' })}
          ${selectInput('content.mobAttackDamageMode', 'モブ攻撃力計算', ENUMS.mobAttackDamageMode, { tip: 'モブの攻撃ダメージの計算方法です。\n・CONFIGURED_ONLY: モブ設定の攻撃力のみを使う\n・INCLUDE_EQUIPMENT: 手に持たせた剣などの武器攻撃力も加算する' })}
          ${numberInput('content.mobSpawnRange', '通常スポーン範囲', { min: 1, step: 1, tip: '生きているプレイヤーからこの距離（ブロック）以内にある窓やスポーン地点が優先して選ばれます。' })}
          ${textInput('content.proceduralGeneratorId', '自動生成プロファイルID', { mono: true, tip: 'プロシージャル生成モードで使用するジェネレーターID（通常マップでは空欄）。' })}
        </div>
      `)}
      ${segment('ワールド・戦闘フラグ', `
        <div class="field-grid two">
          ${checkInput('content.resetInventory', '開始時インベントリ初期化', { text: '開始時にインベントリを空にする', tip: '通常は ON にしてください。ゲーム開始時に元の持ち物を一時退避してアリーナ用装備に切り替え、退出・終了時に元のインベントリへ復元します。' })}
          ${checkInput('spatial.playerSpawnFallbackToWorldSpawn', 'ワールドスポーン代替', { text: '未設定時はワールドスポーンを使用', tip: '動作確認・テスト用の設定です。ON にすると、プレイヤースポーン座標やロビー座標が未設定のときにワールドの初期スポーン地点で代用します。通常のマップでは OFF にして個別の座標を設定してください。' })}
          ${checkInput('content.playerCollision', 'プレイヤー同士のぶつかり合い', { text: 'プレイヤー同士の押し出し (Collision) を有効にする', tip: 'OFF（既定）にすると味方同士ですり抜けます。ON にすると味方同士がぶつかり合うようになります。' })}
          ${checkInput('content.friendlyFire', 'フレンドリーファイア (FF)', { text: 'プレイヤー同士の攻撃・銃撃ダメージを有効にする', tip: 'OFF（既定）にすると味方への攻撃は無効になります。ON にすると殴りや銃撃が味方にも当たるようになります。' })}
        </div>
      `)}
    </div>`
  );

  const initialGearCardHtml = card('初期装備・インベントリ配置・初期エリア', 'ゲーム開始時の装備とスロット配置 (全項目 1〜36 / 空でなし)', `
      <div class="field-grid two">
        ${selectInput('content.initialArmorTier', '初期防具 Tier', armorTierChoices(), { numeric: true, tip: 'ゲーム開始時に最初から装備させる防具のTier番号です（0 で防具なし）。防具Tierを使わず、下の欄でヘルメットやチェストプレート等を1つずつ直接指定することもできます。' })}
        ${selectInput('content.initialSkillId', '初期スキル', skillChoices(), { tip: '開始時から所持するアクティブスキル。空欄でなし。' })}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head"><strong>インベントリ・スロット配置 (1〜36 / カンマ区切りで複数・空欄でなし)</strong></div>
        <div class="field-grid three">
          ${arrayInput('content.initialGunSlots', '銃スロット (数=所持上限)', { mono: true, numeric: true, placeholder: '例: 2, 3 (空で0個)', tip: '銃を配置するスロット番号（1〜36、カンマ区切り）。指定した個数がそのまま所持可能数になります。' })}
          ${numberInput('content.progression.extraGunSlot', '追加銃スロット (EXTRA_WEAPON用)', { min: 1, max: 36, tip: 'EXTRA_WEAPONパーク取得時に解放される銃スロット番号（1〜36、標準: 4）。' })}
          ${arrayInput('content.progression.skillSlots', 'スキルスロット (数=所持上限)', { mono: true, numeric: true, placeholder: '例: 5 (空で0個)', tip: 'スキルを配置するスロット番号（1〜36、カンマ区切り）。指定した個数がそのまま所持可能数になります。' })}
          ${arrayInput('content.progression.perkSlots', 'パークスロット (数=所持上限)', { mono: true, numeric: true, placeholder: '例: 7, 8, 9 (空で0個)', tip: 'パークを配置するスロット番号（1〜36、カンマ区切り）。指定した個数がそのまま所持可能数になります。' })}
          ${meleeSlotInputHtml}
        </div>
        <div class="field-grid three" style="margin-top:8px">
          ${checkInput('content.progression.autoOverflowToInventory', 'インベントリ自動溢れ配置', { default: true, text: 'アクティブ枠満杯時は自動でインベントリへ入れる' })}
          ${checkInput('content.progression.activatePerksInInventory', 'インベントリ内パーク有効', { default: true, text: 'アクティブ枠外のパーク効果も発動する' })}
          ${checkInput('content.progression.allowSlotSwapWithoutOverflow', 'はみ出し無し時も入替可', { default: true, text: '9枠以内でもスロット入替を許可' })}
        </div>
        ${renderInventorySlotPreview(p.content)}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <strong>初期銃 (${resolvedInitWeapons.length}本) ${helpTip('ゲーム開始時に付与する銃。複数本指定すると解放済み銃スロットへ順番に配置されます。')}</strong>
          ${btn('add-init-weapon', '＋ 銃を追加', 'secondary small')}
        </div>
        ${initWeaponRows || '<div class="muted-row">未指定（マップ内先頭の武器を自動付与、または空）。</div>'}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <strong>初期パーク (${initPerks.length}個) ${helpTip('ゲーム開始時に付与するパーク（複数可）。EXTRA_WEAPONを入れるとスロット4も解放されます。')}</strong>
          ${btn('add-init-perk', '＋ パークを追加', 'secondary small')}
        </div>
        ${initPerkRows || '<div class="muted-row">初期パークなし。</div>'}
      </div>
      <div class="subcard" style="margin-top:12px">
        <div class="subcard-head">
          <strong>カスタム初期防具パーツ ${helpTip('Tier指定とは別に、初期装備の防具マテリアルを部位単位で直指定します。')}</strong>
          ${initArmorPieces ? btn('toggle-init-armor-pieces', '解除する', 'danger small') : btn('toggle-init-armor-pieces', '＋ 直指定を使う', 'secondary small')}
        </div>
        ${initArmorPiecesBody || '<div class="muted-row">未指定（初期防具Tierのみ使用）。</div>'}
      </div>
      <div class="field ${isRoleScope ? 'field-role-forbidden' : ''}" style="margin-top:12px">
        <div class="field-label"><span class="field-title">初期開放エリア ${helpTip('ゲーム開始時点で最初から開いているエリア。少なくとも1つ選択推奨。')}${isRoleScope ? '<span class="role-field-lock-badge">🔒 共通</span>' : ''}</span></div>
        <div class="check-pills ${isRoleScope ? 'role-blacklist-locked' : ''}">${areaPills}</div>
      </div>
    `);

  return pageHeader(
    'MAP OVERVIEW',
    esc(p.displayName || p.mapId || 'マップ概要'),
    isRoleScope ? '役職モードでは「初期装備・インベントリ配置」「近接武器」「常時ポーション効果」をこの役職専用に上書きできます。' : 'マップの基本情報・初期装備・難易度・進行設定を管理します。',
    btn('toggle-detail', state.detailMode ? '通常表示' : '詳細キー表示', 'secondary small') +
    btn('show-json', '{} JSONプレビュー', 'secondary small')
  ) + banner + `
  <div class="stat-grid" style="margin-bottom:16px">
    <div class="stat-card cyan"><span class="stat-label">ラウンド</span><strong class="stat-value">${contentArr('rounds').length} / ${p.content.maxRounds}</strong><span class="stat-note">現在 / 最大ラウンド</span></div>
    <div class="stat-card"><span class="stat-label">定義モブ / 武器</span><strong class="stat-value">${contentArr('mobs').length} / ${contentArr('weapons').length}</strong><span class="stat-note">ローカル定義数</span></div>
    <div class="stat-card"><span class="stat-label">エリア / ドア / 窓</span><strong class="stat-value">${areas.length} / ${spatialArr('doors').length} / ${spatialArr('windows').length}</strong><span class="stat-note">空間枠組み</span></div>
    <div class="stat-card ${issue.errors.length ? 'warn' : 'ok'}"><span class="stat-label">検証状態</span><strong class="stat-value">${issue.errors.length ? issue.errors.length + ' エラー' : 'OK'}</strong><span class="stat-note">警告 ${issue.warnings.length} 件</span></div>
  </div>

  <div class="overview-grid">
    ${isRoleScope ? initialGearCardHtml : metadataCardHtml}
    ${isRoleScope ? metadataCardHtml : initialGearCardHtml}

    <div class="full">${card('近接武器 (Melee)', 'スロット0に常備される近接武器の設定', meleeSummaryBody,
      (melee ? btn('nav-to-melee', '詳細を編集 →', 'primary small') : '') +
      (melee ? btn('toggle-melee', '無効にする', 'danger small') : btn('toggle-melee', '＋ 有効にする', 'secondary small')))}</div>

    ${card('難易度プロファイル', '投票で選べる難易度ごとの倍率設定', diffRows || '<div class="muted-row">プロファイルがありません（標準設定で動作します）。</div>',
      (state.activeDifficultyId || state.activeRoleId) ? '' : btn('add-arr', '＋ 難易度追加', 'secondary small', 'data-root="content" data-key="difficultyProfiles"'))}

    ${card('マップ常時ポーション効果', 'アリーナ滞在中に全員へ付与し続ける効果', potionRows || '<div class="muted-row">常時ポーション効果はありません。</div>',
      btn('add-arr', '＋ 効果追加', 'secondary small', 'data-root="content" data-key="alwaysActivePotionEffects"'))}
  </div>`;
}

// ---------------------------------------------------------------------------
// 2. Rounds & Waves
// ---------------------------------------------------------------------------
function renderRounds() {
  const rounds = contentArr('rounds');
  const idx = (state.selectedIndices.rounds ?? 0);
  const safeIdx = idx >= 0 && idx < rounds.length ? idx : (rounds.length ? 0 : -1);
  const round = safeIdx >= 0 ? rounds[safeIdx] : null;

  const listHtml = rounds.map((r, i) => {
    const mobTotal = (r.waves || []).reduce((s, w) => s + (w.entries || []).reduce((es, e) => es + Number(e.count || 0), 0), 0);
    return `<button class="item-row ${i === safeIdx ? 'active' : ''}" data-action="select-round" data-index="${i}">
      <span class="item-avatar">◷</span>
      <span class="item-main"><strong>Round ${esc(r.roundNumber)}</strong><span>${(r.waves || []).length} ウェーブ · 計 ${mobTotal} 体</span></span>
      <span class="item-meta">
        <span class="tiny-button" data-action="move-arr" data-root="content" data-key="rounds" data-index="${i}" data-dir="-1" title="上へ">↑</span>
        <span class="tiny-button" data-action="move-arr" data-root="content" data-key="rounds" data-index="${i}" data-dir="1" title="下へ">↓</span>
      </span>
    </button>`;
  }).join('') || '<div class="empty-state"><div><strong>ラウンドがありません</strong><p>右上の「＋ ラウンド追加」で作成します。</p></div></div>';

  const sharedSetButtons = (state.shared.roundSets || []).map(rs =>
    btn('import-shared-roundset', `共有セット「${esc(rs.roundSetId)}」を取り込む`, 'secondary small', `data-id="${esc(rs.roundSetId)}"`)
  ).join('');

  let formHtml = '<div class="card"><div class="empty-state"><div><strong>ラウンドを選択してください</strong></div></div></div>';
  if (round) {
    const wavesHtml = (round.waves || []).map((w, wi) => {
      const entriesHtml = (w.entries || []).map((e, ei) => {
        const fs = e.fixedSpawn;
        const fsPanel = fs ? `<div class="subcard" style="margin-top:6px;background:rgba(102,215,209,.06)">
          <div class="subcard-head"><strong>固定スポーン設定 ${helpTip('通常の窓/湧き地点を使わず、指定座標に強制出現させます（ボス戦など）。')}</strong>
            <button class="tiny-button" data-action="add-fixed-loc" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}">＋ 座標追加</button>
          </div>
          <div class="field-grid">${selectInput(`content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.fixedSpawn.areaId`, '所属エリア', areaChoices(true), { tip: 'この固定スポーンが属するエリアID。' })}</div>
          ${(fs.locations || []).map((loc, li) => locationEditor(
            `content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.fixedSpawn.locations.${li}`,
            `固定出現座標 #${li + 1}`,
            loc,
            { actions: `<button class="tiny-button danger" data-action="del-fixed-loc" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}" data-l="${li}">×</button>` }
          )).join('')}
        </div>` : '';
        return `<tr>
          <td><select class="control" data-path="content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.mobId">${mobChoices(true).map(([v, l]) => `<option value="${esc(v)}" ${v === e.mobId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td>
          <td><input class="control mono inline-number" type="number" min="1" data-path="content.rounds.${safeIdx}.waves.${wi}.entries.${ei}.count" value="${esc(e.count ?? 1)}"></td>
          <td><button class="button small ${fs ? 'primary' : 'secondary'}" data-action="toggle-fixed-spawn" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}">${fs ? '固定ON' : '通常湧き'}</button></td>
          <td><button class="tiny-button danger" data-action="del-entry" data-r="${safeIdx}" data-w="${wi}" data-e="${ei}">×</button></td>
        </tr>${fs ? `<tr><td colspan="4">${fsPanel}</td></tr>` : ''}`;
      }).join('');

      return `<div class="subcard">
        <div class="subcard-head">
          <strong>Wave ${wi + 1} <span class="hint">(${ticks(w.spawnAtTick)})</span></strong>
          <div class="inline-actions">
            <button class="tiny-button danger" data-action="del-wave" data-r="${safeIdx}" data-w="${wi}">×</button>
          </div>
        </div>
        <div class="field-grid" style="margin-bottom:10px">
          ${numberInput(`content.rounds.${safeIdx}.waves.${wi}.spawnAtTick`, '出現開始時刻 (tick)', { min: 0, hint: ticks(w.spawnAtTick), tip: 'ラウンド開始（0 tick）から何 tick 後にこのウェーブが出現するかのタイミングです（20 tick = 1秒。例: 100 なら開始5秒後）。' })}
        </div>
        <div class="table-wrap"><table><thead><tr><th>出現モブ</th><th>出現数</th><th>固定座標湧き</th><th></th></tr></thead>
          <tbody>${entriesHtml || '<tr><td colspan="4" class="muted-row">出現モブがありません。</td></tr>'}</tbody>
        </table></div>
        <div style="margin-top:8px">${btn('add-entry', '＋ 出現モブを追加', 'secondary small', `data-r="${safeIdx}" data-w="${wi}"`)}</div>
      </div>`;
    }).join('');

    formHtml = card(`Round ${esc(round.roundNumber)}`, `${(round.waves || []).length} ウェーブ`, `
      <div class="field-grid" style="margin-bottom:14px">
        ${numberInput(`content.rounds.${safeIdx}.roundNumber`, 'ラウンド番号', { min: 1, tip: '1〜maxRoundsの連番にしてください。' })}
      </div>
      <div class="section-title"><div><h2>ウェーブ一覧</h2><p>複数ウェーブを時間差で出現させられます</p></div>${btn('add-wave', '＋ ウェーブ追加', 'secondary small', `data-r="${safeIdx}"`)}</div>
      ${wavesHtml || '<div class="muted-row">ウェーブがありません。</div>'}
      <div class="form-footer"><span class="muted-note">変更は自動保存されます</span>${btn('del-arr', 'このラウンドを削除', 'danger small', `data-root="content" data-key="rounds" data-index="${safeIdx}"`)}</div>
    `, btn('dup-round', '複製', 'secondary small', `data-index="${safeIdx}"`));
  }

  return pageHeader('CONTENT EDITOR', 'ラウンド・ウェーブ設定', '各ラウンドのウェーブ出現タイミングと出現モブ・数を設定します。',
    btn('add-round', '＋ ラウンド追加', 'primary') + sharedSetButtons) +
    `<div class="list-layout"><div class="card"><div class="item-list">${listHtml}</div></div><div class="form-card">${formHtml}</div></div>`;
}

// ---------------------------------------------------------------------------
// 3. Mobs
// ---------------------------------------------------------------------------
function renderMobs() {
  return renderEntityCollection({
    root: 'content',
    key: 'mobs',
    idKey: 'mobId',
    nameKey: 'displayName',
    icon: '♟',
    title: 'モブ定義',
    desc: '体力・速度・装備・特殊能力・ラウンド補正などをGUIで細かく設定できます。',
    sharedList: state.shared.mobs,
    sharedLabel: '共有モブ定義 (globals/mobs.json)',
    renderForm: (m, i) => renderMobForm(m, i)
  });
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
      ${checkInput(`${gunPath}.equipWeaponInHand`, '銃を手に持つ', { text: 'スポーン時にメインハンドに自動装備', tip: '選択した銃のアイテムをゾンビの右手に持たせます。' })}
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
        ${(String(item.material || '').toUpperCase().startsWith('LEATHER_') || Boolean(item.leatherColor)) ? textInput(`${prefix}.${slot}.leatherColor`, '革防具カラー (#RRGGBB)', { mono: true, placeholder: '#000000', tip: '革防具の場合の16進カラーコード。' }) : ''}
        ${numberInput(`${prefix}.${slot}.customModelData`, 'CustomModelData', { nullable: true, min: 0, tip: 'リソースパック用ID。空欄で未使用。' })}
        ${(String(item.material || '').toUpperCase() === 'PLAYER_HEAD' || Boolean(item.headTexture)) ? textInput(`${prefix}.${slot}.headTexture`, 'Skullテクスチャ', { mono: true, tip: 'PLAYER_HEAD用のテクスチャ。UUID / プレイヤー名 / Base64 / textures.minecraft.net / 任意の画像直リンクURL（MineSkin自動変換）に対応。' }) : ''}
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
  DISGUISE_PLAYERS_AS_ZOMBIE: { title: 'ゾンビ擬態', triggers: ['TICK', 'ATTACK', 'DAMAGE'], tip: '対象プレイヤーを他プレイヤーからゾンビ見た目にします。' }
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

function renderAbilityCard(ab, prefix, onDeleteAttr) {
  const t = (ab.type || 'EXPLOSION').toUpperCase();
  const meta = ABILITY_CARD_META[t] || { title: t, triggers: ENUMS.abilityTrigger, tip: '' };
  const trig = (ab.trigger || meta.triggers[0] || 'TICK').toUpperCase();
  const triggerChoices = meta.triggers.includes(trig) ? meta.triggers : [trig, ...meta.triggers];
  const triggerControl = triggerChoices.length > 1
    ? selectInput(`${prefix}.trigger`, '発動タイミング', triggerChoices, { tip: 'この能力が発動するタイミングです。' })
    : fieldBox(`${prefix}.trigger`, '発動タイミング', `<div class="control" style="background:transparent;border-color:transparent;padding-left:0"><strong>${esc(trig)}</strong></div>`, { tip: 'この能力の固定発動タイミングです。' });
  const isTick = trig === 'TICK';
  const targetChoices = abilityTargetChoices(t, trig);
  const currentTargetMode = (ab.targetMode || (trig === 'ATTACK' ? 'ATTACK_TARGET' : trig === 'DAMAGE' ? 'ATTACKER' : 'NEAREST')).toUpperCase();
  const showRadius = ['EXPLOSION', 'DAMAGE_AREA', 'SUMMON_DECOYS'].includes(t) ||
    (['POTION_EFFECT', 'IGNITE_TARGET', 'DISGUISE_PLAYERS_AS_ZOMBIE'].includes(t) && ['ALL', 'NEAREST'].includes(currentTargetMode));

  return `<div class="subcard">
    <div class="subcard-head">
      <strong>${esc(meta.title)} ${meta.tip ? helpTip(meta.tip) : ''}</strong>
      <button class="tiny-button danger" ${onDeleteAttr}>×</button>
    </div>
    <div class="field-grid three">
      ${triggerControl}
      ${numberInput(`${prefix}.chance`, '発動確率 (0.0〜1.0)', { min: 0, max: 1, step: 0.05, default: 1.0, tip: 'トリガー発生後に実際に発動する確率（1.0 = 100%、0.25 = 25%）。' })}
      ${isTick ? numberInput(`${prefix}.cooldownTicks`, '発動間隔 (tick)', { min: 0, hint: ticks(ab.cooldownTicks), tip: '再発動までの基本間隔（tick）。' }) : ''}
      ${isTick ? numberInput(`${prefix}.cooldownRandomTicks`, '間隔ランダム幅 (tick)', { min: 0, hint: ticks(ab.cooldownRandomTicks), tip: '基本間隔に 0〜指定値 tick のランダムな揺らぎを加えます。' }) : ''}
      ${targetChoices ? selectInput(`${prefix}.targetMode`, '対象プレイヤー', targetChoices, { tip: 'この能力を適用するプレイヤー対象を選びます。' }) : ''}
      ${showRadius ? numberInput(`${prefix}.radius`, t === 'SUMMON_DECOYS' ? '出現半径' : '範囲半径', { min: 0, step: 0.5, tip: t === 'SUMMON_DECOYS' ? '偽物を周囲に散らす半径（ブロック）。' : '効果範囲の半径（ブロック）。' }) : ''}
      ${['EXPLOSION', 'DAMAGE_AREA', 'BEAM', 'GUN_SHOT', 'FIRE_TRAIL', 'PROJECTILE_BURST'].includes(t) ? numberInput(`${prefix}.damage`, 'ダメージ', { min: -1, step: 0.5, tip: '与えるダメージ量（GUN_SHOT時は -1 で銃の設定を使用）。' }) : ''}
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

  const isMannequin = String(m.entityType || '').toUpperCase() === 'MANNEQUIN' || m.skinUuid || m.mimicRandomPlayer || m.belowName;
  const showSlimeSize = isSlimeSizedEntity(m.entityType, m.size);
  const showNameTagAlways = m.showNameTag !== false;

  const basicBody = `
  ${segment('識別・見た目・ネームタグ', `
    <div class="field-grid three">
      ${textInput(`${pfx}.mobId`, 'モブID', { mono: true, tip: 'ウェーブや召喚で参照する一意ID。' })}
      ${textInput(`${pfx}.displayName`, '表示名', { tip: 'ボスバー・メッセージ等に使う名前（&色コード可）。' })}
      ${textInput(`${pfx}.entityType`, 'EntityType', { mono: true, datalist: 'dl-entities', tip: 'スポーンする生存EntityType（ZOMBIE, HUSK, WOLF, BLAZE, MANNEQUIN等）。MANNEQUIN を指定するとプレイヤー見た目でゾンビAIとして動きます。' })}
      ${isMannequin ? textInput(`${pfx}.skinUuid`, 'マネキンスキン', { mono: true, placeholder: 'UUID / 名前 / Base64 / URL / RANDOM_PLAYER', tip: 'MANNEQUIN用スキン。UUID / プレイヤー名 / Base64 / textures.minecraft.net / 任意の画像直リンクURL（MineSkin自動変換） / RANDOM_PLAYER に対応。' }) : ''}
      ${(String(m.entityType || '').toUpperCase() === 'MANNEQUIN' || m.mimicRandomPlayer) ? checkInput(`${pfx}.mimicRandomPlayer`, '参加プレイヤー模倣', { text: '参加中のランダムなプレイヤーをコピー', tip: 'ONにすると、参加中のランダムなプレイヤーのスキン・ネームタグ・belownameをマネキンに反映します。' }) : ''}
      ${(String(m.entityType || '').toUpperCase() === 'MANNEQUIN' || m.belowName) ? textInput(`${pfx}.belowName`, 'マネキン BelowName', { tip: 'MANNEQUINのネームタグ下に表示するテキスト（&色コード、{player}可）。空欄時は模倣プレイヤーのbelownameを使用。' }) : ''}
      ${numberInput(`${pfx}.scale`, 'サイズ倍率', { min: 0.1, step: 0.1, tip: '見た目のスケール倍率（標準1.0）。' })}
      ${showSlimeSize ? numberInput(`${pfx}.size`, 'Slime系サイズ (-1で自動)', { min: -1, tip: 'スライム/マグマキューブ用サイズ。通常モブは-1。' }) : ''}
      ${textInput(`${pfx}.nameTag`, 'ネームタグ', { tip: '頭上に表示するネームタグ（&色コード、{player}, {displayName}, {mobId}可）。空欄時はshowNameTag設定に従います。' })}
      ${triBoolInput(`${pfx}.showNameTag`, 'ネームタグ表示', { tip: '未指定(自動)ではnameTag指定時やMANNEQUINランダムプレイヤー模倣時に表示します。' })}
      ${showNameTagAlways ? checkInput(`${pfx}.nameTagAlwaysVisible`, 'ネームタグ常時表示', { text: '遠距離からでもネームタグを表示する', tip: 'ONで視線を合わせていなくてもネームタグが表示されます (isCustomNameVisible)。' }) : ''}
    </div>
  `)}
  ${segment('戦闘・行動・報酬', `
    <div class="field-grid four">
      ${numberInput(`${pfx}.maxHealth`, '最大体力', { min: 0.5, step: 1, tip: '初期HP。20がプレイヤーと同じハート10個分。' })}
      ${numberInput(`${pfx}.movementSpeed`, '移動速度', { min: 0, step: 0.01, tip: '通常ゾンビは0.23程度。' })}
      ${numberInput(`${pfx}.attackDamage`, '攻撃力', { min: 0, step: 0.5, tip: '近接攻撃ダメージ（ハート0.5個=1.0）。' })}
      ${numberInput(`${pfx}.goldReward`, '撃破報酬 Gold', { min: 0, tip: '倒したプレイヤーに付与されるGold。' })}
      ${selectInput(`${pfx}.targetRule`, 'ターゲット規則', ENUMS.mobTargetRule, { tip: [
        '生存プレイヤーのうち誰を狙うかの規則:',
        '• NEAREST_ALIVE: 最も近い生存プレイヤーを優先。',
        '• RANDOM_ALIVE: 生存プレイヤーからランダムに選択。',
        '• LOWEST_HEALTH: 残りHPが最も少ない生存プレイヤーを優先。',
        '• NONE: プレイヤーを自動ターゲットしない。'
      ].join('\n') })}
      ${selectInput(`${pfx}.aiType`, 'AIタイプ', ENUMS.mobAiType, { tip: 'モブの移動・行動AIの種類です。\n・VANILLA: 通常のバニラAI\n・CUSTOM_CHASE: マップのAIノード経路を辿って追跡\n・NO_AI: その場から動かず固定配置\n・BOSS: ボス用AI' })}
      ${numberInput(`${pfx}.despawnTicks`, '自動消滅時間', { min: 0, hint: ticks(m.despawnTicks), tip: '0で無効。正の値で指定tick後に自動消滅。' })}
    </div>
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
          ${numberInput(`${pfx}.powerUpDrop.chance`, 'ドロップ確率 (0.0〜1.0)', { min: 0, max: 1, step: 0.05, tip: '撃破時にパワーアップをドロップする確率（例: 0.15 = 15%、1.0 = 100%確定）。' })}
          ${arrayInput(`${pfx}.powerUpDrop.powerUpIds`, '落とすパワーアップID (空で全体から抽選)', { mono: true, tip: 'このモブが落とすパワーアップIDをカンマ区切りで指定します。空欄時は有効な全パワーアップから dropWeight で重み付き抽選します。' })}
          ${arrayInput(`${pfx}.powerUpDrop.allowedWaves`, '落とすウェーブ番号 (空で全ウェーブ)', { mono: true, numeric: true, placeholder: '例: 1, 2', tip: 'ドロップ可能なウェーブ番号をカンマ区切りで指定します。空欄で全ウェーブ対象。' })}
          ${numberInput(`${pfx}.powerUpDrop.minRound`, '開始ラウンド', { min: 1 })}
          ${numberInput(`${pfx}.powerUpDrop.maxRound`, '終了ラウンド', { min: 1 })}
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
      ['SPAWN_AT_TARGET', '着弾時召喚', '弾命中時や死亡時にターゲットの足元へ別モブを召喚します']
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
  ${legacyWarnHtml}`;
}

// ---------------------------------------------------------------------------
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
  if (activeModules.block) {
    moduleCards.push(`<div class="subcard">
      <div class="subcard-head"><strong>ガード軽減（BLOCK） ${helpTip('右クリック動作が BLOCK の時に有効になるシールドガードの軽減率を設定します（近接特化）。')}</strong><button class="tiny-button danger" data-action="toggle-weapon-module" data-path="${pfx}" data-module="block" data-enable="false">×</button></div>
      <div class="field-grid two">
        ${checkInput(`${pfx}.blockEnabled`, 'ガード有効 (BLOCK時)', { text: '右クリガードを使用可能にする' })}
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
      ${checkInput(`${pfx}.enabled`, '近接武器を有効化', { default: true, text: '開始時に近接武器を付与（OFFで0個）' })}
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

const CONDITION_TYPE_CHOICES = [
  ['AND', '論理: AND (すべて満たす)'],
  ['OR', '分岐: OR (上から優先・最初に一致した1つ)'],
  ['MATCH_ALL', '並列: MATCH_ALL (一致した枝をすべて重ねる)'],
  ['NOT', '論理: NOT (条件を反転)'],
  ['XOR', '論理: XOR (1つだけ満たす)'],
  ['HEALTH', '条件: 現在HP'],
  ['MAX_HEALTH', '条件: 最大HP'],
  ['HAS_PERK', '条件: パーク所持 (インベントリ含む)'],
  ['ACTIVE_PERK', '条件: パーク装備中 (アクティブスロット内)'],
  ['HAS_SKILL', '条件: スキル所持 (インベントリ含む)'],
  ['ACTIVE_SKILL', '条件: スキル装備中 (アクティブスロット内)'],
  ['HAS_WEAPON', '条件: 銃所持 (インベントリ含む)'],
  ['ACTIVE_WEAPON', '条件: 銃装備中 (アクティブスロット内)'],
  ['HELD_WEAPON', '条件: 手に持っている銃'],
  ['NEARBY_MOBS', '条件: 周囲の生存モブ数'],
  ['TOTAL_ALIVE_MOBS', '条件: 全体の生存モブ数'],
  ['PLAYER_COUNT', '条件: プレイヤー人数'],
  ['PLAYER_DOWN_COUNT', '条件: ダウン/死亡人数'],
  ['POWER_ENABLED', '条件: 電源 ON/OFF'],
  ['PLAYER_GOLD', '条件: 所持ゴールド'],
  ['PLAYER_KILLS', '条件: 個人キル数'],
  ['TEAM_KILLS', '条件: チーム合計キル数'],
  ['ROUND_NUMBER', '条件: 現在ラウンド'],
  ['IS_SNEAKING', '条件: スニーク中'],
  ['DOOR_OPENED', '条件: ドア開放済み'],
  ['AREA_UNLOCKED', '条件: エリア解放済み'],
  ['POWERUP_ACTIVE', '条件: パワーアップ発動中']
];

const CONDITION_OP_CHOICES = [
  ['>=', '以上 (>=)'],
  ['<=', '以下 (<=)'],
  ['>', 'より大きい (>)'],
  ['<', '未満 (<)'],
  ['==', '等しい (==)'],
  ['!=', '等しくない (!=)'],
  ['BETWEEN', '範囲内 (以上〜以下)']
];

function defaultConditionNode(type = 'HEALTH') {
  const t = String(type || 'AND').toUpperCase();
  return {
    type: t,
    children: [],
    op: '>=',
    value: t === 'HEALTH' ? 2 : t === 'NEARBY_MOBS' ? 2 : t === 'ROUND_NUMBER' ? 1 : 0,
    maxValue: t === 'HEALTH' ? 3 : 0,
    targetId: '',
    radius: 8,
    flag: true,
    amountMultiplier: null,
    amountBonus: null,
    durationMultiplier: null,
    rangeBonus: null
  };
}

function hasNodeOverrides(node) {
  if (!node) return false;
  return node.amountMultiplier != null || node.amountBonus != null || node.durationMultiplier != null || node.rangeBonus != null;
}

function renderConditionNode(condPath, node, depth = 0, deleteBtnHtml = '', allowNodeOverrides = true) {
  const t = String(node.type || 'AND').toUpperCase();
  const isGate = ['AND', 'OR', 'MATCH_ALL', 'NOT', 'XOR'].includes(t);
  const op = String(node.op || '>=').toUpperCase();
  const children = node.children || [];
  const depthColors = ['rgba(56,189,248,0.28)', 'rgba(167,139,250,0.28)', 'rgba(52,211,153,0.28)', 'rgba(251,191,36,0.28)'];
  const borderCol = isGate ? depthColors[depth % depthColors.length] : 'var(--border-soft)';

  let bodyHtml = '';
  if (isGate) {
    const childHtml = children.map((ch, ci) =>
      renderConditionNode(
        `${condPath}.children.${ci}`,
        ch,
        depth + 1,
        `<button class="tiny-button danger" data-action="del-cond-child" data-path="${condPath}.children" data-index="${ci}" title="この条件を削除">×</button>`,
        allowNodeOverrides
      )
    ).join('');
    const canAddMore = t !== 'NOT' || children.length === 0;
    const gateNote = t === 'NOT'
      ? '<span class="muted-row">子条件（1つ目）が満たされないときに真になります。</span>'
      : children.length === 0
        ? '<span class="muted-row">子条件がありません（下のボタンから追加してください）。</span>'
        : '';
    bodyHtml = `
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;padding-left:10px;border-left:2px solid ${borderCol}">
        ${childHtml || gateNote}
        ${canAddMore ? `<div class="inline-actions" style="margin-top:4px">
          <button type="button" class="button secondary small" data-action="add-cond-child" data-path="${condPath}.children" data-type="HEALTH">＋ 条件追加</button>
          <button type="button" class="button secondary small" data-action="add-cond-child" data-path="${condPath}.children" data-type="OR">＋ OR分岐(優先)</button>
          <button type="button" class="button secondary small" data-action="add-cond-child" data-path="${condPath}.children" data-type="MATCH_ALL">＋ 並列(重ね掛け)</button>
          <button type="button" class="button secondary small" data-action="add-cond-child" data-path="${condPath}.children" data-type="AND">＋ ANDグループ</button>
          <button type="button" class="button secondary small" data-action="add-cond-child" data-path="${condPath}.children" data-type="NOT">＋ NOT反転</button>
        </div>` : ''}
      </div>`;
  } else {
    const isNumeric = ['HEALTH', 'MAX_HEALTH', 'NEARBY_MOBS', 'TOTAL_ALIVE_MOBS', 'PLAYER_COUNT', 'PLAYER_DOWN_COUNT', 'PLAYER_GOLD', 'PLAYER_KILLS', 'TEAM_KILLS', 'ROUND_NUMBER'].includes(t);
    const fields = [];
    if (t === 'NEARBY_MOBS') {
      fields.push(numberInput(`${condPath}.radius`, '検索半径', { min: 0.5, step: 0.5 }));
      fields.push(selectInput(`${condPath}.targetId`, '対象モブ (空で全モブ)', [['', '-- 全モブ --'], ...mobChoices(false)]));
    } else if (t === 'TOTAL_ALIVE_MOBS') {
      fields.push(selectInput(`${condPath}.targetId`, '対象モブ (空で全モブ)', [['', '-- 全モブ --'], ...mobChoices(false)]));
    } else if (t === 'PLAYER_COUNT') {
      fields.push(checkInput(`${condPath}.flag`, 'カウント対象', { text: '生存プレイヤーのみ (OFFで参加者全員)' }));
    } else if (t === 'HAS_PERK' || t === 'ACTIVE_PERK') {
      fields.push(selectInput(`${condPath}.targetId`, 'パークID', perkChoices()));
    } else if (t === 'HAS_SKILL' || t === 'ACTIVE_SKILL') {
      fields.push(selectInput(`${condPath}.targetId`, 'スキルID', skillChoices()));
    } else if (t === 'HAS_WEAPON' || t === 'ACTIVE_WEAPON' || t === 'HELD_WEAPON') {
      fields.push(selectInput(`${condPath}.targetId`, '銃ID', weaponChoices(true)));
    } else if (t === 'DOOR_OPENED') {
      fields.push(selectInput(`${condPath}.targetId`, 'ドアID', conditionDoorChoices(node.targetId)));
    } else if (t === 'AREA_UNLOCKED') {
      fields.push(selectInput(`${condPath}.targetId`, 'エリアID', areaChoices(true)));
    } else if (t === 'POWERUP_ACTIVE') {
      fields.push(textInput(`${condPath}.targetId`, 'パワーアップID (空で任意)', { mono: true, placeholder: 'INSTA_KILL / DOUBLE_GOLD' }));
    } else if (t === 'POWER_ENABLED') {
      fields.push(checkInput(`${condPath}.flag`, '電源状態', { text: '電源が ON のとき真 (OFFなら電源OFF時)' }));
    } else if (t === 'IS_SNEAKING') {
      fields.push(checkInput(`${condPath}.flag`, 'スニーク状態', { text: 'スニーク中のとき真 (OFFなら非スニーク時)' }));
    }

    if (isNumeric) {
      fields.push(selectInput(`${condPath}.op`, '比較', CONDITION_OP_CHOICES));
      fields.push(numberInput(`${condPath}.value`, op === 'BETWEEN' ? '最小値' : '比較値', { step: ['HEALTH', 'MAX_HEALTH'].includes(t) ? 0.5 : 1 }));
      if (op === 'BETWEEN') {
        fields.push(numberInput(`${condPath}.maxValue`, '最大値', { step: ['HEALTH', 'MAX_HEALTH'].includes(t) ? 0.5 : 1 }));
      }
    }
    bodyHtml = `<div class="field-grid four" style="margin-top:6px">${fields.join('')}</div>`;
  }

  const showOverrides = allowNodeOverrides && hasNodeOverrides(node);
  const overrideToggleBtn = allowNodeOverrides && !showOverrides
    ? `<button type="button" class="tiny-button" data-action="toggle-node-modifier" data-path="${condPath}" title="この条件枝が一致した時の効果変化値を設定">＋ 効果変化</button>`
    : '';
  const layerSummaryText = showOverrides ? summarizeConditionNode(node, true, true) : '';
  const layerOutcomeText = showOverrides ? summarizeNodeOverrides(node) : '';
  const overrideHtml = showOverrides ? `
    <div style="margin-top:8px;padding:8px;border-radius:6px;background:rgba(167,139,250,0.08);border:1px solid rgba(167,139,250,0.25)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <strong style="font-size:12px">この枝が一致した時の効果変化</strong>
        <button type="button" class="tiny-button danger" data-action="toggle-node-modifier" data-path="${condPath}" title="この枝の効果変化設定を解除">×</button>
      </div>
      <div class="field-grid four">
        ${numberInput(`${condPath}.amountMultiplier`, '効果量倍率', { nullable: true, min: 0, step: 0.05 })}
        ${numberInput(`${condPath}.amountBonus`, '効果量加算', { nullable: true, step: 0.5 })}
        ${numberInput(`${condPath}.durationMultiplier`, '持続倍率', { nullable: true, min: 0, step: 0.05 })}
        ${numberInput(`${condPath}.rangeBonus`, '範囲加算', { nullable: true, step: 0.5 })}
      </div>
      <div style="margin-top:6px;padding:6px 8px;border-radius:6px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.22);font-size:12px;color:var(--text)">
        <strong>📝 条件まとめ:</strong> ${esc(layerSummaryText)} のときに、${esc(layerOutcomeText ? `${layerOutcomeText} にする` : '基本効果のまま')}
      </div>
    </div>` : '';

  return `<div class="subcard" style="margin:0;border-color:${borderCol};background:rgba(255,255,255,0.02)">
    <div class="subcard-head">
      <div style="display:flex;align-items:center;gap:8px;flex:1">
        ${selectInput(`${condPath}.type`, isGate ? '論理ゲート' : '条件種別', CONDITION_TYPE_CHOICES)}
      </div>
      <div class="inline-actions">${overrideToggleBtn}${deleteBtnHtml}</div>
    </div>
    ${bodyHtml}
    ${overrideHtml}
  </div>`;
}

function summarizeConditionOp(op, val, maxVal) {
  const o = String(op || '>=').toUpperCase();
  const v = val ?? 0;
  if (o === 'BETWEEN') return `${v}〜${maxVal ?? 0} の範囲内`;
  if (o === '>=') return `${v} 以上`;
  if (o === '<=') return `${v} 以下`;
  if (o === '>') return `${v} より大きい`;
  if (o === '<') return `${v} 未満`;
  if (o === '==') return `${v} と等しい`;
  if (o === '!=') return `${v} 以外`;
  return `${o} ${v}`;
}

function summarizeNodeOverrides(node) {
  if (!node || typeof node !== 'object') return '';
  const parts = [];
  if (node.amountMultiplier != null && Number(node.amountMultiplier) !== 1) parts.push(`効果量×${node.amountMultiplier}`);
  if (node.amountBonus != null && Number(node.amountBonus) !== 0) parts.push(`効果量${Number(node.amountBonus) >= 0 ? '+' : ''}${node.amountBonus}`);
  if (node.durationMultiplier != null && Number(node.durationMultiplier) !== 1) parts.push(`持続時間×${node.durationMultiplier}`);
  if (node.rangeBonus != null && Number(node.rangeBonus) !== 0) parts.push(`範囲${Number(node.rangeBonus) >= 0 ? '+' : ''}${node.rangeBonus}`);
  return parts.length ? parts.join('・') : '';
}

function summarizeConditionNode(node, isRoot = true, skipOverrides = false) {
  if (!node || typeof node !== 'object') return '条件未設定';
  const t = String(node.type || 'AND').toUpperCase();
  const children = Array.isArray(node.children) ? node.children : [];
  const ov = skipOverrides ? '' : summarizeNodeOverrides(node);
  const ovSuffix = ov ? ` のときに ${ov} にする` : '';
  if (t === 'AND' || t === 'OR' || t === 'MATCH_ALL' || t === 'XOR') {
    if (!children.length) return `(${t}: 子条件なし)${ovSuffix}`;
    const joiner = t === 'AND' ? ' かつ ' : t === 'OR' ? ' または ' : t === 'MATCH_ALL' ? ' ／ ' : ' 排他的論理和(XOR) ';
    const inner = children.map(ch => summarizeConditionNode(ch, false, skipOverrides)).join(joiner);
    const wrapped = t === 'MATCH_ALL'
      ? `(${inner} のうち一致した全て)`
      : isRoot || children.length === 1 ? inner : `(${inner})`;
    return ov ? `(${wrapped})${ovSuffix}` : wrapped;
  }
  if (t === 'NOT') {
    if (!children.length) return `(NOT: 子条件なし)${ovSuffix}`;
    return `(${summarizeConditionNode(children[0], false, skipOverrides)})ではない${ovSuffix}`;
  }
  const opStr = summarizeConditionOp(node.op, node.value, node.maxValue);
  const tid = node.targetId ? `「${node.targetId}」` : '';
  let base = t;
  switch (t) {
    case 'HEALTH': base = `現在HPが ${opStr}`; break;
    case 'MAX_HEALTH': base = `最大HPが ${opStr}`; break;
    case 'HAS_PERK': base = `パーク${tid || '未選択'}を所持`; break;
    case 'ACTIVE_PERK': base = `パーク${tid || '未選択'}がアクティブスロットにある`; break;
    case 'HAS_SKILL': base = `スキル${tid || '未選択'}を所持`; break;
    case 'ACTIVE_SKILL': base = `スキル${tid || '未選択'}がアクティブスロットにある`; break;
    case 'HAS_WEAPON': base = `銃${tid || '未選択'}を所持`; break;
    case 'ACTIVE_WEAPON': base = `銃${tid || '未選択'}がアクティブスロットにある`; break;
    case 'HELD_WEAPON': base = `銃${tid || '未選択'}を手に持っている`; break;
    case 'NEARBY_MOBS': base = `周囲${node.radius ?? 8}mの${node.targetId ? `${tid}の` : ''}モブ数が ${opStr}`; break;
    case 'TOTAL_ALIVE_MOBS': base = `全体の${node.targetId ? `${tid}の` : ''}生存モブ数が ${opStr}`; break;
    case 'PLAYER_COUNT': base = `${node.flag === false ? '参加' : '生存'}プレイヤー数が ${opStr}`; break;
    case 'PLAYER_DOWN_COUNT': base = `ダウン/死亡人数が ${opStr}`; break;
    case 'POWER_ENABLED': base = `電源が${node.flag === false ? 'OFF' : 'ON'}`; break;
    case 'PLAYER_GOLD': base = `所持ゴールドが ${opStr}`; break;
    case 'PLAYER_KILLS': base = `個人キル数が ${opStr}`; break;
    case 'TEAM_KILLS': base = `チーム合計キル数が ${opStr}`; break;
    case 'ROUND_NUMBER': base = `現在ラウンドが ${opStr}`; break;
    case 'IS_SNEAKING': base = node.flag === false ? 'スニークしていない' : 'スニーク中'; break;
    case 'DOOR_OPENED': base = `ドア${tid || '未選択'}が開放済み`; break;
    case 'AREA_UNLOCKED': base = `エリア${tid || '未選択'}が解放済み`; break;
    case 'POWERUP_ACTIVE': base = `パワーアップ${tid || '(任意)'}が発動中`; break;
  }
  return ov ? `(${base}${ovSuffix})` : base;
}

function summarizeWeaponModOutcome(cm) {
  if (!cm) return '';
  const parts = [];
  if (cm.damageMultiplier != null && Number(cm.damageMultiplier) !== 1) parts.push(`与ダメ×${cm.damageMultiplier}`);
  if (cm.damageBonus) parts.push(`与ダメ${Number(cm.damageBonus) >= 0 ? '+' : ''}${cm.damageBonus}`);
  if (cm.fireCooldownMultiplier != null && Number(cm.fireCooldownMultiplier) !== 1) parts.push(`連射間隔×${cm.fireCooldownMultiplier}`);
  if (cm.reloadTicksMultiplier != null && Number(cm.reloadTicksMultiplier) !== 1) parts.push(`リロード時間×${cm.reloadTicksMultiplier}`);
  if (cm.spreadMultiplier != null && Number(cm.spreadMultiplier) !== 1) parts.push(`拡散×${cm.spreadMultiplier}`);
  if (cm.headshotDamageMultiplier != null && Number(cm.headshotDamageMultiplier) !== 1) parts.push(`HSダメ×${cm.headshotDamageMultiplier}`);
  if (cm.knockbackMultiplier != null && Number(cm.knockbackMultiplier) !== 1) parts.push(`ノックバック×${cm.knockbackMultiplier}`);
  if (cm.pelletBonus) parts.push(`ペレット${Number(cm.pelletBonus) >= 0 ? '+' : ''}${cm.pelletBonus}`);
  if (cm.pierceBonus) parts.push(`貫通${Number(cm.pierceBonus) >= 0 ? '+' : ''}${cm.pierceBonus}`);
  if (cm.rangeMultiplier != null && Number(cm.rangeMultiplier) !== 1) parts.push(`射程×${cm.rangeMultiplier}`);
  return parts.length ? `${parts.join('、')} にする` : '補正値そのまま';
}

function hasAnyTreeOverride(node) {
  if (!node || typeof node !== 'object') return false;
  if (hasNodeOverrides(node)) return true;
  return Array.isArray(node.children) && node.children.some(hasAnyTreeOverride);
}

function summarizeEffectOutcome(ef) {
  if (!ef) return 'この効果を発動';
  const mode = String(ef.conditionMode || 'GATE').toUpperCase();
  if (mode !== 'MODIFY') {
    return hasAnyTreeOverride(ef.condition) ? '各条件枝の変化を適用して発動' : 'この効果を発動';
  }
  const parts = [];
  if (ef.conditionalAmountMultiplier != null && Number(ef.conditionalAmountMultiplier) !== 1) parts.push(`効果量×${ef.conditionalAmountMultiplier}`);
  if (ef.conditionalAmountBonus) parts.push(`効果量${Number(ef.conditionalAmountBonus) >= 0 ? '+' : ''}${ef.conditionalAmountBonus}`);
  if (ef.conditionalDurationMultiplier != null && Number(ef.conditionalDurationMultiplier) !== 1) parts.push(`持続時間×${ef.conditionalDurationMultiplier}`);
  if (ef.conditionalRangeBonus) parts.push(`範囲${Number(ef.conditionalRangeBonus) >= 0 ? '+' : ''}${ef.conditionalRangeBonus}`);
  if (parts.length) return `基本効果を ${parts.join('、')} にする`;
  return hasAnyTreeOverride(ef.condition) ? '各条件枝の変化を適用する（不一致時は基本効果のまま）' : '基本効果のまま発動';
}

function renderConditionEditor(condPath, cond, label = '発動条件', outcomeText = '', allowNodeOverrides = true) {
  if (!cond) {
    if (!allowNodeOverrides) {
      return `<div class="inline-actions" style="margin-top:8px">
        <button type="button" class="button secondary small" data-action="toggle-effect-condition" data-path="${condPath}" data-type="HEALTH">＋ ${esc(label)}を追加 (単一)</button>
        <button type="button" class="button secondary small" data-action="toggle-effect-condition" data-path="${condPath}" data-type="AND">＋ ANDグループ</button>
        <button type="button" class="button secondary small" data-action="toggle-effect-condition" data-path="${condPath}" data-type="OR">＋ ORグループ</button>
      </div>`;
    }
    return `<div class="inline-actions" style="margin-top:8px">
      <button type="button" class="button secondary small" data-action="toggle-effect-condition" data-path="${condPath}" data-type="HEALTH">＋ 単一条件</button>
      <button type="button" class="button secondary small" data-action="toggle-effect-condition" data-path="${condPath}" data-type="OR">＋ 分岐 (OR: 上から1つ採用)</button>
      <button type="button" class="button secondary small" data-action="toggle-effect-condition" data-path="${condPath}" data-type="MATCH_ALL">＋ 並列 (一致分すべて重ねる)</button>
      <button type="button" class="button secondary small" data-action="toggle-effect-condition" data-path="${condPath}" data-type="AND">＋ 全一致 (AND)</button>
    </div>`;
  }
  const hasPerLayerOverrides = allowNodeOverrides && hasAnyTreeOverride(cond);
  const summaryHtml = hasPerLayerOverrides ? '' : `
    <div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.22);font-size:12px;color:var(--text)">
      <strong>📝 条件まとめ:</strong> ${esc(summarizeConditionNode(cond, true))}${esc(outcomeText ? ` のときに、${outcomeText}` : ' のときに発動')}
    </div>`;
  return `<div style="margin-top:8px">
    ${renderConditionNode(condPath, cond, 0, `<button type="button" class="tiny-button danger" data-action="toggle-effect-condition" data-path="${condPath}" title="条件を解除">×</button>`, allowNodeOverrides)}
    ${summaryHtml}
  </div>`;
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
  const isProj = resolvedDelivery === 'PROJECTILE' || (!resolvedDelivery && (resolvedMode === 'PROJECTILE_EXPLOSIVE' || resolvedMode === 'PROJECTILE_EFFECT')) || !!u.projectileVisualMaterial || (u.projectileSpeed != null && u.projectileSpeed > 0);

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
      ${u.infiniteAmmo !== true ? numberInput(`${pfx}.reserveAmmo`, '予備弾薬数', { min: 0, tip: '所持できる予備弾薬の最大数。', ...fOpts('reserveAmmo') }) : ''}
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
    ['scriptedInteractions', 'スクリプト地点', spatialArr('scriptedInteractions').length],
    ['terrainTemplates', '地形アセット', spatialArr('terrainTemplates').length],
    ['roundTerrainEvents', 'ラウンド地形イベント', spatialArr('roundTerrainEvents').length]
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
    scriptedInteractions: { key: 'scriptedInteractions', idKey: 'interactionId', nameKey: 'interactionId', icon: '✦', desc: '謎解きや有料の跳ね橋・一時バリケード等のスイッチ仕掛けを設定します。', render: renderScriptedForm },
    terrainTemplates: { key: 'terrainTemplates', idKey: 'templateId', nameKey: 'displayName', icon: '❖', desc: 'スキルやスクリプト地点から呼び出すマップ固有の建築アセット（設計図）を管理します。', render: renderTerrainTemplateForm },
    roundTerrainEvents: { key: 'roundTerrainEvents', idKey: 'eventId', nameKey: 'eventId', icon: '◷', desc: '指定ラウンド開始時にランダム遮蔽物などを自動出現させるイベントを設定します。', render: renderRoundTerrainEventForm }
  };
  const cfg = configs[tab] || configs.shops;
  let extraGuide = '';
  if (tab === 'terrainTemplates') {
    extraGuide = card(
      '💡 地形アセット（テンプレート）の作り方',
      '凝った形の橋・砦・バリケードなどを「設計図」として保存し、スキルやスクリプト地点から何度でも呼び出せます',
      `<p class="muted-note">• <strong>ゲーム内エディタで作る（おすすめ）：</strong> <code>/zombies edit</code> → 総合メニュー「地形編集」で2点選択し、「選択範囲をアセット登録」を使うと、階段やフェンスの向きも含めて自動保存されます。<br>• <strong>Webだけで指定する：</strong> 下の「コピー元ワールド範囲」に、建築物が置いてあるワールド座標と基準点（Anchor）を入力すると、試合中にそこから形をコピーして配置します。</p>`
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
  ${hologramFields(`${pfx}.hologram`)}`;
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
  ${hologramFields(`${pfx}.hologram`)}`;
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
  ${hologramFields(`${pfx}.hologram`)}`;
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
      </div>
      ${t === 'TELEPORT' ? locationEditor(`${prefix}.${listKey}.${ai}.destination`, 'テレポート先座標', a.destination) : ''}
      ${['TERRAIN_PLACE', 'TERRAIN_TOGGLE', 'TERRAIN_REVERT', 'TERRAIN_ACTIVATE'].includes(t) ? renderTerrainSpecEditor(`${prefix}.${listKey}.${ai}.terrain`, a.terrain || defaultTerrainSpecObj()) : ''}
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
  ${renderScriptedActionsList(sc.actions, pfx, 'actions')}
  ${accordion(`sec:scripted:wrong:${i}`, '不正解アクション', renderScriptedActionsList(sc.wrongActions, pfx, 'wrongActions'), {
    compact: true,
    badge: wrongCount ? `${wrongCount}件` : 'なし',
    badgeActive: wrongCount > 0,
    defaultOpen: wrongCount > 0
  })}`;
}

function renderTerrainCueHooksEditor(pfx, cues = {}, options = {}) {
  const hooks = [
    ['onActivate', '発動時 (onActivate) — スイッチ押下・スキル発動の瞬間に1回再生'],
    ['onStage', '段階ごと (onStage) — 段階ビルドが1ステップ進むごとに再生'],
    ['onBlockPlace', '1ブロック設置ごと (onBlockPlace) — ブロックが置かれた座標で再生'],
    ['onBlockRevert', '1ブロック復元ごと (onBlockRevert) — 時間切れ等で元に戻る座標で再生'],
    ['onActiveLoop', '維持中ループ (onActiveLoop) — 設置されている間、継続パーティクル/音を再生'],
    ['onExpireWarning', '消滅予兆 (onExpireWarning) — 時間切れ直前に警告音を再生'],
    ['onDamage', '被弾時 (onDamage) — 耐久ありの壁がゾンビに殴られた時に再生'],
    ['onDestroy', '破壊時 (onDestroy) — 耐久値が0になって壊れた瞬間に再生']
  ];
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
  const hooksHtml = hooks.map(([k, label]) => {
    const list = cues[k] || [];
    const count = list.length;
    return accordion(
      `tcue:${pfx}:${k}`,
      esc(label),
      renderEffectCuesEditor(pfx, list, label, null, k),
      { compact: true, badge: count ? `${count}件` : 'なし', badgeActive: count > 0, defaultOpen: count > 0 }
    );
  }).join('');
  return throttleHtml + hooksHtml;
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
    procedural: { region: { world, min: { world, x: 0, y: 64, z: 0 }, max: { world, x: 10, y: 68, z: 10 } }, palette: [{ material: 'OAK_PLANKS', blockData: '', weight: 1 }], minCount: 3, maxCount: 5, clusterWidth: 1, clusterMinHeight: 1, clusterMaxHeight: 2, minSpacing: 2, seed: 0 },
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
  const srcType = String(tf.sourceType || 'BOX').toUpperCase();
  const lifeType = String(tf.lifecycle || 'DURATION').toUpperCase();
  const tplChoices = [['', '--'], ...spatialArr('terrainTemplates').map(t => [t.templateId, `${t.templateId} (${t.displayName || ''})`])];

  const boxHtml = srcType === 'BOX' ? `<div class="subcard">
    <div class="subcard-head"><strong>BOX 領域設定 ${helpTip('指定した四角い範囲（min〜max）を、下のブロックパレットで埋め尽くします。通路を塞ぐ壁や平らな橋・足場に最適です。')}</strong></div>
    ${regionEditor(`${pfx}.box.region`, opts.forSkill ? '生成サイズ・範囲 (スキル時はサイズが使用されます)' : '対象範囲 (BlockRegion)', tf.box?.region, '壁や橋を生成する範囲です。スキルから視線先に出す場合は -1〜1 のような相対サイズとして扱われます。')}
    ${renderTerrainPaletteEditor(`${pfx}.box.palette`, tf.box?.palette)}
  </div>` : '';

  const tplHtml = srcType === 'TEMPLATE' ? `<div class="subcard">
    <div class="subcard-head"><strong>TEMPLATE アセット配置設定 ${helpTip('「地形アセット」タブに保存した凝った建築（橋・やぐら・バリケード等）を呼び出して配置します。')}</strong></div>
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

  const procHtml = srcType === 'PROCEDURAL' ? `<div class="subcard">
    <div class="subcard-head"><strong>PROCEDURAL ランダム生成設定 ${helpTip('指定した範囲内に、毎回ランダムな位置で柱・遮蔽物・木箱などを複数生成します。')}</strong></div>
    ${regionEditor(`${pfx}.procedural.region`, '生成範囲 (BlockRegion)', tf.procedural?.region)}
    <div class="field-grid four">
      ${numberInput(`${pfx}.procedural.minCount`, '最小生成数', { min: 1 })}
      ${numberInput(`${pfx}.procedural.maxCount`, '最大生成数', { min: 1 })}
      ${numberInput(`${pfx}.procedural.clusterWidth`, '1個の幅 (ブロック)', { min: 1, max: 5 })}
      ${numberInput(`${pfx}.procedural.minSpacing`, '同士の最小間隔', { min: 0 })}
      ${numberInput(`${pfx}.procedural.clusterMinHeight`, '最小高さ', { min: 1 })}
      ${numberInput(`${pfx}.procedural.clusterMaxHeight`, '最大高さ', { min: 1 })}
      ${numberInput(`${pfx}.procedural.seed`, 'シード値 (0=毎回ランダム)', { min: 0 })}
    </div>
    ${renderTerrainPaletteEditor(`${pfx}.procedural.palette`, tf.procedural?.palette)}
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

  const structureBody = `
    <div class="field-grid four">
      ${textInput(`${pfx}.specId`, '識別キー (任意)', { mono: true, tip: '空欄で自動割り当て。別のアクションから TERRAIN_REVERT で撤去したい場合だけ同じキーを指定します。' })}
      ${selectInput(`${pfx}.sourceType`, '構造ソース種別', ENUMS.terrainSourceType, { tip: '• BOX: 範囲をパレットで埋める\n• TEMPLATE: 保存したアセットを置く\n• PROCEDURAL: ランダムに障害物を生やす' })}
      ${selectInput(`${pfx}.buildOrder`, 'ビルド順序', ENUMS.terrainBuildOrder, { tip: '• INSTANT: 一瞬で全設置\n• BOTTOM_UP: 下からせり上がる\n• DIRECTIONAL: 順に伸びる（橋に最適）\n• RANDOM_ORDER: ランダム順' })}
      ${!isInstantBuild ? numberInput(`${pfx}.stageIntervalTicks`, '段階間隔 (tick)', { min: 1 }) : ''}
      ${!isInstantBuild ? numberInput(`${pfx}.blocksPerStage`, '1段階あたりブロック数', { min: 1 }) : ''}
      ${selectInput(`${pfx}.placementFilter`, '置換フィルタ', ENUMS.terrainPlacementFilter, { tip: 'AIR_ONLY推奨（既存のマップ建築を壊さないための安全ルール）。' })}
      ${needsFilterMaterials ? arrayInput(`${pfx}.filterMaterials`, 'フィルタ対象マテリアル', { mono: true }) : ''}
      ${checkInput(`${pfx}.protectInteractiveAreas`, '重要座標を保護', { text: 'ドア/スポーン上書き防止', default: true })}
      ${checkInput(`${pfx}.pushEntitiesUp`, 'エンティティ押し出し', { text: '埋まり防止で上へ移動', default: true })}
      ${checkInput(`${pfx}.avoidSelfOverlap`, '自分に被らない (AIR以外)', { text: '自分の体と重なる固体ブロックを除外', tip: 'ONにすると、設置するブロックのうちプレイヤー自身の体（足元〜頭）に重なる固体ブロックをスキップします。ランダム位置生成で埋まりを防ぎたいときに便利です。' })}
      ${numberInput(`${pfx}.positionRandomX`, '位置揺らぎ幅 (±X)', { min: 0, step: 0.5, tip: '設置基準のX座標に ±このブロック数 のランダム揺れ幅を加えます（0で固定）。' })}
      ${numberInput(`${pfx}.positionRandomY`, '位置揺らぎ幅 (±Y)', { min: 0, step: 0.5, tip: '設置基準のY座標（高さ）に ±このブロック数 のランダム揺れ幅を加えます（0で固定）。' })}
      ${numberInput(`${pfx}.positionRandomZ`, '位置揺らぎ幅 (±Z)', { min: 0, step: 0.5, tip: '設置基準のZ座標に ±このブロック数 のランダム揺れ幅を加えます（0で固定）。' })}
    </div>
    ${boxHtml}${tplHtml}${procHtml}`;

  const lifecycleBody = `
    <div class="field-grid four">
      ${selectInput(`${pfx}.lifecycle`, 'ライフサイクル (消え方)', ENUMS.terrainLifecycleType)}
      ${lifeType === 'DURATION' ? numberInput(`${pfx}.durationTicks`, '持続時間 (tick)', { min: 1, hint: ticks(tf.durationTicks) }) : ''}
      ${lifeType === 'DURATION' ? numberInput(`${pfx}.expireWarningTicks`, '消滅予兆 (残りtick)', { min: 0, hint: ticks(tf.expireWarningTicks) }) : ''}
      ${lifeType === 'DURABILITY' ? numberInput(`${pfx}.maxDurability`, '最大耐久値 (HP)', { min: 1 }) : ''}
      ${lifeType === 'DURABILITY' ? numberInput(`${pfx}.repairCost`, '修復コスト (Gold)', { min: 0 }) : ''}
      ${lifeType === 'DURABILITY' ? numberInput(`${pfx}.repairAmount`, '修復量 (HP)', { min: 0 }) : ''}
      ${lifeType === 'ROUND_COUNT' ? numberInput(`${pfx}.durationRounds`, '持続ラウンド数', { min: 1 }) : ''}
      ${textInput(`${pfx}.ai.linkedGateId`, 'AI連動ゲートID (任意)', { mono: true, tip: 'AIエッジ側の「必要/封鎖地形ゲートID」と同じIDを書くと、橋の開閉に合わせてゾンビの経路が変わります。' })}
      ${lifeType === 'DURABILITY' ? checkInput(`${pfx}.ai.zombieTargetable`, 'ゾンビの攻撃対象', { text: 'DURABILITY壁をゾンビが破壊' }) : ''}
      ${lifeType === 'DURABILITY' && tf.ai?.zombieTargetable ? numberInput(`${pfx}.ai.zombieAttackRange`, 'ゾンビ攻撃距離', { min: 0.5, step: 0.5 }) : ''}
      ${lifeType === 'DURABILITY' && tf.ai?.zombieTargetable ? numberInput(`${pfx}.ai.zombieAttackDamage`, 'ゾンビ攻撃ダメージ', { min: 1 }) : ''}
      ${lifeType === 'DURABILITY' && tf.ai?.zombieTargetable ? numberInput(`${pfx}.ai.zombieAttackIntervalTicks`, 'ゾンビ攻撃間隔 (tick)', { min: 1 }) : ''}
    </div>
    ${damageStagesHtml}`;

  const fxBody = `
    <div class="field-grid two">
      ${arrayInput(`${pfx}.effectPresetIds`, '地形演出プリセットID (カンマ区切り)', { mono: true })}
    </div>
    ${renderTerrainCueHooksEditor(`${pfx}.effects`, tf.effects, tf.effectOptions).replaceAll(`${pfx}.effects.options.`, `${pfx}.effectOptions.`)}`;

  return `
    ${accordion(`tspec:struct:${pfx}`, `構造ソース・配置・段階ビルド ${helpTip('「何を」「どういう順番で」「どこに置いて良いか」を決める設定です。')}`, structureBody, { compact: true, badge: srcType, badgeActive: true, defaultOpen: true })}
    ${accordion(`tspec:life:${pfx}`, `ライフサイクル・AI連携 ${helpTip('設置した地形がいつ消えるか（時間・破壊・トグル）と、ゾンビAIとの連携を設定します。')}`, lifecycleBody, { compact: true, badge: lifeType, badgeActive: lifeType !== 'PERMANENT', defaultOpen: true })}
    ${accordion(`tspec:fx:${pfx}`, '演出設定 (EffectCuePlayer連携)', fxBody, { compact: true, badge: (presetCount + totalTerrainCues) ? `プリセット${presetCount} / キュー${totalTerrainCues}` : '未設定', badgeActive: (presetCount + totalTerrainCues) > 0, defaultOpen: false })}`;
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

// ---------------------------------------------------------------------------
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
    ['powerUps', 'パワーアップ', contentArr('powerUps').length],
    ['effectPresets', '効果プリセット', contentArr('effectPresets').length],
    ['terrainEffectPresets', '地形演出プリセット', contentArr('terrainEffectPresets').length]
  ];
  const tabsHtml = `<div class="subtabs">${tabs.map(([k, l, c]) => {
    const locked = Boolean(state.activeRoleId && ROLE_BLACKLISTED_PROGRESSION_TABS.has(k));
    return `<button class="subtab ${tab === k ? 'active' : ''} ${locked ? 'subtab-role-locked' : ''}" data-action="subtab" data-group="progression" data-tab="${k}" title="${locked ? '役職では変更不可（マップ共通設定）' : ''}">${locked ? '🔒 ' : ''}${l} <span class="chip">${c}</span></button>`;
  }).join('')}</div>`;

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
            ${numberInput(`${pfx}.maxLevel`, '最大レベル', { min: 1, tip: '2以上にすると同じパークを繰り返し購入してレベルアップできるようになります。\nレベル別設定がある場合は、そちらの最大レベル番号と大きい方が上限になります。' })}
            ${numberInput(`${pfx}.maxUses`, '使用回数上限 (0=無制限 / -1=明示無制限)', { min: -1, tip: '発動時に消費される回数です。1以上でその回数発動後にパークを失います（SELF_REVIVE は 0 でも既定1回）。' })}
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
        )}`;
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
          ${numberInput(`${pfx}.maxUses`, '使用回数上限 (0=無制限)', { min: 0, tip: '1以上にすると指定回数使った後にスキルが消滅します。' })}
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
      ${numberInput(`content.powerUps.${i}.flashTicks`, '点滅開始時間', { min: 0, hint: ticks(pu.flashTicks) })}
      ${hasTimedBase ? selectInput(`content.powerUps.${i}.bossBarColor`, 'ボスバー色 (空で既定)', [['', '-- 既定 --'], ...ENUMS.bossBarColor.map(c => [c, c])]) : ''}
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
    })}`;
    }
  });
}

// ---------------------------------------------------------------------------
// 7. Rules, Window Commons, UI
// ---------------------------------------------------------------------------
function conditionDoorChoices(currentDoorId) {
  const doors = state.project?.spatial?.doors || [];
  const list = doors.map(d => [d.doorId, d.doorId]);
  if (currentDoorId && !doors.some(d => d.doorId === currentDoorId)) {
    list.unshift([currentDoorId, `${currentDoorId} (未定義)`]);
  }
  return list.length ? list : [['', '(ドア未設定)']];
}

function conditionShopChoices(currentShopId) {
  const shops = state.project?.spatial?.shops || [];
  const list = shops.map(sh => [sh.shopId, `${sh.shopId} (${sh.type || 'SHOP'})`]);
  if (currentShopId && !shops.some(sh => sh.shopId === currentShopId)) {
    list.unshift([currentShopId, `${currentShopId} (未定義)`]);
  }
  return list.length ? list : [['', '(ショップ未設定)']];
}

function renderVictoryConditionFields(p) {
  const vc = p.content?.victoryCondition || { type: 'final_round' };
  const t = vc.type || 'final_round';
  if (t === 'total_gold' || t === 'player_gold') {
    return `
      ${numberInput('content.victoryCondition.amount', '目標ゴールド', { min: 1, tip: t === 'total_gold' ? 'チーム全員の合計ゴールドがこの値以上に達すると勝利します。' : '誰か1人でもゴールドがこの値以上に達すると勝利します。' })}
      ${selectInput('content.victoryCondition.goldMode', 'ゴールド集計方式', ENUMS.goldConditionMode, { tip: 'current: 現在の所持ゴールド / earned: 累計獲得ゴールド（消費しても減らない）。' })}
    `;
  }
  if (t === 'door_opened') {
    return `${selectInput('content.victoryCondition.doorId', '対象ドアID', conditionDoorChoices(vc.doorId), { tip: 'このドアが開かれた瞬間に勝利します。' })}`;
  }
  if (t === 'shop_purchased') {
    return `
      ${selectInput('content.victoryCondition.shopId', '対象ショップID', conditionShopChoices(vc.shopId), { tip: 'このショップで購入された回数をカウントします。' })}
      ${numberInput('content.victoryCondition.requiredCount', '必要購入人数', { min: 1, tip: '異なるプレイヤーが何人購入したら勝利するか（同じ人が複数回購入しても1人としてカウント）。' })}
    `;
  }
  if (t === 'total_kills' || t === 'player_kills') {
    return `${numberInput('content.victoryCondition.amount', '目標キル数', { min: 1, tip: t === 'total_kills' ? 'チーム合計の撃破数がこの値以上に達すると勝利します。' : '誰か1人でも撃破数がこの値以上に達すると勝利します。' })}`;
  }
  if (t === 'survive_time' || t === 'final_round_survive') {
    const label = t === 'final_round_survive' ? '最終ラウンド耐久時間 (秒)' : '生存時間 (秒)';
    const tip = t === 'final_round_survive'
      ? '最終ラウンドに突入してからこの秒数だけ生き残ると勝利します（途中で敵を倒し切っても時間まで最終ラウンドが続きます）。'
      : 'ゲーム開始からこの秒数だけ生き残ると勝利します。';
    return `
      ${numberInput('content.victoryCondition.seconds', label, { min: 1, hint: vc.seconds ? `${Math.floor(vc.seconds / 60)}分${vc.seconds % 60}秒` : '', tip })}
      ${textInput('content.victoryCondition.timerMessage', '残り時間メッセージ (空で既定)', { placeholder: '&e[耐久] 残り{seconds}秒', tip: '残り時間の通知メッセージ（{seconds} が残り秒数に置換）。空欄時は「[耐久] 残り〇秒」になります。' })}
    `;
  }
  return '';
}

function renderDefeatConditionFields(p) {
  const dc = p.content?.defeatCondition || { type: 'all_players_down_or_dead' };
  const t = dc.type || 'all_players_down_or_dead';
  if (t === 'time_limit' || t === 'final_round_time_limit') {
    const label = t === 'final_round_time_limit' ? '最終ラウンド制限時間 (秒)' : '制限時間 (秒)';
    const tip = t === 'final_round_time_limit'
      ? '最終ラウンドに突入してからこの秒数以内に勝利できないと敗北（タイムアップ）になります。'
      : 'ゲーム開始からこの秒数が経過すると敗北（タイムアップ）になります。';
    return `
      ${numberInput('content.defeatCondition.seconds', label, { min: 1, hint: dc.seconds ? `${Math.floor(dc.seconds / 60)}分${dc.seconds % 60}秒` : '', tip })}
      ${textInput('content.defeatCondition.timerMessage', '残り時間メッセージ (空で既定)', { placeholder: '&c[制限時間] 残り{seconds}秒', tip: '残り時間の通知メッセージ（{seconds} が残り秒数に置換）。空欄時は「[制限時間] 残り〇秒」になります。' })}
    `;
  }
  if (t === 'total_gold' || t === 'player_gold') {
    return `
      ${numberInput('content.defeatCondition.amount', '敗北ゴールド上限', { min: 1, tip: t === 'total_gold' ? 'チーム合計ゴールドがこの値以上に達すると敗北します。' : '誰か1人でもゴールドがこの値以上に達すると敗北します。' })}
      ${selectInput('content.defeatCondition.goldMode', 'ゴールド集計方式', ENUMS.goldConditionMode, { tip: 'current: 現在の所持ゴールド / earned: 累計獲得ゴールド。' })}
    `;
  }
  if (t === 'door_opened') {
    return `${selectInput('content.defeatCondition.doorId', '対象ドアID', conditionDoorChoices(dc.doorId), { tip: 'このドアが開かれた瞬間に敗北します。' })}`;
  }
  return '';
}

function resolveHeadshotSpecForPreview(hs, isOverride) {
  const mapHs = state.project?.content?.headshot || {};
  const src = hs || {};
  const pick = (k, def) => (isOverride && (src[k] === null || src[k] === undefined || src[k] === ''))
    ? (mapHs[k] ?? def)
    : (src[k] ?? def);
  return {
    enabled: pick('enabled', true) !== false,
    mode: String(pick('mode', 'RELATIVE_Y') || 'RELATIVE_Y').toUpperCase(),
    upwardAimAlwaysHeadshot: pick('upwardAimAlwaysHeadshot', true) !== false,
    upwardAimMinDirectionY: Number(pick('upwardAimMinDirectionY', 0) ?? 0),
    minRelativeY: Number(pick('minRelativeY', 0.84) ?? 0.84),
    eyeHeightTolerance: Math.max(0, Number(pick('eyeHeightTolerance', 0.35) ?? 0.35)),
    anchor: String(pick('anchor', 'EYE') || 'EYE').toUpperCase(),
    offsetForward: Number(pick('offsetForward', 0) ?? 0),
    offsetUp: Number(pick('offsetUp', 0) ?? 0),
    offsetRight: Number(pick('offsetRight', 0) ?? 0),
    radius: Math.max(0, Number(pick('radius', 0.45) ?? 0.45)),
    maxFacingAngleDegrees: Number(pick('maxFacingAngleDegrees', -1) ?? -1),
    facingAngleOffsetDegrees: Number(pick('facingAngleOffsetDegrees', 0) ?? 0)
  };
}

function getMobPreviewShape(entityType) {
  const t = String(entityType || 'ZOMBIE').toUpperCase();
  if (t === 'WOLF') {
    return { kind: 'WOLF', label: 'オオカミ (WOLF)', width: 0.6, height: 0.85, eyeHeight: 0.68 };
  }
  if (t === 'SPIDER' || t === 'CAVE_SPIDER') {
    const cave = t === 'CAVE_SPIDER';
    return { kind: 'SPIDER', label: cave ? '洞窟グモ' : 'クモ (SPIDER)', width: cave ? 0.7 : 1.4, height: cave ? 0.5 : 0.9, eyeHeight: cave ? 0.32 : 0.65 };
  }
  if (t === 'IRON_GOLEM') {
    return { kind: 'GOLEM', label: 'アイアンゴーレム', width: 1.4, height: 2.7, eyeHeight: 2.35 };
  }
  if (t === 'WITHER') {
    return { kind: 'WITHER', label: 'ウィザー', width: 0.9, height: 3.5, eyeHeight: 2.95 };
  }
  if (t === 'SLIME' || t === 'MAGMA_CUBE') {
    return { kind: 'SLIME', label: 'スライム', width: 1.0, height: 1.0, eyeHeight: 0.62 };
  }
  return { kind: 'HUMANOID', label: `${t} (人型基準)`, width: 0.6, height: 1.95, eyeHeight: 1.62 };
}

function buildHeadshot3DSvg(spec, shape, yawDeg = -35, pitchDeg = 22, panX = 0, panY = 0, zoom = 1) {
  const W = 420, H = 260;
  const cx = W * 0.5 + panX;
  const cy = H * 0.64 + panY;
  const maxDim = Math.max(shape.height, shape.width, 2.0);
  const scale = Math.min(130, 175 / maxDim) * zoom;
  const yawRad = (yawDeg * Math.PI) / 180;
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad), sinP = Math.sin(pitchRad);

  // World coords: x = +Right, y = +Up (feet=0), z = +Forward
  const project = (x, y, z) => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    return { sx: cx + x1 * scale, sy: cy - y2 * scale, depth: z2 };
  };

  const faces = [];
  const pushBox = (x0, y0, z0, x1, y1, z1, fill, stroke, strokeDash = '', strokeWidth = 1) => {
    const pts = [
      project(x0, y0, z0), project(x1, y0, z0), project(x1, y1, z0), project(x0, y1, z0),
      project(x0, y0, z1), project(x1, y0, z1), project(x1, y1, z1), project(x0, y1, z1)
    ];
    const quads = [
      [0, 1, 2, 3], [4, 5, 6, 7],
      [0, 1, 5, 4], [2, 3, 7, 6],
      [1, 2, 6, 5], [0, 3, 7, 4]
    ];
    quads.forEach(idx => {
      const avgDepth = idx.reduce((s, k) => s + pts[k].depth, 0) / 4;
      const d = `M ${idx.map(k => `${pts[k].sx.toFixed(1)} ${pts[k].sy.toFixed(1)}`).join(' L ')} Z`;
      faces.push({ depth: avgDepth, svg: `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${strokeDash ? `stroke-dasharray="${strokeDash}"` : ''}/>` });
    });
  };

  // Ground grid (y = 0)
  const gridLines = [];
  for (let g = -1.0; g <= 1.01; g += 0.5) {
    const a = project(g, 0, -1.0), b = project(g, 0, 1.0);
    gridLines.push(`<line x1="${a.sx.toFixed(1)}" y1="${a.sy.toFixed(1)}" x2="${b.sx.toFixed(1)}" y2="${b.sy.toFixed(1)}" stroke="#1e293b" stroke-width="1"/>`);
    const c = project(-1.0, 0, g), d = project(1.0, 0, g);
    gridLines.push(`<line x1="${c.sx.toFixed(1)}" y1="${c.sy.toFixed(1)}" x2="${d.sx.toFixed(1)}" y2="${d.sy.toFixed(1)}" stroke="#1e293b" stroke-width="1"/>`);
  }

  // Forward arrow (+Z)
  const f0 = project(0, 0.01, 0), f1 = project(0, 0.01, 0.95);
  const fL = project(-0.08, 0.01, 0.78), fR = project(0.08, 0.01, 0.78);
  const fwdArrow = `<line x1="${f0.sx.toFixed(1)}" y1="${f0.sy.toFixed(1)}" x2="${f1.sx.toFixed(1)}" y2="${f1.sy.toFixed(1)}" stroke="#facc15" stroke-width="2"/>
    <polygon points="${f1.sx.toFixed(1)},${f1.sy.toFixed(1)} ${fL.sx.toFixed(1)},${fL.sy.toFixed(1)} ${fR.sx.toFixed(1)},${fR.sy.toFixed(1)}" fill="#facc15"/>
    <text x="${f1.sx.toFixed(1)}" y="${(f1.sy - 5).toFixed(1)}" fill="#facc15" font-size="9" text-anchor="middle">正面(+Fwd)</text>`;

  // Allowed facing angle sector at ground y=0.02
  let angleSvg = '';
  const anchorY = spec.anchor === 'EYE' ? shape.eyeHeight : 0;
  const cxW = spec.mode === 'SPHERE' ? spec.offsetRight : 0;
  const czW = spec.mode === 'SPHERE' ? spec.offsetForward : 0;
  if (spec.enabled && spec.maxFacingAngleDegrees > 0 && spec.maxFacingAngleDegrees < 180) {
    const segs = 20;
    const r = 0.9;
    const cOff = (spec.facingAngleOffsetDegrees * Math.PI) / 180;
    const half = (spec.maxFacingAngleDegrees * Math.PI) / 180;
    const pts = [project(cxW, 0.02, czW)];
    for (let s = 0; s <= segs; s++) {
      const ang = cOff - half + (2 * half * s) / segs;
      pts.push(project(cxW + Math.sin(ang) * r, 0.02, czW + Math.cos(ang) * r));
    }
    angleSvg = `<path d="M ${pts.map(p => `${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`).join(' L ')} Z" fill="rgba(34,197,94,0.20)" stroke="#22c55e" stroke-width="1.2" stroke-dasharray="3,2"/>`;
  } else if (spec.enabled) {
    const segs = 24;
    const r = 0.85;
    const pts = [];
    for (let s = 0; s < segs; s++) {
      const ang = (2 * Math.PI * s) / segs;
      pts.push(project(cxW + Math.sin(ang) * r, 0.02, czW + Math.cos(ang) * r));
    }
    angleSvg = `<path d="M ${pts.map(p => `${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`).join(' L ')} Z" fill="rgba(34,197,94,0.06)" stroke="#22c55e" stroke-width="0.9" stroke-dasharray="3,3"/>`;
  }

  // Mob 3D boxes
  const hw = shape.width / 2;
  if (shape.kind === 'WOLF') {
    // 4 legs, body, tail, protruding head + snout (+Z)
    pushBox(-0.18, 0, -0.26, -0.06, 0.34, -0.14, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(0.06, 0, -0.26, 0.18, 0.34, -0.14, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(-0.18, 0, 0.06, -0.06, 0.34, 0.18, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(0.06, 0, 0.06, 0.18, 0.34, 0.18, 'rgba(100,116,139,0.55)', '#94a3b8');
    pushBox(-0.20, 0.32, -0.30, 0.20, 0.58, 0.20, 'rgba(148,163,184,0.45)', '#cbd5e1');
    pushBox(-0.19, 0.44, 0.16, 0.19, 0.78, 0.48, 'rgba(203,213,225,0.52)', '#e2e8f0');
    pushBox(-0.10, 0.46, 0.48, 0.10, 0.60, 0.64, 'rgba(226,232,240,0.55)', '#f1f5f9');
  } else if (shape.kind === 'SPIDER') {
    pushBox(-0.28, 0.15, -0.45, 0.28, 0.55, 0.05, 'rgba(71,85,105,0.55)', '#94a3b8');
    pushBox(-0.24, 0.22, 0.05, 0.24, 0.68, 0.46, 'rgba(100,116,139,0.58)', '#cbd5e1');
  } else {
    const h = shape.height;
    const legH = h * 0.38;
    const torsoH = h * 0.38;
    const headS = Math.min(shape.width * 0.8, h * 0.24);
    const bw = shape.width * 0.34;
    pushBox(-bw, 0, -bw * 0.6, bw, legH, bw * 0.6, 'rgba(55,65,81,0.55)', '#6b7280');
    pushBox(-bw, legH, -bw * 0.6, bw, legH + torsoH, bw * 0.6, 'rgba(16,185,129,0.35)', '#34d399');
    pushBox(-headS / 2, legH + torsoH, -headS / 2, headS / 2, h, headS / 2, 'rgba(52,211,153,0.45)', '#6ee7b7');
  }

  // Hitbox wireframe
  pushBox(-hw, 0, -hw, hw, shape.height, hw, 'rgba(120,170,255,0.03)', '#4e6b99', '3,3', 0.9);

  // Headshot zone
  let sphereSvg = '';
  if (spec.enabled) {
    if (spec.mode === 'RELATIVE_Y') {
      const yCut = Math.max(0, Math.min(shape.height, spec.minRelativeY * shape.height));
      pushBox(-hw, yCut, -hw, hw, shape.height, hw, 'rgba(239,68,68,0.28)', '#ef4444', '', 1.4);
    } else if (spec.mode === 'EYE_DISTANCE') {
      const cyW = anchorY + spec.offsetUp;
      pushBox(-hw, cyW - spec.eyeHeightTolerance, -hw, hw, cyW + spec.eyeHeightTolerance, hw, 'rgba(239,68,68,0.28)', '#ef4444', '', 1.4);
    } else if (spec.mode === 'SPHERE') {
      const cyW = anchorY + spec.offsetUp;
      const cProj = project(spec.offsetRight, cyW, spec.offsetForward);
      const rPx = Math.max(2, spec.radius * scale);
      const ring = (ptsFn, dash = '') => {
        const pts = [];
        for (let k = 0; k <= 24; k++) {
          const a = (2 * Math.PI * k) / 24;
          const p = ptsFn(a);
          pts.push(`${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`);
        }
        return `<path d="M ${pts.join(' L ')}" fill="none" stroke="#ef4444" stroke-width="1.2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
      };
      const eq = ring(a => project(spec.offsetRight + Math.cos(a) * spec.radius, cyW, spec.offsetForward + Math.sin(a) * spec.radius));
      const mer1 = ring(a => project(spec.offsetRight + Math.cos(a) * spec.radius, cyW + Math.sin(a) * spec.radius, spec.offsetForward), '3,2');
      const mer2 = ring(a => project(spec.offsetRight, cyW + Math.sin(a) * spec.radius, spec.offsetForward + Math.cos(a) * spec.radius), '3,2');
      sphereSvg = `<circle cx="${cProj.sx.toFixed(1)}" cy="${cProj.sy.toFixed(1)}" r="${rPx.toFixed(1)}" fill="rgba(239,68,68,0.22)" stroke="#ef4444" stroke-width="1.5"/>
        ${eq}${mer1}${mer2}
        <circle cx="${cProj.sx.toFixed(1)}" cy="${cProj.sy.toFixed(1)}" r="2.8" fill="#fbbf24"/>`;
    }
  }

  faces.sort((a, b) => a.depth - b.depth);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    ${gridLines.join('')}
    ${angleSvg}
    ${fwdArrow}
    ${faces.map(f => f.svg).join('')}
    ${sphereSvg}
    ${!spec.enabled ? `<text x="${W / 2}" y="22" fill="#f87171" font-size="11" text-anchor="middle">ヘッドショット無効</text>` : ''}
    <text x="8" y="14" fill="#94a3b8" font-size="10">3Dプレビュー (左ドラッグ:回転 / 右・Shiftドラッグ:視点移動 / ホイール:拡大 · Yaw ${Math.round(yawDeg)}° Pitch ${Math.round(pitchDeg)}°)</text>
  </svg>`;
}

function renderHeadshotPreview(prefix, hs, isOverride, fixedEntityType) {
  const previewEntity = fixedEntityType || state.selected['hs.previewEntity'] || 'ZOMBIE';
  const shape = getMobPreviewShape(previewEntity);
  const spec = resolveHeadshotSpecForPreview(hs, isOverride);
  const yawDeg = state.selected['hs.yaw'] ?? -35;
  const pitchDeg = state.selected['hs.pitch'] ?? 22;
  const panX = state.selected['hs.panX'] ?? 0;
  const panY = state.selected['hs.panY'] ?? 0;
  const zoom = state.selected['hs.zoom'] ?? 1;
  const svgHtml = buildHeadshot3DSvg(spec, shape, yawDeg, pitchDeg, panX, panY, zoom);

  const selectorHtml = fixedEntityType
    ? `<span class="badge blue">対象形状: ${esc(shape.label)}</span>`
    : `<label style="display:inline-flex;align-items:center;gap:6px">プレビュー形状:
        <select class="control" data-role="hs-preview-entity" style="width:auto;padding:2px 6px;height:24px;font-size:11px">
          ${[['ZOMBIE', 'ゾンビ (人型 1.95m)'], ['WOLF', 'オオカミ (四足 0.85m)'], ['SPIDER', 'クモ (0.9m)'], ['IRON_GOLEM', 'アイアンゴーレム (2.7m)'], ['WITHER', 'ウィザー (3.5m)'], ['SLIME', 'スライム (1.0m)']].map(([v, l]) => `<option value="${v}" ${v === previewEntity ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>`;

  return `<div class="hs-preview-card">
    <div class="hs-preview-head">
      <strong>3D ヘッドショット判定プレビュー（${esc(spec.mode)}）</strong>
      <div class="inline-actions">
        ${selectorHtml}
        <button type="button" class="tiny-button" data-action="reset-hs-rot">↺ 視点リセット</button>
      </div>
    </div>
    <div class="hs-preview-box" data-hs-box="true" data-hs-prefix="${esc(prefix)}" data-hs-override="${isOverride ? '1' : '0'}" data-hs-entity="${esc(previewEntity)}">
      ${svgHtml}
    </div>
    <div class="hs-preview-legend">
      <span><span style="color:#ef4444">■</span> ヘッドショット判定ゾーン</span>
      <span><span style="color:#22c55e">■</span> 攻撃が有効な方向範囲 (${spec.maxFacingAngleDegrees > 0 ? `±${spec.maxFacingAngleDegrees}° / オフセット ${spec.facingAngleOffsetDegrees}°` : '360° 全方位'})</span>
      <span><span style="color:#facc15">▲</span> モブの正面 (+Forward)</span>
      ${spec.upwardAimAlwaysHeadshot ? '<span class="badge">※上向きエイム時は位置不問でHS</span>' : ''}
    </div>
  </div>`;
}

function renderHeadshotFields(prefix, hs, isOverride = false, fixedEntityType = null) {
  const modeChoices = isOverride
    ? [['', '-- マップ設定を継承 --'], ...ENUMS.headshotMode]
    : ENUMS.headshotMode;
  const anchorChoices = isOverride
    ? [['', '-- マップ設定を継承 --'], ...ENUMS.headshotAnchor]
    : ENUMS.headshotAnchor;
  const modeVal = hs?.mode || (isOverride ? '' : 'RELATIVE_Y');
  const numOpts = (placeholder, extra = {}) => isOverride ? { nullable: true, placeholder, ...extra } : extra;

  if (!isOverride && hs?.enabled === false) {
    return `<div class="field-grid three">
      ${checkInput(`${prefix}.enabled`, 'ヘッドショット有効', { text: 'ヘッドショット判定を有効化' })}
    </div>
    <p class="muted-row" style="margin-top:6px">ヘッドショット判定が無効になっています。有効化すると判定モード・角度・3Dプレビューが表示されます。</p>`;
  }

  const showUpwardMinY = hs?.upwardAimAlwaysHeadshot !== false;
  const showFacingOffset = (hs?.maxFacingAngleDegrees ?? -1) > 0 || (isOverride && hs?.maxFacingAngleDegrees == null);

  return `<div class="field-grid three">
    ${isOverride
      ? triBoolInput(`${prefix}.enabled`, 'ヘッドショット有効', { tip: 'nullでマップ設定を継承。falseにするとこのモブはヘッドショット無効になります。' })
      : checkInput(`${prefix}.enabled`, 'ヘッドショット有効', { text: 'ヘッドショット判定を有効化' })}
    ${selectInput(`${prefix}.mode`, '判定モード', modeChoices, { tip: [
      'ヘッドショットの判定方法:',
      '• RELATIVE_Y: 足元(0.0)〜頭頂(1.0)の相対高さで判定（標準）',
      '• EYE_DISTANCE: 基準点（目/足元＋オフセット）からの上下幅で判定',
      '• SPHERE: 基準点（目/足元＋前後左右上下オフセット）からの半径球内で判定（動物・ボス・背中弱点などに最適）'
    ].join('\n') })}
    ${isOverride
      ? triBoolInput(`${prefix}.upwardAimAlwaysHeadshot`, '上向き即ヘッドショット', { tip: 'プレイヤーが少しでも上を向いて撃つと無条件でヘッドショットになるHypixel風の緩い判定。falseで位置厳密判定。' })
      : checkInput(`${prefix}.upwardAimAlwaysHeadshot`, '上向き即ヘッドショット', { text: '上向きエイムは無条件HS', tip: 'プレイヤーが上向き（direction.y > 最小角度）で撃つと無条件でヘッドショット扱いにします。' })}
    ${showUpwardMinY ? numberInput(`${prefix}.upwardAimMinDirectionY`, '上向き判定の最小Y方向', numOpts('継承', { step: 0.05, min: -1, max: 1, tip: 'プレイヤーの視点direction.yがこの値より大きいと上向き即HSになります（0.0=水平より上）。' })) : ''}
    ${(!modeVal || modeVal === 'RELATIVE_Y') ? numberInput(`${prefix}.minRelativeY`, '最小相対高さ (0.0〜1.0)', numOpts('継承 (0.84)', { step: 0.02, min: 0, max: 1.5, tip: 'RELATIVE_Yモード時、足元(0.0)〜頭頂(1.0)のどの高さ以上を頭とみなすか（標準 0.84）。' })) : ''}
    ${(!modeVal || modeVal === 'EYE_DISTANCE') ? numberInput(`${prefix}.eyeHeightTolerance`, '高さ許容誤差', numOpts('継承 (0.35)', { step: 0.05, min: 0, tip: 'EYE_DISTANCEモード時、基準点Yからの上下許容幅（±ブロック数）。' })) : ''}
    ${(!modeVal || modeVal === 'EYE_DISTANCE' || modeVal === 'SPHERE') ? selectInput(`${prefix}.anchor`, '基準点 (anchor)', anchorChoices, { tip: 'オフセット計算の基準点:\n• EYE: モブの目の高さ\n• FEET: モブの足元' }) : ''}
    ${(!modeVal || modeVal === 'EYE_DISTANCE' || modeVal === 'SPHERE') ? numberInput(`${prefix}.offsetUp`, '上下オフセット (Y)', numOpts('継承 (0)', { step: 0.05, tip: '基準点からの上下位置調整（＋で上、−で下）。' })) : ''}
    ${(!modeVal || modeVal === 'SPHERE') ? numberInput(`${prefix}.offsetForward`, '前方オフセット (向き基準)', numOpts('継承 (0)', { step: 0.05, tip: 'モブの向き（視線方向）を前として弱点球を前後にずらします（＋で前、−で後ろ）。四足歩行・ボス等に便利。' })) : ''}
    ${(!modeVal || modeVal === 'SPHERE') ? numberInput(`${prefix}.offsetRight`, '右オフセット (向き基準)', numOpts('継承 (0)', { step: 0.05, tip: 'モブの向きを基準に弱点球を左右にずらします（＋で右、−で左）。' })) : ''}
    ${(!modeVal || modeVal === 'SPHERE') ? numberInput(`${prefix}.radius`, '弱点球の半径', numOpts('継承 (0.45)', { step: 0.05, min: 0, tip: 'SPHEREモード時、弱点中心からこの半径以内にヒットするとヘッドショットになります。' })) : ''}
    ${numberInput(`${prefix}.maxFacingAngleDegrees`, '許容角度 (度, <=0で全方位)', numOpts('継承 (-1)', { step: 5, min: -1, max: 180, tip: 'モブの向き（＋相対角度オフセット）からこの角度以内の攻撃だけヘッドショットを許可します。0以下または-1で360度全方位有効。' }))}
    ${showFacingOffset ? numberInput(`${prefix}.facingAngleOffsetDegrees`, '許容角度オフセット', numOpts('継承 (0)', { step: 15, min: -180, max: 180, tip: 'モブの正面(0度)からの相対角度。例: 180にすると「背後からの攻撃のみヘッドショット」、90で右側面。' })) : ''}
  </div>
  ${renderHeadshotPreview(prefix, hs, isOverride, fixedEntityType)}`;
}

function renderRulesView() {
  const c = state.project.content;
  const isPartialRefill = String(c.deathPolicy?.ammoPolicy || '').toUpperCase() === 'PARTIAL_REFILL';
  const roundSndOn = isSoundNotNone(c.ui?.roundSound);
  const victorySndOn = isSoundNotNone(c.ui?.victorySound);
  const hitGoldSndOn = isSoundSet(c.ui?.hitGoldSound);
  const critGoldSndOn = isSoundSet(c.ui?.criticalHitGoldSound);
  const hsEnabled = c.headshot?.enabled !== false;

  const uiBody = `
    ${segment('スコアボード', `
      <div class="field-grid">
        ${textInput('content.ui.scoreboardTitle', 'スコアボードタイトル', { tip: '空欄時はグローバル設定を使用します。' })}
      </div>
      <div style="margin-top:8px">
        ${textareaLinesInput('content.ui.scoreboardLines', 'スコアボードテンプレート行 (最大15行・1行ずつ)', { rows: 5, tip: 'スコアボード右側に表示する行を1行ずつ指定します（最大15行）。\n使用できる変数:\n・{date} 日付 / {time} 経過時間 / {map} マップ名\n・{round} ラウンド / {wave} ウェーブ / {zombies} 残り敵数\n・{player} 自分名 / {gold} 所持Gold / {kills} キル数\n・{power} 電源(ON/OFF) / {players} 参加人数\n・{team} チーム全員のステータス行' })}
      </div>
    `)}
    ${segment('ラウンド・勝利演出', `
      <div class="field-grid three">
        ${textInput('content.ui.roundTitle', 'ラウンド開始タイトル', { tip: 'ラウンド開始時に画面中央へ大きく表示されるタイトル文字です。文中の {round} が実際のラウンド番号に置き換わります（&色コード可）。' })}
        ${textInput('content.ui.roundSubtitle', 'ラウンドサブタイトル')}
        ${textInput('content.ui.roundSound', 'ラウンド開始サウンド', { mono: true, datalist: 'dl-sounds' })}
        ${roundSndOn ? numberInput('content.ui.roundSoundVolume', 'ラウンド音量', { min: 0, step: 0.1 }) : ''}
        ${roundSndOn ? numberInput('content.ui.roundSoundPitch', 'ラウンドピッチ (0-2)', { min: 0, max: 2, step: 0.1 }) : ''}
        ${textInput('content.ui.victoryTitle', '勝利タイトル')}
        ${textInput('content.ui.victorySubtitle', '勝利サブタイトル')}
        ${textInput('content.ui.victorySound', '勝利サウンド', { mono: true, datalist: 'dl-sounds' })}
        ${victorySndOn ? numberInput('content.ui.victorySoundVolume', '勝利音量', { min: 0, step: 0.1 }) : ''}
        ${victorySndOn ? numberInput('content.ui.victorySoundPitch', '勝利ピッチ (0-2)', { min: 0, max: 2, step: 0.1 }) : ''}
      </div>
    `)}
    ${segment('ヒットGold音・メッセージ', `
      <div class="field-grid three">
        ${textInput('content.ui.hitGoldSound', '通常ヒット音 (Gold)', { mono: true, datalist: 'dl-sounds', placeholder: '空欄 / NONE で無音', tip: '銃が当たってGoldを獲得したときの効果音。空欄または NONE にすると音を消せます。' })}
        ${hitGoldSndOn ? numberInput('content.ui.hitGoldSoundVolume', '通常ヒット音量', { min: 0, step: 0.05 }) : ''}
        ${hitGoldSndOn ? numberInput('content.ui.hitGoldSoundPitch', '通常ヒットピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
        ${textInput('content.ui.criticalHitGoldSound', 'クリティカルヒット音 (Gold)', { mono: true, datalist: 'dl-sounds', placeholder: '空欄 / NONE で無音', tip: 'ヘッドショット時にGoldを獲得したときの効果音。空欄または NONE にすると音を消せます。' })}
        ${critGoldSndOn ? numberInput('content.ui.criticalHitGoldSoundVolume', 'クリティカル音量', { min: 0, step: 0.05 }) : ''}
        ${critGoldSndOn ? numberInput('content.ui.criticalHitGoldSoundPitch', 'クリティカルピッチ (0.5-2.0)', { min: 0.5, max: 2, step: 0.05 }) : ''}
      </div>
      <div class="field-grid two" style="margin-top:8px">
        ${textInput('content.ui.goldHitMessage', '通常Gold獲得メッセージ', { placeholder: '空欄 / NONE で非表示', tip: '{gold} が獲得金額に置換されます（&色コード可）。空欄または NONE にするとチャット表示を消せます。' })}
        ${textInput('content.ui.goldCriticalHitMessage', 'クリティカルGoldメッセージ', { placeholder: '空欄 / NONE で非表示', tip: 'クリティカル命中時の獲得メッセージ。{gold} が獲得金額に置換されます（&色コード可）。空欄または NONE にするとチャット表示を消せます。' })}
      </div>
    `)}`;

  return pageHeader('GAME DESIGN', 'ルール・UI・窓設定', 'アリーナルール・死亡時ポリシー・窓の共通挙動・スコアボードと演出を設定します。') + `
  <div class="overview-grid">
    ${card('窓の共通挙動', 'マップ内の全窓に適用される破壊・修復・脱出設定', `
      <div class="field-grid three">
        ${numberInput('content.barricadeTickIntervalTicks', 'バリケード処理間隔', { min: 1, hint: ticks(c.barricadeTickIntervalTicks), tip: 'ゾンビがバリケードを破壊する判定を行う間隔tick（20tick=1秒）。' })}
        ${numberInput('content.windowBreakPower', '1回の破壊ブロック数', { min: 1, tip: '1回の破壊行動で壊れるバリケードブロック数。' })}
        ${numberInput('content.windowBreakRange', '破壊可能距離', { min: 0.5, step: 0.1, default: 2.0, tip: 'モブがこの距離（ブロック）以内のバリケードブロックを破壊できます（既定: 2.0）。' })}
        ${numberInput('content.windowEscapeTicks', '窓脱出待機時間', { min: 0, hint: ticks(c.windowEscapeTicks), tip: 'バリケードを壊し切ったゾンビが着地点へ移動するまでの時間。' })}
        ${numberInput('content.repairIntervalTicks', '修復間隔', { min: 1, hint: ticks(c.repairIntervalTicks), tip: 'プレイヤーがスニークで修復する間隔tick。' })}
        ${numberInput('content.repairGold', '修復Gold報酬', { min: 0, tip: '1ブロック修復するごとに付与されるGold。' })}
        ${textInput('content.barricadeMaterial', 'バリケード素材', { mono: true, datalist: 'dl-materials', tip: '修復時に設置されるブロック素材（例: OAK_SLAB）。' })}
        ${checkInput('content.interruptRepairWhenMobNearBarricade', 'ゾンビ接近時に修復中断', { text: 'モブが近い時は修復中断', tip: 'trueにすると窓の近くに生きているゾンビがいる間は修理できません。' })}
      </div>
    `)}

    ${card('勝敗条件 & メモ', '勝利・敗北条件とパラメータ設定（詳細は右上の「? ヘルプ」参照）', `
      <div class="field-grid">
        ${selectInput('content.victoryCondition.type', '勝利条件', ENUMS.victoryConditionType, { tip: '勝利（クリア）となる条件を選択します。final_round 以外を設定した場合、最終ラウンドクリア後も条件達成まで最終ラウンドが継続します。' })}
        ${renderVictoryConditionFields(state.project)}
        ${selectInput('content.defeatCondition.type', '敗北条件', ENUMS.defeatConditionType, { tip: '敗北（ゲームオーバー）となる条件を選択します。どの条件を選んでも、全員がDOWNまたはDEADになった場合は敗北します。' })}
        ${renderDefeatConditionFields(state.project)}
        ${textInput('content.mapRules.notes', 'マップメモ (notes)', { span: 2, tip: '開発者用のメモ（ゲーム挙動には影響しません）。' })}
      </div>
    `)}

    ${card('アリーナルール', '参加中の制限・境界動作・自然湧き抑制', `
      <div class="field-grid">
        ${selectInput('content.arenaRules.boundaryBehavior', '境界逸脱時の動作', ENUMS.boundaryBehavior, { tip: 'マップ境界（bounds）から外へ出たときの動作です。\n・CANCEL: 移動をキャンセルして引き戻す\n・TELEPORT_TO_SPAWN: スポーン地点へ戻す\n・ELIMINATE: 即脱落させる' })}
        ${checkInput('content.arenaRules.suppressNaturalMobSpawns', '自然スポーン抑止', { text: 'バニラの自然湧きを禁止する' })}
        ${checkInput('content.friendlyFire', 'フレンドリーファイア (FF)', { text: 'プレイヤー同士の攻撃・銃撃ダメージを有効にする', tip: 'OFF（既定）にすると味方への攻撃は無効になります。ON にすると殴りや銃撃が味方にも当たるようになります（概要・基本設定の項目と連動）。' })}
        ${checkInput('content.playerCollision', 'プレイヤー同士のぶつかり合い', { text: 'プレイヤー同士の押し出し (Collision) を有効にする', tip: 'OFF（既定）にすると味方同士ですり抜けます（概要・基本設定の項目と連動）。' })}
        ${arrayInput('content.arenaRules.allowedCommands', '許可コマンド', { mono: true, tip: 'アリーナでプレイしている最中でも実行を許可するコマンドの先頭名です（スラッシュ不要・カンマ区切り。例: msg, tell, me）。ここにないコマンドはプレイ中制限されます。' })}
        ${textInput('content.arenaRules.commandDeniedMessage', 'コマンド拒否メッセージ')}
        ${textInput('content.arenaRules.boundaryMessage', '境界警告メッセージ', { span: 2 })}
        ${arrayInput('content.passthroughTriggerBlocks', 'WALLSHOT 対象ブロック (空でグローバル設定)', { span: 2, mono: true, placeholder: '空欄で config.yml の設定を使用（例: GLASS_PANE, SLAB, STAIRS, FENCE, WALL）', tip: '銃弾が命中すると無限貫通（WALLSHOT）になるブロック素材名または BlockData 形状タイプ（SLAB, STAIRS, FENCE, WALL, GLASS_PANE, TRAP_DOOR 等）をカンマ区切りで指定します。空欄時は config.yml のグローバル設定を使用します。' })}
      </div>
    `)}

    ${card('死亡時ポリシー (deathPolicy)', '死亡して次ラウンドへ復帰した際の保持・リセット規則', `
      <div class="field-grid three">
        ${checkInput('content.deathPolicy.losePerks', 'パーク喪失', { text: '死亡時にパークを失う' })}
        ${checkInput('content.deathPolicy.loseSkills', 'スキル喪失', { text: '死亡時にスキルを失う' })}
        ${checkInput('content.deathPolicy.loseArmor', '防具喪失', { text: '死亡時に防具を失う' })}
        ${checkInput('content.deathPolicy.keepExtraWeaponSlot', '追加銃スロット維持', { text: 'スロット4を維持する' })}
        ${selectInput('content.deathPolicy.ammoPolicy', '弾薬ポリシー', ENUMS.ammoPolicy, { tip: '次ラウンド復帰時の弾薬状態:\n• KEEP: 死亡前の残弾数を維持\n• FULL_REFILL: 全武器の弾薬を全回復\n• PARTIAL_REFILL: 下の「部分補充率」の割合だけ補充' })}
        ${isPartialRefill ? numberInput('content.deathPolicy.ammoRefillFraction', '部分補充率 (0.0-1.0)', { min: 0, max: 1, step: 0.1 }) : ''}
        ${selectInput('content.deathPolicy.goldPolicy', 'Goldポリシー', ENUMS.goldPolicy, { tip: '次ラウンド復帰時の所持ゴールド:\n• KEEP: 所持ゴールドを維持\n• LOSE_ALL: 所持ゴールドをすべて失う（0になる）' })}
        ${selectInput('content.deathPolicy.weaponPolicy', '武器ポリシー', ENUMS.weaponPolicy, { tip: '次ラウンド復帰時の所持武器:\n• KEEP: 所持武器を維持\n• REMOVE_ALL: 購入・取得した武器をすべて失う' })}
      </div>
    `)}

    <div class="full">${accordion('sec:rules:headshot', 'ヘッドショット判定設定 (headshot)', renderHeadshotFields('content.headshot', c.headshot, false), {
      subtitle: 'マップ全体のデフォルト判定方式（モブ設定から個別上書きも可能です）',
      badge: hsEnabled ? (c.headshot?.mode || 'RELATIVE_Y') : '無効',
      badgeActive: hsEnabled,
      defaultOpen: hsEnabled
    })}</div>

    <div class="full">${accordion('sec:rules:ui', 'スコアボード・タイトル・サウンド (UI)', uiBody, {
      subtitle: 'ゲーム中に表示される各種UI文言と演出音',
      badge: 'UI設定',
      badgeActive: false,
      defaultOpen: false
    })}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// 8. Spatial (All In-Game Editor Items Editable Here Too!)
// ---------------------------------------------------------------------------
function renderSpatialView() {
  const tab = state.subtabs.spatial || 'basic';
  const tabs = [
    ['basic', '基本位置・範囲', (spatialArr('playerSpawns').length + (state.project.spatial.bounds ? 1 : 0))],
    ['areas', 'エリア', spatialArr('areas').length],
    ['doors', 'ドア', spatialArr('doors').length],
    ['windows', '窓', spatialArr('windows').length],
    ['mobSpawns', 'ゾンビスポーン', spatialArr('mobSpawns').length],
    ['aiGraph', 'AIグラフ', (state.project.spatial.aiGraph?.nodes?.length || 0)]
  ];
  const tabsHtml = `<div class="subtabs">${tabs.map(([k, l, c]) =>
    `<button class="subtab ${tab === k ? 'active' : ''}" data-action="subtab" data-group="spatial" data-tab="${k}">${l} <span class="chip">${c}</span></button>`
  ).join('')}</div>`;

  const previewCard = accordion('sec:spatial:preview', '2D配置マッププレビュー (X-Z平面)', renderSpatialSvg(), {
    subtitle: 'エリア・ドア・窓・施設・AIノードの位置関係を俯瞰確認',
    defaultOpen: true
  });

  if (tab === 'basic') {
    const sp = state.project.spatial;
    const spawnsHtml = (sp.playerSpawns || []).map((loc, idx) =>
      locationEditor(`spatial.playerSpawns.${idx}`, `プレイヤースポーン #${idx + 1}`, loc, {
        actions: `<button class="tiny-button danger" data-action="del-arr" data-root="spatial" data-key="playerSpawns" data-index="${idx}">×</button>`
      })
    ).join('');
    return pageHeader('WORLD & SPATIAL', 'エリア・ドア・窓・AI設定', 'ゲーム内エディタで設定する全ての座標・範囲・枠組みデータをWebでも編集できます。') + tabsHtml + previewCard + `
      <div class="overview-grid">
        ${card('基本位置 (ワールド / ロビー / 観戦)', '待機ロビー・観戦位置・アリーナ範囲', `
          <div class="field-grid">${textInput('spatial.world', '対象ワールド', { mono: true })}</div>
          <div style="margin-top:10px">
            <div class="subcard-head"><strong>ロビー位置</strong><button class="button small ${sp.lobbyLocation ? 'danger' : 'secondary'}" data-action="toggle-spatial-opt" data-key="lobbyLocation">${sp.lobbyLocation ? 'クリア' : '＋ 設定'}</button></div>
            ${sp.lobbyLocation ? locationEditor('spatial.lobbyLocation', 'ロビー座標', sp.lobbyLocation) : '<span class="muted-row">未設定</span>'}
          </div>
          <div style="margin-top:10px">
            <div class="subcard-head"><strong>観戦位置</strong><button class="button small ${sp.spectatorLocation ? 'danger' : 'secondary'}" data-action="toggle-spatial-opt" data-key="spectatorLocation">${sp.spectatorLocation ? 'クリア' : '＋ 設定'}</button></div>
            ${sp.spectatorLocation ? locationEditor('spatial.spectatorLocation', '観戦座標', sp.spectatorLocation) : '<span class="muted-row">未設定</span>'}
          </div>
          <div style="margin-top:10px">
            <div class="subcard-head"><strong>アリーナ全体境界 (bounds)</strong><button class="button small ${sp.bounds ? 'danger' : 'secondary'}" data-action="toggle-spatial-opt" data-key="bounds">${sp.bounds ? '解除' : '＋ 設定'}</button></div>
            ${sp.bounds ? `${locationEditor('spatial.bounds.min', '最小端点 (min)', sp.bounds.min, { hideRotation: true })}${locationEditor('spatial.bounds.max', '最大端点 (max)', sp.bounds.max, { hideRotation: true })}` : '<span class="muted-row">未設定（境界制限なし）</span>'}
          </div>
        `)}
        ${card('プレイヤースポーン地点', 'ゲーム開始時にプレイヤーが出現する座標リスト', spawnsHtml || '<div class="muted-row">プレイヤースポーンが未設定です。</div>',
          btn('add-arr', '＋ スポーン追加', 'secondary small', 'data-root="spatial" data-key="playerSpawns"'))}
      </div>`;
  }

  if (tab === 'areas') {
    return renderEntityCollection({
      root: 'spatial', key: 'areas', idKey: 'areaId', nameKey: 'displayName', icon: '▭',
      title: 'エリア・ドア・窓・AI設定', desc: 'エリアの追加・削除・表示名・空間範囲を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (a, i) => `<div class="field-grid">
        ${textInput(`spatial.areas.${i}.areaId`, 'エリアID', { mono: true })}
        ${textInput(`spatial.areas.${i}.displayName`, '表示名')}
      </div>
      <div class="section-title"><div><h2>エリア範囲直方体 (${(a.bounds || []).length})</h2></div>${btn('add-nested-arr', '＋ 範囲追加', 'secondary small', `data-path="spatial.areas.${i}.bounds" data-kind="bounds"`)}</div>
      ${(a.bounds || []).map((b, bi) => `<div class="subcard">
        <div class="subcard-head"><strong>範囲 #${bi + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="spatial.areas.${i}.bounds" data-index="${bi}">×</button></div>
        ${locationEditor(`spatial.areas.${i}.bounds.${bi}.min`, 'min', b.min, { hideRotation: true })}
        ${locationEditor(`spatial.areas.${i}.bounds.${bi}.max`, 'max', b.max, { hideRotation: true })}
      </div>`).join('') || '<div class="muted-row">範囲未設定。</div>'}`
    });
  }

  if (tab === 'doors') {
    return renderEntityCollection({
      root: 'spatial', key: 'doors', idKey: 'doorId', nameKey: 'displayName', icon: '🚪',
      title: 'エリア・ドア・窓・AI設定', desc: 'ドアの価格・接続エリア・ブロック範囲・両側ホログラム位置を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (d, i) => {
        const pfx = `spatial.doors.${i}`;
        const regRows = (d.regions || []).map((r, ri) => `<div class="subcard">
          <div class="subcard-head"><strong>ドア範囲 #${ri + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.regions" data-index="${ri}">×</button></div>
          <div class="field-grid four">
            ${textInput(`${pfx}.regions.${ri}.world`, 'ワールド', { mono: true })}
            ${numberInput(`${pfx}.regions.${ri}.minX`, 'minX')}
            ${numberInput(`${pfx}.regions.${ri}.minY`, 'minY')}
            ${numberInput(`${pfx}.regions.${ri}.minZ`, 'minZ')}
            ${numberInput(`${pfx}.regions.${ri}.maxX`, 'maxX')}
            ${numberInput(`${pfx}.regions.${ri}.maxY`, 'maxY')}
            ${numberInput(`${pfx}.regions.${ri}.maxZ`, 'maxZ')}
          </div>
        </div>`).join('');
        return `<div class="field-grid three">
          ${textInput(`${pfx}.doorId`, 'ドアID', { mono: true })}
          ${textInput(`${pfx}.displayName`, '表示名')}
          ${numberInput(`${pfx}.price`, '開放価格 (Gold)', { min: 0 })}
          ${selectInput(`${pfx}.fromAreaId`, '現在のエリア (from)', areaChoices(true))}
          ${selectInput(`${pfx}.toAreaId`, '行先のエリア (to)', areaChoices(true))}
          ${checkInput(`${pfx}.requiresPower`, '電源条件', { text: '電源ONが必要' })}
        </div>
        <div class="section-title"><div><h2>ドアブロック範囲 (${(d.regions || []).length})</h2></div>${btn('add-nested-arr', '＋ 範囲追加', 'secondary small', `data-path="${pfx}.regions" data-kind="doorRegion"`)}</div>
        ${regRows || '<div class="muted-row">少なくとも1つのドア範囲が必要です。</div>'}
        <div class="subcard"><div class="subcard-head"><strong>現在エリア側ホログラム位置</strong><button class="button small ${d.fromAreaHologramLocation ? 'danger' : 'secondary'}" data-action="toggle-door-holo" data-door="${i}" data-side="fromAreaHologramLocation">${d.fromAreaHologramLocation ? '解除' : '＋ 設定'}</button></div>
        ${d.fromAreaHologramLocation ? locationEditor(`${pfx}.fromAreaHologramLocation`, 'from側座標', d.fromAreaHologramLocation) : '<span class="muted-row">未設定</span>'}</div>
        <div class="subcard"><div class="subcard-head"><strong>行先エリア側ホログラム位置</strong><button class="button small ${d.toAreaHologramLocation ? 'danger' : 'secondary'}" data-action="toggle-door-holo" data-door="${i}" data-side="toAreaHologramLocation">${d.toAreaHologramLocation ? '解除' : '＋ 設定'}</button></div>
        ${d.toAreaHologramLocation ? locationEditor(`${pfx}.toAreaHologramLocation`, 'to側座標', d.toAreaHologramLocation) : '<span class="muted-row">未設定</span>'}</div>
        ${hologramFields(`${pfx}.hologram`)}`;
      }
    });
  }

  if (tab === 'windows') {
    return renderEntityCollection({
      root: 'spatial', key: 'windows', idKey: 'windowId', nameKey: 'windowId', icon: '⊞',
      title: 'エリア・ドア・窓・AI設定', desc: '窓のバリケード範囲・ゾンビ出現位置・通過後着地点を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (w, i) => {
        const pfx = `spatial.windows.${i}`;
        return `<div class="field-grid three">
          ${textInput(`${pfx}.windowId`, '窓ID', { mono: true })}
          ${selectInput(`${pfx}.areaId`, '所属エリア', areaChoices(true))}
          ${checkInput(`${pfx}.enabled`, '有効', { text: 'この窓を有効化する' })}
        </div>
        <div class="subcard" style="margin-top:10px">
          <div class="subcard-head"><strong>バリケード範囲 (ブロック座標)</strong></div>
          <div class="field-grid four">
            ${textInput(`${pfx}.barricadeRegion.world`, 'ワールド', { mono: true })}
            ${numberInput(`${pfx}.barricadeRegion.min.x`, 'minX')}
            ${numberInput(`${pfx}.barricadeRegion.min.y`, 'minY')}
            ${numberInput(`${pfx}.barricadeRegion.min.z`, 'minZ')}
            ${numberInput(`${pfx}.barricadeRegion.max.x`, 'maxX')}
            ${numberInput(`${pfx}.barricadeRegion.max.y`, 'maxY')}
            ${numberInput(`${pfx}.barricadeRegion.max.z`, 'maxZ')}
          </div>
        </div>
        ${locationEditor(`${pfx}.zombieSpawnLocation`, 'ゾンビ出現位置 (窓外)', w.zombieSpawnLocation)}
        ${locationEditor(`${pfx}.targetLocation`, '着地・目標地点 (窓内)', w.targetLocation)}`;
      }
    });
  }

  if (tab === 'mobSpawns') {
    return renderEntityCollection({
      root: 'spatial', key: 'mobSpawns', idKey: 'spawnId', nameKey: 'spawnId', icon: '⌖',
      title: 'エリア・ドア・窓・AI設定', desc: '窓を使わずにゾンビが直接出現する地点を設定します。',
      prefixHtml: tabsHtml + previewCard,
      renderForm: (sp, i) => `<div class="field-grid three">
        ${textInput(`spatial.mobSpawns.${i}.spawnId`, 'スポーンID', { mono: true })}
        ${selectInput(`spatial.mobSpawns.${i}.areaId`, '所属エリア', areaChoices(true))}
        ${checkInput(`spatial.mobSpawns.${i}.enabled`, '有効', { text: '有効化' })}
      </div>
      ${locationEditor(`spatial.mobSpawns.${i}.location`, '出現座標', sp.location)}`
    });
  }

  // AI Graph
  const g = state.project.spatial.aiGraph;
  const nodeIds = (g.nodes || []).map(n => [n.id, `${n.id} (${n.areaId || '-'})`]);
  const doorIds = [['', '-- なし --'], ...spatialArr('doors').map(d => [d.doorId, d.doorId])];
  const winIds = [['', '-- 選択 --'], ...spatialArr('windows').map(w => [w.windowId, w.windowId])];

  const nodesHtml = (g.nodes || []).map((n, ni) => {
    const tags = new Set(n.tags || []);
    return `<div class="subcard">
      <div class="subcard-head"><strong>ノード: ${esc(n.id)}</strong><button class="tiny-button danger" data-action="del-ai-node" data-index="${ni}">×</button></div>
      <div class="field-grid three">
        ${textInput(`spatial.aiGraph.nodes.${ni}.id`, 'ノードID', { mono: true })}
        ${selectInput(`spatial.aiGraph.nodes.${ni}.areaId`, '所属エリア', areaChoices(true))}
        <div class="field"><div class="field-label"><span>タグ</span></div><div class="check-pills">
          <label class="check-pill ${tags.has('NORMAL') ? 'checked' : ''}"><input type="checkbox" data-ai-tag="${ni}:NORMAL" ${tags.has('NORMAL') ? 'checked' : ''}>NORMAL</label>
          <label class="check-pill ${tags.has('WINDOW_EXIT') ? 'checked' : ''}"><input type="checkbox" data-ai-tag="${ni}:WINDOW_EXIT" ${tags.has('WINDOW_EXIT') ? 'checked' : ''}>WINDOW_EXIT</label>
        </div></div>
      </div>
      ${locationEditor(`spatial.aiGraph.nodes.${ni}.location`, 'ノード座標', n.location, { hideRotation: true })}
    </div>`;
  }).join('');

  const edgesHtml = (g.edges || []).map((e, ei) => `<div class="subcard">
    <div class="subcard-head"><strong>辺 #${ei + 1}: ${esc(e.from)} ${e.bidirectional ? '⇄' : '→'} ${esc(e.to)}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="spatial.aiGraph.edges" data-index="${ei}">×</button></div>
    <div class="field-grid three">
      ${selectInput(`spatial.aiGraph.edges.${ei}.from`, '元ノード (from)', [['', '--'], ...nodeIds])}
      ${selectInput(`spatial.aiGraph.edges.${ei}.to`, '先ノード (to)', [['', '--'], ...nodeIds])}
      ${checkInput(`spatial.aiGraph.edges.${ei}.bidirectional`, '通行方向', { text: '双方向 (OFFで一方向)' })}
      ${numberInput(`spatial.aiGraph.edges.${ei}.cost`, '移動コスト (空で距離自動)', { nullable: true, min: 0.1, step: 0.5 })}
      ${selectInput(`spatial.aiGraph.edges.${ei}.requiredOpenDoor`, '必要ドア (任意)', doorIds)}
      ${selectInput(`spatial.aiGraph.edges.${ei}.requiredOpenArea`, '必要エリア (任意)', areaChoices(true))}
      ${textInput(`spatial.aiGraph.edges.${ei}.requiredActiveTerrainGate`, '必要地形ゲートID (任意)', { mono: true, tip: '指定したAI連動ゲートIDを持つ地形ギミック（橋など）が展開中だけ、ゾンビがこのルートを通れるようになります。' })}
      ${textInput(`spatial.aiGraph.edges.${ei}.blockedByTerrainGate`, '封鎖地形ゲートID (任意)', { mono: true, tip: '指定したAI連動ゲートIDを持つ地形ギミック（封鎖壁など）が展開中は、ゾンビがこのルートを通らなくなります。' })}
    </div>
  </div>`).join('');

  const bindingsHtml = (g.windowExitBindings || []).map((b, bi) => `<div class="subcard">
    <div class="subcard-head"><strong>窓出口紐付け #${bi + 1}</strong><button class="tiny-button danger" data-action="del-nested-arr" data-path="spatial.aiGraph.windowExitBindings" data-index="${bi}">×</button></div>
    <div class="field-grid">
      ${selectInput(`spatial.aiGraph.windowExitBindings.${bi}.windowId`, '窓ID', winIds)}
      ${selectInput(`spatial.aiGraph.windowExitBindings.${bi}.nodeId`, '出口AIノードID', [['', '--'], ...nodeIds])}
    </div>
  </div>`).join('');

  return pageHeader('WORLD & SPATIAL', 'エリア・ドア・窓・AI設定', 'AIパスファインディンググラフのノード・辺・窓出口紐付け・設定を編集します。') + tabsHtml + previewCard + `
    ${card('AIグラフ全体設定', 'パス探索の距離・間隔設定', `
      <div class="field-grid four">
        ${checkInput('spatial.aiGraph.enabled', 'AIグラフ有効', { text: 'AIグラフを使用する' })}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.directChaseRange', '直接追跡距離', { min: 0, step: 0.5 }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.localPathChaseRange', 'ローカル経路距離', { min: 0, step: 0.5 }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.nodeReachDistance', 'ノード到達判定', { min: 0.1, step: 0.1 }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.repathIntervalTicks', '再経路探索間隔', { min: 1, hint: ticks(g.settings.repathIntervalTicks) }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.moveUpdateIntervalTicks', '移動更新間隔', { min: 1, hint: ticks(g.settings.moveUpdateIntervalTicks) }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.stuckCheckIntervalTicks', 'スタック判定間隔', { min: 1, hint: ticks(g.settings.stuckCheckIntervalTicks) }) : ''}
        ${g.enabled !== false ? numberInput('spatial.aiGraph.settings.stuckDistanceThreshold', 'スタック判定距離', { min: 0.05, step: 0.05 }) : ''}
      </div>
    `)}
    ${card(`AIノード (${(g.nodes || []).length})`, 'ゾンビの中継ポイント', nodesHtml || '<div class="muted-row">ノードなし。</div>', btn('add-nested-arr', '＋ ノード追加', 'secondary small', 'data-path="spatial.aiGraph.nodes" data-kind="aiNode"'))}
    ${card(`AI辺・接続 (${(g.edges || []).length})`, 'ノード間の移動可能ルート（双方向・一方向）', edgesHtml || '<div class="muted-row">辺なし。</div>', btn('add-nested-arr', '＋ 辺追加', 'secondary small', 'data-path="spatial.aiGraph.edges" data-kind="aiEdge"'))}
    ${card(`窓出口紐付け (${(g.windowExitBindings || []).length})`, '窓脱出後に最初に目指すAIノード', bindingsHtml || '<div class="muted-row">紐付けなし。</div>', btn('add-nested-arr', '＋ 紐付け追加', 'secondary small', 'data-path="spatial.aiGraph.windowExitBindings" data-kind="windowBinding"'))}
  `;
}

function renderSpatialSvg() {
  const sp = state.project.spatial;
  const points = [];
  const collect = (loc, color, label) => {
    if (loc && typeof loc.x === 'number' && typeof loc.z === 'number') {
      points.push({ x: loc.x, z: loc.z, color, label });
    }
  };
  sp.playerSpawns.forEach((l, i) => collect(l, '#f4c95d', `Spawn#${i + 1}`));
  sp.mobSpawns.forEach(s => collect(s.location, '#68d391', s.spawnId));
  sp.shops.forEach(s => collect(s.location, '#66d7d1', s.shopId));
  sp.powerSwitches.forEach(s => collect(s.location, '#f28c55', s.switchId));
  sp.windows.forEach(w => { collect(w.zombieSpawnLocation, '#f37c87', w.windowId); collect(w.targetLocation, '#f28c55', w.windowId); });
  (sp.aiGraph?.nodes || []).forEach(n => collect(n.location, '#b39ddb', n.id));

  if (!points.length) {
    return `<div class="empty-state"><div><strong>表示できる座標がまだありません</strong><p>座標を追加すると2Dプレビューが表示されます。</p></div></div>`;
  }
  const xs = points.map(p => p.x);
  const zs = points.map(p => p.z);
  const minX = Math.min(...xs) - 5, maxX = Math.max(...xs) + 5;
  const minZ = Math.min(...zs) - 5, maxZ = Math.max(...zs) + 5;
  const spanX = Math.max(10, maxX - minX);
  const spanZ = Math.max(10, maxZ - minZ);
  const mapX = x => ((x - minX) / spanX) * 760 + 20;
  const mapY = z => ((z - minZ) / spanZ) * 240 + 20;

  const nodesMap = new Map((sp.aiGraph?.nodes || []).map(n => [n.id, n]));
  const edgesSvg = (sp.aiGraph?.edges || []).map(e => {
    const a = nodesMap.get(e.from)?.location;
    const b = nodesMap.get(e.to)?.location;
    if (!a || !b) return '';
    return `<line x1="${mapX(a.x)}" y1="${mapY(a.z)}" x2="${mapX(b.x)}" y2="${mapY(b.z)}" stroke="${e.bidirectional ? '#66d7d1' : '#f28c55'}" stroke-width="1.5" stroke-dasharray="${e.bidirectional ? '' : '4 3'}" opacity="0.7" />`;
  }).join('');

  const dotsSvg = points.map(p =>
    `<g><circle cx="${mapX(p.x)}" cy="${mapY(p.z)}" r="4.5" fill="${p.color}" stroke="#0d111b" stroke-width="1.5"><title>${esc(p.label)} (${p.x}, ${p.z})</title></circle></g>`
  ).join('');

  return `<div class="spatial-canvas-wrap"><svg class="spatial-svg" viewBox="0 0 800 280">${edgesSvg}${dotsSvg}</svg></div>
  <div class="spatial-legend">
    <span><i style="background:#f4c95d"></i>スポーン</span>
    <span><i style="background:#66d7d1"></i>ショップ</span>
    <span><i style="background:#f28c55"></i>窓/電源</span>
    <span><i style="background:#68d391"></i>モブ湧き</span>
    <span><i style="background:#b39ddb"></i>AIノード</span>
  </div>`;
}

// ---------------------------------------------------------------------------
// Generic Collection Shell (List + Editor + Shared Catalog Import)
// ---------------------------------------------------------------------------
function renderEntityCollection(opts) {
  const container = opts.root === 'content' ? state.project.content : state.project.spatial;
  const list = container[opts.key] || [];
  const selKey = `${opts.root}.${opts.key}`;
  let curId = state.selected[selKey];
  let curIdx = list.findIndex(item => String(item[opts.idKey]) === String(curId));
  if (curIdx < 0 && list.length) curIdx = 0;

  const filtered = list.map((item, idx) => ({ item, idx }))
    .filter(({ item }) => !state.query || JSON.stringify(item).toLowerCase().includes(state.query.toLowerCase()))
    .sort((a, b) => state.sort === 'name' ? String(a.item[opts.nameKey] || a.item[opts.idKey]).localeCompare(String(b.item[opts.nameKey] || b.item[opts.idKey])) : 0);

  const listRows = filtered.map(({ item, idx }) => {
    const title = opts.labelFn ? opts.labelFn(item) : (item[opts.nameKey] || item[opts.idKey] || '未設定');
    const sub = opts.subLabelFn ? opts.subLabelFn(item) : (item[opts.idKey] ?? '');
    return `<button class="item-row ${idx === curIdx ? 'active' : ''}" data-action="select-entity" data-selkey="${selKey}" data-val="${esc(item[opts.idKey])}">
      <span class="item-avatar">${opts.icon}</span>
      <span class="item-main"><strong>${esc(title)}</strong><span>${esc(sub)}</span></span>
      <span class="item-meta">
        <span class="tiny-button" data-action="move-arr" data-root="${opts.root}" data-key="${opts.key}" data-index="${idx}" data-dir="-1">↑</span>
        <span class="tiny-button" data-action="move-arr" data-root="${opts.root}" data-key="${opts.key}" data-index="${idx}" data-dir="1">↓</span>
      </span>
    </button>`;
  }).join('') || `<div class="empty-state"><div><div class="empty-icon">${opts.icon}</div><strong>項目がありません</strong><p>右上の「＋ 追加」から作成できます。</p></div></div>`;

  const currentItem = curIdx >= 0 ? list[curIdx] : null;
  const formHtml = currentItem
    ? card(
        esc(opts.labelFn ? opts.labelFn(currentItem) : (currentItem[opts.nameKey] || currentItem[opts.idKey] || '編集中')),
        `ID: ${esc(currentItem[opts.idKey] ?? '')}`,
        opts.renderForm(currentItem, curIdx) + `<div class="form-footer"><span class="muted-note">変更は自動で下書き保存されます</span>${btn('del-arr', '削除', 'danger small', `data-root="${opts.root}" data-key="${opts.key}" data-index="${curIdx}"`)}</div>`,
        btn('dup-arr', '複製', 'secondary small', `data-root="${opts.root}" data-key="${opts.key}" data-idkey="${opts.idKey}" data-index="${curIdx}"`)
      )
    : '<div class="card"><div class="empty-state"><div><strong>左から項目を選択するか追加してください</strong></div></div></div>';

  let sharedHtml = '';
  if (opts.sharedList && opts.sharedList.length) {
    const chips = opts.sharedList.slice(0, 40).map((sh, si) => {
      const shId = sh[opts.idKey];
      return `<button class="button secondary small" data-action="import-shared" data-key="${opts.key}" data-idkey="${opts.idKey}" data-index="${si}">＋ ${esc(sh.displayName || shId)} (${esc(shId)}) を取り込む</button>`;
    }).join('');
    sharedHtml = card(`${opts.sharedLabel || '共有定義'} (${opts.sharedList.length}件)`, 'マップに取り込んで独自にカスタマイズできます', `<div class="header-actions">${chips}</div>`);
  }

  return pageHeader('EDITOR', opts.title, opts.desc,
    btn('toggle-detail', state.detailMode ? '通常表示' : '詳細キー表示', 'secondary small') +
    btn('add-arr', '＋ 追加', 'primary', `data-root="${opts.root}" data-key="${opts.key}"`)
  ) + (opts.prefixHtml || '') + `
  <div class="toolbar">
    <div class="toolbar-left">
      <div class="search-box"><span>⌕</span><input class="control" data-role="search" value="${esc(state.query)}" placeholder="ID・表示名で検索"></div>
      <select class="control filter-select" data-role="sort">
        <option value="default" ${state.sort === 'default' ? 'selected' : ''}>JSON配列順</option>
        <option value="name" ${state.sort === 'name' ? 'selected' : ''}>名前順</option>
      </select>
    </div>
    <div class="toolbar-right"><span class="chip">${filtered.length} / ${list.length} 件</span></div>
  </div>
  <div class="list-layout">
    <div class="card"><div class="item-list">${listRows}</div></div>
    <div class="form-card">${formHtml}</div>
  </div>
  ${sharedHtml}
  ${opts.footerHtml || ''}`;
}

// ---------------------------------------------------------------------------
// 9. Validation & Review
// ---------------------------------------------------------------------------
function viewForSchemaPath(path) {
  const top = String(path).split(/[.\[(]/)[0];
  const map = {
    weapons: 'weapons', ultimates: 'weapons', meleeWeapon: 'weapons', mobs: 'mobs', rounds: 'rounds', roundSetId: 'rounds',
    perks: 'progression', skills: 'progression', armorTiers: 'progression', powerUps: 'progression', progression: 'progression',
    shops: 'facilities', powerSwitches: 'facilities', teamMachines: 'facilities', ultimateMachines: 'facilities', luckyChests: 'facilities',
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
    weapons: () => defaultWeapon(nextId('weapon', contentArr('weapons').map(x => x.weaponId))),
    ultimates: () => ({ weaponId: weapon0, level: 1, displayName: 'Ultimate Weapon', lore: [], fireMode: '', deliveryMode: '', magazineSize: 15, reserveAmmo: 120, infiniteAmmo: null, damage: 10, fireCooldownTicks: 8, reloadTicks: 25, range: 50, pierceCount: -2, knockback: -1, goldPerHit: 10, headshotGold: -2, headshotDamageMultiplier: -1, headshotKnockbackMultiplier: -1, autoReloadOnEmpty: null, headshotArmorPierce: null, canHitPlayersDisguisedAsZombies: null, particle: 'CRIT', particleColor: '', particleSize: -1, sound: 'ENTITY_FIREWORK_ROCKET_BLAST', soundVolume: -1, soundPitch: -1, pelletCount: -1, spreadDegrees: -1, centerYawSpread: -1, centerPitchSpread: -1, sneakSpreadMultiplier: -1, burstCount: -1, burstIntervalTicks: -1, chainTargets: -1, chainRadius: -1, chainDamageMultiplier: -1, chainDamage: -2, chainKnockback: -2, chainGold: null, fireTicks: -1, targetMobIds: [], targetMultiplier: -1, explosionRadius: -1, explosionDamage: -1, specialRadius: -1, specialMaxTargets: -1, specialCooldownTicks: -1, specialKnockback: -1, recoilYaw: null, recoilPitch: null, recoilYawSpread: -1, recoilPitchSpread: -1, recoilPushForward: null, recoilPushRight: null, recoilPushUp: null, projectileVisualMaterial: '', projectileSpeed: -1, itemAttributes: [], heldPotionEffects: [], effectCues: [] }),
    armorTiers: () => ({ tier: (contentArr('armorTiers').reduce((m, t) => Math.max(m, t.tier || 0), 0) + 1), price: 1000, armorPieces: { helmet: 'IRON_HELMET', chestplate: 'IRON_CHESTPLATE', leggings: 'IRON_LEGGINGS', boots: 'IRON_BOOTS' } }),
    perks: () => ({ perkId: nextId('perk', contentArr('perks').map(x => x.perkId)), displayName: '新しいパーク', icon: 'NETHER_STAR', effects: [], presetIds: [], price: 1000, enabled: true, requiresPower: false, maxLevel: 1, maxUses: 0, consumeOnTrigger: false }),
    skills: () => ({ skillId: nextId('skill', contentArr('skills').map(x => x.skillId)), displayName: '新しいスキル', icon: 'BLAZE_POWDER', type: 'HEAL', price: 1000, usePrice: 0, cooldownTicks: 400, range: 5, healAmount: 16, allyHealAmount: 8, damage: 0, enabled: true, requiresPower: false, effects: [], presetIds: [], maxUses: 0, consumeOnUse: false, restoreUsesOnRepurchase: true, sound: '', soundVolume: 1, soundPitch: 1 }),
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
    terrainTemplates: () => ({ templateId: nextId('asset', spatialArr('terrainTemplates').map(x => x.templateId)), displayName: '新しいアセット', anchor: { world, x: 0, y: 64, z: 0 }, sourceRegion: null, blocks: [] }),
    roundTerrainEvents: () => ({ eventId: nextId('round_terrain', spatialArr('roundTerrainEvents').map(x => x.eventId)), enabled: true, areaId: area0, roundNumbers: [], chance: 1.0, terrain: defaultTerrainSpecObj(world) }),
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
    windowBinding: () => ({ windowId: spatialArr('windows')[0]?.windowId || '', nodeId: (state.project.spatial.aiGraph?.nodes || [])[0]?.id || '' })
  };
  return (map[kind] ? map[kind]() : {});
}

function bindDynamic() {
  document.querySelectorAll('[data-path]').forEach(el => {
    el.addEventListener('change', () => {
      if (!state.project) return;
      const path = el.dataset.path;
      let val;
      if (el.type === 'checkbox') val = el.checked;
      else if (el.dataset.tribool === 'true') val = el.value === 'true' ? true : el.value === 'false' ? false : null;
      else if (el.dataset.lines === 'true') val = el.value.split('\n').map(s => s.trimEnd()).filter(Boolean);
      else if (el.dataset.array === 'true') {
        const parts = el.value.split(',').map(s => s.trim()).filter(Boolean);
        val = el.dataset.arrayNum === 'true' ? parts.map(Number).filter(n => !Number.isNaN(n)) : parts;
      } else if (el.type === 'number' || el.dataset.num === 'true') {
        if (el.value === '' && el.dataset.nullable === 'true') val = null;
        else val = el.value === '' ? 0 : Number(el.value);
      } else {
        val = el.value;
      }
      mutate(() => {
        pathSet(state.project, path, val);
        if (path === 'content.victoryCondition.type') {
          state.project.content.victoryCondition = buildDefaultVictoryCondition(val, state.project);
        } else if (path === 'content.defeatCondition.type') {
          state.project.content.defeatCondition = buildDefaultDefeatCondition(val, state.project);
        } else if (path === 'content.progression.perkSlots') {
          state.project.content.progression.maxPerks = Array.isArray(val) ? val.length : 0;
        } else if (path === 'content.progression.skillSlots') {
          const arr = Array.isArray(val) ? val : [];
          state.project.content.progression.maxSkills = arr.length;
          if (arr.length > 0) state.project.content.progression.skillSlot = arr[0];
        } else if (path === 'content.meleeWeapon.slot') {
          state.project.content.meleeWeapon.enabled = Number(val) >= 0;
        }
      });
    });
  });

  document.querySelectorAll('[data-color-picker]').forEach(el => {
    el.addEventListener('change', () => {
      if (!state.project) return;
      const path = el.dataset.colorPicker;
      mutate(() => pathSet(state.project, path, el.value.toUpperCase()));
    });
  });

  document.querySelectorAll('[data-melee-slot-1based]').forEach(el => {
    el.addEventListener('change', () => {
      if (!state.project?.content?.meleeWeapon) return;
      const raw = el.value.trim();
      mutate(() => {
        if (!raw) {
          state.project.content.meleeWeapon.slot = null;
          state.project.content.meleeWeapon.enabled = false;
        } else {
          const n = Math.max(1, Math.min(36, Math.round(Number(raw) || 1)));
          state.project.content.meleeWeapon.slot = n - 1;
          state.project.content.meleeWeapon.enabled = true;
        }
      });
    });
  });

  document.querySelectorAll('[data-init-weapon-idx]').forEach(sel => sel.addEventListener('change', () => {
    const idx = Number(sel.dataset.initWeaponIdx);
    mutate(p => {
      if (!p.content.initialWeaponIds || !p.content.initialWeaponIds.length) {
        p.content.initialWeaponIds = p.content.initialWeaponId ? [p.content.initialWeaponId] : [];
      }
      p.content.initialWeaponIds[idx] = sel.value;
      p.content.initialWeaponId = p.content.initialWeaponIds[0] || '';
    });
  }));

  document.querySelectorAll('[data-mob-mainhand-mode]').forEach(sel => sel.addEventListener('change', () => {
    const mi = Number(sel.dataset.mobMainhandMode);
    const mode = sel.value;
    mutate(p => {
      const mob = p.content.mobs[mi];
      if (!mob) return;
      if (mode === 'GUN') {
        if (!mob.gunAttack) mob.gunAttack = defaultMobGunAttack();
        if (mob.equipmentItems && mob.equipmentItems.mainhand) {
          delete mob.equipmentItems.mainhand;
        }
      } else {
        mob.gunAttack = null;
        mob.equipmentItems = mob.equipmentItems || {};
        if (!mob.equipmentItems.mainhand) {
          mob.equipmentItems.mainhand = { material: 'IRON_SWORD', displayName: '', leatherColor: '', customModelData: null, unbreakable: true, glint: false, enchantments: {}, headTexture: '' };
        }
      }
    });
  }));

  document.querySelectorAll('[data-init-perk-idx]').forEach(sel => sel.addEventListener('change', () => {
    const idx = Number(sel.dataset.initPerkIdx);
    mutate(p => {
      p.content.initialPerkIds ??= [];
      p.content.initialPerkIds[idx] = sel.value;
    });
  }));

  document.querySelectorAll('[data-toggle-initial-area]').forEach(cb => cb.addEventListener('change', () => {
    const id = cb.dataset.toggleInitialArea;
    mutate(p => {
      const set = new Set(p.content.initialAreas || []);
      if (cb.checked) set.add(id); else set.delete(id);
      p.content.initialAreas = [...set];
    });
  }));

  document.querySelectorAll('[data-toggle-role-disabled-weapon]').forEach(cb => cb.addEventListener('change', () => {
    const weaponId = cb.dataset.toggleRoleDisabledWeapon;
    const ri = Number(cb.dataset.roleIndex);
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role) return;
      const list = Array.isArray(role.disabledWeaponIds) ? [...role.disabledWeaponIds] : [];
      const key = String(weaponId || '').trim().toLowerCase();
      const filtered = list.filter(x => String(x || '').trim().toLowerCase() !== key);
      if (cb.checked) filtered.push(weaponId);
      role.disabledWeaponIds = filtered;
    });
  }));

  document.querySelectorAll('[data-toggle-role-attackable-role]').forEach(cb => cb.addEventListener('change', () => {
    const targetRoleId = cb.dataset.toggleRoleAttackableRole;
    const ri = Number(cb.dataset.roleIndex);
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role) return;
      const list = Array.isArray(role.attackableRoleIds) ? [...role.attackableRoleIds] : [];
      const key = String(targetRoleId || '').trim().toLowerCase();
      const filtered = list.filter(x => String(x || '').trim().toLowerCase() !== key);
      if (cb.checked) filtered.push(targetRoleId);
      role.attackableRoleIds = filtered;
    });
  }));

  document.querySelectorAll('[data-role-quick-ov]').forEach(el => el.addEventListener('change', () => {
    const key = el.dataset.roleQuickOv;
    const ri = Number(el.dataset.roleIndex);
    const raw = el.value;
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role) return;
      role.overrides = role.overrides ? { ...role.overrides } : {};
      if (key === 'initialWeaponId') {
        if (raw === '__BASE__') {
          delete role.overrides.initialWeaponId;
          delete role.overrides.initialWeaponIds;
        } else {
          role.overrides.initialWeaponId = raw;
          role.overrides.initialWeaponIds = raw ? [raw] : [];
          role.advanced = true;
        }
      } else if (key === 'initialArmorTier') {
        if (raw === '__BASE__') {
          delete role.overrides.initialArmorTier;
        } else {
          role.overrides.initialArmorTier = Number(raw) || 0;
          role.advanced = true;
        }
      } else if (key === 'initialSkillId') {
        if (raw === '__BASE__') {
          delete role.overrides.initialSkillId;
        } else {
          role.overrides.initialSkillId = raw;
          role.advanced = true;
        }
      } else if (key === 'initialGunSlots') {
        const trimmed = raw.trim();
        if (!trimmed) {
          delete role.overrides.initialGunSlots;
        } else {
          const parts = trimmed.split(',').map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n >= 1 && n <= 36);
          role.overrides.initialGunSlots = parts;
          role.advanced = true;
        }
      }
      if (!Object.keys(role.overrides).length) {
        role.overrides = null;
      }
    });
    if (state.activeRoleId) {
      rebuildActiveProjectView();
      render();
    }
  }));

  document.querySelectorAll('[data-toggle-gun-slot]').forEach(cb => cb.addEventListener('change', () => {
    const slot = Number(cb.dataset.toggleGunSlot);
    mutate(p => {
      const set = new Set(p.content.initialGunSlots || []);
      if (cb.checked) set.add(slot); else set.delete(slot);
      p.content.initialGunSlots = [...set].sort((a, b) => a - b);
    });
  }));

  document.querySelectorAll('[data-mob-hook]').forEach(cb => cb.addEventListener('change', () => {
    const [mi, hook] = cb.dataset.mobHook.split(':');
    mutate(p => {
      const m = p.content.mobs[Number(mi)];
      const set = new Set(m.abilities || []);
      if (cb.checked) set.add(hook); else set.delete(hook);
      m.abilities = [...set];
    });
  }));

  document.querySelectorAll('[data-ai-tag]').forEach(cb => cb.addEventListener('change', () => {
    const [ni, tag] = cb.dataset.aiTag.split(':');
    mutate(p => {
      const n = p.spatial.aiGraph.nodes[Number(ni)];
      const set = new Set(n.tags || []);
      if (cb.checked) set.add(tag); else set.delete(tag);
      n.tags = [...set];
    });
  }));

  document.querySelectorAll('[data-powerup-pat]').forEach(cb => cb.addEventListener('change', () => {
    const [si, patId] = cb.dataset.powerupPat.split(':');
    mutate(p => {
      const sel = p.content.powerUpRoundPatterns[Number(si)];
      const set = new Set(sel.patternIds || []);
      if (cb.checked) set.add(patId); else set.delete(patId);
      sel.patternIds = [...set];
    });
  }));

  document.querySelectorAll('[data-custom-pat]').forEach(inp => inp.addEventListener('change', () => {
    const [si, ci] = inp.dataset.customPat.split(':').map(Number);
    mutate(p => {
      p.content.powerUpRoundPatterns[si].customPatterns[ci] = inp.value.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !Number.isNaN(n) && n > 0);
    });
  }));

  document.querySelectorAll('[data-ench-key]').forEach(inp => inp.addEventListener('change', () => {
    const path = inp.dataset.enchKey;
    const oldKey = inp.dataset.oldKey;
    const newKey = inp.value.trim().toUpperCase();
    if (!newKey) return;
    mutate(() => {
      const item = pathGet(state.project, path);
      const val = item.enchantments[oldKey] ?? 1;
      delete item.enchantments[oldKey];
      item.enchantments[newKey] = val;
    });
  }));

  document.querySelectorAll('[data-ench-val]').forEach(inp => inp.addEventListener('change', () => {
    const full = inp.dataset.enchVal;
    const idx = full.lastIndexOf('.');
    const itemPath = full.slice(0, idx);
    const key = full.slice(idx + 1);
    mutate(() => {
      const item = pathGet(state.project, itemPath);
      item.enchantments[key] = Math.max(1, Number(inp.value || 1));
    });
  }));

  const search = document.querySelector('[data-role="search"]');
  if (search) search.addEventListener('input', () => { state.query = search.value; render(); });
  const sort = document.querySelector('[data-role="sort"]');
  if (sort) sort.addEventListener('change', () => { state.sort = sort.value; render(); });
  const tierSel = document.querySelector('[data-role="ultimate-tier-select"]');
  if (tierSel) tierSel.addEventListener('change', () => {
    state.selected['content.ultimates.idx'] = tierSel.value;
    render();
  });
  const hsPrevSel = document.querySelector('[data-role="hs-preview-entity"]');
  if (hsPrevSel) hsPrevSel.addEventListener('change', () => {
    state.selected['hs.previewEntity'] = hsPrevSel.value;
    render();
  });

  const ensureMobDrop = (mob) => {
    mob.powerUpDrop ??= { chance: 0, powerUpIds: [], allowedWaves: [], minRound: 1, maxRound: 999 };
    return mob.powerUpDrop;
  };
  document.querySelectorAll('[data-mob-drop-chance]').forEach(inp => inp.addEventListener('change', () => {
    const mi = Number(inp.dataset.mobDropChance);
    mutate(p => {
      const m = p.content.mobs[mi];
      if (!m) return;
      if (inp.value === '' || Number(inp.value) <= 0) {
        if (m.powerUpDrop) m.powerUpDrop.chance = 0;
      } else {
        ensureMobDrop(m).chance = Math.max(0, Math.min(1, Number(inp.value)));
      }
    });
  }));
  document.querySelectorAll('[data-mob-drop-ids]').forEach(inp => inp.addEventListener('change', () => {
    const mi = Number(inp.dataset.mobDropIds);
    mutate(p => {
      const m = p.content.mobs[mi];
      if (!m) return;
      ensureMobDrop(m).powerUpIds = inp.value.split(',').map(s => s.trim()).filter(Boolean);
    });
  }));
  document.querySelectorAll('[data-mob-drop-waves]').forEach(inp => inp.addEventListener('change', () => {
    const mi = Number(inp.dataset.mobDropWaves);
    mutate(p => {
      const m = p.content.mobs[mi];
      if (!m) return;
      ensureMobDrop(m).allowedWaves = inp.value.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !Number.isNaN(n) && n > 0);
    });
  }));

  document.querySelectorAll('details[data-acc-key]').forEach(el => {
    el.addEventListener('toggle', () => {
      state.accordionState[el.dataset.accKey] = el.open;
    });
    const summary = el.querySelector(':scope > summary.acc-summary');
    if (summary) {
      summary.addEventListener('click', e => {
        if (e.target.closest('.acc-actions')) {
          e.preventDefault();
        }
      });
    }
  });
}

let hsDragState = null;
function redrawHsBox(box) {
  const hs = pathGet(state.project, box.dataset.hsPrefix);
  const spec = resolveHeadshotSpecForPreview(hs, box.dataset.hsOverride === '1');
  const shape = getMobPreviewShape(box.dataset.hsEntity);
  const yaw = state.selected['hs.yaw'] ?? -35;
  const pitch = state.selected['hs.pitch'] ?? 22;
  const panX = state.selected['hs.panX'] ?? 0;
  const panY = state.selected['hs.panY'] ?? 0;
  const zoom = state.selected['hs.zoom'] ?? 1;
  box.innerHTML = buildHeadshot3DSvg(spec, shape, yaw, pitch, panX, panY, zoom);
}
document.addEventListener('contextmenu', e => {
  if (e.target.closest('[data-hs-box="true"]')) e.preventDefault();
});
document.addEventListener('pointerdown', e => {
  const box = e.target.closest('[data-hs-box="true"]');
  if (!box) return;
  const isPan = e.button === 2 || e.button === 1 || e.shiftKey;
  hsDragState = {
    box,
    mode: isPan ? 'pan' : 'rotate',
    startX: e.clientX,
    startY: e.clientY,
    startYaw: state.selected['hs.yaw'] ?? -35,
    startPitch: state.selected['hs.pitch'] ?? 22,
    startPanX: state.selected['hs.panX'] ?? 0,
    startPanY: state.selected['hs.panY'] ?? 0
  };
  box.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove', e => {
  if (!hsDragState) return;
  const dx = e.clientX - hsDragState.startX;
  const dy = e.clientY - hsDragState.startY;
  if (hsDragState.mode === 'pan') {
    state.selected['hs.panX'] = Math.max(-220, Math.min(220, hsDragState.startPanX + dx));
    state.selected['hs.panY'] = Math.max(-180, Math.min(180, hsDragState.startPanY + dy));
  } else {
    state.selected['hs.yaw'] = hsDragState.startYaw - dx * 0.6;
    state.selected['hs.pitch'] = Math.max(-75, Math.min(85, hsDragState.startPitch + dy * 0.45));
  }
  redrawHsBox(hsDragState.box);
});
document.addEventListener('pointerup', () => { hsDragState = null; });
document.addEventListener('pointercancel', () => { hsDragState = null; });
document.addEventListener('wheel', e => {
  const box = e.target.closest('[data-hs-box="true"]');
  if (!box) return;
  e.preventDefault();
  const cur = state.selected['hs.zoom'] ?? 1;
  const next = Math.max(0.4, Math.min(3.0, cur * (e.deltaY < 0 ? 1.12 : 0.89)));
  state.selected['hs.zoom'] = next;
  redrawHsBox(box);
}, { passive: false });
document.addEventListener('click', e => {
  if (!e.target.closest('[data-action="reset-hs-rot"]')) return;
  state.selected['hs.yaw'] = -35;
  state.selected['hs.pitch'] = 22;
  state.selected['hs.panX'] = 0;
  state.selected['hs.panY'] = 0;
  state.selected['hs.zoom'] = 1;
  render();
});

document.addEventListener('dragenter', e => {
  e.preventDefault();
  document.querySelector('#dropZone')?.classList.add('dragging');
});
document.addEventListener('dragover', e => {
  e.preventDefault();
  document.querySelector('#dropZone')?.classList.add('dragging');
});
document.addEventListener('dragleave', e => {
  if (e.target === document.documentElement || e.target === document.body) {
    document.querySelector('#dropZone')?.classList.remove('dragging');
  }
});
document.addEventListener('drop', e => {
  e.preventDefault();
  document.querySelector('#dropZone')?.classList.remove('dragging');
  const f = e.dataTransfer?.files?.[0];
  if (f) readMapFile(f);
});

document.addEventListener('mousedown', e => {
  const restoreBtn = e.target.closest('[data-action="restore-field"], [data-action="restore-fields"], [data-action="restore-base-field"]');
  if (restoreBtn) e.preventDefault();
});

document.addEventListener('click', e => {
  const nav = e.target.closest('.nav-item[data-view]');
  if (nav) {
    state.view = nav.dataset.view;
    state.query = '';
    render();
    return;
  }
  const el = e.target.closest('[data-action]');
  if (!el) {
    if (e.target.classList.contains('modal-backdrop')) modalRoot.innerHTML = '';
    return;
  }
  const act = el.dataset.action;
  if (act === 'acc-expand-all' || act === 'acc-collapse-all') {
    const expand = act === 'acc-expand-all';
    const scope = el.dataset.scope || '';
    const selector = scope ? `details[data-acc-scope="${scope}"]` : 'details[data-acc-key]';
    app.querySelectorAll(selector).forEach(d => {
      d.open = expand;
      if (d.dataset.accKey) state.accordionState[d.dataset.accKey] = expand;
    });
    return;
  }
  if (act === 'close-modal') { modalRoot.innerHTML = ''; return; }
  if (act === 'open-map') { document.querySelector('#mapFileInput').click(); return; }
  if (act === 'open-shared') { document.querySelector('#sharedFileInput').click(); return; }
  if (act === 'open-file-modal') { openFileModal(); return; }
  if (act === 'open-transfer') { openFileModal(); return; }
  if (act === 'switch-difficulty-scope') {
    switchDifficultyScope(el.dataset.difficulty || '');
    return;
  }
  if (act === 'switch-profile-scope') {
    switchProfileScope(el.dataset.scope || '');
    return;
  }
  if (act === 'enable-scope-advanced') {
    if (!state.baseProject) return;
    pushHistory();
    if (state.activeRoleId) {
      const role = findRoleProfile(state.baseProject, state.activeRoleId);
      if (role) role.advanced = true;
    } else if (state.activeDifficultyId) {
      const prof = (state.baseProject.content.difficultyProfiles || []).find(d => d.difficultyId === state.activeDifficultyId);
      if (prof) prof.advanced = true;
    }
    rebuildActiveProjectView();
    toast('詳細上書き（アドバンスド設定）を有効にしました。', 'ok');
    render();
    return;
  }
  if (act === 'reset-role-overrides') {
    if (!state.activeRoleId || !state.baseProject) return;
    if (!window.confirm(`役職「${state.activeRoleId}」の専用変更（overrides）をすべてリセットしますか？`)) return;
    pushHistory();
    const role = findRoleProfile(state.baseProject, state.activeRoleId);
    if (role) role.overrides = null;
    rebuildActiveProjectView();
    toast(`役職「${state.activeRoleId}」の専用変更をリセットしました。`, 'ok');
    render();
    return;
  }
  if (act === 'nav-jump') {
    const targetView = el.dataset.view;
    if (targetView) {
      state.view = targetView;
      render();
    }
    return;
  }
  if (act === 'select-role') {
    state.selectedIndices.roles = Number(el.dataset.index);
    render();
    return;
  }
  if (act === 'add-role-profile') {
    mutate(p => {
      p.content.roleProfiles ??= [];
      const item = makeDefaultObject('roleProfiles');
      p.content.roleProfiles.push(item);
      state.selectedIndices.roles = p.content.roleProfiles.length - 1;
    });
    toast('新しい役職を追加しました。', 'ok');
    return;
  }
  if (act === 'dup-role-profile') {
    const ri = Number(el.dataset.index);
    mutate(p => {
      const list = p.content.roleProfiles || [];
      const src = list[ri];
      if (!src) return;
      const copy = clone(src);
      copy.roleId = nextId(`${src.roleId || 'role'}_copy`, list.map(x => x.roleId));
      copy.displayName = `${src.displayName || src.roleId || '役職'} (複製)`;
      list.splice(ri + 1, 0, copy);
      state.selectedIndices.roles = ri + 1;
    });
    toast('役職を複製しました。', 'ok');
    return;
  }
  if (act === 'del-role-profile') {
    const ri = Number(el.dataset.index);
    const target = contentArr('roleProfiles')[ri];
    if (!target) return;
    if (!window.confirm(`役職「${target.displayName || target.roleId || ri}」を削除しますか？`)) return;
    mutate(p => {
      const list = p.content.roleProfiles || [];
      const removed = list.splice(ri, 1)[0];
      if (removed && state.activeRoleId === removed.roleId) {
        state.activeRoleId = '';
      }
      state.selectedIndices.roles = Math.max(0, Math.min(ri, list.length - 1));
    });
    rebuildActiveProjectView();
    render();
    toast('役職を削除しました。', 'ok');
    return;
  }
  if (act === 'reset-role-simple-mods') {
    const ri = Number(el.dataset.index);
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role) return;
      role.modifiers = defaultRoleModifiers();
    });
    toast('ステータス補正を初期値にリセットしました。', 'ok');
    return;
  }
  if (act === 'clear-role-quick-loadout') {
    const ri = Number(el.dataset.index);
    mutate(p => {
      const role = p.content.roleProfiles?.[ri];
      if (!role || !role.overrides) return;
      const ov = { ...role.overrides };
      delete ov.initialWeaponId;
      delete ov.initialWeaponIds;
      delete ov.initialArmorTier;
      delete ov.initialSkillId;
      delete ov.initialGunSlots;
      role.overrides = Object.keys(ov).length ? ov : null;
    });
    if (state.activeRoleId) {
      rebuildActiveProjectView();
      render();
    }
    toast('初期装備・スロットの上書きをベース設定に戻しました。', 'ok');
    return;
  }
  if (act === 'clear-role-card-overrides') {
    const ri = Number(el.dataset.index);
    const role = contentArr('roleProfiles')[ri];
    if (!role) return;
    if (!window.confirm(`役職「${role.displayName || role.roleId}」の詳細上書き（overrides）をすべてリセットしますか？`)) return;
    mutate(p => {
      const target = p.content.roleProfiles?.[ri];
      if (target) target.overrides = null;
    });
    rebuildActiveProjectView();
    render();
    toast('役職の詳細上書きをリセットしました。', 'ok');
    return;
  }
  if (act === 'open-role-advanced-scope') {
    const roleId = el.dataset.role || '';
    if (!roleId || !state.baseProject) return;
    const role = findRoleProfile(state.baseProject, roleId);
    if (!role) return;
    let enabledNow = false;
    if (!role.advanced) {
      pushHistory();
      role.advanced = true;
      enabledNow = true;
    }
    state.activeRoleId = roleId;
    state.activeDifficultyId = '';
    if (state.view === 'roles') state.view = 'weapons';
    rebuildActiveProjectView();
    toast(
      enabledNow
        ? `役職「${roleId}」の詳細上書きを有効にして編集モードへ移動しました。`
        : `役職「${roleId}」の詳細編集モードへ切り替えました。`,
      'ok'
    );
    render();
    return;
  }
  if (act === 'reset-difficulty-overrides') {
    if (!state.activeDifficultyId || !state.baseProject) return;
    if (!window.confirm(`難易度「${state.activeDifficultyId}」の専用変更（overrides）をすべてリセットしてベース設定と同じ状態に戻しますか？`)) return;
    pushHistory();
    const prof = (state.baseProject.content.difficultyProfiles || []).find(d => d.difficultyId === state.activeDifficultyId);
    if (prof) prof.overrides = null;
    rebuildActiveProjectView();
    toast(`難易度「${state.activeDifficultyId}」の専用変更をリセットしました。`, 'ok');
    render();
    return;
  }
  if (act === 'paste-upload') { uploadPaste(); return; }
  if (act === 'paste-open') { openPasteLoadModal(); return; }
  if (act === 'paste-load') { loadPasteFromModal(); return; }
  if (act === 'copy-target') { const t = document.querySelector(el.dataset.target); if (t) copyTextValue(t.value ?? t.textContent ?? ''); return; }
  if (act === 'new-map') { createNewMap(); return; }
  if (act === 'restore-draft') { restoreDraft(); return; }
  if (act === 'toggle-sidebar') { document.querySelector('.sidebar')?.classList.toggle('open'); return; }
  if (act === 'undo') { undo(); return; }
  if (act === 'redo') { redo(); return; }
  if (act === 'download') { downloadProject(false); return; }
  if (act === 'download-draft') { downloadProject(true); return; }
  if (act === 'toggle-detail') { state.detailMode = !state.detailMode; render(); return; }
  if (act === 'show-help') { showHelp(); return; }
  if (act === 'show-json') { if (!state.project) return toast('先にマップを開いてください。', 'warn'); showJson(); return; }
  if (act === 'go-view') { e.preventDefault(); if (!state.project) return; state.view = el.dataset.view; state.query = ''; render(); return; }
  if (act === 'subtab') { state.subtabs[el.dataset.group] = el.dataset.tab; state.query = ''; render(); return; }
  if (act === 'select-entity') { state.selected[el.dataset.selkey] = el.dataset.val; render(); return; }
  if (act === 'select-round') { state.selectedIndices.rounds = Number(el.dataset.index); render(); return; }

  if (!state.project) return;

  if (act === 'add-arr') {
    const root = el.dataset.root, key = el.dataset.key;
    const obj = makeDefaultObject(key);
    mutate(p => {
      const container = (root === 'content' ? p.content : p.spatial);
      container[key] ??= [];
      container[key].push(obj);
    });
    const idKey = ['areas', 'doors', 'windows', 'mobSpawns', 'shops', 'powerSwitches', 'teamMachines', 'ultimateMachines', 'luckyChests', 'leaderboardHolograms', 'scriptedInteractions', 'roundTerrainEvents', 'terrainTemplates', 'mobs', 'weapons', 'perks', 'skills', 'powerUps', 'armorTiers', 'effectPresets', 'terrainEffectPresets'].find(x => x === key);
    if (idKey) {
      const fieldMap = { areas: 'areaId', doors: 'doorId', windows: 'windowId', mobSpawns: 'spawnId', shops: 'shopId', powerSwitches: 'switchId', teamMachines: 'machineId', ultimateMachines: 'machineId', luckyChests: 'chestId', leaderboardHolograms: 'hologramId', scriptedInteractions: 'interactionId', roundTerrainEvents: 'eventId', terrainTemplates: 'templateId', mobs: 'mobId', weapons: 'weaponId', perks: 'perkId', skills: 'skillId', powerUps: 'powerUpId', armorTiers: 'tier', effectPresets: 'presetId', terrainEffectPresets: 'presetId' };
      state.selected[`${root}.${key}`] = obj[fieldMap[key]];
      render();
    }
    return;
  }
  if (act === 'del-arr') {
    const root = el.dataset.root, key = el.dataset.key, idx = Number(el.dataset.index);
    mutate(p => { (root === 'content' ? p.content : p.spatial)[key].splice(idx, 1); });
    return;
  }
  if (act === 'move-arr') {
    e.stopPropagation();
    const root = el.dataset.root, key = el.dataset.key, idx = Number(el.dataset.index), dir = Number(el.dataset.dir);
    const list = (root === 'content' ? state.project.content : state.project.spatial)[key];
    const next = idx + dir;
    if (next < 0 || next >= list.length) return;
    mutate(p => {
      const arrRef = (root === 'content' ? p.content : p.spatial)[key];
      const [item] = arrRef.splice(idx, 1);
      arrRef.splice(next, 0, item);
      if (key === 'rounds') state.selectedIndices.rounds = next;
      if (key === 'roleProfiles') state.selectedIndices.roles = next;
    });
    return;
  }
  if (act === 'dup-arr') {
    const root = el.dataset.root, key = el.dataset.key, idKey = el.dataset.idkey, idx = Number(el.dataset.index);
    mutate(p => {
      const list = (root === 'content' ? p.content : p.spatial)[key];
      const copy = clone(list[idx]);
      if (idKey === 'tier') copy.tier = list.reduce((m, t) => Math.max(m, t.tier || 0), 0) + 1;
      else if (idKey) copy[idKey] = nextId(String(copy[idKey] || key), list.map(x => x[idKey]));
      list.splice(idx + 1, 0, copy);
      state.selected[`${root}.${key}`] = copy[idKey];
    });
    return;
  }
  if (act === 'add-nested-arr') {
    const path = el.dataset.path, kind = el.dataset.kind, defaultTarget = el.dataset.defaultTarget;
    mutate(() => {
      let arrRef = pathGet(state.project, path);
      if (!Array.isArray(arrRef)) { pathSet(state.project, path, []); arrRef = pathGet(state.project, path); }
      const obj = makeDefaultObject(kind);
      if (defaultTarget && obj && typeof obj === 'object') obj.target = defaultTarget;
      arrRef.push(obj);
    });
    return;
  }
  if (act === 'del-nested-arr') {
    mutate(() => { pathGet(state.project, el.dataset.path).splice(Number(el.dataset.index), 1); });
    return;
  }
  if (act === 'toggle-weapon-module') {
    const target = pathGet(state.project, el.dataset.path);
    if (!target) return;
    const mod = el.dataset.module;
    const enable = el.dataset.enable === 'true';
    const isUltimate = el.dataset.ultimate === 'true';
    mutate(() => {
      const defaults = enable ? {
        shotgun: { pelletCount: 6, spreadDegrees: 15 },
        centerSpread: { centerYawSpread: 4, centerPitchSpread: 4, sneakSpreadMultiplier: 0.4 },
        burst: { burstCount: 3, burstIntervalTicks: 2 },
        sweep: { sweepRadius: 2.5, sweepMaxTargets: 3, sweepDamageMultiplier: 0.75 },
        block: { blockEnabled: true, blockDamageFactor: 0.5 },
        chain: { chainTargets: 3, chainRadius: 5, chainDamageMultiplier: 0.8 },
        explosion: { explosionRadius: 3, explosionDamage: 0 },
        special: { specialRadius: 4, specialMaxTargets: 5, specialCooldownTicks: 100, specialKnockback: 2 },
        fire: { fireTicks: 80 },
        typeEffective: { targetMultiplier: 1.5 },
        recoil: { recoilYaw: 0, recoilPitch: 2.5, recoilYawSpread: 3, recoilPitchSpread: 1 },
        recoilPush: { recoilPushForward: -0.6, recoilPushRight: 0, recoilPushUp: 0.25 },
        fireEffects: { fireEffects: [defaultSkillEffectConfig()], fireEffectPresetIds: [] },
        onHitEffects: { onHitEffects: [defaultSkillEffectConfig('HIT_TARGET')], onHitEffectPresetIds: [] },
        attackEffects: { attackEffects: [defaultSkillEffectConfig('HIT_TARGET')], attackEffectPresetIds: [] },
        terrainTriggers: { terrainTriggers: [makeDefaultObject('weaponTerrainTrigger')] }
      } : isUltimate ? {
        shotgun: { pelletCount: -1, spreadDegrees: -1 },
        centerSpread: { centerYawSpread: -1, centerPitchSpread: -1, sneakSpreadMultiplier: -1 },
        burst: { burstCount: -1, burstIntervalTicks: -1 },
        chain: { chainTargets: -1, chainRadius: -1, chainDamageMultiplier: -1, chainDamage: -2, chainKnockback: -2, chainGold: null },
        explosion: { explosionRadius: -1, explosionDamage: -1 },
        special: { specialRadius: -1, specialMaxTargets: -1, specialCooldownTicks: -1, specialKnockback: -1 },
        fire: { fireTicks: -1 },
        typeEffective: { targetMobIds: [], targetMultiplier: -1 },
        recoil: { recoilYaw: null, recoilPitch: null, recoilYawSpread: -1, recoilPitchSpread: -1 },
        recoilPush: { recoilPushForward: null, recoilPushRight: null, recoilPushUp: null },
        fireEffects: { fireEffects: null, fireEffectPresetIds: null },
        onHitEffects: { onHitEffects: null, onHitEffectPresetIds: null }
      } : {
        shotgun: { pelletCount: 1, spreadDegrees: 0 },
        centerSpread: { centerYawSpread: 0, centerPitchSpread: 0, sneakSpreadMultiplier: 1 },
        burst: { burstCount: 1 },
        sweep: { sweepRadius: 0, sweepMaxTargets: 0 },
        block: { blockEnabled: false },
        chain: { chainTargets: 0, chainRadius: 0 },
        explosion: { explosionRadius: 0, explosionDamage: 0 },
        special: { specialRadius: 0, specialMaxTargets: 0 },
        fire: { fireTicks: 0 },
        typeEffective: { targetMobIds: [], targetMultiplier: 1 },
        recoil: { recoilYaw: 0, recoilPitch: 0, recoilYawSpread: 0, recoilPitchSpread: 0 },
        recoilPush: { recoilPushForward: 0, recoilPushRight: 0, recoilPushUp: 0 },
        fireEffects: { fireEffects: [], fireEffectPresetIds: [] },
        onHitEffects: { onHitEffects: [], onHitEffectPresetIds: [] },
        attackEffects: { attackEffects: [], attackEffectPresetIds: [] },
        terrainTriggers: { terrainTriggers: [] }
      };
      Object.assign(target, defaults[mod] || {});
    });
    return;
  }
  if (act === 'select-ultimate-weapon') {
    state.selected['content.ultimates.weapon'] = el.dataset.weaponId ?? '';
    delete state.selected['content.ultimates.idx'];
    render();
    return;
  }
  if (act === 'restore-base-field') {
    const path = el.dataset.path;
    const raw = el.dataset.value;
    if (!path || raw === undefined) return;
    if (raw === '__UNDEFINED__') {
      mutate(() => pathDelete(state.project, path));
      return;
    }
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return; }
    mutate(() => pathSet(state.project, path, clone(parsed)));
    return;
  }
  if (act === 'restore-field') {
    const path = el.dataset.path;
    const raw = el.dataset.value;
    if (!path || raw === undefined) return;
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return; }
    mutate(() => pathSet(state.project, path, clone(parsed)));
    return;
  }
  if (act === 'restore-fields') {
    const target = pathGet(state.project, el.dataset.path);
    if (!target || !el.dataset.values) return;
    let patch;
    try { patch = JSON.parse(el.dataset.values); } catch { return; }
    mutate(() => {
      Object.entries(patch).forEach(([k, v]) => {
        target[k] = clone(v);
      });
    });
    return;
  }
  if (act === 'add-ultimate-tier') {
    const weaponId = el.dataset.weaponId || state.selected['content.ultimates.weapon'] || allWeapons()[0]?.weaponId || 'pistol';
    if (!weaponId) return;
    const baseWeapon = allWeapons().find(w => w.weaponId === weaponId);
    mutate(p => {
      p.content.ultimates ??= [];
      const existing = p.content.ultimates.filter(u => u && u.weaponId === weaponId).sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0));
      const nextLevel = existing.length ? Math.max(...existing.map(u => Number(u.level) || 0)) + 1 : 1;
      let obj;
      if (existing.length) {
        obj = clone(existing[existing.length - 1]);
        obj.weaponId = weaponId;
        obj.level = nextLevel;
      } else {
        obj = makeDefaultObject('ultimates');
        obj.weaponId = weaponId;
        obj.level = 1;
        if (baseWeapon) {
          const baseMode = (baseWeapon.fireMode || 'SINGLE').toUpperCase();
          const copyKeys = [
            'fireMode', 'deliveryMode', 'magazineSize', 'reserveAmmo', 'infiniteAmmo', 'damage',
            'fireCooldownTicks', 'reloadTicks', 'range', 'pierceCount', 'knockback',
            'goldPerHit', 'headshotGold', 'headshotDamageMultiplier', 'headshotKnockbackMultiplier',
            'autoReloadOnEmpty', 'headshotArmorPierce', 'canHitPlayersDisguisedAsZombies', 'particle', 'particleColor', 'particleSize', 'sound', 'soundVolume', 'soundPitch'
          ];
          copyKeys.forEach(k => {
            if (baseWeapon[k] !== undefined) obj[k] = baseWeapon[k];
          });
          const modActive = {
            projectile: baseMode === 'PROJECTILE_EXPLOSIVE' || baseMode === 'PROJECTILE_EFFECT' || !!baseWeapon.projectileVisualMaterial || (baseWeapon.projectileSpeed != null && baseWeapon.projectileSpeed !== 1.5),
            shotgun: (baseWeapon.pelletCount || 1) > 1 || (baseWeapon.spreadDegrees || 0) > 0 || baseMode === 'SHOTGUN',
            centerSpread: (baseWeapon.centerYawSpread || 0) > 0 || (baseWeapon.centerPitchSpread || 0) > 0,
            burst: (baseWeapon.burstCount || 1) > 1 || baseMode === 'BURST',
            chain: (baseWeapon.chainTargets || 0) > 0 || (baseWeapon.chainRadius || 0) > 0 || baseMode === 'CHAIN',
            explosion: (baseWeapon.explosionRadius || 0) > 0 || baseMode === 'PROJECTILE_EXPLOSIVE',
            special: (baseWeapon.specialRadius || 0) > 0 || baseMode === 'SPECIAL',
            fire: (baseWeapon.fireTicks || 0) > 0 || baseMode === 'FIRE',
            typeEffective: (baseWeapon.targetMobIds || []).length > 0 || (baseWeapon.targetMultiplier != null && baseWeapon.targetMultiplier !== 1) || baseMode === 'TYPE_EFFECTIVE',
            recoil: (baseWeapon.recoilYaw || 0) !== 0 || (baseWeapon.recoilPitch || 0) !== 0 || (baseWeapon.recoilYawSpread || 0) > 0 || (baseWeapon.recoilPitchSpread || 0) > 0,
            recoilPush: (baseWeapon.recoilPushForward || 0) !== 0 || (baseWeapon.recoilPushRight || 0) !== 0 || (baseWeapon.recoilPushUp || 0) !== 0
          };
          const modKeys = {
            projectile: ['projectileVisualMaterial', 'projectileSpeed'],
            shotgun: ['pelletCount', 'spreadDegrees'],
            centerSpread: ['centerYawSpread', 'centerPitchSpread', 'sneakSpreadMultiplier'],
            burst: ['burstCount', 'burstIntervalTicks'],
            chain: ['chainTargets', 'chainRadius', 'chainDamageMultiplier', 'chainDamage', 'chainKnockback', 'chainGold'],
            explosion: ['explosionRadius', 'explosionDamage'],
            special: ['specialRadius', 'specialMaxTargets', 'specialCooldownTicks', 'specialKnockback'],
            fire: ['fireTicks'],
            typeEffective: ['targetMultiplier'],
            recoil: ['recoilYaw', 'recoilPitch', 'recoilYawSpread', 'recoilPitchSpread'],
            recoilPush: ['recoilPushForward', 'recoilPushRight', 'recoilPushUp']
          };
          Object.entries(modKeys).forEach(([m, keys]) => {
            if (!modActive[m]) return;
            keys.forEach(k => {
              if (baseWeapon[k] !== undefined) obj[k] = baseWeapon[k];
            });
          });
          if (modActive.typeEffective) obj.targetMobIds = clone(baseWeapon.targetMobIds || []);
          obj.lore = clone(baseWeapon.lore || []);
          obj.fireEffects = null;
          obj.fireEffectPresetIds = null;
          obj.onHitEffects = null;
          obj.onHitEffectPresetIds = null;
          obj.itemAttributes = clone(baseWeapon.itemAttributes || []);
          obj.heldPotionEffects = clone(baseWeapon.heldPotionEffects || []);
          obj.effectCues = clone(baseWeapon.effectCues || []);
          obj.displayName = `&6Ultimate ${(baseWeapon.displayName || weaponId).replace(/^(&[0-9a-fk-or])+/i, '')}`;
        }
      }
      p.content.ultimates.push(obj);
      state.selected['content.ultimates.weapon'] = weaponId;
      state.selected['content.ultimates.idx'] = String(p.content.ultimates.length - 1);
    });
    return;
  }
  if (act === 'dup-ultimate-tier') {
    const idx = Number(el.dataset.index);
    mutate(p => {
      const src = p.content.ultimates[idx];
      if (!src) return;
      const copy = clone(src);
      const maxLv = p.content.ultimates.filter(u => u && (u.weaponId || '') === (src.weaponId || '')).reduce((m, u) => Math.max(m, Number(u.level) || 0), 0);
      copy.level = maxLv + 1;
      p.content.ultimates.splice(idx + 1, 0, copy);
      state.selected['content.ultimates.weapon'] = copy.weaponId || '';
      state.selected['content.ultimates.idx'] = String(idx + 1);
    });
    return;
  }
  if (act === 'del-ultimate-tier') {
    const idx = Number(el.dataset.index);
    mutate(p => {
      const removed = p.content.ultimates.splice(idx, 1)[0];
      if (removed) {
        const wid = removed.weaponId || '';
        const nextIdx = p.content.ultimates.findIndex(u => u && (u.weaponId || '') === wid);
        if (nextIdx >= 0) {
          state.selected['content.ultimates.idx'] = String(nextIdx);
        } else {
          delete state.selected['content.ultimates.idx'];
        }
      }
    });
    return;
  }
  if (act === 'toggle-melee') {
    mutate(p => { p.content.meleeWeapon = p.content.meleeWeapon ? null : createEmptyProject().content.meleeWeapon; });
    return;
  }
  if (act === 'nav-to-melee') {
    state.view = 'weapons';
    state.subtabs.weapons = 'melee';
    render();
    return;
  }
  if (act === 'add-init-weapon') {
    mutate(p => {
      if (!p.content.initialWeaponIds || !p.content.initialWeaponIds.length) {
        p.content.initialWeaponIds = p.content.initialWeaponId ? [p.content.initialWeaponId] : [];
      }
      const nextWeapon = allWeapons()[0]?.weaponId || 'pistol';
      p.content.initialWeaponIds.push(nextWeapon);
      p.content.initialWeaponId = p.content.initialWeaponIds[0] || '';
    });
    return;
  }
  if (act === 'del-init-weapon') {
    const idx = Number(el.dataset.index);
    mutate(p => {
      if (!p.content.initialWeaponIds || !p.content.initialWeaponIds.length) {
        p.content.initialWeaponIds = p.content.initialWeaponId ? [p.content.initialWeaponId] : [];
      }
      p.content.initialWeaponIds.splice(idx, 1);
      p.content.initialWeaponId = p.content.initialWeaponIds[0] || '';
    });
    return;
  }
  if (act === 'add-init-perk') {
    mutate(p => {
      p.content.initialPerkIds ??= [];
      p.content.initialPerkIds.push(allPerks()[0]?.perkId || '');
    });
    return;
  }
  if (act === 'del-init-perk') {
    const idx = Number(el.dataset.index);
    mutate(p => {
      p.content.initialPerkIds ??= [];
      p.content.initialPerkIds.splice(idx, 1);
    });
    return;
  }
  if (act === 'toggle-init-armor-pieces') {
    mutate(p => {
      p.content.initialArmorPieces = p.content.initialArmorPieces
        ? null
        : { helmet: '', chestplate: '', leggings: '', boots: '' };
    });
    return;
  }
  if (act === 'add-round') {
    mutate(p => {
      const maxNum = p.content.rounds.reduce((m, r) => Math.max(m, r.roundNumber || 0), 0);
      p.content.rounds.push({ roundNumber: maxNum + 1, waves: [{ spawnAtTick: 40, entries: [{ mobId: allMobs()[0]?.mobId || 'normal_zombie', count: 5, fixedSpawn: null }] }] });
      state.selectedIndices.rounds = p.content.rounds.length - 1;
    });
    return;
  }
  if (act === 'dup-round') {
    const idx = Number(el.dataset.index);
    mutate(p => {
      const copy = clone(p.content.rounds[idx]);
      copy.roundNumber = p.content.rounds.reduce((m, r) => Math.max(m, r.roundNumber || 0), 0) + 1;
      p.content.rounds.splice(idx + 1, 0, copy);
      state.selectedIndices.rounds = idx + 1;
    });
    return;
  }
  if (act === 'add-wave') {
    mutate(p => { p.content.rounds[Number(el.dataset.r)].waves.push({ spawnAtTick: 40, entries: [] }); });
    return;
  }
  if (act === 'del-wave') {
    mutate(p => { p.content.rounds[Number(el.dataset.r)].waves.splice(Number(el.dataset.w), 1); });
    return;
  }
  if (act === 'add-entry') {
    mutate(p => { p.content.rounds[Number(el.dataset.r)].waves[Number(el.dataset.w)].entries.push({ mobId: allMobs()[0]?.mobId || 'normal_zombie', count: 5, fixedSpawn: null }); });
    return;
  }
  if (act === 'del-entry') {
    mutate(p => { p.content.rounds[Number(el.dataset.r)].waves[Number(el.dataset.w)].entries.splice(Number(el.dataset.e), 1); });
    return;
  }
  if (act === 'toggle-effect-condition') {
    const condPath = el.dataset.path;
    const rootType = el.dataset.type || 'HEALTH';
    mutate(() => {
      const cur = pathGet(state.project, condPath);
      pathSet(state.project, condPath, cur ? null : defaultConditionNode(rootType));
    });
    return;
  }
  if (act === 'add-cond-child') {
    const arrPath = el.dataset.path;
    const nodeType = el.dataset.type || 'HEALTH';
    mutate(() => {
      let arr = pathGet(state.project, arrPath);
      if (!Array.isArray(arr)) {
        arr = [];
        pathSet(state.project, arrPath, arr);
      }
      arr.push(defaultConditionNode(nodeType));
    });
    return;
  }
  if (act === 'del-cond-child') {
    const arrPath = el.dataset.path;
    const idx = Number(el.dataset.index);
    mutate(() => {
      const arr = pathGet(state.project, arrPath);
      if (Array.isArray(arr)) arr.splice(idx, 1);
    });
    return;
  }
  if (act === 'toggle-node-modifier') {
    const nodePath = el.dataset.path;
    mutate(() => {
      const node = pathGet(state.project, nodePath);
      if (!node) return;
      if (hasNodeOverrides(node)) {
        node.amountMultiplier = null;
        node.amountBonus = null;
        node.durationMultiplier = null;
        node.rangeBonus = null;
      } else {
        node.amountMultiplier = 1.0;
        node.amountBonus = 0;
        node.durationMultiplier = 1.0;
        node.rangeBonus = 0;
      }
    });
    return;
  }
  if (act === 'toggle-fixed-spawn') {
    const r = Number(el.dataset.r), w = Number(el.dataset.w), ei = Number(el.dataset.e);
    mutate(p => {
      const entry = p.content.rounds[r].waves[w].entries[ei];
      entry.fixedSpawn = entry.fixedSpawn ? null : { areaId: p.spatial.areas[0]?.areaId || '', locations: [defaultLocation()] };
    });
    return;
  }
  if (act === 'add-fixed-loc') {
    mutate(p => { p.content.rounds[Number(el.dataset.r)].waves[Number(el.dataset.w)].entries[Number(el.dataset.e)].fixedSpawn.locations.push(defaultLocation()); });
    return;
  }
  if (act === 'del-fixed-loc') {
    mutate(p => { p.content.rounds[Number(el.dataset.r)].waves[Number(el.dataset.w)].entries[Number(el.dataset.e)].fixedSpawn.locations.splice(Number(el.dataset.l), 1); });
    return;
  }
  if (act === 'init-mob-item') {
    mutate(() => pathSet(state.project, el.dataset.path, { material: 'DIAMOND_SWORD', displayName: '', leatherColor: '', customModelData: null, unbreakable: true, glint: false, enchantments: {}, headTexture: '' }));
    return;
  }
  if (act === 'clear-mob-item') {
    const full = el.dataset.path;
    const idx = full.lastIndexOf('.');
    mutate(() => { delete pathGet(state.project, full.slice(0, idx))[full.slice(idx + 1)]; });
    return;
  }
  if (act === 'clear-mob-mainhand') {
    const mi = Number(el.dataset.mob);
    mutate(p => {
      const mob = p.content.mobs[mi];
      if (!mob) return;
      mob.gunAttack = null;
      if (mob.equipmentItems && mob.equipmentItems.mainhand) {
        delete mob.equipmentItems.mainhand;
      }
    });
    return;
  }
  if (act === 'add-mob-ench') {
    mutate(() => { const item = pathGet(state.project, el.dataset.path); item.enchantments ??= {}; item.enchantments['SHARPNESS'] = 1; });
    return;
  }
  if (act === 'del-mob-ench') {
    mutate(() => { delete pathGet(state.project, el.dataset.path).enchantments[el.dataset.key]; });
    return;
  }
  if (act === 'toggle-mob-sub') {
    const mi = Number(el.dataset.mob), f = el.dataset.field;
    const defs = {
      explosion: { trigger: 'DEATH', radius: 3, damage: 6, cooldownTicks: 0, sound: '', particle: '', particleColor: '', particleSize: 1.0 },
      beam: { cooldownTicks: 20, distance: 32, damage: 4, targetMode: 'NEAREST', requireLineOfSight: true, sound: '', particle: '', particleColor: '', particleSize: 1.0 },
      gunAttack: defaultMobGunAttack(),
      fire: { trigger: 'ATTACK', durationTicks: 40, cooldownTicks: 20, damage: 0, sound: '', particle: '', particleColor: '', particleSize: 1.0 },
      deathSummon: { mobId: allMobs()[0]?.mobId || 'normal_zombie', count: 2, locationMode: 'SELF', sound: '', particle: '', particleColor: '', particleSize: 1.0 },
      headshot: { enabled: null, mode: '', upwardAimAlwaysHeadshot: null, upwardAimMinDirectionY: null, minRelativeY: null, eyeHeightTolerance: null, anchor: '', offsetForward: null, offsetUp: null, offsetRight: null, radius: null, maxFacingAngleDegrees: null, facingAngleOffsetDegrees: null },
      powerUpDrop: { chance: 0.15, powerUpIds: [], allowedWaves: [], minRound: 1, maxRound: 999 }
    };
    mutate(p => { p.content.mobs[mi][f] = p.content.mobs[mi][f] ? null : defs[f]; });
    return;
  }
  if (act === 'add-mob-ability' || act === 'add-mob-ability-preset') {
    const baseAbility = (overrides = {}) => ({
      type: 'EXPLOSION', trigger: 'DEATH', radius: 3, damage: 6, durationTicks: 0, amplifier: 0,
      cooldownTicks: 0, cooldownRandomTicks: 0, chance: 1.0, persistAfterDeath: true,
      count: 1, amount: 0, maxValue: 0, distance: 16, projectileType: 'SMALL_FIREBALL',
      projectileSpeed: 1, burstCount: 1, burstIntervalTicks: 2, setFire: false, targetMode: 'NEAREST',
      requireLineOfSight: true, mobId: allMobs()[0]?.mobId || '', weaponId: '', spreadDegrees: -1,
      knockback: -1, pelletCount: -1, fireTicks: -1, explosionRadius: -1, explosionDamage: -1,
      soundVolume: -1, soundPitch: -1, onHitPotionEffects: [], effect: '', sound: '', particle: '',
      particleColor: '', particleSize: 1.0, effectCues: [],
      ...overrides
    });
    const presets = {
      DAMAGE_AREA: { type: 'DAMAGE_AREA', trigger: 'TICK', radius: 4, damage: 4, cooldownTicks: 60 },
      POTION_EFFECT: { type: 'POTION_EFFECT', trigger: 'ATTACK', targetMode: 'ATTACK_TARGET', effect: 'SLOWNESS', durationTicks: 60, amplifier: 0 },
      PROJECTILE_BURST: { type: 'PROJECTILE_BURST', trigger: 'TICK', damage: 4, projectileType: 'SMALL_FIREBALL', projectileSpeed: 1, burstCount: 3, burstIntervalTicks: 4, cooldownTicks: 80 },
      TELEPORT_TO_TARGET: { type: 'TELEPORT_TO_TARGET', trigger: 'TICK', distance: 16, cooldownTicks: 100 },
      ACCELERATE: { type: 'ACCELERATE', trigger: 'DAMAGE', amount: 0.02, maxValue: 0.4 },
      DISGUISE_PLAYERS_AS_ZOMBIE: { type: 'DISGUISE_PLAYERS_AS_ZOMBIE', trigger: 'TICK', targetMode: 'ALL', radius: 8, durationTicks: 100, cooldownTicks: 40, persistAfterDeath: true },
      SUMMON_DECOYS: { type: 'SUMMON_DECOYS', trigger: 'TICK', mobId: '', radius: 4, count: 3, durationTicks: 200, cooldownTicks: 160, particle: 'CLOUD' },
      SPAWN_MOBS_TICK: { type: 'SPAWN_MOBS', trigger: 'TICK', count: 1, cooldownTicks: 200 },
      SPAWN_AT_TARGET: { type: 'SPAWN_AT_TARGET', trigger: 'PROJECTILE_HIT', count: 1 }
    };
    const overrides = act === 'add-mob-ability-preset' ? (presets[el.dataset.preset] || {}) : {};
    mutate(p => { p.content.mobs[Number(el.dataset.mob)].abilityConfigs.push(baseAbility(overrides)); });
    return;
  }
  if (act === 'del-mob-ability') {
    mutate(p => { p.content.mobs[Number(el.dataset.mob)].abilityConfigs.splice(Number(el.dataset.ab), 1); });
    return;
  }
  if (act === 'add-mob-modifier') {
    mutate(p => { p.content.mobs[Number(el.dataset.mob)].roundModifiers.push({ minRound: 1, maxRound: 99, minWave: 0, maxWave: 99, healthMultiplier: 1.5, movementSpeed: null, attackDamage: null, equipment: {}, armor: {}, equipmentItems: {}, armorItems: {}, addAbilities: [] }); });
    return;
  }
  if (act === 'del-mob-modifier') {
    mutate(p => { p.content.mobs[Number(el.dataset.mob)].roundModifiers.splice(Number(el.dataset.mod), 1); });
    return;
  }
  if (act === 'add-mod-ability') {
    mutate(p => { p.content.mobs[Number(el.dataset.mob)].roundModifiers[Number(el.dataset.mod)].addAbilities.push({ type: 'ACCELERATE', trigger: 'DAMAGE', radius: 0, damage: 0, durationTicks: 0, amplifier: 0, cooldownTicks: 0, cooldownRandomTicks: 0, chance: 1.0, persistAfterDeath: true, count: 0, amount: 0.02, maxValue: 0.4, distance: 0, projectileType: 'SMALL_FIREBALL', projectileSpeed: 1, burstCount: 1, burstIntervalTicks: 2, setFire: false, targetMode: 'NEAREST', requireLineOfSight: true, mobId: '', weaponId: '', spreadDegrees: -1, knockback: -1, pelletCount: -1, fireTicks: -1, explosionRadius: -1, explosionDamage: -1, soundVolume: -1, soundPitch: -1, onHitPotionEffects: [], effect: '', sound: '', particle: '', particleColor: '', particleSize: 1.0, effectCues: [] }); });
    return;
  }
  if (act === 'del-mod-ability') {
    mutate(p => { p.content.mobs[Number(el.dataset.mob)].roundModifiers[Number(el.dataset.mod)].addAbilities.splice(Number(el.dataset.ab), 1); });
    return;
  }
  if (act === 'add-custom-pat') {
    mutate(p => { p.content.powerUpRoundPatterns[Number(el.dataset.sel)].customPatterns.push([2, 5]); });
    return;
  }
  if (act === 'del-custom-pat') {
    mutate(p => { p.content.powerUpRoundPatterns[Number(el.dataset.sel)].customPatterns.splice(Number(el.dataset.idx), 1); });
    return;
  }
  if (act === 'toggle-spatial-opt') {
    const k = el.dataset.key;
    mutate(p => {
      if (k === 'bounds') p.spatial.bounds = p.spatial.bounds ? null : makeDefaultObject('bounds');
      else p.spatial[k] = p.spatial[k] ? null : defaultLocation();
    });
    return;
  }
  if (act === 'toggle-door-holo') {
    const di = Number(el.dataset.door), side = el.dataset.side;
    mutate(p => { p.spatial.doors[di][side] = p.spatial.doors[di][side] ? null : defaultLocation(); });
    return;
  }
  if (act === 'del-ai-node') {
    const idx = Number(el.dataset.index);
    mutate(p => {
      const node = p.spatial.aiGraph.nodes[idx];
      p.spatial.aiGraph.nodes.splice(idx, 1);
      if (node) {
        p.spatial.aiGraph.edges = p.spatial.aiGraph.edges.filter(ed => ed.from !== node.id && ed.to !== node.id);
        p.spatial.aiGraph.windowExitBindings = p.spatial.aiGraph.windowExitBindings.filter(b => b.nodeId !== node.id);
      }
    });
    return;
  }
  if (act === 'import-shared') {
    const key = el.dataset.key, idKey = el.dataset.idkey, si = Number(el.dataset.index);
    const sharedItem = clone((state.shared[key] || [])[si]);
    if (!sharedItem) return;
    const isSpatial = key === 'luckyChests';
    mutate(p => {
      const targetList = isSpatial ? p.spatial[key] : p.content[key];
      if (key === 'mobs' && !isSpatial) promoteLegacyMobFields(sharedItem);
      const existing = key === 'ultimates'
        ? targetList.findIndex(x => String(x[idKey]) === String(sharedItem[idKey]) && Number(x.level) === Number(sharedItem.level))
        : targetList.findIndex(x => String(x[idKey]) === String(sharedItem[idKey]));
      const targetIdx = existing >= 0 ? existing : targetList.length;
      if (existing >= 0) targetList[existing] = sharedItem; else targetList.push(sharedItem);
      if (key === 'ultimates') {
        state.selected['content.ultimates.weapon'] = sharedItem.weaponId || '';
        state.selected['content.ultimates.idx'] = String(targetIdx);
      } else {
        state.selected[`${isSpatial ? 'spatial' : 'content'}.${key}`] = sharedItem[idKey];
      }
    });
    toast(`共有定義「${sharedItem[idKey]}」をマップに取り込みました。`, 'ok');
    return;
  }
  if (act === 'import-shared-roundset') {
    const setId = el.dataset.id;
    const rs = (state.shared.roundSets || []).find(x => x.roundSetId === setId);
    if (!rs) return;
    mutate(p => {
      p.content.rounds = clone(rs.rounds || []);
      p.content.maxRounds = p.content.rounds.reduce((m, r) => Math.max(m, r.roundNumber || 0), p.content.maxRounds || 1);
      p.content.roundSetId = '';
      state.selectedIndices.rounds = 0;
    });
    toast(`共有ラウンドセット「${setId}」を取り込みました。`, 'ok');
    return;
  }
});

// ---------------------------------------------------------------------------
// File Open / Export / Keyboard Shortcuts / Bridge Auto-Load
// ---------------------------------------------------------------------------
document.querySelector('#mapFileInput').addEventListener('change', e => {
  if (e.target.files[0]) readMapFile(e.target.files[0]);
  e.target.value = '';
});

document.querySelector('#sharedFileInput').addEventListener('change', e => {
  Array.from(e.target.files || []).forEach(readSharedFile);
  e.target.value = '';
});

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); downloadProject(false); }
  if (e.key === 'Escape') modalRoot.innerHTML = '';
});

window.addEventListener('beforeunload', e => {
  if (isDirty()) { e.preventDefault(); e.returnValue = ''; }
});

function readMapFile(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(r.result);
      loadProject(parsed, file.name);
    } catch (err) {
      toast(`読み込み失敗: ${err.message}`, 'error');
    }
  };
  r.readAsText(file, 'UTF-8');
}

function readSharedFile(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const json = JSON.parse(r.result);
      mergeSharedCatalog(json);
      toast(`共有定義 ${file.name} を読み込みました。`, 'ok');
      render();
      if (modalRoot.querySelector('.modal-header h3')?.textContent === 'ファイル') openFileModal();
    } catch (err) {
      toast(`共有定義の読み込みに失敗しました: ${err.message}`, 'error');
    }
  };
  r.readAsText(file, 'UTF-8');
}

function createNewMap() {
  if (state.project && isDirty() && !confirm('未保存の変更があります。新規作成しますか？')) return;
  const id = prompt('新しいマップID (半角英数字・_・-)', 'new_map');
  if (id === null) return;
  const cleanId = id.trim().replace(/[^A-Za-z0-9_-]/g, '_') || 'new_map';
  loadProject(createEmptyProject(cleanId, cleanId, 'world'), `${cleanId}.json`);
}

function restoreDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null');
    if (saved?.project) {
      if (saved.shared) mergeSharedCatalog(saved.shared);
      loadProject(saved.project, saved.filename || 'draft.json');
      toast('自動下書きを復元しました。', 'ok');
    }
  } catch (err) {
    toast('下書きを復元できませんでした。', 'error');
  }
}

function loadProject(raw, filename) {
  const normalized = normalizeProjectInput(raw);
  state.baseProject = normalized;
  state.activeDifficultyId = '';
  state.activeRoleId = '';
  state.project = normalized;
  state.original = clone(normalized);
  state.filename = filename || `${normalized.mapId}.json`;
  state.history = [];
  state.future = [];
  state.selected = {};
  state.selectedIndices = { rounds: 0 };
  state.view = 'overview';
  modalRoot.innerHTML = '';
  toast(`${state.filename} を読み込みました。`, 'ok');
  render();
}

function downloadProject(draft) {
  const base = canonicalProject();
  if (!base) return toast('先にマップを開いてください。', 'warn');
  if (!draft && state.lastIssues.errors.length) {
    state.view = 'review';
    render();
    return toast('エラーが残っているため完成版は書き出せません。レビュー画面で確認してください。', 'error');
  }
  const canonical = clone(base);
  delete canonical.shared;
  const blob = new Blob([JSON.stringify(canonical, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${base.mapId || 'map'}${draft ? '_draft' : ''}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  state.original = clone(base);
  toast(draft ? '下書きJSONを保存しました。' : '完成版JSONを書き出しました。', 'ok');
  render();
}

function showJson() {
  const base = canonicalProject();
  if (!base) return;
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal">
    <div class="modal-header"><h3>生成される MapProjectConfig JSON</h3><button class="modal-close" data-action="close-modal">×</button></div>
    <div class="modal-body"><pre class="json-preview">${esc(JSON.stringify(base, null, 2))}</pre></div>
    <div class="modal-footer">${btn('close-modal', '閉じる', 'secondary')}</div>
  </section></div>`;
}

document.querySelector('#profileScopeSelect')?.addEventListener('change', e => {
  switchProfileScope(e.target.value || '');
});

function buildDefaultVictoryCondition(type, project) {
  const firstDoor = project?.spatial?.doors?.[0]?.doorId || '';
  const firstShop = project?.spatial?.shops?.[0]?.shopId || '';
  switch (type) {
    case 'total_gold':
    case 'player_gold':
      return { type, amount: 1000, goldMode: 'current' };
    case 'door_opened':
      return { type, doorId: firstDoor };
    case 'shop_purchased':
      return { type, shopId: firstShop, requiredCount: 1 };
    case 'total_kills':
    case 'player_kills':
      return { type, amount: 50 };
    case 'survive_time':
      return { type, seconds: 300 };
    case 'final_round_survive':
      return { type, seconds: 180 };
    case 'power_enabled':
    case 'final_round':
    default:
      return { type: type || 'final_round' };
  }
}

function buildDefaultDefeatCondition(type, project) {
  const firstDoor = project?.spatial?.doors?.[0]?.doorId || '';
  switch (type) {
    case 'time_limit':
      return { type, seconds: 600 };
    case 'final_round_time_limit':
      return { type, seconds: 180 };
    case 'total_gold':
    case 'player_gold':
      return { type, amount: 5000, goldMode: 'current' };
    case 'door_opened':
      return { type, doorId: firstDoor };
    case 'any_player_down':
    case 'any_player_dead':
    case 'all_players_down_or_dead':
    default:
      return { type: type || 'all_players_down_or_dead' };
  }
}

function showHelp() {
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal">
    <div class="modal-header"><h3>Zombies Map Editor 使い方ガイド</h3><button class="modal-close" data-action="close-modal">×</button></div>
    <div class="modal-body"><div class="checklist">
      <div class="check-item done"><span class="check">1</span><span><strong>参照コードで読み込む</strong><br>ゲーム内の「ウェブエディタに移る」で発行されたリンクを開くか、「参照コードで読み込む」からコード/URLを入力します（ローカルのJSONファイルも開けます）。</span></div>
      <div class="check-item done"><span class="check">2</span><span><strong>全項目をGUIで設定（自動バックアップ）</strong><br>各項目のタイトル横にある <strong>?</strong> にカーソルを合わせると設定方法の説明が表示されます。変更は自動でブラウザにバックアップされます。</span></div>
      <div class="check-item done"><span class="check">3</span><span><strong>サーバーへ送信（またはJSON保存）</strong><br>編集が終わったら右上の「↑ サーバーへ送信」で参照コードを発行し、ゲーム内で「ウェブから取り込む」または <code>/zombies editor import &lt;コード&gt;</code> を実行します。ローカル管理する場合は「📁 ファイル」からJSONを保存できます。</span></div>
    </div>
    <hr style="margin:16px 0;border:none;border-top:1px solid var(--border)">
    <h4 style="margin:0 0 8px">勝利条件 (victoryCondition) 一覧</h4>
    <p class="muted-row" style="margin:0 0 8px">「ゲームルール &gt; 勝敗条件 &amp; メモ」で設定できます。<code>final_round</code> 以外を設定した場合、最終ラウンドをクリアしても勝利条件を満たすまで最終ラウンドが継続します。</p>
    <ul style="margin:0 0 14px;padding-left:20px;line-height:1.6">
      <li><code>final_round</code>: <code>maxRounds</code> の最終ラウンドをクリアすると勝利。</li>
      <li><code>total_gold</code>: チーム全員の合計ゴールドが <code>amount</code> 以上に達すると勝利（<code>goldMode</code> で所持額 <code>current</code> / 累計獲得 <code>earned</code> を選択可）。</li>
      <li><code>player_gold</code>: 誰か1人でもゴールドが <code>amount</code> 以上に達すると勝利（<code>goldMode</code> 指定可）。</li>
      <li><code>door_opened</code>: 指定した <code>doorId</code> のドアが開かれた瞬間に勝利。</li>
      <li><code>shop_purchased</code>: 指定した <code>shopId</code> のショップで、異なるプレイヤーが <code>requiredCount</code> 人（既定1人）以上購入すると勝利。</li>
      <li><code>total_kills</code>: チーム全員の合計キル数が <code>amount</code> 以上に達すると勝利。</li>
      <li><code>player_kills</code>: 誰か1人でもキル数が <code>amount</code> 以上に達すると勝利。</li>
      <li><code>survive_time</code>: ゲーム開始から <code>seconds</code> 秒生存すると勝利（残り時間を通知）。</li>
      <li><code>final_round_survive</code>: 最終ラウンド突入後から <code>seconds</code> 秒耐え切ると勝利（途中で敵を倒し切っても時間まで最終ラウンドが継続）。</li>
      <li><code>power_enabled</code>: パワースイッチを有効化すると勝利。</li>
    </ul>
    <h4 style="margin:0 0 8px">敗北条件 (defeatCondition) 一覧</h4>
    <p class="muted-row" style="margin:0 0 8px">どの敗北条件を選んだ場合でも、全プレイヤーが DOWN または DEAD になったときは進行不能を防ぐため敗北となります。</p>
    <ul style="margin:0;padding-left:20px;line-height:1.6">
      <li><code>all_players_down_or_dead</code>: 全員が DOWN または DEAD になると敗北（標準）。</li>
      <li><code>time_limit</code>: ゲーム開始から <code>seconds</code> 秒経過すると敗北（残り時間を通知）。</li>
      <li><code>final_round_time_limit</code>: 最終ラウンド突入後から <code>seconds</code> 秒以内に勝利できないと敗北（タイムアップ）。</li>
      <li><code>total_gold</code>: チーム全員の合計ゴールドが <code>amount</code> 以上に達すると敗北（<code>goldMode</code> 指定可）。</li>
      <li><code>player_gold</code>: 誰か1人でもゴールドが <code>amount</code> 以上に達すると敗北（<code>goldMode</code> 指定可）。</li>
      <li><code>any_player_down</code>: 誰か1人でも DOWN または DEAD になると即敗北（ノーダウン挑戦向け）。</li>
      <li><code>any_player_dead</code>: 誰か1人でも完全に DEAD になると即敗北。</li>
      <li><code>door_opened</code>: 指定した <code>doorId</code> のドアが開かれた瞬間に敗北。</li>
    </ul>
    </div>
    <div class="modal-footer">${btn('close-modal', '閉じる', 'secondary')}</div>
  </section></div>`;
}

function openFileModal() {
  const hasMap = !!state.project;
  const errCount = state.lastIssues?.errors?.length || 0;
  const sharedCount = (state.shared?.weapons?.length || 0) + (state.shared?.mobs?.length || 0) + (state.shared?.perks?.length || 0) + (state.shared?.skills?.length || 0) + (state.shared?.powerUps?.length || 0) + (state.shared?.armorTiers?.length || 0);
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal compact">
    <div class="modal-header"><h3>ファイル</h3><button class="modal-close" data-action="close-modal">×</button></div>
    <div class="modal-body">
      <div class="file-menu">
        <button class="file-menu-item" data-action="open-map"><span>📂 マップJSONを開く</span><span class="file-menu-meta">ローカル</span></button>
        <button class="file-menu-item" data-action="new-map"><span>＋ 新規マップ作成</span></button>
        ${hasMap ? `
        <div class="file-menu-sep"></div>
        <button class="file-menu-item" data-action="download"><span>✓ 完成版JSONを書き出す</span><span class="file-menu-meta ${errCount ? 'warn' : ''}">${errCount ? `エラー ${errCount}件` : '書き出し可'}</span></button>
        <button class="file-menu-item" data-action="download-draft"><span>↓ 下書きJSONを保存</span><span class="file-menu-meta">途中保存</span></button>
        ` : ''}
        <div class="file-menu-sep"></div>
        <button class="file-menu-item" data-action="open-shared"><span>＋ 共有定義 (weapons / globals) 読込</span><span class="file-menu-meta">${sharedCount}件</span></button>
      </div>
    </div>
  </section></div>`;
}

async function uploadPaste() {
  const base = canonicalProject();
  if (!base) return toast('先にマップを読み込んでください。', 'warn');
  toast('外部共有サービスへ送信しています...', 'ok');
  const canonical = clone(base);
  delete canonical.shared;
  const content = JSON.stringify(canonical, null, 2) + '\n';
  try {
    const paste = await createPaste(content);
    const baseUrl = window.location.href.split('#')[0].split('?')[0];
    const pageUrl = `${baseUrl}#paste=${encodeURIComponent(paste.id)}`;
    const importCmd = `/zombies editor import ${paste.id}`;
    modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal">
      <div class="modal-header"><h3>共有コードを作成しました</h3><button class="modal-close" data-action="close-modal">×</button></div>
      <div class="modal-body">
        <div class="status-banner ok"><div class="status-symbol">✓</div><div><strong>Minecraft側で下のコマンドまたは参照コードを取り込んでください</strong><p>そのままサーバーへ保存・反映できます（Undo可能なセッション取込にも対応）。</p></div></div>
        <div class="field"><div class="field-label"><span>取り込みコマンド</span></div><div class="transfer-row"><input id="shareCmd" class="control mono" readonly value="${esc(importCmd)}">${btn('copy-target', 'コピー', 'primary small', 'data-target="#shareCmd"')}</div></div>
        <div class="field" style="margin-top:12px"><div class="field-label"><span>参照コード</span></div><div class="transfer-row"><input id="shareCode" class="control mono" readonly value="${esc(paste.id)}">${btn('copy-target', 'コピー', 'secondary small', 'data-target="#shareCode"')}</div></div>
        <div class="field" style="margin-top:12px"><div class="field-label"><span>Web再開リンク</span></div><div class="transfer-row"><input id="shareLink" class="control mono" readonly value="${esc(pageUrl)}">${btn('copy-target', 'コピー', 'secondary small', 'data-target="#shareLink"')}</div></div>
      </div>
      <div class="modal-footer">${btn('close-modal', '閉じる', 'secondary')}</div>
    </section></div>`;
  } catch (err) {
    showPasteFallback(content, err?.message || 'CORS / ネットワーク制限');
  }
}

async function createPaste(content) {
  const attempts = [
    () => postToPastesDev(content),
    () => postToDpasteUrlEncoded(content),
    () => postToDpasteMultipart(content),
    () => postToPasteRs(content)
  ];
  const errors = [];
  for (const attempt of attempts) {
    try {
      return await attempt();
    } catch (err) {
      errors.push(err?.message || String(err));
    }
  }
  throw new Error(errors.join(' / '));
}

async function postToDpasteUrlEncoded(content) {
  const params = new URLSearchParams({ content, syntax: 'json', expiry_days: '7' });
  const response = await fetch(PASTE_API, { method: 'POST', body: params });
  if (!response.ok) throw new Error(`dpaste.com urlencoded HTTP ${response.status}`);
  return parseDpasteResponse(await response.text());
}

async function postToDpasteMultipart(content) {
  const form = new FormData();
  form.append('content', content);
  form.append('syntax', 'json');
  form.append('expiry_days', '7');
  const response = await fetch(PASTE_API, { method: 'POST', body: form });
  if (!response.ok) throw new Error(`dpaste.com form HTTP ${response.status}`);
  return parseDpasteResponse(await response.text());
}

function parseDpasteResponse(rawBody) {
  const body = rawBody.trim();
  let url = body.replace(/^"|"$/g, '');
  try { url = String(JSON.parse(body).url || url).trim(); } catch (_) {}
  const parsed = new URL(url);
  const host = parsed.hostname.toLowerCase();
  const rawId = parsed.pathname.split('/').filter(Boolean)[0] || '';
  const id = rawId.replace(/\.txt$/i, '');
  if (!/^(dpaste\.com|www\.dpaste\.com)$/.test(host) || !/^[A-Za-z0-9_-]{4,64}$/.test(id)) {
    throw new Error('dpaste.com unexpected URL');
  }
  return { id: `dpaste.com:${id}`, url: `https://dpaste.com/${id}` };
}

async function postToPastesDev(content) {
  const response = await fetch('https://api.pastes.dev/post', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: content
  });
  if (!response.ok) throw new Error(`pastes.dev HTTP ${response.status}`);
  const data = await response.json();
  const key = String(data?.key || '').trim();
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(key)) throw new Error('pastes.dev invalid key');
  return { id: `pastes.dev:${key}`, url: `https://api.pastes.dev/${key}` };
}

async function postToPasteRs(content) {
  const response = await fetch('https://paste.rs/', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: content
  });
  if (response.status !== 201 && response.status !== 200) {
    throw new Error(`paste.rs HTTP ${response.status}`);
  }
  const parsed = new URL((await response.text()).trim());
  const id = (parsed.pathname.split('/').filter(Boolean)[0] || '').trim();
  if (parsed.hostname.toLowerCase() !== 'paste.rs' || !/^[A-Za-z0-9_-]{4,64}$/.test(id)) {
    throw new Error('paste.rs unexpected URL');
  }
  return { id: `paste.rs:${id}`, url: `https://paste.rs/${id}` };
}

function showPasteFallback(content, reason = '') {
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal">
    <div class="modal-header"><h3>外部共有への直接送信がブロックされました</h3><button class="modal-close" data-action="close-modal">×</button></div>
    <div class="modal-body">
      <div class="callout warn" style="margin-bottom:12px">
        <strong>自動送信に失敗した理由:</strong> <code>${esc(reason || 'ブラウザのCORS制限またはオフライン')}</code><br>
        ${window.location.protocol === 'file:' ? 'ローカルHTML (<code>file://</code>) からはブラウザ仕様上 <code>fetch</code> が拒否されやすいため、下の「別タブで直接送信」が確実です。' : 'ブラウザからAPIへのCORS送信が拒否された場合は、下の「別タブで直接送信」を使うか JSONファイルを保存してください。'}
      </div>
      <form method="POST" action="${esc(PASTE_API)}" target="_blank" style="margin-bottom:12px">
        <input type="hidden" name="syntax" value="json">
        <input type="hidden" name="expiry_days" value="7">
        <textarea name="content" hidden>${esc(content)}</textarea>
        <button type="submit" class="button primary" style="width:100%">↗ 別タブで外部共有へ直接送信 (dpaste.com)</button>
      </form>
      <p class="muted-note">上のボタンを押すと別タブに <code>https://dpaste.com/...</code> のURLが表示されます。そのURLをコピーして Minecraft 内で <code>/zombies editor import &lt;URL&gt;</code> を実行してください。</p>
      <textarea id="fallbackJson" class="control mono" rows="6" readonly style="margin-top:10px">${esc(content)}</textarea>
    </div>
    <div class="modal-footer">${btn('copy-target', 'クリップボードへコピー', 'secondary', 'data-target="#fallbackJson"')}${btn('download-draft', '↓ JSONファイル保存', 'secondary')}${btn('close-modal', '閉じる', 'secondary')}</div>
  </section></div>`;
}

function openPasteLoadModal() {
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal">
    <div class="modal-header"><h3>参照コードで読み込む</h3><button class="modal-close" data-action="close-modal">×</button></div>
    <div class="modal-body">
      <div class="field">
        <div class="field-label"><span>参照コードまたは共有URL ${helpTip('dpaste.com:XXXX / pastes.dev:XXXX / paste.rs:XXXX / 短い英数字コード / 各サービスのURL に対応しています。')}</span></div>
        <input id="pasteReference" class="control mono" placeholder="例: dpaste.com:AbCdEf または https://dpaste.com/AbCdEf">
      </div>
    </div>
    <div class="modal-footer">${btn('close-modal', 'キャンセル', 'secondary')}${btn('paste-load', '読み込む', 'primary')}</div>
  </section></div>`;
}

async function loadPasteFromModal() {
  const reference = document.querySelector('#pasteReference')?.value?.trim();
  if (!reference) return toast('参照コードまたはURLを入力してください。', 'warn');
  const uri = normalizePasteReference(reference);
  if (!uri) return toast('対応していない参照形式です（dpaste.com / dpaste.org / pastebin.com のコード・URL）。', 'error');
  try {
    const response = await fetch(uri);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    loadProject(json, 'shared-package.json');
    modalRoot.innerHTML = '';
  } catch (err) {
    toast(`外部共有からの取得に失敗しました: ${err.message}`, 'error');
  }
}

function normalizePasteReference(reference, depth = 0) {
  const value = String(reference || '').trim();
  if (depth > 1 || !value || value.length > 1000) return null;
  if (/^[A-Za-z0-9_-]{4,64}$/.test(value)) return `${PASTE_ORIGIN}/${value}.txt`;
  if (/^pastes\.dev:[A-Za-z0-9_-]{4,64}$/i.test(value)) return `https://api.pastes.dev/${value.split(':')[1]}`;
  if (/^paste\.rs:[A-Za-z0-9_-]{4,64}$/i.test(value)) return `https://paste.rs/${value.split(':')[1]}`;
  if (/^dpaste:[A-Za-z0-9_-]{4,64}$/i.test(value)) return `https://dpaste.org/${value.split(':')[1]}/raw/`;
  if (/^dpaste\.com:[A-Za-z0-9_-]{4,64}$/i.test(value)) return `https://dpaste.com/${value.split(':')[1]}.txt`;
  if (/^pastebin:[A-Za-z0-9_-]{4,64}$/i.test(value)) return `https://pastebin.com/raw/${value.split(':')[1]}`;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (url.hash.startsWith('#paste=')) {
      let nested;
      try { nested = decodeURIComponent(url.hash.slice(7)); } catch (_) { return null; }
      return normalizePasteReference(nested, depth + 1);
    }
    const qRef = url.searchParams.get('paste') || url.searchParams.get('code');
    if (qRef) return normalizePasteReference(qRef, depth + 1);
    if (url.hostname === 'api.pastes.dev' || url.hostname === 'pastes.dev') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return /^[A-Za-z0-9_-]{4,64}$/.test(id || '') ? `https://api.pastes.dev/${id}` : null;
    }
    if (url.hostname === 'paste.rs') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return /^[A-Za-z0-9_-]{4,64}$/.test(id || '') ? `https://paste.rs/${id}` : null;
    }
    if (url.hostname === 'dpaste.org' || url.hostname === 'www.dpaste.org') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return /^[A-Za-z0-9_-]{4,64}$/.test(id || '') ? `https://dpaste.org/${id}/raw/` : null;
    }
    if (url.hostname === 'dpaste.com' || url.hostname === 'www.dpaste.com') {
      const id = (url.pathname.split('/').filter(Boolean)[0] || '').replace(/\.txt$/i, '');
      return /^[A-Za-z0-9_-]{4,64}$/.test(id) ? `https://dpaste.com/${id}.txt` : null;
    }
    if (url.hostname === 'pastebin.com' || url.hostname === 'www.pastebin.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      const id = parts.length === 2 && parts[0].toLowerCase() === 'raw' ? parts[1] : parts.length === 1 ? parts[0] : '';
      return /^[A-Za-z0-9_-]{4,64}$/.test(id) ? `https://pastebin.com/raw/${id}` : null;
    }
  } catch (_) {}
  return null;
}

function copyTextValue(value) {
  const str = String(value ?? '');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(str).then(() => toast('コピーしました。', 'ok')).catch(() => legacyCopy(str));
  } else {
    legacyCopy(str);
  }
}

function legacyCopy(str) {
  const input = document.createElement('textarea');
  input.value = str;
  document.body.appendChild(input);
  input.select();
  document.execCommand('copy');
  input.remove();
  toast('コピーしました。', 'ok');
}

function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  toastRegion.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

async function tryAutoLoadFromExternalShare() {
  const params = new URLSearchParams(window.location.search);
  let reference = params.get('paste') || params.get('code');
  if (!reference && window.location.hash.startsWith('#paste=')) {
    try { reference = decodeURIComponent(window.location.hash.slice(7)); } catch (_) { reference = null; }
  }
  if (!reference) return;
  const uri = normalizePasteReference(reference);
  if (!uri) return toast('共有リンクの形式を確認してください。', 'error');
  toast('外部共有リンクからマップを読み込み中です...', 'ok');
  try {
    const res = await fetch(uri);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    loadProject(json, 'shared-package.json');
    toast('外部共有リンクからマップと共有定義を読み込みました。', 'ok');
  } catch (err) {
    toast(`外部共有からの自動読込に失敗しました: ${err.message}`, 'warn');
  }
}

window.addEventListener('hashchange', tryAutoLoadFromExternalShare);
populateDatalists();
render();
tryAutoLoadFromExternalShare();
