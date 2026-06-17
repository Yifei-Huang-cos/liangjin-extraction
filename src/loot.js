/* =========================================================
   搜刮 / 搜尸 / 背包 / 掉落袋 / 物资生成
   ========================================================= */
import * as THREE from 'three';
import { G, P, keys, lootBoxes, extractZones } from './state.js';
import { RARITY, ARMORS, WEAPONS, WEAPON_VALUE, WEIGHT_LIMIT } from './constants.js';
import { SFX } from './audio.js';
import { showPrompt, hidePrompt, toast, updateCarry, updateVitals, updateGearTxt, updateWeaponHud } from './hud.js';
import { checkTasks } from './tasks.js';
import { endRaid } from './raid.js';

const $=id=>document.getElementById(id);

export function updateInteract(dt){
  const px=G.player.position.x, pz=G.player.position.z;
  // —— 撤离优先 ——
  let zone=null;
  for(const z of extractZones){ if(Math.hypot(px-z.x,pz-z.z)<3.2){ zone=z; break; } }
  if(zone){
    $('extract').style.display='block';
    if(keys['KeyE']){
      G.extractProgress+=dt;
      $('extractTxt').textContent=`撤离中… ${(zone.time-G.extractProgress).toFixed(1)}s`;
      $('extractBar').style.width=Math.min(100,G.extractProgress/zone.time*100)+'%';
      if(G.extractProgress>=zone.time){ if(zone.type==='timed'){ G.timedExtract=true; checkTasks(); } endRaid(true); }
    } else { G.extractProgress=Math.max(0,G.extractProgress-dt*2);
      $('extractTxt').textContent=`撤离点（按住 E ${zone.time}s）`;
      $('extractBar').style.width=G.extractProgress/zone.time*100+'%'; }
    hidePrompt(); return;
  } else { $('extract').style.display='none'; G.extractProgress=0; }

  // —— 搜刮 ——
  let box=null,bd=99;
  for(const b of lootBoxes){ if(b.looted) continue;
    const d=Math.hypot(px-b.x,pz-b.z); if(d<3 && d<bd){ bd=d; box=b; } }
  if(box){
    const r=RARITY[box.rarity];
    const time={common:1.5,uncommon:2.2,rare:3,epic:4}[box.rarity];
    const label=box.isBody?'搜尸':'搜刮';
    if(keys['KeyE']){
      G.searchProgress+=dt;
      showPrompt(`${label} [${r.name}] ${Math.min(100,G.searchProgress/time*100|0)}%`,G.searchProgress/time);
      if(G.searchProgress>=time){ finishSearch(box); G.searchProgress=0; }
    } else {
      G.searchProgress=Math.max(0,G.searchProgress-dt*2);
      showPrompt(`按住 E ${label} [${r.name}]`,G.searchProgress/time);
    }
  } else { hidePrompt(); G.searchProgress=0; }
}

function finishSearch(box){
  box.looted=true; box.beam.material.opacity=0.05;
  box.group.children.forEach(c=>{ if(c.material&&c.material.color) c.material.color.set(0x333333); });
  if(box.contents){
    // 尸体战利品：逐项发放
    for(const c of box.contents){
      if(c.ammo){ addAmmo(c.ammo); }
      else if(c.med){ P.meds++; toast('拾取 医疗包 ×1'); updateGearTxt(); }
      else if(c.repair){ P.repairs++; toast('拾取 修甲包 ×1'); updateGearTxt(); }
      else if(c.armorKey){
        if(ARMORS[c.armorKey].value>P.armor.value){
          P.armor={...ARMORS[c.armorKey]}; P.armorKey=c.armorKey; updateVitals();
          toast('装备 '+ARMORS[c.armorKey].name);
        } else { P.carryValue+=2200; updateCarry(); toast('回收护甲 +¥2200'); }
      }
      else { addItem(c); }
    }
    SFX.loot(); toast('搜尸完成');
    return;
  }
  const n=box.rarity==='common'?2:(box.rarity==='rare'?1:2);
  for(let i=0;i<n;i++){ const it=rollItem(box.rarity); addItem(it); }
  SFX.loot();
  toast(`搜得 ${box.rarity==='common'?'物资 ×'+n:RARITY[box.rarity].name+'物资'}`);
}

// 给当前（或第一把）枪补充备弹
export function addAmmo(n){
  let id=P.cur; if(P.weapons[id].melee) id=P.order.find(k=>!P.weapons[k].melee);
  if(!id){ P.carryValue+=n*5; updateCarry(); toast(`回收弹药 +¥${n*5}`); return; }
  P.weapons[id].reserve+=n; updateWeaponHud(); toast(`${WEAPONS[id].name} +${n} 备弹`);
}

