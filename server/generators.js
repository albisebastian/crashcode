// Each generator takes a seeded rng and returns { q, a, w: [3 wrong], e }.
// Answers are computed, and puzzles are checked by brute force to have one solution.
const n = (x) => String(Math.round(x * 100) / 100);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p, q) => { const g = gcd(p, q) || 1; return q / g === 1 ? String(p / g) : `${p / g}/${q / g}`; };
const fact = (k) => (k < 2 ? 1 : k * fact(k - 1));
const C = (a, b) => (b < 0 || b > a ? 0 : fact(a) / fact(b) / fact(a - b));
const perms = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map((p) => [x, ...p])));
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const NAMES = ['Asha', 'Bala', 'Charu', 'Dev', 'Esha', 'Farid', 'Gita', 'Hari'];

// Pick three distinct wrong options: likely mistakes first, then nearby values.
function opts(r, ans, wrong, fmt = n) {
  const a = fmt(ans);
  const w = [];
  const add = (v) => { const s = fmt(v); if (s !== a && !w.includes(s) && !/NaN|Infinity|undefined/.test(s)) w.push(s); };
  wrong.forEach((v) => { if (w.length < 3 && !(ans >= 0 && v < 0)) add(v); });
  const step = Number.isInteger(ans) ? Math.max(1, Math.round(Math.abs(ans) * 0.08)) : Math.max(0.5, Math.abs(ans) * 0.1);
  for (let k = 1; w.length < 3; k++) { add(ans + k * step); if (w.length < 3 && (ans - k * step > 0 || ans < 0)) add(ans - k * step); }
  return { a, w: w.slice(0, 3) };
}
const unit = (pre, post = '') => (v) => `${pre}${n(v)}${post}`;
const rs = unit('₹');

