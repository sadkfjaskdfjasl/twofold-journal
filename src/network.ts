export const asset=(path:string)=>import.meta.env.BASE_URL+path;
export const endpoint = "https://oral-panda-d3gatd9ew08568b12-1554905393.ap-shanghai.app.tcloudbase.com/twofold";
const sessionKey="twofold.journal.session";
export const session=()=>localStorage.getItem(sessionKey)||"";
export function signOut(){localStorage.removeItem(sessionKey);window.dispatchEvent(new Event("journal-session"))}
async function request(body:object){
 const res=await fetch(endpoint,{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(body),cache:"no-store"});
 if(res.status===401)signOut();
 return res
}
export const journalRead=()=>request({action:"read",token:session()});
export const journalWrite=(data:object)=>request({...data,action:"write",token:session()});
export async function signIn(email:string){
 const res=await request({action:"login",email:email.trim()});
 const out=await res.json();
 if(!res.ok||!out.token)throw Error(out.error||"暂时无法进入，请重试");
 localStorage.setItem(sessionKey,out.token);window.dispatchEvent(new Event("journal-session"))
}

export const farmRequest=(command?:import("./farmModel").FarmCommand,rev?:number,position?:import("./farmModel").Point)=>
  request({action:"farm",token:session(),command,rev,position});
