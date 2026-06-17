/* =========================================================
   主入口：初始化 / 主循环 / 输入 / 启动状态机（大厅 ↔ 战局）
   ========================================================= */
import * as THREE from 'three';
import { G, P, keys, tracers, particles, collide } from './state.js';
import { PLAYER_HEIGHT, MOVE_SPEED, RUN_SPEED, BASE_FOV, WEAPONS, ARMORS } from './constants.js';
import { createGround, createAreas, createWalls, applyTimeOfDay } from './map.js';
import { createMarkers } from './markers.js';
import { populateProps } from './props.js';
import { spawnEnemies, updateEnemies } from './enemies.js';
import { createPlayer, buildGun, updateViewmodel, GUN_REST } from './models.js';
import { setupMinimap, buildCrosshair, drawMinimap, updateWeaponHud, updateVitals, updateCarry, updateGearTxt } from './hud.js';
import { buildTasks, renderTasks } from './tasks.js';
import { tryShoot, reload, switchWeapon, heal, throwGrenade, repairArmor, updateGrenades, isRunning, damagePlayer } from './combat.js';
import { updateInteract, toggleInv } from './loot.js';
import { initAudio } from './audio.js';
import { endRaid } from './raid.js';
import { applyLastResult, initSel, renderLobby, bindLobby, applyLoadout } from './lobby.js';

const $=id=>document.getElementById(id);

/* =========================================================
   初始化
   ========================================================= */
function init(){
  G.scene=new THREE.Scene();
  G.scene.background=new THREE.Color(0x9bb0c4);
  G.scene.fog=new THREE.Fog(0x9bb0c4,90,260);
  G.clock=new THREE.Clock();

  G.renderer=new THREE.WebGLRenderer({antialias:true});
  G.renderer.setSize(innerWidth,innerHeight);
  G.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  G.renderer.shadowMap.enabled=true;
  G.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  document.body.appendChild(G.renderer.domElement);

  G.camera=new THREE.PerspectiveCamera(78,innerWidth/innerHeight,0.05,600);
  G.camera.rotation.order='YXZ';
  G.scene.add(G.camera);

  const amb=new THREE.AmbientLight(0xffffff,0.55); G.scene.add(amb);
  const hemi=new THREE.HemisphereLight(0xbcd3ea,0x55503f,0.5); G.scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff2dc,0.95);
  sun.position.set(120,120,-40); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-160,right:160,top:160,bottom:-160,near:1,far:400});
  G.scene.add(sun);
  applyTimeOfDay(sun,amb,hemi); // 随机昼夜

  createGround();
  createAreas();
  createWalls();
  createMarkers();
  populateProps();
  spawnEnemies();
  createPlayer();
  buildGun();
  setupMinimap();
  buildCrosshair();
  buildTasks();

  addEventListener('resize',onResize);
  addEventListener('keydown',e=>{
    keys[e.code]=true;
    if(e.code==='KeyV') toggleView();
    if(e.code==='Tab'){ e.preventDefault(); toggleInv(); }
    if(e.code==='Digit1' && P.order[0]) switchWeapon(P.order[0]);
    if(e.code==='Digit2' && P.order[1]) switchWeapon(P.order[1]);
    if(e.code==='Digit3'){ const k=P.order.find(id=>P.weapons[id].melee); if(k) switchWeapon(k); }
    if(e.code==='KeyR') reload();
    if(e.code==='KeyH') heal();
    if(e.code==='KeyG') throwGrenade();
    if(e.code==='KeyB') repairArmor();
  });
  addEventListener('keyup',e=>keys[e.code]=false);
  addEventListener('mousemove',onMouseMove);
  addEventListener('contextmenu',e=>{ if(G.isLocked) e.preventDefault(); });
  addEventListener('mousedown',e=>{ if(e.button===0) G.mouseDown=true; if(e.button===2) G.aiming=true; });
  addEventListener('mouseup',  e=>{ if(e.button===0) G.mouseDown=false; if(e.button===2) G.aiming=false; });
  document.addEventListener('pointerlockchange',()=>{
    G.isLocked=document.pointerLockElement===G.renderer.domElement;
    if(!G.isLocked){ G.aiming=false; G.mouseDown=false; }
  });

  $('overlay').addEventListener('click',()=>{
    $('overlay').style.display='none';
    G.started=true;
    initAudio();
    G.renderer.domElement.requestPointerLock();
  });
  // 按 Esc 解锁后，点击画面重新进入
  G.renderer.domElement.addEventListener('click',()=>{
    if(G.started && !G.gameOver && !G.isLocked) G.renderer.domElement.requestPointerLock();
  });

  animate();
}

