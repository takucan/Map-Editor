'use strict';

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
  ['POWERUP_ACTIVE', '条件: パワーアップ発動中'],
  ['HAS_ROLE', '条件: プレイヤーの役職'],
  ['TEAM_ROLE_COUNT', '条件: チーム内の役職人数'],
  ['VAR_NUMBER', '条件: 変数 (数値比較)'],
  ['VAR_FLAG', '条件: 変数 (フラグ ON/OFF)'],
  ['VAR_STRING', '条件: 変数 (文字列一致)'],
  ['VAR_COMPARE', '条件: 変数同士を比較 (数値)'],
  ['PLAYER_IN_AREA', '条件: 指定エリア内にいる']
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
    stringValue: '',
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
    const isNumeric = ['HEALTH', 'MAX_HEALTH', 'NEARBY_MOBS', 'TOTAL_ALIVE_MOBS', 'PLAYER_COUNT', 'PLAYER_DOWN_COUNT', 'PLAYER_GOLD', 'PLAYER_KILLS', 'TEAM_KILLS', 'ROUND_NUMBER', 'TEAM_ROLE_COUNT', 'VAR_NUMBER'].includes(t);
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
    } else if (t === 'HAS_ROLE') {
      fields.push(selectInput(`${condPath}.targetId`, '役職ID (空で任意の役職)', roleChoices('-- いずれかの役職に就いている --')));
    } else if (t === 'TEAM_ROLE_COUNT') {
      fields.push(selectInput(`${condPath}.targetId`, '対象役職 (空で任意の役職)', roleChoices('-- 任意の役職 --')));
      fields.push(checkInput(`${condPath}.flag`, 'カウント対象', { text: '生存プレイヤーのみ (OFFで参加者全員)' }));
    } else if (t === 'VAR_NUMBER') {
      fields.push(textInput(`${condPath}.targetId`, '変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'trust' }));
    } else if (t === 'VAR_FLAG') {
      fields.push(textInput(`${condPath}.targetId`, '変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'flag_a' }));
      fields.push(checkInput(`${condPath}.flag`, '期待値', { text: 'ON (true) のとき真 (OFFなら false 時)' }));
    } else if (t === 'VAR_STRING') {
      fields.push(textInput(`${condPath}.targetId`, '変数キー', { mono: true, datalist: 'dl-variables', placeholder: 'route' }));
      fields.push(selectInput(`${condPath}.op`, '比較', [['==', '等しい (==)'], ['!=', '等しくない (!=)']]));
      fields.push(textInput(`${condPath}.stringValue`, '比較する文字列', { placeholder: 'route_b' }));
    } else if (t === 'VAR_COMPARE') {
      fields.push(textInput(`${condPath}.targetId`, '変数A キー', { mono: true, datalist: 'dl-variables', placeholder: 'score' }));
      fields.push(selectInput(`${condPath}.op`, '比較', [['>=', '>= (以上)'], ['<=', '<= (以下)'], ['>', '> (より大)'], ['<', '< (未満)'], ['==', '== (等しい)'], ['!=', '!= (等しくない)']]));
      fields.push(textInput(`${condPath}.stringValue`, '変数B キー', { mono: true, datalist: 'dl-variables', placeholder: 'target_score' }));
    } else if (t === 'PLAYER_IN_AREA') {
      fields.push(selectInput(`${condPath}.targetId`, '対象エリア', areaChoices(true)));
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
    case 'HAS_ROLE': base = node.targetId ? `役職が${tid}` : 'いずれかの役職に就いている'; break;
    case 'TEAM_ROLE_COUNT': base = `チーム内の${node.flag === false ? '' : '生存'}${node.targetId ? `${tid}役職` : '役職持ち'}人数が ${opStr}`; break;
    case 'VAR_NUMBER': base = `変数${tid || '未選択'}が ${opStr}`; break;
    case 'VAR_FLAG': base = `変数${tid || '未選択'}が${node.flag === false ? 'OFF(false)' : 'ON(true)'}`; break;
    case 'VAR_STRING': base = `変数${tid || '未選択'}が「${node.stringValue || ''}」${node.op === '!=' ? '以外' : 'と一致'}`; break;
    case 'VAR_COMPARE': base = `変数${tid || 'A'} ${node.op || '>='} 変数${node.stringValue || 'B'}`; break;
    case 'PLAYER_IN_AREA': base = `エリア「${tid || '未選択'}」内にいる`; break;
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

