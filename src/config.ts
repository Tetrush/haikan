export const RULES = {
  winGrowth: 1.5, winCap: 3, recoveryCap: 20,
  npcExtraOffersFloor2: 0, npcExtraDrawsFloor3: 0,
  life: 100, initialGold: 10, reroll: 2, rerollIncrease: 1, offers: 3, compareEvery: 3,
  drawBonus: 2, damageStep: 8000, baseDamage: 2, mismatchDamage: 3, income: 5,
  interestStep: 10, interestCap: 5, winGold: 2, earlyGold: 3,
  initialDora: 1, maxKan: 4, maxDora: 8, partialCap: 900,
  inheritCosts: [4,6,8,12,16],
  carryCosts: [0,1,3,6,10,15,40,52,66,82,100],
  visionCosts: [2,3,4,6,8,11,15,20,26,32,38,44,50],
  heal: 15, stages: 6, floors: 3, bossHeal: 0.3, bossChoices: 3, bossExtraDraw: 1, bossCarry: 3, bossCarryCap: 10, bossLeech: 0.15, firstWinHeal: 2.5, bossElixirHeal: 5, bossFreeRerolls: 1, bossExtraOffers: 2, bossScore: 1.3, floorHpStep: 0.25, floorRewardStep: 0.15, enrage: 1000, maxTurn: 60,
  eliteHealthMultiplier: 1.5, eliteReward: 7, eliteTargetExtra: 3, eliteScore: 500,
  redBonus: 500, goldBonus: 1, jadeBonus: 0.5, tempoBonus: 2000, tempoTurns: 9, dragonMultiplier: 1.15, guardMultiplier: 0.7,
  upgradePrice: 7, addPrice: 5, removePrice: 5, poolEditIncrease: 1,
  autoAdvanceMs: 180, kanWindowMs: 1500, resultDurationMs: 2000, minPool: 48, maxCopies: 6,
} as const;
export const RELICS = [
 {id:'lens',name:'千里眼',desc:'ツモ候補 +1枚',price:30,rarity:'レア',weight:1},
 {id:'tempo',name:'早駆けの護符',desc:'第9ターンまでスコア +2,000（未完成は900点上限）',price:12,rarity:'コモン',weight:4},
 {id:'fortune',name:'龍の眼',desc:'戦闘開始時ドラ表示牌 +1枚（敵も共通）',price:20,rarity:'アンコモン',weight:2},
 {id:'compound',name:'黄金の壺',desc:'利子上限 +2G',price:15,rarity:'アンコモン',weight:2},
 {id:'guard',name:'鉄の守り',desc:'被ダメージ30%軽減（切り捨て・最低1）',price:15,rarity:'コモン',weight:4},
 {id:'flow',name:'流転の輪',desc:'和了形を崩した次ターンは3回ツモ',price:20,rarity:'アンコモン',weight:2},
 {id:'legacy',name:'継承の印',desc:'継承枠 +2枚',price:20,rarity:'アンコモン',weight:2},
 {id:'oracle',name:'水晶の鏡',desc:'配牌公開 +3枚',price:12,rarity:'コモン',weight:4},
 {id:'dragon',name:'龍紋',desc:'和了形スコア +15%',price:30,rarity:'レア',weight:1},
 {id:'wallet',name:'勝者の財布',desc:'スコア比較勝利時 +2G',price:25,rarity:'アンコモン',weight:2},
 {id:'hourglass',name:'砂時計',desc:'早期撃破報酬 +50%（切り捨て）',price:22,rarity:'アンコモン',weight:2},
 {id:'restraint',name:'節制の指輪',desc:'前回比較後から有料リロールなしで勝利すると +3G',price:20,rarity:'アンコモン',weight:2},
 {id:'bag',name:'旅人の牌袋',desc:'継承使用料20%割引',price:30,rarity:'レア',weight:1},
 {id:'merchant',name:'商人の証',desc:'ショップ価格20%割引',price:20,rarity:'アンコモン',weight:2},
 {id:'pairs',name:'対子の鏡',desc:'七対子の和了スコア +3,000',price:15,rarity:'コモン',weight:4},
 {id:'tricolor',name:'三連の印',desc:'三色同順の和了スコア +3,000',price:15,rarity:'コモン',weight:4},
 {id:'triplets',name:'刻子の勲章',desc:'同種3枚以上の牌種ごとにスコア +500（未完成は900点上限）',price:20,rarity:'アンコモン',weight:2},
 {id:'kan-gold',name:'四季の鈴',desc:'暗槓するたび +3G',price:12,rarity:'コモン',weight:4},
 {id:'dora-score',name:'龍脈',desc:'ドラ1枚につきスコア +500（未完成は900点上限）',price:20,rarity:'アンコモン',weight:2},
 {id:'comeback',name:'逆境の眼',desc:'比較敗北の次ターンはツモ候補 +2枚',price:15,rarity:'アンコモン',weight:2},
 {id:'first-win',name:'癒やしの勾玉',desc:'各戦闘で初めて和了形を作ると2.5HP回復（戦闘中回復上限を共有）',price:22,rarity:'アンコモン',weight:2},
 {id:'vessel',name:'生命の器',desc:'最大HPと現在HP +15',price:25,rarity:'アンコモン',weight:2},
 {id:'doll',name:'身代わり人形',desc:'ラン中1回、致死ダメージを受けても1HPで生存',price:35,rarity:'レア',weight:1},
 {id:'resolve',name:'不屈の心',desc:'HP30以下で被ダメージ30%軽減（切り捨て・最低1）',price:18,rarity:'アンコモン',weight:2},
] as const;
export const BOSS_RELICS = [
 {id:'boss-draw',name:'天巡の輪',desc:'毎ターンのツモ回数 +1（和了崩しの追加ツモにも加算）',icon:'巡',weight:1},
 {id:'boss-carry',name:'万世の牌箱',desc:'継承枠 +3（他の継承レリックと加算、最大10枚）',icon:'継',weight:2},
 {id:'boss-leech',name:'血玉の盃',desc:'敵に実際に与えたHPダメージの15%を回復（0.5HP単位で切り上げ、戦闘中回復上限を共有）',icon:'命',weight:2},
 {id:'boss-reroll',name:'無限の賽',desc:'毎ターン最初の1回のリロールが無料',icon:'転',weight:2},
 {id:'boss-offers',name:'星読みの鏡',desc:'毎回のツモ候補 +2枚',icon:'眼',weight:2},
 {id:'boss-score',name:'天龍の紋章',desc:'和了形スコア +30%（他の倍率と乗算）',icon:'龍',weight:2},
 {id:'boss-ancestor',name:'祖先の牌箱',desc:'最初の継承2枚の基本費用が無料（6枚以上の大口追加料は対象外）。有料リロール基本価格 +1G（継承枠は増えない）',icon:'祖',weight:2},
 {id:'boss-elixir',name:'不老の霊薬',desc:'戦闘開始時5HP回復（戦闘中回復上限を共有）、基本撃破報酬25%減（切り捨て）',icon:'薬',weight:2},
 {id:'boss-opening',name:'開幕の極意',desc:'各戦闘の最初の3ターンはツモ回数 +2',icon:'開',weight:2},
 {id:'boss-economy',name:'黄金律',desc:'利子上限 +5G、有料リロール基本価格 +1G',icon:'金',weight:2},
 {id:'boss-blessing',name:'龍神の加護',desc:'通常の和了形 +2翻（役満・数え役満を除く）',icon:'神',weight:2},
] as const;
export type NormalRelicId = typeof RELICS[number]['id'];
export type BossRelicId = typeof BOSS_RELICS[number]['id'];
export type RelicId = NormalRelicId | BossRelicId;
export const ALL_RELICS = [...RELICS,...BOSS_RELICS];
export const TOTAL_STAGES = RULES.stages * RULES.floors;
// Endless starts only after the normal campaign. Initial tuning, independent of floors 1–3.
export const ENDLESS = { hpGrowth: 1.15, fixedPerFloor: 4000, winCapPerFloor: 0.3, safeMaxHp: 1_000_000_000 } as const;
export const ENEMIES = [
 {name:'旅の雀士',title:'速攻型',suit:-1,hp:6,target:21,reward:8,draws:1,seed:1,offers:2},
 {name:'石門の番人',title:'刻子型',suit:-1,hp:8,target:24,reward:9,draws:1,seed:2,offers:2},
 {name:'青竹の賢者',title:'索子特化',suit:2,hp:10,target:27,reward:10,draws:1,seed:4,offers:2},
 {name:'紅蓮の商人',title:'萬子特化',suit:0,hp:12,target:30,reward:12,draws:1,seed:5,offers:2},
 {name:'月見の達人',title:'高打点型',suit:1,hp:14,target:33,reward:14,draws:1,seed:5,offers:2},
 {name:'牌環の主',title:'最終ボス',suit:0,hp:16,target:36,reward:20,draws:1,seed:6,offers:3},
];

