/**
 * Story, NPC, Variable & Round-Branching editor module for Zombies Map Editor.
 *
 * Designed to stay approachable on first visit (simple cards, clear Japanese labels,
 * live condition summaries) while remaining deeply extensible via nested condition
 * trees, choices, and action pipelines.
 */

const STORY_VAR_TYPE_CHOICES = [
  ['NUMBER', '数値 (例: 好感度, カウント, スコア)'],
  ['FLAG', 'フラグ (true / false)'],
  ['STRING', '文字列 (例: ルート名 "A" / "B")']
];

const STORY_VAR_SCOPE_CHOICES = [
  ['ARENA', 'チーム共通 (ARENA)'],
  ['PLAYER', 'プレイヤー個人別 (PLAYER)']
];

const STORY_ONE_TIME_CHOICES = [
  ['NONE', '何度でも反応'],
  ['PLAYER', 'プレイヤーごとに1回限り'],
  ['ARENA', '試合中チーム全体で1回限り']
];

const STORY_LISTENER_MODE_CHOICES = [
  ['ON_ENTER_TRUE', '条件がOFF→ONになった瞬間のみ (ON_ENTER_TRUE)'],
  ['ON_VALUE_CHANGE', '値が変化して条件一致するたび (ON_VALUE_CHANGE)'],
  ['ON_CHANGE', '代入されるたび条件一致で毎回発動 (ON_CHANGE)']
];

const EVENT_LISTENER_TYPE_CHOICES = [
  ['VARIABLE_CHANGE', '変数が変化したとき (VARIABLE_CHANGE)'],
  ['GAME_START', '試合が開始したとき (GAME_START)'],
  ['ROUND_START', 'ラウンドが開始したとき (ROUND_START)'],
  ['ROUND_CLEAR', 'ラウンドをクリアしたとき (ROUND_CLEAR)'],
  ['TIMER_INTERVAL', '一定間隔ごと・定期実行 (TIMER_INTERVAL)'],
  ['PLAYER_JUMP', 'プレイヤーがジャンプしたとき (PLAYER_JUMP)'],
  ['PLAYER_SNEAK_START', 'スニーク開始したとき (PLAYER_SNEAK_START)'],
  ['PLAYER_SNEAK_END', 'スニーク解除したとき (PLAYER_SNEAK_END)'],
  ['PLAYER_SPRINT_START', 'ダッシュ開始したとき (PLAYER_SPRINT_START)'],
  ['PLAYER_DAMAGED', 'プレイヤーがダメージを受けたとき (PLAYER_DAMAGED)'],
  ['PLAYER_DOWN', 'プレイヤーがダウンしたとき (PLAYER_DOWN)'],
  ['PLAYER_DEAD', 'プレイヤーが完全死亡したとき (PLAYER_DEAD)'],
  ['PLAYER_REVIVE', '味方を蘇生したとき (PLAYER_REVIVE)'],
  ['PLAYER_ENTER_AREA', 'プレイヤーがエリアに入ったとき (PLAYER_ENTER_AREA)'],
  ['PLAYER_LEAVE_AREA', 'プレイヤーがエリアから出たとき (PLAYER_LEAVE_AREA)'],
  ['MOB_KILL', 'モブを倒したとき (MOB_KILL)'],
  ['MOB_DAMAGED', 'モブがダメージを受けたとき (MOB_DAMAGED)'],
  ['MOB_HEALTH_BELOW', 'モブHPが指定%以下になったとき (MOB_HEALTH_BELOW)'],
  ['HEADSHOT', 'ヘッドショットを当てたとき (HEADSHOT)'],
  ['WEAPON_FIRE', '銃を発射したとき (WEAPON_FIRE)'],
  ['SKILL_USE', 'スキルを使用したとき (SKILL_USE)'],
  ['DOOR_OPENED', 'ドアが開放されたとき (DOOR_OPENED)'],
  ['AREA_UNLOCKED', 'エリアが解放されたとき (AREA_UNLOCKED)'],
  ['POWER_ENABLED', '電源がONになったとき (POWER_ENABLED)'],
  ['SHOP_PURCHASE', 'ショップで購入したとき (SHOP_PURCHASE)'],
  ['POWERUP_COLLECT', 'パワーアップを取得したとき (POWERUP_COLLECT)'],
  ['BARRICADE_REPAIR', 'バリケードを修理したとき (BARRICADE_REPAIR)'],
  ['MOB_BREACH', 'モブが侵入敗北ゾーンに入ったとき (MOB_BREACH)'],
  ['OBJECTIVE_DAMAGED', 'ゾンビ目標地点が被弾したとき (OBJECTIVE_DAMAGED)'],
  ['OBJECTIVE_DESTROYED', 'ゾンビ目標地点が破壊されたとき (OBJECTIVE_DESTROYED)'],
  ['NPC_INTERACT', 'NPCに話しかけたとき (NPC_INTERACT)'],
  ['NPC_ATTACKED', 'NPCが攻撃されたとき (NPC_ATTACKED)'],
  ['NPC_DEFEATED', 'NPCが倒されたとき (NPC_DEFEATED)'],
  ['WAVE_SPAWN', 'ウェーブが出現したとき (WAVE_SPAWN)'],
  ['WAVE_CLEAR', 'ウェーブを全滅させたとき (WAVE_CLEAR)'],
  ['TURRET_MOUNT', '固定砲台に搭乗したとき (TURRET_MOUNT)'],
  ['CUSTOM_EVENT', 'カスタムイベントが発火したとき (CUSTOM_EVENT)']
];

const EVENT_LISTENER_FILTER_META = {
  ROUND_START: { label: '対象ラウンド番号 (空で全R)', placeholder: '1, 5, 10' },
  ROUND_CLEAR: { label: '対象ラウンド番号 (空で全R)', placeholder: '1, 5, 10' },
  PLAYER_ENTER_AREA: { label: '対象エリアID (空で全エリア)', placeholder: 'boss_room, alley' },
  PLAYER_LEAVE_AREA: { label: '対象エリアID (空で全エリア)', placeholder: 'boss_room, alley' },
  AREA_UNLOCKED: { label: '対象エリアID (空で全エリア)', placeholder: 'office, rooftop' },
  DOOR_OPENED: { label: '対象ドアID (空で全ドア)', placeholder: 'door_1' },
  MOB_KILL: { label: '対象モブID (空で全モブ)', placeholder: 'boss_zombie, normal_zombie' },
  MOB_DAMAGED: { label: '対象モブID (空で全モブ)', placeholder: 'boss_zombie' },
  MOB_HEALTH_BELOW: { label: '対象モブID (空で全モブ)', placeholder: 'boss_zombie' },
  HEADSHOT: { label: '対象モブID (空で全モブ)', placeholder: 'normal_zombie' },
  WEAPON_FIRE: { label: '対象武器ID (空で全武器)', placeholder: 'pistol, sniper' },
  SKILL_USE: { label: '対象スキルID (空で全スキル)', placeholder: 'heal, turret_skill' },
  SHOP_PURCHASE: { label: '対象ショップID (空で全ショップ)', placeholder: 'shop_1' },
  POWERUP_COLLECT: { label: '対象パワーアップID (空で全種)', placeholder: 'max_ammo, insta_kill' },
  BARRICADE_REPAIR: { label: '対象窓ID (空で全窓)', placeholder: 'window_1' },
  MOB_BREACH: { label: '対象侵入ゾーンID (空で全ゾーン)', placeholder: 'breach_1' },
  OBJECTIVE_DAMAGED: { label: '対象目標地点ID (空で全目標)', placeholder: 'objective_1' },
  OBJECTIVE_DESTROYED: { label: '対象目標地点ID (空で全目標)', placeholder: 'objective_1' },
  NPC_INTERACT: { label: '対象NPC ID (空で全NPC)', placeholder: 'npc_1' },
  NPC_ATTACKED: { label: '対象NPC ID (空で全NPC)', placeholder: 'npc_1' },
  NPC_DEFEATED: { label: '対象NPC ID (空で全NPC)', placeholder: 'npc_1' },
  TURRET_MOUNT: { label: '対象固定砲台ID (空で全砲台)', placeholder: 'mg_1' },
  CUSTOM_EVENT: { label: 'イベント名 (DISPATCH_EVENTのID)', placeholder: 'phase_2' }
};

