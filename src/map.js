/* =========================================================
   地图：贴图 / 地面 / 墙体 / 区域 / 昼夜
   ========================================================= */
import * as THREE from 'three';
import { G, walls, wallMeshes } from './state.js';
import { WALL_HEIGHT, WALL_THICKNESS } from './constants.js';

/* ---------- 外部 PBR 材质包加载（Polyhaven CC0，CORS 开放） ----------
   素材来自 polyhaven.com（CC0）。dl.polyhaven.org 开放跨域，可被 TextureLoader
   直接加载；加载失败时自动保留程序化贴图，离线也能玩。 */
const texLoader=new THREE.TextureLoader();
const PH='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/';
export function applyPBR(mat,id,repX,repY){
  const base=`${PH}${id}/${id}_`;
  const cfg=t=>{ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repX,repY); t.anisotropy=4; };
  texLoader.load(base+'diff_1k.jpg', t=>{ cfg(t); t.colorSpace=THREE.SRGBColorSpace;
    mat.map=t; mat.needsUpdate=true; }, undefined, ()=>{});
  texLoader.load(base+'nor_gl_1k.jpg', t=>{ cfg(t); mat.normalMap=t; mat.needsUpdate=true; }, undefined, ()=>{});
  texLoader.load(base+'rough_1k.jpg', t=>{ cfg(t); mat.roughnessMap=t; mat.roughness=1; mat.needsUpdate=true; }, undefined, ()=>{});
}

// 区域定义（用于底色 + 小地图）
export const areas=[
  { x:0,z:60,w:65,h:70, color:0xd4edda, name:'安全C区' },
  { x:130,z:90,w:130,h:110, color:0xe8d5f5, name:'极危F区' },
];

export function buildMapWalls(){
  const w=[]; const MW=260, MH=200;
  const P_=(x1,z1,x2,z2)=>w.push({x1,z1,x2,z2});
  // 外墙（带门缺口）
  P_(0,0,80,0);P_(90,0,140,0);P_(150,0,200,0);P_(210,0,MW,0);
  P_(0,MH,60,MH);P_(70,MH,120,MH);P_(130,MH,MW,MH);
  P_(0,0,0,55);P_(0,65,0,130);P_(0,140,0,MH);
  P_(MW,0,MW,60);P_(MW,70,MW,140);P_(MW,150,MW,MH);
  // B1
  P_(10,10,55,10);P_(10,10,10,50);P_(55,10,55,35);P_(55,42,55,50);P_(10,50,40,50);P_(47,50,55,50);
  P_(30,10,30,35);P_(10,30,25,30);
  // 仓库
  P_(70,15,120,15);P_(70,15,70,50);P_(120,15,120,50);P_(70,50,90,50);P_(97,50,120,50);
  P_(95,15,95,40);P_(80,33,90,33);
  // D1 Boss楼
  P_(95,55,140,55);P_(95,55,95,95);P_(140,55,140,70);P_(140,77,140,95);P_(95,95,115,95);P_(122,95,140,95);
  P_(115,55,115,80);P_(105,75,115,75);
  // D2医院
  P_(150,55,195,55);P_(150,55,150,95);P_(195,55,195,95);P_(150,95,170,95);P_(177,95,195,95);
  P_(170,55,170,80);P_(150,75,165,75);P_(180,70,195,70);
  // E1检查站
  P_(200,55,245,55);P_(200,55,200,95);P_(245,55,245,95);P_(200,95,220,95);P_(227,95,245,95);
  P_(220,65,220,90);P_(210,75,220,75);
  // C2安全屋
  P_(20,100,55,100);P_(20,100,20,130);P_(55,100,55,115);P_(55,122,55,130);P_(20,130,55,130);
  // 左下建筑
  P_(10,85,40,85);P_(10,85,10,98);P_(40,85,40,98);P_(10,98,25,98);P_(32,98,40,98);P_(25,85,25,95);
  // F1港口
  P_(150,120,210,120);P_(150,120,150,165);P_(210,120,210,165);P_(150,165,175,165);P_(182,165,210,165);
  P_(180,120,180,150);P_(160,142,175,142);P_(190,135,210,135);
  // F2 Boss屋
  P_(218,120,250,120);P_(218,120,218,160);P_(250,120,250,160);P_(218,160,235,160);P_(242,160,250,160);
  // 走廊
  P_(55,55,95,55);P_(55,65,80,65);P_(60,50,60,85);P_(68,50,68,85);
  P_(65,100,65,145);P_(90,100,90,145);P_(65,145,90,145);
  P_(140,95,140,120);P_(148,95,148,120);
  // 下部建筑
  P_(15,140,55,140);P_(15,140,15,175);P_(55,140,55,175);P_(15,175,35,175);P_(42,175,55,175);P_(35,150,35,170);
  P_(95,140,130,140);P_(95,140,95,170);P_(130,140,130,170);P_(95,170,110,170);P_(117,170,130,170);
  // 散落掩体
  P_(75,75,85,75);P_(80,110,80,120);P_(110,105,125,105);P_(160,105,160,115);P_(195,100,210,100);P_(230,100,230,115);
  return w;
}

