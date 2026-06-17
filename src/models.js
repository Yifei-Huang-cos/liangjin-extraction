/* =========================================================
   模型：人物（玩家/敌人）+ 第一人称枪械视图模型
   全程序化低多边形，保持离线可用。
   保留命中判定：敌人 head/body 两个 hitbox mesh 挂 userData.part / userData.enemy。
   ========================================================= */
import * as THREE from 'three';
import { G, P, enemyHitboxes } from './state.js';
import { PLAYER_HEIGHT, PLAYER_RADIUS, ENEMY_TYPES } from './constants.js';

const M=(c,r=0.7,m=0.1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const SKIN=0xe0b48a;

// 护甲等级 → 战术背心颜色
function vestColor(armorKey, fallback){
  return { none:fallback, c2:0x3e6b3e, c4:0x2f4858, c6:0x1a1a1f }[armorKey] || fallback;
}

/* ---------- 通用人形拼装 ---------- */
function buildHumanoid({scale=1, vest=0x2f4858, cloth=0x394b59, skin=SKIN, boss=false}){
  const g=new THREE.Group();
  const parts={};
  // 腿
  const legMat=M(cloth,0.85);
  const mkLeg=sx=>{ const l=new THREE.Mesh(new THREE.BoxGeometry(0.2*scale,0.78*scale,0.24*scale),legMat);
    l.position.set(sx,0.4*scale,0); l.castShadow=true; g.add(l); return l; };
  parts.legL=mkLeg(-0.16*scale); parts.legR=mkLeg(0.16*scale);
  // 靴
  const bootMat=M(0x20242a,0.9);
  [[-0.16,0],[0.16,0]].forEach(([sx])=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(0.22*scale,0.16*scale,0.34*scale),bootMat);
    b.position.set(sx*scale,0.08*scale,0.04*scale); b.castShadow=true; g.add(b); });
  // 躯干（命中判定 body）—— 独立材质，供 hitFlash 改 emissive
  const torso=new THREE.Mesh(new THREE.BoxGeometry(0.62*scale,0.92*scale,0.38*scale), M(vest,0.7));
  torso.position.y=1.18*scale; torso.castShadow=true; parts.torso=torso; g.add(torso);
  // 胸前护甲板（薄）
  const plate=new THREE.Mesh(new THREE.BoxGeometry(0.5*scale,0.62*scale,0.08*scale), M(boss?0x111114:vest,0.5,0.3));
  plate.position.set(0,1.22*scale,0.21*scale); g.add(plate);
  // 肩
  const shMat=M(cloth,0.8);
  [[-0.42,1],[0.42,1]].forEach(([sx])=>{ const s=new THREE.Mesh(new THREE.SphereGeometry(0.16*scale,8,8),shMat);
    s.position.set(sx*scale,1.5*scale,0); g.add(s); });
  // 手臂
  const armMat=M(cloth,0.82);
  const mkArm=sx=>{ const a=new THREE.Mesh(new THREE.BoxGeometry(0.16*scale,0.7*scale,0.18*scale),armMat);
    a.position.set(sx,1.18*scale,0.02*scale); a.castShadow=true; g.add(a); return a; };
  parts.armL=mkArm(-0.42*scale); parts.armR=mkArm(0.42*scale);
  // 颈
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.1*scale,0.12*scale,0.14*scale,8),M(skin,0.6));
  neck.position.y=1.7*scale; g.add(neck);
  // 头（命中判定 head）
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.22*scale,14,14), M(skin,0.6));
  head.position.y=1.86*scale; head.castShadow=true; parts.head=head; g.add(head);
  // 头盔（上半球）
  const helm=new THREE.Mesh(new THREE.SphereGeometry(0.25*scale,14,12,0,Math.PI*2,0,Math.PI*0.62),
    M(boss?0x222228:vest,0.5,0.2));
  helm.position.y=1.9*scale; g.add(helm);
  // 背包
  const pack=new THREE.Mesh(new THREE.BoxGeometry(0.4*scale,0.5*scale,0.22*scale),M(0x3b3f33,0.9));
  pack.position.set(0,1.2*scale,-0.28*scale); pack.castShadow=true; g.add(pack);
  return {g,parts};
}

// 简易持握武器道具（敌人手中/玩家腰侧）
function makeWeaponProp(scale,c=0x222428){
  const wp=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(0.1*scale,0.12*scale,0.55*scale),M(c,0.5,0.4)); wp.add(body);
  const mag=new THREE.Mesh(new THREE.BoxGeometry(0.07*scale,0.18*scale,0.1*scale),M(c,0.5,0.4));
  mag.position.set(0,-0.13*scale,-0.05*scale); wp.add(mag);
  return wp;
}

