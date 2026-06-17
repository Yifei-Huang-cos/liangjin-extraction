/* =========================================================
   环境道具（程序化 3D 素材）—— 需求3：充实地图、减少空旷
   想接入真实素材包（CC0）：Kenney.nl / Quaternius / Poly.pizza，
   用 GLTFLoader 加载 .glb 即可；这里用程序化几何保证离线可玩。
   ========================================================= */
import * as THREE from 'three';
import { G, walls } from './state.js';

const mat_=(c,r=0.8,m=0.1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});

function addProp(g,x,z,solidHalf,rotY){
  g.position.x=x; g.position.z=z;
  if(rotY) g.rotation.y=rotY;
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
  G.scene.add(g);
  if(solidHalf) walls.push({minX:x-solidHalf,maxX:x+solidHalf,minZ:z-solidHalf,maxZ:z+solidHalf});
}

/* ---------- 原有道具 ---------- */
function makeBarrel(){ const g=new THREE.Group();
  const c=[0xb71c1c,0x1565c0,0x6d4c41,0x2e7d32][Math.floor(Math.random()*4)];
  const b=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.36,1.0,14),mat_(c,0.6,0.3)); b.position.y=0.5; g.add(b);
  const r=new THREE.Mesh(new THREE.TorusGeometry(0.36,0.04,6,14),mat_(0x222222,0.5,0.4));
  r.rotation.x=Math.PI/2; r.position.y=0.7; g.add(r); return g; }
function makeCrate(s){ const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.BoxGeometry(s,s,s),mat_(0x9c7a4d,0.9)); b.position.y=s/2; g.add(b);
  const e=new THREE.Mesh(new THREE.BoxGeometry(s*1.02,s*1.02,s*1.02),
    new THREE.MeshBasicMaterial({color:0x5d4427,wireframe:true})); e.position.y=s/2; g.add(e); return g; }
function makeBarrier(){ const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.BoxGeometry(2.6,1.0,0.7),mat_(0x9e9e9e,0.95)); b.position.y=0.5; g.add(b);
  const t=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.2,0.3),mat_(0xb0b0b0,0.95)); t.position.y=1.0; g.add(t); return g; }
function makeSandbags(){ const g=new THREE.Group();
  for(let r=0;r<2;r++) for(let i=0;i<4;i++){
    const s=new THREE.Mesh(new THREE.SphereGeometry(0.32,8,6),mat_(0x8d8155,1));
    s.scale.set(1,0.6,0.8); s.position.set(-0.6+i*0.4+(r?0.2:0),0.2+r*0.34,0); g.add(s); } return g; }
function makeCar(){ const g=new THREE.Group();
  const c=[0x37474f,0x6d4c41,0x546e7a,0x4e342e][Math.floor(Math.random()*4)];
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.7,4.2),mat_(c,0.4,0.5)); body.position.y=0.7; g.add(body);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.7,2.0),mat_(c,0.3,0.5)); cab.position.set(0,1.25,-0.2); g.add(cab);
  [[1,1.6],[1,-1.6],[-1,1.6],[-1,-1.6]].forEach(([sx,sz])=>{
    const w=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.4,0.3,12),mat_(0x111111,0.8));
    w.rotation.z=Math.PI/2; w.position.set(sx*1.0,0.4,sz); g.add(w); }); return g; }
function makeShelf(){ const g=new THREE.Group();
  const f=mat_(0x546e7a,0.6,0.4);
  [0.2,1.2,2.2].forEach(y=>{ const s=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.1,0.6),f); s.position.set(0,y,0); g.add(s); });
  [[-0.85,0.3],[0.85,0.3],[-0.85,-0.3],[0.85,-0.3]].forEach(([sx,sz])=>{
    const p=new THREE.Mesh(new THREE.BoxGeometry(0.1,2.3,0.1),f); p.position.set(sx,1.15,sz); g.add(p); });
  for(let i=0;i<3;i++){ const b=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.4,0.4),mat_(0x9c7a4d,0.9));
    b.position.set(-0.6+i*0.6,1.45+(i%2),0); g.add(b); } return g; }
