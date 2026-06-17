/* =========================================================
   结算：endRaid（独立模块，避免 combat/loot/main 循环依赖）
   ========================================================= */
import { G, P } from './state.js';
import { ARMORS } from './constants.js';
import { SFX } from './audio.js';

export function endRaid(success){
  if(G.gameOver) return; G.gameOver=true;
  document.exitPointerLock && document.exitPointerLock();
  if(success) SFX.extract(); else SFX.hurt();
  // 写入结算结果，返回大厅时由局外循环应用到存档
  const ld=G.loadout||{};
  const result={
    success, carried:success?P.carryValue:0, kills:P.kills, items:P.inventory.length,
    gear: success?{ primary:ld.primary, sidearm:(ld.sidearm&&ld.primary!=='pistol'),
                    armor:P.armorKey, armorDur:P.armor.dur,
                    medsLeft:P.meds, nadesLeft:P.nades, repairsLeft:P.repairs } : null
  };
  localStorage.setItem('sds_result',JSON.stringify(result));
  localStorage.setItem('sds_state','lobby');
  const o=document.getElementById('overlay');
  o.innerHTML=`<h1 style="color:${success?'#66bb6a':'#e53935'}">${success?'✅ 撤离成功':'💀 行动失败 · 已阵亡'}</h1>
    <div class="stat">本局携带价值：¥${success?P.carryValue:0}（${success?'折算资金入账':'已丢失'}）</div>
    <div class="stat">击杀：${P.kills} · 拾取物资：${P.inventory.length} 件</div>
    <div class="stat">${success?'带入装备已带出回仓'+(P.armorKey!==(ld.armor||'none')?'（护甲升级为'+ARMORS[P.armorKey].name+'）':''):'带入装备已损失'}</div>
    <div class="go">返回大厅</div>`;
  o.style.display='flex';
  o.addEventListener('click',()=>location.reload());
}
