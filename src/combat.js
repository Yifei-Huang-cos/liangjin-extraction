/* =========================================================
   战斗：射击 / 近战 / 伤害 / 护甲结算 / 换弹 / 切枪 / 治疗 / 手雷 / 特效
   + 战局内甲修 repairArmor()（需求4）
   ========================================================= */
import * as THREE from 'three';
import { G, P, keys, rayShoot, enemies, enemyHitboxes, wallMeshes, tracers, particles, grenades } from './state.js';
import { ARMORS, ENEMY_TYPES, WEIGHT_LIMIT, REPAIR } from './constants.js';
import { collide } from './state.js';
import { SFX } from './audio.js';
import { updateWeaponHud, updateVitals, updateGearTxt, flashHurt, showHitmarker, toast, addKill } from './hud.js';
import { updateViewmodel } from './models.js';
import { spawnDeathDrop } from './loot.js';
import { checkTasks } from './tasks.js';
import { endRaid } from './raid.js';

export function isRunning(){ return (keys['ShiftLeft']||keys['ShiftRight']) && P.weight<WEIGHT_LIMIT; }

/* ---------- 射击 ---------- */
export function tryShoot(){
  if(G.gameOver) return;
  const w=P.weapons[P.cur]; const now=performance.now()/1000;
  if(w.melee){ meleeAttack(w,now); return; }
  if(now<P.reloadUntil) return;
  if(now-P.lastShot < 60/w.rpm) return;
  if(w.ammo<=0){ reload(); return; }
  P.lastShot=now; w.ammo--;
  // 后坐力 + 扩散（开镜显著收敛）
  G.recoil=Math.min(G.recoil+(w.pellets?0.03:(w.scope?0.05:0.012)),0.12);
  const spread=w.spread*(isRunning()?2.2:1)*(1+G.recoil*4)*(G.aiming?0.4:1);
  const origin=G.camera.getWorldPosition(new THREE.Vector3());
  const camDir=new THREE.Vector3(0,0,-1).applyEuler(G.camera.rotation);
  const pellets=w.pellets||1;
  for(let p=0;p<pellets;p++) fireRay(w,origin,camDir,spread);
  muzzleFx();
  raiseAlert(w.scope?14:18, origin);
  updateWeaponHud();
}
function fireRay(w,origin,camDir,spread){
  const dir=camDir.clone();
  dir.x+=(Math.random()-0.5)*spread; dir.y+=(Math.random()-0.5)*spread; dir.z+=(Math.random()-0.5)*spread;
  dir.normalize();
  rayShoot.set(origin,dir); rayShoot.far=w.range;
  const targets=[...enemyHitboxes.filter(h=>!h.userData.enemy.dead),...wallMeshes];
  const hits=rayShoot.intersectObjects(targets,false);
  let endPoint=origin.clone().addScaledVector(dir,w.range);
  if(hits.length){
    const h=hits[0]; endPoint=h.point.clone();
    if(h.object.userData.enemy){
      const e=h.object.userData.enemy, wasAlive=!e.dead, part=h.object.userData.part;
      damageEnemy(e,part,w); spawnHitSpark(h.point,0xff5252);
      showHitmarker(part==='head'?'head':(e.dead&&wasAlive?'kill':''));
    } else spawnHitSpark(h.point,0xdddddd);
  }
  spawnTracer(gunWorldMuzzle(),endPoint);
}

// 近战挥砍（匕首 / 跑刀）
function meleeAttack(w,now){
  if(now-P.lastShot < 60/w.rpm) return;
  P.lastShot=now;
  if(G.knifeGroup) G.knifeGroup.rotation.x=-0.9; // 挥砍动画
  SFX.melee();
  const dir=new THREE.Vector3(0,0,-1).applyEuler(G.camera.rotation);
  const origin=G.camera.getWorldPosition(new THREE.Vector3());
  rayShoot.set(origin,dir); rayShoot.far=w.range;
  const targets=[...enemyHitboxes.filter(h=>!h.userData.enemy.dead),...wallMeshes];
  const hits=rayShoot.intersectObjects(targets,false);
  if(hits.length){
    const h=hits[0];
    if(h.object.userData.enemy){
      const e=h.object.userData.enemy, wasAlive=!e.dead, part=h.object.userData.part;
      damageEnemy(e,part,w); spawnHitSpark(h.point,0xff5252);
      showHitmarker(part==='head'?'head':(e.dead&&wasAlive?'kill':''));
    }
  }
  raiseAlert(3, origin); // 近战很安静
}

