const API = 'https://api.chess.com/pub/player/';
const TTL = 10 * 60 * 1000;
const memory = new Map();
const ALLOWED_TC = new Set(['bullet', 'blitz', 'rapid']);
const DRAWS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);
const CACHE_PREFIX = 'v4:';
const CACHE_META_KEY = 'sop:cache-meta';
// localStorage tarayıcıda genelde ~5 MB UTF-16 alanı sunar; 4 MB üstünde en eski kayıtlar silinir.
const MAX_CACHE_BYTES = 4 * 1024 * 1024;
const TARGET_CACHE_BYTES = 3.5 * 1024 * 1024;

export class AppError extends Error {}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function getJSON(url, signal) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { signal });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new AppError('Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.');
    }
    if (res.ok) return res.json();
    if (res.status === 404) throw new AppError('Kullanıcı bulunamadı. Adın yazımını kontrol et.');
    if (res.status === 429 && attempt < 2) {
      await sleep(3000, signal);
      continue;
    }
    if (res.status === 429) {
      throw new AppError('Chess.com istek sınırı aşıldı (429). Biraz bekleyip tekrar dene.');
    }
    throw new AppError(`Chess.com isteği başarısız oldu (${res.status}). Biraz sonra tekrar dene.`);
  }
}

async function cached(key, load) {
  const hit = memory.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  const data = await load();
  memory.set(key, { at: Date.now(), data });
  return data;
}

export function extractSlug(url = '') {
  const clean = String(url).split('?')[0].replace(/\/+$/, '');
  const raw = clean.split('/').pop() || '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function parseMoveCount(pgn = '') {
  const body = pgn.replace(/\[[^\]]*\]|\{[^}]*\}|\([^)]*\)/g, '');
  const numbers = body.match(/\d+(?=\.)/g);
  return numbers ? Number(numbers.at(-1)) : 0;
}

