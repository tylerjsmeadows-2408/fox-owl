// What he does, in order. Every machine has its own ladder; each step changes only one thing from the step before.
//
// A task: L and R = blocks already on the left and right, tray = blocks he can use, open = the side he loads ('R' if not given).
// The word level is about the balance; the words for grown-ups are in `about`.
const t = (L, tray, o = {}) => ({ L: [].concat(L), R: o.R ? [].concat(o.R) : [], tray, open: o.open || 'R', ...(o.hold && { hold: true }) });
const to = (R, tray) => ({ L: [], R: [].concat(R), tray, open: 'L' });
const house = (n, given, tray) => ({ tag: String(n), n, about: `The house of ${n}: every floor is ${n} windows wide. The first room is given, he finds the second one. The floors come in order, so the steps can be seen.`, turns: given.map(a => t(n, tray, { R: a })) });
const car = n => ({ L: [n], R: [], tray: Array(Math.min(20, n + (n < 8 ? 2 : 1))).fill(1), open: 'R', singles: true });

export const LEVELS = {
  bridge: [
    { tag: '3', about: 'Three is two and one. Everything in the yard is needed, so it cannot go wrong.', turns: [t(3, [2, 1]), t(2, [1, 1]), t(4, [3, 1]), t(3, [1, 1, 1])] },
    { tag: '5', about: 'Two to five in two parts, with one block too many: he has to choose.', turns: [t(4, [2, 2, 1]), t(5, [4, 1, 2]), t(5, [3, 2, 1]), t(4, [1, 3, 2])] },
    { tag: '2+1', about: 'The sum may stand on the left of “=” too. This keeps “=” from meaning “now comes the answer”.', turns: [to(3, [2, 1, 1]), to(5, [4, 1, 2]), t([2, 1], [3, 2, 1]), t([3, 2], [4, 5, 1])] },
    { tag: '2+2', about: 'Two sums that weigh the same: 2 + 2 = 3 + 1.', turns: [t([2, 2], [3, 1, 2]), t([4, 1], [3, 2, 1]), t([3, 1], [2, 2, 1]), t([1, 1, 1], [2, 1, 3])] },
    { tag: '7', about: 'Six to ten as five and some more.', turns: [t(6, [5, 1, 2]), t(7, [5, 2, 1]), t(8, [5, 3, 2]), t(9, [5, 4, 3]), t(10, [5, 5, 4])] },
    { tag: '9', about: 'Other ways to split six to nine.', turns: [t(6, [4, 2, 3]), t(7, [4, 3, 2]), t(8, [6, 2, 3]), t(9, [6, 3, 2])] },
    { tag: '10', about: 'Friends of ten: 9 + 1, 8 + 2, 7 + 3, 6 + 4.', turns: [t(10, [9, 1, 2]), t(10, [8, 2, 1]), t(10, [7, 3, 2]), t(10, [6, 4, 3])] },
    { tag: '5+1', about: 'One more here, one less there, and it stays equal: 5 + 1 = 4 + 2 = 3 + 3.', turns: [t([5, 1], [4, 2, 3]), t([4, 2], [3, 3, 1]), t([5, 2], [4, 3, 2]), t([5, 3], [4, 4, 2])] },
    { tag: '3+2+1', about: 'Three parts, and more than one right answer.', turns: [t(6, [3, 2, 1, 4]), t(7, [4, 2, 1, 5]), t(9, [4, 3, 2, 6]), t(10, [5, 3, 2, 7])] },
  ],
  crane: [
    house(3, [2, 1], [1, 2, 3]), house(4, [3, 2, 1], [1, 2, 3]), house(5, [4, 3, 2, 1], [1, 2, 3, 4]),
    { tag: '5!', n: 5, free: true, floors: 4, about: 'The house of 5 again, but now he chooses both rooms. Every floor has to be different: he finds all the ways.', turns: Array(4).fill(t(5, [1, 2, 3, 4])) },
    house(6, [5, 4, 3, 2, 1], [1, 2, 3, 4, 5]), house(7, [6, 5, 4, 3], [1, 2, 3, 4]), house(8, [7, 6, 5, 4], [1, 2, 3, 4]), house(9, [8, 7, 6, 5], [1, 2, 3, 4]), house(10, [9, 8, 7, 6, 5], [1, 2, 3, 4, 5]),
    { tag: '10!', n: 10, free: true, floors: 5, about: 'All the friends of ten, found by himself.', turns: Array(5).fill(t(10, [1, 2, 3, 4, 5, 6, 7, 8, 9])) },
  ],
  rocket: [
    { tag: '3=3', about: 'The same amount on both sides: 2 = 2, 4 = 4.', turns: [t(2, [1, 2, 3]), t(4, [3, 4, 2]), t(5, [4, 3, 5])] },
    { tag: '3+?', about: 'The missing part, up to five.', turns: [t(4, [1, 2], { R: 3 }), t(5, [2, 1, 3], { R: 4 }), t(5, [1, 2, 3], { R: 3 }), t(5, [2, 3, 1], { R: 2 })] },
    { tag: '5+?', about: 'The missing part from five to nine. The windows show a line after five.', turns: [t(6, [1, 2, 3], { R: 5 }), t(7, [1, 2, 3], { R: 5 }), t(8, [2, 3, 4], { R: 5 }), t(9, [3, 4, 5], { R: 5 })] },
    { tag: '9+?', about: 'Make ten: from 9, from 8, from 5.', turns: [t(10, [1, 2, 3], { R: 9 }), t(10, [1, 2, 3], { R: 8 }), t(10, [4, 5, 3], { R: 5 })] },
    { tag: '7+?', about: 'Make ten from 7, 6 and 4. The rocket is held upright: he decides first, then presses the button to find out.', turns: [t(10, [2, 3, 4], { R: 7, hold: true }), t(10, [3, 4, 5], { R: 6, hold: true }), t(10, [5, 6, 4], { R: 4, hold: true })] },
    { tag: '10', about: 'Ten in any two parts. Decide first, then test.', turns: [t(10, [9, 2, 1, 8], { hold: true }), t(10, [7, 4, 3, 6], { hold: true }), t(10, [5, 6, 5, 4], { hold: true })] },
    { tag: '6+4', about: 'Sums on both sides: 6 + 4 = 8 + ?', turns: [t([6, 4], [1, 2, 3], { R: 8, hold: true }), t([6, 2], [2, 3, 4], { R: 5, hold: true }), t([7, 2], [3, 4, 5], { R: 5, hold: true })] },
  ],
  ferry: [
    { tag: '1 2 3', about: 'As many cars on the right as on the left. Counting one by one to four.', turns: [car(2), car(3), car(4)] },
    { tag: '5', about: 'Five, six, seven: a full row of five and some more.', turns: [car(5), car(6), car(7)] },
    { tag: '8', about: 'Cars in convoys: five and three are eight.', turns: [t(5, [2, 3, 1]), t(7, [5, 2, 1]), t(8, [5, 3, 2]), t(10, [5, 5, 2])] },
    { tag: '12', about: 'Eleven, twelve, thirteen: one full ten and some more.', turns: [t(11, [10, 1, 2]), t(12, [10, 2, 1]), t(13, [10, 3, 2])] },
    { tag: '15', about: 'Fourteen, fifteen, sixteen. In Russian the word itself says it: пять-на-дцать, five on ten.', turns: [t(14, [10, 4, 5]), t(15, [10, 5, 4]), t(16, [10, 6, 5])] },
    { tag: '18', about: 'Seventeen, eighteen, nineteen.', turns: [t(17, [10, 7, 5]), t(18, [10, 8, 7]), t(19, [10, 9, 8])] },
    { tag: '20', about: 'Two full tens, and ten-and-five once more.', turns: [t(20, [10, 10, 5]), t(15, [10, 3, 2, 5]), t(20, [10, 5, 5, 4])] },
    { tag: '9+4', about: 'Over the ten: 9 + 4 is the same as 10 + 3.', turns: [t([9, 4], [10, 3, 4]), t([8, 3], [10, 1, 2]), t([9, 6], [10, 5, 6])] },
  ],
};
export const MACHINES = Object.keys(LEVELS);
const sum = a => a.reduce((x, y) => x + y, 0);
export { sum };
/** the ways to finish a task: lists of blocks from the tray that make both sides equal (biggest first) */
export function solutions(turn, have = []) {
  const goal = sum(turn.open === 'L' ? turn.R : turn.L), base = sum(turn.open === 'L' ? turn.L : turn.R), pool = [...turn.tray].sort((a, b) => b - a), out = [], seen = new Set();
  const go = (i, left, pick) => { if (!left) { const k = pick.join(); if (pick.length && !seen.has(k)) { seen.add(k); out.push([...pick]); } return; } for (let j = i; j < pool.length; j++) if (pool[j] <= left && !(j > i && pool[j] === pool[j - 1])) go(j + 1, left - pool[j], [...pick, pool[j]]); };
  go(0, goal - base, []); return have.length ? out.filter(s => { const r = [...s]; return have.every(h => { const i = r.indexOf(h); if (i < 0) return false; r.splice(i, 1); return true; }); }) : out;
}
const perms = a => a.length < 2 ? [a] : [...new Map(a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])).map(p => [p.join(), p])).values()];
/** every sentence “left = right” that can come up: [[left…], [right…]] */
export function equations() {
  const m = new Map(); for (const [k, L] of Object.entries(LEVELS)) if (k !== 'crane') for (const lv of L) for (const u of lv.turns) if (!u.singles) for (const s of solutions(u)) if (s.length < 4) for (const p of perms(s)) { const l = u.open === 'L' ? [...u.L, ...p] : u.L, r = u.open === 'L' ? u.R : [...u.R, ...p]; m.set(eqKey(l, r), [l, r]); } return m;
}
export const eqKey = (l, r) => 'e' + l.join('_') + '=' + r.join('_');
