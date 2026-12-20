import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,BookOpen,X} from 'lucide-react';
import {asset,signOut} from './network';
import './valley.css';

type Receipt={at:number;label:string;fireworks:boolean};
type Rewards={recent:Receipt[];rain:number};
type Props={me:string;photos:string[];nickname:string;problem:string;retry:()=>void;close:()=>void};
export function Valley({me,photos,nickname,problem,retry,close}:Props){
  const [rewards,update]=useState<Rewards>({recent:[],rain:0});
  const [banner,show]=useState<Receipt[]>([]);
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
      if(e.data?.kind==='valley:rewards'&&Array.isArray(e.data.recent)){
        const r:Rewards=e.data;
        update(old=>old.recent[0]?.at===r.recent[0]?.at&&old.rain===r.rain?old:r);
      }
      if(e.data==='valley:login')signOut();
    };
    window.addEventListener('message',receive);
    return()=>{clearTimeout(timer);window.removeEventListener('message',receive)};
  },[launched]);
  useEffect(()=>{
    if(!ready||!me)return;
    const key='valley.received.'+me;
    const last=Number(localStorage.getItem(key)||0);
    const batch=rewards.recent.filter(r=>r.at>last);
    if(!batch.length)return;
    const timer=setInterval(()=>{
      const frame=ref.current?.contentWindow as (Window&{__hh?:{playableAt?:number}})|null;
      if(frame?.__hh?.playableAt==null||document.hidden)return;
      clearInterval(timer);
      show(batch);
      localStorage.setItem(key,String(batch[0].at));
    },500);
    return()=>clearInterval(timer);
  },[ready,rewards,me]);
  useEffect(()=>{
    if(!banner.length)return;
    const timer=setTimeout(()=>show([]),5200);
    return()=>clearTimeout(timer);
  },[banner]);
  function leave(){
    const w=ref.current?.contentWindow as (Window&{__hh?:{store:{pending:unknown[]}}})|null;
    if(w?.__hh?.store?.pending?.length&&!confirm('还有操作正在保存，确定现在离开山谷吗？'))return;
    close();
  }
  return <div className="valleyRoom">
    <header><button onClick={leave} aria-label="返回手帐"><ChevronLeft size={18}/>手帐</button><strong>我们的山谷</strong>
      <button onClick={()=>help(true)}><BookOpen size={16}/>指南</button></header>
    {launched?<iframe ref={ref} title="双人山谷" allow="fullscreen; autoplay" src={asset("valley/index.html?v=2")}/>:
      <div className="valleyLoading" role="status">{problem?<>{problem}<button className="primary" onClick={retry}>重新连接</button></>:"正在打开山谷…"}</div>}
    {slow&&!ready&&<div className="valleyRetry">连接时间较长，请检查网络。<button onClick={()=>ref.current?.contentWindow?.location.reload()}>重试</button></div>}
    {banner.length>0&&!guide&&<div role="status" className="valleyGift">
       {banner.some(g=>g.fireworks)&&<div className="valleyLights" aria-hidden><i/><i/><i/></div>}
       <b>手帐送来了礼物</b>
       {banner.slice(0,2).map((r,i)=><div key={i}>{r.label}</div>)}
       {banner.length>2&&<small>共 {banner.length} 条，详情见指南</small>}
    </div>}
    {guide&&<div className="veil" onClick={()=>help(false)}><section className="sheet" onClick={e=>e.stopPropagation()}>
      <header><strong>山谷旅行指南</strong><button aria-label="关闭" onClick={()=>help(false)}><X size={18}/></button></header>
      <article><h3>从一粒小麦开始</h3>
      <p>你们共同经营这座山谷，等级、仓库和金币都由两人共享。</p>
      <p>点空地块，选小麦。成熟后用手指划过田地收获。拖动空白处移动视角，双指缩放和旋转。</p>
      <h3>一起经营</h3>
      <p>在集市买动物住所、果树和工坊。收获谷物制作饲料，喂养动物，再把农产品加工成订单商品。点等级星星查看下次解锁内容。</p>
      <p>去河边钓鱼，参加农展会，修复小镇和老屋。留意空中的气球。两人同时上线可以互送礼物、合做料理、坐在长椅上等日落。</p>
      <h3>手帐送来的礼物</h3>
      <p>只计算共享记录。进入山谷时自动结算，留在山谷时约每分钟检查一次。装饰已放进仓库，播种会优先使用免费种子。</p>
      {rewards.rain>0&&<b>还有 {rewards.rain} 场及时雨，种下作物后自动浇灌。</b>}
      {rewards.recent.length>0&&<ol className="valleyReceipts">{rewards.recent.map((r,i)=><li key={i}><time>{new Date(r.at+28800000).toISOString().slice(5,10).replace("-",".")}</time>{r.label}</li>)}</ol>}
      <p>每日一问两人答完，每题得 20 金币。每天首次兑现兑换券，再得 10 金币。</p>
      <p>每天每人首篇共享日记送 3 颗随机种子。两人都记下当天的共享心情，送一场及时雨，普通作物剩余生长时间缩短 15%。</p>
      <p>每天第一张相册照片送花坛。给心愿添加回忆，每个完成的心愿送一座爱心花门。</p>
      <p>地图标记时填写城市，每个新城市送一只纪念风铃。没填城市的地点，每天只送一次。</p>
      <p>相恋第 100 天送樱花树，恋爱周年送凉亭与烟花。错过当天也能补领最近一次周年礼物。</p>
      {photos.length>0&&<><h3>山谷相框</h3><div className="valleyPhotos">{photos.map((src,i)=><img key={i} src={src} alt="相册留影"/>)}</div></>}
      <h3>离开之前</h3>
      <p>进度自动保存。两人同在时约每 3.5 秒同步，单人时约 10 秒。出现连接提示时，请等保存完成再离开。山谷使用游戏内金币和橡果，无需充值。</p>
      <p><a href={asset("valley/credits.txt")} target="_blank" rel="noreferrer">Harness Hollow · 开源许可及鸣谢</a></p></article>
    </section></div>}
  </div>;
}