function eventTypeShortLabel(type) {
  const found = EVENT_LISTENER_TYPE_CHOICES.find(([k]) => k === String(type || '').toUpperCase());
  return found ? found[1].replace(/\s*\([^)]*\)$/, '') : (type || '未設定');
}

const STORY_ACTION_TYPE_CHOICES = [
  ['SET_VAR', '変数に値を代入 (SET_VAR)'],
  ['ADD_VAR', '数値変数に加算 (ADD_VAR)'],
  ['SUB_VAR', '数値変数から減算 (SUB_VAR)'],
  ['MUL_VAR', '数値変数に乗算 (MUL_VAR)'],
  ['DIV_VAR', '数値変数を除算 (DIV_VAR)'],
  ['MOD_VAR', '数値変数の剰余 (MOD_VAR)'],
  ['RANDOM_VAR', '変数に乱数を代入 (RANDOM_VAR)'],
  ['CLAMP_VAR', '変数を範囲内に制限 (CLAMP_VAR)'],
  ['COPY_VAR', '変数を別変数へコピー (COPY_VAR)'],
  ['TOGGLE_VAR', 'フラグ変数を反転 (TOGGLE_VAR)'],
  ['RESET_VAR', '変数を初期値に戻す (RESET_VAR)'],
  ['MESSAGE', '対象者へチャット送信 (MESSAGE)'],
  ['BROADCAST', '全員へチャット送信 (BROADCAST)'],
  ['ACTIONBAR', 'アクションバー表示 (ACTIONBAR)'],
  ['TITLE', 'タイトル演出表示 (TITLE)'],
  ['SOUND', '効果音を再生 (SOUND)'],
  ['PLAY_PARTICLE', 'パーティクル演出 (PLAY_PARTICLE / 数式可)'],
  ['SHOW_BOSSBAR', 'ボスバー表示 (SHOW_BOSSBAR)'],
  ['HIDE_BOSSBAR', 'ボスバー非表示 (HIDE_BOSSBAR)'],
  ['GIVE_GOLD', 'ゴールド付与 (GIVE_GOLD)'],
  ['RANDOM_GOLD', 'ランダムゴールド付与 (RANDOM_GOLD)'],
  ['TAKE_GOLD', 'ゴールド消費 (TAKE_GOLD)'],
  ['GIVE_WEAPON', '武器を付与 (GIVE_WEAPON)'],
  ['TAKE_WEAPON', '武器を没収 (TAKE_WEAPON)'],
  ['GIVE_SKILL', 'スキルを付与 (GIVE_SKILL)'],
  ['GIVE_PERK', 'パークを付与 (GIVE_PERK)'],
  ['REFILL_AMMO', '弾薬全補充 (REFILL_AMMO)'],
  ['SET_ROLE', '役職を変更 (SET_ROLE)'],
  ['POTION', 'ポーション効果付与 (POTION)'],
  ['CLEAR_POTION', 'ポーション効果解除 (CLEAR_POTION)'],
  ['HEAL_PLAYER', 'プレイヤーHP回復 (HEAL_PLAYER)'],
  ['DAMAGE_PLAYER', 'プレイヤーにダメージ (DAMAGE_PLAYER)'],
  ['REVIVE_PLAYER', 'ダウン中プレイヤーを蘇生 (REVIVE_PLAYER)'],
  ['LIGHTNING', '落雷演出＆ダメージ (LIGHTNING)'],
  ['EXPLOSION', '爆発演出＆ダメージ (EXPLOSION)'],
  ['AOE_DAMAGE', '周囲モブへ範囲ダメージ (AOE_DAMAGE)'],
  ['KNOCKBACK', '周囲モブを吹き飛ばす (KNOCKBACK)'],
  ['DASH', '前方へダッシュ移動 (DASH)'],
  ['RUN_EFFECT_PRESET', '効果プリセット発動 (RUN_EFFECT_PRESET)'],
  ['TELEPORT', 'テレポート (TELEPORT)'],
  ['OPEN_DOOR', 'ドアを強制開放 (OPEN_DOOR)'],
  ['UNLOCK_AREA', 'エリアを解放 (UNLOCK_AREA)'],
  ['ENABLE_POWER', '電源をONにする (ENABLE_POWER)'],
  ['PLACE_TERRAIN', '地形を設置・発動 (PLACE_TERRAIN)'],
  ['TOGGLE_TERRAIN', '地形の設置/撤去を切替 (TOGGLE_TERRAIN)'],
  ['REVERT_TERRAIN', '地形を撤去・復元 (REVERT_TERRAIN)'],
  ['PLACE_TURRET', '自動タレットを設置 (PLACE_TURRET)'],
  ['SPAWN_MOB', 'モブを召喚 (SPAWN_MOB)'],
  ['KILL_MOBS', 'モブを強制撃破 (KILL_MOBS)'],
  ['BUFF_MOBS', 'モブにポーション付与 (BUFF_MOBS)'],
  ['HEAL_OBJECTIVE', '目標地点HPを回復 (HEAL_OBJECTIVE)'],
  ['DAMAGE_OBJECTIVE', '目標地点にダメージ (DAMAGE_OBJECTIVE)'],
  ['SET_TIME', 'ワールド時刻を変更 (SET_TIME)'],
  ['SET_WEATHER', '天候を変更 (SET_WEATHER)'],
  ['SET_NPC_SKIN', 'NPCのスキンを変更 (SET_NPC_SKIN)'],
  ['SET_NPC_NAME', 'NPCの表示名を変更 (SET_NPC_NAME)'],
  ['TELEPORT_NPC', 'NPCをテレポート (TELEPORT_NPC)'],
  ['NPC_SAY', 'NPCとしてセリフ発言 (NPC_SAY)'],
  ['DISPATCH_EVENT', 'カスタムイベントを発火 (DISPATCH_EVENT)'],
  ['TRIGGER_VICTORY', 'ゲーム勝利を発動 (TRIGGER_VICTORY)'],
  ['TRIGGER_DEFEAT', 'ゲーム敗北を発動 (TRIGGER_DEFEAT)']
];

function storyVarChoices(blankLabel = '-- 変数を選択 (または直接入力) --') {
  const vars = contentArr('variables').filter(v => v && v.key);
  return [['', blankLabel], ...vars.map(v => [v.key, `${v.displayName || v.key} (${v.key})`])];
}

function objectiveChoices(blankLabel = '-- 目標地点を選択 --') {
  return [['', blankLabel], ...spatialArr('zombieObjectives').filter(o => o && o.objectiveId).map(o => [o.objectiveId, `${o.displayName || o.objectiveId} (${o.objectiveId})`])];
}

