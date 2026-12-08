import React,{useState,useEffect} from "react";
import {createRoot} from "react-dom/client";
import {Heart} from "lucide-react";
import Journal from "./journal";
import PhoneViewport from "./phone-viewport";
import {session,signIn,asset} from "./network";
import "./globals.css";
function App(){
 const [token,setToken]=useState(session),[email,setEmail]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{const update=()=>setToken(session());window.addEventListener("journal-session",update);window.addEventListener("storage",update);return()=>{window.removeEventListener("journal-session",update);window.removeEventListener("storage",update)}},[]);
 if(token)return <Journal/>;
 return <PhoneViewport><div className="app"><header className="top"><div className="toolbar loginBar"><h1>两人历</h1></div></header><div className="clipboard"><img src={asset("art/clip.png")} className="clip" alt=""/><main className="loginPage"><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");try{await signIn(email);setEmail("")}catch(e){setError(e instanceof TypeError?"连接暂时中断，请稍后再试":e instanceof Error?e.message:"请稍后再试")}finally{setBusy(false)}}}><img src={asset("art/icon-192.png")} alt="" width="74" height="74"/><h2>翻开我们的手帐</h2><label className="field">手帐账号<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="输入你的邮箱" required value={email} onChange={e=>setEmail(e.target.value)}/></label>{error&&<p role="alert" className="error">{error}</p>}<button className="primary" disabled={busy}><Heart size={16}/>{busy?"正在打开…":"进入手帐"}</button><p className="hint">账号按邮箱区分，知道已登记邮箱的人可以使用对应账号。</p></form></main></div></div></PhoneViewport>
}
createRoot(document.getElementById("root")!).render(<App/>);
