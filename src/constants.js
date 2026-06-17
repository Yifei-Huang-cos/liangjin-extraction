/* =========================================================
   常量 / 数值设计（见 PLAN.md §3）
   纯配置数据，无 THREE 依赖，无副作用。
   ========================================================= */
export const WALL_HEIGHT=4, WALL_THICKNESS=0.4;
export const PLAYER_HEIGHT=1.8, PLAYER_RADIUS=0.35;
export const MOVE_SPEED=8, RUN_SPEED=14;
export const RAID_SECONDS=600;            // 单局时限 10 分钟
export const BASE_FOV=78;
export const WEIGHT_LIMIT=40;

export const ARMORS = {
  none:{name:'无甲',  value:0,  dur:0,  reduce:0   },
  c2:  {name:'二级甲',value:20, dur:30, reduce:0.60},
  c4:  {name:'四级甲',value:40, dur:50, reduce:0.75},
  c6:  {name:'六级甲',value:60, dur:80, reduce:0.90},
};

export const WEAPONS = {
  pistol:{name:'手枪',  dmg:35, pen:20, mag:12, rpm:400, spread:0.022, reload:2.0, auto:false, range:80,  reserve:60, adsFov:52 },
  smg:   {name:'冲锋枪',dmg:25, pen:25, mag:30, rpm:750, spread:0.038, reload:2.5, auto:true,  range:70,  reserve:120,adsFov:54 },
  ar:    {name:'步枪',  dmg:45, pen:40, mag:30, rpm:600, spread:0.024, reload:2.8, auto:true,  range:120, reserve:120,adsFov:46 },
  shotgun:{name:'霰弹枪',dmg:16, pen:18, mag:6,  rpm:80,  spread:0.09,  reload:3.2, auto:false, range:38,  reserve:36, adsFov:58, pellets:8 },
  sniper:{name:'狙击枪',dmg:90, pen:55, mag:5,  rpm:55,  spread:0.005, reload:3.5, auto:false, range:300, reserve:25, adsFov:14, scope:true },
  knife: {name:'匕首',  dmg:55, pen:10, mag:0,  rpm:150, spread:0,     reload:0,   auto:false, range:2.6, reserve:0, melee:true },
};

export const ENEMY_TYPES = {
  scav: {name:'拾荒者', hp:80,  armor:'c2', weapon:'smg',    color:0x6d4c41, accuracy:0.28, view:32, score:300 },
  guard:{name:'据点守卫',hp:100, armor:'c4', weapon:'ar',     color:0x37474f, accuracy:0.42, view:36, score:600 },
  boss: {name:'据点首领',hp:220, armor:'c6', weapon:'ar',     color:0x4a148c, accuracy:0.55, view:42, score:2500},
};

// 物资稀有度表
export const RARITY = {
  common:  {name:'普通', color:0xffc107, vmin:100, vmax:500,  wmin:0.5,wmax:2, items:['罐头','弹药盒','零件','布料','电池']},
  uncommon:{name:'中级', color:0xff9800, vmin:400, vmax:1200, wmin:1,  wmax:3, items:['工具箱','医疗包','滤芯','燃油','五金件']},
  rare:    {name:'稀有', color:0x9c27b0, vmin:1000,vmax:4000, wmin:0.5,wmax:4, items:['显卡','黄金链','军用硬盘','光学镜','贵金属']},
  epic:    {name:'史诗', color:0xf44336, vmin:4000,vmax:12000,wmin:1,  wmax:5, items:['军事机密','加密终端','稀有合金','首领信物','钥匙卡']},
};

// 武器战利品估值
export const WEAPON_VALUE={pistol:1800,smg:4000,ar:7000,sniper:15000,shotgun:5500,knife:0};

// 商店价格
export const PRICES={
  weapon:{pistol:5000,smg:12000,ar:18000,sniper:35000,shotgun:14000},
  armor:{c2:4000,c4:12000,c6:30000}, meds:1500, nade:800, repair:1200,
};

/* 甲修配置（需求4）
   - kitRestore：一个修甲包在战局内回复的耐久点数
   - costPerDur：大厅维修台每点缺失耐久的资金费率 */
export const REPAIR={ kitRestore:9999, costPerDur:55 };
