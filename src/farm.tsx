import {useEffect,useRef,useState} from "react";
import {Heart, LockKeyhole, Plus, X, BookOpen, PackageOpen, Pencil} from "lucide-react";
import {asset,farmRequest} from "./network";
import {crops,prices,seeds,orders,farmDay,goods,goodsName,salePrice,duration,
  type FarmCommand,type Snapshot,type Goods} from "./farmModel";
import "./farm.css";

function art(key:string){
  return <img className="farmArt" src={asset("art/farm-"+key+".webp")} alt=""/>;
}
function product(key:Goods){
  return key==="truffle"?<span className="truffle" aria-hidden>🍄‍🟫</span>:art(key);
}
function clock(ms:number){
  const seconds=Math.max(0,Math.ceil(ms/1000));
  const pad=(n:number)=>String(n).padStart(2,"0");
  return (seconds>=3600?Math.floor(seconds/3600)+":":"")+pad(Math.floor(seconds/60)%60)+":"+pad(seconds%60);
}
type Panel="pig"|"stock"|"log"|number|null;

export default function Farm({me,name}:{me:string;name:(id:string)=>string}){
  const [snapshot,setSnapshot]=useState<Snapshot>();
  const [panel,setPanel]=useState<Panel>(null);
  const [rename,setRename]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [feedback,show]=useState("");
  const [now,setNow]=useState(Date.now);
  const offset=useRef(0);
  const busy=useRef(false);
  const version=useRef(-1);

  function open(value:Panel){show("");setPanel(value)}
  function apply(data:Snapshot){
    if(data.rev<version.current)return;
    version.current=data.rev;
    offset.current=data.now-Date.now();
    setNow(data.now);
    setSnapshot(data);
    setError("");
  }
  async function load(){
    if(busy.current)return;
    try{
      const response=await farmRequest();
      if(!response.ok)throw Error();
      apply(await response.json());
    }catch{setError("暂时连不上农场，请重试")}
  }
  useEffect(()=>{
    void load();
    const tick=setInterval(()=>setNow(Date.now()+offset.current),1000);
    const sync=()=>{if(document.visibilityState==="visible")void load()};
    const poll=setInterval(sync,12000);
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("focus",sync);
    return()=>{
      clearInterval(tick);clearInterval(poll);
      document.removeEventListener("visibilitychange",sync);
      window.removeEventListener("focus",sync);
    };
  },[]);
  useEffect(()=>{
    if(!feedback)return;
    const timer=setTimeout(()=>show(""),2800);
    return()=>clearTimeout(timer);
  },[feedback]);
  useEffect(()=>{
    function escape(e:KeyboardEvent){if(e.key==="Escape"&&!busy.current)open(null)}
    window.addEventListener("keydown",escape);
    return()=>window.removeEventListener("keydown",escape);
  },[]);

  async function act(command:FarmCommand,stay=false){
    if(busy.current||!snapshot)return;
    busy.current=true;setPending(true);show("");
    let reload=false;
    try{
      const response=await farmRequest(command,snapshot.rev);
      const result=await response.json();
      if(!response.ok){
        reload=response.status===409;
        if(reload)open(null);
        show(result.error||"保存失败，请重试");
        return;
      }
      apply(result);
      if(!stay)open(null);
      setRename(false);
      show(result.message);
    }catch{
      reload=true;
      show("连接中断，正在核对进度");
    }finally{
      busy.current=false;setPending(false);
      if(reload)void load();
    }
  }
  const warning=error&&<div role="alert" className="error">{error} <button onClick={load}>重新连接</button></div>;
  if(!snapshot)return warning||<p className="strip">正在打开农场…</p>;
  const {farm}=snapshot;
  const {plots,pig,stock}=farm;
  const order=orders[farm.order%orders.length];
  const needs=Object.entries(order.items) as [Goods,number][];
  const ready=needs.every(([key,n])=>stock[key]>=n);
  const petToday=pig.pets[me]===farmDay(now);
  const pets=Object.values(pig.pets).filter(d=>d===farmDay(now)).length;
  const pigLevel=1+Math.floor(pig.meals/5);
  const pigStatus=!pig.ready?"喂食":pig.ready<=now?"收松露":"找松露 "+clock(pig.ready-now);
  const titles={pig:"小猪窝",stock:"仓库与加工",log:"农场日记"};

  function tapPlot(index:number){
    const plant=plots[index];
    if(plant&&plant.ready<=now)void act({type:"harvest",index});
    else open(index);
  }
  function plot(index:number){
    const plant=plots[index];
    const locked=index>=plots.length;
    const ripe=plant&&plant.ready<=now;
    const watered=plant?.watered.includes(me);
    const label=locked?"开垦":!plant?"播种":ripe?"收获":watered?"生长中":"浇水";
    const title=plant?crops[plant.crop].name:"";
    return <button key={index} className={"plot"+(locked?" locked":"")+(ripe?" ripe":"")} disabled={pending}
      aria-label={"第"+(index+1)+"块地 "+title+label} onClick={()=>tapPlot(index)}>
      {locked?<><LockKeyhole size={20}/><span>{art("coin")}{prices[index]}</span></>
        :!plant?<><Plus size={23}/><span>播种</span></>
        :<>{art(ripe?plant.crop:"sprout")}<span>{ripe?"收获":<>{!watered&&art("water")}{clock(plant.ready-now)}</>}</span></>}
    </button>;
  }
  function plotMenu(index:number){
    const plant=plots[index];
    if(index>=plots.length){
      const cost=prices[index];
      return <><p>花 {cost} 金币开垦第 {index+1} 块菜地，之后就能永久使用。</p>
        <button className="farmAction" disabled={pending||farm.coins<cost||index!==plots.length} onClick={()=>act({type:"expand",index})}>
          {index!==plots.length?"请先开垦第 "+(plots.length+1)+" 块地":farm.coins<cost?"还差 "+(cost-farm.coins)+" 金币":"确认开垦"}
        </button></>;
    }
    if(!plant)return <><p>每块地收两份，两人都浇过水可以收三份。</p>
      <div className="seedChoices">{seeds.map(crop=>{
        const seed=crops[crop];
        return <button key={crop} disabled={pending||seed.cost>farm.coins} onClick={()=>act({type:"plant",index,crop})}>
          {art(crop)}<b>{seed.name}</b><small>{duration(seed.seconds)} · {seed.cost?seed.cost+" 金币":"免费"}</small>
        </button>;
      })}</div></>;
    const ripe=plant.ready<=now;
    const watered=plant.watered.includes(me);
    return <div className="plantInfo">{art(plant.crop)}
      <b>{plant.owner?name(plant.owner)+"种的":""}{crops[plant.crop].name}</b>
      <p>{ripe?"可以收获了":"还有 "+clock(plant.ready-now)+" 成熟"} · 已浇水 {plant.watered.length}/2</p>
      <p>每人可浇一次，每次缩短总时长的四分之一。两人都浇水，多收一份。</p>
      <button className="farmAction" disabled={pending||(!ripe&&watered)} onClick={()=>act({type:ripe?"harvest":"water",index})}>
        {ripe?"收获":watered?"你已浇过水":"浇水加速"}
      </button>
    </div>;
  }
  function pigMenu(){
    return <div className="pigMenu">
      {art("pig")}
      {rename?<form onSubmit={e=>{
        e.preventDefault();
        const value=new FormData(e.currentTarget).get("pigName");
        if(typeof value==="string")void act({type:"rename",name:value},true);
      }}><input name="pigName" aria-label="小猪名字" defaultValue={pig.name} required maxLength={10}/><button className="farmAction" disabled={pending}>保存</button></form>
      :<button className="pigName" aria-label="给小猪改名" onClick={()=>setRename(true)}>{pig.name} <Pencil size={15}/></button>}
      <p>成长等级 {pigLevel} · 再喂 {5-pig.meals%5} 次升级</p>
      <progress max="5" value={pig.meals%5}/>
      <p>喂一袋饲料，90 秒后带回 {1+Math.min(3,pigLevel-1)} 颗松露。每升一级多找一颗，最多四颗。</p>
      <div className="pigActions">
        {!pig.ready&&!farm.feed?<button className="farmAction" onClick={()=>open("stock")}>去加工饲料</button>:
        <button className="farmAction" disabled={pending||pig.ready>now} onClick={()=>act({type:pig.ready?"collect":"feed"},true)}>{pig.ready?pigStatus:"喂食 · 1 袋"}</button>}
        <button className="farmAction pet" disabled={pending||petToday} onClick={()=>act({type:"pet"},true)}><Heart size={16}/>{petToday?"今天摸过了":"摸摸它"}</button>
      </div>
      <p>今日摸摸 {pets}/2 · 每人得 3 金币，两人都摸再得 10 金币。</p>
    </div>;
  }
  function warehouse(){
    return <><p>每次消耗一份库存。饲料用来喂小猪，金币能买种子和开垦菜地。</p>
      {goods.map(item=><div className="stockRow" key={item}>
        {product(item)}<b>{goodsName(item)} ×{stock[item]}</b>
        {item!=="truffle"&&<button disabled={pending||!stock[item]} onClick={()=>act({type:"mill",crop:item},true)}>制饲料 +{crops[item].feed}</button>}
        <button disabled={pending||!stock[item]} onClick={()=>act({type:"sell",item},true)}>卖 {salePrice(item)} 金币</button>
      </div>)}
      <p>现有 {farm.coins} 金币 · {farm.feed} 袋饲料</p>
    </>;
  }
  function logList(){
    return <><p>农场等级 {Math.floor(farm.xp/20)+1} · 经验 {farm.xp%20}/20<br/>每次升级奖励 10 金币和 1 袋饲料。</p>{farm.log.length===0&&<p>收下地里的胡萝卜，留下第一条农场日记吧。</p>}
      {farm.log.map((entry,i)=><p className="farmLog" key={i}><time>{new Date(entry.at+28800000).toISOString().slice(5,16).replace("T"," ")}</time><b>{name(entry.who)}</b>{entry.message}</p>)}</>;
  }
  return <section className="farm">
    {warning}
    <div className="meadow">
      <div className="farmStats">
        <span title="每 20 点经验升一级">Lv.{Math.floor(farm.xp/20)+1} <progress max={20} value={farm.xp%20}/></span>
        <span aria-label={farm.coins+" 金币"}>{art("coin")}{farm.coins}</span>
        <span aria-label={farm.feed+" 袋饲料"}>{art("feed")}{farm.feed}</span>
      </div>
      <button className="pigSpot" onClick={()=>{setRename(false);open("pig")}} aria-label={"照顾小猪"+pig.name}>
        <span style={{width:Math.min(46,35+pigLevel*2)+"%"}}>{art("pig")}</span>
        <strong>{pig.name}<small>{pigStatus}</small></strong>
      </button>
      <div className="farmPlots">{prices.map((_,index)=>plot(index))}</div>
    </div>
    <div className="farmTools">
      <button onClick={()=>open("stock")}><PackageOpen size={19}/>仓库与加工</button>
      <button onClick={()=>open("log")}><BookOpen size={18}/>农场日记</button>
    </div>
    <div className="orderTicket">
      <div><h3>{order.title}的订单</h3><span>{art("coin")}+{order.reward} · 经验 +5</span></div>
      <div><div className="orderItems">{needs.map(([key,n])=><span key={key} className={stock[key]>=n?"enough":""}>{product(key)}{goodsName(key)} {stock[key]}/{n}</span>)}</div>
      <button className="farmAction" disabled={!ready||pending} onClick={()=>act({type:"deliver"})}>{ready?"交付":"备货中"}</button></div>
    </div>
    {farm.log.length?<p className="lastFarmAction">{name(farm.log[0].who)}{farm.log[0].message}</p>:<p className="lastFarmAction">点成熟的菜收获，点空地播种，点小猪喂食。</p>}
    {panel!==null&&<div className="veil" onClick={()=>{if(!pending)open(null)}}>
      <section className="sheet farmSheet" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
        <header><strong>{typeof panel==="number"?"第 "+(panel+1)+" 块菜地":titles[panel]}</strong><button aria-label="关闭" disabled={pending} onClick={()=>open(null)}><X size={19}/></button></header>
        <div className="farmPanel">{(feedback||pending)&&<div className="panelFeedback" role="status">{pending?"正在保存…":feedback}</div>}{typeof panel==="number"?plotMenu(panel):panel==="pig"?pigMenu():panel==="stock"?warehouse():logList()}</div>
      </section>
    </div>}
    {panel===null&&(feedback||pending)&&<div className="toast farmToast" role="status">{pending?"正在保存…":feedback}</div>}
  </section>;
}
