/* =========================================================
   局外大厅：存档 / 商店（含甲修）/ 带入选择 / 部署 / 上局结算应用
   护甲耐久持久化（profile.armorDur）形成"损耗→修理"闭环。
   ========================================================= */
import { G, P } from './state.js';
import { WEAPONS, ARMORS, PRICES, REPAIR } from './constants.js';
import { SFX, initAudio } from './audio.js';

const $=id=>document.getElementById(id);
const wName=id=>WEAPONS[id].name, aName=k=>ARMORS[k].name;
const fmt=n=>'¥'+Number(n).toLocaleString();

function defaultProfile(){ return {
  money:10000000, weapons:{pistol:1,smg:0,ar:1,sniper:0,shotgun:0}, armor:{c2:1,c4:0,c6:0},
  armorDur:{c2:ARMORS.c2.dur, c4:ARMORS.c4.dur, c6:ARMORS.c6.dur},
  meds:3, nades:2, repairs:1, banked:0, raids:0, survived:0 }; }
function loadProfile(){
  try{ const p=JSON.parse(localStorage.getItem('sds_profile'));
       const merged=p?Object.assign(defaultProfile(),p):defaultProfile();
       merged.armorDur=Object.assign(defaultProfile().armorDur, merged.armorDur||{});
       return merged; }
  catch(e){ return defaultProfile(); } }
export function saveProfile(){ localStorage.setItem('sds_profile',JSON.stringify(profile)); }

export let profile=loadProfile();
let banner='';

// 当前带入选择
let sel={ primary:null, armor:'none', meds:1, sidearm:false, nades:1, repairs:1 };

// 应用上一局结算
export function applyLastResult(){
  const raw=localStorage.getItem('sds_result'); if(!raw) return;
  localStorage.removeItem('sds_result');
  let r; try{ r=JSON.parse(raw); }catch(e){ return; }
  profile.raids++;
  if(r.success){
    profile.survived++;
    profile.money+=r.carried; profile.banked+=r.carried;
    if(r.gear){ // 带出装备回仓（含战场拾取升级的护甲）
      const g=r.gear;
      if(g.primary) profile.weapons[g.primary]=(profile.weapons[g.primary]||0)+1;
      if(g.sidearm) profile.weapons.pistol=(profile.weapons.pistol||0)+1;
      if(g.armor && g.armor!=='none'){
        profile.armor[g.armor]=(profile.armor[g.armor]||0)+1;
        // 护甲带着耐久回仓（损耗持久化，可在维修台修复）
        if(typeof g.armorDur==='number') profile.armorDur[g.armor]=Math.round(g.armorDur);
      }
      profile.meds+=g.medsLeft||0;
      profile.nades+=g.nadesLeft||0;
      profile.repairs+=g.repairsLeft||0;
    }
    banner=`✅ 上局撤离成功：携带物资折算 +${fmt(r.carried)}，击杀 ${r.kills}，装备已回仓。`;
  } else {
    banner=`💀 上局阵亡：携带物资与带入装备全部损失（击杀 ${r.kills}）。`;
  }
  saveProfile();
}

export function initSel(){
  const ws=Object.keys(profile.weapons).filter(k=>profile.weapons[k]>0 && k!=='pistol');
  sel.primary = ws[0] || (profile.weapons.pistol>0?'pistol':null);
  const as=['c6','c4','c2'].filter(k=>profile.armor[k]>0);
  sel.armor = as[0]||'none';
  sel.sidearm = profile.weapons.pistol>0 && sel.primary!=='pistol';
  sel.meds = Math.min(profile.meds,2);
  sel.nades = Math.min(profile.nades,2);
  sel.repairs = Math.min(profile.repairs,2);
}

