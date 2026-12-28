import { fetchGames, AppError } from './api.js';
import { analyze } from './analysis.js';

const $ = id => document.getElementById(id);

const I18N = {
  tr: {
    pageTitle: 'Satranç Açılış Profili',
    title: 'Satranç Açılış Profili',
    subtitle: 'Chess.com kullanıcı adını yaz, hangi açılışların puan kazandırdığını ve hangilerinin kaybettirdiğini gör.',
    userLabel: 'Kullanıcı adı',
    userPlaceholder: 'ör. hikaru',
    limitLabel: 'Oyun limiti',
    limitInfo: 'Chess.com\'dan en güncel aydan geriye doğru toplam kaç uygun oyunun çekilip analiz edileceğini belirler. Değiştirince Analiz et\'e basman gerekir.',
    minLabel: 'En az oyun',
    minInfo: 'Bir açılışın En iyi skor ve En büyük zayıf nokta kartlarına girmesi için en az kaç kez oynanmış olması gerektiğini belirler. Değişince sonuçlar anlık güncellenir.',
    submit: 'Analiz et',
    white: 'Beyaz',
    black: 'Siyah',
    all: 'Tümü',
    other: 'Diğerleri',
    footer: 'Bu araç Chess.com ile resmi olarak bağlantılı değildir. Veriler tarayıcında doğrudan Chess.com Public API üzerinden işlenir.',
    fetching: 'Arşiv listesi alınıyor…',
    progress: (n, limit, scanned, total) => `${n} / ${limit} oyun · ${scanned} / ${total} ay tarandı`,
    invalidUser: 'Kullanıcı adında yalnızca harf, rakam, _ ve - olabilir.',
    genericError: 'Veriler işlenemedi. Tekrar dene.',
    noArchives: user => `${user}: Henüz kayıtlı oyun bulunamadı.`,
    noGamesAll: user => `${user}: Puanlı standart Bullet, Blitz veya Rapid oyunu bulunamadı.`,
    noGamesTc: (user, tc) => `${user}: ${tc} filtresine uyan puanlı oyun yok. Başka bir zaman kontrolü seç.`,
    statusSummary: (user, count, tc, color, move, total, hidden) =>
      `${user}: son ${count} puanlı${tc ? ` ${tc}` : ''} oyun · ${color}${move ? ` · ${move}` : ''}: ${total} oyun${hidden ? ` · ${hidden} oyun açılış bilgisi olmadığı için gizlendi` : ''}`,
    baselinesLabel: 'Genel ortalama skorlar:',
    emptyNoGames: hasArchives =>
      hasArchives ? 'Bu filtreye uyan puanlı standart oyun bulunamadı.' : 'Bu kullanıcının henüz oyun arşivi yok.',
    emptyColorMove: (color, move) => `${color}${move ? ` (${move})` : ''} filtresine uyan oyun bulunamadı.`,
    kpiMostPlayed: 'En çok oynanan',
    kpiBestScore: 'En iyi skor',
    kpiWeakSpot: 'En büyük zayıf nokta',
    bestInfo: min => `En az ${min} oyun oynanan açılışlar arasında en yüksek skora (G + 0,5 × B) / oyun sahip açılış gösterilir.`,
    weakInfo: min => `Yalnızca en az ${min} oyun oynanan açılışlar değerlendirilir. Daha az oyunluk açılışlar (yüksek kayıp görünse bile) rastlantısal sapmayı önlemek için hariç tutulur.`,
    none: 'Yok',
    noEligible: min => `En az ${min} oyunluk açılış yok`,
    noLeakDetail: 'Eşiği geçen açılışlarda puan kaybı görünmüyor',
    gamesCount: n => `${n} oyun`,
    scoreLabel: p => `Skor ${p}`,
    lossDetail: (loss, n) => `${loss} puan kayıp (${n} oyun)`,
    weakBadge: loss => `Zayıf nokta: -${loss}`,
    noteMin: min => `En az ${min} oyunluk açılış yok. Eşiği düşür ya da oyun limitini artır.`,
    colOpening: 'Açılış',
    colGames: 'Oyun',
    colResult: 'Sonuç',
    colImpact: 'Puan etkisi',
    colMoves: 'Ort. hamle',
    impactTitle: 'Genel ortalamaya göre net puan etkisi',
    shareAllTitle: 'Seçili oyunlardaki payı',
    shareSubTitle: 'Bu açılış ailesindeki payı',
    wdl: ['G', 'B', 'M'],
    mainLine: 'Ana hat',
    pct: n => `%${n}`,
    dec: s => s.replace('.', ',')
  },
  en: {
    pageTitle: 'Chess Opening Profile',
    title: 'Chess Opening Profile',
    subtitle: 'Enter your Chess.com username to see which openings earn points and which ones cost you.',
    userLabel: 'Username',
    userPlaceholder: 'e.g. hikaru',
    limitLabel: 'Game limit',
    limitInfo: 'Sets how many eligible recent games are fetched and analyzed from Chess.com. Click Analyze to apply changes.',
    minLabel: 'Min games',
    minInfo: 'Sets the minimum games needed for an opening to qualify for Best score and Biggest weak spot. Updates results instantly.',
    submit: 'Analyze',
    white: 'White',
    black: 'Black',
    all: 'All',
    other: 'Other',
    footer: 'This tool is not officially affiliated with Chess.com. Data is processed in your browser directly from the Chess.com Public API.',
    fetching: 'Fetching archive list…',
    progress: (n, limit, scanned, total) => `${n} / ${limit} games · ${scanned} / ${total} months scanned`,
    invalidUser: 'Username may only contain letters, numbers, _ and -.',
    genericError: 'Could not process data. Please try again.',
    noArchives: user => `${user}: No recorded games found yet.`,
    noGamesAll: user => `${user}: No rated standard Bullet, Blitz, or Rapid games found.`,
    noGamesTc: (user, tc) => `${user}: No rated games found for ${tc}. Try another time control.`,
    statusSummary: (user, count, tc, color, move, total, hidden) =>
      `${user}: last ${count} rated${tc ? ` ${tc}` : ''} games · ${color}${move ? ` · ${move}` : ''}: ${total} games${hidden ? ` · ${hidden} game${hidden === 1 ? '' : 's'} hidden (missing opening info)` : ''}`,
    baselinesLabel: 'Overall average scores:',
    emptyNoGames: hasArchives =>
      hasArchives ? 'No rated standard games match this filter.' : 'This player has no game archives yet.',
    emptyColorMove: (color, move) => `No games match ${color}${move ? ` (${move})` : ''}.`,
    kpiMostPlayed: 'Most played',
    kpiBestScore: 'Best score',
    kpiWeakSpot: 'Biggest weak spot',
    bestInfo: min => `Shows the opening with the highest score (W + 0.5 × D) / games among openings with at least ${min} games.`,
    weakInfo: min => `Only openings with at least ${min} games are evaluated. Smaller samples are excluded to avoid random variance, even if they show a larger point loss.`,
    none: 'None',
    noEligible: min => `No opening with at least ${min} games`,
    noLeakDetail: 'No point loss found among eligible openings',
    gamesCount: n => `${n} games`,
    scoreLabel: p => `Score ${p}`,
    lossDetail: (loss, n) => `${loss} points lost (${n} games)`,
    weakBadge: loss => `Weak spot: -${loss}`,
    noteMin: min => `No opening with at least ${min} games. Lower the threshold or increase the game limit.`,
    colOpening: 'Opening',
    colGames: 'Games',
    colResult: 'Results',
    colImpact: 'Point impact',
    colMoves: 'Avg moves',
    impactTitle: 'Net point impact vs. overall average',
    shareAllTitle: 'Share of selected games',
    shareSubTitle: 'Share within this opening family',
    wdl: ['W', 'D', 'L'],
    mainLine: 'Main line',
    pct: n => `${n}%`,
    dec: s => s
  }
};

