"use client";
import {useState,useRef} from "react";
import {day,imageData,moods,type Row,type Data} from "./model";
import Places from "./places";
export type Draft={kind:string;row?:Row;defaults?:Data;after?:string};
const titles:Record<string,string>={nickname:"设置我的昵称",start:"恋爱起点",diary:"写日记",memory:"一段共同回忆",view:"我的视角",event:"纪念日",mood:"今天的心情",wish:"下次想做的事",note:"冰箱贴留言",capsule:"双人时间胶囊",letter:"写给未来",place:"标记一个地方",profile:"我的使用说明书"};
export default function Editor({draft,rows,save,close}:{draft:Draft;rows:Row[];save:(data:Data,image:string)=>Promise<void>;close:()=>void}){
 const k=draft.kind;
 const [data,set]=useState<Data>(()=>({date:day(),time:draft.row?"":new Date(Date.now()+28800000).toISOString().slice(11,16),visibility:"shared",...draft.defaults,...draft.row?.data})),[img,photo]=useState(""),[busy,wait]=useState(false),[error,err]=useState(""),[loading,reading]=useState(false);
 const fileRef=useRef<HTMLInputElement>(null);
 const change=(key:string,v:string)=>set(d=>({...d,[key]:v}));
 const input=(key:string,label:string,placeholder="",required=false,type="text")=><label className="field">{label}<input type={type} value={data[key]||""} placeholder={placeholder} required={required} maxLength={180} onChange={e=>change(key,e.target.value)} max={key==="date"&&["start","mood"].includes(k)?day():undefined}/></label>;
 const text=(label:string,p:string,required=false)=><label className="field">{label}<textarea rows={k==="diary"||k==="letter"?7:3} value={data.text||""} placeholder={p} required={required} maxLength={15000} onChange={e=>change("text",e.target.value)}/></label>;
 const choices=(key:string,items:string[],custom=false)=><><div className="chips">{items.map(x=><button type="button" className={data[key]===x?"selected":""} key={x} onClick={()=>change(key,x)}>{x}</button>)}</div>{custom&&<input aria-label="自定义心情" placeholder="也可以自己写一个词" value={data[key]||""} required={k==="mood"} onChange={e=>change(key,e.target.value)} maxLength={30}/>}</>;
 const linkSelect=(kind:string,key:string,label:string)=><label className="field">{label}<select value={data[key]||""} onChange={e=>change(key,e.target.value)}><option value="">不关联</option>{rows.filter(r=>r.kind===kind).map(r=><option value={r.id} key={r.id}>{r.data.title}</option>)}</select></label>;
 return <div className="veil"><section className="sheet" role="dialog" aria-modal="true" aria-label={titles[k]}><header><button disabled={busy} onClick={close}>取消</button><strong>{titles[k]}</strong><button type="submit" form="record" disabled={busy||loading}>{busy?"保存中":"保存"}</button></header><form id="record" onSubmit={async e=>{e.preventDefault();wait(true);err("");try{if((k==="nickname"||k==="profile")&&!data.title?.trim())throw Error("请填写昵称");await save(data,img)}catch(e){err(e instanceof Error?e.message:"保存失败，请重试")}finally{wait(false)}}}>
 {k==="nickname"&&<label className="field">我的昵称<input autoFocus required placeholder="你希望怎样署名？" maxLength={180} value={data.title||""} onChange={e=>change("title",e.target.value)}/><small>这个名字会显示在你写的每篇日记和每条心情上。</small></label>}
 {["event","memory","diary","wish","capsule","place","profile"].includes(k)&&input("title",k==="profile"?"我的昵称":k==="capsule"?"给未来的问题":"标题",{event:"比如，我们的周年纪念",diary:"给今天起个名字",memory:"比如，第一次去海边",wish:"比如，一起去看海",profile:"对方怎么称呼你",place:"比如，初次见面的面馆",capsule:"明年今天，我们会在哪里？"}[k],true)}
 {["event","start","diary","memory","capsule","mood"].includes(k)&&input("date",k==="capsule"?"开封日":k==="start"?"在一起的第一天":"日期","",true,"date")}
 {["diary","mood"].includes(k)&&<>{input("time","记录时间（北京时间）","",!draft.row,"time")}<label className="ipOption"><input type="checkbox" checked={data.includeIP==="1"} onChange={e=>change("includeIP",e.target.checked?"1":"0")}/>附上打码 IP</label><p className="hint">保存时的网络地址将隐藏末段，随本条记录一起展示。</p></>}
 {k==="event"&&<>{text("这次想怎么过","留一个小计划")}<label className="field">重复<select value={data.repeat||"once"} onChange={e=>change("repeat",e.target.value)}><option value="once">仅这一次</option><option value="annual">每年重复</option></select></label></>}
 {["diary","mood"].includes(k)&&<><div className="field">心情{choices("mood",moods,true)}</div>{k==="mood"&&<div className="field">希望你怎么陪我{choices("care",["抱抱我","陪我聊聊","一起散步","让我静一静"])}{input("text","想说的话","写给今天的一句话")}</div>}</>}
 {k==="diary"&&text("正文","今天有哪些细节，想留给以后的自己？",true)}
 {["diary","mood"].includes(k)&&<label className="field">谁可以看<select value={data.visibility} onChange={e=>change("visibility",e.target.value)}><option value="shared">两人可见</option><option value="private">仅自己可见</option></select></label>}
 {k==="memory"&&<>{text("我记得的细节","写下当天的一个画面")}{linkSelect("event","event","关联纪念日")}{linkSelect("place","place","关联地点")}{linkSelect("wish","wish","已完成的心愿")}</>}
 {k==="view"&&text("我眼中的那一天","同一天，还有我的这个视角。",!img&&!draft.row?.data.photo)}
 {k==="wish"&&<>{input("tag","适合什么时候","比如，下雨天、只有一小时")}{text("想做的事","有什么想提前记下来？")}</>}
 {k==="note"&&text("留给对方","冰箱里的桃子给你留了一个。",true)}
 {k==="letter"&&text("封存的信","写完保存，等约定的那一天一起拆开。",true)}
 {k==="capsule"&&<p className="hint">建好后，两个人分别写信。到开封日就能一起拆开。</p>}
 {k==="place"&&<><div className="field">点地图选位置<Places items={[]} autoLocate={!draft.row} point={data.lat && data.lng?[+data.lat,+data.lng]:undefined} select={(lat,lng)=>set(d=>({...d,lat,lng}))}/></div><div className="pair">{input("lat","纬度","-85 至 85",true)}{input("lng","经度","-180 至 180",true)}</div>{text("这里的故事","为什么想记住这个地方？")}</>}
 {k==="profile"&&<>{input("drink","最近爱喝什么","比如，少冰的桂花拿铁")}{input("comfort","累的时候，希望怎么陪我","比如，陪我散一会儿步")}{input("gift","会让我开心的小事","比如，路过时带一枝花")}</>}
 {["diary","memory","view","event"].includes(k)&&<div className="field">照片{(img||draft.row?.data.photo)&&<img className="photoPreview" alt="本页照片" src={img||draft.row!.data.photo}/>}<input hidden ref={fileRef} type="file" accept="image/*" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;reading(true);try{photo(await imageData(f));err("")}catch{err("无法读取这张照片，请换用 JPG 或 PNG 格式。")}finally{reading(false)}}}/><button type="button" className="soft" onClick={()=>fileRef.current?.click()}>{loading?"正在读取…":img||draft.row?.data.photo?"更换照片":"＋ 从手机相册选择"}</button></div>}
 {error&&<p className="error" role="alert">{error}</p>}<button className="primary" disabled={busy||loading}>{busy?"正在保存…":"保存"}</button></form></section></div>
}
