import { pathToFileURL } from 'node:url';
import {
  UPGRADES,
  EVOLUTIONS,
  addCrumbs,
  buyUpgrade,
  createInitialState,
  getMigrationGain,
  getStageIndex,
  getStats,
  getUpgradeCost,
} from '../src/game.js';

/**
 * Tuning simulation. It uses the same getStats/getUpgradeCost/buyUpgrade
 * functions as the game, so its pace and costs cannot drift from production.
 * Each second: earn clicks + idle crumbs, then buy the upgrade with the best
 * payback time until crumbs run out (at most 50 purchases per second).
 */
export function simulateRun({ clicksPerSec = 4, maxSeconds = 7200, frenzy = 10 } = {}) {
  const s = createInitialState(0);
  let stage = 0;
  const stageTimes = { 0: 0 };
  const log = [];
  for (let sec = 0; sec < maxSeconds; sec += 1) {
    const now = sec * 1000;
    const stats = getStats(s, now, frenzy);
    addCrumbs(s, stats.cps, 'idle');
    addCrumbs(s, stats.clickPower * clicksPerSec, 'click');
    for (let iter = 0; iter < 50; iter += 1) {
      const current = getStats(s, now, frenzy);
      let best = null;
      for (const def of UPGRADES) {
        const level = s.upgrades[def.id];
        const cost = getUpgradeCost(def, level, 1);
        if (s.crumbs < cost) continue;
        let extraPerSec;
        if (def.cps) extraPerSec = def.cps * current.globalMult;
        else if (def.id === 'beak') extraPerSec = clicksPerSec * (1 + 0.12 * s.upgrades.speed) * current.globalMult * current.frenzyMult;
        else extraPerSec = clicksPerSec * (1 + s.upgrades.beak) * 0.12 * current.globalMult * current.frenzyMult;
        if (extraPerSec <= 0) continue;
        const payback = cost / extraPerSec;
        if (!best || payback < best.payback) best = { id: def.id, payback };
      }
      if (!best) break;
      const bought = buyUpgrade(s, best.id, 1);
      if (!bought.ok) break;
    }
    const nextStage = getStageIndex(s);
    if (nextStage > stage) {
      stage = nextStage;
      stageTimes[nextStage] = sec;
      log.push(`${sec}s: EVOLVED ${EVOLUTIONS[nextStage].name} (run ${Math.round(s.runTotal)})`);
    }
  }
  return { s, stageTimes, log };
}

function report(clicksPerSec) {
  const { s, stageTimes, log } = simulateRun({ clicksPerSec, maxSeconds: 7200 });
  console.log(`\n=== clicks/sec: ${clicksPerSec} ===`);
  console.log(
    'stage times:',
    EVOLUTIONS.map((e, i) => `${i + 1}:${stageTimes[i] != null ? `${Math.floor(stageTimes[i] / 60)}m${stageTimes[i] % 60}s` : '-'}`).join(' | ')
  );
  console.log(log.join('\n'));
  console.log('end crumbs', Math.round(s.crumbs).toLocaleString(), 'runTotal', Math.round(s.runTotal).toLocaleString(), 'gain', getMigrationGain(s));
  console.log('levels', s.upgrades, 'stats', getStats(s, 7200 * 1000, 0).cps.toFixed(1));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  for (const cps of [0, 2, 5]) report(cps);
}