export function rollItem(rarityKey){
  const r=RARITY[rarityKey];
  const name=r.items[Math.floor(Math.random()*r.items.length)];
  const value=Math.round(r.vmin+Math.random()*(r.vmax-r.vmin));
  const weight=+(r.wmin+Math.random()*(r.wmax-r.wmin)).toFixed(1);
  return {name,value,weight,rarity:rarityKey,color:r.color};
}
export function addItem(it){
  if(P.weight+it.weight>WEIGHT_LIMIT){ toast('背包已满，无法拾取'); return; }
  P.inventory.push(it); P.weight=+(P.weight+it.weight).toFixed(1);
  P.carryValue+=it.value; updateCarry();
  G.anyLooted++; if(it.rarity==='rare'||it.rarity==='epic') G.rareLooted++;
  checkTasks();
}

/* ---------- 击杀掉落袋 ---------- */
export function spawnDeathDrop(e){
  const pos=e.group.position;
  const rarity = e.type==='boss'?'epic':(e.type==='guard'?'uncommon':'common');
  const contents=[];
  // 1) 武器
  const wk=e.weaponKey;
  if(wk && WEAPON_VALUE[wk]>0){
    const rk=(wk==='ar'||wk==='sniper')?'rare':'uncommon';
    contents.push({name:WEAPONS[wk].name+'(战利品)', value:WEAPON_VALUE[wk]+Math.round(Math.random()*600),
      weight:3, rarity:rk, color:RARITY[rk].color});
  }
  // 2) 贵重物资
  const n = e.type==='boss'?3:(e.type==='guard'?2:1);
  for(let i=0;i<n;i++){
    const rk = e.type==='boss'?'epic':(Math.random()<0.35?'rare':rarity);
    contents.push(rollItem(rk));
  }
  // 3) 弹药
  if(Math.random()<0.65) contents.push({ammo:(e.type==='boss'?60:30), name:'弹药补给', value:0, weight:1});
  // 4) 医疗
  if(Math.random()<0.3) contents.push({med:1, name:'医疗包', value:0, weight:0.5});
  // 4b) 修甲包（守卫/Boss 概率掉落）
  if((e.type==='boss'&&Math.random()<0.6)||(e.type==='guard'&&Math.random()<0.3))
    contents.push({repair:1, name:'修甲包', value:0, weight:0.5});
  // 5) 护甲（守卫/Boss 概率掉落，可装备）
  if((e.type==='boss'&&Math.random()<0.85)||(e.type==='guard'&&Math.random()<0.45))
    contents.push({armorKey:e.armorKey, name:ARMORS[e.armorKey].name, value:0, weight:5});
  createDropBag(pos.x,pos.z,rarity,contents);
}
export function createDropBag(x,z,rarityKey,contents){
  const r=RARITY[rarityKey];
  const g=new THREE.Group();
  const bag=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.45,0.6),
    new THREE.MeshStandardMaterial({color:0x3b3b3b,roughness:0.8}));
  bag.position.y=0.22; bag.castShadow=true; g.add(bag);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,5,8),
    new THREE.MeshBasicMaterial({color:r.color,transparent:true,opacity:0.4}));
  beam.position.y=2.8; g.add(beam);
  g.position.set(x,0,z); G.scene.add(g);
  lootBoxes.push({group:g,beam,x,z,rarity:rarityKey,looted:false,isBody:true,contents});
}

/* ---------- 背包面板 ---------- */
export function toggleInv(){
  const inv=$('inv');
  if(inv.style.display==='block'){ inv.style.display='none'; return; }
  inv.style.display='block';
  $('invValue').textContent=P.carryValue;
  $('invWeight').textContent=P.weight;
  $('invMeds').textContent=P.meds;
  const list=$('invList'); list.innerHTML='';
  if(!P.inventory.length){ list.innerHTML='<div class="row" style="color:#888">（空）去搜刮物资点</div>'; }
  P.inventory.slice().sort((a,b)=>b.value-a.value).forEach(it=>{
    const d=document.createElement('div'); d.className='row';
    d.innerHTML=`<span style="color:#${it.color.toString(16).padStart(6,'0')}">${it.name} · ${RARITY[it.rarity].name}</span>
      <span>¥${it.value} · ${it.weight}kg</span>`;
    list.appendChild(d);
  });
}
