import assert from 'node:assert/strict';
import {RULES as C, BALANCE, BOSS_RELICS, TOTAL_STAGES} from './config.ts';
import { score, nextDora, type Tile } from './scoring.ts';
import { newGame, reduce, wholePool, damage, playerScore, inheritance, foresight, poolPrice, canSkip, canConfirm, combatScore, enemyTraits, endlessDepth, npcWinCap, clearedStages, enemy, enemyMaxLife, enemyIncomingDamage, canBuyDraw, healCombat, kanKinds, floorOf, battleOf, isBoss, rerollPrice, carryPrice, carrySurcharge, migrateInheritance, offered, needsCarryConfirmation, type Game } from './game.ts';
BALANCE.mode='baseline';
const tiles=(k:number[])=>k.map((kind,id)=>({id,kind}));
const hand=tiles([1,2,3,4,5,6,10,11,12,23,24,25,13,13]);
const h=score(hand,[],[],25);assert(h.complete);assert(h.yaku.includes('平和'));assert(h.yaku.includes('断么九'));assert.equal(h.points,2600);
assert.equal(score(hand.slice(0,13),[],[]).complete,false);
assert.equal(score(tiles([0,0,1,1,3,3,9,9,12,12,20,20,33,33]),[],[]).yaku.includes('七対子'),true);
assert.equal(score(tiles([0,8,9,17,18,26,27,28,29,30,31,32,33,33]),[],[]).points,32000);
assert.equal(nextDora(8),0);assert.equal(nextDora(30),27);assert.equal(nextDora(33),31);
const kan=score(tiles([31,31,31,31,1,2,3,10,11,12,23,24,25,13,13]),[31],[],25);assert(kan.complete);assert(kan.yaku.includes('役牌 白'));
assert.equal(damage(0),0);assert.equal(damage(7999),2);assert.equal(damage(8000),4);assert.equal(damage(16000),8);assert.equal(damage(1,true),3);assert.equal(damage(8000,true),6);assert.equal(damage(16000,true),12);
function check(g:Game){const a=wholePool(g);assert.equal(a.length,new Set(a.map(t=>t.id)).size,'duplicate tile');assert(a.every(t=>t.kind>=0&&t.kind<34));assert(g.gold>=0);if(['draw','discard','ready'].includes(g.phase)){assert(g.player.length-g.kan.length<=15);assert(g.player.length-g.kan.length>=13);assert(g.npc.length>=13&&g.npc.length<=14)}}
let maxStage=0, wins=0, steps=0, shopSeen=false, bossSeen=false;const cleared:number[]=[];const failed:number[]=[];
for(let seed=1;seed<=12;seed++){
 let g=newGame(seed);let battleDamage=0,rollTurn=-1,paidRolls=0;
 for(let i=0;i<2000;i++){
  steps++;check(g);maxStage=Math.max(maxStage,g.stage);
  if(g.resultPending){const snapshot=g.result;if(snapshot?.winner==='npc')battleDamage+=Math.min(snapshot.damage,snapshot.playerBefore??snapshot.damage);if(snapshot?.defeated){cleared.push(battleDamage);battleDamage=0}assert.equal(reduce(g,{type:'end'}),g);g=reduce(g,{type:'ackResult'});assert.deepEqual(g.result,snapshot);continue}
  if(g.phase==='won'||g.phase==='lost'){if(g.phase==='won')wins++;else failed.push(battleDamage);break}
  const originalLength=wholePool(g).length;
  if(g.phase==='bossReward'){bossSeen=true;assert(isBoss(g));assert(g.bossOffers.length===C.bossChoices);g=reduce(g,{type:'bossRelic',id:g.bossOffers.includes('boss-draw')?'boss-draw':g.bossOffers[0]});}
  else if(g.phase==='draw'){
    // Greedy strategy chooses the candidate yielding the strongest resulting hand.
    let best=g.offers[0],v=-1;
    for(const t of g.offers){const q=reduce(g,{type:'choose',id:t.id});const sc=q.phase==='discard'?Math.max(...q.player.map(d=>playerScore(reduce(q,{type:'discard',id:d.id})).total)):playerScore(q).total;if(sc>v){best=t;v=sc}}
    if(rollTurn!==g.totalTurns){rollTurn=g.totalTurns;paidRolls=0}
    if(g.freeRerolls>0)g=reduce(g,{type:'reroll'});
    else if(g.gold>=10&&paidRolls<2&&!playerScore(g).complete&&v<=playerScore(g).total){paidRolls++;g=reduce(g,{type:'reroll'})}
    else g=reduce(g,{type:'choose',id:best.id});
  }else if(g.phase==='discard'){
    let best=g.player[0],v=-1;for(const t of g.player){const q=reduce(g,{type:'discard',id:t.id});if(q===g)continue;const sc=playerScore(q).total;if(sc>v){v=sc;best=t}}g=reduce(g,{type:'discard',id:best.id});
  }else if(g.phase==='ready'){g=reduce(g,{type:'end'})}
  else if(g.phase==='route'){
    if(g.inherit<5&&g.gold>=4)g=reduce(g,{type:'level',which:'inherit'});
    if(g.vision<2&&g.gold>=4)g=reduce(g,{type:'level',which:'vision'});
    g=reduce(g,{type:'route',event:g.hp<70&&g.route.includes('heal')?'heal':g.route.includes('shop')?'shop':g.route.includes('heal')?'heal':g.route.includes('normal')?'normal':g.route[0]});
  }else if(g.phase==='shop'){
    shopSeen=true;const id=g.shopRelics[0];if(id)g=reduce(g,{type:'relic',id});
    const t=g.player.find(t=>!t.upgrade);if(t)g=reduce(g,{type:'upgrade',id:t.id,upgrade:'gold'});
    g=reduce(g,{type:'leaveShop'});
  }else if(g.phase==='inherit'){
    if(isBoss(g)){assert.equal(g.route.length,0);assert.equal(g.nextBattle,'normal');}
    if(g.inherit<5&&g.gold>=4)g=reduce(g,{type:'level',which:'inherit'});
    const quality=(t:Tile)=>g.player.filter(x=>x.id!==t.id).reduce((v,x)=>v+(x.kind===t.kind?8:t.kind<27&&Math.floor(x.kind/9)===Math.floor(t.kind/9)?Math.max(0,3-Math.abs(x.kind-t.kind)):0),0);
    const preview=g.forecast.map(t=>t.id);for(const t of [...g.player].sort((a,b)=>quality(b)-quality(a)) .slice(0,Array.from({length:inheritance(g)+1},(_,n)=>n).filter(n=>carryPrice(g,n)<=g.gold).at(-1)))g=reduce(g,{type:'carry',id:t.id});
    assert.deepEqual(g.forecast.map(t=>t.id),preview);
    const chosen=g.carry.slice(),expected=g.forecast.slice(0,13-chosen.length).map(t=>t.id);
    g=reduce(g,{type:'start'});assert(chosen.every(id=>g.player.some(t=>t.id===id)));assert(expected.every(id=>g.player.some(t=>t.id===id)));assert.equal(g.player.length,13);
  }
  assert.equal(wholePool(g).length,originalLength);check(g);
 }
}
console.log({steps,maxStage,wins,shopSeen,bossSeen,cleared:cleared.length,averageClearedDamage:cleared.reduce((a,b)=>a+b,0)/cleared.length,failed:failed.length,averageFailedDamage:failed.reduce((a,b)=>a+b,0)/failed.length,averageEncounterDamage:[...cleared,...failed].reduce((a,b)=>a+b,0)/(cleared.length+failed.length)});
assert(maxStage>=6);assert(shopSeen);
// Pool mutation, shared physical reservation and regeneration exercised directly.
let g=newGame(42);g.phase='shop';g.gold=100; const k=g.wall.find(t=>wholePool(g).filter(x=>x.kind===t.kind).length<6)!.kind;const old=wholePool(g).length;assert.equal(poolPrice(g,'add'),5);g=reduce(g,{type:'pool',kind:k,mode:'add'});assert.equal(g.gold,95);assert.equal(wholePool(g).length,old+1);assert.equal(poolPrice(g,'remove'),6);g=reduce(g,{type:'pool',kind:k,mode:'remove'});assert.equal(g.gold,89);assert.equal(wholePool(g).length,old);assert.equal(poolPrice(g,'add'),7);const invalid=reduce(g,{type:'pool',kind:99,mode:'add'});assert.equal(invalid,g);g.gold=0;assert.equal(reduce(g,{type:'pool',kind:k,mode:'add'}),g);check(g);
g=newGame(11);g.river=g.wall;g.wall=[];g=reduce(g,{type:'reroll'});assert(g.wall.length>0);assert.equal(g.river.length,0);check(g);
// Create controlled fixtures using real physical IDs from the shared pool.
function fixture(kinds:number[],offers:number[],phase:Game['phase']='draw'){
 const g=newGame(99);const pool=wholePool(g);const get=(kind:number)=>pool.splice(pool.findIndex(t=>t.kind===kind),1)[0];
 g.player=kinds.map(get);g.offers=offers.map(get);g.npc=pool.splice(0,13);g.dora=pool.splice(0,1);g.wall=pool;g.river=[];g.kan=[];g.turn=1;g.phase=phase;g.draws=phase==='ready'?0:1;g.last=kinds.at(-1);g.turnHadComplete=playerScore(g).complete;return g
}
const kinds=hand.map(t=>t.kind);
let q=fixture(kinds,[0,8,33]);const handIds=q.player.map(t=>t.id),skipId=q.offers[0].id;assert(canSkip(q));q=reduce(q,{type:'skip'});assert.deepEqual(q.player.map(t=>t.id),handIds);assert(q.river.some(t=>t.id===skipId));assert.equal(q.phase,'ready');check(q);
q=reduce(q,{type:'end'});assert.equal(q.draws,1,'maintaining a complete hand gives no bonus');
q=fixture(kinds,[0,8,33]);q=reduce(q,{type:'choose',id:q.offers[0].id});q=reduce(q,{type:'discard',id:q.player.find(t=>t.kind===2)!.id});assert(!playerScore(q).complete);q=reduce(q,{type:'end'});assert.equal(q.draws,2);assert(q.bonusTurn);check(q);
q=fixture(kinds,[0,8,33]);q.relics.push('flow');q=reduce(q,{type:'choose',id:q.offers[0].id});q=reduce(q,{type:'discard',id:q.player.find(t=>t.kind===2)!.id});q=reduce(q,{type:'end'});assert.equal(q.draws,3);
q=fixture(kinds.slice(0,13),[0,8,33]);assert(!canSkip(q));assert.equal(reduce(q,{type:'skip'}),q);
q=fixture([31,31,31,1,2,3,10,11,12,23,24,25,13,13],[31,8,33]);q=reduce(q,{type:'choose',id:q.offers[0].id});assert.equal(q.phase,'discard');assert(kanKinds(q).includes(31));const doraCount=q.dora.length;q=reduce(q,{type:'kan',kind:31});assert.equal(q.kan.length,1);assert.equal(q.dora.length,doraCount+1);assert.equal(q.phase,'draw');assert.equal(q.player.length-q.kan.length,14);q=reduce(q,{type:'choose',id:q.offers[0].id});assert.equal(q.phase,'discard');q=reduce(q,{type:'discard',id:q.player.find(t=>t.kind!==31)!.id});assert.equal(q.phase,'ready');check(q);
q=fixture([31,31,31,31,1,2,3,10,11,12,23,24,25,13],[],'ready');assert(kanKinds(q).includes(31));q=reduce(q,{type:'kan',kind:31});assert.equal(q.player.length-q.kan.length,13);assert(!canSkip(q));q=reduce(q,{type:'choose',id:q.offers[0].id});assert.equal(q.phase,'ready');assert.equal(q.player.length-q.kan.length,14);check(q);