function translateError(message) {
  if (state.lang === 'tr') return message;
  if (message.includes('Kullanıcı bulunamadı')) return 'User not found. Please check the spelling.';
  if (message.includes('Bağlantı kurulamadı')) return 'Could not connect. Check your internet and try again.';
  if (message.includes('istek sınırı aşıldı')) return 'Chess.com rate limit reached (429). Please wait and try again.';
  const code = message.match(/\((\d+)\)/)?.[1];
  if (code) return `Chess.com request failed (${code}). Please try again later.`;
  return I18N.en.genericError;
}

const savedLang = (() => {
  try {
    return localStorage.getItem('sop:lang') === 'en' ? 'en' : 'tr';
  } catch {
    return 'tr';
  }
})();

const state = {
  lang: savedLang,
  user: '',
  color: 'white',
  firstMove: 'all',
  tc: 'all',
  games: [],
  hasArchives: true,
  rows: [],
  baselines: [],
  total: 0,
  sort: { key: 'n', dir: 'desc' },
  open: new Set(),
  lastError: ''
};
let controller;

const t = () => I18N[state.lang];
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const pctNum = (a, n) => (n ? Math.round((a / n) * 100) : 0);
const colorName = c => (c === 'white' ? t().white : t().black);
const tcName = tc => ({ bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid' }[tc] || tc);
const moveName = m => ({ all: '', e4: '1. e4', d4: '1. d4', other: t().other }[m] || '');
const variationName = name => (name === 'Ana hat' ? t().mainLine : name);

function applyStaticTranslations() {
  const dict = t();
  document.documentElement.lang = state.lang;
  document.title = dict.pageTitle;
  $('hero-title').textContent = dict.title;
  $('hero-subtitle').textContent = dict.subtitle;
  $('label-user').textContent = dict.userLabel;
  $('user').placeholder = dict.userPlaceholder;
  $('label-limit').textContent = dict.limitLabel;
  $('tip-limit').dataset.tip = dict.limitInfo;
  $('tip-limit').setAttribute('aria-label', dict.limitInfo);
  $('label-min').textContent = dict.minLabel;
  $('tip-min').dataset.tip = dict.minInfo;
  $('tip-min').setAttribute('aria-label', dict.minInfo);
  $('submit-btn').textContent = dict.submit;
  $('btn-white').textContent = dict.white;
  $('btn-black').textContent = dict.black;
  $('btn-move-all').textContent = dict.all;
  $('btn-move-other').textContent = dict.other;
  $('btn-tc-all').textContent = dict.all;
  $('footer-text').textContent = dict.footer;
  for (const b of $('lang').children) {
    b.setAttribute('aria-pressed', b.dataset.lang === state.lang);
  }
}

function setStatus(text, isError = false) {
  const el = $('status');
  el.textContent = text;
  el.classList.toggle('error', isError);
}

async function load() {
  if (!state.user) return;
  controller?.abort();
  const { signal } = (controller = new AbortController());
  const limit = Math.min(1000, Math.max(50, Number($('limit').value) || 300));
  state.games = [];
  state.lastError = '';
  state.open.clear();
  render();

  const btn = $('submit-btn');
  const panel = $('loading-panel');
  const bar = $('bar');
  const fill = $('bar-fill');
  const loadText = $('loading-text');
  btn.disabled = true;
  panel.hidden = false;
  fill.style.width = '0%';
  bar.setAttribute('aria-valuenow', '0');
  loadText.textContent = t().fetching;
  setStatus('');

  try {
    const result = await fetchGames(state.user, state.tc, limit, signal, (n, scanned, totalMonths) => {
      const pct = Math.min(100, Math.round((n / limit) * 100));
      fill.style.width = `${pct}%`;
      bar.setAttribute('aria-valuenow', String(pct));
      loadText.textContent = t().progress(n, limit, scanned, totalMonths, pct);
    });
    if (signal.aborted) return;

    state.games = result.games;
    state.hasArchives = result.hasArchives;
    render();
  } catch (e) {
    if (e.name === 'AbortError') return;
    console.error(e);
    state.lastError = e instanceof AppError ? e.message : '';
    setStatus(e instanceof AppError ? translateError(e.message) : t().genericError, true);
    $('baseline').hidden = true;
  } finally {
    if (!signal.aborted) {
      panel.hidden = true;
      loadText.textContent = '';
      btn.disabled = false;
    }
  }
}

function updateStatusSummary() {
  const dict = t();
  if (state.lastError) {
    setStatus(translateError(state.lastError), true);
    return;
  }
  if (!state.user) return;
  if (!state.hasArchives) {
    setStatus(dict.noArchives(state.user));
    return;
  }
  if (!state.games.length) {
    setStatus(state.tc === 'all' ? dict.noGamesAll(state.user) : dict.noGamesTc(state.user, tcName(state.tc)));
    return;
  }
  setStatus(
    dict.statusSummary(
      state.user,
      state.games.length,
      state.tc === 'all' ? '' : tcName(state.tc),
      colorName(state.color),
      moveName(state.firstMove),
      state.total,
      state.hiddenUnknown
    )
  );
}

function renderBaselines() {
  const box = $('baseline');
  const dict = t();
  if (!state.baselines.length) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const byTc = new Map(state.baselines.map(b => [b.tc, b]));
  const order = ['bullet', 'blitz', 'rapid'];
  const items = (state.tc === 'all' ? order : [state.tc])
    .map(tc => {
      const b = byTc.get(tc);
      if (b) {
        return `<span>${colorName(state.color)} ${tcName(tc)}: <strong>${dict.pct(Math.round(b.score * 100))}</strong> (${b.n})</span>`;
      }
      const tip = state.lang === 'tr'
        ? `Son ${state.games.length} oyunda ${colorName(state.color)} ${tcName(tc)} oyunu yok; görmek için tıkla.`
        : `No ${colorName(state.color)} ${tcName(tc)} games in the last ${state.games.length} games; click to view.`;
      return `<button type="button" class="baseline-empty" data-tc="${tc}" title="${esc(tip)}">${colorName(state.color)} ${tcName(tc)}: 0</button>`;
    })
    .join('');
  box.innerHTML = `<span>${dict.baselinesLabel}</span>${items}`;
  box.hidden = false;
}

function sortedRows(rows) {
  const { key, dir } = state.sort;
  const mul = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const diff = a[key] - b[key];
    return diff !== 0 ? diff * mul : b.n - a.n;
  });
}