export function applyTimeOfDay(sun,amb,hemi){
  const scene=G.scene;
  const r=Math.random();
  G.timeOfDay = r<0.5?'day':(r<0.8?'dusk':'night');
  if(G.timeOfDay==='day'){
    scene.background=new THREE.Color(0x9bb0c4); scene.fog=new THREE.Fog(0x9bb0c4,90,260);
    sun.color.set(0xfff2dc); sun.intensity=0.95; amb.intensity=0.55; hemi.intensity=0.5;
  } else if(G.timeOfDay==='dusk'){
    scene.background=new THREE.Color(0xc07a45); scene.fog=new THREE.Fog(0xc07a45,70,210);
    sun.color.set(0xff9d5c); sun.intensity=0.7; sun.position.set(40,30,-130);
    amb.color.set(0xffd9b0); amb.intensity=0.42; hemi.intensity=0.4;
  } else {
    scene.background=new THREE.Color(0x101826); scene.fog=new THREE.Fog(0x101826,35,140);
    sun.color.set(0x7088b4); sun.intensity=0.28; amb.color.set(0x4a5a7a); amb.intensity=0.28; hemi.intensity=0.28;
  }
}

function makeGroundTexture(){
  const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d');
  x.fillStyle='#b9b5a4'; x.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){ const v=190+Math.floor(Math.random()*40);
    x.fillStyle=`rgba(${v-30},${v-30},${v-40},.5)`;
    x.fillRect(Math.random()*256,Math.random()*256,2,2); }
  x.strokeStyle='rgba(120,120,110,.25)';
  for(let i=0;i<=256;i+=32){ x.beginPath();x.moveTo(i,0);x.lineTo(i,256);x.stroke();
    x.beginPath();x.moveTo(0,i);x.lineTo(256,i);x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(40,32);
  return t;
}
export function createGround(){
  const tex=makeGroundTexture();
  const mat=new THREE.MeshStandardMaterial({map:tex,roughness:1});
  const g=new THREE.Mesh(new THREE.PlaneGeometry(320,260),mat);
  g.rotation.x=-Math.PI/2; g.position.set(130,0,100); g.receiveShadow=true;
  G.scene.add(g);
  // 外部 PBR 材质包（加载成功覆盖程序化贴图，失败回退）
  applyPBR(mat,'asphalt_02',80,65);
}

export function createAreas(){
  areas.forEach(a=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(a.w,a.h),
      new THREE.MeshStandardMaterial({color:a.color,transparent:true,opacity:0.5,roughness:1}));
    m.rotation.x=-Math.PI/2; m.position.set(a.x+a.w/2,0.02,a.z+a.h/2); m.receiveShadow=true;
    G.scene.add(m);
  });
}

function makeWallTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d');
  x.fillStyle='#6b6b6b'; x.fillRect(0,0,128,128);
  x.fillStyle='#5e5e5e'; for(let i=0;i<128;i+=16){ x.fillRect(0,i,128,8); }
  x.strokeStyle='#4a4a4a'; x.lineWidth=2;
  for(let i=0;i<128;i+=16){ x.beginPath();x.moveTo(0,i);x.lineTo(128,i);x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
}
export function createWalls(){
  const tex=makeWallTexture();
  const mat=new THREE.MeshStandardMaterial({map:tex,roughness:0.85,metalness:0.05});
  applyPBR(mat,'brick_wall_006',1,1); // 共享材质，按几何 UV 平铺
  const T=3; // 砖墙平铺尺度（米）
  buildMapWalls().forEach(def=>{
    const dx=def.x2-def.x1, dz=def.z2-def.z1, len=Math.hypot(dx,dz);
    if(len<0.1) return;
    const cx=(def.x1+def.x2)/2, cz=(def.z1+def.z2)/2, ang=Math.atan2(dz,dx);
    const geo=new THREE.BoxGeometry(len,WALL_HEIGHT,WALL_THICKNESS);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i, uv.getX(i)*len/T, uv.getY(i)*WALL_HEIGHT/T);
    uv.needsUpdate=true;
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(cx,WALL_HEIGHT/2,cz); mesh.rotation.y=-ang;
    mesh.castShadow=mesh.receiveShadow=true;
    G.scene.add(mesh); wallMeshes.push(mesh);
    // AABB
    const hl=len/2, ca=Math.cos(ang), sa=Math.sin(ang), ht=WALL_THICKNESS/2;
    const cs=[[ca*hl-sa*ht,sa*hl+ca*ht],[ca*hl+sa*ht,sa*hl-ca*ht],
              [-ca*hl-sa*ht,-sa*hl+ca*ht],[-ca*hl+sa*ht,-sa*hl-ca*ht]];
    const xs=cs.map(c=>cx+c[0]), zs=cs.map(c=>cz+c[1]);
    walls.push({minX:Math.min(...xs)-.01,maxX:Math.max(...xs)+.01,
                minZ:Math.min(...zs)-.01,maxZ:Math.max(...zs)+.01});
  });
}