// Prototype tuning: fixed scores are never banked or multiplied.
// Types differ in when they cash in a complete hand; late floors get explicit traits.
export const ENEMY_TRAITS = [
 {bankAt:0, patience:3, fixedFromFloor:4, growthFromFloor:4},
 {bankAt:3900, patience:6, fixedFromFloor:4, growthFromFloor:3},
 {bankAt:3900, patience:6, fixedFromFloor:4, growthFromFloor:2},
 {bankAt:8000, patience:9, fixedFromFloor:4, growthFromFloor:2},
 {bankAt:8000, patience:9, fixedFromFloor:2, growthFromFloor:4},
 {bankAt:8000, patience:6, fixedFromFloor:3, growthFromFloor:2},
];
export const TRAIT_FIXED = 8000;
export const TRAIT_GROWTH = 1.1;

// Local balance experiment. Each mode is independently reproducible.
// Baseline preserves v0.6.0 exactly; traits and HP can be isolated.
export type BalanceMode = 'baseline'|'traits'|'hp'|'combined'|'strong'|'refined';
export const BALANCE:{mode:BalanceMode;buyDraw:boolean;buyDrawPrice:number;bossDrawEvery:number;bossBlessingHan:number} = {mode:'combined',buyDraw:false,buyDrawPrice:8,bossDrawEvery:1,bossBlessingHan:2};
export type EnemyTrait = {
 label:string; bankAt:number; patience:number; fixed:number; growth:number;
 extraOffers:number; extraDraws:number; pressure:number; damageFactor:number;
 rerollTax:number; extraHp:number; bankEachDraw:boolean;
};
export const BASE_TRAIT:EnemyTrait={label:'',bankAt:0,patience:3,fixed:0,growth:1,
 extraOffers:0,extraDraws:0,pressure:0,damageFactor:1,rerollTax:0,extraHp:1,bankEachDraw:false};
