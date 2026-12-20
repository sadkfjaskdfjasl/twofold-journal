"use client";
import {useEffect,useState,useRef} from "react";
import {BookOpen, CalendarDays, ChevronLeft, ChevronRight, Heart, Plus, Smile, Shuffle, Maximize, NotebookTabs, Image as Picture} from "lucide-react";
import {day,diff,fmt,imageData,recordTime,nextDate,shelf,sections,type Row,type Data} from "./model";
import {asset,journalRead,journalWrite,signOut} from "./network";
import PhoneViewport from "./phone-viewport";
import Editor,{type Draft,type AlbumFile} from "./editor";
import Places from "./places";
import {Daily,Coupons,couponHint} from "./couple";
import {Valley} from "./valley";
import {profileQuestions} from "./profileQuestions";
const art=(name:string)=>asset("art/"+name+(name==="farm-pig"?".webp":".png"));
const icon=(name:string)=><img src={art(name)} className="itemIcon" alt=""/>;

const getPhoto=(r:Row)=>r.data.photo;
const directory=["farm","coupon","note","place","profile","install"];
const tabItems=[["home","今日",CalendarDays],["memory","相册",Picture],["diary","日记",BookOpen],["mood","心情",Smile],["all","手帐",NotebookTabs]] as const;
export default function Journal(){
 const [rows,setRows]=useState<Row[]>([]),[me,setMe]=useState(""),[route,routeTo]=useState("home"),[draft,edit]=useState<Draft|null>(null),[message,msg]=useState(""),[problem,fail]=useState(""),[query,search]=useState(""),[filter,filterBy]=useState("全部"),[when,whenSet]=useState(""),[today,setToday]=useState(""),[busy,setBusy]=useState(false);
 const main=useRef<HTMLDivElement>(null),latest=useRef(0),mutating=useRef(false);
 const [page,id]=route.split("/"),row=rows.find(r=>r.id===id);
 const all=(k:string)=>rows.filter(r=>r.kind===k), mine=(k:string,ref?:string)=>rows.find(r=>r.kind===k&&r.owner===me&&(!ref||r.data.ref===ref)), name=(owner:string)=>all("profile").find(x=>x.owner===owner)?.data.title||(owner===me?"我":"另一半");
 const notebook=all("book")[0],bookName=notebook?.data.title||"日记本";
 const stamp=(r:Row)=>[fmt(r.data.date),r.data.time].filter(Boolean).join(" ");
 const start=all("start")[0],elapsed=start&&today?diff(today,start.data.date)+1:0;
 const recent=all("event").map(r=>({r,date:nextDate(r.data.date,r.data.repeat==="annual",today)})).sort((a,b)=>{const x=diff(a.date,today),y=diff(b.date,today);return (x<0?1e6-x:x)-(y<0?1e6-y:y)});
 const notice=(s:string)=>msg(s);
 async function refresh(){const seq=++latest.current;try{const res=await journalRead();if(!res.ok)throw Error(res.status===401?"请登录后打开这本手帐":"连接暂时中断，请重试");const out=await res.json() as {me:string;rows:Row[]};if(seq===latest.current){setRows(out.rows);setMe(out.me);fail("")}}catch(e){if(seq===latest.current)fail(e instanceof Error?e.message:"读取失败")}}
 function syncRoute(){
   const dest=decodeURIComponent(location.hash.slice(1))||"home";
   if(dest==="blind")history.replaceState(null,"","#wish");
   routeTo(dest==="blind"?"wish":dest);
   edit(null);
   const view=history.state?.journalView;
   search(view?.query||"");
   filterBy(view?.filter||"全部");
   whenSet(view?.when||"");
   requestAnimationFrame(()=>main.current?.scrollTo(0,view?.scroll||0));
 }
 useEffect(()=>{
   syncRoute();
   const load=()=>{setToday(day());void refresh()};
   load();
   window.addEventListener("hashchange",syncRoute);
   window.addEventListener("focus",load);
   const timer=setInterval(()=>{if(document.visibilityState==="visible")load()},20000);
   return()=>{
     clearInterval(timer);
     window.removeEventListener("focus",load);
     window.removeEventListener("hashchange",syncRoute);
   };
 },[]);
 useEffect(()=>{if(!message)return;const timer=setTimeout(()=>msg(""),3300);return()=>clearTimeout(timer)},[message]);
 useEffect(()=>{const esc=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!mutating.current)edit(null)};document.addEventListener("keydown",esc);return()=>document.removeEventListener("keydown",esc)},[]);
 const topLevel=tabItems.some(([key])=>key===route);
 function go(to:string){
   if(to===route){main.current?.scrollTo(0,0);return;}
   const journalView={query,filter,when,scroll:main.current?.scrollTop||0};
   history.replaceState({...history.state,journalView},"");
   history.pushState({journalParent:route},"","#"+encodeURI(to));
   syncRoute();
 }
 function back(){
   if(history.state?.journalParent){history.back();return;}
   // A saved link opened directly has no previous screen in this journal.
   history.replaceState(null,"","#"+(id?page:page==="timeline"?"home":"all"));
   syncRoute();
 }
 function openForm(k:string,r?:Row,defaults?:Data,after?:string){if(!me){notice(problem||"正在连接手帐，请稍后再试");return}
 if(k==="diary"&&!r){const marked=all("mood").find(x=>x.owner===me&&x.data.date===(defaults?.date||day()));if(marked)defaults={...defaults,mood:marked.data.mood,visibility:marked.data.visibility||"shared"}}
 if(k==="start")r=start;if(k==="profile")r=mine("profile");if(k==="mood"&&!r)r=all("mood").find(a=>a.owner===me&&a.data.date===(defaults?.date||day()));edit({kind:k,row:r,defaults,after})}
 async function write(kind:string,data:Data,r?:Row,image="",rid?:string){if(mutating.current)throw Error("正在保存");mutating.current=true;setBusy(true);try{
 const res=await journalWrite({kind,id:r?.id||rid||crypto.randomUUID(),rev:r?.rev||0,data,image});const o=await res.json() as {id:string;error?:string};if(!res.ok){if(res.status===409)await refresh();throw Error(o.error||"保存失败")}await refresh();return o.id as string
 }finally{mutating.current=false;setBusy(false)}}
 async function saveAlbum(files:AlbumFile[],data:Data,update:(id:string,status:AlbumFile["status"],error?:string)=>void){
   if(mutating.current)throw Error("正在保存");
   mutating.current=true;setBusy(true);
   let failed=0;
   try{
     for(const item of files.filter(f=>f.status!=="saved")){
       update(item.id,"uploading");
       try{
         let image:string;
         try{image=await imageData(item.file);}catch{throw Error("无法读取，请换用 JPG 或 PNG");}
         const res=await journalWrite({kind:"memory",id:item.id,rev:0,data,image});
         if(res.status===409){
           const sync=await journalRead();
           const records:Row[]=sync.ok?(await sync.json()).rows:[];
           if(!records.some(r=>r.id===item.id&&r.owner===me&&r.kind==="memory"&&r.data.photo))throw Error("同步失败，请重试");
         }else if(!res.ok){const out=await res.json();throw Error(out.error||"上传失败，请重试");}
         update(item.id,"saved");
       }catch(error){failed++;update(item.id,"failed",error instanceof TypeError?"网络中断，请重试":error instanceof Error?error.message:"上传失败，请重试");}
     }
     await refresh();
     if(failed)throw Error("还有 "+failed+" 张未保存，可重试或移除。");
     edit(null);go(files.length===1&&draft?.after?draft.after.replace("NEW",files[0].id):"memory");notice("已保存 "+files.length+" 张照片");
   }finally{mutating.current=false;setBusy(false);}
 }
 async function toggle(k:string,ref:string){const prev=mine(k,ref);try{await write(k,{ref,active:prev?.data.active==="1"?"0":"1"},prev)}catch(e){notice(String(e))}}
 function navRow(k:string,hint?:string){return <button key={k} className="listrow" onClick={()=>go(k)}>{icon(sections[k][1])}<b>{sections[k][0]}</b><small>{hint}</small><ChevronRight size={16}/></button>}
 const partner=rows.find(r=>r.owner!==me)?.owner||"";
 const moodsToday=all("mood").filter(r=>r.data.date===today);
 function head(text:string,aside?:React.ReactNode){return <div className="sectionHead"><h2>{text}</h2>{aside}</div>}
 const textLink=(label:string,f:()=>void)=><button className="textlink" onClick={f}>{label}<ChevronRight size={13}/></button>;
 function books(){return <div className="books">{shelf.map(b=><button className={"book "+b.art} key={b.kind} onClick={()=>go(b.kind)} style={{backgroundImage:"url("+asset("art/cover-"+b.art+".jpg")+")"}}><div className="bookType">{b.en}</div><strong>{b.name}</strong><span>{all(b.kind).length} {b.unit}</span></button>)}</div>}
 const diffLabel=(n:number)=>n===0?"就在今天":n>0?"还有":"已经";
 function eventBar(r:Row,d:string){const n=diff(d,today);return <button className={"eventBar "+(n<0?"past":"")} onClick={()=>go("event/"+r.id)} key={r.id}><span>{r.data.title} <small>{diffLabel(n)}</small></span><b>{Math.abs(n)}</b><em>天</em></button>}
 function hero(){const digits=String(start?elapsed:today.slice(8)||"··").split("");return <button className="hero" aria-label={start?"修改恋爱起点":"设置恋爱起点"} onClick={()=>openForm("start")}><span className="dateTab"><i/> {today?fmt(today):"今日"} <i/></span><span className="heroBody"><span className="heroCopy"><small><i className="tinyHeart">♥</i> {start?"恋爱纪念":"今日手帐"}</small><strong>{start?"我们在一起":"两个人的日历"}</strong><span>{start?"始于 "+fmt(start.data.date):"＋ 设置恋爱起点"}</span></span><span className="flipGroup">{digits.map((n,i)=><i className="flip" key={i}>{n}</i>)}<em>{start?"天":"日"}</em></span></span></button>}
 function moodsModule(){
   return <>{head("今天的心情")}<div className="moodDuo">{[me,partner].map((u,i)=>{
     const mood=u?moodsToday.find(r=>r.owner===u):undefined;
     const label=mood?.data.mood||"还没记录";
     const emoji=label.match(/^\p{Extended_Pictographic}\S*\s+/u)?.[0];
     return <div className={"moodTile tint"+i} key={i}>
       <span className="moodFace">{emoji?.trim()||(i?"☾":"☀")}</span>
       <span><b>{u?name(u):"另一半"}</b><small>{label.slice(emoji?.length||0)}</small>
         {mood&&<small>{mood.data.time||recordTime(mood)}</small>}
       </span>
     </div>;
   })}</div></>;
 }
 function home(){
   const upcoming=recent.filter(item=>item.date>=today).slice(0,3);
   return <>{hero()}{moodsModule()}
     {today&&me&&<Daily {...{me,name,today,busy,write}} rows={all("answer")}/>}
     {upcoming.length>0&&<>{head("纪念日倒计时")}{upcoming.map(({r,date})=>eventBar(r,date))}</>}
     {timeline()}
   </>;
 }
 const empty=(title:string,desc:string,k?:string)=><div className="empty">{icon(sections[page]?.[1]||"calendar")}<h3>{title}</h3><p>{desc}</p>{k&&<button className="primary" onClick={()=>openForm(k)}>{sections[page]?.[2]||"写下第一条"}</button>}</div>;
 function byline(r:Row){
   const signed=r.kind==="diary"||r.kind==="mood";
   return <small className={signed?"recordByline":undefined}>
     {signed?<><strong>{name(r.owner)}</strong><span>{recordTime(r)}</span></>:stamp(r)||name(r.owner)}
     {signed&&r.data.includeIP==="1"&&<span className="networkLabel">IP 属地 · {r.data.region||"属地未知"}</span>}
     {r.data.visibility==="private"&&<span> · 仅自己可见</span>}
   </small>;
 }
 function card(r:Row){return <button className={"entry "+r.kind} key={r.id} onClick={()=>go(r.kind+"/"+r.id)}>{r.data.photo&&<img loading="lazy" className="thumb" alt="" src={getPhoto(r)}/>}<span>{byline(r)}<b>{r.data.title||r.data.mood||r.data.text||(r.kind==="memory"?"相册照片":sections[r.kind]?.[0])}</b><em>{[r.data.tag,r.data.care,r.data.title||r.data.mood?r.data.text:""].filter(Boolean).join(" · ")}</em></span><ChevronRight size={16}/></button>}
 function timeline(){
   const entries=rows.filter(r=>["memory","mood","event","diary"].includes(r.kind))
     .filter(r=>page!=="home"||r.data.visibility!=="private")
     .filter(r=>page!=="home"||r.data.date<today||r.kind==="diary"||r.kind==="memory")
     .sort((a,b)=>stamp(b).localeCompare(stamp(a)));
   function shuffle(){
     const r=entries[Math.floor(Math.random()*entries.length)];
     go(r.kind+"/"+r.id);
   }
   return <>{head("恋爱时间线",entries.length>1&&<button className="textlink" onClick={shuffle}><Shuffle size={15}/> 随机翻一天</button>)}
     {entries.map((r,index)=><div key={r.id} className="timelineItem">
       {start&&r.data.date>=start.data.date&&r.data.date!==entries[index-1]?.data.date&&<small>第 {diff(r.data.date,start.data.date)+1} 天</small>}{card(r)}
     </div>)}
     {!entries.length&&<p className="strip">共享的日记和照片会按日期留在这里。</p>}
   </>;
 }
 function likesForWish(r:Row){return all("like").filter(l=>l.data.ref===r.id && l.data.active==="1");}
 function wishCard(r:Row){
   const likes=likesForWish(r),on=likes.some(l=>l.owner===me);
   const done=all("memory").some(m=>m.data.wish===r.id);
   return <div key={r.id} className="wishCard">{card(r)}{!done&&<button className="vote" disabled={busy} aria-pressed={on} onClick={()=>toggle("like",r.id)}><Heart size={16} fill={on?"currentColor":"none"}/>{likes.length>=2?"两人都想去":on?"我想去":"想去"}</button>}</div>;
 }
 function drawWish(){
   const choices=all("wish").filter(r=>likesForWish(r).length>=2&&!all("memory").some(m=>m.data.wish===r.id));
   if(!choices.length){notice("两个人都点过「想去」的待完成心愿，就能参加抽选。");return;}
   const choice=choices[Math.floor(Math.random()*choices.length)];go("wish/"+choice.id);
 }
 function list(){
 if(page==="all")return <>{books()}<div className="directory">{directory.map(k=>navRow(k,k==="profile"?"昵称与问答":k==="coupon"?couponHint(all("coupon"),me,today):undefined))}</div><div className="actions"><button className="soft" onClick={signOut}>退出当前账号</button></div></>;
 if(page==="coupon")return me?<Coupons {...{me,name,today,busy,write}} rows={all("coupon")}/>:null;
 if(page==="timeline")return timeline();
 if(page==="install")return <div className="prose"><h3>iPhone</h3><p>在 Safari 打开本站，点「分享」→「添加到主屏幕」，开启「作为网页 App 打开」。从桌面图标进入即可独立显示。</p><h3>Android</h3><p>在 Chrome 菜单选择「安装应用」或「添加到主屏幕」。支持全屏的浏览器也可以点下方按钮。</p><button className="primary" onClick={async()=>{try{if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else notice("请从主屏幕图标进入全屏体验")}catch{notice("当前浏览器请使用添加到主屏幕")}}}><Maximize size={16}/> 进入全屏</button></div>;
 if(page==="profile")return <>{[me,partner].map((u,i)=>{
   const profile=all("profile").find(r=>r.owner===u);
   const questions=profileQuestions(profile?.data);
   return <article className="profilePage" key={i}><div className="profileHeading"><h3>{profile?.data.title||(i?"另一半":"我的一页")}</h3>{!i&&textLink("编辑我的一页",()=>openForm("profile"))}</div>
     {questions.length?questions.map(item=><p key={item.id}><small>{item.prompt}</small>{item.answer||"还没填写"}</p>)
       :<p>{i?"对方还没有添加问答。":"可以在这里设置昵称，写下想让对方了解的事。"}</p>}
   </article>;
 })}</>;
 const sub=sections[page];if(!sub)return null;
 let xs=all(page).filter(r=>[r.data.title,r.data.text,r.data.tag,r.data.mood].some(s=>s?.includes(query))||!query);
 if(when)xs=xs.filter(r=>r.data.date===when);
 if(filter==="我写的")xs=xs.filter(r=>r.owner===me);
 if(filter==="已收藏")xs=xs.filter(r=>mine("star",r.id)?.data.active==="1");
 if(["待完成","已完成"].includes(filter))xs=xs.filter(r=>all("memory").some(m=>m.data.wish===r.id)===(filter==="已完成"));
 if(["diary","memory","mood"].includes(page))xs.sort((a,b)=>stamp(b).localeCompare(stamp(a)));
 return <>
 {page==="place"&&<Places autoLocate items={all("place")} open={id=>go("place/"+id)}/>}
 {all(page).length>0&&<div className="filters"><input type="search" aria-label="搜索记录" placeholder="搜索记录" value={query} onChange={e=>search(e.target.value)}/>{["diary","mood","memory"].includes(page)&&<input type="date" aria-label="按日期筛选" value={when} onChange={e=>whenSet(e.target.value)}/>}</div>}
 {["wish","note","diary"].includes(page)&&all(page).length>0&&<div className="chips">{(page==="wish"?["全部","待完成","已完成"]:page==="note"?["全部","已收藏"]:["全部","我写的"]).map(f=><button key={f} className={filter===f?"selected":""} onClick={()=>filterBy(f)}>{f}</button>)}</div>}
 {page==="wish"&&all("wish").length>0&&<button className="soft" onClick={drawWish}><Shuffle size={16}/>抽一个共同心愿</button>}
 {xs.length?(page==="event"?recent.filter(x=>xs.includes(x.r)).map(x=>eventBar(x.r,x.date)):page==="wish"?xs.map(wishCard):xs.map(card)):all(page).length?<p className="strip">没有符合条件的记录。</p>:empty(({memory:"收藏第一段回忆",diary:"翻开日记的第一页",event:"记住特别的日子",mood:"今天过得怎么样？",note:"冰箱上还有空位",wish:"下次，我们一起……",capsule:"给未来的彼此",place:"留下第一个地点"} as Record<string,string>)[page]||sub[0],({memory:"一张照片，两个人各自记得的细节。",diary:"写下今天，选择分享给对方或留给自己。",mood:"一个表情，也能说出今天的感受。",event:"从生日、周年或下一次见面开始。",place:"点开地图，记下你们来过的地方。",note:"留一句想让对方看到的话。",wish:"把随口提过的计划留在这里。",capsule:"约好一个日子，再来拆开彼此的信。"} as Record<string,string>)[page]||"",page)}</>
 }
 function detail(r:Row){
 const d=r.data,owner=r.owner===me,related=all("memory").filter(x=>[x.data.event,x.data.place,x.data.wish].includes(r.id));
 const photo=(a:Row)=>a.data.photo?<img className="recordPhoto" alt="记录的照片" src={getPhoto(a)}/>:null;
 const piece=(a:Row)=><article className="perspective" key={a.id}><small>{name(a.owner)}的视角</small>{photo(a)}<p>{a.data.text}</p></article>;
 const ownView=mine("view",r.id),letter=mine("letter",r.id);
 return <><div className="sectionHead"><span className="dateLabel">{byline(r)}</span>{owner&&r.kind!=="capsule"&&textLink("编辑",()=>openForm(r.kind,r))}</div>
 <article className={"detailBody "+r.kind}><h2>{d.title||d.mood||(r.kind==="memory"?"相册照片":sections[r.kind]?.[0])}</h2>
 {r.kind==="event"&&<div className="poster" style={d.photo?{backgroundImage:"linear-gradient(#0004,#0006),url("+getPhoto(r)+")"}:{}}><b>{diffLabel(diff(nextDate(d.date,d.repeat==="annual",today),today))}</b><strong>{Math.abs(diff(nextDate(d.date,d.repeat==="annual",today),today))}</strong><span>天 · {fmt(nextDate(d.date,d.repeat==="annual",today))}</span></div>}
 {r.kind==="place"&&<>{d.city&&<p>{d.city}</p>}<Places items={[r]}/></>}
 {r.kind!=="event"&&r.kind!=="memory"&&photo(r)}{r.kind!=="memory"&&<p>{d.text}</p>}{d.tag&&<small>适合 · {d.tag}</small>}{d.care&&<p>希望你 · {d.care}</p>}{r.kind==="diary"&&d.mood&&<p>那天的心情 · {d.mood}</p>}
 {r.kind==="memory"&&<>{piece(r)}{all("view").filter(x=>x.data.ref===r.id).map(piece)}{!owner&&<button className="soft" onClick={()=>openForm("view",ownView,{ref:r.id})}>{ownView?"编辑我的视角":"＋ 添加我的视角"}</button>}{all("mood").filter(x=>x.data.date===d.date&&x.data.visibility!=="private").map(x=><p key={x.id}>{byline(x)} · {x.data.mood}</p>)}</>}
 {r.kind==="note"&&<button disabled={busy} className="soft" onClick={()=>toggle("star",r.id)}>{mine("star",r.id)?.data.active==="1"?"★ 已收藏":"☆ 收藏纸条"}</button>}
 {["place","event","wish"].includes(r.kind)&&<>{head(r.kind==="wish"?"完成后的回忆":"关联回忆")}{related.map(card)}<button className="soft" onClick={()=>openForm("memory",undefined,{[r.kind]:r.id,title:d.title,date:day()},"memory/NEW")}>{r.kind==="wish"?"完成心愿，记为回忆":"＋ 添加一段回忆"}</button></>}
 {r.kind==="capsule"&&<>{d.date>today?<><div className="seal">✉</div><p>距离开封还有 {diff(d.date,today)} 天</p><p>{all("letter").filter(l=>l.data.ref===r.id).length} 封信已封存</p>{!letter&&<button className="primary" onClick={()=>openForm("letter",undefined,{ref:r.id})}>写信并封存</button>}</>:<>{head("胶囊已打开")}{all("letter").filter(l=>l.data.ref===r.id).map(l=><article className="perspective" key={l.id}><small>{name(l.owner)}的信</small><p>{l.data.text}</p></article>)}{!all("letter").some(l=>l.data.ref===r.id)&&<p>这枚胶囊没有封存信件。</p>}</>}</>}
 </article></>
 }
 if(page==="farm")return <PhoneViewport><div className="app">
   <Valley me={me} photos={all("memory").filter(r=>r.data.photo).slice(0,3).map(getPhoto)} nickname={me?name(me):""} problem={me?"":problem} retry={refresh} close={back}/>
 </div></PhoneViewport>;
 const title=page==="diary"?bookName:id?(sections[page]?.[0]||"手帐"):page==="home"?"两人历":sections[page]?.[0]||"手帐";
 const activeTab=page==="timeline"?"home":tabItems.some(([key])=>key===page)?page:"all";
 const createLabel=!id&&page!=="profile"&&all(page).length>0?sections[page]?.[2]:"";
 return <PhoneViewport><div className="app"><header className="top"><div className="toolbar journalToolbar">
   {!topLevel&&<button aria-label="返回" onClick={back}><ChevronLeft/></button>}
   <h1>{title}</h1>
   {createLabel&&<button className="createRecord" aria-label={createLabel} onClick={()=>openForm(page)}><Plus/></button>}
 </div></header>
 <div className="clipboard"><img className="clip" alt="" src={art("clip")}/><main ref={main}><div className="paperContent">{problem&&<div className="error" role="status">{problem} <button onClick={refresh}>重试</button></div>}{page==="home"?home():id?(row?detail(row):<p className="strip">{me?"此记录不可用":"正在翻开手帐…"}</p>):list()}</div></main>
 <nav>{tabItems.map(([k,t,I])=><button key={k} className={activeTab===k?"active":""} aria-current={activeTab===k?"page":undefined} onClick={()=>go(k)}><I size={24}/><span>{t}</span></button>)}</nav></div>
 {draft&&<Editor key={draft.kind+(draft.row?.id||"")} draft={draft} rows={rows} saveAlbum={saveAlbum} close={()=>{if(!mutating.current)edit(null)}} save={async(data,img)=>{let prev=draft.row;if(draft.kind==="mood")prev=all("mood").find(r=>r.owner===me&&r.data.date===data.date);const saved=await write(draft.kind,data,prev,img);edit(null);if(draft.after)go(draft.after.replace("NEW",saved));notice("已保存到手帐")}}/>}
 {message&&<div role="status" className="toast">{message}</div>}</div></PhoneViewport>
}