/* ---------- 玩家 ---------- */
export function createPlayer(){
  const { g, parts } = buildHumanoid({
    scale:1, vest:vestColor(P.armorKey,0x1e88e5), cloth:0x244a6b, skin:0xf0c9a0 });
  // 腰侧手枪套
  const holster=makeWeaponProp(0.7,0x111316); holster.position.set(0.34,1.0,0.05); holster.rotation.x=0.4; g.add(holster);
  g.userData.legs=[parts.legL,parts.legR];
  g.userData.arms=[parts.armL,parts.armR];
  g.position.copy(P.pos); G.scene.add(g); G.player=g;
}

/* ---------- 敌人 ---------- */
export function makeEnemyModel(type){
  const t=ENEMY_TYPES[type];
  const scale=type==='boss'?1.25:1;
  const { g, parts } = buildHumanoid({
    scale, vest:t.color, cloth:type==='boss'?0x2a2030:0x2c3338,
    skin:SKIN, boss:type==='boss' });
  const head=parts.head, body=parts.torso;
  head.userData.part='head'; body.userData.part='body';
  // 手中武器
  const gun=makeWeaponProp(scale); gun.position.set(0.34*scale,1.15*scale,0.28*scale); g.add(gun);
  // 朝向标识（保留：faceTowards 依赖朝向，nose 指向 -z）
  const nose=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.2,6), M(0xff5252,0.5));
  nose.rotation.x=-Math.PI/2; nose.position.set(0,1.2*scale,-0.42*scale); g.add(nose);
  // Boss 精英描边（独立 mesh，不与 hitFlash 的 emissive 冲突）
  if(type==='boss'){
    const aura=new THREE.Mesh(new THREE.BoxGeometry(0.72*scale,1.0*scale,0.5*scale),
      new THREE.MeshBasicMaterial({color:0xff1744,wireframe:true,transparent:true,opacity:0.6}));
    aura.position.y=1.18*scale; g.add(aura);
  }
  return {g,head,body,scale};
}

/* =========================================================
   第一人称枪械视图模型（按武器类型各建一套）
   ========================================================= */
const GUN_BASE=new THREE.Vector3(0.28,-0.26,-0.5);
const GUNMAT=()=>M(0x222428,0.5,0.45);
const GUNDARK=()=>M(0x15171a,0.6,0.4);

// 在枪模末端放置枪口闪光 + 点光（每把枪各一份，激活的存到 G.muzzleFlash/Light）
function attachMuzzle(group, z){
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.5),
    new THREE.MeshBasicMaterial({color:0xffd27f,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
  flash.position.set(0,0.02,z); group.add(flash);
  const light=new THREE.PointLight(0xffb74d,0,8); light.position.set(0,0.02,z); group.add(light);
  group.userData.muzzleFlash=flash; group.userData.muzzleLight=light;
}
// 简易握持双手
function addHands(group, frontZ){
  const hMat=M(0x29333b,0.85);
  const back=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.12,0.12),hMat); back.position.set(-0.02,-0.12,-0.05); group.add(back);
  const front=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.1,0.14),hMat); front.position.set(0,-0.06,frontZ); group.add(front);
}

function buildPistol(){ const g=new THREE.Group(), mat=GUNMAT();
  g.add(mesh(new THREE.BoxGeometry(0.1,0.13,0.34),mat,0,0,-0.18));
  g.add(mesh(new THREE.BoxGeometry(0.08,0.18,0.1),GUNDARK(),0,-0.14,-0.05)); // 握把
  g.add(mesh(new THREE.CylinderGeometry(0.025,0.025,0.18,8),mat,0,0.02,-0.36,Math.PI/2)); // 枪管
  addHands(g,-0.16); attachMuzzle(g,-0.42); return g; }

function buildSMG(){ const g=new THREE.Group(), mat=GUNMAT();
  g.add(mesh(new THREE.BoxGeometry(0.11,0.15,0.5),mat,0,0,-0.3));
  g.add(mesh(new THREE.BoxGeometry(0.07,0.22,0.1),GUNDARK(),0,-0.16,-0.18)); // 弹匣
  g.add(mesh(new THREE.BoxGeometry(0.07,0.16,0.1),GUNDARK(),0,-0.12,-0.04)); // 握把
  g.add(mesh(new THREE.CylinderGeometry(0.03,0.03,0.28,8),mat,0,0.02,-0.6,Math.PI/2));
  addHands(g,-0.42); attachMuzzle(g,-0.74); return g; }

