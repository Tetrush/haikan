import { RULES } from './config.ts';
export type Tile = {id:number; kind:number; upgrade?:'red'|'gold'|'jade'};
export type Score = {total:number; base:number; points:number; han:number; fu:number; dora:number; yaku:string[]; complete:boolean; limit:string; bonus:number};
type Group={kind:'seq'|'trip'|'kan'|'pair'; t:number};
const terminal=(t:number)=>t>=27||t%9===0||t%9===8;
const honor=(t:number)=>t>=27;
const green=(t:number)=>[19,20,21,23,25,32].includes(t);
export const tileName=(t:number)=>t>=27?['東','南','西','北','白','發','中'][t-27]:['一','二','三','四','五','六','七','八','九'][t%9]+['萬','筒','索'][Math.floor(t/9)];
export const nextDora=(t:number)=>t<27?Math.floor(t/9)*9+(t%9+1)%9:t<31?27+(t-27+1)%4:31+(t-31+1)%3;
export function counts(ts:Tile[]){const a=Array(34).fill(0) as number[];for(const t of ts)a[t.kind]++;return a}
function partitions(c:number[], need:number, pair:boolean, g:Group[], out:Group[][]){
 const t=c.findIndex(v=>v>0);
 if(t===-1){if(need===0&&pair)out.push([...g]);return}
 const tryGroup=(ns:number[],group:Group,nn:number,np:boolean)=>{for(const x of ns)c[x]--;g.push(group);partitions(c,nn,np,g,out);g.pop();for(const x of ns)c[x]++};
 if(!pair&&c[t]>=2)tryGroup([t,t],{kind:'pair',t},need,true);
 if(need<=0)return;
 if(c[t]>=3)tryGroup([t,t,t],{kind:'trip',t},need-1,pair);
 if(t<27&&t%9<=6&&c[t+1]&&c[t+2])tryGroup([t,t+1,t+2],{kind:'seq',t},need-1,pair);
}
const memo=new Map<string,number>();
export function partial(c:number[]):number{
 const key=c.join('');const saved=memo.get(key);if(saved!==undefined)return saved;
 const t=c.findIndex(v=>v>0);if(t===-1)return 0;
 c[t]--;let best=partial(c);c[t]++;
 const opt=(ns:number[],p:number)=>{for(const x of ns)c[x]--;best=Math.max(best,p+partial(c));for(const x of ns)c[x]++};
 if(c[t]>=2)opt([t,t],65);
 if(c[t]>=3)opt([t,t,t],180);
 if(t<27){
  if(t%9<8&&c[t+1])opt([t,t+1],t%9===0||t%9===7?30:45);
  if(t%9<7&&c[t+2])opt([t,t+2],30);
  if(t%9<7&&c[t+1]&&c[t+2])opt([t,t+1,t+2],150);
 }
 if(memo.size>60000)memo.clear();memo.set(key,best);return best;
}
function points(h:number,fu:number,yakuman=0){
 if(yakuman)return {points:32000*yakuman,limit:yakuman>1?yakuman+'倍役満':'役満'};
 const raw=fu*2**(h+2);let b=raw,limit='';
 if(h>=13){b=8000;limit='数え役満'}else if(h>=11){b=6000;limit='三倍満'}else if(h>=8){b=4000;limit='倍満'}else if(h>=6){b=3000;limit='跳満'}else if(h>=5||raw>=2000){b=2000;limit='満貫'}
 return {points:Math.ceil(b*4/100)*100,limit};
}
export function score(hand:Tile[], locked:number[], indicators:Tile[], last?:number,extraHan=0):Score{
 const c=counts(hand), free=[...c];for(const t of locked)free[t]-=4;
 const base=Math.min(RULES.partialCap,partial(free)+locked.length*210);
 const dora=indicators.reduce((n,t)=>n+c[nextDora(t.kind)],0);
 const hs=hand.map(t=>t.kind), suit=new Set(hs.filter(t=>t<27).map(t=>Math.floor(t/9))), hasHonor=hs.some(honor);
 let best:Score={total:base,base,points:0,han:0,fu:0,dora,yaku:[],complete:false,limit:'',bonus:0};
 if(hand.length-locked.length!==14)return best;
 const accept=(yaku:string[],han:number,fu:number,yak=0)=>{const effectiveHan=han+dora+(yak||han+dora>=13?0:extraHan);const p=points(effectiveHan,fu,yak);const total=base+p.points;if(total>best.total)best={total,base,points:p.points,han:yak?0:effectiveHan,fu:yak?0:fu,dora,yaku,complete:true,limit:p.limit,bonus:0}};
 const common=(ys:string[])=>{let h=1;ys.push('門前清自摸和');if(hs.every(t=>!terminal(t))){ys.push('断么九');h++}if(suit.size===1){ys.push(hasHonor?'混一色':'清一色');h+=hasHonor?3:6}if(hs.every(terminal)){ys.push('混老頭');h+=2}return h};
 const special:number[]=[0,8,9,17,18,26,27,28,29,30,31,32,33];
 if(!locked.length&&special.every(t=>c[t]>=1)&&hs.every(terminal)){accept(['国士無双'],0,0,1);return best}
 const globalYak: string[]=[];
 if(hs.every(honor))globalYak.push('字一色');
 if(hs.every(t=>t<27&&terminal(t)))globalYak.push('清老頭');
 if(hs.every(green))globalYak.push('緑一色');
 if(!locked.length&&suit.size===1&&!hasHonor){const offset=Math.floor(hs[0]/9)*9;if(c[offset]>=3&&c[offset+8]>=3&&[1,2,3,4,5,6,7].every(x=>c[offset+x]>=1))globalYak.push('九蓮宝燈')}
 if(!locked.length&&c.filter(v=>v===2).length===7){if(globalYak.length)accept(globalYak,0,0,globalYak.length);else{const ys=['七対子'];accept(ys,2+common(ys),25)}}
 const groups:Group[][]=[];partitions([...free],4-locked.length,false,[],groups);
 const fixed:Group[]=locked.map(t=>({kind:'kan',t}));
 for(const g0 of groups){
  const g=[...g0,...fixed],pair=g.find(x=>x.kind==='pair')!, seq=g.filter(x=>x.kind==='seq'),trip=g.filter(x=>x.kind==='trip'||x.kind==='kan');
  const yak=[...globalYak];if(trip.length===4)yak.push('四暗刻');
  if(trip.filter(x=>x.t>=31).length===3)yak.push('大三元');
  const winds=trip.filter(x=>x.t>=27&&x.t<=30).length;
  if(winds===4)yak.push('大四喜');else if(winds===3&&pair.t>=27&&pair.t<=30)yak.push('小四喜');
  if(locked.length===4)yak.push('四槓子');
  if(yak.length){accept(yak,0,0,yak.length);continue}
  const validLast=last!==undefined&&free[last]>0?last:undefined;
  const possible=g0.filter(x=>validLast===undefined||(x.kind==='seq'?validLast>=x.t&&validLast<=x.t+2:x.t===validLast));
  for(const wg of possible.length?possible:g0){
   const ys:string[]=[];let h=common(ys),fu=22;
   const add=(n:string,v:number)=>{ys.push(n);h+=v};
   const value=(t:number)=>(t>=31?1:0)+(t===27?1:0)+(t===28?1:0); // east round, south seat
   for(const x of trip){if(value(x.t))add('役牌 '+tileName(x.t),value(x.t));fu+=(x.kind==='kan'?16:4)*(terminal(x.t)?2:1)}
   fu+=2*value(pair.t);
   const w=validLast===undefined?wg.t:validLast;
   const closed=wg.kind==='pair'||wg.kind==='seq'&&(w===wg.t+1||wg.t%9===0&&w===wg.t+2||wg.t%9===6&&w===wg.t);
   if(closed)fu+=2;
   if(seq.length===4&&!value(pair.t)&&wg.kind==='seq'&&!closed){add('平和',1);fu=20}
   const sc=Array(27).fill(0);for(const x of seq)sc[x.t]++;
   const repeats=sc.reduce((n,v)=>n+Math.floor(v/2),0);
   if(repeats>=2)add('二盃口',3);else if(repeats===1)add('一盃口',1);
   for(let n=0;n<7;n++)if(sc[n]&&sc[n+9]&&sc[n+18]){add('三色同順',2);break}
   for(let n=0;n<3;n++)if(sc[n*9]&&sc[n*9+3]&&sc[n*9+6]){add('一気通貫',2);break}
   for(let n=0;n<9;n++)if([n,n+9,n+18].every(t=>trip.some(x=>x.t===t))){add('三色同刻',2);break}
   if(trip.length===4)add('対々和',2);
   if(trip.length===3)add('三暗刻',2);
   if(locked.length===3)add('三槓子',2);
   if(trip.filter(x=>x.t>=31).length===2&&pair.t>=31)add('小三元',2);
   if(seq.length&&g.every(x=>x.kind==='seq'?x.t%9===0||x.t%9===6:terminal(x.t)))add(hasHonor?'混全帯么九':'純全帯么九',hasHonor?2:3);
   accept(ys,h,Math.ceil(fu/10)*10);
  }
 }
 return best;
}
