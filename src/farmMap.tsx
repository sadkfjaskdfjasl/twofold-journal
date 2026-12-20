import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent} from "react";
import {Mountain,RotateCw,Hammer, LocateFixed, ZoomIn, ZoomOut, X, Check, CircleHelp} from "lucide-react";
import {icon} from "./farmIcons";
import type {View} from "./hollow/world";
import {buildings,costOf,canPlace,crops,type FarmState,type FarmCommand,type Point,type Site,type Buildable} from "./farmModel";
import "./farmMap.css";

export type MapPanel="pig"|"stock"|"log"|"order"|"shop"|"help"|number|null;
type Task="plant"|"water"|"harvest";
type Plan={site:Site;source:number};
type Gesture={start:Point;camera:Point;id:number;source:number;moving:boolean;fields:number[];task?:Task;timer?:number};
type Props={
  enter:()=>void;
  partner?:Point;nickname:string;onMove:(p:Point)=>void;
  farm:FarmState;me:string;now:number;pending:boolean;ready:boolean;
  act:(action:FarmCommand,stay?:boolean)=>Promise<boolean>;
  open:(panel:MapPanel)=>void;
  sow:(fields:number[])=>void;
  show:(text:string)=>void;
  build:Buildable|null;
  clearBuild:()=>void;
};
const center={x:560,y:530};
const limit=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
const image=(id:string)=><img className="farmArt" draggable={false} src={icon(id)} alt=""/>;
const place=(p:Point)=>({left:p.x,top:p.y,zIndex:Math.round(p.y)});
function leftTime(ms:number){
  const s=Math.max(0,Math.ceil(ms/1000));
  return (s>=3600?Math.floor(s/3600)+":":"")+String(Math.floor(s/60)%60).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
}
const groves=[[330,236],[410,215],[500,192],[606,207],[735,218],[793,250],[809,330],[802,410],[313,533],[305,667],[336,763],[425,820],[487,845],[688,834],[746,790],[801,721]];
const stones=[[490,387],[504,399],[522,410],[540,422],[557,435],[541,449],[524,461],[507,474],[488,487],[471,498],[451,511],[576,448],[594,460],[609,472],[626,486],[643,498],[659,511]];
export default function FarmMap({enter,partner,nickname,onMove,farm,me,now,pending,act,open,sow,show,build,clearBuild,ready}:Props){
  const area=useRef<HTMLDivElement>(null);
  const scene=useRef<View|null>(null);
  const [mode,display]=useState<"loading"|"flat"|"three">("loading");
  const fingers=useRef(new Map<number,Point>());
  const last=useRef({x:0,y:0});
  useEffect(()=>{
    const controller=new AbortController();
    const fallback=()=>{
      if(controller.signal.aborted)return;
      scene.current?.dispose();scene.current=null;display("flat");
    };
    import("./hollow/world").then(m=>m.createWorld(area.current!,me,controller.signal,fallback)).then(v=>{
      if(controller.signal.aborted){v.dispose();return}
      scene.current=v;display("three");
    }).catch(err=>{if(!controller.signal.aborted){console.warn("农场进入兼容模式",err);fallback()}});
    return()=>{controller.abort();scene.current?.dispose();scene.current=null};
  },[me]);
  const [camera,pan]=useState(center);
  const [far,zoom]=useState(false);
  const [player,walk]=useState({x:548,y:501});
  const [walking,setWalking]=useState(false);
  const [plan,setPlan]=useState<Plan|null>(null);
  const [swept,mark]=useState<number[]>([]);
  const [bag,dragBag]=useState<Point|null>(null);
  const [moving,setMoving]=useState(false);
  const map=useRef<HTMLDivElement>(null);
  const gesture=useRef<Gesture|null>(null);
  const walkTimer=useRef<number>(0);
  const placement=plan||(build?{site:{kind:build,...(scene.current?.ground({x:0,y:0})??camera)},source:-1}:null);
  const allowed=placement&&canPlace(farm.sites,placement.site,placement.source);
  useLayoutEffect(()=>{
    try{scene.current?.sync(farm,now,placement,!!allowed);scene.current?.presence(partner,nickname)}
    catch(err){console.warn("农场进入兼容模式",err);scene.current?.dispose();scene.current=null;display("flat")}
  },[mode,farm,now,plan,build,allowed,partner,nickname]);
  const scale=far?0.64:1;
  // Keep the camera inside the illustrated margins at either scale.
  const halfWidth=(map.current?.clientWidth||424)/(2*scale);
  const halfHeight=(map.current?.clientHeight||828)/(2*scale);
  const view={
    x:limit(camera.x,halfWidth-165,1285-halfWidth),
    y:limit(camera.y,halfHeight-240,1360-halfHeight)
  };
  const pig=farm.pig;
  const at=(site:Site)=>site.kind==="field"?farm.plots[site.index!]:null;
  function fieldTask(site:Site):Task|undefined{
    if(site.kind!=="field")return;
    const plant=at(site);
    if(!plant)return "plant";
    if(plant.ready<=now)return "harvest";
    if(!plant.watered.includes(me))return "water";
  }
  function locate(e:PointerEvent):Point{
    const node=map.current!;
    const rect=node.getBoundingClientRect();
    return {x:(e.clientX-rect.left-rect.width/2)*node.clientWidth/rect.width,
      y:(e.clientY-rect.top-rect.height/2)*node.clientHeight/rect.height};
  }
  function world(p:Point){
    if(scene.current)return scene.current.ground(p);
    return {x:Math.round(view.x+p.x/scale),y:Math.round(view.y+p.y/scale)};
  }
  function visit(position:Point,follow=true){
    const target={x:limit(position.x,110,1000),y:limit(position.y,120,990)};
    scene.current?.walk(target);onMove(target);walk(target);setWalking(true);
    window.clearTimeout(walkTimer.current);
    walkTimer.current=window.setTimeout(()=>setWalking(false),660);
    if(follow&&!far&&(Math.abs(target.x-camera.x)>110||Math.abs(target.y-camera.y)>190))pan(target);
  }
  function position(plan:Plan,target:Point){
    // Snap to the nearest free patch when the finger lands just over an edge.
    for(let distance=0;distance<=32;distance+=4){
      for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]]){
        const site={...plan.site,x:target.x+distance*dx,y:target.y+distance*dy};
        if(canPlace(farm.sites,site,plan.source))return {...plan,site};
      }
    }
    return {...plan,site:{...plan.site,...target}};
  }
  function cancel(){setPlan(null);clearBuild()}
  async function confirm(){
    if(!placement||!allowed)return;
    const {site,source}=placement;
    const point={x:site.x,y:site.y};
    const ok=await act(source>=0?{type:"move",site:source,point}:{type:"build",kind:build!,point});
    if(ok){cancel();pan(point);scene.current?.focus(point)}
  }
  function select(site:Site,i:number){
    visit({x:site.x+38,y:site.y+45},false);
    switch(site.kind){
      case "cherry":scene.current?.blossom(i);show("樱花落满了小院");break;
      case "arbor":void act({type:"tend",site:i});break;
      case "coop":
        if((site.ready||0)>now)show("再过 "+leftTime(site.ready!-now)+" 就能收蛋");
        else void act({type:"tend",site:i});
        break;
      case "house":open("log");break;
      case "barn":case "mill":open("stock");break;
      case "mail":open("order");break;
      case "pen":open("pig");break;
      case "tree":
        if((site.ready||0)>now)show("苹果还有 "+leftTime(site.ready!-now)+" 成熟");
        else void act({type:"pick",site:i});
        break;
      case "field":
        if(fieldTask(site)==="harvest")void act({type:"harvest",index:site.index!});
        else if(!at(site))sow([site.index!]);
        else open(site.index!);
    }
  }
  function begin(e:PointerEvent<HTMLDivElement>){
    if(pending||e.button!==0||mode==="loading")return;
    if(scene.current){
      fingers.current.set(e.pointerId,locate(e));
      e.currentTarget.setPointerCapture(e.pointerId);
      if(fingers.current.size>1){
        window.clearTimeout(gesture.current?.timer);gesture.current=null;mark([]);dragBag(null);return;
      }
    }
    if(!e.isPrimary)return;
    last.current=locate(e);
    const node=(e.target as Element).closest<HTMLElement>("[data-site]");
    const source=node?Number(node.dataset.site):-1;
    const site=farm.sites[source];
    const start=locate(e);
    const g:Gesture={start,camera:view,id:e.pointerId,source,moving:false,fields:[]};
    gesture.current=g;
    e.currentTarget.setPointerCapture(e.pointerId);
    if(placement)return;
    if(source===-2){dragBag(start);return}
    if(!site)return;
    g.task=fieldTask(site);
    if(g.task)g.fields.push(site.index!);
    g.timer=window.setTimeout(()=>{
      if(gesture.current!==g||g.moving)return;
      g.moving=true;
      show("");
      setPlan({site,source});
      mark([]);
    },480);
  }
  function drag(e:PointerEvent<HTMLDivElement>){
    const points=fingers.current;
    if(scene.current&&points.has(e.pointerId)){
      const [a,b]=[...points.values()];points.set(e.pointerId,locate(e));
      if(b){
        const [c,d]=[...points.values()];
        const before=Math.hypot(a.x-b.x,a.y-b.y),after=Math.hypot(c.x-d.x,c.y-d.y);
        if(Math.min(before,after)>20){
          scene.current.zoom(before/after);
          scene.current.orbit(Math.atan2(a.y-b.y,a.x-b.x)-Math.atan2(c.y-d.y,c.x-d.x));
        }
        return;
      }
    }
    const g=gesture.current;
    if(!g||e.pointerId!==g.id)return;
    const p=locate(e),dx=p.x-g.start.x,dy=p.y-g.start.y;
    if(!g.moving&&Math.hypot(dx,dy)<7)return;
    g.moving=true;
    window.clearTimeout(g.timer);
    if(placement&&g.source!==-1){
      setPlan(position(placement,world(p)));
    }else if(g.source===-2&&!placement)dragBag(p);
    else if(g.task&&!placement){
      const target=world(p);
      const match=farm.sites.find(s=>fieldTask(s)===g.task&&Math.abs(s.x-target.x)/58+Math.abs(s.y-target.y)/39<=1);
      if(match&&!g.fields.includes(match.index!))g.fields.push(match.index!);
      mark([...g.fields]);
    }else{
      if(scene.current){scene.current.pan(p.x-last.current.x,p.y-last.current.y);last.current=p;return}
      setMoving(true);
      pan({x:limit(g.camera.x-dx/scale,110,1010),y:limit(g.camera.y-dy/scale,130,990)});
    }
  }
  function finish(e:PointerEvent<HTMLDivElement>){
    fingers.current.delete(e.pointerId);
    const g=gesture.current;
    if(!g||g.id!==e.pointerId)return;
    window.clearTimeout(g.timer);
    gesture.current=null;dragBag(null);mark([]);setMoving(false);
    if(e.type==="pointercancel")return;
    const target=world(locate(e));
    if(placement){
      if(!g.moving)setPlan(position(placement,target));
      return;
    }
    if(g.source===-2){
      const pen=farm.sites.find(s=>s.kind==="pen")!;
      if(!g.moving)show("把饲料拖到猪舍喂小猪");
      else if(Math.hypot(pen.x-target.x,pen.y-target.y)<83)void act({type:"feed"});
      return;
    }
    if(g.moving){
      if(g.task&&g.fields.length){
        if(g.task==="plant")sow(g.fields);
        else void act({type:"sweep",task:g.task,indices:g.fields});
      }
      return;
    }
    if(g.source>=0)select(farm.sites[g.source],g.source);
    else visit(target);
  }
  function sprite(site:Site,i:number,ghost=false){
    const plant=at(site);
    const task=fieldTask(site);
    let label=buildings[site.kind].name;
    let caption="";
    if(site.kind==="field"){
      caption=!plant?"＋":task==="harvest"?"收获":leftTime(plant.ready-now);
      label="第"+(site.index!+1)+"块地 "+(plant?crops[plant.crop].name+(task==="harvest"?"收获":task==="water"?"浇水":"生长中"):"播种");
    }else if(site.kind==="coop")caption=!site.ready?"喂小鸡":site.ready<=now?"收蛋":leftTime(site.ready-now);
    else if(site.kind==="arbor")caption="许愿";
    else if(site.kind==="cherry")caption="赏樱";
    else if(site.kind==="pen"){
      caption=!pig.ready?"喂食":pig.ready<=now?"收松露":leftTime(pig.ready-now);
      label="照顾小猪"+pig.name;
    }else if(site.kind==="mail")caption=ready?"交付订单":"订单";
    else if(site.kind==="tree")caption=(site.ready||0)>now?leftTime(site.ready!-now):"摘苹果";
    else caption=({house:"农场日记",barn:"仓库",mill:"磨坊"})[site.kind];
    return <button type="button" key={i} data-site={i} aria-label={label}
      onClick={e=>{if(!e.detail&&!placement&&!pending)select(site,i)}}
      className={["mapSite",site.kind,ghost?"preview":"" ,ghost&&allowed?"valid":"",site.kind==="field"&&swept.includes(site.index!)?"brushed":"",task||""].join(" ")}
      style={{...place(site),width:buildings[site.kind].width}}>
      {mode!=="three"&&image(site.kind)}
      {mode!=="three"&&site.kind==="pen"&&<span className="mapPig" style={{width:Math.min(65,46+Math.floor(pig.meals/5)*4)+"%"}}>{image("pig")}</span>}
      {mode!=="three"&&plant&&<span className="mapCrop">{image(task==="harvest"?plant.crop:"sprout")}</span>}
      {!ghost&&<span className="mapTag">{task==="water"&&image("water")}{caption}</span>}
    </button>;
  }
  return <div className="farmViewport" ref={map}>
    <div ref={area} className={"mapTouches "+mode} onPointerDown={begin} onPointerMove={drag} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={e=>{fingers.current.delete(e.pointerId);if(gesture.current?.id===e.pointerId){window.clearTimeout(gesture.current.timer);gesture.current=null;dragBag(null);mark([]);setMoving(false)}}} onContextMenu={e=>e.preventDefault()}>
      {mode==="loading"&&<div className="worldLoading">{image("house")}正在打开山谷…</div>}
      {mode==="three"?<div className="worldLabels">{farm.sites.map((s,i)=>placement?.source===i?null:sprite(s,i))}</div>:
      <div className={"pasture"+(moving?" panning":"")} style={{transform:"scale("+scale+") translate("+(-view.x)+"px,"+(-view.y)+"px)"}}>
        {stones.map(([x,y],i)=><i className="steppingStone" key={i} style={{left:x,top:y}}/>)}
        {groves.map(([x,y],i)=><div className="woodland" key={i} style={{left:x,top:y,display:farm.sites.some(s=>Math.abs(s.x-x)<90&&Math.abs(s.y-y)<80)?"none":undefined}}>{image("tree")}</div>)}
        {farm.sites.map((site,i)=>placement?.source===i?null:sprite(site,i))}
        <div className={"farmer"+(walking?" walking":"")} style={place(player)}>
          {image(me==="member-2"?"girl":"boy")}
        </div>
        {placement&&sprite(placement.site,-3,true)}
      </div>}
      <div className="farmStats">
        <span>Lv.{Math.floor(farm.xp/20)+1} <progress max={20} value={farm.xp%20}/></span>
        <span aria-label={farm.coins+" 金币"}>{image("coin")}{farm.coins}</span>
        <span aria-label={farm.feed+" 袋饲料"} data-site="-2">{image("feed")}{farm.feed}</span>
      </div>
      {bag&&<div className="movingBag" style={{left:"calc(50% + "+bag.x+"px)",top:"calc(50% + "+bag.y+"px)"}}>{image("feed")}</div>}
    </div>
    <div className="mapControls">
      <button aria-label={far?"放大":"缩小"} onClick={()=>{scene.current?.zoom(far?1/1.43:1.43);zoom(!far)}}>{far?<ZoomIn/>:<ZoomOut/>}</button>
      <button aria-label="回到农舍" onClick={()=>{const home=farm.sites.find(s=>s.kind==="house")!;const target={x:home.x+70,y:home.y+160};pan(target);scene.current?.focus(target);if(far)scene.current?.zoom(1/1.43);zoom(false)}}><LocateFixed/></button>
      {mode==="three"&&<button aria-label="旋转视角" onClick={()=>scene.current?.orbit(Math.PI/2)}><RotateCw/></button>}
      {!placement&&<button aria-label="农场玩法" onClick={()=>open("help")}><CircleHelp/></button>}
    </div>
    {placement?<div className="mapConfirm">
      <button aria-label="取消摆放" disabled={pending} onClick={cancel}><X/></button>
      <span>{placement.source>=0?"移动":"建造"}{buildings[placement.site.kind].name}
        {build&&" · "+costOf(farm,build)+" 金币"}<small>{allowed?"点空地调整位置，点勾确认":"此处不能摆放，请换块空地"}</small>
      </span>
      <button aria-label="确认摆放" disabled={!allowed||pending} onClick={confirm}><Check/></button>
    </div>:<div className="gameDock">
      <button onClick={()=>open("shop")}><Hammer size={21}/>建造</button>
      <button className="toValley" disabled={pending} onClick={enter}><Mountain size={22}/>去山谷</button>
      <button onClick={()=>{pan(player);scene.current?.focus(player);if(far)scene.current?.zoom(1/1.43);zoom(false)}}>{image(me==="member-2"?"girl":"boy")}找我</button>
    </div>}
  </div>;
}