function defaultStoryVariable() {
  return {
    key: nextId('var', contentArr('variables').map(x => x.key)),
    displayName: '新しい変数',
    valueType: 'NUMBER',
    initialValue: '0',
    scope: 'ARENA',
    description: ''
  };
}

function defaultEventListener(eventType = 'VARIABLE_CHANGE') {
  const firstVar = contentArr('variables')[0]?.key || '';
  const isVar = eventType === 'VARIABLE_CHANGE';
  const cond = isVar ? Object.assign(defaultConditionNode('VAR_NUMBER'), { targetId: firstVar, value: 1 }) : null;
  return {
    listenerId: nextId('listener', contentArr('eventListeners').map(x => x.listenerId)),
    label: '新しいイベントリスナー',
    enabled: true,
    eventType,
    watchKeys: isVar && firstVar ? [firstVar] : [],
    triggerMode: 'ON_ENTER_TRUE',
    filterIds: [],
    intervalTicks: 20,
    condition: cond,
    oneTimeScope: 'NONE',
    cooldownTicks: 0,
    actions: [defaultStoryAction(isVar ? 'BROADCAST' : 'ADD_VAR')]
  };
}

function defaultVariableListener() {
  return defaultEventListener('VARIABLE_CHANGE');
}

function defaultStoryAction(type = 'SET_VAR') {
  return {
    type,
    targetId: contentArr('variables')[0]?.key || '',
    value: type === 'SET_VAR' ? '1' : '',
    extra: '',
    amount: type === 'ADD_VAR' || type === 'SUB_VAR' ? 1 : 0,
    durationTicks: 100,
    amplifier: 0,
    delayTicks: 0,
    destination: null,
    condition: null
  };
}

function defaultNpcDialogueChoice() {
  return {
    choiceId: `choice_${Math.random().toString(36).slice(2, 7)}`,
    label: 'はい、協力する',
    hoverText: 'クリックしてこのルートを選ぶ',
    condition: null,
    responseLines: ['ありがとう！ルートが進んだぞ。'],
    actions: [defaultStoryAction('SET_VAR')]
  };
}

function defaultNpcInteractionRule() {
  return {
    ruleId: `rule_${Math.random().toString(36).slice(2, 7)}`,
    label: '新しい会話ルール',
    rounds: [],
    minRound: 0,
    maxRound: 0,
    condition: null,
    oneTimeScope: 'NONE',
    cooldownTicks: 10,
    lines: ['やあ、{player}！'],
    broadcastDialogue: false,
    dialogueMode: 'QUEUE',
    autoAdvanceTicks: 60,
    showQueueProgress: true,
    choices: [],
    actions: []
  };
}

function defaultNpcObj(world) {
  return {
    npcId: nextId('npc', spatialArr('npcs').map(x => x.npcId)),
    displayName: '&eガイドNPC',
    subtitle: '&7[右クリックで会話]',
    areaId: '',
    location: defaultLocation(world),
    entityType: 'PLAYER',
    skinName: '',
    lookAtNearestPlayer: true,
    enabled: true,
    visibleRounds: [],
    visibleCondition: null,
    defaultLines: ['こんにちは、{player}さん！現在はラウンド {round} です。'],
    defaultDialogueMode: 'QUEUE',
    defaultAutoAdvanceTicks: 60,
    defaultShowQueueProgress: true,
    interactions: []
  };
}

function defaultRoundBranch() {
  const mob0 = allMobs()[0]?.mobId || 'normal_zombie';
  return {
    branchId: `branch_${Math.random().toString(36).slice(2, 7)}`,
    label: 'ルートB分岐',
    condition: defaultConditionNode('VAR_STRING'),
    waves: [{ spawnAtTick: 40, entries: [{ mobId: mob0, count: 5, fixedSpawn: null }] }],
    roundTitle: '',
    roundSubtitle: '',
    onStartActions: []
  };
}

