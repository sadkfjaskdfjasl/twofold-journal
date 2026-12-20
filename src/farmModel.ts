import {varieties} from "./hollow/seeds";
export const crops = {
  carrot: {level:1,name:"胡萝卜",seconds:45,cost:0,price:2,feed:1},
  corn: {level:1,name:"玉米",seconds:240,cost:2,price:4,feed:2},
  berry: {level:1,name:"草莓",seconds:1200,cost:4,price:7,feed:2},
  pumpkin: {level:1,name:"南瓜",seconds:7200,cost:7,price:12,feed:4},
  ...varieties
};
export type Crop=keyof typeof crops;
export const seeds=Object.keys(crops) as Crop[];
export const prices=[0,0,0,0,15,30,45,60,75,90,105,120];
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
  return seconds<3600?seconds/60+" 分钟":Math.floor(seconds/3600)+" 小时"+(seconds%3600?(seconds%3600)/60+" 分":"");
}
export function farmDay(now:number){return new Date(now+28800000).toISOString().slice(0,10)}
export type Plant={crop:Crop;ready:number;owner:string;watered:string[]};
export type FarmState={
  coins:number;feed:number;xp:number;order:number;
  stock:Record<Goods,number>;
  sites:Site[];
  plots:(Plant|null)[];
  wishes?:Record<string,string>;
  pig:{name:string;meals:number;ready:number;pets:Record<string,string>};
  log:{at:number;who:string;message:string}[];
};
export type FarmCommand=
  | {type:"plant";index:number;crop:Crop}
  | {type:"water"|"harvest";index:number}
  | {type:"build";kind:Buildable;point:Point}
  | {type:"move";site:number;point:Point}
  | {type:"tend";site:number}
  | {type:"pick";site:number}
  | {type:"sweep";task:"plant"|"water"|"harvest";indices:number[];crop?:Crop}
  | {type:"mill";crop:Crop}
  | {type:"sell";item:Goods}
  | {type:"rename";name:string}
  | {type:"feed"|"collect"|"pet"|"deliver"};
export type Snapshot={partner?:Point;farm:FarmState;rev:number;now:number;message?:string};

export type Point={x:number;y:number};
export const buildings={
  house:{name:"农舍",width:142},
  barn:{name:"仓库",width:116},
  pen:{name:"猪舍",width:132},
  mail:{name:"订单箱",width:75},
  tree:{name:"苹果树",width:110},
  mill:{name:"风车磨坊",width:128},
  coop:{name:"鸡舍",width:110},
  cherry:{name:"樱花树",width:112},
  arbor:{name:"爱心花门",width:105},
  field:{name:"菜地",width:112}
};
export type Building=keyof typeof buildings;
export type Site=Point & {kind:Building;index?:number;ready?:number};
export type Buildable="field"|"tree"|"mill"|"barn"|"cherry"|"coop"|"arbor";
export const shop:Buildable[]=["field","mill","coop","tree","cherry","arbor","barn"];
export const shopNotes={
  coop:"喂一袋饲料，5 分钟后卖鸡蛋得 12 金币",cherry:"装饰庭院，轻触飘落花瓣",arbor:"两人每天各许一次愿，一起领金币",
  field:"多种一块地",tree:"每半小时摘苹果赚 5 金币",mill:"每份作物多制一袋饲料",barn:"第二座仓库让每份售价提高 1 金币"
};
export function layout(count:number):Site[]{
  const land=[[520,629],[632,629],[576,594],[576,664],[464,664],[688,664]];
  return [{kind:"house",x:490,y:350},{kind:"barn",x:430,y:489},
    {kind:"pen",x:671,y:476},{kind:"mail",x:415,y:600},
    {kind:"tree",x:727,y:304},{kind:"tree",x:293,y:396},
    ...land.slice(0,count).map(([x,y],index)=>({kind:"field" as const,index,x,y}))];
}
export function costOf(farm:FarmState,kind:Buildable){
  const count=farm.sites.filter(s=>s.kind===kind).length;
  switch(kind){
    case "field":return prices[count];
    case "mill":return count?undefined:15;
    case "tree":return count>=12?undefined:25;
    case "coop":return count>=3?undefined:18;
    case "cherry":return count>=8?undefined:8;
    case "arbor":return count?undefined:12;
    case "barn":return count>=2?undefined:60;
  }
}
export function canPlace(sites:Site[],site:Site,skip=-1){
  if(!Number.isInteger(site.x)||!Number.isInteger(site.y)||site.x<140||site.x>950||site.y<160||site.y>970)return false;
  return sites.every((other,i)=>{
    if(i===skip)return true;
    const dx=Math.abs(site.x-other.x),dy=Math.abs(site.y-other.y);
    if(site.kind==="field"&&other.kind==="field")return dx/108+dy/66>=1;
    const width=(buildings[site.kind].width+buildings[other.kind].width)*0.43;
    return dx>=width||dy>=85;
  });
}
export function feedYield(farm:FarmState,crop:Crop){
  return crops[crop].feed+Number(farm.sites.some(s=>s.kind==="mill"));
}
export function unitPrice(farm:FarmState,item:Goods){
  return salePrice(item)+Number(farm.sites.filter(s=>s.kind==="barn").length>1);
}