// A deterministic winning fixture exercises transitions independent of bot luck.
function winning(stage:number,hp=39){
 const x=fixture([0,8,9,17,18,26,27,28,29,30,31,32,33,33],[],'ready');
 x.stage=stage;x.turn=3;x.npcHP=1;x.hp=hp;x.elite=false;
 return x;
}
assert.equal(TOTAL_STAGES,18);assert.equal(floorOf(7),2);assert.equal(battleOf(12),6);
q=winning(5);q=reduce(q,{type:'end'});assert(q.result?.defeated);assert.equal(q.stage,6);assert.equal(q.phase,'inherit');assert.equal(q.route.length,0);q=reduce(q,{type:'ackResult'});assert.equal(reduce(q,{type:'route',event:'elite'}),q);q=reduce(q,{type:'start'});assert(isBoss(q));assert(!q.elite);check(q);
q=winning(6);const poolSize=wholePool(q).length;q=reduce(q,{type:'end'});assert(q.result?.defeated);assert.equal(q.phase,'bossReward');assert.equal(q.hp,58);assert.equal(q.bossHeal,19);assert.equal(q.result?.bossHeal,19);assert.equal(q.bossOffers.length,3);const choice=q.bossOffers[0];assert.equal(reduce(q,{type:'bossRelic',id:choice}),q,'result blocks reward until acknowledged');q=reduce(q,{type:'ackResult'});
const unoffered=BOSS_RELICS.find(x=>!q.bossOffers.includes(x.id))!.id;assert.equal(reduce(q,{type:'bossRelic',id:unoffered}),q);q=reduce(q,{type:'bossRelic',id:choice});assert(q.relics.includes(choice));assert.equal(q.stage,7);assert.equal(q.phase,'route');assert.equal(wholePool(q).length,poolSize);assert.equal(q.bossOffers.length,0);assert.equal(reduce(q,{type:'bossRelic',id:choice}),q);check(q);
q=winning(12,100);q.relics.push(choice);q=reduce(q,{type:'end'});assert.equal(q.hp,100);assert(!q.bossOffers.includes(choice));assert.equal(q.bossHeal,0);
q=winning(TOTAL_STAGES,1);q=reduce(q,{type:'end'});assert.equal(q.phase,'bossReward');assert.equal(q.hp,31);q=reduce(q,{type:'ackResult'});q=reduce(q,{type:'bossRelic',id:q.bossOffers[0]});assert.equal(q.phase,'won');
q=fixture(kinds,[0,8,33]);q.relics.push('boss-draw','boss-reroll','boss-offers');q=reduce(q,{type:'skip'});q=reduce(q,{type:'end'});assert.equal(q.draws,2);assert.equal(offered(q),5);assert.equal(q.offers.length,5);assert.equal(q.freeRerolls,1);q.gold=0;assert.equal(rerollPrice(q),0);q=reduce(q,{type:'reroll'});assert.equal(q.freeRerolls,0);assert.equal(q.gold,0);assert.equal(reduce(q,{type:'reroll'}),q);q=reduce(q,{type:'skip'});assert.equal(q.draws,1);assert.equal(q.freeRerolls,0);q=reduce(q,{type:'skip'});q=reduce(q,{type:'end'});assert.equal(q.freeRerolls,1);check(q);
q=fixture(kinds,[0,8,33]);q.inherit=5;q.relics.push('legacy','boss-carry');assert.equal(inheritance(q),10);const normal=playerScore(q).total;q.relics.push('boss-score');assert.equal(playerScore(q).total,Math.floor(normal*1.3));
q=winning(4,50);q.relics.push('boss-leech');q=reduce(q,{type:'end'});assert.equal(q.hp,50.5,'overkill should not heal more than actual HP removed');assert.equal(q.result?.leech,0.5);
// Empty carry is legal, but UI asks for confirmation when a usable slot exists.
q=newGame(123);q.phase='inherit';q.inherit=0;assert(!needsCarryConfirmation(q));q.inherit=1;assert(needsCarryConfirmation(q));q.carry=[q.player[0].id];assert(!needsCarryConfirmation(q));q.carry=[];q.resultPending=true;assert(!needsCarryConfirmation(q));q.resultPending=false;q.phase='route';assert(!needsCarryConfirmation(q));q.phase='inherit';q.inherit=0;q.relics.push('boss-carry');assert(needsCarryConfirmation(q));
// High score differences compound exponentially; retain the current balance rule.
assert.equal(damage(119000,true),49152);assert.equal(damage(128000,true),196608);
console.log('All assertions passed.');
// v0.5 economy and relic interactions
q=newGame(50);q.gold=100;q.stage=7;assert.equal(rerollPrice(q),3);
q=reduce(q,{type:'reroll'});assert.equal(q.gold,97);assert.equal(rerollPrice(q),4);
q=reduce(q,{type:'reroll'});assert.equal(q.gold,93);assert.equal(rerollPrice(q),5);
q=reduce(q,{type:'choose',id:q.offers[0].id});q=reduce(q,{type:'end'});assert.equal(rerollPrice(q),3);
q.relics.push('boss-ancestor','boss-reroll');q.freeRerolls=1;assert.equal(rerollPrice(q),0);
q=reduce(q,{type:'reroll'});assert.equal(rerollPrice(q),4);
q=reduce(q,{type:'reroll'});assert.equal(rerollPrice(q),5);
assert.equal(carryPrice(q,2),0);assert.equal(carryPrice(q,5),6);assert.equal(carryPrice(q,10),81);
q.relics.push('boss-carry');assert.equal(carryPrice(q,10),81,'boss-carry increases capacity but does not discount');q.relics.push('bag');assert.equal(carryPrice(q,10),65);
q=winning(5);q=reduce(q,{type:'end'});q=reduce(q,{type:'ackResult'});q.inherit=5;q.gold=14;for(const t of q.player.slice(0,5))q=reduce(q,{type:'carry',id:t.id});assert.equal(carryPrice(q),15);assert.equal(reduce(q,{type:'start'}),q);q.gold=15;q=reduce(q,{type:'start'});assert.equal(q.gold,0);check(q);
q=winning(1,50);q.relics.push('wallet','restraint','hourglass');q=reduce(q,{type:'end'});assert.equal(q.result?.early,27);assert((q.result?.gold??0)>=12);
q=fixture(kinds,[0,8,33]);q.relics.push('first-win');q.hp=50;q=reduce(q,{type:'skip'});assert.equal(q.hp,52.5);q=reduce(q,{type:'end'});q=reduce(q,{type:'skip'});assert.equal(q.hp,52.5);
q=fixture(kinds,[0,8,33]);const plain=playerScore(q);q.relics.push('boss-blessing');assert.equal(playerScore(q).han,plain.han+2);
q=winning(4);q.relics.push('boss-blessing');assert.equal(playerScore(q).points,32000);
q=newGame(43);q.phase='shop';q.gold=100;q.shopRelics=['merchant','vessel','doll'];q=reduce(q,{type:'relic',id:'merchant'});assert.equal(q.gold,80);q=reduce(q,{type:'relic',id:'vessel'});assert.equal(q.gold,60);assert.equal(q.hp,115);
q=fixture(kinds,[0,8,33]);q.relics.push('boss-opening');q=reduce(q,{type:'skip'});q=reduce(q,{type:'end'});assert.equal(q.draws,3);
console.log('v0.5 economy/relic assertions passed.');