function makeLamp(){ const g=new THREE.Group();
  const p=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.1,5,8),mat_(0x37474f,0.5,0.6)); p.position.y=2.5; g.add(p);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.08,1.2),mat_(0x37474f)); arm.position.set(0,5,0.5); g.add(arm);
  const h=new THREE.Mesh(new THREE.SphereGeometry(0.25,10,10),
    new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffe07a,emissiveIntensity:0.9}));
  h.position.set(0,4.9,1.0); g.add(h); return g; }
function makeTree(){ const g=new THREE.Group();
  const t=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.32,2.4,8),mat_(0x5d4037,0.95)); t.position.y=1.2; g.add(t);
  for(let i=0;i<3;i++){ const f=new THREE.Mesh(new THREE.SphereGeometry(1.1-i*0.2,10,8),mat_(0x2e7d32,1));
    f.position.y=2.6+i*0.7; g.add(f); } return g; }
function makeBush(){ const g=new THREE.Group();
  const f=new THREE.Mesh(new THREE.SphereGeometry(0.7,10,8),mat_(0x388e3c,1)); f.scale.y=0.7; f.position.y=0.5; g.add(f); return g; }

/* ---------- 新增道具（需求3） ---------- */
// 集装箱（大件掩体）
function makeContainer(){ const g=new THREE.Group();
  const c=[0xb0552e,0x2f6b8a,0x4a7c3f,0x8a7a2f][Math.floor(Math.random()*4)];
  const body=new THREE.Mesh(new THREE.BoxGeometry(6.0,2.6,2.4),mat_(c,0.85,0.15)); body.position.y=1.3; g.add(body);
  // 波纹（竖向条）
  for(let i=-2;i<=2;i++){ const rib=new THREE.Mesh(new THREE.BoxGeometry(0.1,2.6,2.46),mat_(c,0.6,0.2));
    rib.position.set(i*1.1,1.3,0); g.add(rib); }
  const door=new THREE.Mesh(new THREE.BoxGeometry(0.08,2.3,2.2),mat_(0x2a2a2a,0.8)); door.position.set(3.04,1.25,0); g.add(door);
  return g; }
// 瞭望塔（可登高掩体）
function makeTower(){ const g=new THREE.Group(); const f=mat_(0x4e463a,0.9);
  [[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]].forEach(([sx,sz])=>{
    const leg=new THREE.Mesh(new THREE.BoxGeometry(0.22,4.0,0.22),f); leg.position.set(sx,2.0,sz); g.add(leg); });
  const deck=new THREE.Mesh(new THREE.BoxGeometry(3.4,0.2,3.4),f); deck.position.y=4.0; g.add(deck);
  // 护栏
  [[-1.6,0,0.1,3.4],[1.6,0,0.1,3.4],[0,-1.6,3.4,0.1],[0,1.6,3.4,0.1]].forEach(([x,z,w,d])=>{
    const r=new THREE.Mesh(new THREE.BoxGeometry(w,0.7,d),f); r.position.set(x,4.45,z); g.add(r); });
  const roof=new THREE.Mesh(new THREE.ConeGeometry(2.6,1.2,4),mat_(0x6d4c41,0.9)); roof.position.y=5.3; roof.rotation.y=Math.PI/4; g.add(roof);
  return g; }
// 铁丝网围栏
function makeFence(){ const g=new THREE.Group(); const f=mat_(0x6b6b6b,0.7,0.5);
  [-1.9,0,1.9].forEach(x=>{ const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.0,6),f); p.position.set(x,1.0,0); g.add(p); });
  const net=new THREE.Mesh(new THREE.PlaneGeometry(4.0,1.7),
    new THREE.MeshBasicMaterial({color:0x9aa0a6,wireframe:true,transparent:true,opacity:0.5}));
  net.position.set(0,1.05,0); g.add(net); return g; }
// 垃圾箱
function makeDumpster(){ const g=new THREE.Group(); const c=[0x2e6b3a,0x6b2e2e,0x2e4a6b][Math.floor(Math.random()*3)];
  const b=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.1,1.0),mat_(c,0.8)); b.position.y=0.6; g.add(b);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(1.85,0.12,1.05),mat_(0x222222,0.7)); lid.position.y=1.2; g.add(lid); return g; }
