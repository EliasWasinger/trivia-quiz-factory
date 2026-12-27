// Looks for close races: node tools/marble_seeds.mjs [from] [to]. The seed never knows which country rolls which marble.
import { race } from "../renderer/marbles/sim.js";
const [a = 1, b = 200] = process.argv.slice(2).map(Number), rows = [], times = []; let stuck = 0;
for (let s = a; s <= b; s++) { const r = race(s), o = r.order; if (!o.length) { stuck++; continue; } times.push(o[0][1]); if (o.length < 4) continue; rows.push([s, o[0][1], +(o[1][1] - o[0][1]).toFixed(2), +(o[2][1] - o[0][1]).toFixed(2), r.changes, r.was, o.length]); }
times.sort((x, y) => x - y); console.log(`${b - a + 1} races, stuck ${stuck}, winner time ${times[0]} / ${times[times.length >> 1]} / ${times.at(-1)}`);
rows.filter((r) => r[2] > .05 && r[2] < .6 && r[3] < 1.3 && r[1] < 22 && r[4] > 5 && r[5] > 2).sort((x, y) => y[4] - x[4] || x[3] - y[3]).slice(0, 12).forEach((r) => console.log(`seed ${r[0]} | wins at ${r[1]} s | 2nd +${r[2]} | 3rd +${r[3]} | lead changes ${r[4]} | winner was ${r[5]}th late | ${r[6]} arrive`));