// All unselected offers are placed in the river; only recycle on depletion.
q=newGame(550);q.gold=100000;const allIds=wholePool(q).map(t=>t.id).sort((a,b)=>a-b);
const beforeHand=q.player.map(t=>t.id),beforeTurn=q.turn,beforeDraws=q.draws;
while(q.wall.length>=q.offers.length){
 const ids=q.offers.map(t=>t.id),riverIds=q.river.map(t=>t.id),beforeWall=q.wall.length,beforeGold=q.gold,cost=rerollPrice(q);
 q=reduce(q,{type:'reroll'});
 assert.equal(q.gold,beforeGold-cost);assert.equal(q.wall.length,beforeWall-ids.length);
 assert.deepEqual(q.river.map(t=>t.id),[...riverIds,...ids]);
 assert(ids.every(id=>!q.wall.some(t=>t.id===id)&&!q.offers.some(t=>t.id===id)));
 assert.deepEqual(q.player.map(t=>t.id),beforeHand);assert.equal(q.turn,beforeTurn);assert.equal(q.draws,beforeDraws);check(q);
}
const riverBefore=new Set([...q.river,...q.offers,...q.wall].map(t=>t.id));
q=reduce(q,{type:'reroll'});assert.equal(q.river.length,0);assert(q.wall.length>0);assert(q.log.some(s=>s.includes('山牌枯渇')));
assert(q.offers.every(t=>riverBefore.has(t.id)));assert.deepEqual(wholePool(q).map(t=>t.id).sort((a,b)=>a-b),allIds);
q.freeRerolls=1;const freeDiscard=q.offers.map(t=>t.id),freeGold=q.gold;q=reduce(q,{type:'reroll'});assert.equal(q.gold,freeGold);assert.equal(q.freeRerolls,0);assert(freeDiscard.every(id=>q.river.some(t=>t.id===id)));check(q);
q=newGame(551);q.gold=100;q.river=q.wall;q.wall=[];q=reduce(q,{type:'reroll'});assert.equal(q.river.length,0);assert(q.wall.length>0);check(q);
console.log('v0.6 all candidates and regeneration assertions passed.');