export function parseFirstMove(pgn = '') {
  const body = pgn.replace(/\[[^\]]*\]|\{[^}]*\}|\([^)]*\)/g, '');
  const match = body.match(/\b1\.\s*([A-Za-z0-9+=#-]+)/);
  if (!match) return 'other';
  const move = match[1];
  if (move === 'e4') return 'e4';
  if (move === 'd4') return 'd4';
  return 'other';
}

export function compact(g, user) {
  const color = g.white?.username?.toLowerCase() === user ? 'white' : 'black';
  const pgn = g.pgn || '';
  const url = pgn.match(/\[ECOUrl "([^"]+)"\]/)?.[1] || g.eco || '';
  const eco = pgn.match(/\[ECO "([A-E]\d{2})"\]/)?.[1] || '';
  const r = g[color]?.result;
  return {
    color,
    tc: g.time_class,
    end: g.end_time || 0,
    eco,
    firstMove: parseFirstMove(pgn),
    slug: extractSlug(url),
    result: r === 'win' ? 'w' : DRAWS.has(r) ? 'd' : 'l',
    moves: parseMoveCount(pgn)
  };
}

export function isEligibleGame(g) {
  return Boolean(
    g &&
    g.rated &&
    g.rules === 'chess' &&
    ALLOWED_TC.has(g.time_class) &&
    g.white?.username &&
    g.black?.username &&
    g.white.result !== 'aborted' &&
    g.black.result !== 'aborted'
  );
}

function entryBytes(key, value) {
  return (key.length + value.length) * 2;
}

function readCacheMeta() {
  try {
    const raw = localStorage.getItem(CACHE_META_KEY);
    const meta = raw ? JSON.parse(raw) : {};
    return meta && typeof meta === 'object' ? meta : {};
  } catch {
    return {};
  }
}

function writeCacheMeta(meta) {
  try {
    localStorage.setItem(CACHE_META_KEY, JSON.stringify(meta));
  } catch {}
}

function touchCacheEntry(key) {
  const meta = readCacheMeta();
  if (!meta[key]) return;
  meta[key].at = Date.now();
  writeCacheMeta(meta);
}

function evictCacheIfNeeded(incomingBytes, targetBytes = MAX_CACHE_BYTES) {
  const meta = readCacheMeta();
  const entries = [];
  let total = 0;

  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    // Eski sürüm önbellek anahtarlarını temizle (v1:, v2:, v3:)
    if (/^v[1-3]:/.test(k)) {
      localStorage.removeItem(k);
      delete meta[k];
      i--;
      continue;
    }
    if (!k.startsWith(CACHE_PREFIX)) continue;
    const val = localStorage.getItem(k) || '';
    const size = entryBytes(k, val);
    total += size;
    entries.push({ key: k, size, at: meta[k]?.at || 0 });
  }

  if (total + incomingBytes <= targetBytes) return;

  // En eski kullanılan (LRU) kayıtlardan başlayarak hedef altına inene kadar sil
  entries.sort((a, b) => a.at - b.at);
  for (const e of entries) {
    if (total + incomingBytes <= TARGET_CACHE_BYTES) break;
    localStorage.removeItem(e.key);
    delete meta[e.key];
    total -= e.size;
  }
  writeCacheMeta(meta);
}

function saveMonthCache(key, list) {
  const payload = JSON.stringify(list);
  const bytes = entryBytes(key, payload);
  if (bytes > TARGET_CACHE_BYTES) return;
  try {
    evictCacheIfNeeded(bytes, MAX_CACHE_BYTES);
    localStorage.setItem(key, payload);
    const meta = readCacheMeta();
    meta[key] = { size: bytes, at: Date.now() };
    writeCacheMeta(meta);
  } catch {
    try {
      evictCacheIfNeeded(bytes, TARGET_CACHE_BYTES * 0.5);
      localStorage.setItem(key, payload);
      const meta = readCacheMeta();
      meta[key] = { size: bytes, at: Date.now() };
      writeCacheMeta(meta);
    } catch {}
  }
}

async function loadMonth(url, user, signal) {
  // Ay bitmişse veri değişmez: localStorage'a sıkıştırılmış olarak yazılır.
  const [y, m] = url.split('/').slice(-2).map(Number);
  const past = Number.isFinite(y) && Number.isFinite(m) && Date.now() > Date.UTC(y, m, 2);
  const key = `${CACHE_PREFIX}${user}:${y}-${m}`;
  if (past) {
    try {
      const s = localStorage.getItem(key);
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) {
          touchCacheEntry(key);
          return parsed;
        }
      }
    } catch {}
  }
  const data = await getJSON(url, signal);
  const rawGames = Array.isArray(data?.games) ? data.games : [];
  const list = rawGames
    .filter(isEligibleGame)
    .map(g => compact(g, user))
    .sort((a, b) => b.end - a.end);
  if (past) {
    saveMonthCache(key, list);
  }
  return list;
}

// Aylar en yeniden eskiye, sırayla çekilir; limit dolunca durulur.
export async function fetchGames(user, tc, limit, signal, onProgress) {
  const data = await cached(`a:${user}`, () => getJSON(`${API}${user}/games/archives`, signal));
  const archives = Array.isArray(data?.archives) ? data.archives : [];
  if (!archives.length) {
    return { games: [], hasArchives: false, scannedMonths: 0, totalMonths: 0 };
  }
  const games = [];
  const months = [...archives].reverse();
  let scannedMonths = 0;
  for (let i = 0; i < months.length && games.length < limit; i++) {
    const list = await cached(`m:${user}:${months[i]}`, () => loadMonth(months[i], user, signal));
    scannedMonths = i + 1;
    const filtered = tc === 'all' ? list : list.filter(g => g.tc === tc);
    games.push(...filtered.slice(0, limit - games.length));
    onProgress?.(games.length, scannedMonths, months.length);
  }
  return { games, hasArchives: true, scannedMonths, totalMonths: months.length };
}