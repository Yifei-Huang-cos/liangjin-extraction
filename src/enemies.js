/* =========================================================
   敌人：生成 / 巡逻寻路 / 视听感知 AI / 据点增援 / 开火
   ========================================================= */
import * as THREE from 'three';
import { G, P, enemies, enemyHitboxes, strongholds, extractZones, collide, hasLOS } from './state.js';
import { ENEMY_TYPES, ARMORS, WEAPONS } from './constants.js';
import { makeEnemyModel } from './models.js';
import { applyArmor, damagePlayer, raiseAlert, isRunning, spawnTracer } from './combat.js';
import { toast } from './hud.js';

export function spawnEnemy(x,z,type,home){
  const m=makeEnemyModel(type);
  m.g.position.set(x,0,z); G.scene.add(m.g);
  const t=ENEMY_TYPES[type];
  const e={
    type, group:m.g, head:m.head, body:m.body,
    hp:t.hp, maxhp:t.hp, armor:{...ARMORS[t.armor]}, armorKey:t.armor,
    weapon:WEAPONS[t.weapon], weaponKey:t.weapon, accuracy:t.accuracy,
    view:t.view*(G.timeOfDay==='night'?0.6:G.timeOfDay==='dusk'?0.85:1), score:t.score,
    state:'calm', alertT:0, fireCD:0, target:new THREE.Vector3(x,0,z),
    home:home||new THREE.Vector3(x,0,z), lastSeen:null, dead:false, hitFlash:0,
  };
  m.head.userData.enemy=e; m.body.userData.enemy=e;
  enemyHitboxes.push(m.head,m.body);
  enemies.push(e);
  return e;
}

// 随机找一个不在墙/道具内、远离出生点与撤离点的位置
function randPos(minPlayer){
  for(let i=0;i<80;i++){
    const x=8+Math.random()*244, z=8+Math.random()*184;
    if(collide(x,z,0.7)) continue;
    if(Math.hypot(x-30,z-60)<(minPlayer||22)) continue;
    let ok=true;
    for(const zo of extractZones){ if(Math.hypot(x-zo.x,z-zo.z)<11){ ok=false; break; } }
    if(ok) return {x,z};
  }
  return null;
}
function randNear(c,r){
  for(let i=0;i<40;i++){ const a=Math.random()*Math.PI*2, d=2+Math.random()*r;
    const x=c.x+Math.cos(a)*d, z=c.z+Math.sin(a)*d;
    if(x>6&&x<254&&z>6&&z<194&&!collide(x,z,0.7)) return {x,z}; }
  return {x:c.x,z:c.z};
}

export function spawnEnemies(){
  enemies.length=0; strongholds.length=0;
  // 随机散布的巡逻 AI（每局数量/位置/兵种都不同）
  const total=12+Math.floor(Math.random()*6); // 12~17
  for(let i=0;i<total;i++){
    const p=randPos(22); if(!p) continue;
    spawnEnemy(p.x,p.z, Math.random()<0.62?'scav':'guard');
  }
  // 随机激活 1~2 个 Boss 据点
  const cand=[new THREE.Vector3(115,0,80),new THREE.Vector3(235,0,140),
              new THREE.Vector3(95,0,30),new THREE.Vector3(180,0,140),new THREE.Vector3(222,0,75)];
  for(let i=cand.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [cand[i],cand[j]]=[cand[j],cand[i]]; }
  const nStrong=1+Math.floor(Math.random()*2);
  for(let s=0;s<nStrong;s++){
    const b=cand[s]; strongholds.push(b);
    spawnEnemy(b.x+(Math.random()-0.5)*4, b.z+(Math.random()-0.5)*4, 'boss', b.clone());
    const guards=1+Math.floor(Math.random()*2);
    for(let g=0;g<guards;g++){ const p=randNear(b,7); spawnEnemy(p.x,p.z,'guard',b.clone()); }
  }
}

function eyePos(e){ return e.group.position.clone().setY(1.5*(e.type==='boss'?1.25:1)); }
function playerChest(){ return G.player.position.clone().setY(1.1); }

