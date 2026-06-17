/* =========================================================
   行动目标（每局随机 3 个，撤离结算给资金奖励）
   ========================================================= */
import { G, P, tasks } from './state.js';
import { SFX } from './audio.js';
import { updateCarry, toast } from './hud.js';

const TASK_POOL=[
  {id:'kills', desc:n=>`击杀 ${n} 名敌人`, goal:5, reward:2500, prog:()=>P.kills},
  {id:'boss',  desc:()=>'击杀任意据点首领', goal:1, reward:5000, prog:()=>G.bossKills},
  {id:'rare',  desc:n=>`搜刮 ${n} 件稀有/史诗物资`, goal:2, reward:3000, prog:()=>G.rareLooted},
  {id:'loot',  desc:n=>`搜刮 ${n} 件物资`, goal:6, reward:1500, prog:()=>G.anyLooted},
  {id:'timed', desc:()=>'从红色限定撤离点撤离', goal:1, reward:2000, prog:()=>G.timedExtract?1:0},
];

export function buildTasks(){ const pool=[...TASK_POOL]; tasks.length=0;
  for(let i=0;i<3 && pool.length;i++) tasks.push({...pool.splice(Math.floor(Math.random()*pool.length),1)[0],done:false});
  renderTasks(); }

export function renderTasks(){ const el=document.getElementById('tasks'); if(!el) return;
  el.innerHTML='<h4>行动目标 · 撤离结算</h4>'+tasks.map(t=>{
    const p=Math.min(t.prog(),t.goal), d=typeof t.desc==='function'?t.desc(t.goal):t.desc;
    return `<div class="t ${t.done?'done':''}">• ${d} (${p}/${t.goal}) +¥${t.reward}</div>`; }).join(''); }

export function checkTasks(){ let ch=false;
  for(const t of tasks){ if(t.done) continue;
    if(t.prog()>=t.goal){ t.done=true; ch=true; P.carryValue+=t.reward; updateCarry();
      toast(`目标完成 +¥${t.reward}`); SFX.task(); } }
  if(ch) renderTasks(); }
