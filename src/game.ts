import { RULES as C, RELICS, BOSS_RELICS, TOTAL_STAGES, ENDLESS, ENEMIES, ENEMY_TRAITS, TRAIT_FIXED, TRAIT_GROWTH, BALANCE, BASE_TRAIT, PROFILE_TRAITS, FLOOR_HP_FACTORS, BOSS_HP_FACTORS, type EnemyTrait, type RelicId, type NormalRelicId, type BossRelicId } from './config.ts';
import { type Tile, type Score, score, tileName, counts, partial } from './scoring.ts';
export type Event = 'normal'|'elite'|'heal'|'shop';
export type Phase = 'draw'|'discard'|'ready'|'route'|'shop'|'inherit'|'bossReward'|'won'|'lost';
export type Result = {turn:number;player:number;npc:number;damage:number;winner:'player'|'npc'|'draw';gold:number;early:number; reward?:number; stage?:number; enemyName?:string; playerBefore?:number; playerAfter?:number; npcBefore?:number; npcAfter?:number; defeated?:boolean; bossHeal?:number; leech?:number; playerParts?:CombatScore; npcParts?:CombatScore};
export type CombatScore = {bank:number; hand:number; multiplier:number; fixed:number; total:number};
export type Game = {
 boughtDraw?:boolean; playerBank:number; npcBank:number; playerMultiplier:number; npcMultiplier:number; playerWins:number; npcWins:number; recovered:number; npcCompleteSince?:number;
 seed:number; nextId:number; stage:number; turn:number; hp:number; gold:number; inherit:number; vision:number; relics:RelicId[];
 wall:Tile[]; river:Tile[]; player:Tile[]; npc:Tile[]; offers:Tile[]; dora:Tile[]; forecast:Tile[]; carry:number[];
 kan:number[]; last?:number; npcLast?:number; phase:Phase; draws:number; npcHP:number; npcMax:number; elite:boolean;
 route:Event[]; nextBattle:'normal'|'elite'; supportUsed:boolean; shopRelics:NormalRelicId[]; log:string[]; result?:Result; peak:number; totalTurns:number; notice:string; shopBought:string[]; resultPending?:boolean; turnHadComplete?:boolean; npcBroken?:boolean; bonusTurn?:boolean; poolEdits?:number; bossOffers:BossRelicId[]; freeRerolls:number; bossHeal:number; paidRerolls?:number; paidSinceCompare?:number; firstComplete?:boolean; dollUsed?:boolean; comebackTurn?:number;
};
const log=(g:Game,s:string)=>{g.log.unshift(s);g.log=g.log.slice(0,24);g.notice=s};
function rnd(g:Game){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296}
function shuffle<T>(g:Game,a:T[]){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(g)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function weighted<T extends {weight:number}>(g:Game,items:readonly T[],n:number):T[]{
 const pool=[...items],out:T[]=[];
 while(pool.length&&out.length<n){let r=rnd(g)*pool.reduce((v,x)=>v+x.weight,0);let i=0;while(i<pool.length-1&&(r-=pool[i].weight)>=0)i++;out.push(pool.splice(i,1)[0]);}
 return out;
}
function take(g:Game):Tile|undefined{if(!g.wall.length&&g.river.length){g.wall=shuffle(g,g.river);g.river=[];log(g,'山牌枯渇：河をシャッフルしました。')}return g.wall.pop()}
function takeN(g:Game,n:number){const a:Tile[]=[];for(let i=0;i<n;i++){const t=take(g);if(t)a.push(t);else break}return a}
function returnWall(g:Game,a:Tile[]){g.wall.push(...a);shuffle(g,g.wall)}
export const has=(g:Game,id:RelicId)=>g.relics.includes(id);
export const floorOf=(stage:number)=>Math.floor((stage-1)/C.stages)+1;
export const battleOf=(stage:number)=>(stage-1)%C.stages+1;
export const isBoss=(g:Game)=>battleOf(g.stage)===C.stages;
export const endlessDepth=(g:Game)=>Math.max(0,floorOf(g.stage)-C.floors);
export const npcWinCap=(g:Game)=>C.winCap+endlessDepth(g)*ENDLESS.winCapPerFloor;
export const clearedStages=(g:Game)=>g.phase==='won'||g.phase==='bossReward'?g.stage:Math.max(0,g.stage-1);
export function enemyTraits(g:Game):EnemyTrait{
 const i=battleOf(g.stage)-1,f=Math.min(floorOf(g.stage),C.floors),t=ENEMY_TRAITS[i],extra=endlessDepth(g)*ENDLESS.fixedPerFloor;
 const baseline={...BASE_TRAIT,label:ENEMIES[i].title,bankAt:t.bankAt,patience:t.patience,fixed:f>=t.fixedFromFloor?TRAIT_FIXED:0,growth:f>=t.growthFromFloor?TRAIT_GROWTH:1};
 if(BALANCE.mode==='baseline'||BALANCE.mode==='hp')return {...baseline,fixed:baseline.fixed+extra};
 const profile={...BASE_TRAIT,...PROFILE_TRAITS[f-1][i],bankEachDraw:f>=2};
 if(BALANCE.mode==='refined'){
  if(f===1&&i===5){profile.bankAt=8000;profile.patience=6}
  if(f===3&&i===2){profile.extraDraws=0;profile.extraOffers=3}
  if(f===3&&i===4){profile.extraDraws=0;profile.extraOffers=2}
 }
 if(BALANCE.mode==='strong'&&f>=2){
  // A stress test: more construction pressure, particularly in final floor.
  profile.extraOffers+=1;
  if(f===3&&i!==1&&i!==3)profile.extraDraws=Math.max(1,profile.extraDraws);
 }
 return {...profile,fixed:profile.fixed+extra};
}
export const enemy=(g:Game)=>{
 const actualFloor=floorOf(g.stage),f=Math.min(actualFloor,C.floors),e=ENEMIES[battleOf(g.stage)-1],t=enemyTraits(g);
 const name=isBoss(g)?(['石塔の守護者','九門の番人','牌環の主'][f-1]??'牌環の主'):e.name;
 const hpBalance=['hp','combined','strong','refined'].includes(BALANCE.mode);
 // Apply boss factors INSTEAD OF normal floor factors, avoiding double inflation.
 const hpFactor=hpBalance?(isBoss(g)?(BALANCE.mode==='refined'?[1,1.25,2][f-1]:BOSS_HP_FACTORS[f-1]):FLOOR_HP_FACTORS[f-1]):1;
 const baseHp=Math.ceil(Math.ceil(e.hp*(1+(f-1)*C.floorHpStep))*hpFactor*t.extraHp);
 const hp=Math.min(ENDLESS.safeMaxHp,Math.ceil(baseHp*ENDLESS.hpGrowth**endlessDepth(g)));
 return {...e,offers:e.offers+t.extraOffers+(f>=2?C.npcExtraOffersFloor2:0),draws:e.draws+t.extraDraws+(f>=3?C.npcExtraDrawsFloor3:0),name,title:isBoss(g)?'フロアボス':t.label,hp,reward:Math.ceil(e.reward*(1+(actualFloor-1)*C.floorRewardStep))};
};
export const enemyMaxLife=(g:Game,elite=g.elite)=>Math.ceil(enemy(g).hp*(elite&&!isBoss(g)?C.eliteHealthMultiplier:1));
export const enemyIncomingDamage=(g:Game,raw:number)=>raw<=0?0:Math.max(1,Math.floor(raw*enemyTraits(g).damageFactor));
export const inheritance=(g:Game)=>Math.min(C.bossCarryCap,Math.min(g.inherit,C.inheritCosts.length)+(has(g,'legacy')?2:0)+(has(g,'boss-carry')?C.bossCarry:0));
// One-time migration of v0.5.1 saves: refund the removed upgrade levels
// and keep only the selected tiles that fit the new cap.
export function migrateInheritance(g:Game):Game{
 const oldLevel=g.inherit,level=Math.min(oldLevel,C.inheritCosts.length);
 const legacyCosts=[4,6,8,12,16,22,30,40,52];
 const refund=legacyCosts.slice(level,oldLevel).reduce((sum,cost)=>sum+cost,0);
 const max=inheritance({...g,inherit:level});
 const carry=g.carry.slice(0,max);
 if(level===oldLevel&&carry.length===g.carry.length)return g;
 const next={...g,inherit:level,gold:g.gold+refund,carry,log:[...g.log]};
 log(next,'継承仕様更新：上限を調整'+(refund?'／廃止レベルの費用 '+refund+'G を返還':''));
 return next;
}
export const needsCarryConfirmation=(g:Game)=>g.phase==='inherit'&&!g.resultPending&&inheritance(g)>0&&g.player.length>0&&g.carry.length===0;
export const foresight=(g:Game)=>Math.min(13,g.vision+(has(g,'oracle')?3:0));
export const offered=(g:Game)=>C.offers+(has(g,'lens')?1:0)+(has(g,'boss-offers')?C.bossExtraOffers:0)+(has(g,'comeback')&&g.comebackTurn===g.turn?2:0);
export const extraDraws=(g:Game,turn=g.turn)=>(has(g,'boss-draw')&&((turn-1)%BALANCE.bossDrawEvery===0)?C.bossExtraDraw:0)+(has(g,'boss-opening')&&turn<=3?2:0);
export const rerollPrice=(g:Game)=>g.freeRerolls>0?0:C.reroll+floorOf(g.stage)-1+(g.paidRerolls??0)*C.rerollIncrease+(has(g,'boss-ancestor')?1:0)+(has(g,'boss-economy')?1:0)+enemyTraits(g).rerollTax;
export const carrySurcharge=(n:number)=>(C.carryCosts[n]??Infinity)-n*(n+1)/2;
export const carryPrice=(g:Game,n=g.carry.length)=>{
 const k=Math.max(0,n-(has(g,'boss-ancestor')?2:0)),total=k*(k+1)/2+carrySurcharge(n);
 return has(g,'bag')?Math.ceil(total*4/5):total;
};
export const shopPrice=(g:Game,cost:number)=>Math.ceil(cost*(has(g,'merchant')?.8:1));
export const maxLife=(g:Game)=>C.life+(has(g,'vessel')?15:0);
export const interest=(g:Game)=>Math.min(C.interestCap+(has(g,'compound')?2:0)+(has(g,'boss-economy')?5:0),Math.floor(g.gold/C.interestStep));
export function healCombat(g:Game,amount:number){
 const actual=Math.max(0,Math.min(amount,maxLife(g)-g.hp,C.recoveryCap-g.recovered));
 g.hp+=actual;g.recovered+=actual;return actual;
}
function grant(g:Game,id:RelicId){g.relics.push(id);if(id==='vessel')g.hp+=15}

export const target=(g:Game)=>enemy(g).target+(g.elite?C.eliteTargetExtra:0);
export const lockedIds=(g:Game)=>new Set(g.kan.flatMap(k=>g.player.filter(t=>t.kind===k).slice(0,4).map(t=>t.id)));
export function playerScore(g:Game):Score{
 const s=score(g.player,g.kan,g.dora,g.last,has(g,'boss-blessing')?BALANCE.bossBlessingHan:0);
 let total=s.total+g.player.filter(t=>t.upgrade==='red').length*C.redBonus;
 if(has(g,'tempo')&&g.turn<=C.tempoTurns)total+=C.tempoBonus;
 if(s.complete&&has(g,'pairs')&&s.yaku.includes('七対子'))total+=3000;
 if(s.complete&&has(g,'tricolor')&&s.yaku.includes('三色同順'))total+=3000;
 if(has(g,'triplets'))total+=counts(g.player).filter(n=>n>=3).length*500;
 if(has(g,'dora-score'))total+=s.dora*500;
 if(s.complete&&has(g,'dragon'))total=Math.floor(total*C.dragonMultiplier);
 if(s.complete&&has(g,'boss-score'))total=Math.floor(total*C.bossScore);
 if(!s.complete)total=Math.min(C.partialCap,total);
 return {...s,total,bonus:total-s.total};
}
export function npcScore(g:Game):Score{
 const s=score(g.npc,[],g.dora,g.npcLast);
 const pressure=Math.max(0,Math.floor((g.turn-target(g))/C.compareEvery))*C.enrage;
 const bonus=pressure+Math.floor(g.turn/C.compareEvery)*enemyTraits(g).pressure+(g.elite?C.eliteScore:0);
 return {...s,total:s.total+bonus,bonus};
}
export function combatScore(g:Game,side:'player'|'npc'):CombatScore{
 const player=side==='player',s=player?playerScore(g):score(g.npc,[],g.dora,g.npcLast);
 const bank=player?g.playerBank:g.npcBank,multiplier=player?g.playerMultiplier:g.npcMultiplier;
 const fixed=player?0:npcScore(g).bonus+enemyTraits(g).fixed;
 const hand=Math.floor(s.total*multiplier);
 return {bank,hand,multiplier,fixed,total:bank+hand+fixed};
}
export const canConfirm=(g:Game)=>!g.resultPending&&['draw','ready'].includes(g.phase)&&playerScore(g).complete;
function markComplete(g:Game){
 if(playerScore(g).complete){g.turnHadComplete=true;if(!g.firstComplete){g.firstComplete=true;if(has(g,'first-win')){const h=healCombat(g,C.firstWinHeal);if(h)log(g,'癒やしの勾玉：初和了回復 +'+h+' HP')}}}
}
function confirmPlayer(g:Game){
 const points=Math.floor(playerScore(g).total*g.playerMultiplier);
 g.playerBank+=points;g.playerWins++;g.playerMultiplier=Math.min(C.winCap,g.playerMultiplier*C.winGrowth);
 g.river.push(...g.player,...g.offers);g.player=[];g.offers=[];g.kan=[];g.last=undefined;
 const ext=g as Game & {previousLast?:number;drawnId?:number};delete ext.previousLast;delete ext.drawnId;
 g.player=takeN(g,14);g.last=g.player.at(-1)?.kind;
 g.turnHadComplete=false;markComplete(g);
 log(g,'和了確定 +'+points+'点／次回倍率 ×'+g.playerMultiplier+'／再配牌');
 if(g.draws>0)openOffers(g);else g.phase='ready';
}
function maybeConfirmNpc(g:Game){
 const s=score(g.npc,[],g.dora,g.npcLast);
 if(!s.complete){g.npcCompleteSince=undefined;return}
 g.npcCompleteSince??=g.turn;
 const t=enemyTraits(g);
 if(s.total<t.bankAt&&g.turn-g.npcCompleteSince<t.patience)return;
 const points=Math.floor(s.total*g.npcMultiplier);
 g.npcBank+=points;g.npcWins++;g.npcMultiplier=Math.min(npcWinCap(g),g.npcMultiplier*C.winGrowth*t.growth);
 g.river.push(...g.npc);g.npc=takeN(g,14);g.npcLast=g.npc.at(-1)?.kind;
 g.npcCompleteSince=undefined;g.npcBroken=false;log(g,enemy(g).name+' 和了確定 +'+points+'点');
}
export function damage(diff:number,mismatch=false){return diff<=0?0:(mismatch?C.mismatchDamage:C.baseDamage)*2**Math.min(20,Math.floor(diff/C.damageStep))}
export function poolPrice(g:Game,mode:'add'|'remove'){return shopPrice(g,(mode==='add'?C.addPrice:C.removePrice)+(g.poolEdits??0)*C.poolEditIncrease)}
export function winReward(diff:number){return diff<=0?0:C.winGold+Math.floor(diff/C.damageStep)}
function openOffers(g:Game){g.offers=takeN(g,offered(g));g.phase=g.offers.length?'draw':'ready';if(!g.offers.length)g.draws=0}
function openTurn(g:Game,broken=false){
 g.bonusTurn=broken;g.turnHadComplete=playerScore(g).complete;
 g.draws=(broken?(has(g,'flow')?3:C.drawBonus):1)+extraDraws(g);
 g.paidRerolls=0;g.boughtDraw=false;g.freeRerolls=has(g,'boss-reroll')?C.bossFreeRerolls:0;
 openOffers(g);
}
function npcWeight(g:Game,a:Tile[],last?:number){
 const sc=score(a,[],g.dora,last),c=counts(a);
 const e=enemy(g), quality=partial(c);
 const suitable=e.suit>=0?a.filter(t=>t.kind>=27||Math.floor(t.kind/9)===e.suit).length:0;
 const diversity=c.filter(n=>n>0).length;
 return sc.complete?1800+Math.log2(sc.points+1)*160+quality*.15+suitable*14 : quality*2.4+suitable*(g.stage>=3?35:0)+diversity*1.2 ;
}
function npcDeal(g:Game){
 // NPC initial hand draws from the shared wall, with a configurable bias toward its archetype.
 const e=enemy(g);const preferred=e.suit>=0?e.suit:Math.floor(rnd(g)*3);
 const template=[0,1,2,3,4,5,6,7,8,3,3,4,4].map(n=>preferred*9+n);
 for(let i=0;i<13;i++){
  let t:Tile|undefined;
  if(i<e.seed+(g.elite?2:0)){const k=template[i];const j=g.wall.findIndex(x=>x.kind===k);if(j>=0)t=g.wall.splice(j,1)[0]}
  t??=take(g);if(t)g.npc.push(t);
 }
 // Give the NPC a proper 14-tile hand on its first turn, same as the player.
}
function npcTurn(g:Game){
 const was=score(g.npc,[],g.dora,g.npcLast).complete,winsBefore=g.npcWins;
 const n=Math.max(enemy(g).draws,g.npcBroken?2:1)+(g.elite&&g.turn%3===0?1:0);
 for(let step=0;step<n;step++){
  const opts=takeN(g,enemy(g).offers+(g.elite?1:0));if(!opts.length)return;
  let best=-Infinity,bestIdx=0,discard=-1;
  for(let oi=0;oi<opts.length;oi++){
   const hand=[...g.npc,opts[oi]];
   if(hand.length<=14){const v=npcWeight(g,hand,opts[oi].kind);if(v>best){best=v;bestIdx=oi;discard=-1};continue}
   for(let i=0;i<hand.length;i++){
    const next=hand.filter((_,j)=>i!==j);const last=i===hand.length-1?g.npcLast:opts[oi].kind;
    const v=npcWeight(g,next,last);if(v>best){best=v;bestIdx=oi;discard=i}
   }
  }
  const chosen=opts[bestIdx];g.npc.push(chosen);g.river.push(...opts.filter((_,j)=>j!==bestIdx));
  if(discard>=0){const d=g.npc.splice(discard,1)[0];g.river.push(d);if(d.id!==chosen.id)g.npcLast=chosen.kind}else g.npcLast=chosen.kind;
  if(enemyTraits(g).bankEachDraw)maybeConfirmNpc(g);
 }
 g.npcBroken=was&&g.npcWins===winsBefore&&!score(g.npc,[],g.dora,g.npcLast).complete;
 if(!enemyTraits(g).bankEachDraw)maybeConfirmNpc(g);
}
function startBattle(g:Game,kind:'normal'|'elite'){
 if(g.forecast.length){
  const keep=g.player.filter(t=>g.carry.includes(t.id)),f=g.forecast.slice(0,13-keep.length);
  returnWall(g,[...g.player.filter(t=>!g.carry.includes(t.id)),...g.forecast.slice(f.length)]);
  g.player=[...keep,...f];g.forecast=[];g.carry=[];
 }else g.player=takeN(g,13);
 g.npc=[];g.kan=[];g.last=undefined;g.npcLast=undefined;g.dora=takeN(g,C.initialDora+(has(g,'fortune')?1:0));
 g.paidSinceCompare=0;g.firstComplete=false;g.comebackTurn=0;
 g.playerBank=0;g.npcBank=0;g.playerMultiplier=1;g.npcMultiplier=1;g.playerWins=0;g.npcWins=0;g.recovered=0;g.npcCompleteSince=undefined;
 if(has(g,'boss-elixir'))healCombat(g,C.bossElixirHeal);
 g.elite=kind==='elite'&&!isBoss(g);g.turn=1;g.npcMax=enemyMaxLife(g);g.npcHP=g.npcMax;
 g.supportUsed=false;g.route=[];g.result=undefined;g.resultPending=false;g.npcBroken=false;g.shopBought=[];npcDeal(g);log(g,enemy(g).name+'との対局開始');openTurn(g);
}
export function newGame(seed=(Date.now()>>>0)):Game{
 const g:Game={playerBank:0,npcBank:0,playerMultiplier:1,npcMultiplier:1,playerWins:0,npcWins:0,recovered:0,seed,nextId:136,stage:1,turn:1,hp:C.life,gold:C.initialGold,inherit:0,vision:0,relics:[],wall:Array.from({length:136},(_,id)=>({id,kind:Math.floor(id/4)})),river:[],player:[],npc:[],offers:[],dora:[],forecast:[],carry:[],kan:[],phase:'ready',draws:0,npcHP:0,npcMax:0,elite:false,route:[],nextBattle:'normal',supportUsed:false,shopRelics:[],log:[],peak:0,totalTurns:0,notice:'',shopBought:[],poolEdits:0,bossOffers:[],freeRerolls:0,bossHeal:0};
 shuffle(g,g.wall);startBattle(g,'normal');return g;
}
function chooseRoute(g:Game){
 if(isBoss(g)){g.route=[];g.nextBattle='normal';g.phase='inherit';return}
 g.route=g.supportUsed?['normal','elite']:shuffle<Event>(g,['normal','elite','heal','shop']).slice(0,2);
 g.phase='route';
}
function finishBattle(g:Game){
 const early=Math.floor(Math.max(0,Math.floor((target(g)-g.turn)/C.compareEvery))*C.earlyGold*(has(g,'hourglass')?1.5:1));
 const reward=Math.floor((enemy(g).reward+(g.elite?C.eliteReward:0))*(has(g,'boss-elixir')?.75:1));g.gold+=early+reward;
 if(g.result){g.result.early=early;g.result.reward=reward;g.result.defeated=true;}
 log(g,'撃破！ 基本報酬 +'+reward+'G／早期撃破 +'+early+'G');
 if(g.elite){const available=RELICS.filter(r=>!has(g,r.id));if(available.length){const r=weighted(g,available,1)[0];grant(g,r.id);log(g,'エリート報酬：'+r.name)}}
 if(isBoss(g)){
  const missing=maxLife(g)-g.hp;const heal=Math.min(missing,Math.ceil(missing*C.bossHeal));g.hp+=heal;g.bossHeal=heal;
  if(g.result){g.result.bossHeal=heal;g.result.playerAfter=g.hp}
  log(g,'フロアボス撃破！ ライフ +'+heal+' HP');
  g.bossOffers=weighted(g,BOSS_RELICS.filter(r=>!has(g,r.id)),C.bossChoices).map(r=>r.id);
  g.phase='bossReward';g.route=[];return;
 }
 advanceBattle(g);
}
function advanceBattle(g:Game){
 returnWall(g,[...g.npc,...g.river,...g.dora,...g.offers]);g.npc=[];g.river=[];g.dora=[];g.offers=[];g.kan=[];
 g.forecast=takeN(g,13);g.carry=[];g.stage++;g.supportUsed=false;chooseRoute(g);
}
function compare(g:Game){
 const player=playerScore(g),npc=npcScore(g),playerParts=combatScore(g,'player'),npcParts=combatScore(g,'npc');const p=playerParts.total,n=npcParts.total,diff=p-n;
 const playerBefore=g.hp,npcBefore=g.npcHP;
 const winner=diff>0?'player':diff<0?'npc':'draw';
 let dmg=damage(Math.abs(diff),(player.complete||g.playerWins>0)!==(npc.complete||g.npcWins>0));
 if(winner==='npc'){const factor=(has(g,'guard')?C.guardMultiplier:1)*(has(g,'resolve')&&g.hp<=30?.7:1);dmg=Math.max(1,Math.floor(dmg*factor));g.comebackTurn=g.turn+1;}
 if(winner==='player'){dmg=enemyIncomingDamage(g,dmg);g.npcHP=Math.max(0,g.npcHP-dmg);}
 if(winner==='npc'){g.hp=Math.max(0,g.hp-dmg);if(!g.hp&&has(g,'doll')&&!g.dollUsed){g.hp=1;g.dollUsed=true;log(g,'身代わり人形：致死ダメージを回避')}}
 const income=g.turn<=target(g)?C.income+interest(g):0;
 const reward=winner==='player'?winReward(diff)+g.player.filter(t=>t.upgrade==='gold').length*C.goldBonus+(has(g,'wallet')?2:0)+(has(g,'restraint')&&!(g.paidSinceCompare??0)?3:0):0;
 let leech=0;
 if(winner==='player'){
  healCombat(g,g.player.filter(t=>t.upgrade==='jade').length*C.jadeBonus);
  if(has(g,'boss-leech')){leech=healCombat(g,Math.ceil((npcBefore-g.npcHP)*C.bossLeech*2)/2);if(leech)log(g,'血玉の盃：ライフ +'+leech+' HP')}
 }
 g.paidSinceCompare=0;g.gold+=income+reward;g.result={turn:g.turn,player:p,npc:n,damage:dmg,winner,gold:income+reward,early:0,stage:g.stage,enemyName:enemy(g).name,playerBefore,playerAfter:g.hp,npcBefore,npcAfter:g.npcHP,leech,playerParts,npcParts};g.resultPending=true;
 log(g,'第'+g.turn+'ターン比較：'+(winner==='player'?'勝利 −'+dmg+' NPC HP':winner==='npc'?'敗北 −'+dmg+' HP':'引き分け')+' / +'+(income+reward)+'G');
 if(g.hp<=0){g.phase='lost';return true}
 if(g.npcHP<=0){finishBattle(g);return true}
 return false;
}
export type Action =
 {type:'continueEndless'}|{type:'skipBossReward'}|{type:'buyDraw'}|{type:'confirmWin'}|{type:'bossRelic';id:BossRelicId}|{type:'ackResult'}|{type:'skip'}|{type:'choose';id:number}|{type:'discard';id:number}|{type:'reroll'}|{type:'end'}|{type:'kan';kind:number}|{type:'level';which:'inherit'|'vision'}|
 {type:'route';event:Event}|{type:'carry';id:number}|{type:'start'}|{type:'leaveShop'}|{type:'relic';id:RelicId}|
 {type:'upgrade';id:number;upgrade:NonNullable<Tile['upgrade']>}|{type:'pool';kind:number;mode:'add'|'remove'};
export const canBuyDraw=(g:Game)=>BALANCE.buyDraw&&!g.resultPending&&g.phase==='draw'&&!g.boughtDraw&&g.gold>=BALANCE.buyDrawPrice;
export function canSkip(g:Game){return g.phase==='draw'&&g.player.length-g.kan.length===14&&g.offers.length>0&&!g.resultPending}
export function kanKinds(g:Game){const size=g.player.length-g.kan.length;if(g.resultPending||!['ready','draw','discard'].includes(g.phase)||size<14||size>15||g.kan.length>=C.maxKan||g.wall.length+g.river.length+g.offers.length<(g.dora.length<C.maxDora?2:1))return [];return counts(g.player).flatMap((v,i)=>v>=4&&!g.kan.includes(i)?[i]:[])}
function doneDraw(g:Game){markComplete(g);g.draws=Math.max(0,g.draws-1);if(g.draws>0)openOffers(g);else g.phase='ready'}
export function reduce(old:Game,a:Action):Game{
 if(old.resultPending&&a.type!=='ackResult')return old;
 const g:Game=structuredClone(old);
 const combat=['draw','discard','ready'].includes(g.phase);
 switch(a.type){
 case 'buyDraw':if(!canBuyDraw(g))return old;g.gold-=BALANCE.buyDrawPrice;g.draws++;g.boughtDraw=true;log(g,'追加ツモ購入：−'+BALANCE.buyDrawPrice+'G');break;
 case 'confirmWin':if(!canConfirm(g))return old;confirmPlayer(g);break;
 case 'bossRelic':{
  if(g.phase!=='bossReward'||!g.bossOffers.includes(a.id)||has(g,a.id))return old;
  const r=BOSS_RELICS.find(x=>x.id===a.id);if(!r)return old;
  grant(g,a.id);g.bossOffers=[];log(g,'ボスレリック獲得：'+r.name);
  if(g.stage===TOTAL_STAGES){g.phase='won';break}
  advanceBattle(g);break;
 }
 case 'continueEndless':{
  if(g.phase!=='won'||g.stage!==TOTAL_STAGES||g.hp<=0)return old;
  advanceBattle(g);log(g,'エンドレスモード開始：フロア4');break;
 }
 case 'skipBossReward':{
  if(g.phase!=='bossReward'||g.stage<=TOTAL_STAGES||g.bossOffers.length||BOSS_RELICS.some(r=>!has(g,r.id)))return old;
  advanceBattle(g);break;
 }
 case 'ackResult':if(!g.resultPending)return old;g.resultPending=false;break;
 case 'skip':{if(!canSkip(g))return old;const n=g.offers.length;g.river.push(...g.offers);g.offers=[];log(g,'ツモスキップ：候補'+n+'枚を河へ');doneDraw(g);break}
 case 'choose':{
  if(g.phase!=='draw')return old;const t=g.offers.find(x=>x.id===a.id);if(!t)return old;
  g.player.push(t);g.river.push(...g.offers.filter(x=>x.id!==a.id));g.offers=[];
  const previous=g.last;g.last=t.kind;
  if(g.player.length-g.kan.length>14){g.phase='discard'; // Remember previous completion tile on a candidate discard.
   (g as Game & {previousLast?:number;drawnId?:number}).previousLast=previous;(g as Game & {drawnId?:number}).drawnId=t.id;
  }else doneDraw(g);break}
 case 'discard':{
  if(g.phase!=='discard'||lockedIds(g).has(a.id))return old;const i=g.player.findIndex(x=>x.id===a.id);if(i<0)return old;
  const d=g.player.splice(i,1)[0];g.river.push(d);
  const ext=g as Game & {previousLast?:number;drawnId?:number};if(d.id===ext.drawnId)g.last=ext.previousLast;
  doneDraw(g);break}
 case 'reroll':{
  if(g.phase!=='draw'||!g.offers.length||g.gold<rerollPrice(g))return old;const cost=rerollPrice(g);g.gold-=cost;if(cost===0)g.freeRerolls--;else{g.paidRerolls=(g.paidRerolls??0)+1;g.paidSinceCompare=(g.paidSinceCompare??0)+1;}
  const n=g.offers.length;g.river.push(...g.offers);g.offers=[];
  log(g,'リロール：候補'+n+'枚を河へ（'+cost+'G）');
  openOffers(g);break}
 case 'end':{
  if(g.phase!=='ready')return old;npcTurn(g);g.peak=Math.max(g.peak,combatScore(g,'player').total);g.totalTurns++;
  if(g.turn%C.compareEvery===0&&compare(g))break;
  if(g.turn>=C.maxTurn){g.hp=0;g.phase='lost';log(g,'対局制限ターンに到達。');break}
  const broken=!!g.turnHadComplete&&!playerScore(g).complete;g.turn++;openTurn(g,broken);break}
 case 'kan':{
  if(!kanKinds(g).includes(a.kind))return old;
  const previousPhase=g.phase;const queued=g.draws;
  if(g.offers.length){g.river.push(...g.offers);g.offers=[]}
  g.kan.push(a.kind);if(has(g,'kan-gold'))g.gold+=3;if(g.dora.length<C.maxDora){const d=take(g);if(d)g.dora.push(d)}
  g.draws=previousPhase==='discard'?queued:queued+1;openOffers(g);log(g,tileName(a.kind)+'を暗槓。ドラ追加・嶺上ツモ');break}
 case 'level':{
  if(!combat&&!['route','shop','inherit'].includes(g.phase)||g.phase==='discard')return old;
  const cost=(a.which==='inherit'?C.inheritCosts:C.visionCosts)[g[a.which]];
  if(cost===undefined||g.gold<cost)return old;g.gold-=cost;g[a.which]++;log(g,(a.which==='inherit'?'継承':'先見')+' Lv.'+g[a.which]);break}
 case 'route':{
  if(g.phase!=='route'||isBoss(g)||!g.route.includes(a.event))return old;
  if(a.event==='heal'){g.hp=Math.min(maxLife(g),g.hp+C.heal);g.supportUsed=true;log(g,'休息：ライフ回復');chooseRoute(g)}
  else if(a.event==='shop'){g.phase='shop';g.supportUsed=true;g.shopRelics=weighted(g,RELICS.filter(r=>!has(g,r.id)),3).map(r=>r.id);g.shopBought=[]}
  else {g.nextBattle=a.event;g.phase='inherit'}break}
 case 'carry':{
  if(!['route','shop','inherit'].includes(g.phase)||!g.player.some(t=>t.id===a.id))return old;
  if(g.carry.includes(a.id))g.carry=g.carry.filter(id=>id!==a.id);else if(g.carry.length<inheritance(g))g.carry.push(a.id);else return old;break}
 case 'start':if(g.phase!=='inherit'||g.carry.length>inheritance(g)||g.gold<carryPrice(g))return old;if(g.carry.length){const fee=carryPrice(g);g.gold-=fee;log(g,'継承 '+g.carry.length+'枚：−'+fee+'G')}startBattle(g,g.nextBattle);break;
 case 'leaveShop':if(g.phase!=='shop')return old;chooseRoute(g);break;
 case 'relic':{
  if(g.phase!=='shop'||!g.shopRelics.some(id=>id===a.id)||has(g,a.id))return old;
  const r=RELICS.find(x=>x.id===a.id)!;const cost=shopPrice(g,r.price);if(g.gold<cost)return old;g.gold-=cost;grant(g,r.id);log(g,r.name+'を購入');break}
 case 'upgrade':{
  if(g.phase!=='shop'||g.gold<shopPrice(g,C.upgradePrice))return old;const t=g.player.find(x=>x.id===a.id);if(!t||t.upgrade)return old;
  t.upgrade=a.upgrade;g.gold-=shopPrice(g,C.upgradePrice);log(g,tileName(t.kind)+'を強化');break}
 case 'pool':{
  if(g.phase!=='shop'||a.kind<0||a.kind>33)return old;
  const all=[...g.wall,...g.player,...g.forecast,...g.npc,...g.river,...g.dora,...g.offers];
  const cost=poolPrice(g,a.mode);
  if(a.mode==='add'){if(g.gold<cost||all.filter(t=>t.kind===a.kind).length>=C.maxCopies)return old;g.gold-=cost;g.wall.push({id:g.nextId++,kind:a.kind});shuffle(g,g.wall);log(g,tileName(a.kind)+'を山に追加')}
  else{const i=g.wall.findIndex(t=>t.kind===a.kind);if(g.gold<cost||all.length<=C.minPool||i<0)return old;g.gold-=cost;g.wall.splice(i,1);log(g,tileName(a.kind)+'を山から除外')}g.poolEdits=(g.poolEdits??0)+1;break}
 }
 return g;
}
export const wholePool=(g:Game)=>[...g.wall,...g.river,...g.player,...g.npc,...g.offers,...g.dora,...g.forecast];
export const price=(g:Game,w:'inherit'|'vision')=>(w==='inherit'?C.inheritCosts:C.visionCosts)[g[w]];
