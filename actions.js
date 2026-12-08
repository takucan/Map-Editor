'use strict';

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
    const idKey = ['areas', 'doors', 'windows', 'mobSpawns', 'shops', 'powerSwitches', 'teamMachines', 'ultimateMachines', 'luckyChests', 'leaderboardHolograms', 'scriptedInteractions', 'roundTerrainEvents', 'terrains', 'terrainTemplates', 'mobs', 'motionStyles', 'weapons', 'perks', 'skills', 'powerUps', 'armorTiers', 'effectPresets', 'terrainEffectPresets'].find(x => x === key);
    if (idKey) {
      const fieldMap = { areas: 'areaId', doors: 'doorId', windows: 'windowId', mobSpawns: 'spawnId', shops: 'shopId', powerSwitches: 'switchId', teamMachines: 'machineId', ultimateMachines: 'machineId', luckyChests: 'chestId', leaderboardHolograms: 'hologramId', scriptedInteractions: 'interactionId', roundTerrainEvents: 'eventId', terrains: 'specId', terrainTemplates: 'templateId', mobs: 'mobId', motionStyles: 'styleId', weapons: 'weaponId', perks: 'perkId', skills: 'skillId', powerUps: 'powerUpId', armorTiers: 'tier', effectPresets: 'presetId', terrainEffectPresets: 'presetId' };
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
  if (act === 'apply-terrain-preset') {
    const path = el.dataset.path, preset = el.dataset.preset;
    mutate(() => {
      const cur = pathGet(state.project, path) || defaultTerrainSpecObj();
      const base = Object.assign(defaultTerrainSpecObj(), cur);
      base.box = base.box || defaultTerrainSpecObj().box;
      base.template = base.template || defaultTerrainSpecObj().template;
      base.ai = base.ai || { linkedGateId: '', zombieTargetable: false, zombieAttackRange: 2.0, zombieAttackDamage: 10.0, zombieAttackIntervalTicks: 20 };
      if (preset === 'temp_wall') {
        base.sourceType = 'BOX';
        base.box.palette = [{ material: 'OAK_PLANKS', blockData: '', weight: 1 }];
        base.buildOrder = 'INSTANT';
        base.lifecycle = 'DURATION';
        base.durationTicks = 200;
        base.ai.zombieTargetable = false;
      } else if (preset === 'bridge') {
        base.sourceType = 'BOX';
        base.box.palette = [{ material: 'OAK_PLANKS', blockData: '', weight: 1 }];
        base.buildOrder = 'DIRECTIONAL';
        base.stageIntervalTicks = 2;
        base.blocksPerStage = 4;
        base.lifecycle = 'TOGGLE';
        base.ai.zombieTargetable = false;
      } else if (preset === 'barricade') {
        base.sourceType = 'BOX';
        base.box.palette = [{ material: 'STONE_BRICKS', blockData: '', weight: 1 }];
        base.buildOrder = 'INSTANT';
        base.lifecycle = 'DURABILITY';
        base.maxDurability = 100;
        base.repairCost = 50;
        base.repairAmount = 50;
        base.damageStages = [{ maxHealthRatio: 0.5, material: 'CRACKED_STONE_BRICKS', blockData: '' }];
        base.ai.zombieTargetable = true;
        base.ai.zombieAttackRange = 2.0;
        base.ai.zombieAttackDamage = 10.0;
        base.ai.zombieAttackIntervalTicks = 20;
      } else if (preset === 'asset') {
        base.sourceType = 'TEMPLATE';
        if (!base.template.templateId) {
          const firstTpl = spatialArr('terrainTemplates')[0];
          if (firstTpl?.templateId) base.template.templateId = firstTpl.templateId;
        }
        base.template.rotation = 'PLAYER_FACING';
        base.buildOrder = 'INSTANT';
        base.lifecycle = 'DURATION';
        base.durationTicks = 300;
      }
      pathSet(state.project, path, base);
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
  if (act === 'apply-raw-json') {
    const path = el.dataset.path;
    const area = document.getElementById(el.dataset.area);
    const errEl = document.getElementById(el.dataset.err);
    const expectArray = el.dataset.expectArray === '1';
    if (!area || !path) return;
    try {
      const parsed = JSON.parse(area.value);
      if (expectArray && !Array.isArray(parsed)) {
        if (errEl) errEl.textContent = '配列 ([ ... ]) 形式のJSONを入力してください。';
        return;
      }
      if (!expectArray && (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))) {
        if (errEl) errEl.textContent = 'オブジェクト ({ ... }) 形式のJSONを入力してください。';
        return;
      }
      if (errEl) errEl.textContent = '';
      mutate(() => {
        pathSet(state.project, path, parsed);
      });
    } catch (e) {
      if (errEl) errEl.textContent = `JSON構文エラー: ${e.message}`;
    }
    return;
  }
  if (act === 'format-raw-json') {
    const area = document.getElementById(el.dataset.area);
    const errEl = document.getElementById(el.dataset.err);
    if (!area) return;
    try {
      area.value = JSON.stringify(JSON.parse(area.value), null, 2);
      if (errEl) errEl.textContent = '';
    } catch (e) {
      if (errEl) errEl.textContent = `JSON構文エラー: ${e.message}`;
    }
    return;
  }
  if (act === 'copy-raw-json') {
    const area = document.getElementById(el.dataset.area);
    const errEl = document.getElementById(el.dataset.err);
    if (!area) return;
    navigator.clipboard?.writeText(area.value).then(() => {
      if (errEl) { errEl.style.color = '#5eead4'; errEl.textContent = 'クリップボードにコピーしました。'; }
    }).catch(() => {});
    return;
  }
  if (act === 'apply-motion-style-preset') {
    const path = el.dataset.path, preset = el.dataset.preset;
    const baseStep = (over = {}) => ({
      stepId: '', kind: 'IMPULSE', durationTicks: 1, mode: 'SET', blendFactor: 0.35,
      forward: 0.7, right: 0.0, up: 0.35, speedMultiplier: 1.0, preferredRange: 4.0,
      alternateRight: false, flipIntervalTicks: 30,
      keepVelocityY: false, faceTarget: true, lockDirectionOnStart: false, rotateBody: false,
      pausePathfinding: null, suppressVanillaAttack: null, noGravity: false, safeCheck: true,
      stopWhenDistanceLte: 0.0, stopWhenDistanceGte: 0.0, stopOnGround: false,
      onConditionMet: 'NEXT', nextStepId: '', onTimeout: 'NEXT', timeoutStepId: '', transitions: [],
      forwardExpr: '', rightExpr: '', upExpr: '',
      sound: '', soundVolume: 0.8, soundPitch: 1.0,
      particle: '', particleCount: 6, particleColor: '', particleSize: 1.0,
      effectCues: [], actions: [],
      ...over
    });
    const baseEffect = (over = {}) => ({
      kind: 'DAMAGE', amount: 0.0, amountExpr: '', forward: 0.0, right: 0.0, up: 0.0,
      radial: false, velocityMode: 'ADD', applyToSelf: false, effect: '', durationTicks: 60, amplifier: 0,
      count: 1, projectileType: 'SMALL_FIREBALL', projectileSpeed: 1.1, spreadDegrees: 12.0, aimMode: 'TARGET',
      mobId: '', isDecoy: false, varName: '', shape: 'RING',
      particle: '', particleCount: 12, particleColor: '', particleSize: 1.0,
      sound: '', soundVolume: 0.9, soundPitch: 1.0, abilityType: '', weaponId: '',
      ...over
    });
    const baseAction = (over = {}) => ({
      type: 'PIPELINE', trigger: 'ON_START', triggerTick: 0, repeatIntervalTicks: 1, whenExpr: '',
      hitOncePerTarget: true, chance: 1.0, anchor: 'SELF', selector: 'ARC', sortBy: 'NEAREST',
      range: 3.5, rangeExpr: '', radius: 4.0, radiusExpr: '', minRadius: 0.0, minRadiusExpr: '',
      width: 1.4, widthExpr: '', arcDegrees: 120.0, arcDegreesExpr: '',
      offsetForward: 0.0, offsetForwardExpr: '', offsetRight: 0.0, offsetRightExpr: '', offsetUp: 0.0, offsetUpExpr: '',
      maxTargets: 0, requireLineOfSight: false, aimMode: 'TARGET', telegraphShape: 'CIRCLE',
      damage: 0.0, damageMultiplier: 1.8, knockback: 0.7, knockbackUp: 0.25,
      fireTicks: 0, healAmount: 0.0, potionEffects: [], count: 1,
      projectileType: 'SMALL_FIREBALL', projectileSpeed: 1.1, spreadDegrees: 12.0,
      weaponId: '', abilityType: '', mobId: '', durationTicks: 60, swingHand: true,
      sound: '', soundVolume: 0.9, soundPitch: 1.0,
      particle: '', particleCount: 12, particleColor: '', particleSize: 1.0, effectCues: [], effects: [],
      ...over
    });
    const presets = {
      hit_and_run_heavy: {
        displayName: '接近→強撃→ヒット確認分岐', loop: false, defaultIntervalTicks: 60, defaultPower: 1.0,
        suppressVanillaAttack: true, pausePathfinding: false,
        steps: [
          baseStep({ stepId: 'approach', kind: 'NAVIGATE', durationTicks: 50, speedMultiplier: 1.35, forward: 1.0, transitions: [{ whenExpr: 'dist <= 2.8', condition: null, target: 'NEXT', targetStepId: '' }], onTimeout: 'ABORT' }),
          baseStep({ stepId: 'windup', kind: 'STOP_TELEGRAPH', durationTicks: 12, lockDirectionOnStart: true, rotateBody: true, sound: 'ENTITY_RAVAGER_ROAR', soundPitch: 1.5, actions: [
            baseAction({ type: 'PIPELINE', trigger: 'EVERY_TICK', repeatIntervalTicks: 3, anchor: 'SELF', selector: 'NONE', range: 3.6, arcDegrees: 120.0, swingHand: false, effects: [
              baseEffect({ kind: 'PARTICLE_SHAPE', shape: 'ARC', particle: 'FLAME', particleCount: 10 })
            ] })
          ] }),
          baseStep({ stepId: 'strike', kind: 'IMPULSE', durationTicks: 4, forward: 0.45, up: 0.1, faceTarget: false, rotateBody: true, actions: [
            baseAction({ type: 'PIPELINE', trigger: 'ON_START', anchor: 'SELF', selector: 'ARC', range: 3.6, arcDegrees: 130.0, swingHand: true, effects: [
              baseEffect({ kind: 'DAMAGE', amountExpr: 'mob_atk * 2.5' }),
              baseEffect({ kind: 'IMPULSE', forward: 1.1, up: 0.35 }),
              baseEffect({ kind: 'PARTICLE_SHAPE', shape: 'ARC', particle: 'SWEEP_ATTACK', particleCount: 8 }),
              baseEffect({ kind: 'SOUND', sound: 'ENTITY_PLAYER_ATTACK_CRIT' })
            ] })
          ] }),
          baseStep({ stepId: 'retreat', kind: 'IMPULSE', durationTicks: 10, forward: -0.95, up: 0.35, faceTarget: true, sound: 'ENTITY_SLIME_JUMP', particle: 'CLOUD', particleCount: 8 })
        ]
      },
      delayed_locked_aoe: {
        displayName: 'ターゲット位置ロック→遅延爆破', loop: false, defaultIntervalTicks: 70, defaultPower: 1.0,
        suppressVanillaAttack: true, pausePathfinding: false,
        steps: [
          baseStep({ stepId: 'lock_and_warn', kind: 'STOP_TELEGRAPH', durationTicks: 18, rotateBody: true, actions: [
            baseAction({ type: 'PIPELINE', trigger: 'ON_START', anchor: 'TARGET', selector: 'NONE', swingHand: false, effects: [
              baseEffect({ kind: 'LOCK_POINT' }),
              baseEffect({ kind: 'SOUND', sound: 'BLOCK_BEACON_ACTIVATE', soundPitch: 1.4 })
            ] }),
            baseAction({ type: 'PIPELINE', trigger: 'EVERY_TICK', repeatIntervalTicks: 2, anchor: 'LOCKED_POINT', selector: 'NONE', radius: 3.5, swingHand: false, effects: [
              baseEffect({ kind: 'PARTICLE_SHAPE', shape: 'RING', particle: 'FLAME', particleCount: 18 })
            ] })
          ] }),
          baseStep({ stepId: 'detonate', kind: 'IDLE', durationTicks: 4, actions: [
            baseAction({ type: 'PIPELINE', trigger: 'ON_START', anchor: 'LOCKED_POINT', selector: 'RING', radius: 3.5, swingHand: true, effects: [
              baseEffect({ kind: 'DAMAGE', amountExpr: 'mob_atk * 2.8' }),
              baseEffect({ kind: 'IMPULSE', forward: 1.0, up: 0.5, radial: true }),
              baseEffect({ kind: 'IGNITE', durationTicks: 60 }),
              baseEffect({ kind: 'PARTICLE_SHAPE', shape: 'RING', particle: 'EXPLOSION', particleCount: 14 }),
              baseEffect({ kind: 'SOUND', sound: 'ENTITY_GENERIC_EXPLODE' })
            ] })
          ] })
        ]
      },
      expanding_wave: {
        displayName: '拡大衝撃波リング (数式半径)', loop: false, defaultIntervalTicks: 75, defaultPower: 1.0,
        suppressVanillaAttack: true, pausePathfinding: true,
        steps: [
          baseStep({ stepId: 'wave', kind: 'IDLE', durationTicks: 20, actions: [
            baseAction({ type: 'PIPELINE', trigger: 'EVERY_TICK', repeatIntervalTicks: 1, hitOncePerTarget: true, anchor: 'SELF', selector: 'RING', minRadiusExpr: 't * 7.0', radiusExpr: 't * 7.0 + 1.5', swingHand: false, effects: [
              baseEffect({ kind: 'DAMAGE', amountExpr: 'mob_atk * 2.0' }),
              baseEffect({ kind: 'IMPULSE', forward: 0.9, up: 0.4, radial: true }),
              baseEffect({ kind: 'PARTICLE_SHAPE', shape: 'RING', particle: 'SOUL_FIRE_FLAME', particleCount: 24 })
            ] })
          ] })
        ]
      },
      jump_slam_shockwave: {
        displayName: '跳躍スタンプ衝撃波', loop: false, defaultIntervalTicks: 70, defaultPower: 1.0,
        suppressVanillaAttack: true, pausePathfinding: false,
        steps: [
          baseStep({ stepId: 'leap', kind: 'IMPULSE', durationTicks: 30, forward: 0.75, up: 0.85, stopOnGround: true, sound: 'ENTITY_SLIME_JUMP', particle: 'CLOUD', particleCount: 10 }),
          baseStep({ stepId: 'slam', kind: 'STOP_TELEGRAPH', durationTicks: 10, actions: [
            baseAction({ type: 'AOE_SLAM', trigger: 'ON_START', radius: 4.8, minRadius: 0.0, damageMultiplier: 2.2, knockback: 1.1, knockbackUp: 0.5, sound: 'ENTITY_GENERIC_EXPLODE', particle: 'EXPLOSION', particleCount: 20 })
          ] })
        ]
      },
      telegraph_dash: {
        displayName: '溜め→貫通突進', loop: false, defaultIntervalTicks: 55, defaultPower: 1.0,
        suppressVanillaAttack: true, pausePathfinding: false,
        steps: [
          baseStep({ stepId: 'charge', kind: 'STOP_TELEGRAPH', durationTicks: 14, lockDirectionOnStart: true, rotateBody: true, sound: 'ENTITY_RAVAGER_ROAR', soundPitch: 1.6, particle: 'FLAME', particleCount: 6, actions: [
            baseAction({ type: 'TELEGRAPH', trigger: 'EVERY_TICK', repeatIntervalTicks: 3, telegraphShape: 'LINE', range: 8.0, particle: 'FLAME', particleCount: 14, swingHand: false })
          ] }),
          baseStep({ stepId: 'dash', kind: 'VELOCITY', durationTicks: 10, forward: 1.25, right: 0.0, up: 0.05, keepVelocityY: true, faceTarget: false, rotateBody: true, sound: 'ENTITY_RAVAGER_ROAR', soundPitch: 1.2, particle: 'CLOUD', particleCount: 8, actions: [
            baseAction({ type: 'MELEE_STRIKE', trigger: 'EVERY_TICK', repeatIntervalTicks: 1, hitOncePerTarget: true, range: 2.4, arcDegrees: 360.0, damageMultiplier: 2.0, knockback: 1.2, knockbackUp: 0.35, sound: 'ENTITY_PLAYER_ATTACK_KNOCKBACK', particle: 'CRIT', particleCount: 10 })
          ] })
        ]
      },
      orbit_strafe: {
        displayName: '軌道旋回ストレイフ', loop: true, defaultIntervalTicks: 20, defaultPower: 1.0,
        steps: [
          baseStep({ kind: 'ORBIT', durationTicks: 60, mode: 'BLEND', blendFactor: 0.45, forward: 0.08, right: 0.32, up: 0.0, alternateRight: true, flipIntervalTicks: 30, keepVelocityY: true })
        ]
      },
      behind_blink: {
        displayName: '背後ワープ強襲', loop: false, defaultIntervalTicks: 60, defaultPower: 1.0,
        steps: [
          baseStep({ kind: 'TELEPORT', durationTicks: 1, forward: 4.5, right: 1.2, up: 0.0, alternateRight: true, safeCheck: true, sound: 'ENTITY_ENDERMAN_TELEPORT', particle: 'PORTAL', particleCount: 14 }),
          baseStep({ kind: 'IMPULSE', durationTicks: 1, forward: 0.65, right: 0.0, up: 0.25 })
        ]
      },
      hover_wave: {
        displayName: '空中ホバー波状', loop: true, defaultIntervalTicks: 20, defaultPower: 1.0,
        steps: [
          baseStep({ kind: 'FORMULA_VELOCITY', durationTicks: 40, mode: 'SET', forwardExpr: '0.24', rightExpr: 'sin(step_sec*4)*0.28', upExpr: '0.04 + cos(step_sec*5)*0.06', particle: 'SOUL_FIRE_FLAME', particleCount: 2 })
        ]
      },
      feint_zigzag: {
        displayName: 'フェイント切り返し2連', loop: false, defaultIntervalTicks: 45, defaultPower: 1.0,
        steps: [
          baseStep({ kind: 'IMPULSE', durationTicks: 8, mode: 'ADD', forward: 0.2, right: 0.55, up: 0.15, alternateRight: true }),
          baseStep({ kind: 'IMPULSE', durationTicks: 1, mode: 'ADD', forward: 0.5, right: -0.55, up: 0.2, alternateRight: true })
        ]
      }
    };
    const p = presets[preset];
    if (p) {
      mutate(() => {
        const obj = pathGet(state.project, path);
        if (obj && typeof obj === 'object') Object.assign(obj, p);
      });
    }
    return;
  }
  if (act === 'toggle-particle-formula') {
    const path = el.dataset.path;
    const enable = el.dataset.enable === 'true';
    mutate(() => {
      const obj = pathGet(state.project, path);
      if (!obj || typeof obj !== 'object') return;
      obj.formulaEnabled = enable;
      if (enable) {
        if (!obj.formulaX && !obj.formulaY && !obj.formulaZ) {
          obj.formulaSpace = obj.formulaSpace || 'RELATIVE';
          obj.formulaSamples = obj.formulaSamples || 24;
          obj.formulaX = 'cos(angle)*2.0';
          obj.formulaY = '0.2';
          obj.formulaZ = 'sin(angle)*2.0';
        }
      } else {
        obj.formulaX = '';
        obj.formulaY = '';
        obj.formulaZ = '';
      }
    });
    return;
  }
  if (act === 'apply-particle-formula-preset') {
    const path = el.dataset.path, preset = el.dataset.preset;
    const presets = {
      ring: { formulaEnabled: true, formulaSpace: 'RELATIVE', formulaSamples: 24, formulaX: 'cos(angle)*2.2', formulaY: '0.15', formulaZ: 'sin(angle)*2.2' },
      helix: { formulaEnabled: true, formulaSpace: 'RELATIVE', formulaSamples: 16, formulaX: 'cos(angle + sec*4)*1.2', formulaY: 'u*2.4', formulaZ: 'sin(angle + sec*4)*1.2' },
      laser: { formulaEnabled: true, formulaSpace: 'ABSOLUTE', formulaSamples: 20, formulaX: 'pex + pdx*(u*12)', formulaY: 'pey + pdy*(u*12)', formulaZ: 'pez + pdz*(u*12)' },
      beam: { formulaEnabled: true, formulaSpace: 'ABSOLUTE', formulaSamples: 20, formulaX: 'lerp(pex, zx, u)', formulaY: 'lerp(pey, zy+1.0, u)', formulaZ: 'lerp(pez, zz, u)' },
      ripple: { formulaEnabled: true, formulaSpace: 'RELATIVE', formulaSamples: 28, formulaX: 'cos(angle)*(0.5 + t*4)', formulaY: '0.1', formulaZ: 'sin(angle)*(0.5 + t*4)' }
    };
    const p = presets[preset];
    if (p) {
      mutate(() => {
        const obj = pathGet(state.project, path);
        if (obj && typeof obj === 'object') Object.assign(obj, p);
      });
    }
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
      SPAWN_AT_TARGET: { type: 'SPAWN_AT_TARGET', trigger: 'PROJECTILE_HIT', count: 1 },
      LUNGE: { type: 'LUNGE', trigger: 'TICK', amount: 1.1, distance: 10, cooldownTicks: 80 },
      PULL_TARGET: { type: 'PULL_TARGET', trigger: 'TICK', radius: 10, amount: 1.0, cooldownTicks: 100 },
      SHOCKWAVE_JUMP: { type: 'SHOCKWAVE_JUMP', trigger: 'TICK', radius: 5, damage: 4, amount: 0.9, cooldownTicks: 100 },
      BACKSTEP: { type: 'BACKSTEP', trigger: 'DAMAGE', amount: 0.9, distance: 6, cooldownTicks: 60 }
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