export function renderLobby(){
  const L=$('lobby');
  const ownedW=Object.keys(profile.weapons).filter(k=>profile.weapons[k]>0);
  const shopW=Object.keys(PRICES.weapon).map(k=>
    `<button class="shop" data-buy="w:${k}">${wName(k)} · ${fmt(PRICES.weapon[k])} <small>(拥有 ${profile.weapons[k]||0})</small></button>`).join('');
  const shopA=Object.keys(PRICES.armor).map(k=>
    `<button class="shop" data-buy="a:${k}">${aName(k)} · ${fmt(PRICES.armor[k])} <small>(拥有 ${profile.armor[k]||0})</small></button>`).join('');
  // 维修台：列出拥有的护甲，显示耐久条与维修按钮
  const repairRows=['c2','c4','c6'].filter(k=>profile.armor[k]>0).map(k=>{
    const max=ARMORS[k].dur, cur=Math.min(max, profile.armorDur[k]??max);
    const miss=Math.max(0,max-cur), cost=Math.ceil(miss*REPAIR.costPerDur);
    const full=miss<=0, afford=profile.money>=cost;
    return `<div style="margin:6px 0">
      <div style="font-size:12px;color:#bcd3ea">${aName(k)} 耐久 ${Math.round(cur)}/${max}</div>
      <div class="durbar"><i style="width:${cur/max*100}%"></i></div>
      <button class="shop" data-buy="rp:${k}" ${full||!afford?'disabled':''}>
        ${full?'耐久已满':'维修 · '+fmt(cost)}</button></div>`;
  }).join('') || '<div class="stash">（无可维修护甲）</div>';

  const selW=`<button class="opt ${!sel.primary?'on':''}" data-sel="primary:__none">徒手跑刀（仅匕首）</button>`
    + ownedW.map(k=>`<button class="opt ${sel.primary===k?'on':''}" data-sel="primary:${k}">${wName(k)}</button>`).join('');
  const aOpts=['none','c2','c4','c6'].filter(k=>k==='none'||profile.armor[k]>0).map(k=>
    `<button class="opt ${sel.armor===k?'on':''}" data-sel="armor:${k}">${k==='none'?'不带甲':aName(k)}</button>`).join('');
  L.innerHTML=`<div class="lobby-wrap">
    <h1>凉津 搜打撤 · 行动准备（局外）</h1>
    ${banner?`<div class="banner">${banner}</div>`:''}
    <div class="cols">
      <div class="panel">
        <h3>资产 / 战绩</h3>
        <div class="money">${fmt(profile.money)}</div>
        <div class="stash">累计入账 ${fmt(profile.banked)}</div>
        <div class="stash">出击 ${profile.raids} · 生还 ${profile.survived} · 生还率 ${profile.raids?Math.round(profile.survived/profile.raids*100):0}%</div>
        <h3 style="margin-top:14px">仓库</h3>
        <div class="stash">${ownedW.map(k=>`${wName(k)}×${profile.weapons[k]}`).join(' · ')||'无武器'}</div>
        <div class="stash">${['c2','c4','c6'].filter(k=>profile.armor[k]>0).map(k=>`${aName(k)}×${profile.armor[k]}`).join(' · ')||'无护甲'} · 医疗包×${profile.meds} · 修甲包×${profile.repairs}</div>
        <button class="opt" id="reset" style="margin-top:12px;border-color:#b04a4a;color:#ff9e9e">重置存档</button>
      </div>
      <div class="panel">
        <h3>商店（买入装备）</h3>
        <div class="shoplist">${shopW}${shopA}
          <button class="shop" data-buy="m:1">医疗包 · ${fmt(PRICES.meds)} <small>(拥有 ${profile.meds})</small></button>
          <button class="shop" data-buy="g:1">手雷 · ${fmt(PRICES.nade)} <small>(拥有 ${profile.nades})</small></button>
          <button class="shop" data-buy="r:1">修甲包 · ${fmt(PRICES.repair)} <small>(拥有 ${profile.repairs})</small></button></div>
        <h3 style="margin-top:14px">护甲维修台</h3>
        <div class="stash" style="margin-bottom:4px">护甲耐久会随损伤下降，可花钱修满</div>
        ${repairRows}
      </div>
      <div class="panel">
        <h3>带入装备 <small style="color:#e57373">（阵亡将损失）</small></h3>
        <div class="lbl">主武器</div><div class="opts">${selW}</div>
        <div style="color:#8fa6bd;font-size:11px;margin-top:4px">匕首为永久装备 · 免费 · 阵亡不丢失 · 没钱也能跑刀进场</div>
        <div class="lbl">护甲</div><div class="opts">${aOpts}</div>
        <div class="lbl">副武器</div><div class="opts">
          <button class="opt ${sel.sidearm?'on':''}" data-sel="sidearm:1" ${profile.weapons.pistol>0?'':'disabled'}>手枪</button>
          <button class="opt ${!sel.sidearm?'on':''}" data-sel="sidearm:0">不带</button></div>
        <div class="lbl">医疗包：带 ${sel.meds} / 库存 ${profile.meds}</div><div class="opts">
          <button class="opt" data-sel="meds:-">－</button><button class="opt" data-sel="meds:+">＋</button></div>
        <div class="lbl">手雷：带 ${sel.nades} / 库存 ${profile.nades}</div><div class="opts">
          <button class="opt" data-sel="nades:-">－</button><button class="opt" data-sel="nades:+">＋</button></div>
        <div class="lbl">修甲包：带 ${sel.repairs} / 库存 ${profile.repairs}</div><div class="opts">
          <button class="opt" data-sel="repairs:-">－</button><button class="opt" data-sel="repairs:+">＋</button></div>
        <button class="deploy" id="deploy">进入战局 ▶</button>
      </div>
    </div>
    <div class="hint">局外循环：资金买枪/甲 → 选带入装备进战局 → 活着撤离则物资折算入账、装备回仓（护甲带着耐久回来，可在维修台修复）→ 阵亡则带入装备与携带物资全损。存档保存在本地浏览器。</div>
  </div>`;
}

export function bindLobby(){
  $('lobby').addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b) return;
    if(b.id==='deploy'){ deploy(); return; }
    if(b.id==='reset'){ resetProfile(); return; }
    if(b.dataset.buy){ const [t,k]=b.dataset.buy.split(':'); buy(t,k); }
    if(b.dataset.sel){ const [t,k]=b.dataset.sel.split(':'); pick(t,k); }
  });
}