export function updateEnemies(dt){
  const pc=playerChest();
  for(const e of enemies){
    if(e.dead) continue;
    if(e.hitFlash>0){ e.hitFlash-=dt;
      e.body.material.emissive=new THREE.Color(e.hitFlash>0?0x660000:0x000000); }
    const ep=e.group.position;
    const toP=new THREE.Vector3().subVectors(pc,eyePos(e));
    const dist=toP.length();
    // 感知：视距内 + 视线无遮挡（战斗态放宽视角）
    let canSee=false;
    if(dist<e.view && hasLOS(eyePos(e),pc)){
      const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(e.group.quaternion);
      const ang=fwd.angleTo(toP.clone().setY(0).normalize());
      if(e.state!=='calm' || ang<Math.PI*0.55) canSee=true;
    }
    if(canSee){ e.state='combat'; e.alertT=6; e.lastSeen=pc.clone(); }

    if(e.state==='combat'){
      faceTowards(e, e.lastSeen||pc);
      if(canSee){
        const eff=e.weapon.range;
        if(dist>eff*0.8) moveEnemy(e,pc,dt,1);
        else if(dist<eff*0.25) moveEnemy(e,pc,dt,-0.6);
        else strafe(e,dt);
        e.fireCD-=dt;
        if(e.fireCD<=0){ e.fireCD=0.5+Math.random()*0.7; enemyFire(e,dist); }
      } else {
        if(e.lastSeen){ moveEnemy(e,e.lastSeen,dt,1);
          if(ep.distanceTo(e.lastSeen)<2){ e.lastSeen=null; } }
        e.alertT-=dt; if(e.alertT<=0){ e.state='alert'; e.alertT=4; }
      }
    } else if(e.state==='alert'){
      faceTowards(e, e.lastSeen||e.home);
      const tgt=e.lastSeen||e.home;
      moveEnemy(e,tgt,dt,0.7);
      e.alertT-=dt; if(e.alertT<=0){ e.state='calm'; pickPatrol(e); }
    } else {
      if(ep.distanceTo(e.target)<1.5) pickPatrol(e);
      faceTowards(e,e.target);
      moveEnemy(e,e.target,dt,0.45);
    }
  }
  // 据点增援
  G.reinforceCD-=dt;
  if(G.alertLevel>60 && G.reinforceCD<=0 && G.reinforceCount<4 && strongholds.length){
    G.reinforceCD=12;
    const b=strongholds[Math.floor(Math.random()*strongholds.length)];
    const p=randNear(b,6);
    const e=spawnEnemy(p.x,p.z,'guard',b.clone());
    e.state='combat'; e.lastSeen=G.player.position.clone(); e.alertT=8;
    G.reinforceCount++; toast('据点增援抵达！');
  }
}

function pickPatrol(e){
  const a=Math.random()*Math.PI*2, r=4+Math.random()*8;
  e.target=new THREE.Vector3(
    THREE.MathUtils.clamp(e.home.x+Math.cos(a)*r,3,257),0,
    THREE.MathUtils.clamp(e.home.z+Math.sin(a)*r,3,197));
}
function faceTowards(e,tgt){
  const a=Math.atan2(tgt.x-e.group.position.x, tgt.z-e.group.position.z);
  e.group.rotation.y=a+Math.PI;
}
function moveEnemy(e,tgt,dt,sign){
  const sp=(e.state==='combat'?4.5:2.2)*sign;
  const dir=new THREE.Vector3(tgt.x-e.group.position.x,0,tgt.z-e.group.position.z);
  if(dir.lengthSq()<0.01) return; dir.normalize();
  const nx=e.group.position.x+dir.x*sp*dt, nz=e.group.position.z+dir.z*sp*dt;
  if(!collide(nx,e.group.position.z,0.4)) e.group.position.x=nx;
  if(!collide(e.group.position.x,nz,0.4)) e.group.position.z=nz;
}
function strafe(e,dt){
  if(e._strafe===undefined||Math.random()<0.01) e._strafe=Math.random()<0.5?1:-1;
  const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(e.group.quaternion);
  const side=new THREE.Vector3(-fwd.z,0,fwd.x).multiplyScalar(e._strafe);
  const nx=e.group.position.x+side.x*3*dt, nz=e.group.position.z+side.z*3*dt;
  if(!collide(nx,e.group.position.z,0.4)) e.group.position.x=nx;
  if(!collide(e.group.position.x,nz,0.4)) e.group.position.z=nz;
}
function enemyFire(e,dist){
  let chance=e.accuracy*THREE.MathUtils.clamp(1-(dist/e.weapon.range)*0.7,0.2,1);
  if(isRunning()) chance*=0.7;
  spawnTracer(eyePos(e).add(new THREE.Vector3(0,-0.1,0)), playerChest());
  if(Math.random()<chance){
    let dmg=e.weapon.dmg;
    if(Math.random()<0.12){ dmg*=2.5; damagePlayer(dmg,0,true); } // 偶发爆头
    else { const res=applyArmor(P.armor,dmg,e.weapon.pen); damagePlayer(res.hp,0,false); }
    if(Math.random()<0.25) P.bleeding=Math.min(4,P.bleeding+1);
  }
  raiseAlert(4,e.group.position);
}
