import {useEffect,useRef,useState} from "react";
import {Heart, X, Pencil} from "lucide-react";
import {Valley} from "./valley";
import {asset,farmRequest} from "./network";
import FarmMap,{type MapPanel} from "./farmMap";
import {crops,seeds,orders,farmDay,goods,goodsName,unitPrice,feedYield,duration,shop,shopNotes,buildings,costOf,type Point,type Buildable,
  type FarmCommand,type Snapshot,type Goods} from "./farmModel";
import "./farm.css";
import {icon} from "./farmIcons";
function art(key:string){
  return <img className="farmArt" src={icon(key)} alt=""/>;
}
function product(key:Goods){
  return key==="truffle"?<span className="truffle" aria-hidden>🍄‍🟫</span>:art(key);
}
function clock(ms:number){
  const seconds=Math.max(0,Math.ceil(ms/1000));
  const pad=(n:number)=>String(n).padStart(2,"0");
  return (seconds>=3600?Math.floor(seconds/3600)+":":"")+pad(Math.floor(seconds/60)%60)+":"+pad(seconds%60);
}


type Couple={me:string;name:(id:string)=>string};
export default function Farm(props:Couple){
  const [travel,go]=useState(false);
  if(travel)return <Valley close={()=>go(false)}/>;
  return <Courtyard {...props} enter={()=>{sessionStorage.setItem("valley.nickname",props.name(props.me));go(true)}}/>;
}
function Courtyard({me,name,enter}:Couple&{enter:()=>void}){
  const [snapshot,setSnapshot]=useState<Snapshot>();
  const [panel,setPanel]=useState<MapPanel>(null);
  const [build,setBuild]=useState<Buildable|null>(null);
  const [fields,setFields]=useState<number[]>([]);
  const [rename,setRename]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [feedback,show]=useState("");
  const [now,setNow]=useState(Date.now);
  const position=useRef<Point>({x:548,y:503});
  const [partner,updatePartner]=useState<Point>();
  const offset=useRef(0);
  const busy=useRef(false);
  const version=useRef(-1);

  function open(value:MapPanel){show("");setPanel(value);setRename(false)}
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
      const response=await farmRequest(undefined,undefined,position.current);
      if(!response.ok)throw Error();
      const result:Snapshot=await response.json();
      updatePartner(result.partner);apply(result);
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
    if(busy.current||!snapshot)return false;
    busy.current=true;setPending(true);show("");
    let reload=false;
    try{
      const response=await farmRequest(command,snapshot.rev);
      const result=await response.json();
      if(!response.ok){
        reload=response.status===409;
        if(reload)open(null);
        show(result.error||"保存失败，请重试");
        return false;
      }
      apply(result);
      if(!stay)open(null);
      setRename(false);
      show(result.message);
      return true;
    }catch{
      reload=true;
      show("连接中断，正在核对进度");
      return false;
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
  const titles={shop:"建造与开垦",order:"小镇订单",help:"农场玩法",pig:"小猪窝",stock:"仓库与加工",log:"农场日记"};

  function plotMenu(index:number){
    const plant=plots[index];
    const count=fields.length||1;
    if(!plant)return <><p>选中 {count} 块地 · 每块地收两份，双人浇水多收一份。</p>
      <div className="seedChoices">{seeds.map(crop=>{
        const seed=crops[crop];
        const locked=seed.level>1+Math.floor(farm.xp/20);
        return <button key={crop} disabled={pending||locked||seed.cost*count>farm.coins} onClick={()=>act({type:"sweep",indices:fields,task:"plant",crop})}>
          {art(crop)}<b>{seed.name}</b><small>{locked?"Lv."+seed.level+" 解锁":duration(seed.seconds)} · {seed.cost?seed.cost*count+" 金币":"免费"}</small>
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
      {goods.filter(k=>k==="truffle"||crops[k].level===1||stock[k]>0).map(item=><div className="stockRow" key={item}>
        {product(item)}<b>{goodsName(item)} ×{stock[item]}</b>
        {item!=="truffle"&&<button disabled={pending||!stock[item]} onClick={()=>act({type:"mill",crop:item},true)}>制饲料 +{feedYield(farm,item)}</button>}
        <button disabled={pending||!stock[item]} onClick={()=>act({type:"sell",item},true)}>卖 {unitPrice(farm,item)} 金币</button>
      </div>)}
      <p>现有 {farm.coins} 金币 · {farm.feed} 袋饲料</p>
    </>;
  }
  function logList(){
    return <><p>农场等级 {Math.floor(farm.xp/20)+1} · 经验 {farm.xp%20}/20<br/>每次升级奖励 10 金币和 1 袋饲料。</p>{farm.log.length===0&&<p>收下地里的胡萝卜，留下第一条农场日记吧。</p>}
      {farm.log.map((entry,i)=><p className="farmLog" key={i}><time>{new Date(entry.at+28800000).toISOString().slice(5,16).replace("T"," ")}</time><b>{name(entry.who)}</b>{entry.message}</p>)}</>;
  }
  function panelView(){
    if(typeof panel==="number")return plotMenu(panel);
    if(panel==="pig")return pigMenu();
    if(panel==="stock")return warehouse();
    if(panel==="log")return logList();
    if(panel==="shop")return <>
      <p>选好后点地图上的空地，绿色表示可以建造。</p>
      <div className="seedChoices">{shop.map(kind=>{
        const cost=costOf(farm,kind);
        return <button key={kind} disabled={cost===undefined||cost>farm.coins} onClick={()=>{setBuild(kind);open(null)}}>
          {art(kind)}<b>{buildings[kind].name} · {cost===undefined?"已建满":cost+" 金币"}</b><small>{shopNotes[kind]}</small>
        </button>;
      })}</div><p>现有 {farm.coins} 金币 · 已开垦 {farm.plots.length}/12 块地</p></>;
    if(panel==="help")return <div className="farmHelp">
      <p><b>逛农场</b>　点草地让小农夫走过去，拖动画面四处看看。双指捏合缩放、旋转切换角度，点「找我」回到农夫身边。</p>
      <p><b>建造和搬家</b>　点「建造」选择新设施，长按现有建筑、果树或菜地可以搬迁。点空地选址，再点绿色对勾。移动免费，作物继续生长。</p>
      <p><b>种菜</b>　手指划过多块空地可一起播种。划过幼苗浇水，划过成熟作物收获。你们都浇过的菜地会多收一份。</p>
      <p><b>养猪</b>　点猪舍照顾小猪，也可以把上方的饲料拖给它。它吃饱后会找松露。每天一起摸摸它能领额外金币。</p>
      <p><b>经营</b>　红色仓库能加工饲料或卖货，邮箱可交订单。点农舍看两人的农场日记和等级。点苹果树摘果子赚金币。</p>
      <p><b>新伙伴</b>　建好鸡舍后，点小鸡喂食，再回来收蛋。两人每天都能到爱心花门许愿，第二人许愿有额外奖励。</p>
      <p>两人都在农场时，能看到对方的昵称和农夫。位置和经营进度约每 12 秒更新，离开后角色会短暂停留。</p>
      <a href={asset("hollow/credits.txt")} target="_blank" rel="noreferrer">Harvest Hollow · 开源许可与模型鸣谢</a>
    </div>;
    return (
    <div className="orderTicket">
      <div><h3>{order.title}的订单</h3><span>{art("coin")}+{order.reward} · 经验 +5</span></div>
      <div><div className="orderItems">{needs.map(([key,n])=><span key={key} className={stock[key]>=n?"enough":""}>{product(key)}{goodsName(key)} {stock[key]}/{n}</span>)}</div>
      <button className="farmAction" disabled={!ready||pending} onClick={()=>act({type:"deliver"})}>{ready?"交付":"备货中"}</button></div>
    </div>
    );
  }
  return <section className="farm">
    {warning}
    <FarmMap enter={enter} partner={partner} nickname={name(me==="member-1"?"member-2":"member-1")} onMove={p=>position.current=p} farm={farm} me={me} now={now} act={act} pending={pending} show={show} open={open}
      build={build} clearBuild={()=>setBuild(null)} ready={ready}
      sow={indices=>{setFields(indices);open(indices[0])}}/>
    {panel!==null&&<div className="veil" onClick={()=>{if(!pending)open(null)}}>
      <section className="sheet farmSheet" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
        <header><strong>{typeof panel==="number"?"第 "+(panel+1)+" 块菜地":titles[panel]}</strong><button aria-label="关闭" disabled={pending} onClick={()=>open(null)}><X size={19}/></button></header>
        <div className="farmPanel">{(feedback||pending)&&<div className="panelFeedback" role="status">{pending?"正在保存…":feedback}</div>}{panelView()}</div>
      </section>
    </div>}
    {panel===null&&(feedback||pending)&&<div className="toast farmToast" role="status">{pending?"正在保存…":feedback}</div>}
  </section>;
}