// v0.5.2: cap, progressive premium, discount ordering, save migration.
q=newGame(501);q.gold=200;q.inherit=5;
assert.equal(inheritance(q),5);assert.equal(reduce(q,{type:'level',which:'inherit'}),q);
assert.deepEqual(Array.from({length:11},(_,n)=>carryPrice(q,n)),[0,1,3,6,10,15,40,52,66,82,100]);
assert.equal(carrySurcharge(6),19);assert.equal(carrySurcharge(10),45);
q.relics=['legacy'];assert.equal(inheritance(q),7);
q.relics=['boss-carry'];assert.equal(inheritance(q),8);
q.relics=['legacy','boss-carry'];assert.equal(inheritance(q),10);
q.relics.push('boss-ancestor');
assert.deepEqual(Array.from({length:11},(_,n)=>carryPrice(q,n)),[0,0,0,1,3,6,29,39,51,65,81]);
q.relics.push('bag');assert.equal(carryPrice(q,6),24);assert.equal(carryPrice(q,9),52);assert.equal(carryPrice(q,10),65);
q=winning(5);q=reduce(q,{type:'end'});q=reduce(q,{type:'ackResult'});q.inherit=5;q.relics=['legacy'];q.gold=39;
for(const t of q.player.slice(0,6))q=reduce(q,{type:'carry',id:t.id});
assert.equal(carryPrice(q),40);assert.equal(reduce(q,{type:'start'}),q);q.gold=40;q=reduce(q,{type:'start'});assert.equal(q.gold,0);check(q);
q=newGame(502);q.inherit=9;q.gold=10;q.carry=q.player.slice(0,9).map(t=>t.id);q.phase='inherit';
assert.equal(reduce(q,{type:'start'}),q,'over-cap start rejected');
const migrated=migrateInheritance(q);assert.equal(migrated.inherit,5);assert.equal(migrated.gold,154);assert.equal(migrated.carry.length,5);assert.equal(q.inherit,9);assert.equal(migrateInheritance(migrated),migrated);
q.relics=['legacy','boss-carry'];assert.equal(migrateInheritance(q).carry.length,9);
console.log('v0.5.2 inheritance cap, pricing, discounts and migration assertions passed.');