// 帐篷
function makeTent(){ const g=new THREE.Group(); const c=[0x5b6b3a,0x6b5b3a,0x3a4a5b][Math.floor(Math.random()*3)];
  const roof=new THREE.Mesh(new THREE.ConeGeometry(2.0,1.8,4),mat_(c,0.95)); roof.position.y=1.4; roof.rotation.y=Math.PI/4; g.add(roof);
  const base=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.5,2.4),mat_(c,0.95)); base.position.y=0.25; g.add(base); return g; }
// 托盘货堆
function makePallet(){ const g=new THREE.Group();
  const pal=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.16,1.2),mat_(0x8a6a44,0.95)); pal.position.y=0.08; g.add(pal);
  const n=2+Math.floor(Math.random()*3);
  for(let i=0;i<n;i++){ const s=0.5+Math.random()*0.2;
    const b=new THREE.Mesh(new THREE.BoxGeometry(s,s,s),mat_([0x9c7a4d,0x7a8a5a,0x8a8a8a][i%3],0.9));
    b.position.set((Math.random()-0.5)*0.6,0.16+s/2+(i>1?s:0),(Math.random()-0.5)*0.5); g.add(b); } return g; }
// 发电机
function makeGenerator(){ const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.9,0.9),mat_(0xb6a12e,0.6,0.3)); b.position.y=0.45; g.add(b);
  const ex=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.6,8),mat_(0x333333,0.5,0.5)); ex.position.set(0.5,1.1,0); g.add(ex);
  return g; }
// 油罐（大圆柱）
function makeOilTank(){ const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,3.0,18),mat_(0xd8d2c4,0.5,0.4)); b.position.y=1.5; g.add(b);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.4,0.4,10),mat_(0x9a9488,0.5,0.4)); cap.position.y=3.1; g.add(cap);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.6,0.06,6,20),mat_(0x8a857a,0.5,0.4)); ring.rotation.x=Math.PI/2; ring.position.y=2.2; g.add(ring);
  return g; }
// 断墙残骸
function makeRubble(){ const g=new THREE.Group(); const c=0x7d756a;
  const w=new THREE.Mesh(new THREE.BoxGeometry(2.6,1.4,0.5),mat_(c,0.95)); w.position.y=0.7; w.rotation.z=0.06; g.add(w);
  for(let i=0;i<5;i++){ const s=0.2+Math.random()*0.4;
    const r=new THREE.Mesh(new THREE.BoxGeometry(s,s,s),mat_(0x6d6359,1));
    r.position.set((Math.random()-0.5)*2.4,s/2,(Math.random()-0.5)*1.2); r.rotation.y=Math.random(); g.add(r); } return g; }
// 广告牌（装饰，不阻挡）
function makeBillboard(){ const g=new THREE.Group(); const f=mat_(0x37474f,0.7,0.3);
  [-1.4,1.4].forEach(x=>{ const p=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,5,8),f); p.position.set(x,2.5,0); g.add(p); });
  const c=[0xc62828,0x1565c0,0xf9a825,0x6a1b9a][Math.floor(Math.random()*4)];
  const panel=new THREE.Mesh(new THREE.BoxGeometry(4.2,2.0,0.15),
    new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0.25,roughness:0.6}));
  panel.position.y=4.4; g.add(panel); return g; }
// 摊位
function makeStall(){ const g=new THREE.Group(); const f=mat_(0x6d4c41,0.9);
  const top=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.1,1.6),f); top.position.y=1.0; g.add(top);
  [[-1.1,-0.6],[1.1,-0.6],[-1.1,0.6],[1.1,0.6]].forEach(([x,z])=>{
    const p=new THREE.Mesh(new THREE.BoxGeometry(0.1,1.0,0.1),f); p.position.set(x,0.5,z); g.add(p); });
  const c=[0xc62828,0x2e7d32,0x1565c0][Math.floor(Math.random()*3)];
  const awn=new THREE.Mesh(new THREE.BoxGeometry(2.8,0.08,1.8),mat_(c,0.95)); awn.position.y=1.7; awn.rotation.x=0.12; g.add(awn);
  return g; }