function formatLoss(val) {
  const dict = t();
  if (Math.abs(val) < 0.05) return dict.dec('0.0');
  const abs = dict.dec(Math.abs(val).toFixed(1));
  return val > 0 ? `<span class="num-loss">-${abs}</span>` : `<span class="num-gain">+${abs}</span>`;
}

const cells = (s, shareDenom, shareTitle) => {
  const dict = t();
  const [w, d, l] = [s.w, s.d, s.l].map(x => pctNum(x, s.n));
  const [lw, ld, ll] = dict.wdl;
  const movesText = s.avgMoves > 0 ? Math.round(s.avgMoves) : '—';
  return `<td>${s.n} <small title="${shareTitle}">${dict.pct(pctNum(s.n, shareDenom))}</small></td>
    <td>
      <div class="wdl" aria-hidden="true">
        <i style="flex:${s.w}"></i><i style="flex:${s.d}"></i><i style="flex:${s.l}"></i>
      </div>
      <div class="wdl-legend">
        <span class="wdl-w">${lw} ${dict.pct(w)}</span>
        <span class="wdl-d">${ld} ${dict.pct(d)}</span>
        <span class="wdl-l">${ll} ${dict.pct(l)}</span>
      </div>
    </td>
    <td title="${dict.impactTitle}">${formatLoss(s.loss)}</td>
    <td class="moves">${movesText}</td>`;
};