// v0.6 confirmation, independent break, score, invariants and shared recovery.
q=fixture(kinds,[0,8,33]);const raw=playerScore(q).total,oldTiles=[...q.player,...q.offers].map(t=>t.id),oldGold=q.gold;
assert(canConfirm(q));q=reduce(q,{type:'confirmWin'});assert.equal(q.playerBank,raw);assert.equal(q.playerMultiplier,1.5);assert.equal(q.playerWins,1);assert.equal(q.gold,oldGold);assert.equal(q.turn,1);assert.equal(q.draws,1);assert.equal(q.player.length,14);assert(oldTiles.every(id=>q.river.some(t=>t.id===id)));assert.equal(q.turnHadComplete,playerScore(q).complete);assert.equal(combatScore(q,'player').total,raw+Math.floor(playerScore(q).total*1.5));check(q);
q=fixture(kinds,[],'ready');q.playerBank=3000;q.playerMultiplier=3;q.playerWins=3;q=reduce(q,{type:'confirmWin'});assert.equal(q.playerBank,3000+Math.floor(raw*3));assert.equal(q.playerMultiplier,3);assert.equal(q.draws,0);assert.equal(q.phase,'ready');assert(!q.bonusTurn);q=reduce(q,{type:'end'});assert.equal(q.draws,1);
q=fixture(kinds,[0,8,33]);const skipAll=q.offers.map(t=>t.id);q=reduce(q,{type:'skip'});assert(skipAll.every(id=>q.river.some(t=>t.id===id)));
q=fixture(kinds,[0,8,33]);const unchosen=q.offers.slice(1).map(t=>t.id);q=reduce(q,{type:'choose',id:q.offers[0].id});assert(unchosen.every(id=>q.river.some(t=>t.id===id)));assert.equal(reduce(q,{type:'confirmWin'}),q);
q=fixture(kinds,[],'ready');q.turn=3;q.npcHP=100;q.playerMultiplier=1.5;const pBefore=combatScore(q,'player');q=reduce(q,{type:'end'});assert.deepEqual(q.result?.playerParts,pBefore);assert.equal(q.playerBank,0);assert.equal(q.playerMultiplier,1.5);
q=fixture(kinds,[],'ready');q.stage=11;q.npcBank=1234;q.npcMultiplier=2;assert.equal(enemyTraits(q).fixed,8000);assert.equal(combatScore(q,'npc').fixed,8000);assert.equal(combatScore(q,'npc').total,1234+combatScore(q,'npc').hand+8000);
q=fixture(kinds,[],'ready');q.hp=50;q.recovered=18;assert.equal(healCombat(q,5),2);assert.equal(q.hp,52);assert.equal(healCombat(q,10),0);q.hp=99;q.recovered=0;assert.equal(healCombat(q,10),1);assert.equal(q.recovered,1);
// NPC with a guaranteed complete hand; empty choice step is avoided using a real shared pool.
q=fixture([0,8,9,17,18,26,27,28,29,30,31,32,33,33],[],'ready');
const available=[...q.npc,...q.wall];q.npc=kinds.map(k=>available.splice(available.findIndex(t=>t.kind===k),1)[0]);q.wall=available;q.npcLast=25;q.stage=1;
q=reduce(q,{type:'end'});assert.equal(q.npcWins,1);assert(q.npcBank>0);assert.equal(q.npcMultiplier,1.5);assert.equal(q.npc.length,14);check(q);
q=winning(5);q.playerMultiplier=1.5;q.playerBank=7000;q.playerWins=1;q.recovered=20;q=reduce(q,{type:'end'});q=reduce(q,{type:'ackResult'});q=reduce(q,{type:'start'});assert.equal(q.playerBank,0);assert.equal(q.npcBank,0);assert.equal(q.playerMultiplier,1);assert.equal(q.recovered,0);
console.log('v0.6 bank, traits, recovery and reset assertions passed.');
// Confirming a kan hand releases all physical tiles, not only 14 logical tiles.
q=fixture([31,31,31,31,1,2,3,10,11,12,23,24,25,13,13],[],'ready');q.kan=[31];
assert(canConfirm(q));const kanIds=q.player.map(t=>t.id),oldDora=q.dora.map(t=>t.id);q=reduce(q,{type:'confirmWin'});
assert.equal(q.kan.length,0);assert.equal(q.player.length,14);assert(kanIds.every(id=>q.river.some(t=>t.id===id)));assert.deepEqual(q.dora.map(t=>t.id),oldDora);check(q);
// NPC high score banks without fixed pressure bonus, and growth trait multiplies the rate.
q=fixture([0,8,9,17,18,26,27,28,29,30,31,32,33,33],[],'ready');q.stage=8;
const pool2=[...q.npc,...q.wall];q.npc=[0,0,0,1,2,3,4,5,6,7,8,8,8,4].map(k=>pool2.splice(pool2.findIndex(t=>t.kind===k),1)[0]);q.wall=pool2;q.npcLast=4;q.npcMultiplier=1.5;
assert.equal(enemyTraits(q).growth,1);q.stage=14;assert.equal(enemyTraits(q).growth,1.1);
q=reduce(q,{type:'end'});assert.equal(q.npcWins,1);assert.equal(q.npcMultiplier,1.5*1.5*1.1);assert(q.npcBank>=12000);check(q);
q=winning(6,40);q.recovered=20;q.relics.push('boss-leech');q=reduce(q,{type:'end'});assert.equal(q.result?.leech,0);assert.equal(q.result?.bossHeal,18);assert.equal(q.hp,58);
console.log('v0.6 physical kan release, NPC growth and boss recovery exception passed.');

