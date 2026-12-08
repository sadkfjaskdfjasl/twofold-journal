export type Data = Record<string,string>;
export type Row = {id:string;kind:string;owner:string;rev:number;data:Data};
export const day = () => new Date(Date.now()+28800000).toISOString().slice(0,10);
export const diff=(a:string,b:string)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
export const fmt=(d:string)=>d?.replaceAll("-",".");
export function nextDate(date:string,annual:boolean,today:string){
 if(!annual||date>=today)return date;
 let year=Number(today.slice(0,4)); for(let i=0;i<9;i++,year++){const s=year+date.slice(4);if(s>=today&&new Date(s).toISOString().startsWith(s))return s}
 return date;
}
export const shelf=[
 {kind:"memory",name:"双人相册",en:"OUR ALBUM",art:"album",unit:"段回忆"},
 {kind:"diary",name:"日记本",en:"DEAR DIARY",art:"diary",unit:"篇日记"},
 {kind:"event",name:"纪念日",en:"SPECIAL DAYS",art:"event",unit:"个日子"}
];
export const sections:Record<string,[string,string,string]>={home:["两人历","calendar",""],memory:["双人相册","album","新建回忆"],diary:["日记本","diary","写日记"],event:["纪念日","heart","添加纪念日"],mood:["心情手记","star","记心情"],wish:["我们的下次","star","添加心愿"],blind:["约会盲选","chest","添加候选"],note:["冰箱贴留言","note","贴张纸条"],capsule:["时间胶囊","capsule","封存胶囊"],place:["我们的地图","map","标记地点"],profile:["两人说明书","profile","编辑我的一页"],all:["手帐目录","diary",""],timeline:["恋爱时间线","calendar",""],install:["全屏体验","calendar",""]};
export const moods=["😊 开心","😌 平静","🥰 甜蜜","🥱 有点累","🥺 委屈","🤩 期待"];
export async function imageData(file:File):Promise<string>{
 const url=URL.createObjectURL(file);
 try {const image=new Image();image.src=url;await image.decode();const ratio=Math.min(1,1500/Math.max(image.width,image.height));const canvas=document.createElement("canvas");canvas.width=Math.round(image.width*ratio);canvas.height=Math.round(image.height*ratio);const ctx=canvas.getContext("2d");if(!ctx)throw Error();ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL("image/jpeg",.8)}finally{URL.revokeObjectURL(url)}
}
