import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,BookOpen,X} from 'lucide-react';
import {asset,signOut} from './network';
import './valley.css';

type Props={nickname:string;problem:string;retry:()=>void;close:()=>void};
export function Valley({nickname,problem,retry,close}:Props){
  const [launched,launch]=useState(false);
  useEffect(()=>{
    if(!nickname)return;
    sessionStorage.setItem("valley.nickname",nickname);
    launch(true);
  },[nickname]);
  const ref=useRef<HTMLIFrameElement>(null);
  const [guide,help]=useState(false),[ready,set]=useState(false),[slow,warn]=useState(false);
  useEffect(()=>{
    if(!launched)return;
    const timer=setTimeout(()=>warn(true),23000);
    const receive=(e:MessageEvent)=>{
      if(e.origin!==location.origin||e.source!==ref.current?.contentWindow)return;
      if(e.data==='valley:ready'){set(true);clearTimeout(timer)}
      if(e.data==='valley:login')signOut();
    };
    window.addEventListener('message',receive);
    return()=>{clearTimeout(timer);window.removeEventListener('message',receive)};
  },[launched]);
  function leave(){
    const w=ref.current?.contentWindow as (Window&{__hh?:{store:{pending:unknown[]}}})|null;
    if(w?.__hh?.store?.pending?.length&&!confirm('还有操作正在保存，确定现在离开山谷吗？'))return;
    close();
  }
  return <div className="valleyRoom">
    <header><button onClick={leave} aria-label="返回手帐"><ChevronLeft size={18}/>手帐</button><strong>我们的山谷</strong>
      <button onClick={()=>help(true)}><BookOpen size={16}/>指南</button></header>
    {launched?<iframe ref={ref} title="双人山谷" allow="fullscreen; autoplay" src={asset("valley/index.html?v=1")}/>:
      <div className="valleyLoading" role="status">{problem?<>{problem}<button className="primary" onClick={retry}>重新连接</button></>:"正在打开山谷…"}</div>}
    {slow&&!ready&&<div className="valleyRetry">连接时间较长，请检查网络。<button onClick={()=>ref.current?.contentWindow?.location.reload()}>重试</button></div>}
    {guide&&<div className="veil" onClick={()=>help(false)}><section className="sheet" onClick={e=>e.stopPropagation()}>
      <header><strong>山谷旅行指南</strong><button aria-label="关闭" onClick={()=>help(false)}><X size={18}/></button></header>
      <article><h3>从一粒小麦开始</h3>
      <p>你们共同经营这座山谷，等级、仓库和金币都由两人共享。</p>
      <p>点空地块，选小麦。成熟后用手指划过田地收获。拖动空白处移动视角，双指缩放和旋转。</p>
      <h3>一起经营</h3>
      <p>在集市买动物住所、果树和工坊。收获谷物制作饲料，喂养动物，再把农产品加工成订单商品。点等级星星查看下次解锁内容。</p>
      <p>去河边钓鱼，参加农展会，修复小镇和老屋。留意空中的气球。两人同时上线可以互送礼物、合做料理、坐在长椅上等日落。</p>
      <h3>离开之前</h3>
      <p>进度自动保存。两人同在时约每 3.5 秒同步，单人时约 10 秒。出现连接提示时，请等保存完成再离开。山谷使用游戏内金币和橡果，无需充值。</p>
      <p><a href={asset("valley/credits.txt")} target="_blank" rel="noreferrer">Harness Hollow · 开源许可及鸣谢</a></p></article>
    </section></div>}
  </div>;
}