export function damageEnemy(e,part,w){
  let dmg=w.dmg;
  if(part==='head'){ dmg*=2.5; e.hp-=dmg; }      // 爆头无视身甲
  else {
    const res=applyArmor(e.armor,dmg,w.pen);
    e.hp-=res.hp;
  }
  e.hitFlash=0.12;
  SFX.hit();
  // 被打即进入战斗，记录玩家位置
  e.state='combat'; e.lastSeen=G.player.position.clone(); e.alertT=6;
  if(e.hp<=0 && !e.dead) killEnemy(e);
}

export function killEnemy(e){
  e.dead=true; e.group.visible=false;
  P.kills++;
  if(e.type==='boss') G.bossKills++;
  SFX.kill();
  spawnDeathDrop(e); // 爆装备：尸体掉落可搜刮的战利品袋
  addKill(`击杀 ${ENEMY_TYPES[e.type].name} · 掉落战利品`);
  checkTasks();
}

// 护甲伤害结算：返回 {hp:实际生命伤害}
export function applyArmor(armor,dmg,pen){
  if(!armor || armor.value<=0 || armor.dur<=0) return {hp:dmg};
  let hpDmg, armorDmg;
  if(pen>=armor.value){ hpDmg=dmg*0.9; armorDmg=dmg*0.3; }   // 穿透
  else { hpDmg=dmg*(1-armor.reduce); armorDmg=dmg*0.6; }      // 被吸收
  armor.dur=Math.max(0,armor.dur-armorDmg);
  return {hp:hpDmg};
}

export function reload(){
  const w=P.weapons[P.cur]; const now=performance.now()/1000;
  if(now<P.reloadUntil) return;
  if(w.ammo>=w.mag || w.reserve<=0) return;
  P.reloadUntil=now+w.reload;
  const need=w.mag-w.ammo, take=Math.min(need,w.reserve);
  setTimeout(()=>{ w.ammo+=take; w.reserve-=take; updateWeaponHud(); }, w.reload*1000);
  SFX.reload();
  updateWeaponHud();
}
export function switchWeapon(key){
  if(!P.weapons[key]||P.cur===key) return;
  P.cur=key; P.reloadUntil=0; updateWeaponHud(); updateViewmodel();
}
export function heal(){
  if(P.meds<=0||P.hp>=P.maxhp) return;
  P.meds--; P.hp=Math.min(P.maxhp,P.hp+45); P.bleeding=0;
  toast('使用医疗包 +45 HP'); updateVitals(); updateGearTxt();
}

// 战局内甲修（B 键）：消耗修甲包回复当前护甲耐久（需求4）
export function repairArmor(){
  if(P.repairs<=0){ toast('没有修甲包'); return; }
  if(!P.armorKey || P.armorKey==='none' || P.armor.value<=0){ toast('未装备护甲'); return; }
  const max=ARMORS[P.armorKey].dur;
  if(P.armor.dur>=max){ toast('护甲耐久已满'); return; }
  P.repairs--;
  P.armor.dur=Math.min(max,P.armor.dur+REPAIR.kitRestore);
  SFX.repair(); toast(`修复护甲 ${P.armor.name} → ${Math.ceil(P.armor.dur)}`);
  updateVitals(); updateGearTxt();
}

/* ---------- 玩家受击 ---------- */
export function damagePlayer(dmg,_a,head){
  if(G.gameOver) return;
  P.hp-=dmg;
  flashHurt(head?0.9:0.5);
  SFX.hurt();
  updateVitals();
  if(P.hp<=0){ P.hp=0; endRaid(false); }
}

/* ---------- 警戒 ---------- */
export function raiseAlert(amt,origin){
  G.alertLevel=Math.min(100,G.alertLevel+amt);
  if(origin){
    for(const e of enemies){ if(e.dead) continue;
      const d=e.group.position.distanceTo(origin);
      if(d<45){ if(e.state==='calm'){ e.state='alert'; e.alertT=5; e.lastSeen=origin.clone(); } }
    }
  }
}

