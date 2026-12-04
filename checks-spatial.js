/*
 * Cross-field, coordinate, AI-graph, and facility checks for the spatial / map-level domain.
 * Mirrors ConfigValidator.kt, ConfigRepository.validateCoordinates, and SpatialChecks.kt.
 */
(function (root) {
  'use strict';

  const LEADERBOARD_METRICS = new Set([
    'wins', 'losses', 'rounds', 'kills', 'kills_per_round', 'bullets_shot', 'bullets_hit',
    'headshots', 'knocks', 'deaths', 'players_revived', 'revives_received', 'doors_opened',
    'windows_repaired', 'highest_round', 'fastest_round_10', 'fastest_round_20', 'fastest_win',
    'shot', 'shots', 'bullets', 'hit', 'hits', 'hs', 'headshot', 'kpr', 'killsperround',
    'down', 'downs', 'revived', 'revives', 'revives_given', 'received', 'doors', 'door',
    'windows', 'window', 'repairs', 'round10', 'fastest10', 'round20', 'fastest20',
    'fastest', 'win_time'
  ]);

  const STAT_PERIODS = new Set([
    'weekly', 'week', 'w', 'monthly', 'month', 'm', 'lifetime', 'all', 'life', 'total', 'l'
  ]);

  const BLOCK_DATA_TYPES = new Set([
    'AMETHYST_CLUSTER', 'BAMBOO', 'BARREL', 'BED', 'BEEHIVE', 'BELL', 'BIG_DRIPLEAF',
    'BREWING_STAND', 'BUBBLE_COLUMN', 'CAKE', 'CALIBRATED_SCULK_SENSOR', 'CAMPFIRE',
    'CANDLE', 'CANDLE_CAKE', 'CAVE_VINES', 'CAVE_VINES_PLANT', 'CHAIN', 'CHEST',
    'CHISELED_BOOKSHELF', 'COCOA', 'COMMAND_BLOCK', 'COMPARATOR', 'COPPER_BULB',
    'CORAL_WALL_FAN', 'CRAFTER', 'CREAKING_HEART', 'DAYLIGHT_DETECTOR', 'DECORATED_POT',
    'DISPENSER', 'DOOR', 'DRIPLEAF', 'ENDER_CHEST', 'END_PORTAL_FRAME', 'FARMLAND',
    'FENCE', 'FIRE', 'FURNACE', 'GATE', 'GLASS_PANE', 'GLOW_LICHEN', 'GRINDSTONE',
    'HANGING_MOSS', 'HANGING_SIGN', 'HOPPER', 'JIGSAW', 'JUKEBOX', 'LADDER', 'LANTERN',
    'LEAVES', 'LECTERN', 'LIGHT', 'LIGHTNING_ROD', 'MANGROVE_PROPAGULE', 'NOTE_BLOCK',
    'OBSERVER', 'PINK_PETALS', 'PISTON', 'PISTON_HEAD', 'PITCHER_CROP', 'POINTED_DRIPSTONE',
    'REDSTONE_RAIL', 'REDSTONE_WALL_TORCH', 'REDSTONE_WIRE', 'REPEATER', 'RESPAWN_ANCHOR',
    'SAPLING', 'SCAFFOLDING', 'SCULK_CATALYST', 'SCULK_SENSOR', 'SCULK_SHRIEKER',
    'SCULK_VEIN', 'SEA_PICKLE', 'SIGN', 'SLAB', 'SMALL_DRIPLEAF', 'SNOW', 'STAIRS',
    'STRUCTURE_BLOCK', 'SWITCH', 'TECHNICAL_PISTON', 'TNT', 'TRAP_DOOR', 'TRIAL_SPAWNER',
    'TRIPWIRE', 'TRIPWIRE_HOOK', 'TURTLE_EGG', 'VAULT', 'WALL', 'WALL_HANGING_SIGN',
    'WALL_SIGN'
  ]);

  function normMat(raw) {
    let t = String(raw || '').trim();
    if (t.toLowerCase().startsWith('minecraft:')) t = t.substring('minecraft:'.length);
    return t.toUpperCase();
  }

  function normSnake(raw) {
    return String(raw || '').trim()
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toUpperCase();
  }

  root.ZombiesChecks = root.ZombiesChecks || {};
  root.ZombiesChecks.spatial = function (ctx) {
    const c = ctx.c || {};
    const s = ctx.s || {};
    const shared = ctx.shared || {};
    const err = ctx.err;
    const warn = ctx.warn;
    const catalogs = (root.ZOMBIES_VALIDATION && root.ZOMBIES_VALIDATION.catalogs) || {};
    const materials = new Set(catalogs.material || []);
    const itemMaterials = new Set(catalogs.itemMaterial || []);

    const mapWorld = String(s.world || '').trim();
    const areaIds = new Set((s.areas || []).map(a => a && a.areaId).filter(Boolean));
    const doorIds = new Set((s.doors || []).map(d => d && d.doorId).filter(Boolean));
    const windowIds = new Set((s.windows || []).map(w => w && w.windowId).filter(Boolean));

    function checkBounds(label, b, view) {
      if (!b) return;
      const min = b.min || {};
      const max = b.max || {};
      const worlds = Array.from(new Set([min.world, max.world].map(w => String(w || '').trim()).filter(Boolean)));
      if (worlds.length > 1) err(`${label} must have matching min/max worlds.`, view);
      const worldName = worlds.length === 1 ? worlds[0] : mapWorld;
      if (!worldName) err(`${label} must have a world.`, view);
      if (mapWorld && worldName && worldName !== mapWorld) err(`${label} must be in configured world ${mapWorld}.`, view);
      const coords = [min.x ?? 0, min.y ?? 0, min.z ?? 0, max.x ?? 0, max.y ?? 0, max.z ?? 0];
      if (worlds.length === 0 && coords.every(n => Number(n) === 0)) {
        err(`${label} must have an explicit world or non-default coordinates.`, view);
      }
      if (coords.some(n => typeof n !== 'number' || !Number.isFinite(n))) {
        err(`${label} contains a non-finite coordinate.`, view);
      }
      if (Number(min.x) > Number(max.x) || Number(min.y) > Number(max.y) || Number(min.z) > Number(max.z)) {
        err(`${label} has an inverted min/max range.`, view);
      }
    }

    function checkLocation(label, loc, view) {
      if (!loc || !String(loc.world || '').trim()) {
        err(`${label} must have a world and location.`, view);
        return;
      }
      const w = String(loc.world).trim();
      if (mapWorld && w !== mapWorld) err(`${label} must be in configured world ${mapWorld}.`, view);
      const nums = [loc.x ?? 0, loc.y ?? 0, loc.z ?? 0, loc.yaw ?? 0, loc.pitch ?? 0];
      if (nums.some(n => typeof n !== 'number' || !Number.isFinite(n))) {
        err(`${label} contains a non-finite coordinate or rotation.`, view);
      }
    }

    // --- Map-level / Overview ---
    if (!c.proceduralGeneratorId && (s.areas || []).length > 0 && !(c.initialAreas || []).length) {
      warn('initialAreas is empty while areas are defined; no areas will be open at game start.', 'overview');
    }

    const gunSlots = c.initialGunSlots || [];
    if (!gunSlots.length) {
      warn('initialGunSlots is empty; players will have no unlocked gun slots.', 'overview');
    } else if (new Set(gunSlots).size !== gunSlots.length) {
      err('initialGunSlots contains duplicates.', 'overview');
    }

    const seenInitialWeapons = new Set();
    (c.initialWeaponIds || []).forEach(w => {
      if (!w) return;
      if (seenInitialWeapons.has(w)) warn(`initialWeaponIds contains duplicate weaponId: ${w}`, 'overview');
      seenInitialWeapons.add(w);
    });

    if (c.initialArmorPieces != null) {
      const pieceKeys = ['helmet', 'chestplate', 'leggings', 'boots'];
      const entries = pieceKeys
        .map(k => [k, String(c.initialArmorPieces[k] || '').trim()])
        .filter(([, v]) => v !== '');
      if (!entries.length) {
        warn('initialArmorPieces is present but has no armor pieces configured.', 'overview');
      } else if (itemMaterials.size > 0) {
        entries.forEach(([piece, mat]) => {
          if (!itemMaterials.has(normMat(mat))) {
            err(`initialArmorPieces has invalid ${piece} material: ${mat}`, 'overview');
          }
        });
      }
    }

    const allPerks = [...(c.perks || []), ...(shared.perks || [])];
    const distinctInitialPerks = Array.from(new Set((c.initialPerkIds || []).filter(Boolean)));
    distinctInitialPerks.forEach(pk => {
      const found = allPerks.find(p => p && p.perkId === pk);
      if (found && found.enabled === false) warn(`initialPerkIds references disabled perkId: ${pk}`, 'overview');
    });
    const maxPerks = c.progression && typeof c.progression.maxPerks === 'number' ? c.progression.maxPerks : 4;
    if (distinctInitialPerks.length > maxPerks) {
      warn(`initialPerkIds exceeds progression.maxPerks (${maxPerks}); extra perks will be skipped.`, 'overview');
    }

    const grantsExtraWeapon = distinctInitialPerks.some(pk => {
      const found = allPerks.find(p => p && p.perkId === pk && p.enabled !== false);
      return found && (found.effects || []).some(e => String(e.type || '').toUpperCase() === 'EXTRA_WEAPON');
    });
    const unlockedSlots = new Set(gunSlots);
    if (grantsExtraWeapon) unlockedSlots.add(4);
    const resolvedInitialWeapons = (c.initialWeaponIds || []).map(x => String(x || '').trim()).filter(Boolean);
    const effectiveWeapons = resolvedInitialWeapons.length ? resolvedInitialWeapons : (String(c.initialWeaponId || '').trim() ? [String(c.initialWeaponId).trim()] : []);
    if (effectiveWeapons.length > unlockedSlots.size) {
      warn(`initialWeaponIds has ${effectiveWeapons.length} weapon(s) for ${unlockedSlots.size} unlocked gun slot(s).`, 'overview');
    }

    if (c.initialSkillId) {
      const allSkills = [...(c.skills || []), ...(shared.skills || [])];
      const sk = allSkills.find(x => x && x.skillId === c.initialSkillId);
      if (sk && sk.enabled === false) warn(`initialSkillId references disabled skillId: ${c.initialSkillId}`, 'overview');
    }

    const seenPotion = new Set();
    (c.alwaysActivePotionEffects || []).forEach(eff => {
      const k = String(eff && eff.type || '').trim().toUpperCase();
      if (k && seenPotion.has(k)) warn(`Duplicate alwaysActivePotionEffects type: ${eff.type}`, 'overview');
      if (k) seenPotion.add(k);
    });

    (c.passthroughTriggerBlocks || []).forEach(entry => {
      const trimmed = String(entry || '').trim();
      if (!trimmed) return;
      const up = normMat(trimmed);
      if (materials.size > 0 && !materials.has(up) && !BLOCK_DATA_TYPES.has(normSnake(trimmed))) {
        warn(`passthroughTriggerBlocks entry '${entry}' does not match any Material or BlockData type and will be ignored.`, 'overview');
      }
    });

    if (c.ui && Array.isArray(c.ui.scoreboardLines) && c.ui.scoreboardLines.length > 15) {
      warn('ui.scoreboardLines has more than 15 templates; extra rendered lines are truncated.', 'overview');
    }

    // --- Rules / Difficulty / DeathPolicy / RoundSet ---
    Object.keys(c.mapRules || {}).forEach(k => {
      if (k.toLowerCase() !== 'notes') {
        warn(`mapRules.${k} is not implemented and will be ignored; use the typed arenaRules configuration instead.`, 'rules');
      }
    });

    const diffIds = new Set();
    (c.difficultyProfiles || []).forEach((prof, idx) => {
      const did = String(prof && prof.difficultyId || '').trim();
      if (!did) err(`difficultyProfiles[${idx}] must have difficultyId.`, 'rules');
      else if (diffIds.has(did)) err(`Duplicate difficultyId: ${did}`, 'rules');
      else diffIds.add(did);
    });
    if ((c.difficultyProfiles || []).length > 0) {
      const def = String(c.defaultDifficulty || '').trim();
      if (!(c.difficultyProfiles || []).some(p => String(p.difficultyId || '').trim().toLowerCase() === def.toLowerCase())) {
        err(`defaultDifficulty references missing profile: ${c.defaultDifficulty}`, 'rules');
      }
    }

    const dp = c.deathPolicy || {};
    if (String(dp.ammoPolicy || '').toUpperCase() === 'PARTIAL_REFILL' && Number(dp.ammoRefillFraction) === 0) {
      warn('deathPolicy uses PARTIAL_REFILL with ammoRefillFraction=0.0; revived players may have no ammo restored.', 'rules');
    }
    if (dp.keepExtraWeaponSlot === false && gunSlots.includes(4)) {
      warn('deathPolicy.keepExtraWeaponSlot=false keeps slot 4 because initialGunSlots includes it.', 'rules');
    }
    const allArmorTiers = [...(c.armorTiers || []), ...(shared.armorTiers || [])];
    if (dp.loseArmor && !allArmorTiers.length && (s.shops || []).some(sh => String(sh.type || '').toUpperCase() === 'ARMOR')) {
      warn('deathPolicy.loseArmor=true but armorTiers is not configured; player armorTier state will reset to 0.', 'rules');
    }

    if (!(c.rounds || []).length && c.roundSetId) {
      const rs = (shared.roundSets || []).find(r => r && r.roundSetId === c.roundSetId);
      if (!rs) {
        err(`roundSetId references missing shared roundSet: ${c.roundSetId}`, 'rounds');
      } else {
        const rsNums = new Set((rs.rounds || []).map(r => r.roundNumber));
        for (let n = 1; n <= (c.maxRounds || 0); n++) {
          if (!rsNums.has(n)) err(`Round ${n} が不足しています (shared roundSet "${c.roundSetId}", 1〜${c.maxRounds})。`, 'rounds');
        }
      }
    }

    // --- Coordinates & Spatial ---
    checkBounds('Map bounds', s.bounds, 'spatial');
    (s.areas || []).forEach(area => {
      (area.bounds || []).forEach((b, i) => checkBounds(`Area ${area.areaId} bounds[${i}]`, b, 'spatial'));
    });
    if (!s.playerSpawnFallbackToWorldSpawn || s.lobbyLocation != null) checkLocation('lobbyLocation', s.lobbyLocation, 'spatial');
    if (!s.playerSpawnFallbackToWorldSpawn || s.spectatorLocation != null) checkLocation('spectatorLocation', s.spectatorLocation, 'spatial');
    (s.playerSpawns || []).forEach((loc, i) => checkLocation(`playerSpawns[${i}]`, loc, 'spatial'));

    (s.mobSpawns || []).forEach(sp => {
      checkLocation(`Mob spawn ${sp.spawnId}`, sp.location, 'spatial');
      if (sp.areaId && !areaIds.has(sp.areaId)) err(`Mob spawn ${sp.spawnId} references missing areaId: ${sp.areaId}`, 'spatial');
    });

    (s.windows || []).forEach(w => {
      checkLocation(`Window ${w.windowId} zombieSpawnLocation`, w.zombieSpawnLocation, 'spatial');
      checkLocation(`Window ${w.windowId} targetLocation`, w.targetLocation, 'spatial');
      const br = w.barricadeRegion || {};
      const min = br.min || {};
      const max = br.max || {};
      const rw = Array.from(new Set([br.world, min.world, max.world].map(x => String(x || '').trim()).filter(Boolean)));
      if (rw.length > 1) err(`Window ${w.windowId} must have a single barricade region world.`, 'spatial');
      const rWorld = rw.length === 1 ? rw[0] : mapWorld;
      if (!rWorld) err(`Window ${w.windowId} must have a single barricade region world.`, 'spatial');
      if (mapWorld && rWorld && rWorld !== mapWorld) err(`Window ${w.windowId} barricade region must be in configured world ${mapWorld}.`, 'spatial');
      const rc = [min.x ?? 0, min.y ?? 0, min.z ?? 0, max.x ?? 0, max.y ?? 0, max.z ?? 0];
      if (rw.length === 0 && rc.every(n => Number(n) === 0)) err(`Window ${w.windowId} barricade region must have an explicit world or non-default coordinates.`, 'spatial');
      if (Number(min.x) > Number(max.x) || Number(min.y) > Number(max.y) || Number(min.z) > Number(max.z)) {
        err(`Window ${w.windowId} has an inverted barricade region.`, 'spatial');
      }
    });

    (s.doors || []).forEach(d => {
      if (d.fromAreaId && d.fromAreaId === d.toAreaId) {
        warn(`Door ${d.doorId} has identical fromAreaId and toAreaId (${d.fromAreaId}); opening it unlocks no new area.`, 'spatial');
      }
      (d.regions || []).forEach(reg => {
        const regWorld = String(reg.world || '').trim() || mapWorld;
        const allZero = !String(reg.world || '').trim() && (reg.minX ?? 0) === 0 && (reg.minY ?? 0) === 0 && (reg.minZ ?? 0) === 0 && (reg.maxX ?? 0) === 0 && (reg.maxY ?? 0) === 0 && (reg.maxZ ?? 0) === 0;
        if (allZero || !regWorld || Number(reg.minX) > Number(reg.maxX) || Number(reg.minY) > Number(reg.maxY) || Number(reg.minZ) > Number(reg.maxZ)) {
          err(`Door ${d.doorId} has an invalid or unconfigured region.`, 'spatial');
        }
        if (mapWorld && regWorld && regWorld !== mapWorld) err(`Door ${d.doorId} region must be in configured world ${mapWorld}.`, 'spatial');
      });
      if (Boolean(d.fromAreaHologramLocation) !== Boolean(d.toAreaHologramLocation)) {
        err(`Door ${d.doorId} must configure both fromAreaHologramLocation and toAreaHologramLocation, or neither.`, 'spatial');
      }
      if (d.fromAreaHologramLocation) checkLocation(`Door ${d.doorId} from-area hologram`, d.fromAreaHologramLocation, 'spatial');
      if (d.toAreaHologramLocation) checkLocation(`Door ${d.doorId} to-area hologram`, d.toAreaHologramLocation, 'spatial');
    });

    (s.shops || []).forEach(sh => checkLocation(`Shop ${sh.shopId}`, sh.location, 'facilities'));
    (s.powerSwitches || []).forEach(ps => {
      checkLocation(`Power switch ${ps.switchId}`, ps.location, 'facilities');
      if (ps.areaId && !areaIds.has(ps.areaId)) err(`Power switch ${ps.switchId} references missing areaId: ${ps.areaId}`, 'facilities');
    });
    (s.teamMachines || []).forEach(tm => {
      checkLocation(`Team machine ${tm.machineId}`, tm.location, 'facilities');
      if (tm.areaId && !areaIds.has(tm.areaId)) err(`Team machine ${tm.machineId} references missing areaId: ${tm.areaId}`, 'facilities');
    });
    (s.ultimateMachines || []).forEach(um => {
      checkLocation(`Ultimate machine ${um.machineId}`, um.location, 'facilities');
      if (um.areaId && !areaIds.has(um.areaId)) err(`Ultimate machine ${um.machineId} references missing areaId: ${um.areaId}`, 'facilities');
    });
    (s.luckyChests || []).forEach(lc => {
      checkLocation(`Lucky chest ${lc.chestId}`, lc.location, 'facilities');
      if (lc.areaId && !areaIds.has(lc.areaId)) err(`Lucky chest ${lc.chestId} references missing areaId: ${lc.areaId}`, 'facilities');
    });

    // --- Leaderboard Holograms ---
    const lbIds = new Set();
    const validDiffLower = new Set(Array.from(diffIds).map(x => x.toLowerCase()));
    if (c.defaultDifficulty) validDiffLower.add(String(c.defaultDifficulty).trim().toLowerCase());
    (s.leaderboardHolograms || []).forEach(h => {
      const hid = String(h && h.hologramId || '').trim();
      if (hid) {
        if (lbIds.has(hid)) err(`Duplicate leaderboardHologramId: ${hid}`, 'facilities');
        lbIds.add(hid);
      }
      const metricNorm = String(h.metric || '').trim().toLowerCase().replace(/-/g, '_');
      if (!LEADERBOARD_METRICS.has(metricNorm)) err(`Leaderboard hologram ${hid} has invalid metric: ${h.metric}`, 'facilities');
      const periodNorm = String(h.period || '').trim().toLowerCase();
      if (periodNorm && !STAT_PERIODS.has(periodNorm)) err(`Leaderboard hologram ${hid} has invalid period: ${h.period}`, 'facilities');
      const diff = String(h.difficultyId || '').trim();
      if (diff && diff !== '*' && !validDiffLower.has(diff.toLowerCase())) {
        err(`Leaderboard hologram ${hid} references missing difficultyId: ${diff}`, 'facilities');
      }
      checkLocation(`Leaderboard hologram ${hid}`, h.location, 'facilities');
    });

    // --- Scripted Interactions ---
    const siIds = new Set();
    const randomGroupCounts = {};
    (s.scriptedInteractions || []).forEach(si => {
      const sid = String(si && si.interactionId || '').trim();
      if (sid) {
        if (siIds.has(sid)) err(`Duplicate scripted interactionId: ${sid}`, 'facilities');
        siIds.add(sid);
      }
      if (si.areaId && !areaIds.has(si.areaId)) err(`Scripted interaction ${sid} references missing areaId: ${si.areaId}`, 'facilities');
      checkLocation(`Interaction ${sid}`, si.location, 'facilities');
      const allActions = [...(si.actions || []), ...(si.wrongActions || [])];
      allActions.forEach((act, idx) => {
        const atype = String(act.type || '').trim().toUpperCase();
        if (atype === 'RANDOM_GOLD' && ((act.minAmount ?? 0) < 0 || (act.maxAmount ?? 0) < (act.minAmount ?? 0))) {
          err(`Scripted interaction ${sid} action[${idx}] has invalid random Gold range.`, 'facilities');
        }
        if (atype === 'POTION') {
          if (!String(act.effect || act.value || '').trim()) err(`Scripted interaction ${sid} action[${idx}] POTION requires effect.`, 'facilities');
          if ((act.durationTicks ?? 0) <= 0) err(`Scripted interaction ${sid} action[${idx}] POTION requires durationTicks > 0 (was ${act.durationTicks}).`, 'facilities');
        }
        if (atype === 'SOUND' && !String(act.sound || act.value || '').trim()) {
          err(`Scripted interaction ${sid} action[${idx}] SOUND requires sound.`, 'facilities');
        }
        if (atype === 'TELEPORT') {
          checkLocation(`Interaction ${sid} action[${idx}] destination`, act.destination, 'facilities');
        }
      });
      if (si.enabled !== false && String(si.randomGroup || '').trim()) {
        const g = String(si.randomGroup).trim();
        randomGroupCounts[g] = (randomGroupCounts[g] || 0) + 1;
      }
    });
    Object.entries(randomGroupCounts).forEach(([g, count]) => {
      if (count < 2) err(`Scripted randomGroup ${g} must contain at least two enabled interactions.`, 'facilities');
    });

    // --- Fixed Spawns in Rounds ---
    (c.rounds || []).forEach(r => {
      (r.waves || []).forEach(w => {
        (w.entries || []).forEach(e => {
          const fs = e.fixedSpawn;
          if (!fs) return;
          if (!fs.areaId || !areaIds.has(fs.areaId)) err(`Fixed spawn for ${e.mobId} references missing areaId: ${fs.areaId}`, 'rounds');
          if (!(fs.locations || []).length) err(`Round ${r.roundNumber} mob ${e.mobId} fixedSpawn.locations must not be empty.`, 'rounds');
          (fs.locations || []).forEach((loc, idx) => checkLocation(`Fixed spawn ${e.mobId}[${idx}]`, loc, 'rounds'));
        });
      });
    });

    // --- AI Graph ---
    const graph = s.aiGraph;
    if (graph && graph.enabled !== false) {
      const nodes = graph.nodes || [];
      const edges = graph.edges || [];
      const settings = graph.settings || {};
      if (typeof settings.localPathChaseRange === 'number' && typeof settings.directChaseRange === 'number' &&
          settings.localPathChaseRange < settings.directChaseRange) {
        warn(`aiGraph.settings.localPathChaseRange (${settings.localPathChaseRange}) is less than directChaseRange (${settings.directChaseRange}).`, 'spatial');
      }
      if (!nodes.length && !edges.length) {
        warn('AI Graph is enabled but has no nodes or edges.', 'spatial');
      } else {
        const nodeIds = new Set();
        const dupNodes = new Set();
        const nodesMap = {};
        nodes.forEach(n => {
          const nid = String(n && n.id || '').trim();
          if (nid) {
            if (nodeIds.has(nid)) dupNodes.add(nid);
            nodeIds.add(nid);
            if (!nodesMap[nid]) nodesMap[nid] = n;
          }
          checkLocation(`AI Node ${nid}`, n.location, 'spatial');
          if (n.areaId && !areaIds.has(n.areaId)) err(`AI Node ${nid} references missing areaId: ${n.areaId}`, 'spatial');
        });
        dupNodes.forEach(nid => err(`Duplicate AI Node ID: ${nid}`, 'spatial'));

        const connected = new Set();
        edges.forEach(edge => {
          if (!edge.from || !edge.to) return;
          connected.add(edge.from);
          connected.add(edge.to);
          if (edge.from === edge.to) err(`AI Edge ${edge.from} -> ${edge.to} must not connect a node to itself.`, 'spatial');
          const fn = nodesMap[edge.from];
          const tn = nodesMap[edge.to];
          if (!fn) err(`AI Edge references missing fromNode: ${edge.from}`, 'spatial');
          if (!tn) err(`AI Edge references missing toNode: ${edge.to}`, 'spatial');
          if (fn && tn) {
            const fw = String((fn.location && fn.location.world) || mapWorld).trim();
            const tw = String((tn.location && tn.location.world) || mapWorld).trim();
            if (fw !== tw) err(`AI Edge from ${edge.from} to ${edge.to} crosses worlds (${fw} -> ${tw}).`, 'spatial');
            const fl = fn.location || {};
            const tl = tn.location || {};
            const dy = Math.abs((fl.y || 0) - (tl.y || 0));
            if (dy > 3.0) warn(`AI Edge from ${edge.from} to ${edge.to} has large height difference (Y difference = ${dy})`, 'spatial');
            const dx = (fl.x || 0) - (tl.x || 0);
            const dy2 = (fl.y || 0) - (tl.y || 0);
            const dz = (fl.z || 0) - (tl.z || 0);
            const dist = Math.sqrt(dx * dx + dy2 * dy2 + dz * dz);
            if (dist > 25.0) warn(`AI Edge from ${edge.from} to ${edge.to} is very long (${dist.toFixed(1)} blocks)`, 'spatial');
            if (dist < 0.5) warn(`AI Nodes ${edge.from} and ${edge.to} are extremely close (${dist.toFixed(2)} blocks)`, 'spatial');
          }
          if (edge.requiredOpenDoor != null && !doorIds.has(edge.requiredOpenDoor)) {
            err(`AI Edge from ${edge.from} to ${edge.to} references missing requiredOpenDoor: ${edge.requiredOpenDoor}`, 'spatial');
          }
          if (edge.requiredOpenArea != null && !areaIds.has(edge.requiredOpenArea)) {
            err(`AI Edge from ${edge.from} to ${edge.to} references missing requiredOpenArea: ${edge.requiredOpenArea}`, 'spatial');
          }
        });

        const boundNodeIds = new Set();
        (graph.windowExitBindings || []).forEach(b => {
          if (!b.windowId || !b.nodeId) return;
          if (!windowIds.has(b.windowId)) err(`Window exit binding references missing windowId: ${b.windowId}`, 'spatial');
          if (!nodeIds.has(b.nodeId)) {
            err(`Window exit binding references missing nodeId: ${b.nodeId}`, 'spatial');
          } else {
            boundNodeIds.add(b.nodeId);
            const node = nodesMap[b.nodeId];
            if (node && !(node.tags || []).includes('WINDOW_EXIT')) {
              err(`AI Node ${b.nodeId} is bound to window ${b.windowId} but lacks WINDOW_EXIT tag.`, 'spatial');
            }
          }
        });

        nodes.forEach(n => {
          if ((n.tags || []).includes('WINDOW_EXIT')) {
            if (!boundNodeIds.has(n.id)) err(`AI Node ${n.id} has WINDOW_EXIT tag but is not bound to any window.`, 'spatial');
            if (!connected.has(n.id)) err(`Isolated WINDOW_EXIT node has no edges connected: ${n.id}`, 'spatial');
          }
        });
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
