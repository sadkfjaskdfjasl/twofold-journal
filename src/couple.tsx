import {useEffect,useState,type ReactNode} from "react";
import {createPortal} from "react-dom";
import {Heart,LockKeyhole,X,Gift} from "lucide-react";
import {fmt,type Data,type Row} from "./model";
import {promptFor} from "./questions";
import "./couple.css";

type Props={me:string;today:string;name:(owner:string)=>string;rows:Row[];busy:boolean;write:(kind:string,data:Data,r?:Row)=>Promise<string>};
function Sheet({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 useEffect(()=>{
  function esc(e:KeyboardEvent){if(e.key==="Escape")close()}
  document.addEventListener("keydown",esc);
  return ()=>document.removeEventListener("keydown",esc);
 },[close]);
 return createPortal(<div className="veil"><section className="sheet pairSheet" role="dialog" aria-modal="true" aria-label={title}>
   <header><strong>{title}</strong><button type="button" aria-label="关闭" onClick={close}><X size={19}/></button></header>{children}
 </section></div>,document.querySelector(".app")!);
}
const failure=(e:unknown)=>e instanceof Error&&!(e instanceof TypeError)?e.message:"连接中断，请重试";
export function Daily({me,name,today,rows,busy,write}:Props){
 const [view,open]=useState(""),[text,type]=useState(""),[error,fail]=useState("");
 const dates=[...new Set(rows.map(r=>r.data.date))].filter(d=>d<today).sort().reverse();
 const pair=(d:string)=>rows.filter(r=>r.data.date===d);
 const pending=dates.filter(d=>!pair(d).some(r=>r.owner===me)).length;
 const title=(d:string)=>pair(d)[0]?.data.title||promptFor(d);
 function change(v:string){if(!busy){fail("");type("");open(v)}}
 function answers(d:string){
   const records=pair(d),mine=records.find(r=>r.owner===me),other=records.find(r=>r.owner!==me);
   return <>
     <h3>{title(d)}</h3>
     {mine&&records.filter(r=>!r.data.sealed).map(r=><div className="pairAnswer" key={r.id}><b>{name(r.owner)}</b><small>{r.data.stamp}</small><p>{r.data.text}</p></div>)}
     {(!mine||!other)&&<div className="pairLine"><span><LockKeyhole size={13}/>{mine?"已封存，等对方回答":other?name(other.owner)+" 已答，等你揭晓":"两人答完后一起揭晓"}</span>
       {!mine&&<button className="pairInk" onClick={()=>change(d)}>{d===today?"写回答":"补答"}</button>}</div>}
   </>;
 }
 const historyLabel=pending?pending+" 题待补答":"往期";
 return <section className="pairPaper">
   <div className="pairLine"><strong><Heart size={19}/>每日一问</strong>{dates.length>0&&<button className="pairLink" onClick={()=>change("past")}>{historyLabel} ›</button>}</div>
   {answers(today)}
   {view==="past"?<Sheet title="往期问答" close={()=>change("")}><div className="pairHistory">{dates.map(d=><section key={d}><b>{fmt(d)}</b>{answers(d)}</section>)}</div></Sheet>:
   view&&<Sheet title={fmt(view)+" · 每日一问"} close={()=>change(view===today?"":"past")}>
     <form onSubmit={async e=>{e.preventDefault();if(!text.trim()||busy)return;
       try{await write("answer",{date:view,title:title(view),text});type("");open(view===today?"":"past");fail("")}catch(e){fail(failure(e))}
     }}>
       <label className="field">{title(view)}<textarea autoFocus required maxLength={800} rows={5} value={text} onChange={e=>type(e.target.value)} placeholder="写下你的答案…"/></label>
       <div className="pairHint">提交后不能修改。你们都答完，才能看到彼此的答案。</div>
       {error&&<p className="error" role="alert">{error}</p>}
       <button className="primary" disabled={busy||!text.trim()}>{busy?"保存中…":"提交回答"}</button>
     </form>
   </Sheet>}
 </section>;
}
const states:Data={sent:"待领取",claimed:"可使用",requested:"待兑现",redeemed:"已兑现",withdrawn:"已撤回",expired:"已过期"};
function status(r:Row,today:string){
 const {expires,status}=r.data;
 return expires&&expires<today&&["sent","claimed"].includes(status)?"expired":status;
}
const needsAction=(r:Row,me:string,today:string)=>status(r,today)===(r.owner===me?"requested":"sent");
export function couponHint(rows:Row[],me:string,today:string){
 const n=rows.filter(r=>needsAction(r,me,today)).length;
 return n?n+" 张待处理":"";
}
export function Coupons({me,name,today,rows,busy,write}:Props){
 const [tab,select]=useState(()=>rows.some(r=>r.owner===me&&needsAction(r,me,today))?1:0);
 const [creating,create]=useState(false),[title,setTitle]=useState(""),[text,type]=useState(""),[expires,until]=useState(""),[error,fail]=useState("");
 const groups:Row[][]=[[],[],[]];
 for(const r of rows){
   const s=status(r,today);
   groups[["withdrawn","redeemed","expired"].includes(s)?2:r.owner===me?1:0].push(r);
 }
 async function act(op:string,r?:Row){
   if(busy)return;
   if(op==="redeem"&&!confirm("已经为对方兑现「"+r?.data.title+"」了吗？确认后不能再使用。"))return;
   if(op==="withdraw"&&!confirm("确定撤回这张券吗？"))return;
   fail("");
   try{
    await write("coupon",r?{op}:{op,title,text,expires},r);
    if(!r){create(false);setTitle("");type("");until("");select(1)}
    if(["redeem","withdraw"].includes(op))select(2);
   }catch(e){fail(failure(e))}
 }
 return <div className="pairWallet">
   <div className="pairTabs">{["收到","送出","已结束"].map((s,i)=><button key={s} aria-pressed={i===tab} onClick={()=>{select(i);fail("")}}>{s} {groups[i].length}</button>)}</div>
   <button className="primary" onClick={()=>{create(true);fail("")}}><Gift size={16}/> 送一张券</button>
   {!creating&&error&&<p role="alert" className="error">{error}</p>}
   {!groups[tab].length&&<div className="pairBlank">{["还没收到券。收到后，可以选个喜欢的日子使用。","送给对方一个小约定，等对方来兑换。","兑现、撤回和过期的券会留在这里。"][tab]}</div>}
   {groups[tab].sort((a,b)=>Number(needsAction(b,me,today))-Number(needsAction(a,me,today))||b.data.stamp.localeCompare(a.data.stamp)).map(r=>{
     const mine=r.owner===me,s=status(r,today),v=r.data;
     const action=(op:string,label:string)=><button className="pairInk" disabled={busy} onClick={()=>act(op,r)}>{label}</button>;
     return <article key={r.id} className={"pairTicket "+(tab===2?"spent":mine?"sent":"")}>
       <div className="pairLine"><small>{name(r.owner)} 送出 · {v.stamp}</small><b>{states[s]}</b></div>
       <h3>{v.title}</h3>{v.text&&<p>{v.text}</p>}
       <div className="pairLine pairStub"><span>{s==="redeemed"?v.redeemedAt+" 兑现":s==="requested"?(mine?"对方想使用这张券":"等对方确认兑现"):v.expires?"有效至 "+fmt(v.expires):"长期有效"}</span>
         {s==="sent"&&(mine?action("withdraw","撤回"):action("claim","领取"))}
         {s==="claimed"&&!mine&&action("request","申请使用")}
         {s==="requested"&&(mine?action("redeem","确认兑现"):action("cancel","取消申请"))}
       </div>
     </article>
   })}
   {creating&&<Sheet title="送一张券" close={()=>{if(!busy){create(false);fail("")}}}>
     <form onSubmit={e=>{e.preventDefault();void act("send")}}>
       <label className="field">券名<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={30} required placeholder="给这张券起个名字"/></label>
       <div className="pairPresets">{["奶茶券","按摩十分钟","周末约会券","抱抱券"].map(t=><button type="button" key={t} onClick={()=>setTitle(t)}>{t}</button>)}</div>
       <label className="field">小约定（选填）<textarea value={text} onChange={e=>type(e.target.value)} maxLength={240} rows={3} placeholder="什么时候、在哪里兑现？"/></label>
       <label className="field">有效至（留空长期有效）<input type="date" value={expires} min={today} onChange={e=>until(e.target.value)}/></label>
       {error&&<p role="alert" className="error">{error}</p>}
       <button className="primary" disabled={busy||!title.trim()}>{busy?"保存中…":"送给对方"}</button>
     </form>
   </Sheet>}
 </div>
}