export const APT = [
  ['b', 'Percentages', (r) => {
    const up = r.pick([10, 20, 25, 30, 40, 50]), dn = r.pick([10, 20, 25, 30]);
    const v = (1 + up / 100) * (1 - dn / 100) * 100 - 100;
    const f = (x) => (Math.abs(x) < 1e-9 ? 'No change' : `${n(Math.abs(x))}% ${x > 0 ? 'increase' : 'decrease'}`);
    return { q: `A price is raised by ${up}% and then cut by ${dn}%. What is the net change?`, ...opts(r, v, [up - dn, -v, up + dn, v + 2, v - 3, v + 5], f), e: `Multiply the factors: ${n(1 + up / 100)} × ${n(1 - dn / 100)} = ${((100 + v) / 100).toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}. Percentages act on different bases, so you cannot simply subtract them.` };
  }],
  ['b', 'Averages', (r) => {
    const k = r.int(5, 12), avg = r.int(20, 50), up = r.int(1, 4);
    return { q: `The average of ${k} numbers is ${avg}. One more number is added and the average becomes ${avg + up}. What number was added?`, ...opts(r, (k + 1) * (avg + up) - k * avg, [avg + up, avg + k * up, (k + 1) * up]), e: `New total ${k + 1} × ${avg + up} = ${(k + 1) * (avg + up)}. Old total ${k} × ${avg} = ${k * avg}. The difference is the added number.` };
  }],
  ['b', 'Ratio', (r) => {
    const a = r.int(2, 5), b = a + r.int(1, 3), c = b + r.int(1, 3), u = r.int(20, 90) * 10;
    return { q: `₹${(a + b + c) * u} is shared among three people in the ratio ${a} : ${b} : ${c}. How much does the person with the largest share get?`, ...opts(r, c * u, [b * u, a * u, (a + b) * u], rs), e: `There are ${a + b + c} parts, so one part is ₹${u}. The largest share is ${c} × ${u} = ₹${c * u}.` };
  }],
  ['b', 'Simple interest', (r) => {
    const p = r.int(4, 20) * 500, t = r.int(2, 6), i = r.int(4, 12);
    return { q: `What is the simple interest on ₹${p} at ${i}% per year for ${t} years?`, ...opts(r, p * i * t / 100, [p * i / 100, p * (1 + i * t / 100), p * i * (t + 1) / 100], rs), e: `Interest = P × R × T / 100 = ${p} × ${i} × ${t} / 100 = ₹${n(p * i * t / 100)}.` };
  }],
  ['b', 'Trains', (r) => {
    const ms = r.pick([10, 15, 20, 25]), s = r.int(6, 24);
    return { q: `A train moving at ${ms * 3.6} km/h passes a pole in ${s} seconds. How long is the train?`, ...opts(r, ms * s, [ms * 3.6 * s, ms * (s + 2), ms * (s - 2)], unit('', ' m')), e: `${ms * 3.6} km/h × 5/18 = ${ms} m/s. Passing a pole covers the train's own length: ${ms} × ${s} = ${ms * s} m.` };
  }],
  ['b', 'Average speed', (r) => {
    const [a, b] = r.pick([[40, 60], [30, 60], [20, 30], [60, 90], [45, 90], [24, 48], [36, 45], [50, 75]]);
    return { q: `You drive to work at ${a} km/h and return along the same road at ${b} km/h. What is your average speed for the whole trip?`, ...opts(r, 2 * a * b / (a + b), [(a + b) / 2, a, b], unit('', ' km/h')), e: `For equal distances use 2ab / (a + b) = ${2 * a * b} / ${a + b}. The simple mean is wrong because more time is spent at the slower speed.` };
  }],
  ['i', 'Time and work', (r) => {
    const [a, b, t] = r.pick([[10, 15, 6], [12, 6, 4], [20, 30, 12], [12, 24, 8], [18, 9, 6], [15, 30, 10], [24, 40, 15], [21, 28, 12]]);
    return { q: `One person finishes a job in ${a} days, another in ${b} days. How long do they take working together?`, ...opts(r, t, [(a + b) / 2, Math.abs(a - b), t + 2], unit('', ' days')), e: `Combined daily rate is 1/${a} + 1/${b} = 1/${t}, so the job takes ${t} days.` };
  }],
  ['i', 'Profit and loss', (r) => {
    const mk = r.pick([20, 25, 40, 50, 60]), d = r.pick([10, 15, 20]);
    const v = (100 + mk) * (1 - d / 100) - 100;
    const f = (x) => `${n(Math.abs(x))}% ${x >= 0 ? 'profit' : 'loss'}`;
    return { q: `A shop marks goods ${mk}% above cost, then gives a ${d}% discount. What is the profit or loss?`, ...opts(r, v, [mk - d, v + 5, mk, v + 3], f), e: `Take cost as 100. Marked price is ${100 + mk}. After the discount it sells for ${n(100 + v)}, which is ${f(v)}.` };
  }],
  ['i', 'Trains', (r) => {
    const l1 = r.int(5, 15) * 20, l2 = r.int(5, 15) * 20, t = r.pick([10, 20]), sum = (l1 + l2) / t;
    const a = Math.max(5, Math.round(sum * 0.6)), b = sum - a;
    return { q: `Two trains ${l1} m and ${l2} m long travel towards each other at ${n(a)} m/s and ${n(b)} m/s. How long do they take to cross completely?`, ...opts(r, t, [l1 / sum, l2 / sum, t * 2], unit('', ' s')), e: `Opposite directions, so add the speeds: ${n(sum)} m/s. Distance is both lengths: ${l1 + l2} m. Time = ${l1 + l2} / ${n(sum)} = ${t} s.` };
  }],
  ['i', 'Compound interest', (r) => {
    const p = r.int(2, 12) * 1000, i = r.pick([5, 10, 20]);
    return { q: `What is the difference between compound and simple interest on ₹${p} at ${i}% per year for 2 years?`, ...opts(r, p * i * i / 1e4, [p * i / 100, 2 * p * i * i / 1e4, p * i * i / 1e3], rs), e: `For two years the difference is P(R/100)² = ${p} × ${i / 100}², the interest earned on the first year's interest.` };
  }],
  ['i', 'Mixtures', (r) => {
    const milk = r.pick([3, 4, 5]), water = 1, u = r.int(4, 12), tot = (milk + water) * u, add = milk * u - water * u;
    return { q: `A ${tot} litre mixture has milk and water in the ratio ${milk} : ${water}. How much water must be added to make the ratio 1 : 1?`, ...opts(r, add, [milk * u, tot / 2, u], unit('', ' litres')), e: `Milk is ${milk * u} L and water is ${u} L. Equal amounts need ${milk * u} − ${u} = ${add} L more water.` };
  }],
  ['i', 'Ages', (r) => {
    const son = r.int(6, 14), k = r.pick([3, 4]), y = (k - 2) * son;
    return { q: `A mother is ${k} times as old as her son, who is ${son}. In how many years will she be exactly twice his age?`, ...opts(r, y, [son, y + son, y - 3], unit('', ' years')), e: `Solve ${k * son} + t = 2(${son} + t). That gives t = ${k * son} − ${2 * son} = ${y}.` };
  }],
  ['a', 'Probability', (r) => {
    const a = r.int(3, 6), b = r.int(3, 6), t = a + b;
    const f = ([p, q]) => frac(p, q);
    const ans = f([a * (a - 1) + b * (b - 1), t * (t - 1)]);
    const w = [...new Set([f([2 * a * b, t * (t - 1)]), f([a * a + b * b, t * t]), f([a * (a - 1), t * (t - 1)]), f([b * (b - 1), t * (t - 1)]), '1/2', '3/7', '5/9'])].filter((x) => x !== ans).slice(0, 3);
    return { q: `A bag holds ${a} red and ${b} blue balls. Two are drawn without replacement. What is the probability they are the same colour?`, a: ans, w, e: `Both red: ${a}/${t} × ${a - 1}/${t - 1}. Both blue: ${b}/${t} × ${b - 1}/${t - 1}. Add them to get ${ans}.` };
  }],
  ['a', 'Permutations', (r) => {
    const [w, v] = r.pick([['ORANGE', 3], ['CANDLE', 2], ['TRIANGLE', 3], ['PROBLEM', 2], ['MACHINE', 3], ['STUDIO', 3], ['COMPUTER', 3], ['PYTHON', 1]].slice(0, 7));
    const L = w.length, ans = fact(L - v + 1) * fact(v);
    return { q: `In how many ways can the letters of ${w} be arranged so that all the vowels stay together?`, ...opts(r, ans, [fact(L), fact(L - v + 1), fact(L - v) * fact(v)]), e: `Treat the ${v} vowels as one block: ${L - v + 1} items give ${L - v + 1}! orders, and the vowels rearrange inside in ${v}! ways. ${fact(L - v + 1)} × ${fact(v)} = ${ans}.` };
  }],
  ['a', 'Number theory', (r) => {
    const b = r.int(2, 9), p = r.int(30, 150), m = r.pick([5, 7, 10, 11, 13]);
    let x = 1; for (let i = 0; i < p; i++) x = (x * b) % m;
    const cyc = []; let y = b % m; do { cyc.push(y); y = (y * b) % m; } while (y !== cyc[0] && cyc.length < 20);
    return { q: `What is the remainder when ${b}^${p} is divided by ${m}?`, ...opts(r, x, [(x + 1) % m, (x + 3) % m, (x + m - 2) % m, b % m]), e: cyc.length < 20 ? `Remainders repeat every ${cyc.length}: ${cyc.join(', ')}. ${p} mod ${cyc.length} = ${p % cyc.length}, so take position ${p % cyc.length || cyc.length} in the cycle.` : `Reduce with repeated squaring modulo ${m}.` };
  }],
  ['a', 'Boats', (r) => {
    const s = r.int(2, 5), b = s + r.int(4, 9), t = r.int(1, 3), d = (b * b - s * s) * t;
    return { q: `A boat does ${b} km/h in still water and the stream flows at ${s} km/h. It goes ${d} km downstream and returns. How long is the round trip?`, ...opts(r, d / (b + s) + d / (b - s), [2 * d / b, d / (b + s) * 2, d / (b - s) * 2], unit('', ' hours')), e: `Downstream ${b + s} km/h takes ${n(d / (b + s))} h. Upstream ${b - s} km/h takes ${n(d / (b - s))} h.` };
  }],
  ['a', 'Pipes', (r) => {
    const [a, b, c, t] = r.pick([[10, 15, 30, 7.5], [6, 12, 12, 6], [12, 15, 20, 10], [4, 12, 6, 6], [10, 20, 20, 10], [8, 24, 12, 12]]);
    return { q: `Pipes A and B fill a tank in ${a} and ${b} hours. Drain C empties it in ${c} hours. With all three open, how long does an empty tank take to fill?`, ...opts(r, t, [a * b / (a + b), a + b - c, t + 2, t - 1.5], unit('', ' hours')), e: `Net rate = 1/${a} + 1/${b} − 1/${c} = 1/${n(t)} of the tank each hour.` };
  }],
  ['a', 'Counting', (r) => {
    const m = r.int(5, 8), w = r.int(4, 7), k = 4, ans = C(m + w, k) - C(m, k);
    return { q: `A committee of ${k} is chosen from ${m} men and ${w} women. How many committees have at least one woman?`, ...opts(r, ans, [C(m + w, k), w * C(m + w - 1, k - 1), C(m, k), w * C(m, 3)]), e: `Count all committees and remove the all-male ones: C(${m + w},${k}) − C(${m},${k}) = ${C(m + w, k)} − ${C(m, k)} = ${ans}. Picking one woman first and then any three counts some committees twice.` };
  }],
];