/* =========================================================
   视角 / 输入
   ========================================================= */
function toggleView(){ G.isFirstPerson=!G.isFirstPerson;
  $('crosshair').style.display=G.isFirstPerson?'block':'none';
  updateViewmodel(); }
function onMouseMove(e){ if(!G.isLocked) return;
  G.yaw-=e.movementX*0.0022; G.pitch-=e.movementY*0.0022;
  G.pitch=Math.max(-Math.PI/2+0.1,Math.min(Math.PI/2-0.1,G.pitch)); }
function onResize(){ G.camera.aspect=innerWidth/innerHeight; G.camera.updateProjectionMatrix();
  G.renderer.setSize(innerWidth,innerHeight); }

/* ---------- 警戒条 ---------- */
function updateAlert(dt){
  G.alertLevel=Math.max(0,G.alertLevel-dt*4);
  const tag=$('alertTag');
  if(G.alertLevel<25){ tag.textContent='平静'; tag.style.background='#2e7d32'; tag.style.color='#fff'; }
  else if(G.alertLevel<60){ tag.textContent='警戒'; tag.style.background='#f9a825'; tag.style.color='#000'; }
  else { tag.textContent='战斗'; tag.style.background='#c62828'; tag.style.color='#fff'; }
}

/* =========================================================
   主循环
   ========================================================= */
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(G.clock.getDelta(),0.05);

  if(G.isLocked && G.started && !G.gameOver){
    // 移动
    const speed=isRunning()?RUN_SPEED:MOVE_SPEED;
    let mx=0,mz=0;
    if(keys['KeyW']){ mx-=Math.sin(G.yaw); mz-=Math.cos(G.yaw); }
    if(keys['KeyS']){ mx+=Math.sin(G.yaw); mz+=Math.cos(G.yaw); }
    if(keys['KeyA']){ mx-=Math.cos(G.yaw); mz+=Math.sin(G.yaw); }
    if(keys['KeyD']){ mx+=Math.cos(G.yaw); mz-=Math.sin(G.yaw); }
    const len=Math.hypot(mx,mz);
    const moving=len>0;
    if(moving){ mx=mx/len*speed*dt; mz=mz/len*speed*dt;
      const nx=G.player.position.x+mx, nz=G.player.position.z+mz;
      if(!collide(nx,G.player.position.z)) G.player.position.x=nx;
      if(!collide(G.player.position.x,nz)) G.player.position.z=nz; }
    G.player.rotation.y=G.yaw;
    // 第三人称走路摆腿
    if(!G.isFirstPerson && G.player.userData.legs){
      G._walk=(G._walk||0)+(moving?dt*10:0);
      const sw=moving?Math.sin(G._walk)*0.5:0;
      G.player.userData.legs[0].rotation.x=sw;
      G.player.userData.legs[1].rotation.x=-sw;
    }

    // 开火（背包打开时不开火）
    if(G.mouseDown && $('inv').style.display!=='block'){ const w=P.weapons[P.cur];
      if(w.auto||w.melee) tryShoot(); else if(!P._clickLatch){ tryShoot(); P._clickLatch=true; } }
    if(!G.mouseDown) P._clickLatch=false;

    // 出血
    if(P.bleeding>0){ P._bleedT=(P._bleedT||0)+dt;
      if(P._bleedT>=1){ P._bleedT=0; damagePlayer(P.bleeding*1.0,0,false); } }

    updateEnemies(dt);
    updateInteract(dt);
    updateAlert(dt);
    updateGrenades(dt);

    // 计时
    G.timeLeft-=dt; if(G.timeLeft<=0){ endRaid(false); }
    const m=Math.floor(G.timeLeft/60), s=Math.floor(G.timeLeft%60);
    $('rezTime').textContent=`${m}:${s<10?'0':''}${s}`;

    // 目标进度刷新（节流）
    P._taskT=(P._taskT||0)+dt; if(P._taskT>=0.5){ P._taskT=0; renderTasks(); }

    updateWeaponHud();
  }

  // 后坐力回正 / 枪复位 / 枪口闪光衰减
  G.recoil*=0.86;
  if(G.activeGun) G.activeGun.position.z+=(GUN_REST.z-G.activeGun.position.z)*0.2;
  if(G.knifeGroup) G.knifeGroup.rotation.x+=(0-G.knifeGroup.rotation.x)*0.22;
  if(G.muzzleFlash){ G.muzzleFlash.material.opacity*=0.6; }
  if(G.muzzleLight){ G.muzzleLight.intensity*=0.6; }

  // 开镜 / FOV / 瞄准镜
  { const w=P.weapons[P.cur];
    const scoped = G.aiming && G.isFirstPerson && w && !w.melee;
    const targetFov = scoped ? w.adsFov : BASE_FOV;
    if(Math.abs(G.camera.fov-targetFov)>0.05){ G.camera.fov+=(targetFov-G.camera.fov)*0.3; G.camera.updateProjectionMatrix(); }
    const useScope = scoped && w.scope;
    $('scope').style.display = useScope?'block':'none';
    $('crosshair').style.display = (G.isFirstPerson && !useScope)?'block':'none';
    if(G.activeGun){ const tx=(scoped&&!w.scope)?0.07:GUN_REST.x; G.activeGun.position.x+=(tx-G.activeGun.position.x)*0.3;
      G.activeGun.visible = G.isFirstPerson && !(w&&w.melee) && !useScope; }
    if(G.knifeGroup) G.knifeGroup.visible = G.isFirstPerson && !!(w&&w.melee);
  }

  // 摄像机
  if(G.isFirstPerson){
    G.camera.position.set(G.player.position.x,PLAYER_HEIGHT-0.2,G.player.position.z);
    G.camera.rotation.set(G.pitch-G.recoil,G.yaw,0);
    G.player.visible=false;
  } else {
    const back=14,height=30;
    G.camera.position.set(G.player.position.x-Math.sin(G.yaw)*back,height,G.player.position.z-Math.cos(G.yaw)*back);
    G.camera.lookAt(G.player.position.x,1,G.player.position.z);
    G.player.visible=true;
  }

  // 曳光/粒子寿命
  for(let i=tracers.length-1;i>=0;i--){ const t=tracers[i]; t.life-=dt;
    t.line.material.opacity=Math.max(0,t.life/0.08*0.9);
    if(t.life<=0){ G.scene.remove(t.line); t.line.geometry.dispose(); tracers.splice(i,1); } }
  for(let i=particles.length-1;i>=0;i--){ const p=particles[i]; p.life-=dt;
    p.vel.y-=12*dt; p.mesh.position.addScaledVector(p.vel,dt);
    p.mesh.material.opacity=Math.max(0,p.life/0.4); p.mesh.material.transparent=true;
    if(p.life<=0){ G.scene.remove(p.mesh); particles.splice(i,1); } }

  if(G.started) drawMinimap();
  G.renderer.render(G.scene,G.camera);
}

