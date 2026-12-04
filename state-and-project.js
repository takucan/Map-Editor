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
    spatial: 'basic',
    story: 'npcs'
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
    roundModifiers: [], tags: [], targetRule: 'NEAREST_ALIVE', targetTiming: 'ALWAYS', aiType: 'VANILLA'
  };
}

function createEmptyProject(mapId = 'new_map', displayName = '新しいマップ', world = 'world') {
  return {
    format: 'oyasai-zombies.map-project',
    formatVersion: 2,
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
      motionStyles: [],
      progression: { maxPerks: 3, skillSlot: 5, maxSkills: 1, skillSlots: [5], perkSlots: [7, 8, 9], extraGunSlot: 4, autoOverflowToInventory: true, activatePerksInInventory: true, allowSlotSwapWithoutOverflow: true },
      armorTiers: [], perks: [], skills: [], ultimates: [], turrets: [], variables: [], eventListeners: [], variableListeners: [], onGameStartActions: [], onPlayerDownActions: [], onPlayerReviveActions: [], powerUps: [], powerUpRoundPatterns: [],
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
      teamMachines: [], ultimateMachines: [], luckyChests: [], leaderboardHolograms: [], scriptedInteractions: [], terrains: [], terrainTemplates: [], roundTerrainEvents: [], breachZones: [], zombieObjectives: [], turretAssets: [], mountedTurrets: [], npcs: [],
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
  ['rounds', 'weapons', 'mobs', 'motionStyles', 'difficultyProfiles', 'roleProfiles', 'initialAreas', 'initialGunSlots', 'initialWeaponIds', 'initialPerkIds', 'alwaysActivePotionEffects', 'armorTiers', 'perks', 'skills', 'ultimates', 'turrets', 'variables', 'eventListeners', 'variableListeners', 'onGameStartActions', 'onPlayerDownActions', 'onPlayerReviveActions', 'powerUps', 'powerUpRoundPatterns', 'effectPresets', 'terrainEffectPresets'].forEach(k => {
    base.content[k] ??= [];
  });
  // Seamlessly fold legacy variableListeners / match-lifecycle action arrays into unified eventListeners
  if (base.content.variableListeners.length > 0) {
    base.content.variableListeners.forEach(vl => {
      base.content.eventListeners.push({
        listenerId: vl.listenerId || `var_${base.content.eventListeners.length + 1}`,
        label: vl.label || '変数リスナー',
        enabled: vl.enabled !== false,
        eventType: 'VARIABLE_CHANGE',
        watchKeys: vl.watchKeys || [],
        triggerMode: vl.triggerMode || 'ON_ENTER_TRUE',
        filterIds: [],
        intervalTicks: 20,
        condition: vl.condition || null,
        oneTimeScope: vl.oneTimeScope || 'NONE',
        cooldownTicks: vl.cooldownTicks || 0,
        actions: vl.actions || []
      });
    });
    base.content.variableListeners = [];
  }
  [
    ['onGameStartActions', 'GAME_START', '試合開始時'],
    ['onPlayerDownActions', 'PLAYER_DOWN', 'プレイヤーダウン時'],
    ['onPlayerReviveActions', 'PLAYER_REVIVE', 'プレイヤー蘇生時']
  ].forEach(([legacyKey, evType, label]) => {
    if (base.content[legacyKey].length > 0) {
      base.content.eventListeners.push({
        listenerId: `${evType.toLowerCase()}_1`,
        label,
        enabled: true,
        eventType: evType,
        watchKeys: [],
        triggerMode: 'ON_ENTER_TRUE',
        filterIds: [],
        intervalTicks: 20,
        condition: null,
        oneTimeScope: 'NONE',
        cooldownTicks: 0,
        actions: base.content[legacyKey]
      });
      base.content[legacyKey] = [];
    }
  });
  if (!Array.isArray(base.content.armorMaterialPriority) || base.content.armorMaterialPriority.length === 0) {
    base.content.armorMaterialPriority = ['LEATHER', 'COPPER', 'GOLDEN', 'CHAINMAIL', 'IRON', 'DIAMOND', 'NETHERITE'];
  }
  base.content.initialArmorTier ??= 0;
  base.content.initialSkillId ??= '';
  ['playerSpawns', 'areas', 'doors', 'windows', 'mobSpawns', 'shops', 'powerSwitches', 'teamMachines', 'ultimateMachines', 'luckyChests', 'leaderboardHolograms', 'scriptedInteractions', 'terrains', 'terrainTemplates', 'roundTerrainEvents', 'breachZones', 'zombieObjectives', 'turretAssets', 'mountedTurrets', 'npcs'].forEach(k => {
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
  base.content.mobs.forEach(m => {
    m.motionStyle ??= 'STANDARD';
    m.motionIntervalTicks ??= 40;
    m.motionPower ??= 1.0;
    m.preferredRange ??= 8.0;
    m.motionRules ??= [];
  });
  base.content.rounds.forEach(r => {
    r.midRoundActions ??= [];
    (r.waves || []).forEach(w => { w.onSpawnActions ??= []; });
    (r.branches || []).forEach(b => { b.midRoundActions ??= []; });
  });
  base.spatial.npcs.forEach(n => {
    n.attackable ??= false;
    n.maxHealth ??= 0;
    n.respawnTicks ??= 0;
    n.hitSound ??= 'ENTITY_PLAYER_HURT';
    n.onAttackActions ??= [];
    n.onDefeatActions ??= [];
  });
  base.spatial.turretAssets.forEach(ta => {
    ta.seatOffset ??= { x: 0, y: 0.2, z: -0.85 };
    ta.rotateMinY ??= 0;
  });
  base.content.eventListeners.forEach(l => {
    l.maxTriggers ??= 0;
    l.resetLimitOnRound ??= false;
    l.healthThresholdPercent ??= 50;
  });
  base.spatial.scriptedInteractions.forEach(sc => {
    sc.maxUses ??= 0;
    sc.resetLimitOnRound ??= false;
    [...(sc.actions || []), ...(sc.wrongActions || [])].forEach(migrateLegacyScriptedAction);
  });
  base.spatial.terrains.forEach(tr => { tr.showCrackOverlay ??= true; });
  base.content.weapons.forEach(w => normalizeLegacyFireMode(w, false));
  base.content.ultimates.forEach(u => normalizeLegacyFireMode(u, true));
  migrateLegacyWeaponEffectsInContainer(base.content);
  return base;
}

function migrateLegacyScriptedAction(act) {
  if (!act || typeof act !== 'object') return;
  const rawType = String(act.type || '').trim().toUpperCase();
  if (rawType === 'GOLD') {
    const amt = Number(act.amount || 0);
    if (amt < 0) {
      act.type = 'TAKE_GOLD';
      act.amount = -amt;
    } else {
      act.type = 'GIVE_GOLD';
    }
  } else if (rawType === 'TERRAIN_PLACE' || rawType === 'TERRAIN_ACTIVATE') {
    act.type = 'PLACE_TERRAIN';
  } else if (rawType === 'TERRAIN_TOGGLE') {
    act.type = 'TOGGLE_TERRAIN';
  } else if (rawType === 'TERRAIN_REVERT') {
    act.type = 'REVERT_TERRAIN';
  }
  if (!act.value) {
    act.value = act.message || act.title || act.sound || act.effect || act.variableValue || '';
  }
  if (!act.extra) {
    act.extra = act.subtitle || act.variableScope || '';
  }
  if (!act.targetId) {
    act.targetId = act.variableKey || act.terrainId || '';
  }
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
  'luckyChests', 'leaderboardHolograms', 'scriptedInteractions', 'aiGraph', 'terrains', 'terrainTemplates', 'terrainEffectPresets', 'roundTerrainEvents',
  'maxRounds', 'rounds', 'roundSetId', 'mobs', 'mobSpawnRange', 'mobAttackDamageMode',
  'requiredPlayers', 'maxPlayers', 'lobbyCountdownSeconds', 'defaultDifficulty', 'difficultyProfiles', 'defaultRole', 'roleProfiles',
  'barricadeTickIntervalTicks', 'windowBreakPower', 'windowBreakRange', 'windowEscapeTicks',
  'interruptRepairWhenMobNearBarricade', 'repairIntervalTicks', 'barricadeMaterial',
  'powerUps', 'powerUpRoundPatterns', 'powerUpDropRules', 'victoryCondition', 'defeatCondition',
  'arenaRules', 'mapRules', 'ui', 'playerCollision', 'friendlyFire', 'initialAreas', 'resetInventory'
]);

const ROLE_BLACKLISTED_VIEWS = new Set(['rounds', 'mobs', 'facilities', 'spatial', 'rules', 'story']);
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
