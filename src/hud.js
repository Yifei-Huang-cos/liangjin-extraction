/* =========================================================
   HUD：准星 / 血护甲 / 弹药 / 小地图 / toast / 命中标记
   ========================================================= */
import { G, P, enemies, lootBoxes, extractZones } from './state.js';
import { RARITY, ARMORS } from './constants.js';
import { areas, buildMapWalls } from './map.js';
import { SFX } from './audio.js';

const $=id=>document.getElementById(id);

export function buildCrosshair(){
  const c=$('crosshair');
  const mk=(w,h,l,t)=>{ const d=document.createElement('div'); d.className='ch-line';
    d.style.width=w+'px';d.style.height=h+'px';d.style.left=l+'px';d.style.top=t+'px'; c.appendChild(d); };
  mk(2,10,19,0); mk(2,10,19,30); mk(10,2,0,19); mk(10,2,30,19);
}

export function updateVitals(){
  $('hpFill').style.width=Math.max(0,P.hp/P.maxhp*100)+'%';
  $('hpTxt').textContent='HP '+Math.ceil(P.hp);
  const ap=P.armor.value>0?P.armor.dur:0;
  const apMax=ARMORS[P.armorKey]?ARMORS[P.armorKey].dur:1;
  $('apFill').style.width=(ap/Math.max(1,apMax)*100)+'%';
  $('apTxt').textContent=`${P.armor.name} ${Math.ceil(ap)}`;
}

export function updateWeaponHud(){
  const w=P.weapons[P.cur];
  $('wName').textContent=w.name;
  if(w.melee){
    $('magTxt').textContent='∞';
    $('resTxt').textContent='近战';
    $('reloadTxt').style.visibility='hidden';
    return;
  }
  $('magTxt').textContent=w.ammo;
  $('resTxt').textContent=w.reserve;
  $('reloadTxt').style.visibility=(performance.now()/1000<P.reloadUntil)?'visible':'hidden';
}

export function updateCarry(){
  $('carry').textContent=P.carryValue;
  $('banked').textContent=P.banked;
}

export function updateGearTxt(){
  const el=$('gearTxt'); if(el) el.textContent=`手雷 G ×${P.nades} · 医疗 H ×${P.meds} · 修甲 B ×${P.repairs}`;
}

export function showPrompt(txt,p){ const e=$('prompt'); e.style.display='block';
  $('promptTxt').textContent=txt; $('promptBar').style.width=Math.min(100,p*100)+'%'; }
export function hidePrompt(){ $('prompt').style.display='none'; }

export function toast(msg){ const t=$('toast'); const d=document.createElement('div');
  d.textContent=msg; t.appendChild(d); setTimeout(()=>d.remove(),2500); }
export function addKill(msg){ const f=$('killfeed'); const d=document.createElement('div');
  d.textContent=msg; f.appendChild(d); setTimeout(()=>d.remove(),4000); }

export function showHitmarker(kind){
  const el=$('hitmarker');
  el.style.color = kind?'#ff5252':'#fff';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  const now=performance.now();
  if(now-(showHitmarker._t||0)>45){ showHitmarker._t=now; SFX.mark(kind); }
}

export function flashHurt(intensity){
  const h=$('hurt');
  h.style.boxShadow=`inset 0 0 160px 40px rgba(200,0,0,${intensity})`;
  setTimeout(()=>h.style.boxShadow='inset 0 0 160px 40px rgba(200,0,0,0)',60);
}

/* ---------- 小地图 ---------- */
export function setupMinimap(){ G.minimapCtx=$('minimap').getContext('2d'); }
export function drawMinimap(){
  const ctx=G.minimapCtx; if(!ctx) return;
  const W=190,H=190, s=0.62;
  const px=G.player.position.x, pz=G.player.position.z;
  ctx.clearRect(0,0,W,H); ctx.fillStyle='rgba(0,0,0,.6)'; ctx.fillRect(0,0,W,H);
  const tx=v=>(v-px)*s+W/2, ty=v=>(v-pz)*s+H/2;
  // 区域
  ctx.globalAlpha=0.3;
  areas.forEach(a=>{ ctx.fillStyle='#'+a.color.toString(16).padStart(6,'0');
    ctx.fillRect(tx(a.x),ty(a.z),a.w*s,a.h*s); });
  ctx.globalAlpha=1;
  // 墙
  ctx.strokeStyle='#888'; ctx.lineWidth=1;
  buildMapWalls().forEach(d=>{ ctx.beginPath(); ctx.moveTo(tx(d.x1),ty(d.z1)); ctx.lineTo(tx(d.x2),ty(d.z2)); ctx.stroke(); });
  // 物资点
  lootBoxes.forEach(b=>{ if(b.looted) return; ctx.fillStyle='#'+RARITY[b.rarity].color.toString(16).padStart(6,'0');
    ctx.beginPath(); ctx.arc(tx(b.x),ty(b.z),2.5,0,7); ctx.fill(); });
  // 撤离点
  extractZones.forEach(z=>{ ctx.fillStyle=z.type==='free'?'#4caf50':'#ff5722';
    ctx.beginPath(); ctx.arc(tx(z.x),ty(z.z),3.5,0,7); ctx.fill(); });
  // 敌人（仅警戒/战斗可见）
  enemies.forEach(e=>{ if(e.dead) return; if(e.state==='calm') return;
    ctx.fillStyle=e.type==='boss'?'#ff1744':'#ff9100';
    ctx.beginPath(); ctx.arc(tx(e.group.position.x),ty(e.group.position.z),2.5,0,7); ctx.fill(); });
  // 玩家
  ctx.fillStyle='#4fc3f7'; ctx.beginPath(); ctx.arc(W/2,H/2,4,0,7); ctx.fill();
  ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(W/2,H/2);
  ctx.lineTo(W/2+Math.sin(-G.yaw)*12,H/2+Math.cos(-G.yaw)*-12); ctx.stroke();
}