function renderStoryActionList(listPath, actions, title = '実行アクション', opts = {}) {
  const list = actions || [];
  const rows = list.map((act, ai) => {
    const pfx = `${listPath}.${ai}`;
    const t = String(act.type || 'SET_VAR').toUpperCase();
    const isVar = ['SET_VAR', 'ADD_VAR', 'SUB_VAR', 'MUL_VAR', 'DIV_VAR', 'MOD_VAR', 'RANDOM_VAR', 'CLAMP_VAR', 'COPY_VAR', 'TOGGLE_VAR', 'RESET_VAR'].includes(t);
    const fields = [selectInput(`${pfx}.type`, 'アクション種別', STORY_ACTION_TYPE_CHOICES)];

    if (isVar) {
      fields.push(textInput(`${pfx}.targetId`, '対象変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'route / trust' }));
      if (t === 'SET_VAR') {
        fields.push(textInput(`${pfx}.value`, '代入する値', { placeholder: '1 / true / route_b' }));
      } else if (['ADD_VAR', 'SUB_VAR', 'MUL_VAR', 'DIV_VAR', 'MOD_VAR'].includes(t)) {
        const lbl = t === 'ADD_VAR' ? '加算値' : t === 'SUB_VAR' ? '減算値' : t === 'MUL_VAR' ? '乗算倍率' : t === 'DIV_VAR' ? '除算値' : '剰余の法';
        fields.push(numberInput(`${pfx}.amount`, lbl, { step: t === 'MUL_VAR' || t === 'DIV_VAR' ? 0.1 : 1 }));
      } else if (t === 'RANDOM_VAR' || t === 'CLAMP_VAR') {
        fields.push(numberInput(`${pfx}.minAmount`, '最小値', { step: 1 }));
        fields.push(numberInput(`${pfx}.maxAmount`, '最大値', { step: 1 }));
      } else if (t === 'COPY_VAR') {
        fields.push(textInput(`${pfx}.value`, 'コピー先変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'dest_var' }));
      }
      fields.push(selectInput(`${pfx}.extra`, '変数の範囲 (空で定義に従う)', [['', '-- 既定 --'], ...STORY_VAR_SCOPE_CHOICES]));
    } else if (t === 'MESSAGE' || t === 'BROADCAST' || t === 'ACTIONBAR') {
      fields.push(textInput(`${pfx}.value`, 'メッセージ (&色コード / {var:キー}可)', { placeholder: '&a物語が動いた…' }));
    } else if (t === 'TITLE') {
      fields.push(textInput(`${pfx}.value`, 'タイトル'));
      fields.push(textInput(`${pfx}.extra`, 'サブタイトル'));
    } else if (t === 'SOUND') {
      fields.push(textInput(`${pfx}.value`, '効果音', { mono: true, datalist: 'dl-sounds', placeholder: 'ENTITY_PLAYER_LEVELUP' }));
    } else if (t === 'PLAY_PARTICLE') {
      fields.push(textInput(`${pfx}.value`, 'パーティクル (effectCue未設定時)', { mono: true, datalist: 'dl-particles', placeholder: 'FLAME' }));
      fields.push(numberInput(`${pfx}.amount`, '粒子数', { min: 1 }));
      fields.push(numberInput(`${pfx}.durationTicks`, '継続時間 (tick)', { min: 0 }));
    } else if (t === 'SHOW_BOSSBAR') {
      fields.push(textInput(`${pfx}.targetId`, 'ボスバーID', { mono: true, placeholder: 'story_bar' }));
      fields.push(textInput(`${pfx}.value`, 'タイトル (&色コード可)', { placeholder: '&cボスの怒り' }));
      fields.push(selectInput(`${pfx}.extra`, '色', ENUMS.bossBarColor));
      fields.push(numberInput(`${pfx}.amount`, '進捗 (0.0〜1.0)', { min: 0, max: 1, step: 0.05 }));
    } else if (t === 'HIDE_BOSSBAR') {
      fields.push(textInput(`${pfx}.targetId`, 'ボスバーID', { mono: true, placeholder: 'story_bar' }));
    } else if (t === 'GIVE_GOLD' || t === 'TAKE_GOLD') {
      fields.push(numberInput(`${pfx}.amount`, 'ゴールド量', { min: 1 }));
    } else if (t === 'RANDOM_GOLD') {
      fields.push(numberInput(`${pfx}.minAmount`, '最小ゴールド', { min: 0 }));
      fields.push(numberInput(`${pfx}.maxAmount`, '最大ゴールド', { min: 1 }));
    } else if (t === 'GIVE_WEAPON' || t === 'TAKE_WEAPON') {
      fields.push(selectInput(`${pfx}.targetId`, '対象武器', weaponChoices(true)));
    } else if (t === 'GIVE_SKILL') {
      fields.push(selectInput(`${pfx}.targetId`, '付与するスキル', skillChoices()));
    } else if (t === 'GIVE_PERK') {
      fields.push(selectInput(`${pfx}.targetId`, '付与するパーク', perkChoices()));
    } else if (t === 'SET_ROLE') {
      fields.push(selectInput(`${pfx}.targetId`, '変更先の役職', roleChoices('-- 役職を選択 --')));
    } else if (t === 'POTION' || t === 'CLEAR_POTION') {
      fields.push(textInput(`${pfx}.value`, t === 'CLEAR_POTION' ? '解除ポーション (空で全解除)' : 'ポーション種別', { mono: true, datalist: 'dl-potions', placeholder: 'SPEED' }));
      if (t === 'POTION') {
        fields.push(numberInput(`${pfx}.durationTicks`, '持続時間 (tick)', { min: 1, hint: ticks(act.durationTicks) }));
        fields.push(numberInput(`${pfx}.amplifier`, '強さ (0=Lv1)', { min: 0 }));
      }
    } else if (t === 'HEAL_PLAYER' || t === 'DAMAGE_PLAYER') {
      fields.push(numberInput(`${pfx}.amount`, t === 'HEAL_PLAYER' ? '回復量 (0で全回復)' : 'ダメージ量', { min: 0, step: 0.5 }));
    } else if (t === 'LIGHTNING' || t === 'EXPLOSION' || t === 'AOE_DAMAGE' || t === 'KNOCKBACK' || t === 'DASH') {
      if (t !== 'DASH') fields.push(numberInput(`${pfx}.range`, '効果半径', { min: 0.5, step: 0.5 }));
      fields.push(numberInput(`${pfx}.amount`, t === 'KNOCKBACK' || t === 'DASH' ? '強さ/速度' : 'ダメージ量', { min: 0, step: 0.5 }));
    } else if (t === 'RUN_EFFECT_PRESET') {
      const presetChoices = [['', '-- プリセット選択 --'], ...[...contentArr('effectPresets'), ...(state.shared.effectPresets || [])].filter(p => p && p.presetId).map(p => [p.presetId, p.presetId])];
      fields.push(selectInput(`${pfx}.targetId`, '発動する効果プリセット', presetChoices));
    } else if (t === 'PLACE_TERRAIN' || t === 'TOGGLE_TERRAIN' || t === 'REVERT_TERRAIN') {
      const allowInline = Boolean(opts.allowInlineTerrain || act.terrain);
      const trChoices = [[ '', allowInline ? '-- 直接設定 (カスタム) --' : '-- 地形定義を選択 --' ], ...spatialArr('terrains').filter(tr => tr && tr.specId).map(tr => [tr.specId, `${tr.displayName || tr.specId} (${tr.specId})`])];
      fields.push(selectInput(`${pfx}.targetId`, '操作する地形定義', trChoices));
    } else if (t === 'PLACE_TURRET') {
      fields.push(selectInput(`${pfx}.targetId`, '設置するタレット', turretChoices()));
      fields.push(selectInput(`${pfx}.extra`, '設置位置', [['LOOK_AT', '視線の先 (LOOK_AT)'], ['FEET', '足元 (FEET)']]));
      fields.push(numberInput(`${pfx}.range`, '最大距離', { min: 1, max: 24, step: 0.5 }));
    } else if (t === 'OPEN_DOOR') {
      fields.push(selectInput(`${pfx}.targetId`, '開放するドア', conditionDoorChoices(act.targetId)));
    } else if (t === 'UNLOCK_AREA') {
      fields.push(selectInput(`${pfx}.targetId`, '解放するエリア', areaChoices(true)));
    } else if (t === 'SPAWN_MOB') {
      fields.push(selectInput(`${pfx}.targetId`, '召喚するモブ', mobChoices(true)));
      fields.push(numberInput(`${pfx}.amount`, '体数', { min: 1, max: 50 }));
    } else if (t === 'KILL_MOBS') {
      fields.push(textInput(`${pfx}.targetId`, '対象モブID (空で全モブ)', { mono: true, placeholder: 'normal_zombie' }));
    } else if (t === 'BUFF_MOBS') {
      fields.push(textInput(`${pfx}.targetId`, '対象モブID (空で全モブ)', { mono: true }));
      fields.push(textInput(`${pfx}.value`, 'ポーション種別', { mono: true, datalist: 'dl-potions', placeholder: 'SPEED' }));
      fields.push(numberInput(`${pfx}.durationTicks`, '持続時間 (tick)', { min: 1 }));
      fields.push(numberInput(`${pfx}.amplifier`, '強さ (0=Lv1)', { min: 0 }));
    } else if (t === 'SET_TIME') {
      fields.push(numberInput(`${pfx}.amount`, 'ワールド時刻 (0〜24000)', { min: 0, max: 24000, step: 500 }));
    } else if (t === 'SET_WEATHER') {
      fields.push(selectInput(`${pfx}.value`, '天候', [['CLEAR', '晴れ (CLEAR)'], ['RAIN', '雨 (RAIN)'], ['THUNDER', '雷雨 (THUNDER)']]));
    } else if (t === 'SET_NPC_SKIN' || t === 'SET_NPC_NAME' || t === 'TELEPORT_NPC' || t === 'NPC_SAY') {
      const npcChoices = [['', '-- NPC選択 --'], ...spatialArr('npcs').filter(n => n && n.npcId).map(n => [n.npcId, `${n.displayName || n.npcId} (${n.npcId})`])];
      fields.push(selectInput(`${pfx}.targetId`, '対象NPC', npcChoices));
      if (t !== 'TELEPORT_NPC') {
        fields.push(textInput(`${pfx}.value`, t === 'SET_NPC_SKIN' ? '新スキン (名前/UUID/URL/@random)' : t === 'SET_NPC_NAME' ? '新表示名' : '発言セリフ'));
      }
    } else if (t === 'DISPATCH_EVENT') {
      fields.push(textInput(`${pfx}.targetId`, '発火するカスタムイベントID', { mono: true, placeholder: 'phase_2' }));
    } else if (t === 'HEAL_OBJECTIVE' || t === 'DAMAGE_OBJECTIVE') {
      fields.push(selectInput(`${pfx}.targetId`, '対象目標地点', objectiveChoices()));
      fields.push(numberInput(`${pfx}.amount`, 'HP量', { min: 1 }));
    }
    fields.push(numberInput(`${pfx}.delayTicks`, '遅延 (tick)', { min: 0, hint: ticks(act.delayTicks) }));

    const teleportHtml = (t === 'TELEPORT' || t === 'TELEPORT_NPC')
      ? locationEditor(`${pfx}.destination`, t === 'TELEPORT_NPC' ? 'NPC移動先座標' : 'テレポート先座標', act.destination || defaultLocation(state.project?.spatial?.world || 'world'))
      : '';
    const inlineTerrainHtml = ((t === 'PLACE_TERRAIN' || t === 'TOGGLE_TERRAIN' || t === 'REVERT_TERRAIN') && (opts.allowInlineTerrain || act.terrain) && !String(act.targetId || '').trim())
      ? renderTerrainSpecEditor(`${pfx}.terrain`, act.terrain || defaultTerrainSpecObj())
      : '';

    return `<div class="subcard" style="background:rgba(255,255,255,0.02)">
      <div class="subcard-head">
        <strong>アクション #${ai + 1}: ${esc(t)}</strong>
        <button type="button" class="tiny-button danger" data-action="del-nested-arr" data-path="${listPath}" data-index="${ai}">×</button>
      </div>
      <div class="field-grid four">${fields.join('')}</div>
      ${teleportHtml}
      ${inlineTerrainHtml}
      ${renderConditionEditor(`${pfx}.condition`, act.condition, 'このアクションの追加条件', '条件一致時のみ実行', false)}
    </div>`;
  }).join('');

  return `<div class="section-title" style="margin-top:10px">
    <div><h2>${esc(title)} (${list.length})</h2></div>
    ${btn('add-nested-arr', '＋ アクション追加', 'secondary small', `data-path="${listPath}" data-kind="storyAction"`)}
  </div>
  ${rows || '<div class="muted-row">アクションなし（変数変更・報酬付与・ドア開放などを追加できます）。</div>'}`;
}

function renderStoryView() {
  let tab = state.subtabs.story || 'npcs';
  if (tab === 'events') tab = 'listeners';
  const tabs = [
    ['npcs', 'NPC・会話・ルート分岐', spatialArr('npcs').length],
    ['variables', '変数定義 (Variables)', contentArr('variables').length],
    ['listeners', '⚡ イベントリスナー', contentArr('eventListeners').length]
  ];
  const tabsHtml = `<div class="subtabs">${tabs.map(([k, l, c]) =>
    `<button class="subtab ${tab === k ? 'active' : ''}" data-action="subtab" data-group="story" data-tab="${k}">${l} <span class="chip">${c}</span></button>`
  ).join('')}</div>`;

  if (tab === 'listeners') {
    const listenerGuide = card(
      '⚡ 統合イベントリスナーの使い方',
      '「何が起きたとき（ドロップダウン選択）」→「条件（変数・役職・HPなど）」→「アクション（変数操作・地形・演出・報酬など）」を自由に組み合わせられます',
      `<p class="muted-note">• 例1: <strong>ジャンプしたとき (PLAYER_JUMP)</strong> → <code>ADD_VAR(jumps, 1)</code>、さらに <strong>変数が変化したとき (VARIABLE_CHANGE)</strong> で <code>jumps >= 10</code> になったら報酬付与！<br>
      • 例2: <strong>エリアに入ったとき (PLAYER_ENTER_AREA)</strong> に <code>boss_room</code> を指定 → タイトル演出＋ボス召喚＋BGM！<br>
      • 例3: <strong>プレイヤーがダウンしたとき (PLAYER_DOWN)</strong> → <code>ADD_VAR(downs, 1)</code> でノーダウン分岐や警告を自動化！</p>`
    );
    return renderEntityCollection({
      root: 'content', key: 'eventListeners', idKey: 'listenerId', nameKey: 'label', icon: '⚡',
      title: 'ストーリー / NPC / 変数', desc: '変数の変化・ジャンプ・スニーク・エリア進入・モブ撃破・試合開始/ダウン/蘇生・定期タイマーなどあらゆるイベントに自動処理を設定します。',
      prefixHtml: tabsHtml + listenerGuide,
      subLabelFn: l => {
        const prefix = l.enabled === false ? '[無効] ' : '';
        const evName = eventTypeShortLabel(l.eventType || 'VARIABLE_CHANGE');
        const extra = (l.eventType === 'VARIABLE_CHANGE' && (l.watchKeys || []).length)
          ? ` [${l.watchKeys.join(',')}]`
          : ((l.filterIds || []).length ? ` [${l.filterIds.join(',')}]` : '');
        return `${prefix}${evName}${extra} ・ 処理${(l.actions || []).length}件`;
      },
      renderForm: (l, i) => {
        const pfx = `content.eventListeners.${i}`;
        const evType = String(l.eventType || 'VARIABLE_CHANGE').toUpperCase();
        const isVar = evType === 'VARIABLE_CHANGE';
        const isTimer = evType === 'TIMER_INTERVAL';
        const filterMeta = EVENT_LISTENER_FILTER_META[evType] || null;
        return `<div class="field-grid four">
          ${textInput(`${pfx}.listenerId`, 'リスナーID', { mono: true })}
          ${textInput(`${pfx}.label`, 'わかりやすい名前', { placeholder: 'ジャンプでチャージ / ボス部屋突入演出' })}
          ${selectInput(`${pfx}.eventType`, 'リッスンするイベント', EVENT_LISTENER_TYPE_CHOICES)}
          ${checkInput(`${pfx}.enabled`, '有効', { text: 'このリスナーを有効化する' })}
          ${isVar ? arrayInput(`${pfx}.watchKeys`, '監視する変数キー (カンマ区切り・空で全変数)', { mono: true, placeholder: 'trust, route' }) : ''}
          ${isVar ? selectInput(`${pfx}.triggerMode`, '発火タイミング', STORY_LISTENER_MODE_CHOICES) : ''}
          ${isTimer ? numberInput(`${pfx}.intervalTicks`, '実行間隔 (tick / 最小5)', { min: 5, step: 5, hint: ticks(l.intervalTicks || 20) }) : ''}
          ${evType === 'MOB_HEALTH_BELOW' ? numberInput(`${pfx}.healthThresholdPercent`, 'HP閾値 (%)', { min: 1, max: 100, step: 5 }) : ''}
          ${filterMeta ? arrayInput(`${pfx}.filterIds`, filterMeta.label, { mono: true, placeholder: filterMeta.placeholder }) : ''}
          ${selectInput(`${pfx}.oneTimeScope`, '実行回数制限スコープ', STORY_ONE_TIME_CHOICES)}
          ${numberInput(`${pfx}.maxTriggers`, '最大発動回数 (0=無制限/1回)', { min: 0 })}
          ${(String(l.oneTimeScope || 'NONE').toUpperCase() !== 'NONE' || Number(l.maxTriggers || 0) > 0) ? checkInput(`${pfx}.resetLimitOnRound`, 'ラウンドごとリセット', { text: '毎ラウンド回数をリセット' }) : ''}
          ${numberInput(`${pfx}.cooldownTicks`, 'クールダウン (tick)', { min: 0, hint: ticks(l.cooldownTicks) })}
        </div>
        ${renderConditionEditor(`${pfx}.condition`, l.condition, '追加の発動条件 (空欄ならイベント発生時に即発動)', '条件一致時に下のアクションを実行', false)}
        ${renderStoryActionList(`${pfx}.actions`, l.actions, '発火時に実行するアクション')}`;
      }
    });
  }

  if (tab === 'variables') {
    const guide = card(
      '💡 変数システムの使い方（3ステップ）',
      'ストーリーのフラグ管理・好感度・ルート分岐に使う変数をここで定義します',
      `<p class="muted-note">1. 下の「＋ 追加」で変数を作成（例: <code>route</code> = 文字列 <code>"normal"</code>、<code>trust</code> = 数値 <code>0</code>）。<br>
      2. NPCの会話・選択肢アクションで <code>SET_VAR</code> / <code>ADD_VAR</code> / <code>TOGGLE_VAR</code> を使って変数を変化させます。<br>
      3. NPCの別会話や「ラウンド・ウェーブ → 条件分岐ルート」の条件に <strong>「条件: 変数」</strong> を指定するだけでルート分岐が完成します！（セリフ内で <code>{var:変数キー}</code> と書くと現在値が表示されます）</p>`
    );
    return renderEntityCollection({
      root: 'content', key: 'variables', idKey: 'key', nameKey: 'displayName', icon: '🏷',
      title: 'ストーリー / NPC / 変数', desc: '試合中に使用する変数（数値・フラグ・文字列）と初期値を管理します。',
      prefixHtml: tabsHtml + guide,
      subLabelFn: v => `${v.valueType || 'NUMBER'} = ${v.initialValue ?? '0'} (${v.scope === 'PLAYER' ? '個人' : '共通'})`,
      renderForm: (v, i) => {
        const pfx = `content.variables.${i}`;
        return `<div class="field-grid three">
          ${textInput(`${pfx}.key`, '変数キー (英数字推奨)', { mono: true, placeholder: 'route / trust / talked_guide' })}
          ${textInput(`${pfx}.displayName`, 'わかりやすい名前', { placeholder: '現在のルート / 信頼度' })}
          ${selectInput(`${pfx}.valueType`, '値の種別', STORY_VAR_TYPE_CHOICES)}
          ${textInput(`${pfx}.initialValue`, '初期値', { mono: true, placeholder: v.valueType === 'FLAG' ? 'false' : v.valueType === 'STRING' ? 'normal' : '0' })}
          ${selectInput(`${pfx}.scope`, '共有範囲', STORY_VAR_SCOPE_CHOICES)}
          ${textInput(`${pfx}.description`, 'メモ (任意)', { placeholder: 'Aルートなら "A"、裏ルートなら "secret"' })}
        </div>`;
      }
    });
  }

  const npcGuide = card(
    '💡 NPC・ストーリー分岐の作り方',
    'ゲーム内エディタの「設置物 → NPC (ストーリー)」で現在地に設置し、ここでセリフ・選択肢・変数分岐を組み立てます',
    `<p class="muted-note">• <strong>上から順に一致した1つの会話ルール</strong>が実行されます（条件の厳しいルールや後半ラウンドのルールを上に置くと綺麗に動きます）。<br>
    • どのルールにも当てはまらない場合は「通常時のセリフ」を喋ります。セリフ内では <code>{player}</code>・<code>{round}</code>・<code>{var:変数キー}</code> が使えます。</p>`
  );

  return renderEntityCollection({
    root: 'spatial', key: 'npcs', idKey: 'npcId', nameKey: 'displayName', icon: '🧑',
    title: 'ストーリー / NPC / 変数', desc: 'ワールドに配置するNPCの見た目・出現条件・ラウンド別会話・選択肢分岐を設定します。',
    prefixHtml: tabsHtml + npcGuide,
    subLabelFn: n => `${n.entityType || 'PLAYER'} ・ ルール${(n.interactions || []).length}件`,
    renderForm: renderNpcForm
  });
}

function renderNpcForm(npc, i) {
  const pfx = `spatial.npcs.${i}`;
  const isPlayerType = ['PLAYER', 'MANNEQUIN'].includes(String(npc.entityType || 'PLAYER').toUpperCase());
  const rules = npc.interactions || [];

  const rulesHtml = rules.map((rule, ri) => {
    const rpfx = `${pfx}.interactions.${ri}`;
    const choices = rule.choices || [];
    const choicesHtml = choices.map((ch, ci) => {
      const cpfx = `${rpfx}.choices.${ci}`;
      return `<div class="subcard" style="border-color:rgba(52,211,153,0.35);background:rgba(52,211,153,0.03)">
        <div class="subcard-head">
          <strong>選択肢 #${ci + 1}: ${esc(ch.label || '未設定')}</strong>
          <button type="button" class="tiny-button danger" data-action="del-nested-arr" data-path="${rpfx}.choices" data-index="${ci}">×</button>
        </div>
        <div class="field-grid two">
          ${textInput(`${cpfx}.label`, 'チャットに表示する選択肢ボタン', { placeholder: 'はい、協力する' })}
          ${textInput(`${cpfx}.hoverText`, 'マウスを合わせた時の説明', { placeholder: 'クリックすると協力ルートへ進みます' })}
        </div>
        <div style="margin-top:8px">
          ${textareaLinesInput(`${cpfx}.responseLines`, 'この選択肢を選んだ時のNPC返答セリフ (1行=1発言)')}
        </div>
        ${renderConditionEditor(`${cpfx}.condition`, ch.condition, 'この選択肢を表示する条件', '条件一致時のみ選択肢を表示', false)}
        ${renderStoryActionList(`${cpfx}.actions`, ch.actions, '選択時の実行アクション')}
      </div>`;
    }).join('');

    const roundBadge = (rule.rounds && rule.rounds.length)
      ? `R${rule.rounds.join(',')}`
      : (rule.minRound || rule.maxRound)
        ? `R${rule.minRound || 1}〜${rule.maxRound || '∞'}`
        : '全R';
    const condSummary = rule.condition ? ` / 条件: ${summarizeConditionNode(rule.condition)}` : '';
    return accordion(
      `sec:npc:${i}:rule:${ri}`,
      `会話ルール #${ri + 1}: ${rule.label || rule.ruleId || '無題'}`,
      `<div class="field-grid four">
        ${textInput(`${rpfx}.label`, 'ルール名 (管理用)', { placeholder: 'ラウンド1初回会話 / 裏ルート分岐', tip: 'エディタ上で見分けるための管理名。' })}
        ${arrayInput(`${rpfx}.rounds`, '対象ラウンド (カンマ区切り・空で全R)', { mono: true, numeric: true, placeholder: '1, 2', tip: '指定したラウンド番号でのみ会話が発生します。' })}
        ${!(rule.rounds && rule.rounds.length) ? numberInput(`${rpfx}.minRound`, '開始ラウンド以上 (0で無制限)', { min: 0, tip: 'このラウンド以降で会話が発生します。' }) : ''}
        ${!(rule.rounds && rule.rounds.length) ? numberInput(`${rpfx}.maxRound`, '終了ラウンド以下 (0で無制限)', { min: 0, tip: 'このラウンド以前で会話が発生します。' }) : ''}
        ${selectInput(`${rpfx}.oneTimeScope`, '実行回数制限', STORY_ONE_TIME_CHOICES)}
        ${numberInput(`${rpfx}.maxTriggers`, '最大発動回数 (0=無制限/1回)', { min: 0 })}
        ${(String(rule.oneTimeScope || 'NONE').toUpperCase() !== 'NONE' || Number(rule.maxTriggers || 0) > 0) ? checkInput(`${rpfx}.resetLimitOnRound`, 'ラウンドごとリセット', { text: '毎ラウンド回数をリセット' }) : ''}
        ${numberInput(`${rpfx}.cooldownTicks`, 'クールダウン (tick)', { min: 0, hint: ticks(rule.cooldownTicks) })}
        ${checkInput(`${rpfx}.broadcastDialogue`, '全体発言', { text: '全員のチャットに表示する', tip: 'ONにすると話しかけた本人だけでなく全員のチャットにセリフを表示します。' })}
      </div>
      ${renderConditionEditor(`${rpfx}.condition`, rule.condition, 'この会話が発動する条件 (変数・役職等)', '条件一致時にこの会話を実行', false)}
      <div class="field-grid three" style="margin-top:8px">
        ${selectInput(`${rpfx}.dialogueMode`, 'セリフ表示方式', [['QUEUE', 'キュー式 ([1/3] クリックor待機で次へ)'], ['ALL', '一括表示 (全行を同時に表示)']], { key: 'dialogueMode' })}
        ${String(rule.dialogueMode || 'QUEUE').toUpperCase() === 'QUEUE' ? numberInput(`${rpfx}.autoAdvanceTicks`, '自動進行 (tick / 0でクリックのみ)', { min: 0, hint: (rule.autoAdvanceTicks ?? 60) > 0 ? ticks(rule.autoAdvanceTicks ?? 60) : 'クリックのみで進行', key: 'autoAdvanceTicks' }) : ''}
        ${String(rule.dialogueMode || 'QUEUE').toUpperCase() === 'QUEUE' ? checkInput(`${rpfx}.showQueueProgress`, '進行番号表示', { text: '[1/3] のようにページ番号を付ける', key: 'showQueueProgress' }) : ''}
      </div>
      <div style="margin-top:8px">
        ${textareaLinesInput(`${rpfx}.lines`, 'NPCの発言セリフ (1行=1発言・&色コード / {var:キー}可)')}
      </div>
      <div class="section-title" style="margin-top:10px">
        <div><h2>💬 クリック選択肢分岐 (${choices.length})</h2></div>
        ${btn('add-nested-arr', '＋ 選択肢を追加', 'secondary small', `data-path="${rpfx}.choices" data-kind="npcChoice"`)}
      </div>
      ${choicesHtml || '<div class="muted-row">選択肢なし（選択肢を追加すると、チャット上のクリックでルート分岐できます）。</div>'}
      ${renderStoryActionList(`${rpfx}.actions`, rule.actions, '会話時の即座実行アクション')}`,
      {
        badge: `${roundBadge} ・ セリフ${(rule.lines || []).length} / 択${choices.length} / 処理${(rule.actions || []).length}${condSummary}`,
        actions: `<button type="button" class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.interactions" data-index="${ri}">削除</button>`,
        defaultOpen: ri === 0
      }
    );
  }).join('');

  return `${segment('基本設定・見た目', `
    <div class="field-grid four">
      ${textInput(`${pfx}.npcId`, 'NPC ID', { mono: true })}
      ${textInput(`${pfx}.displayName`, '表示名 (&色コード可)')}
      ${textInput(`${pfx}.subtitle`, 'サブタイトル (頭上2行目)', { placeholder: '&7[右クリックで会話]' })}
      ${textInput(`${pfx}.entityType`, 'エンティティ種別 (PLAYER で人型NPC)', { mono: true, datalist: 'dl-entities', placeholder: 'PLAYER / VILLAGER / IRON_GOLEM' })}
      ${isPlayerType ? textInput(`${pfx}.skinName`, 'スキン (名前 / UUID / URL / Base64 / @random)', { mono: true, placeholder: 'Notch / UUID / https://... / Base64 / @random' }) : ''}
      ${selectInput(`${pfx}.areaId`, '出現エリア (空で常時)', areaChoices(true))}
      ${arrayInput(`${pfx}.visibleRounds`, '出現ラウンド (空で全R)', { mono: true, numeric: true, placeholder: '1, 2, 3' })}
      ${checkInput(`${pfx}.lookAtNearestPlayer`, '視線追従', { text: '近くのプレイヤーの方を向く' })}
      ${checkInput(`${pfx}.enabled`, '有効', { text: 'NPCを出現させる' })}
    </div>
    ${renderConditionEditor(`${pfx}.visibleCondition`, npc.visibleCondition, 'NPC出現条件 (変数等)', '条件一致時のみこのNPCを出現させる', false)}
  `)}
  ${locationEditor(`${pfx}.location`, 'NPC設置座標', npc.location)}
  ${accordion(`sec:npc:combat:${npc.npcId}`, '⚔ 攻撃可能NPC設定 (Attackable NPC)', `
    <div class="field-grid four">
      ${checkInput(`${pfx}.attackable`, '攻撃可能', { text: '銃や近接攻撃が当たるようにする' })}
      ${npc.attackable ? numberInput(`${pfx}.maxHealth`, '最大HP (0=不死身/無限)', { min: 0, step: 5, tip: '0にすると倒されない無限HPのサンドバッグになります。1以上で撃破可能。' }) : ''}
      ${npc.attackable && Number(npc.maxHealth || 0) > 0 ? numberInput(`${pfx}.respawnTicks`, '撃破後リスポーン (tick / 0=なし)', { min: 0 }) : ''}
      ${npc.attackable ? textInput(`${pfx}.hitSound`, '被弾サウンド', { mono: true, datalist: 'dl-sounds', placeholder: 'ENTITY_PLAYER_HURT' }) : ''}
    </div>
    ${npc.attackable ? renderStoryActionList(`${pfx}.onAttackActions`, npc.onAttackActions, '被弾時の実行アクション') : ''}
    ${npc.attackable && Number(npc.maxHealth || 0) > 0 ? renderStoryActionList(`${pfx}.onDefeatActions`, npc.onDefeatActions, '撃破時の実行アクション') : ''}
  `, { compact: true, badge: npc.attackable ? '攻撃可' : '無敵', badgeActive: Boolean(npc.attackable), defaultOpen: Boolean(npc.attackable) })}
  ${segment('通常時のセリフ (どの会話ルールにも一致しない時)', `
    <div class="field-grid three">
      ${selectInput(`${pfx}.defaultDialogueMode`, 'セリフ表示方式', [['QUEUE', 'キュー式 ([1/3] クリックor待機で次へ)'], ['ALL', '一括表示 (全行を同時に表示)']], { key: 'dialogueMode' })}
      ${String(npc.defaultDialogueMode || 'QUEUE').toUpperCase() === 'QUEUE' ? numberInput(`${pfx}.defaultAutoAdvanceTicks`, '自動進行 (tick / 0でクリックのみ)', { min: 0, hint: (npc.defaultAutoAdvanceTicks ?? 60) > 0 ? ticks(npc.defaultAutoAdvanceTicks ?? 60) : 'クリックのみで進行', key: 'autoAdvanceTicks' }) : ''}
      ${String(npc.defaultDialogueMode || 'QUEUE').toUpperCase() === 'QUEUE' ? checkInput(`${pfx}.defaultShowQueueProgress`, '進行番号表示', { text: '[1/3] のようにページ番号を付ける', key: 'showQueueProgress' }) : ''}
    </div>
    <div style="margin-top:8px">
      ${textareaLinesInput(`${pfx}.defaultLines`, '通常時のセリフ (1行=1発言・&色コード / {var:キー}可)')}
    </div>
  `)}
  <div class="section-title" style="margin-top:14px">
    <div><h2>🗣 ラウンド別・条件別 会話＆イベントルール (${rules.length})</h2><p>上から順に評価され、最初に条件へ一致したルールが実行されます</p></div>
    ${btn('add-nested-arr', '＋ 会話ルールを追加', 'primary small', `data-path="${pfx}.interactions" data-kind="npcRule"`)}
  </div>
  ${rulesHtml || '<div class="muted-row">会話ルールはまだありません。「＋ 会話ルールを追加」からラウンドごとの発言や選択肢分岐を作れます。</div>'}`;
}

function renderRoundBranchesSection(roundIdx, round) {
  const branches = round.branches || [];
  const pfx = `content.rounds.${roundIdx}`;
  const branchesHtml = branches.map((br, bi) => {
    const bpfx = `${pfx}.branches.${bi}`;
    const bwaves = br.waves || [];
    const bwavesHtml = bwaves.map((w, wi) => {
      const wpfx = `${bpfx}.waves.${wi}`;
      const entriesHtml = (w.entries || []).map((e, ei) => `<tr>
        <td><select class="control" data-path="${wpfx}.entries.${ei}.mobId">${mobChoices(true).map(([v, l]) => `<option value="${esc(v)}" ${v === e.mobId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td>
        <td><input class="control mono inline-number" type="number" min="1" data-path="${wpfx}.entries.${ei}.count" value="${esc(e.count ?? 1)}"></td>
        <td><button type="button" class="tiny-button danger" data-action="del-nested-arr" data-path="${wpfx}.entries" data-index="${ei}">×</button></td>
      </tr>`).join('');
      return `<div class="subcard">
        <div class="subcard-head">
          <strong>分岐Wave ${wi + 1} <span class="hint">(${ticks(w.spawnAtTick)})</span></strong>
          <button type="button" class="tiny-button danger" data-action="del-nested-arr" data-path="${bpfx}.waves" data-index="${wi}">×</button>
        </div>
        <div class="field-grid two" style="margin-bottom:8px">
          ${numberInput(`${wpfx}.spawnAtTick`, '出現開始時刻 (tick)', { min: 0, hint: ticks(w.spawnAtTick) })}
        </div>
        <div class="table-wrap"><table><thead><tr><th>出現モブ</th><th>数</th><th></th></tr></thead>
          <tbody>${entriesHtml || '<tr><td colspan="3" class="muted-row">モブなし</td></tr>'}</tbody>
        </table></div>
        <div style="margin-top:6px">${btn('add-nested-arr', '＋ モブ追加', 'secondary small', `data-path="${wpfx}.entries" data-kind="waveEntry"`)}</div>
      </div>`;
    }).join('');

    return accordion(
      `sec:round:${roundIdx}:branch:${bi}`,
      `🔀 分岐ルート #${bi + 1}: ${br.label || br.branchId || '無題'}`,
      `<div class="field-grid three">
        ${textInput(`${bpfx}.label`, '分岐ルート名', { placeholder: '裏ルート / 高信頼度ルート' })}
        ${textInput(`${bpfx}.roundTitle`, '専用ラウンドタイトル (空で既定)', { placeholder: '&c第{round}章 - 裏ルート' })}
        ${textInput(`${bpfx}.roundSubtitle`, '専用サブタイトル (空で既定)')}
      </div>
      ${renderConditionEditor(`${bpfx}.condition`, br.condition, 'この分岐ルートに入る条件', '条件一致時にこの分岐ウェーブを使用', false)}
      <div class="section-title" style="margin-top:10px">
        <div><h2>分岐ウェーブ一覧 (${bwaves.length})</h2></div>
        ${btn('add-nested-arr', '＋ 分岐ウェーブ追加', 'secondary small', `data-path="${bpfx}.waves" data-kind="roundWave"`)}
      </div>
      ${bwavesHtml || '<div class="muted-row">ウェーブが空の場合は通常ウェーブが使われます。</div>'}
      ${renderStoryActionList(`${bpfx}.onStartActions`, br.onStartActions, 'この分岐開始時のアクション')}`,
      {
        badge: `Wave ${bwaves.length}${br.condition ? ` / ${summarizeConditionNode(br.condition)}` : ''}`,
        actions: `<button type="button" class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}.branches" data-index="${bi}">削除</button>`,
        defaultOpen: false
      }
    );
  }).join('');

  return `<div style="margin-top:18px;padding-top:12px;border-top:1px solid var(--border)">
    <div class="section-title">
      <div><h2>🔀 変数・条件によるラウンド内容分岐 (${branches.length})</h2><p>上から最初に条件一致した分岐のウェーブ・演出が通常ウェーブの代わりに実行されます</p></div>
      ${btn('add-nested-arr', '＋ 条件分岐ルートを追加', 'secondary small', `data-path="${pfx}.branches" data-kind="roundBranch"`)}
    </div>
    ${branchesHtml || '<div class="muted-row">分岐なし（通常ウェーブがそのまま実行されます）。</div>'}
    ${accordion(`sec:round:${roundIdx}:startActions`, `ラウンド開始時ストーリーアクション (${(round.onStartActions || []).length})`, renderStoryActionList(`${pfx}.onStartActions`, round.onStartActions, 'ラウンド開始時アクション'), { defaultOpen: false })}
    ${accordion(`sec:round:${roundIdx}:clearActions`, `ラウンドクリア時ストーリーアクション (${(round.onClearActions || []).length})`, renderStoryActionList(`${pfx}.onClearActions`, round.onClearActions, 'ラウンドクリア時アクション'), { defaultOpen: false })}
    ${renderRoundMidActionsSection(roundIdx, round)}
  </div>`;
}

function renderRoundMidActionsSection(roundIdx, round) {
  const list = round.midRoundActions || [];
  const pfx = `content.rounds.${roundIdx}.midRoundActions`;
  const rows = list.map((m, mi) => {
    const mpfx = `${pfx}.${mi}`;
    const trig = String(m.triggerType || 'ELAPSED_TICKS').toUpperCase();
    return `<div class="subcard">
      <div class="subcard-head">
        <strong>⏱ ラウンド中アクション #${mi + 1}: ${esc(trig)}</strong>
        <button type="button" class="tiny-button danger" data-action="del-nested-arr" data-path="${pfx}" data-index="${mi}">×</button>
      </div>
      <div class="field-grid three">
        ${selectInput(`${mpfx}.triggerType`, '発動タイミング', ENUMS.roundMidActionTrigger)}
        ${trig === 'ELAPSED_TICKS' ? numberInput(`${mpfx}.atTick`, '経過時間 (tick)', { min: 1, hint: ticks(m.atTick) }) : numberInput(`${mpfx}.threshold`, trig === 'WAVE_CLEARED' ? '対象ウェーブ番号' : '閾値 (体数)', { min: 0 })}
      </div>
      ${renderConditionEditor(`${mpfx}.condition`, m.condition, '追加条件 (任意)', '条件一致時のみ実行', false)}
      ${renderStoryActionList(`${mpfx}.actions`, m.actions, '実行アクション')}
    </div>`;
  }).join('');
  return accordion(
    `sec:round:${roundIdx}:midActions`,
    `⏱ ラウンド中アクション (${list.length})`,
    `<div class="section-title"><div><h2>ラウンド進行中のイベント</h2></div>${btn('add-nested-arr', '＋ ラウンド中アクション追加', 'secondary small', `data-path="${pfx}" data-kind="roundMidAction"`)}</div>${rows || '<div class="muted-row">なし（経過時間・残りゾンビ数・撃破数・ウェーブ全滅で発動可能）。</div>'}`,
    { defaultOpen: list.length > 0 }
  );
}