function sortHeader(key, label, cls = '') {
  const active = state.sort.key === key;
  const arrow = active ? (state.sort.dir === 'desc' ? '↓' : '↑') : '';
  return `<th class="${cls}"><button type="button" class="sort-btn" data-sort="${key}" aria-current="${active}">${label} ${arrow}</button></th>`;
}

function render() {
  const dict = t();
  const min = Math.max(1, Number($('min').value) || 1);
  const { rows, baselines, hiddenUnknown } = analyze(state.games, state.color, state.firstMove);
  state.baselines = baselines;
  state.hiddenUnknown = hiddenUnknown;
  state.total = rows.reduce((sum, r) => sum + r.n, 0);
  state.rows = sortedRows(rows);

  updateStatusSummary();
  renderBaselines();

  if (!rows.length) {
    $('kpis').innerHTML = '';
    if (!state.user || state.lastError) {
      $('results').innerHTML = '';
    } else if (!state.games.length) {
      $('results').innerHTML = `<div class="empty-card">${dict.emptyNoGames(state.hasArchives)}</div>`;
    } else {
      $('results').innerHTML = `<div class="empty-card">${dict.emptyColorMove(colorName(state.color), moveName(state.firstMove))}</div>`;
    }
    return;
  }

  const eligible = rows.filter(r => r.n >= min);
  const mostPlayed = rows[0];
  const best = [...eligible].sort((a, b) => b.score - a.score || b.w / b.n - a.w / a.n)[0];
  const bestKey = best ? `${best.color}|${best.name}` : '';
  const leaks = eligible
    .filter(r => r.loss >= 0.05 && `${r.color}|${r.name}` !== bestKey)
    .sort((a, b) => b.loss - a.loss)
    .slice(0, 3);
  const leakKeys = new Set(leaks.map(r => `${r.color}|${r.name}`));

  const tipBtn = tip => (tip ? `<button type="button" class="info-tip" data-tip="${esc(tip)}" aria-label="${esc(tip)}">i</button>` : '');
  const kpi = (title, r, detail, extraClass = '', tip = '') => `
    <div class="kpi ${extraClass}">
      <div class="kpi-label"><span>${title}</span>${tipBtn(tip)}</div>
      <strong>${r ? esc(r.name) : dict.none}</strong>
      <small>${r ? `${colorName(r.color)} · ${detail(r)}` : dict.noEligible(min)}</small>
    </div>`;

  $('kpis').innerHTML =
    kpi(dict.kpiMostPlayed, mostPlayed, r => `${dict.gamesCount(r.n)} (${dict.pct(pctNum(r.n, state.total))})`) +
    kpi(dict.kpiBestScore, best, r => `${dict.scoreLabel(dict.pct(Math.round(r.score * 100)))} (${dict.gamesCount(r.n)})`, '', dict.bestInfo(min)) +
    (eligible.length && !leaks.length
      ? `<div class="kpi"><div class="kpi-label"><span>${dict.kpiWeakSpot}</span>${tipBtn(dict.weakInfo(min))}</div><strong>${dict.none}</strong><small>${dict.noLeakDetail}</small></div>`
      : kpi(dict.kpiWeakSpot, leaks[0], r => dict.lossDetail(dict.dec(r.loss.toFixed(1)), r.n), 'leak-card', dict.weakInfo(min)));

  const body = state.rows.map((r, i) => {
    const rowKey = `${r.color}|${r.name}`;
    const open = state.open.has(rowKey);
    const eco = r.eco ? `<span class="eco">${esc(r.eco)}</span>` : '';
    const colorBadge = `<span class="color-badge ${r.color}">${colorName(r.color)}</span>`;
    const tag = leakKeys.has(rowKey) ? `<span class="tag">${dict.weakBadge(dict.dec(r.loss.toFixed(1)))}</span>` : '';
    const main = `<tr>
      <td><button type="button" class="toggle" data-i="${i}" aria-expanded="${open}">${open ? '▾' : '▸'} ${eco}${esc(r.name)}</button>${colorBadge}${tag}</td>
      ${cells(r, state.total, dict.shareAllTitle)}
    </tr>`;
    if (!open) return main;
    return main + r.subs.map(s => {
      const sEco = s.eco ? `<span class="eco">${esc(s.eco)}</span>` : '';
      return `<tr class="sub">
        <td>${sEco}${esc(variationName(s.name))}</td>
        ${cells(s, r.n, dict.shareSubTitle)}
      </tr>`;
    }).join('');
  }).join('');

  $('results').innerHTML =
    (eligible.length ? '' : `<p class="note">${dict.noteMin(min)}</p>`) +
    `<div class="wrap">
      <table>
        <thead>
          <tr>
            <th>${dict.colOpening}</th>
            ${sortHeader('n', dict.colGames)}
            ${sortHeader('score', dict.colResult)}
            ${sortHeader('loss', dict.colImpact)}
            ${sortHeader('avgMoves', dict.colMoves, 'moves')}
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>`;
}

