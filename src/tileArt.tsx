import React from 'react';
type Mark={x:number;y:number;red?:boolean;angle?:number};
const m=(x:number,y:number,red=false,angle=0):Mark=>({x,y,red,angle});
const grid=(xs:number[],ys:number[],isRed:(x:number,y:number)=>boolean=()=>false)=>ys.flatMap(y=>xs.map(x=>m(x,y,isRed(x,y))));
const bamboo:Record<number,Mark[]>={
 2:[m(24,17),m(24,43)],
 3:[m(24,10),m(24,30),m(24,50)],
 4:grid([15,33],[17,43]),
 5:[m(13,12),m(35,12),m(24,30,true),m(13,48),m(35,48)],
 6:grid([15,33],[10,30,50]),
 7:[m(24,10,true),...grid([10,24,38],[30,50])],
 8:[...([15,45].flatMap(y=>[m(8,y,false,-23),m(18,y,false,23),m(30,y,false,-23),m(40,y,false,23)]))],
 9:grid([10,24,38],[10,30,50],x=>x===24),
};
const circles:Record<number,Mark[]>={
 2:[m(24,16),m(24,44,true)],
 3:[m(13,12),m(24,30,true),m(35,48)],
 4:grid([14,34],[17,43]),
 5:[m(13,12),m(35,12),m(24,30,true),m(13,48),m(35,48)],
 6:grid([15,33],[10,30,50],(_,y)=>y===10),
 7:[m(10,9),m(24,17),m(38,25),...grid([15,33],[40,53],()=>true)],
 8:grid([15,33],[8,23,38,53]),
 9:grid([10,24,38],[10,30,50],(_,y)=>y===30),
};
const GREEN='#296c43', RED='#a73631', BLUE='#245b68';
function Bird(){return <svg className="tile-art" viewBox="0 0 48 60" aria-hidden="true">
 <path d="M25 39Q19 48 8 53L15 42 4 45 14 34 5 29 20 29Z" fill={GREEN} stroke="#1a4f35" strokeWidth="1.2"/>
 <path d="M19 33C12 26 17 17 23 15C24 7 29 4 34 10C40 9 42 15 39 19L33 22C40 31 35 44 24 46C14 45 12 39 19 33Z" fill="#347c4e" stroke="#1a4f35" strokeWidth="1.3"/>
 <path d="M23 28Q13 28 17 39Q23 46 31 34Q31 28 23 28Z" fill="#e8c989" stroke="#1d6743" strokeWidth="1.4"/>
 <path d="M20 32Q25 35 29 31M19 36Q24 39 27 36" fill="none" stroke={GREEN} strokeWidth="1.2"/>
 <path d="M34 11L36 3 29 8 26 3 27 12" fill={RED}/><path d="M39 14L46 17 39 19" fill={RED}/>
 <circle cx="34" cy="14" r="2.2" fill="#fdf2d6"/><circle cx="34.5" cy="14" r="1.1" fill="#142b20"/>
 <path d="M25 44L23 50M29 44L31 50M19 50H26M28 50H34" stroke={RED} strokeWidth="1.7" strokeLinecap="round"/>
 <path d="M10 53Q26 48 40 52" stroke={RED} strokeWidth="2" strokeLinecap="round" fill="none"/>
 </svg>}
function Stem({mark}:{mark:Mark}){const color=mark.red?RED:GREEN;return <g transform={`translate(${mark.x} ${mark.y}) rotate(${mark.angle||0}) scale(${mark.angle?0.82:1})`}>
 <rect x="-3.5" y="-7.8" width="7" height="15.6" rx="2.4" fill={color}/><path d="M-2.8 -3H2.8M-2.8 3H2.8" stroke="#f1e7cc" strokeWidth="1.1"/><path d="M-1.3 -6V-4.2M-1.3 -.8V1.2M-1.3 5V6.6" stroke="#fff6de" strokeOpacity=".65" strokeWidth=".75" strokeLinecap="round"/>
 </g>}
export function BambooArt({n}:{n:number}){if(n===1)return <Bird/>;return <svg className="tile-art" viewBox="0 0 48 60" aria-hidden="true">{bamboo[n].map((mark,i)=><Stem mark={mark} key={i}/>)}</svg>}
export function CircleArt({n}:{n:number}){if(n===1)return <svg className="tile-art" viewBox="0 0 48 60" aria-hidden="true"><circle cx="24" cy="30" r="19" fill="none" stroke={GREEN} strokeWidth="3"/><circle cx="24" cy="30" r="13.5" fill="none" stroke={RED} strokeWidth="3"/>{Array.from({length:12},(_,i)=><circle key={i} cx={24+16.5*Math.cos(i*Math.PI/6)} cy={30+16.5*Math.sin(i*Math.PI/6)} r="1.3" fill={GREEN}/>)}<circle cx="24" cy="30" r="7" fill={BLUE}/><circle cx="24" cy="30" r="3" fill="#efe5c8"/></svg>;
return <svg className="tile-art" viewBox="0 0 48 60" aria-hidden="true">{circles[n].map((mark,i)=><g key={i}><circle cx={mark.x} cy={mark.y} r={n===7||n===8||n===9?5.4:6.6} fill="none" stroke={mark.red?RED:(n===9&&mark.y===50?GREEN:BLUE)} strokeWidth="2.7"/><circle cx={mark.x} cy={mark.y} r="1.5" fill={mark.red?RED:GREEN}/></g>)}</svg>}