const DIRS = ['north', 'east', 'south', 'west'];
const letter = (i) => String.fromCharCode(65 + ((i % 26) + 26) % 26);

// Add true clues until only the real arrangement survives, then drop redundant ones.
function solveClues(r, all, truth, clues) {
  const used = [];
  let left = all;
  for (const c of r.shuffle(clues)) {
    const next = left.filter(c.ok);
    if (next.length < left.length) { used.push(c); left = next; }
    if (left.length === 1) break;
  }
  if (left.length !== 1 || left[0].join() !== truth.join()) return null;
  for (const c of [...used]) {
    const rest = used.filter((x) => x !== c);
    if (all.filter((p) => rest.every((x) => x.ok(p))).length === 1) used.splice(used.indexOf(c), 1);
  }
  return used;
}

function lineup(r, size) {
  const people = r.shuffle(NAMES).slice(0, size).sort();
  const all = perms(people), truth = r.pick(all), clues = [];
  for (const a of people) {
    if (truth.indexOf(a) > 0 && truth.indexOf(a) < size - 1) clues.push({ t: `${a} is not at either end.`, ok: (p) => p.indexOf(a) > 0 && p.indexOf(a) < size - 1 });
    for (const b of people) {
      if (a === b) continue;
      const d = truth.indexOf(b) - truth.indexOf(a);
      if (d > 0) clues.push({ t: `${a} is somewhere to the left of ${b}.`, ok: (p) => p.indexOf(a) < p.indexOf(b) });
      if (d > 1) clues.push({ t: `Exactly ${d - 1} ${d === 2 ? 'person stands' : 'people stand'} between ${a} and ${b}.`, ok: (p) => Math.abs(p.indexOf(a) - p.indexOf(b)) === d });
      if (Math.abs(d) > 1 && a < b) clues.push({ t: `${a} and ${b} are not next to each other.`, ok: (p) => Math.abs(p.indexOf(a) - p.indexOf(b)) > 1 });
    }
  }
  const used = solveClues(r, all, truth, clues);
  const k = r.int(0, size - 1);
  return { q: `${size} people stand in a row, facing you. Positions are counted from your left.\n${used.map((c) => `• ${c.t}`).join('\n')}\nWho is ${ORD[k]} from the left?`, a: truth[k], w: r.shuffle(people.filter((x) => x !== truth[k])).slice(0, 3), e: `Only one order fits every clue: ${truth.join(', ')}. Start with the clue that fixes a gap, list its few placements, then strike out those that break the others.` };
}

