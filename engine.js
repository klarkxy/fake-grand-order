import {BY_ID,TYPES,QUESTS} from './data.js';
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const shuffle=(a,rng=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function affinity(a,b){if(a==='Shielder'||b==='Shielder')return 1;if(a==='Berserker')return b==='Berserker'?1.5:1.5;if(b==='Berserker')return 2;if(b==='Ruler'&&a!=='Ruler')return .5;const wins={Saber:'Lancer',Lancer:'Archer',Archer:'Saber',Rider:'Caster',Caster:'Assassin',Assassin:'Rider'};return wins[a]===b?2:wins[b]===a?.5:1;}
export function newSave(){return {version:1,sq:90,qp:50000,embers:50,ap:100,apAt:Date.now(),cleared:[],roster:[1,2,11,17,31].map(id=>({id,level:20,np:1})),team:[1,2,11,17,31,null],summons:0,sound:true,speed:1,battle:null};}
export function recoverAp(save,now=Date.now()){const ticks=Math.floor((now-save.apAt)/180000);if(ticks>0){save.ap=Math.min(100,save.ap+ticks);save.apAt+=ticks*180000;}if(save.ap>=100)save.apAt=now;}
export function stats(owned){const s=BY_ID[owned.id];return {maxHp:Math.round(s.hp*(.7+owned.level*.015)),atk:Math.round(s.atk*(.7+owned.level*.015))};}
export function assignTeam(save,slot,id){if(!Number.isInteger(slot)||slot<0||slot>5)throw Error('编队位置无效');if(id!==null&&!save.roster.some(s=>s.id===id))throw Error('尚未召唤此从者');const team=[...save.team],old=team[slot],other=id!==null?team.indexOf(id):-1;if(other>=0)team[other]=old;team[slot]=id;if(!team.slice(0,3).some(Boolean))throw Error('至少需要一位前排从者');save.team=team;}
export function startBattle(save,questId,rng=Math.random){
 const quest=QUESTS[questId];if(!quest)throw Error('关卡不存在');if(!quest.free&&questId>0&&!save.cleared.includes(questId-1))throw Error('请先完成前一节');if(save.battle)throw Error('已有进行中的战斗');if(save.ap<quest.ap)throw Error('AP 不足，可前往免费试炼获取素材');
 const ids=save.team.map(id=>id&&save.roster.some(x=>x.id===id)?id:null);if(!ids.slice(0,3).some(Boolean))throw Error('请至少编入一位前排从者');save.ap-=quest.ap;
 const all=ids.map((id,i)=>{if(id===null)return null;const own=save.roster.find(s=>s.id===id);const st=stats(own);return {id,uid:`s${i}`,level:own.level,npLevel:own.np,...st,hp:st.maxHp,np:30,cooldowns:[0,0,0],buffs:[]};});
 const b={questId,wave:0,turn:1,front:all.slice(0,3).filter(Boolean),reserve:all.slice(3).filter(Boolean),enemies:[],deck:[],hand:[],stars:0,nextStars:0,target:0,seals:3,masterUsed:false,logs:[],result:null,rewarded:false};setWave(b);deal(b,rng);save.battle=b;return b;
}
function setWave(b){b.enemies=QUESTS[b.questId].waves[b.wave].map((e,i)=>({...e,maxHp:e.hp,charge:0,uid:`e${b.wave}-${i}`}));b.target=0;}
function deal(b,rng){
 const alive=new Set(b.front.filter(s=>s.hp>0).map(s=>s.uid));b.deck=b.deck.filter(c=>alive.has(c.uid));
 if(b.deck.length<5)b.deck=shuffle(b.front.filter(s=>s.hp>0).flatMap(s=>BY_ID[s.id].cards.map((type,i)=>({uid:s.uid,type,key:`${s.uid}-${b.turn}-${i}`}))),rng);
 b.hand=b.deck.splice(0,5).map(c=>({...c,crit:0}));let stars=b.stars;while(stars>0&&b.hand.some(c=>c.crit<100)){const choices=b.hand.filter(c=>c.crit<100);choices[Math.floor(rng()*choices.length)].crit+=10;stars--;}b.nextStars=0;
}
const addBuff=(s,type,value,turns)=>s.buffs.push({type,value,turns});
const buff=(s,type)=>s.buffs.filter(b=>b.type===type).reduce((n,b)=>n+b.value,0);
const heal=(s,n)=>{s.hp=Math.min(s.maxHp,s.hp+n);};
export function useSkill(b,uid,index){
 if(b.result)throw Error('战斗已结束');const s=b.front.find(x=>x.uid===uid&&x.hp>0);if(!s)throw Error('从者不在前线');if(s.cooldowns[index]>0)throw Error('技能冷却中');const skill=BY_ID[s.id].skills[index];if(!skill)throw Error('技能不存在');const [, ,type,cd]=skill;
 if(type==='defend')b.front.forEach(x=>addBuff(x,'defend',.3,3));if(type==='charisma')b.front.forEach(x=>addBuff(x,'attack',.2,3));if(type==='mana')addBuff(s,'attack',.5,1);
 if(type==='invincible'){addBuff(s,'invincible',1,1);s.np=clamp(s.np+30,0,300);}if(type==='taunt'){addBuff(s,'taunt',1,1);heal(s,2500);}
 if(type==='charge'){b.stars=Math.min(50,b.stars+15);s.np=clamp(s.np+30,0,300);b.nextStars+=15;/* Skill stars apply to this turn's cards. */for(let i=0;i<15;i++){const c=b.hand.filter(c=>c.crit<100)[i%b.hand.filter(c=>c.crit<100).length];if(c)c.crit+=10;}b.nextStars-=15;}
 if(type==='greatCharge')s.np=clamp(s.np+80,0,300);if(type==='heal')heal(s,4000);if(type==='partyHeal')b.front.forEach(x=>heal(x,2500));s.cooldowns[index]=cd;return `${BY_ID[s.id].short} · ${skill[0]}`;
}
export function commandSeal(b,kind){if(b.result||b.seals<=0)throw Error('令咒已耗尽');b.seals--;if(kind==='heal')b.front.forEach(s=>s.hp=s.maxHp);else b.front.forEach(s=>s.np=clamp(s.np+100,0,300));}
export function masterSkill(b){if(b.result||b.masterUsed)throw Error('御主技能已使用');b.masterUsed=true;b.front.forEach(s=>{heal(s,3000);addBuff(s,'attack',.3,1);});}
export function resolveTurn(b,selected,rng=Math.random){
 if(b.result)throw Error('战斗已经结束');if(selected.length!==3)throw Error('请选择 3 张指令卡');if(new Set(selected).size!==3)throw Error('同一张卡不能重复选择');
 const cards=selected.map(key=>{if(key.startsWith('np-')){const s=b.front.find(s=>s.uid===key.slice(3));if(!s||s.hp<=0||s.np<100)throw Error('NP 尚未充满');return {uid:s.uid,type:BY_ID[s.id].npType,np:true,key};}const c=b.hand.find(c=>c.key===key);if(!c)throw Error('指令卡已失效');return c;});
 const events=[];const types=cards.map(c=>c.type),same=types.every(t=>t===types[0]),brave=cards.every(c=>c.uid===cards[0].uid);const mighty=new Set(types).size===3;const first=types[0];
 if(same||brave||mighty)events.push({kind:'chain',text:[same?`${TYPES[first].name} CHAIN`:mighty?'Mighty CHAIN':'',brave?'Brave CHAIN':''].filter(Boolean).join(' · ')});
 if(same&&first==='A')new Set(cards.map(c=>c.uid)).forEach(uid=>{const s=b.front.find(s=>s.uid===uid);s.np=clamp(s.np+20,0,300);});if(same&&first==='Q')b.nextStars+=20;
 let npChain=0;const attack=(c,index,extra=false)=>{
  const s=b.front.find(s=>s.uid===c.uid);if(!s||s.hp<=0)return;const def=BY_ID[s.id];let targets=b.enemies.filter(e=>e.hp>0);if(!targets.length)return;
  const target=b.enemies[b.target]?.hp>0?b.enemies[b.target]:targets[0];if(!c.np||def.npKind!=='aoe')targets=[target];
  if(c.np){const overcharge=Math.min(5,Math.floor(s.np/100)+npChain);npChain++;s.np=0;events.push({kind:'np',id:s.id,name:def.np,en:def.npEn,overcharge});if(def.npKind==='defend'){b.front.forEach(x=>{heal(x,3500+500*overcharge);addBuff(x,'defend',.5,3);addBuff(x,'invincible',1,1);});events.push({kind:'guard',text:'全队无敌 · 防御提升 · HP 回复'});return;}}
  const critical=!c.np&&!extra&&rng()*100<(c.crit||0);const power=extra?2.5:c.np?(def.npKind==='single'?5.5:3.6)*(1+(s.npLevel-1)*.12):TYPES[c.type].power*(1+index*.2);
  for(const e of targets){const adv=affinity(def.class,e.class);const damage=Math.round(s.atk*power*(1+buff(s,'attack')+((first==='B'||mighty)&&!c.np?.3:0))*(critical?2:1)*adv*(.95+rng()*.1)+(same&&first==='B'&&!c.np?s.atk*.2:0));e.hp=Math.max(0,e.hp-damage);events.push({kind:'hit',source:s.uid,id:s.id,target:e.uid,damage,type:c.type,crit:critical,adv,extra,np:c.np,dead:e.hp===0});}
  if(!c.np){npChain=0;s.np=clamp(s.np+(extra?10:TYPES[c.type].np)+(first==='A'||mighty?8:0)+(critical?10:0),0,300);b.nextStars+=extra?5:TYPES[c.type].stars+(first==='Q'||mighty?2:0);}else if(def.npKind==='aoe')s.np=clamp(s.np+15,0,300);
 };
 cards.forEach((c,i)=>attack(c,i));if(brave&&b.enemies.some(e=>e.hp>0)){events.push({kind:'extra',text:'Extra Attack'});attack({...cards[0],np:false},3,true);}
 if(b.enemies.every(e=>e.hp<=0)){
  if(b.wave+1>=QUESTS[b.questId].waves.length){b.result='win';events.push({kind:'win',text:'战斗胜利'});}
  else{b.wave++;setWave(b);events.push({kind:'wave',text:`BATTLE ${b.wave+1}/${QUESTS[b.questId].waves.length}`});}
 }else{
  events.push({kind:'enemy',text:'Enemy Turn'});
  for(const e of b.enemies.filter(e=>e.hp>0)){
   const alive=b.front.filter(s=>s.hp>0);if(!alive.length)break;const t=alive.find(s=>buff(s,'taunt'))||alive[Math.floor(rng()*alive.length)];e.charge++;const charged=e.charge>=3;if(charged)e.charge=0;const damage=buff(t,'invincible')?0:Math.round(e.atk*(charged?2.5:1)*affinity(e.class,BY_ID[t.id].class)*Math.max(.15,1-buff(t,'defend'))*(.9+rng()*.2));t.hp=Math.max(0,t.hp-damage);t.np=clamp(t.np+10,0,300);events.push({kind:'enemyHit',source:e.uid,target:t.uid,damage,charged,dead:t.hp===0});
  }
 }
 let swapped=false;b.front=b.front.map(s=>{if(s.hp<=0&&b.reserve.length){swapped=true;const next=b.reserve.shift();events.push({kind:'reserve',text:`${BY_ID[next.id].short} 加入战斗`});return next;}return s;});
 if(b.front.every(s=>s.hp<=0))b.result='lose';
 b.front.forEach(s=>{s.cooldowns=s.cooldowns.map(c=>Math.max(0,c-1));s.buffs=s.buffs.map(x=>({...x,turns:x.turns-1})).filter(x=>x.turns>0);});
 if(!b.result){if(!b.enemies[b.target]||b.enemies[b.target].hp<=0)b.target=Math.max(0,b.enemies.findIndex(e=>e.hp>0));b.turn++;b.stars=Math.min(50,b.nextStars);if(swapped)b.deck=[];deal(b,rng);}b.logs=[...b.logs,...events.filter(e=>e.text).map(e=>e.text)].slice(-15);return events;
}
export function claimReward(save){const b=save.battle;if(!b||b.result!=='win'||b.rewarded)return null;const q=QUESTS[b.questId];const first=!save.cleared.includes(q.id);const reward={sq:first?q.reward:q.free?1:0,qp:q.qp,embers:q.embers,first};save.sq+=reward.sq;save.qp+=reward.qp;save.embers+=reward.embers;if(first)save.cleared.push(q.id);b.rewarded=true;b.reward=reward;return reward;}
export function summon(save,count=1,rng=Math.random){if(![1,10].includes(count))throw Error('召唤次数无效');if(save.sq<count*3)throw Error('圣晶石不足，请通关特异点或免费试炼');save.sq-=count*3;const results=[];for(let i=0;i<count;i++){const roll=rng();let rarity=roll<.08?5:roll<.35?4:3;if(count===10&&i===9&&!results.some(s=>s.rarity>=4))rarity=4;if(count===10&&i===9&&!save.firstTenUsed)rarity=5;const pool=Object.values(BY_ID).filter(s=>s.rarity===rarity&&s.id!==1);const def=pool[Math.floor(rng()*pool.length)];const own=save.roster.find(s=>s.id===def.id);const fresh=!own;if(own){own.np=Math.min(5,own.np+1);save.embers+=3;}else save.roster.push({id:def.id,level:20,np:1});results.push({id:def.id,rarity:def.rarity,fresh});}save.summons+=count;if(count===10)save.firstTenUsed=true;return results;}
export function enhance(save,id){const s=save.roster.find(s=>s.id===id);if(!s)throw Error('尚未召唤此从者');if(s.level>=80)throw Error('已达到等级上限');const qp=1500+s.level*60;if(save.embers<3||save.qp<qp)throw Error('素材不足，请前往余烬中的试炼');save.embers-=3;save.qp-=qp;s.level=Math.min(80,s.level+5);return s;}
