/* =========================================================
   标记：物资点 / 撤离点
   ========================================================= */
import * as THREE from 'three';
import { G, lootBoxes, extractZones } from './state.js';
import { RARITY } from './constants.js';

export function createMarkers(){
  // 物资点（按截图颜色映射稀有度）
  const loot=[
    [115,25,'common'],[75,75,'common'],[85,75,'common'],
    [30,70,'rare'],[35,107,'rare'],[170,100,'rare'],[185,145,'rare'],
    [30,155,'uncommon'],[100,155,'uncommon'],
    [50,30,'common'],[222,75,'uncommon'],[180,140,'rare'],[112,160,'common'],
  ];
  loot.forEach(([x,z,r])=>createLootBox(x,z,r));

  // 撤离点：绿「出」(免费6s) / 红「撤」(限定10s)
  const exits=[[0,60,'free'],[0,135,'free'],[260,65,'free'],[240,190,'free'],
               [0,40,'timed'],[260,40,'timed'],[30,195,'timed'],[220,195,'timed']];
  exits.forEach(([x,z,t])=>createExtract(x,z,t));
}

export function createLootBox(x,z,rarityKey){
  const r=RARITY[rarityKey];
  const g=new THREE.Group();
  const box=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.1,1.0),
    new THREE.MeshStandardMaterial({color:0x5a4636,roughness:0.8}));
  box.position.y=0.55; box.castShadow=true; g.add(box);
  // 发光边框
  const edge=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.2,1.1),
    new THREE.MeshBasicMaterial({color:r.color,wireframe:true}));
  edge.position.y=0.55; g.add(edge);
  // 顶部光柱
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,6,8),
    new THREE.MeshBasicMaterial({color:r.color,transparent:true,opacity:0.35}));
  beam.position.y=3.3; g.add(beam);
  g.position.set(x,0,z); G.scene.add(g);
  lootBoxes.push({group:g,beam,x,z,rarity:rarityKey,looted:false});
}

export function createExtract(x,z,type){
  const color=type==='free'?0x4caf50:0xff5722;
  const g=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(3,0.25,8,32),
    new THREE.MeshBasicMaterial({color}));
  ring.rotation.x=-Math.PI/2; ring.position.y=0.1; g.add(ring);
  const pad=new THREE.Mesh(new THREE.CircleGeometry(3,32),
    new THREE.MeshStandardMaterial({color,transparent:true,opacity:0.25}));
  pad.rotation.x=-Math.PI/2; pad.position.y=0.05; g.add(pad);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,8,8),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.3}));
  beam.position.y=4; g.add(beam);
  // 夹到地图范围内（菱形位置可能在边界外）
  const cx=Math.max(4,Math.min(256,x)), cz=Math.max(4,Math.min(196,z));
  g.position.set(cx,0,cz); G.scene.add(g);
  extractZones.push({group:g,ring,x:cx,z:cz,type,time:type==='free'?6:10});
}
