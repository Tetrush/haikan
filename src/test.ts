import assert from 'node:assert/strict';
import { score, nextDora, type Tile } from './scoring.ts';
import { newGame, reduce, wholePool, damage, playerScore, inheritance, foresight, poolPrice, canSkip, kanKinds, type Game } from './game.ts';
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
let maxStage=0, wins=0, steps=0, shopSeen=false, healSeen=false;const cleared:number[]=[];const failed:number[]=[];
for(let seed=1;seed<=12;seed++){
 let g=newGame(seed);let battleDamage=0;
 for(let i=0;i<850;i++){
  steps++;check(g);maxStage=Math.max(maxStage,g.stage);
  if(g.resultPending){const snapshot=g.result;if(snapshot?.winner==='npc')battleDamage+=Math.min(snapshot.damage,snapshot.playerBefore??snapshot.damage);if(snapshot?.defeated){cleared.push(battleDamage);battleDamage=0}assert.equal(reduce(g,{type:'end'}),g);g=reduce(g,{type:'ackResult'});assert.deepEqual(g.result,snapshot);continue}
  if(g.phase==='won'||g.phase==='lost'){if(g.phase==='won')wins++;else failed.push(battleDamage);break}
  const originalLength=wholePool(g).length;
  if(g.phase==='draw'){
    // Greedy strategy chooses the candidate yielding the strongest resulting hand.
    let best=g.offers[0],v=-1;
    for(const t of g.offers){const q=reduce(g,{type:'choose',id:t.id});const sc=q.phase==='discard'?Math.max(...q.player.map(d=>playerScore(reduce(q,{type:'discard',id:d.id})).total)):playerScore(q).total;if(sc>v){best=t;v=sc}}
    if(g.gold>=2&&g.turn%4===0&&i%3===0)g=reduce(g,{type:'reroll'});else g=reduce(g,{type:'choose',id:best.id});
  }else if(g.phase==='discard'){
    let best=g.player[0],v=-1;for(const t of g.player){const q=reduce(g,{type:'discard',id:t.id});if(q===g)continue;const sc=playerScore(q).total;if(sc>v){v=sc;best=t}}g=reduce(g,{type:'discard',id:best.id});
  }else if(g.phase==='ready'){g=reduce(g,{type:'end'})}
  else if(g.phase==='route'){
    if(g.inherit<3&&g.gold>=4)g=reduce(g,{type:'level',which:'inherit'});
    if(g.vision<2&&g.gold>=4)g=reduce(g,{type:'level',which:'vision'});
    g=reduce(g,{type:'route',event:g.route.includes('shop')?'shop':g.route.includes('heal')?'heal':g.route.includes('normal')?'normal':g.route[0]});
  }else if(g.phase==='shop'){
    shopSeen=true;const id=g.shopRelics[0];if(id)g=reduce(g,{type:'relic',id});
    const t=g.player.find(t=>!t.upgrade);if(t)g=reduce(g,{type:'upgrade',id:t.id,upgrade:'gold'});
    g=reduce(g,{type:'leaveShop'});
  }else if(g.phase==='inherit'){
    const preview=g.forecast.map(t=>t.id);for(const t of g.player.slice(0,inheritance(g)))g=reduce(g,{type:'carry',id:t.id});
    assert.deepEqual(g.forecast.map(t=>t.id),preview);
    const chosen=g.carry.slice(),expected=g.forecast.slice(0,13-chosen.length).map(t=>t.id);
    g=reduce(g,{type:'start'});assert(chosen.every(id=>g.player.some(t=>t.id===id)));assert(expected.every(id=>g.player.some(t=>t.id===id)));assert.equal(g.player.length,13);
  }
  assert.equal(wholePool(g).length,originalLength);check(g);
 }
}
console.log({steps,maxStage,wins,shopSeen,cleared:cleared.length,averageClearedDamage:cleared.reduce((a,b)=>a+b,0)/cleared.length,failed:failed.length,averageFailedDamage:failed.reduce((a,b)=>a+b,0)/failed.length,averageEncounterDamage:[...cleared,...failed].reduce((a,b)=>a+b,0)/(cleared.length+failed.length)});
assert.equal(maxStage,6);assert(wins>0);assert(shopSeen);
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
console.log('All assertions passed.');