// New configuration and combat-only effects.
BALANCE.mode='combined';
q=newGame(42);q.stage=7;assert.equal(enemy(q).draws,2);assert.equal(enemyMaxLife(q),10);
q.stage=8;assert.equal(enemyTraits(q).damageFactor,.7);assert.equal(enemyIncomingDamage(q,8),5);assert.equal(enemyIncomingDamage(q,1),1);assert.equal(enemyIncomingDamage(q,0),0);
q=winning(8);q.npcHP=1000000;const oldNpcHP=q.npcHP;q=reduce(q,{type:'end'});assert.equal(q.result?.winner,'player');assert.equal(oldNpcHP-q.npcHP,q.result?.damage);assert.equal(q.result?.damage,enemyIncomingDamage(q,damage(Math.abs(q.result!.player-q.result!.npc),true)));
q=newGame(43);q.stage=10;assert.equal(enemyTraits(q).rerollTax,1);q.gold=100;const taxPrice=rerollPrice(q);assert.equal(taxPrice,4);q=reduce(q,{type:'reroll'});assert.equal(q.gold,96);assert.equal(rerollPrice(q),5);q.freeRerolls=1;assert.equal(rerollPrice(q),0);
q=newGame(44);q.stage=16;q.turn=3;assert.equal(combatScore(q,'npc').fixed,1500);q.turn=9;assert.equal(combatScore(q,'npc').fixed,4500);q.npcMultiplier=3;assert.equal(combatScore(q,'npc').fixed,4500);
q.stage=17;assert.equal(combatScore(q,'npc').fixed,8000);q.stage=18;assert.equal(enemyMaxLife(q),48);assert.equal(enemyTraits(q).growth,1.1);assert.equal(enemyMaxLife(q,true),48);
q=newGame(45);q.stage=15;assert.equal(enemy(q).offers,4);assert.equal(enemy(q).draws,2);
q=newGame(46);q.gold=20;const n=q.draws;assert(!canBuyDraw(q));assert.equal(reduce(q,{type:'buyDraw'}),q);BALANCE.buyDraw=true;assert(canBuyDraw(q));q=reduce(q,{type:'buyDraw'});assert.equal(q.gold,12);assert.equal(q.draws,n+1);assert(!canBuyDraw(q));assert.equal(reduce(q,{type:'buyDraw'}),q);check(q);BALANCE.buyDraw=false;
console.log('v0.6.1 enemy profile, HP, defense, pressure, tax and optional draw assertions passed.');
// Profile-specific enemy settlement inside multi-draw turns preserves the physical pool.
q=fixture([0,8,9,17,18,26,27,28,29,30,31,32,33,33],[],'ready');q.stage=7;
const pool3=[...q.npc,...q.wall];q.npc=kinds.map(k=>pool3.splice(pool3.findIndex(t=>t.kind===k),1)[0]);q.wall=pool3;q.npcLast=25;
const ids3=wholePool(q).map(t=>t.id).sort((a,b)=>a-b);
q=reduce(q,{type:'end'});assert(q.npcWins>=1);assert(q.npcBank>0);assert.equal(q.npcBroken,false);assert.deepEqual(wholePool(q).map(t=>t.id).sort((a,b)=>a-b),ids3);check(q);
BALANCE.buyDraw=true;q=fixture(kinds,[0,8,33]);q.gold=30;q=reduce(q,{type:'buyDraw'});q=reduce(q,{type:'confirmWin'});assert(q.boughtDraw);assert.equal(q.draws,2);assert(!canBuyDraw(q));assert.equal(q.gold,22);check(q);BALANCE.buyDraw=false;
console.log('v0.6.1 multi-draw NPC banking and purchase persistence passed.');

