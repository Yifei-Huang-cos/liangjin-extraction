/* =========================================================
   共享可变状态
   ES 模块的 `export let` 是只读导入，因此把所有"会被跨模块重新赋值
   的基本量"集中到 G 对象；数组/对象导出为 const 并原地 mutate。
   ========================================================= */
import * as THREE from 'three';
import { ARMORS, WEAPONS, RAID_SECONDS, PLAYER_RADIUS } from './constants.js';

// 引擎引用 + 所有原"模块级会被重新赋值的标量/标志"
export const G = {
  scene:null, camera:null, renderer:null, minimapCtx:null, clock:null,
  player:null, gunGroups:null, knifeGroup:null, muzzleFlash:null, muzzleLight:null,
  isFirstPerson:true, isLocked:false, started:false, gameOver:false,
  yaw:0, pitch:0, recoil:0, mouseDown:false, aiming:false,
  alertLevel:0, reinforceCD:0, reinforceCount:0,
  timeLeft:RAID_SECONDS, timeOfDay:'day',
  searchProgress:0, extractProgress:0,
  bossKills:0, rareLooted:0, anyLooted:0, timedExtract:false,
  loadout:null,           // 本局带入装备（原 window._loadout）
};

export const rayShoot=new THREE.Raycaster();
export const rayLOS=new THREE.Raycaster();

// 玩家局内状态（applyLoadout 会覆盖武器/护甲/数量）
export const P = {
  pos:new THREE.Vector3(30,0,60),
  hp:100, maxhp:100,
  armor:{...ARMORS.c4}, armorKey:'c4',
  weapons:{ ar:{...WEAPONS.ar, ammo:WEAPONS.ar.mag, reserve:WEAPONS.ar.reserve},
            pistol:{...WEAPONS.pistol, ammo:WEAPONS.pistol.mag, reserve:WEAPONS.pistol.reserve} },
  order:['ar','pistol'],
  cur:'ar',
  meds:2, nades:2, repairs:1,
  bleeding:0,
  lastShot:0, reloadUntil:0,
  inventory:[], carryValue:0, weight:0,
  banked:0, kills:0,
  _clickLatch:false, _bleedT:0, _taskT:0,
};

export const keys={};

// 局内场景集合（原地 mutate，勿重新赋值）
export const walls=[];        // AABB 碰撞
export const wallMeshes=[];   // 用于射线/视线遮挡
export const enemies=[];
export const enemyHitboxes=[]; // 子弹命中目标
export const lootBoxes=[];
export const extractZones=[];
export const tracers=[];
export const particles=[];
export const grenades=[];
export const strongholds=[];   // 本局激活的据点（用于增援）
export const tasks=[];         // 本局行动目标

/* =========================================================
   碰撞 / 视线（核心物理，被多模块使用）
   ========================================================= */
export function collide(x,z,r=PLAYER_RADIUS+0.05){
  for(const w of walls){
    if(x+r>w.minX && x-r<w.maxX && z+r>w.minZ && z-r<w.maxZ) return true;
  }
  return false;
}
export function hasLOS(from,to){
  const dir=new THREE.Vector3().subVectors(to,from); const dist=dir.length();
  dir.normalize(); rayLOS.set(from,dir); rayLOS.far=dist-0.4;
  const hit=rayLOS.intersectObjects(wallMeshes,false);
  return hit.length===0;
}
