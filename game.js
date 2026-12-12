const $ = id => document.getElementById(id);
const fruits = [
  {name:"Apple", emoji:"🍎"}, {name:"Orange", emoji:"🍊"},
  {name:"Grapes", emoji:"🍇"}, {name:"Watermelon", emoji:"🍉"}
];
let level = 1, score = 0, soundOn = true, audioCtx = null;
let targets = [], shots = 0, found = 0, phase = "welcome", timer = null;

const topSlots = $("topSlots"), bottomSlots = $("bottomSlots");
function ensureAudio(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx.state === "suspended") audioCtx.resume();
}
function tone(freq, duration, type="sine", volume=.06, endFreq=null){
  if(!soundOn) return;
  try{
    ensureAudio(); const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
    osc.type=type; osc.frequency.setValueAtTime(freq,audioCtx.currentTime);
    if(endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq,audioCtx.currentTime+duration);
    gain.gain.setValueAtTime(volume,audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);
    osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);
  }catch(e){}
}
function gunSound(){
  if(!soundOn)return;
  try{
    ensureAudio();
    const len=Math.floor(audioCtx.sampleRate*.18), buffer=audioCtx.createBuffer(1,len,audioCtx.sampleRate), data=buffer.getChannelData(0);
    for(let i=0;i<len;i++) data[i]=(Math.random()*2-1)*(1-i/len);
    const noise=audioCtx.createBufferSource(), filter=audioCtx.createBiquadFilter(), gain=audioCtx.createGain();
    noise.buffer=buffer;filter.type="lowpass";filter.frequency.value=900;gain.gain.setValueAtTime(.42,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.18);
    noise.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);noise.start();
    tone(105,.12,"sawtooth",.18,38);
  }catch(e){}
}
function slots(){
  topSlots.innerHTML="";bottomSlots.innerHTML="";
  for(let i=0;i<8;i++){
    const el=document.createElement("button");el.className="fruit-slot empty";el.type="button";el.dataset.index=i;
    el.setAttribute("aria-label",`Shelf position ${i+1}`);
    el.addEventListener("click",()=>shoot(i,el));
    (i<4?topSlots:bottomSlots).appendChild(el);
  }
  return [...topSlots.children,...bottomSlots.children];
}
let slotEls=[];
function levelFruitCount(){return Math.min(level+1,4)}
function startLevel(){
  clearInterval(timer); phase="memorize";shots=0;found=0;
  const count=levelFruitCount();targets=[];
  const shuffled=[...fruits].sort(()=>Math.random()-.5).slice(0,count);
  const positions=[...Array(8).keys()].sort(()=>Math.random()-.5).slice(0,count);
  shuffled.forEach((fruit,i)=>targets.push({fruit,index:positions[i],hit:false}));
  slotEls=slots();
  targets.forEach(t=>{
    const el=slotEls[t.index];el.innerHTML=`<span class="fruit">${t.fruit.emoji}</span>`;el.dataset.fruit=t.fruit.name;
  });
  $("levelNum").textContent=String(level).padStart(2,"0");
  $("score").textContent=String(score).padStart(3,"0");
  $("shotsLeft").textContent=String(count);
  $("phaseLabel").textContent="MEMORY PHASE";
  $("message").textContent="Memorize the fruits!";
  $("subMessage").textContent=`${count} different fruits • 3 seconds to remember`;
  $("weaponHint").textContent="Watch the shelves carefully...";
  $("shootOverlay").classList.add("hidden");$("resultPanel").classList.add("hidden");
  $("timerBar").style.width="100%";
  let remaining=3;
  timer=setInterval(()=>{
    remaining--; $("timerBar").style.width=(remaining/3*100)+"%";
    if(remaining<=0){clearInterval(timer);beginShooting();}
  },1000);
}
function beginShooting(){
  phase="shoot";targets.forEach(t=>slotEls[t.index].innerHTML="");
  $("phaseLabel").textContent="SHOOTING PHASE";$("message").textContent="Aim carefully!";
  $("subMessage").textContent="Tap the positions where you remember seeing fruits.";
  $("weaponHint").textContent="One shot per fruit • Make every shot count";
  $("shootOverlay").classList.remove("hidden");
  $("shotsLeft").textContent=String(levelFruitCount());
  setTimeout(()=>$("shootOverlay").classList.add("hidden"),850);
}
function shoot(index,el){
  if(phase!=="shoot"||el.classList.contains("hit")||el.classList.contains("miss"))return;
  shots++;gunSound();$("flash").classList.remove("fire");void $("flash").offsetWidth;$("flash").classList.add("fire");
  const target=targets.find(t=>t.index===index);
  if(target){target.hit=true;found++;score+=100;el.classList.add("hit");el.innerHTML='<span class="fruit">✨</span>';tone(740,.13,"sine",.08,1100);setTimeout(()=>tone(980,.18,"sine",.06,1300),90);}
  else{el.classList.add("miss");el.innerHTML='<span class="fruit">💨</span>';tone(180,.18,"triangle",.06,90);}
  $("score").textContent=String(score).padStart(3,"0");
  $("shotsLeft").textContent=String(Math.max(0,levelFruitCount()-shots)).padStart(2,"0");
  if(found===targets.length || shots>=levelFruitCount()) setTimeout(showResult,450);
}
function showResult(){
  phase="result";const perfect=found===targets.length;
  $("resultIcon").textContent=perfect?"🏆":"🎯";
  $("resultTitle").textContent=perfect?"LEVEL CLEARED!":"GOOD TRY!";
  $("resultText").textContent=`You found ${found} out of ${targets.length} fruits. ${perfect?"Perfect memory and aim!":"Remember the positions and try again!"}`;
  $("nextBtn").textContent=perfect?"NEXT LEVEL ➜":"TRY AGAIN ↻";
  $("nextBtn").onclick=()=>{if(perfect){level++;startLevel()}else startLevel()};
  $("resultPanel").classList.remove("hidden");
  if(perfect){tone(660,.18);setTimeout(()=>tone(880,.25),150)}
}
$("playBtn").addEventListener("click",()=>{$("welcome").classList.add("hidden");$("game").classList.remove("hidden");ensureAudio();startLevel()});
$("retryBtn").addEventListener("click",startLevel);
$("soundBtn").addEventListener("click",()=>{soundOn=!soundOn;$("soundBtn").textContent=soundOn?"🔊":"🔇";if(soundOn)tone(600,.1)});