function buildAR(){ const g=new THREE.Group(), mat=GUNMAT();
  g.add(mesh(new THREE.BoxGeometry(0.12,0.16,0.7),mat,0,0,-0.35));
  g.add(mesh(new THREE.BoxGeometry(0.08,0.22,0.12),GUNDARK(),0,-0.16,-0.25)); // 弹匣
  g.add(mesh(new THREE.BoxGeometry(0.07,0.16,0.1),GUNDARK(),0,-0.13,-0.02)); // 握把
  g.add(mesh(new THREE.BoxGeometry(0.1,0.13,0.26),mat,0,0,0.06)); // 枪托
  g.add(mesh(new THREE.CylinderGeometry(0.035,0.035,0.5,8),mat,0,0.02,-0.7,Math.PI/2));
  g.add(mesh(new THREE.BoxGeometry(0.04,0.06,0.04),GUNDARK(),0,0.12,-0.32)); // 准星/瞄具
  addHands(g,-0.5); attachMuzzle(g,-0.98); return g; }

function buildShotgun(){ const g=new THREE.Group(), mat=GUNMAT();
  g.add(mesh(new THREE.BoxGeometry(0.13,0.16,0.6),mat,0,0,-0.3));
  g.add(mesh(new THREE.BoxGeometry(0.1,0.13,0.26),mat,0,0,0.08)); // 枪托
  g.add(mesh(new THREE.CylinderGeometry(0.045,0.045,0.62,8),mat,0,0.04,-0.66,Math.PI/2)); // 粗枪管
  g.add(mesh(new THREE.CylinderGeometry(0.035,0.035,0.5,8),GUNDARK(),0,-0.04,-0.6,Math.PI/2)); // 下方弹仓管
  addHands(g,-0.5); attachMuzzle(g,-0.98); return g; }

function buildSniper(){ const g=new THREE.Group(), mat=GUNMAT();
  g.add(mesh(new THREE.BoxGeometry(0.11,0.15,0.9),mat,0,0,-0.45));
  g.add(mesh(new THREE.BoxGeometry(0.1,0.13,0.34),mat,0,0,0.12)); // 长枪托
  g.add(mesh(new THREE.BoxGeometry(0.07,0.16,0.1),GUNDARK(),0,-0.13,-0.04)); // 握把
  g.add(mesh(new THREE.CylinderGeometry(0.03,0.03,0.7,8),mat,0,0.02,-1.0,Math.PI/2)); // 长枪管
  // 瞄准镜
  g.add(mesh(new THREE.CylinderGeometry(0.05,0.05,0.34,12),GUNDARK(),0,0.16,-0.3,Math.PI/2));
  g.add(mesh(new THREE.CylinderGeometry(0.025,0.025,0.06,10),M(0x224422,0.3),0,0.16,-0.48,Math.PI/2)); // 镜片
  addHands(g,-0.62); attachMuzzle(g,-1.32); return g; }

function buildKnifeView(){ const g=new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.035,0.02,0.46),M(0xcfd8dc,0.25,0.85),0,0,-0.32));
  const tip=mesh(new THREE.ConeGeometry(0.025,0.12,4),M(0xeceff1,0.25,0.85),0,0,-0.6,-Math.PI/2); g.add(tip);
  g.add(mesh(new THREE.BoxGeometry(0.05,0.05,0.16),M(0x2b2b2b,0.7),0,0,-0.02));
  return g; }

// 小工具：建网格并摆位
function mesh(geo,mat,x,y,z,rotX){ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z);
  if(rotX!==undefined) m.rotation.x=rotX; return m; }

export function buildGun(){
  G.gunGroups={};
  const builders={ pistol:buildPistol, smg:buildSMG, ar:buildAR, shotgun:buildShotgun, sniper:buildSniper };
  for(const key in builders){
    const grp=builders[key]();
    grp.position.copy(GUN_BASE); grp.visible=false;
    G.camera.add(grp); G.gunGroups[key]=grp;
  }
  // 匕首视图
  G.knifeGroup=buildKnifeView();
  G.knifeGroup.position.set(0.26,-0.24,-0.42); G.knifeGroup.visible=false;
  G.camera.add(G.knifeGroup);
  updateViewmodel();
}

// 当前武器对应的枪模 key（匕首→null）
function curGunKey(){
  const w=P.weapons[P.cur]; if(!w||w.melee) return null;
  return G.gunGroups[P.cur] ? P.cur : 'ar'; // 未单独建模的回退到步枪外形
}

export function updateViewmodel(){
  const melee=P.weapons[P.cur] && P.weapons[P.cur].melee;
  const key=curGunKey();
  for(const k in G.gunGroups){
    const show = G.isFirstPerson && !melee && k===key;
    G.gunGroups[k].visible=show;
    if(show){
      G.gunGroups[k].position.copy(GUN_BASE);
      G.activeGun=G.gunGroups[k];
      G.muzzleFlash=G.gunGroups[k].userData.muzzleFlash;
      G.muzzleLight=G.gunGroups[k].userData.muzzleLight;
    }
  }
  if(melee){ G.activeGun=null; }
  if(G.knifeGroup) G.knifeGroup.visible = G.isFirstPerson && !!melee;
}

export const GUN_REST=GUN_BASE;
