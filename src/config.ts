export const RULES = {
  life: 100, initialGold: 10, reroll: 2, offers: 3, compareEvery: 3,
  drawBonus: 2, damageStep: 8000, baseDamage: 2, mismatchDamage: 3, income: 5,
  interestStep: 10, interestCap: 5, winGold: 2, earlyGold: 3,
  initialDora: 1, maxKan: 4, maxDora: 8, partialCap: 900,
  inheritCosts: [4,6,8,12,16,22,30,40,52],
  visionCosts: [2,3,4,6,8,11,15,20,26,32,38,44,50],
  heal: 30, stages: 6, enrage: 1000, maxTurn: 60,
  eliteHealthMultiplier: 1.5, eliteReward: 7, eliteTargetExtra: 3, eliteScore: 500,
  redBonus: 500, goldBonus: 1, jadeBonus: 1, tempoBonus: 1500, tempoTurns: 6, dragonMultiplier: 1.25, guardMultiplier: 0.75,
  upgradePrice: 7, addPrice: 5, removePrice: 5, poolEditIncrease: 1,
  autoAdvanceMs: 180, kanWindowMs: 1500, resultDurationMs: 2000, minPool: 48, maxCopies: 6,
} as const;
export const RELICS = [
 {id:'lens',name:'千里眼',desc:'ツモ候補 +1枚',price:12},
 {id:'tempo',name:'早駆けの護符',desc:'第6ターンまでスコア +1,500',price:9},
 {id:'fortune',name:'龍の眼',desc:'戦闘開始時ドラ表示牌 +1枚',price:14},
 {id:'compound',name:'黄金の壺',desc:'利子上限 +2G',price:10},
 {id:'guard',name:'鉄の守り',desc:'被ダメージ25%軽減（切り上げ）',price:12},
 {id:'flow',name:'流転の輪',desc:'和了形を崩した次ターンは3回ツモ',price:15},
 {id:'legacy',name:'継承の印',desc:'継承枠 +2枚（最大12）',price:15},
 {id:'oracle',name:'水晶の鏡',desc:'配牌公開 +3枚',price:10},
 {id:'dragon',name:'龍紋',desc:'和了形スコア +25%',price:16},
] as const;
export type RelicId = typeof RELICS[number]['id'];
export const ENEMIES = [
 {name:'旅の雀士',title:'速攻型',suit:-1,hp:6,target:21,reward:8,draws:1,seed:1,offers:2},
 {name:'石門の番人',title:'刻子型',suit:-1,hp:8,target:24,reward:9,draws:1,seed:2,offers:2},
 {name:'青竹の賢者',title:'索子特化',suit:2,hp:10,target:27,reward:10,draws:1,seed:4,offers:2},
 {name:'紅蓮の商人',title:'萬子特化',suit:0,hp:12,target:30,reward:12,draws:1,seed:5,offers:2},
 {name:'月見の達人',title:'高打点型',suit:1,hp:14,target:33,reward:14,draws:1,seed:5,offers:2},
 {name:'牌環の主',title:'最終ボス',suit:0,hp:16,target:36,reward:20,draws:1,seed:6,offers:3},
];
