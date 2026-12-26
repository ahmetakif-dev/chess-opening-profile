const points = { w: 1, d: 0.5, l: 0 };
const FAMILY_KEYWORD = /^(Defense|Game|Opening|Gambit|Countergambit|Attack|System)$/;
const SPECIAL_PREFIXES = [
  ['Ruy', 'Lopez'],
  ['Giuoco', 'Piano'],
  ["Queen's", 'Gambit'],
  ['Queens', 'Gambit'],
  ["King's", 'Gambit'],
  ['Kings', 'Gambit']
];

export function parseOpening(slug = '') {
  const cleaned = String(slug)
    .trim()
    .replace(/-\d+\.{1,3}.*$/, '')
    .replace(/\.{3}.*$/, '')
    .replace(/-\d+$/, '');

  if (!cleaned || /^undefined$/i.test(cleaned)) {
    return { family: 'Bilinmeyen açılış', variation: 'Ana hat' };
  }

  const words = cleaned.split('-').filter(Boolean);
  if (!words.length) {
    return { family: 'Bilinmeyen açılış', variation: 'Ana hat' };
  }

  for (const prefix of SPECIAL_PREFIXES) {
    if (
      words.length >= prefix.length &&
      prefix.every((p, idx) => words[idx].toLowerCase() === p.toLowerCase())
    ) {
      return {
        family: words.slice(0, prefix.length).join(' '),
        variation: words.slice(prefix.length).join(' ') || 'Ana hat'
      };
    }
  }

  const i = words.findIndex(w => FAMILY_KEYWORD.test(w));
  const cut = i < 0 ? Math.min(2, words.length) : i + 1;
  return {
    family: words.slice(0, cut).join(' '),
    variation: words.slice(cut).join(' ') || 'Ana hat'
  };
}

function add(map, key, init, g, baseline) {
  let s = map.get(key);
  if (!s) {
    s = {
      ...init,
      n: 0,
      w: 0,
      d: 0,
      l: 0,
      moves: 0,
      movesN: 0,
      loss: 0,
      ecoCounts: new Map()
    };
    map.set(key, s);
  }
  s.n++;
  s[g.result]++;
  if (g.moves > 0) {
    s.moves += g.moves;
    s.movesN++;
  }
  if (g.eco) {
    s.ecoCounts.set(g.eco, (s.ecoCounts.get(g.eco) || 0) + 1);
  }
  // Oyun başına (genel skor - sonuç) toplamı = n × (genel skor - açılış skoru)
  // Karşılaştırma aynı renk ve aynı zaman kontrolü içinde yapılır.
  s.loss += baseline - points[g.result];
  return s;
}

function finalize(s) {
  let topEco = '';
  let maxEco = 0;
  for (const [code, count] of s.ecoCounts) {
    if (count > maxEco) {
      maxEco = count;
      topEco = code;
    }
  }
  const score = s.n ? (s.w + 0.5 * s.d) / s.n : 0;
  const avgMoves = s.movesN ? s.moves / s.movesN : 0;
  return { ...s, eco: topEco, score, avgMoves };
}

function classifyMoveGroup(g, family) {
  // Doğrudan 1. e4 veya 1. d4 oynandıysa bunu koru
  if (g.firstMove === 'e4' || g.firstMove === 'd4') return g.firstMove;

  // Transpozisyon (hamle sırası değişimi) kontrolü: ör. 1. Nf3 / 1. c4 / 1. g3 ile d4 veya e4 açılışına geçilmişse
  const eco = g.eco || '';
  const letter = eco[0];
  const num = Number(eco.slice(1));

  if (
    letter === 'D' ||
    letter === 'E' ||
    (letter === 'A' && Number.isFinite(num) && num >= 45 && num <= 99) ||
    /^(Kings|King's) Indian Defense|Catalan Opening|(Queens|Queen's) Gambit|Slav Defense|Semi Slav|Nimzo Indian|(Queens|Queen's) Indian|Bogo Indian|Gr[uü]en?feld|Benoni|Dutch Defense|Indian Game|London System|Torre Attack|Trompowsky|Colle System/i.test(family)
  ) {
    return 'd4';
  }

  if (
    letter === 'B' ||
    letter === 'C' ||
    /Sicilian Defense|French Defense|Caro Kann|Ruy Lopez|Italian Game|Scotch Game|Petrov|Scandinavian|Philidor|Alekhine|Pirc Defense|Modern Defense|Vienna Game|(Kings|King's) Gambit/i.test(family)
  ) {
    return 'e4';
  }

  return 'other';
}

export function analyze(games, color, firstMove = 'all') {
  // Her (renk, zaman kontrolü) ikilisi için genel ortalama skor
  const base = new Map();
  for (const g of games) {
    const k = `${g.color}|${g.tc}`;
    const b = base.get(k) || { n: 0, p: 0, color: g.color, tc: g.tc };
    b.n++;
    b.p += points[g.result];
    base.set(k, b);
  }

  const baselines = [...base.values()]
    .filter(b => b.color === color)
    .map(b => ({ color: b.color, tc: b.tc, n: b.n, score: b.p / b.n }));

  const families = new Map();
  let hiddenUnknown = 0;
  for (const g of games) {
    if (g.color !== color) continue;
    const { family, variation } = parseOpening(g.slug);
    if (family === 'Bilinmeyen açılış') {
      hiddenUnknown++;
      continue;
    }
    if (firstMove !== 'all' && classifyMoveGroup(g, family) !== firstMove) continue;
    const b = base.get(`${g.color}|${g.tc}`);
    const baseline = b.p / b.n;
    const f = add(
      families,
      `${g.color}|${family}`,
      { name: family, color: g.color, subs: new Map() },
      g,
      baseline
    );
    add(f.subs, variation, { name: variation }, g, baseline);
  }

  const rows = [...families.values()].map(f => {
    const fin = finalize(f);
    fin.subs = [...f.subs.values()]
      .map(finalize)
      .sort((a, b) => b.n - a.n || b.loss - a.loss);
    return fin;
  }).sort((a, b) => b.n - a.n);

  return { rows, baselines, hiddenUnknown };
}