/* ---------- 枪口/弹道特效 ---------- */
export function gunWorldMuzzle(){
  if(G.muzzleFlash) return G.muzzleFlash.getWorldPosition(new THREE.Vector3());
  return G.camera.getWorldPosition(new THREE.Vector3());
}
function muzzleFx(){
  if(G.muzzleFlash){ G.muzzleFlash.material.opacity=1; G.muzzleFlash.rotation.z=Math.random()*Math.PI;
    G.muzzleFlash.scale.setScalar(0.7+Math.random()*0.6); }
  if(G.muzzleLight) G.muzzleLight.intensity=3;
  if(G.activeGun) G.activeGun.position.z=-0.42; // 后坐位移
  SFX.shoot();
}
export function spawnTracer(a,b){
  const geo=new THREE.BufferGeometry().setFromPoints([a,b]);
  const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xfff1a8,transparent:true,opacity:0.9}));
  G.scene.add(line); tracers.push({line,life:0.08});
}
export function spawnHitSpark(pos,color){
  for(let i=0;i<6;i++){
    const p=new THREE.Mesh(new THREE.SphereGeometry(0.06,4,4),
      new THREE.MeshBasicMaterial({color}));
    p.position.copy(pos); G.scene.add(p);
    particles.push({mesh:p,life:0.4,
      vel:new THREE.Vector3((Math.random()-0.5)*6,Math.random()*5,(Math.random()-0.5)*6)});
  }
}

/* ---------- 手雷 ---------- */
export function throwGrenade(){
  if(G.gameOver||!G.isLocked) return;
  if(P.nades<=0){ toast('没有手雷'); return; }
  P.nades--; updateGearTxt();
  const origin=G.camera.getWorldPosition(new THREE.Vector3());
  const dir=new THREE.Vector3(0,0,-1).applyEuler(G.camera.rotation);
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(0.16,10,10),
    new THREE.MeshStandardMaterial({color:0x33691e,roughness:0.6,metalness:0.3}));
  mesh.position.copy(origin).addScaledVector(dir,0.6); mesh.castShadow=true; G.scene.add(mesh);
  const vel=dir.clone().multiplyScalar(22); vel.y+=4;
  grenades.push({mesh,vel,fuse:2.3});
  SFX.throw();
}
export function updateGrenades(dt){
  for(let i=grenades.length-1;i>=0;i--){ const g=grenades[i];
    g.fuse-=dt; g.vel.y-=18*dt;
    let nx=g.mesh.position.x+g.vel.x*dt, ny=g.mesh.position.y+g.vel.y*dt, nz=g.mesh.position.z+g.vel.z*dt;
    if(ny<0.16){ ny=0.16; g.vel.y*=-0.4; g.vel.x*=0.7; g.vel.z*=0.7; }       // 落地反弹
    if(collide(nx,nz,0.2)){ g.vel.x*=-0.4; g.vel.z*=-0.4; nx=g.mesh.position.x; nz=g.mesh.position.z; } // 撞墙
    g.mesh.position.set(nx,ny,nz);
    if(g.fuse<=0){ explode(g.mesh.position.clone()); G.scene.remove(g.mesh); grenades.splice(i,1); }
  }
}
function explode(pos){
  for(let i=0;i<16;i++) spawnHitSpark(pos,i%2?0xffa726:0xff7043);
  const light=new THREE.PointLight(0xffa040,7,22); light.position.copy(pos); G.scene.add(light);
  setTimeout(()=>G.scene.remove(light),130);
  SFX.explode(); raiseAlert(40,pos);
  const R=8;
  for(const e of enemies){ if(e.dead) continue;
    const d=e.group.position.distanceTo(pos); if(d>R) continue;
    const res=applyArmor(e.armor,140*(1-d/R),30); e.hp-=res.hp;
    e.hitFlash=0.12; e.state='combat'; e.lastSeen=G.player.position.clone(); e.alertT=6;
    if(e.hp<=0 && !e.dead) killEnemy(e);
  }
  const pd=G.player.position.distanceTo(pos);
  if(pd<R) damagePlayer(120*(1-pd/R)*0.6,0,false);
}