/* =========================================================
   启动编排：大厅 ↔ 战局
   ========================================================= */
applyLastResult();
bindLobby();
const state=localStorage.getItem('sds_state')||'lobby';
if(state==='raid'){
  localStorage.setItem('sds_state','lobby'); // 防刷新卡死在战局
  document.body.classList.add('raid');
  applyLoadout();
  init();
  // 战局进入提示
  const o=$('overlay');
  const ld=G.loadout;
  o.innerHTML=`<h1>进入战局 · 凉津 <small style="font-size:14px;color:#9fb3c8">${ {day:'白昼',dusk:'黄昏',night:'夜间'}[G.timeOfDay] }</small></h1>
    <div>带入：<b style="color:#ffd54f">${ld.primary?WEAPONS[ld.primary].name:'徒手跑刀（匕首）'}</b>
      ${ld.sidearm&&ld.primary!=='pistol'?' + 手枪':''} ·
      ${ld.armor==='none'?'无甲':ARMORS[ld.armor].name} · 医疗×${ld.meds} · 手雷×${ld.nades||0} · 修甲×${ld.repairs||0}</div>
    <div style="margin-top:10px">
      <span class="key">WASD</span>移动 · <span class="key">鼠标</span>视角 · <span class="key">左键</span>开火 ·
      <span class="key">右键</span>瞄准/开镜 · <span class="key">R</span>换弹 · <span class="key">Shift</span>跑</div>
    <div><span class="key">E</span>搜刮/撤离(长按) · <span class="key">1/2/3</span>步枪/手枪/匕首 ·
      <span class="key">G</span>手雷 · <span class="key">H</span>治疗 · <span class="key">B</span>修甲 · <span class="key">Tab</span>背包 · <span class="key">V</span>视角</div>
    <div class="sub" style="margin-top:14px">敌人每局随机分布、随机昼夜（夜间敌人视野更短）；击杀后<b>掉落战利品袋</b>（武器/护甲/弹药/医疗/修甲包/贵重物资），走到尸体处长按 E 搜尸。狙击枪右键开镜。护甲被打会掉耐久，按 B 用修甲包修复。活着带出去才算你的。</div>
    <div class="go" id="goTxt">点击进入战局</div>`;
  o.style.display='flex';
  updateVitals(); updateWeaponHud(); updateCarry(); updateGearTxt();
} else {
  initSel();
  renderLobby();
  $('lobby').style.display='block';
}