// 室内家具
function makeTable(){ const g=new THREE.Group(); const f=mat_(0x7a5a3a,0.9);
  const top=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.1,0.8),f); top.position.y=0.75; g.add(top);
  [[-0.6,-0.3],[0.6,-0.3],[-0.6,0.3],[0.6,0.3]].forEach(([x,z])=>{
    const l=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.75,0.1),f); l.position.set(x,0.37,z); g.add(l); }); return g; }
function makeLocker(){ const g=new THREE.Group(); const f=mat_(0x55606b,0.6,0.4);
  const b=new THREE.Mesh(new THREE.BoxGeometry(0.9,1.8,0.5),f); b.position.y=0.9; g.add(b);
  const line=new THREE.Mesh(new THREE.BoxGeometry(0.02,1.7,0.02),mat_(0x2a2f34)); line.position.set(0,0.9,0.26); g.add(line); return g; }
function makeBed(){ const g=new THREE.Group();
  const frame=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.3,2.0),mat_(0x9aa0a6,0.6,0.3)); frame.position.y=0.3; g.add(frame);
  const mat=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.18,1.9),mat_(0xcfd8dc,0.9)); mat.position.y=0.5; g.add(mat);
  const pil=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.12,0.45),mat_(0xeceff1,0.95)); pil.position.set(0,0.62,-0.7); g.add(pil); return g; }

// 远景剪影建筑（不参与碰撞，纯减空旷）
function addSkyline(){
  const ring=[]; const cx=130, cz=100;
  for(let i=0;i<46;i++){
    const a=(i/46)*Math.PI*2; const dist=175+Math.random()*70;
    const x=cx+Math.cos(a)*dist, z=cz+Math.sin(a)*dist;
    const w=8+Math.random()*16, h=12+Math.random()*40, d=8+Math.random()*16;
    const shade=0x202833+Math.floor(Math.random()*0x10)*0x010101;
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
      new THREE.MeshStandardMaterial({color:shade,roughness:1,fog:true}));
    b.position.set(x,h/2,z); ring.push(b);
  }
  ring.forEach(b=>G.scene.add(b));
}
// 地面装饰（碎石/路面标线，不阻挡）
function addGroundDecals(){
  const debrisMat=mat_(0x6d6359,1);
  for(let i=0;i<70;i++){ const s=0.15+Math.random()*0.5;
    const r=new THREE.Mesh(new THREE.BoxGeometry(s,s*0.4,s),debrisMat);
    r.position.set(8+Math.random()*244,s*0.2,8+Math.random()*184); r.rotation.y=Math.random()*3; r.receiveShadow=true; G.scene.add(r); }
  // 路面标线
  const lineMat=new THREE.MeshStandardMaterial({color:0xcfc9b0,roughness:1,transparent:true,opacity:0.5});
  for(let i=0;i<14;i++){ const l=new THREE.Mesh(new THREE.PlaneGeometry(0.4,3),lineMat);
    l.rotation.x=-Math.PI/2; l.position.set(60,0.03,20+i*12); G.scene.add(l); }
}