// v0.6.2 healing rebalance: fractional HP, healing sources, and maximum HP.
q=winning(6,99.5);q=reduce(q,{type:'end'});assert.equal(q.hp,100);assert.equal(q.result?.bossHeal,0.5);
q=winning(1,50);q.player[0].upgrade='jade';q.player[1].upgrade='jade';q=reduce(q,{type:'end'});assert.equal(q.hp,51);assert.equal(q.recovered,1);
q=winning(1,50);q.player[0].upgrade='jade';q=reduce(q,{type:'end'});assert.equal(q.hp,50.5);assert.equal(q.recovered,0.5);
q=newGame(43);q.stage=2;q.phase='route';q.route=['heal','normal'];q.hp=50.5;q=reduce(q,{type:'route',event:'heal'});assert.equal(q.hp,65.5);
q=newGame(43);q.stage=2;q.phase='route';q.route=['heal','normal'];q.hp=99.5;q=reduce(q,{type:'route',event:'heal'});assert.equal(q.hp,100);
q=winning(5,50.5);q.relics.push('boss-elixir');q=reduce(q,{type:'end'});q=reduce(q,{type:'ackResult'});q=reduce(q,{type:'start'});assert.equal(q.hp,55.5);assert.equal(q.recovered,5);
q=fixture(kinds,[],'ready');q.hp=50;q.recovered=19.5;assert.equal(healCombat(q,2.5),0.5);assert.equal(q.hp,50.5);assert.equal(q.recovered,20);
console.log('v0.6.2 fractional recovery, rest, jade, elixir and boss cap assertions passed.');

