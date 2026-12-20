// Transport for the upstream SyncStore. Actions remain queued until a versioned
// response arrives. Replaying the same cid/seq after a lost response is safe.
import {session,endpoint} from '../../src/network.ts';
export class Socket {
  constructor(options) {
    Object.assign(this,options);
    this.queue=[];this.version=-1;this.serial=0;this.status='connecting';
    this.retry=0;this.welcome=true;this.peer='';this.last=0;
  }
  connect(){
    this.clock.reset();this.onOpen();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.ping()});
    window.addEventListener('online',()=>this.ping());
    window.addEventListener('pagehide',()=>{if(this.queue.length)this.flush()});
  }
  setStatus(s){if(s!==this.status){this.status=s;this.onStatus(s)}}
  send(m){this.raw(m)}
  raw(m){
    if(m.t==='hello'){this.cid=m.cid;this.welcome=true;this.schedule(0);return}
    if(m.t==='resync'){this.drop();return}
    if(m.t==='ping'){this.ping();return}
    if(m.t==='mv'){this.move=m;return}
    if(m.t==='ghost'){this.ghost=m;return}
    if(!['act','mark','emote','chat'].includes(m.t))return;
    this.queue.push(m);
    this.schedule(55);
  }
  ping(){if(Date.now()-this.last>800)this.schedule(20)}
  drop(){this.welcome=true;this.schedule(30)}
  stop(){clearTimeout(this.timer);this.stopped=true}
  schedule(delay){
    clearTimeout(this.timer);
    if(!this.stopped)this.timer=setTimeout(()=>this.flush(),delay);
  }
  async flush(){
    if(this.busy||this.stopped||!this.cid)return;
    if(document.hidden&&!this.queue.length&&!this.welcome)return;
    this.busy=true;
    const take=this.queue.slice(0,24);
    const messages=[this.move,this.ghost,...take].filter(Boolean);
    const welcome=this.welcome;
    this.welcome=false;
    this.move=this.ghost=null;
    const start=performance.now();
    const ctrl=new AbortController(),abort=setTimeout(()=>ctrl.abort(),14000);
    try{
      const result=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:ctrl.signal,
        body:JSON.stringify({action:'valley',token:session(),cid:this.cid,nickname:sessionStorage.getItem('valley.nickname'),
          version:this.version,serial:this.serial,messages,welcome})});
      if(result.status===401){this.stop();parent.postMessage('valley:login',location.origin);return}
      if(!result.ok)throw Error(String(result.status));
      const data=await result.json();
      if(data.receipts)parent.postMessage({kind:'valley:rewards',...data.receipts},location.origin);
      this.clock.add(start,data.serverNow,performance.now());
      this.queue.splice(0,take.length);
      this.version=data.version;this.serial=data.serial;this.last=Date.now();
      this.setStatus('open');
      for(const m of data.frames)this.onMessage(m);
      const peer=data.peer;
      const key=peer?JSON.stringify([peer.online,peer.name,peer.color]):'';
      if(key!==this.peer&&peer&&!data.frames.some(m=>m.t==='welcome'))this.onMessage({...peer,t:'peer'});
      this.peer=key;this.retry=0;
      parent.postMessage('valley:ready',location.origin);
      this.schedule(this.welcome||this.queue.length?55:peer?.online?3500:10000);
    }catch(e){
      this.welcome=true;
      this.setStatus('reconnecting');
      this.schedule(Math.min(20000,1000*2**Math.min(5,this.retry++)));
    }finally{clearTimeout(abort);this.busy=false}
  }
}