export const PROFILE_TRAITS:ReadonlyArray<ReadonlyArray<Partial<EnemyTrait>>> = [
 [
  {label:'速攻型',bankAt:0,patience:3},
  {label:'刻子型',bankAt:3900,patience:6},
  {label:'索子特化',bankAt:3900,patience:6},
  {label:'萬子特化',bankAt:8000,patience:9},
  {label:'高打点型',bankAt:8000,patience:9},
  {label:'フロアボス',bankAt:3900,patience:3},
 ],
 [
  {label:'速攻型',bankAt:0,patience:3,extraDraws:1},
  {label:'防御型',bankAt:3900,patience:3,damageFactor:.7,extraOffers:1},
  {label:'構築型',bankAt:3900,patience:3,extraOffers:2},
  {label:'成長・経済圧迫型',bankAt:3900,patience:3,growth:1.1,rerollTax:1,extraOffers:1},
  {label:'高打点型',bankAt:8000,patience:6,fixed:8000,extraOffers:1},
  {label:'フロアボス',bankAt:3900,patience:3,growth:1.1,extraDraws:1},
 ],
 [
  {label:'速攻型',bankAt:0,patience:3,extraDraws:1,extraOffers:1},
  {label:'耐久・防御型',bankAt:3900,patience:3,damageFactor:.7,extraHp:1.25,extraOffers:1},
  {label:'構築型',bankAt:3900,patience:3,extraOffers:2,extraDraws:1},
  {label:'長期戦・経済圧迫型',bankAt:3900,patience:3,pressure:1500,rerollTax:1,extraOffers:1},
  {label:'高打点型',bankAt:8000,patience:6,fixed:8000,extraOffers:1,extraDraws:1},
  {label:'フロアボス',bankAt:3900,patience:3,fixed:8000,growth:1.1,extraDraws:1,extraOffers:1},
 ]
];
export const FLOOR_HP_FACTORS=[1,1.25,1.5];
export const BOSS_HP_FACTORS=[1.5,1.5,2];