// v0.7 endless: old clear state, campaign boundary, preserved resources, unbounded progression.
BALANCE.mode='combined';
q=winning(TOTAL_STAGES,70);q.relics.push('lens','boss-carry');q.gold=200;q.inherit=5;q.vision=4;
q=reduce(q,{type:'end'});assert.equal(q.phase,'bossReward');assert.equal(reduce(q,{type:'continueEndless'}),q);
q=reduce(q,{type:'ackResult'});assert.equal(reduce(q,{type:'skipBossReward'}),q);
q=reduce(q,{type:'bossRelic',id:q.bossOffers[0]});assert.equal(q.phase,'won');assert.equal(clearedStages(q),18);
const saved=JSON.parse(JSON.stringify(q)) as Game, oldIds=wholePool(saved).map(t=>t.id).sort((a,b)=>a-b);
q=reduce(saved,{type:'continueEndless'});assert.equal(q.stage,19);assert.equal(q.phase,'route');assert.equal(clearedStages(q),18);
assert.equal(q.hp,saved.hp);assert.equal(q.gold,saved.gold);assert.equal(q.inherit,saved.inherit);assert.equal(q.vision,saved.vision);assert.deepEqual(q.relics,saved.relics);assert.deepEqual(q.player,saved.player);assert.deepEqual(wholePool(q).map(t=>t.id).sort((a,b)=>a-b),oldIds);
assert.equal(reduce(q,{type:'continueEndless'}),q);assert.equal(endlessDepth(q),1);assert.equal(npcWinCap(q),3.3);assert.equal(q.forecast.length,13);
if(q.route.includes('normal'))q=reduce(q,{type:'route',event:'normal'});else if(q.route.includes('elite'))q=reduce(q,{type:'route',event:'elite'});else{q=reduce(q,{type:'route',event:'heal'});q=reduce(q,{type:'route',event:'normal'})}
assert.equal(q.phase,'inherit');q=reduce(q,{type:'carry',id:q.player[0].id});q=reduce(q,{type:'start'});assert.equal(q.phase,'draw');assert.equal(q.npcHP,enemyMaxLife(q));check(q);
for(let i=1;i<=6;i++){
 const base={...q,stage:12+i};
 const floor4={...q,stage:18+i},floor5={...q,stage:24+i};
 assert.equal(enemy(floor4).hp,Math.ceil(enemy(base).hp*1.15));
 assert.equal(enemy(floor5).hp,Math.ceil(enemy(base).hp*1.15**2));
 assert.equal(enemyTraits(floor4).fixed,enemyTraits(base).fixed+4000);
 assert.equal(enemyTraits(floor5).fixed,enemyTraits(base).fixed+8000);
 assert.equal(npcWinCap(base),3);assert.equal(npcWinCap(floor5),3.6);
 assert.equal(enemy(floor4).offers,enemy(base).offers);assert.equal(enemy(floor4).draws,enemy(base).draws);
}
q=winning(23,75);q=reduce(q,{type:'end'});assert.equal(q.stage,24);assert.equal(q.phase,'inherit');assert.equal(clearedStages(q),23);
q=winning(24,50);q=reduce(q,{type:'end'});assert.equal(q.phase,'bossReward');assert.equal(clearedStages(q),24);
q=reduce(q,{type:'ackResult'});q=reduce(q,{type:'bossRelic',id:q.bossOffers[0]});assert.equal(q.stage,25);assert.equal(q.phase,'route');check(q);
q=winning(84,50);q.relics=BOSS_RELICS.map(r=>r.id);q.playerBank=1_000_000;q=reduce(q,{type:'end'});assert.equal(q.phase,'bossReward');assert.equal(q.bossOffers.length,0);assert.equal(reduce(q,{type:'skipBossReward'}),q);
q=reduce(q,{type:'ackResult'});q=reduce(q,{type:'skipBossReward'});assert.equal(q.stage,85);assert.equal(q.phase,'route');assert.equal(clearedStages(q),84);check(q);
q=winning(25,1);q.npcBank=1_000_000;q=reduce(q,{type:'end'});assert.equal(q.phase,'lost');assert.equal(clearedStages(q),24);assert.equal(reduce(q,{type:'continueEndless'}),q);
q.stage=60000;assert(Number.isFinite(enemy(q).hp));assert(Number.isFinite(combatScore(q,'npc').total));
console.log('v0.7 campaign continuation, endless scaling, resource conservation, boss exhaustion and defeat assertions passed.');