function resetProfile(){
  if(!confirm('确定重置存档？将清空资金、仓库与战绩，恢复初始 ¥10,000,000。')) return;
  ['sds_profile','sds_loadout','sds_result','sds_state'].forEach(k=>localStorage.removeItem(k));
  location.reload();
}
function buy(t,k){
  initAudio();
  if(t==='w' && profile.money>=PRICES.weapon[k]){ profile.money-=PRICES.weapon[k]; profile.weapons[k]=(profile.weapons[k]||0)+1; SFX.buy(); }
  else if(t==='a' && profile.money>=PRICES.armor[k]){ profile.money-=PRICES.armor[k]; profile.armor[k]=(profile.armor[k]||0)+1; profile.armorDur[k]=ARMORS[k].dur; SFX.buy(); }
  else if(t==='m' && profile.money>=PRICES.meds){ profile.money-=PRICES.meds; profile.meds++; SFX.buy(); }
  else if(t==='g' && profile.money>=PRICES.nade){ profile.money-=PRICES.nade; profile.nades++; SFX.buy(); }
  else if(t==='r' && profile.money>=PRICES.repair){ profile.money-=PRICES.repair; profile.repairs++; SFX.buy(); }
  else if(t==='rp'){ // 维修台：修满该级护甲耐久
    const max=ARMORS[k].dur, cur=Math.min(max,profile.armorDur[k]??max);
    const cost=Math.ceil((max-cur)*REPAIR.costPerDur);
    if(cur<max && profile.money>=cost){ profile.money-=cost; profile.armorDur[k]=max; SFX.repair(); }
  }
  saveProfile(); banner=''; renderLobby();
}
function pick(t,k){
  if(t==='primary'){ sel.primary=(k==='__none'?null:k); if(sel.primary==='pistol') sel.sidearm=false; }
  else if(t==='armor') sel.armor=k;
  else if(t==='sidearm') sel.sidearm=(k==='1');
  else if(t==='meds'){ sel.meds=(k==='+')?Math.min(profile.meds,sel.meds+1):Math.max(0,sel.meds-1); }
  else if(t==='nades'){ sel.nades=(k==='+')?Math.min(profile.nades,sel.nades+1):Math.max(0,sel.nades-1); }
  else if(t==='repairs'){ sel.repairs=(k==='+')?Math.min(profile.repairs,sel.repairs+1):Math.max(0,sel.repairs-1); }
  renderLobby();
}
function deploy(){
  if(sel.sidearm && profile.weapons.pistol<=0) sel.sidearm=false;
  if(sel.primary==='pistol') sel.sidearm=false;
  sel.meds=Math.min(sel.meds,profile.meds);
  sel.repairs=Math.min(sel.repairs,profile.repairs);
  // 扣除带入装备（进入即视为风险资产）
  if(sel.primary) profile.weapons[sel.primary]--;
  if(sel.sidearm) profile.weapons.pistol--;
  if(sel.armor!=='none') profile.armor[sel.armor]--;
  profile.meds-=sel.meds;
  profile.nades-=sel.nades;
  profile.repairs-=sel.repairs;
  saveProfile();
  // 带入护甲从仓库当前耐久起始（损耗会带进战局）
  const ld={...sel, armorStartDur: sel.armor!=='none' ? (profile.armorDur[sel.armor]??ARMORS[sel.armor].dur) : 0};
  localStorage.setItem('sds_loadout',JSON.stringify(ld));
  localStorage.setItem('sds_state','raid');
  location.reload();
}

// 把带入装备应用到局内玩家
export function applyLoadout(){
  let ld; try{ ld=JSON.parse(localStorage.getItem('sds_loadout')); }catch(e){}
  if(!ld) ld={primary:'ar',armor:'c4',meds:2,sidearm:true,nades:1,repairs:1};
  G.loadout=ld;
  P.weapons={}; P.order=[];
  const add=id=>{ P.weapons[id]={...WEAPONS[id],ammo:WEAPONS[id].mag,reserve:WEAPONS[id].reserve}; P.order.push(id); };
  if(ld.primary) add(ld.primary);
  if(ld.sidearm && ld.primary!=='pistol') add('pistol');
  add('knife');           // 永久携带的匕首：免费、阵亡不丢失
  P.cur = ld.primary || P.order[0];   // 无枪则默认握刀
  P.armorKey=ld.armor||'none';
  P.armor={...ARMORS[P.armorKey]};
  // 应用带入护甲的当前耐久（损耗持久化）
  if(P.armorKey!=='none' && typeof ld.armorStartDur==='number')
    P.armor.dur=Math.min(ARMORS[P.armorKey].dur, ld.armorStartDur);
  P.meds=ld.meds||0;
  P.nades=ld.nades||0;
  P.repairs=ld.repairs||0;
  P.banked=profile.banked;
}
