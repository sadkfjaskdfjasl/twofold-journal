export const crops = {
  carrot: {name:"胡萝卜",seconds:45,cost:0,price:2,feed:1},
  corn: {name:"玉米",seconds:240,cost:2,price:4,feed:2},
  berry: {name:"草莓",seconds:1200,cost:4,price:7,feed:2},
  pumpkin: {name:"南瓜",seconds:7200,cost:7,price:12,feed:4}
};
export type Crop=keyof typeof crops;
export const seeds=Object.keys(crops) as Crop[];
export const prices=[0,0,0,0,45,95];
export const orders=[
  {title:"早餐小铺",items:{carrot:2,corn:1},reward:16},
  {title:"森林餐厅",items:{carrot:2,truffle:1},reward:25},
  {title:"草莓甜品屋",items:{berry:2,corn:2},reward:36},
  {title:"秋日野餐篮",items:{pumpkin:1,berry:1,carrot:2},reward:45},
  {title:"山谷集市",items:{truffle:2,corn:3},reward:52}
] as const;
export type Goods=Crop|"truffle";
export const goods:Goods[]=[...seeds,"truffle"];
export function goodsName(key:Goods){return key==="truffle"?"松露":crops[key].name}
export function salePrice(key:Goods){return key==="truffle"?6:crops[key].price}
export function duration(seconds:number){
  if(seconds<60)return seconds+" 秒";
  return seconds<3600?seconds/60+" 分钟":seconds/3600+" 小时";
}
export function farmDay(now:number){return new Date(now+28800000).toISOString().slice(0,10)}
export type Plant={crop:Crop;ready:number;owner:string;watered:string[]};
export type FarmState={
  coins:number;feed:number;xp:number;order:number;
  stock:Record<Goods,number>;
  plots:(Plant|null)[];
  pig:{name:string;meals:number;ready:number;pets:Record<string,string>};
  log:{at:number;who:string;message:string}[];
};
export type FarmCommand=
  | {type:"plant";index:number;crop:Crop}
  | {type:"water"|"expand"|"harvest";index:number}
  | {type:"mill";crop:Crop}
  | {type:"sell";item:Goods}
  | {type:"rename";name:string}
  | {type:"feed"|"collect"|"pet"|"deliver"};
export type Snapshot={farm:FarmState;rev:number;now:number;message?:string};