function circle(r) {
  const people = r.shuffle(NAMES).slice(0, 6).sort(), [first, ...rest] = people;
  const all = perms(rest).map((p) => [first, ...p]), truth = r.pick(all);
  const z = r.pick(people), kind = r.pick([['directly opposite', 3], ['immediately to the left of', 1], ['immediately to the right of', 5]]);
  const ans = truth[(truth.indexOf(z) + kind[1]) % 6], clues = [];
  const gap = (p, a, b) => (p.indexOf(a) - p.indexOf(b) + 6) % 6; // seats run clockwise, and clockwise is a sitter's left
  for (const a of people) for (const b of people) {
    if (a === b || (a === z && b === ans) || (a === ans && b === z)) continue;
    const g = gap(truth, a, b);
    if (g === 3 && a < b) clues.push({ t: `${a} sits opposite ${b}.`, ok: (p) => gap(p, a, b) === 3 });
    if (g === 1) clues.push({ t: `${a} sits immediately to the left of ${b}.`, ok: (p) => gap(p, a, b) === 1 });
    if (g === 2) clues.push({ t: `${a} sits second to the left of ${b}.`, ok: (p) => gap(p, a, b) === 2 });
    if (g !== 1 && g !== 5 && a < b) clues.push({ t: `${a} is not next to ${b}.`, ok: (p) => gap(p, a, b) !== 1 && gap(p, a, b) !== 5 });
  }
  const used = solveClues(r, all, truth, clues);
  return { q: `Six friends sit at a round table, evenly spaced and facing the centre.\n${used.map((c) => `• ${c.t}`).join('\n')}\nWho sits ${kind[0]} ${z}?`, a: ans, w: r.shuffle(people.filter((x) => x !== ans && x !== z)).slice(0, 3), e: `Going clockwise the only valid seating is ${truth.join(', ')}. When people face the centre, a person's left is the next seat clockwise.` };
}

function knights(r) {
  const P = ['Ravi', 'Sana', 'Tara'];
  const worlds = Array.from({ length: 8 }, (_, i) => [!!(i & 1), !!(i & 2), !!(i & 4)]);
  const say = (i) => {
    const [j, k] = r.shuffle([0, 1, 2].filter((x) => x !== i)), c = r.int(1, 2);
    return r.pick([
      { t: `${P[j]} is a liar.`, v: (w) => !w[j] },
      { t: `${P[j]} and ${P[k]} are the same type.`, v: (w) => w[j] === w[k] },
      { t: `Exactly ${c === 1 ? 'one' : 'two'} of us ${c === 1 ? 'tells' : 'tell'} the truth.`, v: (w) => w.filter(Boolean).length === c },
      { t: `${P[j]} and I are different types.`, v: (w) => w[j] !== w[i] },
      { t: `At least one of the other two is a liar.`, v: (w) => !w[j] || !w[k] },
    ]);
  };
  for (;;) {
    const s = [say(0), say(1), say(2)];
    const fit = worlds.filter((w) => s.every((x, i) => x.v(w) === w[i]));
    if (fit.length !== 1) continue;
    const label = (w) => { const g = P.filter((_, i) => w[i]); return g.length === 0 ? 'None of them' : g.length === 3 ? 'All three' : g.length === 1 ? `Only ${g[0]}` : g.join(' and '); };
    const ans = label(fit[0]);
    return { q: `Each person either always tells the truth or always lies.\n${P.map((p, i) => `• ${p}: "${s[i].t}"`).join('\n')}\nWho tells the truth?`, a: ans, w: r.shuffle(worlds.map(label).filter((x) => x !== ans)).slice(0, 3), e: `Test all eight truth/lie combinations. Every truth-teller's statement must be true and every liar's false. Only one combination passes: ${ans}.` };
  }
}

// Five people on five floors. Clues are added until one arrangement is left, then spare clues are dropped.
function floors(r) {
  const who = r.shuffle(NAMES).slice(0, 5), all = perms(who), real = r.shuffle(who), at = (p, x) => p.indexOf(x) + 1;
  const pool = [];
  for (const x of who) {
    const even = at(real, x) % 2 === 0;
    pool.push([`${x} lives on an ${even ? 'even' : 'odd'}-numbered floor.`, (p) => (at(p, x) % 2 === 0) === even]);
    for (const y of who) {
      const d = at(real, x) - at(real, y);
      if (d === 1) pool.push([`${x} lives immediately above ${y}.`, (p) => at(p, x) - at(p, y) === 1]);
      if (d > 1) pool.push([`${x} lives somewhere above ${y}.`, (p) => at(p, x) > at(p, y)]);
      if (d === 2) pool.push([`Exactly one floor separates ${x} and ${y}.`, (p) => Math.abs(at(p, x) - at(p, y)) === 2]);
    }
  }
  const left = (cl) => all.filter((p) => cl.every(([, ok]) => ok(p)));
  let clues = [];
  for (const c of r.shuffle(pool)) { if (left(clues).length === 1) break; if (left([...clues, c]).length < left(clues).length) clues.push(c); }
  for (const c of [...clues]) { const rest = clues.filter((x) => x !== c); if (left(rest).length === 1) clues = rest; }
  const f = r.int(1, 5), a = real[f - 1];
  return { q: `${[...who].sort().join(', ')} live on five floors, one on each. Floor 1 is the lowest.\n${clues.map(([t]) => `• ${t}`).join('\n')}\nWho lives on floor ${f}?`, a, w: r.shuffle(who.filter((x) => x !== a)).slice(0, 3), e: `Only one order fits every clue. From floor 1 up: ${real.join(', ')}.` };
}

