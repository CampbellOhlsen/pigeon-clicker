import { createInitialState, getStats, UPGRADES, UPGRADE_MAP, EVOLUTIONS, getUpgradeCost, getStageIndex, getMigrationGain, checkAchievements } from '../src/game.js';
function sim(clicksPerSec=4, maxSeconds=7200) {
  const s = createInitialState(0);
  let stage = 0; const stageTimes = {0:0};
  const log = [];
  for (let sec=0; sec<maxSeconds; sec++) {
    const now = sec*1000;
    const stats = getStats(s, now, 10);
    s.crumbs += stats.cps + stats.clickPower*clicksPerSec;
    s.runTotal += stats.cps + stats.clickPower*clicksPerSec;
    s.lifetimeTotal += stats.cps + stats.clickPower*clicksPerSec;
    // buy loop
    for (let iter=0; iter<50; iter++) {
      let best=null;
      for (const def of UPGRADES) {
        const lvl=s.upgrades[def.id]; const cost=getUpgradeCost(def,lvl,1); if (s.crumbs<cost) continue;
        let extraPerSec;
        if (def.cps) extraPerSec = def.cps * stats.globalMult;
        else if (def.id==='beak') extraPerSec = clicksPerSec * (1+0.12*s.upgrades.speed) * stats.globalMult * stats.frenzyMult;
        else extraPerSec = clicksPerSec * (1+s.upgrades.beak) * 0.12 * stats.globalMult * stats.frenzyMult;
        const payback = cost/extraPerSec;
        // prefer cheaper payback; slight bonus for cps long-term? use payback
        if (!best || payback<best.payback) best={def,cost,payback};
      }
      if (!best) break;
      s.crumbs -= best.cost; s.upgrades[best.def.id]++; s.stats.upgradesBought++;
    }
    const ns = getStageIndex(s);
    if (ns>stage) { stage=ns; stageTimes[ns]=sec; log.push(`${sec}s: EVOLVED ${EVOLUTIONS[ns].name} (run ${Math.round(s.runTotal)})`); }
  }
  return {s, stageTimes, log};
}
for (const cps of [0,2,5]) {
  const {s, stageTimes, log} = sim(cps, 7200);
  console.log(`\n=== clicks/sec: ${cps} ===`);
  console.log('stage times:', EVOLUTIONS.map((e,i)=>`${i+1}:${stageTimes[i]!=null?Math.floor(stageTimes[i]/60)+'m'+(stageTimes[i]%60)+'s':'-'}`).join(' | '));
  console.log(log.join('\n'));
  console.log('end crumbs', Math.round(s.crumbs).toLocaleString(), 'runTotal', Math.round(s.runTotal).toLocaleString(), 'gain', getMigrationGain(s));
  console.log('levels', s.upgrades, 'stats', getStats(s, 7200*1000, 0).cps.toFixed(1));
}