export function populateProps(){
  // —— 原有布置 ——
  [[78,22],[88,40],[112,42],[160,128],[172,155],[205,128],[208,80],[232,82],[42,162],[105,150],[60,72],[125,108]]
    .forEach(([x,z])=>addProp(makeBarrel(),x,z,0.4));
  [[82,30,1.0],[84,30,0.8],[100,45,1.0],[176,130,1.0],[165,150,0.9],[200,158,1.0],[225,128,1.0],
   [30,150,0.9],[110,158,1.0],[48,28,0.9],[215,78,1.0],[185,138,0.9],[35,112,0.9]]
    .forEach(([x,z,s])=>addProp(makeCrate(s),x,z,s/2));
  [[83,55],[112,118],[145,108],[210,98],[60,90],[128,60],[175,118],[230,118],[88,118]]
    .forEach(([x,z])=>addProp(makeBarrier(),x,z,1.4));
  [[118,90],[110,72],[235,150],[228,132],[170,90],[222,90]]
    .forEach(([x,z])=>addProp(makeSandbags(),x,z,0.9));
  [[188,158],[160,132],[225,90],[210,185],[40,188]]
    .forEach(([x,z])=>addProp(makeCar(),x,z,2.2));
  [[78,25],[112,25],[158,68],[188,65],[225,128],[238,148]]
    .forEach(([x,z])=>addProp(makeShelf(),x,z,1.0));
  [[64,40],[82,95],[130,40],[175,110],[215,110],[40,135],[110,130]]
    .forEach(([x,z])=>addProp(makeLamp(),x,z,0.2));
  [[8,66],[58,66],[10,122],[58,124],[34,62]].forEach(([x,z])=>addProp(makeTree(),x,z,0.4));
  [[15,72],[48,70],[20,118],[50,116],[34,128],[44,100]].forEach(([x,z])=>addProp(makeBush(),x,z));

  // —— 需求3：新增内容，按区域加密 ——
  // 集装箱堆（港口 F1 / 检查站 E1 / 仓库外）
  [[158,112,0],[200,112,0],[164,150,Math.PI/2],[235,108,0],[120,48,0],[60,30,Math.PI/2]]
    .forEach(([x,z,r])=>addProp(makeContainer(),x,z,3.0,r));
  // 瞭望塔（开阔区/据点外围）
  [[100,110],[200,40],[40,160],[150,40]].forEach(([x,z])=>addProp(makeTower(),x,z,1.7));
  // 油罐（港口/检查站工业感）
  [[195,150],[205,160],[238,100]].forEach(([x,z])=>addProp(makeOilTank(),x,z,1.6));
  // 发电机
  [[152,128],[228,142],[72,40],[108,118]].forEach(([x,z])=>addProp(makeGenerator(),x,z,0.7));
  // 垃圾箱
  [[58,45],[126,52],[178,62],[42,108],[206,82],[150,150]].forEach(([x,z])=>addProp(makeDumpster(),x,z,0.9));
  // 帐篷（散布营地）
  [[46,150],[120,150],[212,175],[34,180]].forEach(([x,z])=>addProp(makeTent(),x,z,1.2));
  // 托盘货堆（仓库/港口）
  [[76,40],[114,38],[160,140],[198,140],[222,135],[88,28],[230,150]].forEach(([x,z])=>addProp(makePallet(),x,z,0.7));
  // 断墙残骸（极危F区废墟感）
  [[140,130],[175,160],[205,118],[96,100],[125,118]].forEach(([x,z])=>addProp(makeRubble(),x,z,1.3,Math.random()*3));
  // 摊位（市场/安全C区）
  [[30,90],[44,92],[110,52]].forEach(([x,z])=>addProp(makeStall(),x,z,1.3));
  // 广告牌（装饰，不阻挡）
  [[70,8],[160,8],[10,100],[250,100]].forEach(([x,z])=>addProp(makeBillboard(),x,z,0,Math.random()<.5?0:Math.PI/2));
  // 额外路灯/绿化
  [[150,30],[100,30],[180,160],[230,170],[20,160],[200,80]].forEach(([x,z])=>addProp(makeLamp(),x,z,0.2));
  [[12,80],[52,80],[24,110],[40,118],[8,110],[60,108]].forEach(([x,z])=>addProp(makeBush(),x,z));
  [[64,90],[14,128],[54,130]].forEach(([x,z])=>addProp(makeTree(),x,z,0.4));

  // —— 室内家具 ——
  [[78,30],[110,42],[160,70],[188,70],[105,80],[228,135]].forEach(([x,z])=>addProp(makeTable(),x,z,0.7));
  [[72,20],[118,20],[152,90],[192,90],[100,90],[244,90]].forEach(([x,z])=>addProp(makeLocker(),x,z,0.45));
  [[156,62],[190,62],[164,88],[184,88]].forEach(([x,z])=>addProp(makeBed(),x,z,0.9)); // D2医院病床

  // —— 远景剪影 + 地面装饰（纯减空旷，不阻挡） ——
  addSkyline();
  addGroundDecals();
}