const KIN = {
  father: { father: 'Paternal grandfather', mother: 'Maternal grandfather', brother: 'Father', sister: 'Father' },
  mother: { father: 'Paternal grandmother', mother: 'Maternal grandmother', brother: 'Mother', sister: 'Mother' },
  brother: { father: 'Paternal uncle', mother: 'Maternal uncle', brother: 'Brother', sister: 'Brother' },
  sister: { father: 'Paternal aunt', mother: 'Maternal aunt', brother: 'Sister', sister: 'Sister' },
};
function kin(r) {
  const rel = Object.keys(KIN), sign = r.shuffle(['+', '−', '×', '÷']), x = r.pick(rel), y = r.pick(rel), a = KIN[x][y];
  const s = (k) => sign[rel.indexOf(k)], every = [...new Set(rel.flatMap((k) => Object.values(KIN[k])))];
  return { q: `${rel.map((k) => `P ${s(k)} Q means P is the ${k} of Q.`).join('\n')}\nBrothers and sisters share both parents. In A ${s(x)} B ${s(y)} C, what is A to C?`, a, w: r.shuffle(every.filter((v) => v !== a)).slice(0, 3), e: `A is the ${x} of B, and B is the ${y} of C. So A is C's ${a.toLowerCase()}.` };
}

const FORMS = [
  ['All A are B. All B are C.', 'All A are C', ['All C are A', 'All B are A', 'No A are C'], 'A sits inside B, and B sits inside C. So A sits inside C.'],
  ['All A are B. No B are C.', 'No A are C', ['Some A are C', 'All C are A', 'All B are A'], 'A sits inside B, and B never touches C. So A cannot touch C.'],
  ['Some A are B. All B are C.', 'Some A are C', ['All A are C', 'No A are C', 'All C are A'], 'The A that are also B must be inside C. The other A may or may not be.'],
  ['Some A are B. No B are C.', 'Some A are not C', ['No A are C', 'All A are B', 'All C are A'], 'The A that are also B cannot be C. The other A are unknown.'],
  ['All A are B. Some B are C.', 'Nothing certain links A and C', ['Some A are C', 'No A are C', 'All C are A'], 'The B that are C may lie completely outside A, so you cannot be sure either way.'],
];
function syllogism(r) {
  const [x, y, z] = r.shuffle(['pens', 'lamps', 'keys', 'chairs', 'cups', 'maps', 'coins', 'clocks']), [given, a, w, e] = r.pick(FORMS);
  const say = (t) => t.replace(/\b[ABC]\b/g, (m) => ({ A: x, B: y, C: z })[m]);
  return { q: `Treat these as true: ${say(given)}\nWhich conclusion must follow?`, a: say(a), w: w.map(say), e: `Call them A (${x}), B (${y}) and C (${z}). ${e}` };
}

function coding(r) {
  const [w, x] = r.shuffle(['LOGIC', 'BRAIN', 'TABLE', 'CLOUD', 'STONE', 'GRAPH', 'MOUSE', 'PLANT', 'CHAIR', 'WATER', 'LIGHT']);
  const move = (s, f) => [...s].map((ch, i) => letter(f(ch.charCodeAt(0) - 65, i))).join('');
  const flip = (v) => 25 - v, grow = (v, i) => v + i + 1, flat = (v) => v + 1;
  const [f, others, e] = r.pick([
    [flip, [(v) => 26 - v, (v) => 24 - v, flat], 'Each letter is swapped for its opposite: A with Z, B with Y. The two positions always add to 27.'],
    [grow, [flat, (v, i) => v + i, (v, i) => v + i + 2], 'The shift grows: +1 for the first letter, +2 for the second, +3 for the third, and so on.'],
  ]);
  return { q: `If ${w} is written as ${move(w, f)}, how is ${x} written?`, a: move(x, f), w: others.map((g) => move(x, g)), e };
}

