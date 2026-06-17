/* =========================================================
   程序化音效（WebAudio，无需外部素材）
   ========================================================= */
let actx=null, master=null;

export function initAudio(){ if(actx) return;
  try{ actx=new (window.AudioContext||window.webkitAudioContext)();
    master=actx.createGain(); master.gain.value=0.35; master.connect(actx.destination); }catch(e){} }

function nbuf(d){ const n=actx.sampleRate*d, b=actx.createBuffer(1,n,actx.sampleRate), c=b.getChannelData(0);
  for(let i=0;i<n;i++) c[i]=Math.random()*2-1; return b; }
function tone(f,d,type='square',g=0.3,to){ if(!actx) return;
  const o=actx.createOscillator(), gn=actx.createGain(); o.type=type;
  o.frequency.setValueAtTime(f,actx.currentTime);
  if(to) o.frequency.exponentialRampToValueAtTime(to,actx.currentTime+d);
  gn.gain.setValueAtTime(g,actx.currentTime);
  gn.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+d);
  o.connect(gn); gn.connect(master); o.start(); o.stop(actx.currentTime+d); }
function noise(d,f,g){ if(!actx) return;
  const s=actx.createBufferSource(); s.buffer=nbuf(d);
  const bf=actx.createBiquadFilter(); bf.type='lowpass'; bf.frequency.value=f;
  const gn=actx.createGain(); gn.gain.setValueAtTime(g,actx.currentTime);
  gn.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+d);
  s.connect(bf); bf.connect(gn); gn.connect(master); s.start(); s.stop(actx.currentTime+d); }

export const SFX={
  shoot(){ noise(0.12,1900,0.5); tone(150,0.07,'square',0.22,60); },
  hit(){ noise(0.05,3200,0.3); },
  kill(){ tone(680,0.12,'square',0.28,1020); },
  hurt(){ noise(0.22,520,0.5); },
  reload(){ tone(320,0.05,'square',0.2); setTimeout(()=>tone(440,0.05,'square',0.2),130); },
  loot(){ tone(520,0.1,'sine',0.3,820); },
  extract(){ tone(700,0.18,'sine',0.3,1050); },
  buy(){ tone(620,0.08,'triangle',0.3,900); },
  melee(){ noise(0.12,1300,0.32); tone(280,0.06,'sawtooth',0.16,110); },
  task(){ tone(820,0.1,'sine',0.3,1180); setTimeout(()=>tone(1240,0.12,'sine',0.3),120); },
  mark(kind){ tone(kind?1500:1000,0.04,'square',0.18); },
  throw(){ tone(220,0.1,'sine',0.18,90); },
  explode(){ noise(0.5,420,0.6); tone(70,0.4,'sawtooth',0.4,30); },
  repair(){ tone(440,0.06,'square',0.22); setTimeout(()=>tone(660,0.08,'square',0.22),90);
            setTimeout(()=>tone(880,0.1,'sine',0.25),190); },
};