$('lang').addEventListener('click', e => {
  const btn = e.target.closest('button[data-lang]');
  if (!btn || btn.dataset.lang === state.lang) return;
  state.lang = btn.dataset.lang;
  try {
    localStorage.setItem('sop:lang', state.lang);
  } catch {}
  applyStaticTranslations();
  render();
});

$('form').addEventListener('submit', e => {
  e.preventDefault();
  const user = $('user').value.trim().toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(user)) {
    state.lastError = '';
    setStatus(t().invalidUser, true);
    return;
  }
  state.user = user;
  load();
});

for (const id of ['color', 'first-move', 'tc']) {
  $(id).addEventListener('click', e => {
    const btn = e.target.closest('button[data-v]');
    if (!btn) return;
    const v = btn.dataset.v;
    const stateKey = id === 'first-move' ? 'firstMove' : id;
    state[stateKey] = v;
    for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.v === v);
    if (id === 'tc') {
      load();
    } else {
      state.open.clear();
      render();
    }
  });
}

function updateRange(input, valueEl) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const val = Number(input.value);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--p', `${pct}%`);
  valueEl.textContent = val;
}

$('limit').addEventListener('input', () => updateRange($('limit'), $('limit-val')));
$('min').addEventListener('input', () => {
  updateRange($('min'), $('min-val'));
  render();
});

