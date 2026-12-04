'use strict';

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
    case 'variable':
      return { type, variableKey: project?.content?.variables?.[0]?.key || '', op: '>=', value: '1' };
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
    case 'mob_breach':
      return { type, zoneId: '', amount: 5 };
    case 'objective_destroyed':
      return { type, objectiveId: '', amount: 0 };
    case 'variable':
      return { type, variableKey: project?.content?.variables?.[0]?.key || '', op: '>=', value: '1' };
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