export const LOG = [
  ['b', 'Number series', (r) => {
    const a = r.int(2, 12), d = r.int(2, 6), s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + d + i * 2);
    return { q: `What comes next?\n${s.slice(0, 5).join(', ')}, ?`, ...opts(r, s[5], [s[4] + d, s[4] + d + 6, s[5] + 2]), e: `The gaps are ${[0, 1, 2, 3].map((i) => d + 2 * i).join(', ')}, growing by 2. The next gap is ${d + 8}.` };
  }],
  ['b', 'Letter coding', (r) => {
    const w = r.pick(['LOGIC', 'BRAIN', 'TABLE', 'CLOUD', 'STONE', 'GRAPH']), x = r.pick(['MOUSE', 'PLANT', 'CHAIR', 'WATER', 'LIGHT']), k = r.int(1, 5);
    const c = (s, m) => [...s].map((ch) => letter(ch.charCodeAt(0) - 65 + m)).join('');
    return { q: `If ${w} is written as ${c(w, k)}, how is ${x} written?`, a: c(x, k), w: [c(x, k + 1), c(x, -k), [...c(x, k)].reverse().join('')], e: `Each letter moves ${k} ${k === 1 ? 'place' : 'places'} forward in the alphabet, wrapping from Z to A.` };
  }],
  ['b', 'Direction sense', (r) => {
    const [a, b, h] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]), d = r.int(0, 3), t = r.pick([['right', 1], ['left', 3]]);
    return { q: `You walk ${a} km ${DIRS[d]}, turn ${t[0]} and walk ${b} km. How far are you from the start in a straight line?`, ...opts(r, h, [a + b, b - a, h + 1], unit('', ' km')), e: `The two legs meet at a right angle, so distance = √(${a}² + ${b}²) = ${h} km.` };
  }],
  ['b', 'Ranking', (r) => {
    const l = r.int(8, 20), rr = r.int(8, 20);
    return { q: `In a row, Meena is ${l}th from the left and ${rr}th from the right. How many people are in the row?`, ...opts(r, l + rr - 1, [l + rr, l + rr + 1, l + rr - 2]), e: `Adding both positions counts Meena twice: ${l} + ${rr} − 1 = ${l + rr - 1}.` };
  }],
  ['b', 'Turning', (r) => {
    const s = r.int(0, 3), t = [r.pick([1, 3]), r.pick([1, 2, 3]), r.pick([1, 3])], nm = { 1: 'right', 2: 'around', 3: 'left' }, f = (s + t[0] + t[1] + t[2]) % 4;
    return { q: `You face ${DIRS[s]}. You turn ${t.map((x) => nm[x]).join(', then ')}. Which way do you face now? ("around" is a 180° turn)`, a: DIRS[f], w: DIRS.filter((_, i) => i !== f), e: `Follow each turn: ${DIRS[s]} → ${DIRS[(s + t[0]) % 4]} → ${DIRS[(s + t[0] + t[1]) % 4]} → ${DIRS[f]}.` };
  }],
  ['i', 'Interleaved series', (r) => {
    const a = r.int(2, 9), d = r.int(3, 6), b = r.int(2, 4), s = [a, b, a + d, b * 2, a + 2 * d, b * 4, a + 3 * d, b * 8];
    return { q: `What comes next?\n${s.slice(0, 7).join(', ')}, ?`, ...opts(r, b * 8, [a + 4 * d, b * 6, s[6] + d]), e: `Two series alternate. Odd places add ${d}. Even places double: ${b}, ${b * 2}, ${b * 4}, ${b * 8}.` };
  }],
  ['i', 'Clock angles', (r) => {
    const h = r.int(1, 12), m = r.int(1, 11) * 5; let v = Math.abs(30 * (h % 12) - 5.5 * m); v = Math.min(v, 360 - v);
    const naive = Math.min(Math.abs(30 * (h % 12) - 6 * m), 360 - Math.abs(30 * (h % 12) - 6 * m));
    return { q: `What is the smaller angle between the clock hands at ${h}:${String(m).padStart(2, '0')}?`, ...opts(r, v, [naive, v + 7.5, v + 15, v + 30].filter((x) => x <= 180), unit('', '°')), e: `Angle = |30h − 5.5m| = |${30 * (h % 12)} − ${5.5 * m}|, using the smaller side: ${n(v)}°. The hour hand also moves, half a degree per minute.` };
  }],
  ['i', 'Calendars', (r) => {
    const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], s = r.int(0, 6), k = r.int(6, 56) * 7 + r.int(1, 6), f = (s + k) % 7;
    return { q: `Today is ${D[s]}. What day will it be ${k} days from now?`, a: D[f], w: r.shuffle(D.filter((_, i) => i !== f)).slice(0, 3), e: `${k} = 7 × ${Math.floor(k / 7)} + ${k % 7}. Whole weeks change nothing, so count ${k % 7} days on from ${D[s]}.` };
  }],
  ['i', 'Painted cubes', (r) => {
    const k = r.int(3, 7), [t, ans] = r.pick([['exactly two', 12 * (k - 2)], ['exactly one', 6 * (k - 2) ** 2], ['no', (k - 2) ** 3]]);
    return { q: `A cube is painted on all sides, then cut into ${k ** 3} equal small cubes. How many have ${t} painted ${t === 'exactly one' ? 'face' : 'faces'}?`, ...opts(r, ans, [12 * (k - 2), 6 * (k - 2) ** 2, (k - 2) ** 3, 8, 12 * k]), e: `Each edge has ${k} small cubes, so use k − 2 = ${k - 2}. Two faces: 12(k−2). One face: 6(k−2)². None: (k−2)³.` };
  }],
  ['i', 'Venn sets', (r) => {
    const both = r.int(5, 15), a = both + r.int(8, 25), b = both + r.int(8, 25), no = r.int(3, 12), t = a + b - both + no;
    return { q: `Of ${t} students, ${a} know Python, ${b} know Java and ${no} know neither. How many know both?`, ...opts(r, both, [t - a, a + b - t, both + no]), e: `${t} − ${no} = ${t - no} know at least one. Both = ${a} + ${b} − ${t - no} = ${both}.` };
  }],
  ['i', 'Row puzzle', (r) => lineup(r, 5)],
  ['a', 'Row puzzle', (r) => lineup(r, 6)],
  ['a', 'Round table', circle],
  ['a', 'Truth and lies', knights],
  ['a', 'Elimination circle', (r) => {
    const k = r.int(9, 40); let c = Array.from({ length: k }, (_, i) => i + 1), i = 0;
    while (c.length > 1) { i = (i + 1) % c.length; c.splice(i, 1); if (i === c.length) i = 0; }
    const p = 2 ** Math.floor(Math.log2(k));
    return { q: `${k} people stand in a circle, numbered 1 to ${k}. Starting at 1, each person still standing removes the next one, going round until one is left. Which number survives?`, ...opts(r, c[0], [k, 1, k - p, 2 * (k - p)].filter((x) => x > 0 && x <= k)), e: `Write ${k} as ${p} + ${k - p}, where ${p} is the largest power of two. The survivor is 2 × ${k - p} + 1 = ${2 * (k - p) + 1}.` };
  }],
  ['a', 'Weighing', (r) => {
    const w = r.int(2, 5), k = 3 ** (w - 1) + r.int(1, 2 * 3 ** (w - 1));
    return { q: `One of ${k} identical-looking coins is heavier. Using a two-pan balance, what is the fewest weighings that always finds it?`, ...opts(r, w, [Math.ceil(Math.log2(k)), w + 1, w - 1, k - 1]), e: `Each weighing has three results, so w weighings separate up to 3^w coins. 3^${w - 1} = ${3 ** (w - 1)} is too few and 3^${w} = ${3 ** w} is enough.` };
  }],
  ['a', 'Grid paths', (r) => {
    const a = r.int(3, 5), b = r.int(3, 5), x = r.int(1, a - 1), y = r.int(1, b - 1), all = C(a + b, a), thru = C(x + y, x) * C(a + b - x - y, a - x);
    return { q: `On a grid you move only right or up, from (0, 0) to (${a}, ${b}). The point (${x}, ${y}) is blocked. How many routes are there?`, ...opts(r, all - thru, [all, thru, all - C(x + y, x)]), e: `All routes: C(${a + b},${a}) = ${all}. Routes through the blocked point: ${C(x + y, x)} × ${C(a + b - x - y, a - x)} = ${thru}. Subtract to get ${all - thru}.` };
  }],
  // Add new types at the end: saved questions refer to them by position.
  ['i', 'Letter coding', coding],
  ['i', 'Blood relations', kin],
  ['i', 'Syllogism', syllogism],
  ['a', 'Floor puzzle', floors],
];