$('baseline').addEventListener('click', e => {
  const btn = e.target.closest('button[data-tc]');
  if (!btn) return;
  const tc = btn.dataset.tc;
  state.tc = tc;
  for (const b of $('tc').children) b.setAttribute('aria-pressed', b.dataset.v === tc);
  load();
});

$('results').addEventListener('click', e => {
  const sortBtn = e.target.closest('button[data-sort]');
  if (sortBtn) {
    const key = sortBtn.dataset.sort;
    if (state.sort.key === key) {
      state.sort.dir = state.sort.dir === 'desc' ? 'asc' : 'desc';
    } else {
      state.sort = { key, dir: 'desc' };
    }
    render();
    $('results').querySelector(`button[data-sort="${key}"]`)?.focus();
    return;
  }

  const toggleBtn = e.target.closest('button[data-i]');
  if (!toggleBtn) return;
  const r = state.rows[Number(toggleBtn.dataset.i)];
  if (!r) return;
  const key = `${r.color}|${r.name}`;
  state.open.has(key) ? state.open.delete(key) : state.open.add(key);
  render();
  $('results').querySelector(`button[data-i="${toggleBtn.dataset.i}"]`)?.focus();
});

updateRange($('limit'), $('limit-val'));
updateRange($('min'), $('min-val'));
applyStaticTranslations();