const mat = (m) => '`[' + m.map((x) => `[${x.join(', ')}]`).join(', ') + ']`';

export const MATH = [
  ['b', 'Determinants', (r) => {
    const [a, b, c, d] = [r.int(1, 9), r.int(-5, 6), r.int(-5, 6), r.int(1, 9)];
    return { q: `Find the determinant of ${mat([[a, b], [c, d]])}.`, ...opts(r, a * d - b * c, [a * d + b * c, b * c - a * d, a * c - b * d, a + d]), e: `ad − bc = ${a}×${d} − (${b})(${c}) = ${a * d - b * c}.` };
  }],
  ['b', 'Matrix product', (r) => {
    const A = [[r.int(1, 5), r.int(1, 5)], [r.int(1, 5), r.int(1, 5)]], B = [[r.int(1, 5), r.int(1, 5)], [r.int(1, 5), r.int(1, 5)]], i = r.int(0, 1), j = r.int(0, 1);
    return { q: `A = ${mat(A)} and B = ${mat(B)}. What is the entry in row ${i + 1}, column ${j + 1} of AB?`, ...opts(r, A[i][0] * B[0][j] + A[i][1] * B[1][j], [A[i][j] * B[i][j], A[0][j] * B[i][0] + A[1][j] * B[i][1], A[i][j] + B[i][j]]), e: `Row ${i + 1} of A times column ${j + 1} of B: ${A[i][0]}×${B[0][j]} + ${A[i][1]}×${B[1][j]}.` };
  }],
  ['b', 'Derivatives', (r) => {
    const a = r.int(2, 6), b = r.int(2, 9), p = r.int(2, 4), x = r.int(1, 3);
    return { q: `If f(x) = ${a}x^${p} + ${b}x, what is f′(${x})?`, ...opts(r, a * p * x ** (p - 1) + b, [a * x ** p + b * x, a * p * x ** (p - 1), a * p * x ** p + b]), e: `f′(x) = ${a * p}x${p === 2 ? '' : `^${p - 1}`} + ${b}. Put x = ${x}.` };
  }],
  ['b', 'Dice', (r) => {
    const s = r.int(4, 11), c = 6 - Math.abs(7 - s), a = frac(c, 36);
    return { q: `Two fair dice are rolled. What is the probability the sum is ${s}?`, a, w: [frac(c + 1, 36), frac(Math.max(1, c - 1), 36), '1/11', '1/3'].filter((x, i, l) => x !== a && l.indexOf(x) === i).slice(0, 3), e: `${c} of the 36 equally likely pairs add to ${s}.` };
  }],
  ['b', 'Number bases', (r) => {
    const v = r.int(20, 250);
    return { q: `What is binary ${v.toString(2)} in decimal?`, ...opts(r, v, [v + 2, v - 1, v + 4]), e: `Add the place values of the 1 bits: ${[...v.toString(2)].reverse().map((b, i) => (b === '1' ? 2 ** i : 0)).filter(Boolean).reverse().join(' + ')} = ${v}.` };
  }],
  ['i', 'Eigenvalues', (r) => {
    let a = r.int(1, 6), b = r.int(1, 6); if (a === b) b++;
    const d = r.int(1, 6), t = a + b - d, c = t * d - a * b;
    const f = (x, y) => [x, y].sort((p, q) => p - q).join(' and ');
    const ans = f(a, b), w = [f(t, d), f(-a, -b), f(a + 1, b - 1), f(a - 1, b + 1), f(a, b + 1), f(a + 2, b)].filter((x, i, l) => x !== ans && l.indexOf(x) === i).slice(0, 3);
    return { q: `Find the eigenvalues of ${mat([[t, 1], [c, d]])}.`, a: ans, w, e: `They add to the trace ${t + d} and multiply to the determinant ${a * b}. Solve λ² − ${a + b}λ + ${a * b} = 0.` };
  }],
  ['i', 'Binomial probability', (r) => {
    const k = r.int(4, 6), h = r.int(1, k - 1), a = frac(C(k, h), 2 ** k);
    return { q: `A fair coin is tossed ${k} times. What is the probability of exactly ${h} ${h === 1 ? 'head' : 'heads'}?`, a, w: [frac(1, 2 ** k), frac(h, k), frac(C(k, h) + 1, 2 ** k), frac(C(k, h - 1), 2 ** k), '1/2'].filter((x, i, l) => x !== a && l.indexOf(x) === i).slice(0, 3), e: `C(${k},${h}) = ${C(k, h)} favourable outcomes out of 2^${k} = ${2 ** k}.` };
  }],
  ['i', "Bayes' theorem", (r) => {
    const p = r.pick([1, 2, 5, 10]), s = r.pick([90, 95, 99]), f = r.pick([5, 10]), v = p * s / (p * s + (100 - p) * f) * 100;
    return { q: `${p}% of people have a condition. A test catches ${s}% of true cases and wrongly flags ${f}% of healthy people. You test positive. What is the chance you have it?`, ...opts(r, Math.round(v * 10) / 10, [s, 100 - f, p, s - f], (x) => `${Math.round(x * 10) / 10}%`), e: `P = ${p / 100}×${s / 100} / (${p / 100}×${s / 100} + ${(100 - p) / 100}×${f / 100}) ≈ ${n(v)}%. Healthy people greatly outnumber the sick, so false alarms carry weight.` };
  }],
  ['i', 'Matrix rank', (r) => {
    const k = r.int(1, 2), A = [r.int(1, 4), r.int(1, 4), r.int(1, 4)], B = [A[0] + 1, A[1], A[2] + 2], p = r.int(1, 3), q = r.int(1, 2);
    const M = k === 1 ? [A, A.map((x) => x * 2), A.map((x) => x * 3)] : [A, B, A.map((x, i) => p * x + q * B[i])];
    const e = k === 1 ? 'Every row is a multiple of the first, so only one is independent.' : `Row 3 = ${p}×row 1 + ${q}×row 2, and the first two rows are independent.`;
    return { q: `What is the rank of ${mat(M)}?`, a: String(k), w: ['0', '1', '2', '3'].filter((x) => x !== String(k)), e };
  }],
  ['i', 'Expectation', (r) => {
    const win = r.int(4, 12) * 10, lose = r.int(1, 4) * 5, ev = win / 6 - lose * 5 / 6;
    return { q: `You roll a fair die. A six wins ₹${win}; anything else loses ₹${lose}. What is the expected gain per roll?`, ...opts(r, ev, [win / 6, (win - lose) / 6, (win - lose) / 2, -ev], (x) => `${x < 0 ? '−' : ''}₹${n(Math.abs(x))}`), e: `(1/6)(${win}) + (5/6)(−${lose}) = ${n(ev)}.` };
  }],
  ['a', 'Determinant rules', (r) => {
    const o = r.int(3, 4), k = r.int(2, 3), d = r.int(2, 5);
    return { q: `A is a ${o}×${o} matrix with determinant ${d}. What is det(${k}A)?`, ...opts(r, k ** o * d, [k * d, k * o * d, d ** k, k ** (o - 1) * d]), e: `Scaling multiplies each of the ${o} rows by ${k}, so det(${k}A) = ${k}^${o} × ${d} = ${k ** o * d}.` };
  }],
  ['a', 'Eigenvalue powers', (r) => {
    const a = r.int(1, 3), b = r.int(2, 4), k = r.int(2, 4);
    return { q: `A 2×2 matrix A has eigenvalues ${a} and ${b}. What is the trace of A^${k}?`, ...opts(r, a ** k + b ** k, [(a + b) ** k, (a + b) * k, (a * b) ** k]), e: `Eigenvalues of A^${k} are ${a}^${k} and ${b}^${k}. The trace is their sum, ${a ** k} + ${b ** k}.` };
  }],
  ['a', 'Boolean algebra', (r) => {
    const o = [['AND', (x, y) => x && y], ['OR', (x, y) => x || y], ['XOR', (x, y) => x !== y]], [p, q, s] = [r.pick(o), r.pick(o), r.pick(o)], neg = r.pick([true, false]);
    let c = 0; for (let i = 0; i < 16; i++) { const b = [8, 4, 2, 1].map((m) => !!(i & m)); if (q[1](p[1](b[0], b[1]), s[1](neg ? !b[2] : b[2], b[3]))) c++; }
    return { q: `For how many of the 16 input rows is this true?\n\`(A ${p[0]} B) ${q[0]} (${neg ? 'NOT ' : ''}C ${s[0]} D)\``, ...opts(r, c, [16 - c, c + 2, c - 1, 8]), e: `Count each half: AND is true for 1 of 4 rows, OR for 3 of 4, XOR for 2 of 4 (a NOT on one input does not change this). Combine the halves with ${q[0]} to get ${c}.` };
  }],
  ['a', 'Linear systems', (r) => {
    const a = r.int(2, 5), k = r.int(2, 4), b = r.int(2, 6), c = r.int(3, 9);
    return { q: `For which value of m does this system have no solution?\n${a}x + ${b}y = ${c}\n${a * k}x + my = ${c * k + 1}`, ...opts(r, b * k, [b, -b * k, b + k, a * k]), e: `The lines must be parallel but not identical: m = ${k} × ${b} = ${b * k}. The right side is not ${k} × ${c}, so the lines never meet.` };
  }],
  ['a', 'Conditional probability', (r) => {
    const k = r.int(2, 5), a = frac(1, 2 ** k - 1);
    return { q: `A family has ${k} children, each equally likely a boy or a girl. Given that at least one is a girl, what is the probability all are girls?`, a, w: [frac(1, 2 ** k), frac(1, 2 ** (k - 1)), frac(1, k), frac(1, k + 5)].filter((x, i, l) => x !== a && l.indexOf(x) === i).slice(0, 3), e: `Of ${2 ** k} equally likely families only "all boys" is ruled out, leaving ${2 ** k - 1}. One of them is all girls.` };
  }],
];
