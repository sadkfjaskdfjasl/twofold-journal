import * as T from "three";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {createCamera} from "./camera";
import {findPath,COST} from "./path";
import {stage} from "./time";
import {pack} from "./pack";
import {asset} from "../network";
import {crops,buildings} from "../farmModel";

const xyz=({x,y})=>new T.Vector3(x/25,0,y/16);
const coord=v=>({x:Math.round(v.x*25),y:Math.round(v.z*16)});
const home={x:548,y:503};
const turn=Math.PI/4;
const floor=new T.Plane(new T.Vector3(0,1,0),0);
const box=new T.BoxGeometry(1,1,1);
function mapTexture(){
  const c=document.createElement("canvas");
  c.width=c.height=2048;
  const g=c.getContext("2d");
  let seed=416;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  function dot(x,y,w,h,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill();
  }
  g.fillStyle="#a0c95a";g.fillRect(0,0,2048,2048);
  for(let i=0;i<2300;i++)dot(rand()*2048,rand()*2048,20+rand()*80,15+rand()*50,i%2?"#f1f96614":"#47884a12");
  g.lineCap="round";
  for(const [color,w] of [["#90b449",66],["#e2b876",58],["#f3d18b",52]]){
    g.strokeStyle=color;g.lineWidth=w;
    g.beginPath();g.moveTo(0,1000);g.bezierCurveTo(750,1000,725,897,932,935);
    g.bezierCurveTo(1240,992,1365,780,2050,850);g.stroke();
    g.beginPath();g.moveTo(900,1960);g.bezierCurveTo(900,1490,680,1310,866,941);g.lineTo(778,723);g.stroke();
  }
  for(let i=0;i<35000;i++)dot(rand()*2048,rand()*2048,rand()*5+1,rand()*2+1,i%3?"#fffac343":"#54703526");
  for(let i=0;i<750;i++){
    const x=rand()*2048,y=rand()*2048;
    if(Math.abs(y-925)<65||Math.abs(x-813)<51)continue;
    for(let k=-1;k<=1;k++)dot(x+k*6,y+rand()*8,3,4,"#578d3c77");
    if(i%4===0)dot(x,y,4,4,i%8?"#fff8d4":"#ffcb46");
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}
async function unpack(signal){
  const res=await fetch(asset("hollow/"+pack),{signal});
  if(!res.ok)throw Error("模型加载失败");
  const buffer=await res.arrayBuffer(),dv=new DataView(buffer),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const parts=new Map(),motions=new Map(),roots=[];
  for(let offset=0;offset<buffer.byteLength;){
    signal.throwIfAborted();
    const length=dv.getUint32(offset,true);offset+=4;
    const {scene,animations}=await loader.parseAsync(buffer.slice(offset,offset+length),"");
    offset+=length;roots.push(scene);
    scene.traverse(o=>{if(o.name){parts.set(o.name,o);if(animations.length)motions.set(o.name,animations)}});
  }
  return {parts,motions,roots};
}

export async function createWorld(host,me,signal,failed){
  const canvas=document.createElement("canvas");
  const context=canvas.getContext("webgl2",{antialias:true,alpha:false,powerPreference:"low-power"});
  if(!context)throw Error("当前浏览器不支持三维地图");
  const {parts,motions,roots}=await unpack(signal);
  signal.throwIfAborted();
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  scene.background=new T.Color(0xc1e8ee);
  scene.fog=new T.FogExp2(0xd4ebd3,0.002);
  const rig=createCamera({x:21.25,z:31.5});
  rig.setBounds({x0:10,x1:34,z0:13,z1:54});
  const camera=rig.camera;
  const ray=new T.Raycaster();
  const light=new T.DirectionalLight(0xffefd8,2.05);
  light.position.set(8,32,42);light.target.position.set(22,0,31);
  scene.add(light,light.target,new T.HemisphereLight(0xfffcf5,0xe4e5c9,1.85));
  light.castShadow=true;light.shadow.mapSize.set(1024,1024);
  Object.assign(light.shadow.camera,{left:-27,right:27,top:34,bottom:-34,near:1,far:95});
  light.shadow.normalBias=.035;light.shadow.bias=-.0004;
  const grass=mapTexture();
  const ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshLambertMaterial({map:grass}));
  ground.rotation.x=-Math.PI/2;ground.position.set(22,-.025,32);ground.receiveShadow=true;scene.add(ground);
  const sea=new T.Mesh(new T.PlaneGeometry(1000,1000),new T.MeshBasicMaterial({color:0x7ac7dc}));
  sea.rotation.x=-Math.PI/2;sea.position.y=-.19;scene.add(sea);
  function model(parent,key,scale=1,x=0,z=0,yaw=0,actor=false){
    const original=parts.get(key);
    if(!original)throw Error("未找到农场模型 "+key);
    const obj=actor?original:original.clone();
    obj.scale.multiplyScalar(scale);
    obj.position.multiplyScalar(scale);
    obj.position.x+=x;obj.position.z+=z;obj.rotation.y+=yaw;
    obj.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
    parent.add(obj);return obj;
  }
  const materials=new Map();
  function block(parent,color,x,y,z,w,h,d){
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
    const m=new T.Mesh(box,materials.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  function fence(parent,x,z,len,rot=0){
    const f=new T.Group();f.position.set(x,0,z);f.rotation.y=rot;parent.add(f);
    const count=Math.ceil(len/2.12);
    for(let j=0;j<count;j++)model(f,"decor-picket_fence",len/(count*2.12),(j-(count-1)/2)*len/count);
  }
  const trees=[];
  for(let j=0;j<73;j++){
    const angle=j*2.4,r=12+Math.sqrt(j)*2.6;
    const x=22+Math.cos(angle)*r,z=31+Math.sin(angle)*r*1.23;
    const t=model(scene,j%5?"tree-pine-mature":"decor-cherry_blossom",.7+j%5*.15,x,z,j);
    trees.push(t);
  }
  for(const z of [9,61])fence(scene,22,z,36);
  for(const x of [4,40])fence(scene,x,35,52,Math.PI/2);
  const avatar=me==="member-2"?"avatar-farmer_b":"avatar-farmer_a";
  const farmer=new T.Group();farmer.position.copy(xyz(home));scene.add(farmer);
  const body=model(farmer,avatar,1.48,0,0,0,true);
  const mixer=new T.AnimationMixer(body);
  const clips=motions.get(avatar);
  let anim;
  function play(name){
    const next=mixer.clipAction(clips.find(a=>a.name===name));
    if(next===anim)return;
    anim?.fadeOut(.14);anim=next;anim.reset().fadeIn(.14).play();
  }
  play("Idle");
  const other=new T.Group();scene.add(other);other.visible=false;
  const friend=avatar==="avatar-farmer_a"?"avatar-farmer_b":"avatar-farmer_a";
  const partner=model(other,friend,1.48,0,0,0,true);
  const partnerMixer=new T.AnimationMixer(partner);
  const otherClips=motions.get(friend);
  const idle=partnerMixer.clipAction(otherClips.find(a=>a.name==="Idle"));
  const walking=partnerMixer.clipAction(otherClips.find(a=>a.name==="Walk"));
  let lastTarget="",otherRoute=[];
  const ring=new T.Mesh(new T.RingGeometry(.65,.73,36),new T.MeshBasicMaterial({color:0xfff9dc,side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.035;farmer.add(ring);
  let sites=[],route=[],groups=[],grid,layout="",selected=null;
  const nameTag=document.createElement("span");
  nameTag.className="otherFarmer";nameTag.hidden=true;host.append(nameTag);
  function presence(point,nickname){
    other.visible=!!point;
    nameTag.hidden=!point;
    nameTag.textContent=nickname;
    if(!point){lastTarget="";return}
    const dest=xyz(point);
    if(dest.distanceTo(farmer.position)<1.3)dest.x-=1.5;
    if(!lastTarget)other.position.copy(dest);
    if(lastTarget!==dest.toArray().join()){
      otherRoute=findPath(grid,other.position,dest)?.points||[];
      lastTarget=dest.toArray().join();
    }
  }
  const petals=[];
  const previewColors=[0xd54a33,0x54f664];
  function addSite(s,farm,phase,ghost){
    const group=new T.Group();scene.add(group);group.position.copy(xyz(s));
    let child;
    switch(s.kind){
      case "house":
        model(group,"building-farmhouse",.68,0,0,.19);
        model(group,"decor-flower_bed",.68,-2.24,1.9);
        model(group,"decor-flower_bed",.68,2.2,1.68);break;
      case "barn":model(group,"building-barn",.63,0,0,.24);model(group,"decor-hay_bales",.64,-1.35,2);break;
      case "mill":model(group,"building-mill",.92);group.userData.sail=model(group,"building-mill-sails",.92);break;
      case "mail":model(group,"building-mailbox",1.48,0,0,-.45);break;
      case "tree":model(group,"tree-apple_tree-"+phase,1.36);break;
      case "cherry":model(group,"decor-cherry_blossom",1.32);break;
      case "arbor":model(group,"decor-heart_arbor",1.15);break;
      case "coop":case "pen":{
        const pig=s.kind==="pen",width=pig?4.8:4;
        fence(group,0,-1.72,width);fence(group,0,1.72,width);
        for(const side of [-1,1])fence(group,side*width/2,0,3.44,Math.PI/2);
        block(group,0xd1a564,0,.01,0,width,.055,3.44);
        model(group,pig?"decor-hay_bales":"decor-dog_house",pig?.72:.7,-1,-.65);
        child=model(group,pig?"animal-pig-rigid":"animal-chicken",pig?Math.min(1.55,1.2+.04*Math.floor(farm.pig.meals/5)):1.55,.65,.3,-1.08);
        group.userData.pet=child;child.userData.base=child.position.y;
        if(!pig)model(group,"animal-chicken-v1",1,-.88,1,.7);
        break;
      }
      case "field":{
        group.rotation.y=turn;
        model(group,"plot",1.55);
        if(phase){const leaves=model(group,phase,1.52);leaves.position.y+=.11}
        break;
      }
    }
    if(ghost){
      const d=s.kind==="field"?3.1:buildings[s.kind].width/24;
      for(const sign of [1,-1]){
        block(group,previewColors[ghost-1],0,.18,sign*d/2,d,.22,.16);
        block(group,previewColors[ghost-1],sign*d/2,.18,0,.16,.22,d);
      }
    }
    return group;
  }
  function sync(farm,now,preview,valid){
    const signature=JSON.stringify(farm.sites.map(s=>[s.kind,s.x,s.y]));
    if(signature!==layout){
      layout=signature;renderer.shadowMap.needsUpdate=true;
      grid={n:64,cost:new Float32Array(4096),plot:new Uint8Array(4096)};
      for(let i=0;i<4096;i++){
        const x=i%64+.5,z=Math.floor(i/64)+.5;
        if(x<4||x>40||z<10||z>61)continue;
        grid.cost[i]=COST.grass;
        for(const s of farm.sites){
          const v=xyz(s);
          if(s.kind==="field"){
            if(Math.abs(x-v.x)+Math.abs(z-v.z)<2.35){grid.plot[i]=1;grid.cost[i]=COST.plot}
          }else if(Math.hypot(x-v.x,z-v.z)<buildings[s.kind].width/52) {grid.cost[i]=0;break}
        }
      }
      trees.forEach(t=>t.visible=!farm.sites.some(s=>xyz(s).distanceTo(t.position)<4.3));
    }
    sites=farm.sites;
    const items=preview?[...sites,preview.site]:sites;
    for(let i=0;i<Math.max(groups.length,items.length);i++){
      const s=items[i],prev=groups[i];
      if(!s||i===preview?.source){if(prev){scene.remove(prev);renderer.shadowMap.needsUpdate=true}groups[i]=null;continue}
      const plant=s.kind==="field"&&farm.plots[s.index];
      let phase="";
      if(s.kind==="tree")phase=s.ready>now?"mature":"ready";
      if(plant){
        const n=stage({stages:[0,.1,.4,1]},{plantedAt:plant.ready-crops[plant.crop].seconds*1000,readyAt:plant.ready},now);
        phase="crop-"+(plant.crop==="berry"?"strawberry":plant.crop)+"-"+n;
      }
      const ghost=i===sites.length?(valid?2:1):0;
      const key=[s.kind,phase,ghost,s.kind==="pen"&&farm.pig.meals].join("/");
      if(prev?.name===key){const v=xyz(s);if(!prev.position.equals(v))renderer.shadowMap.needsUpdate=true;prev.position.copy(v);continue}
      if(prev)scene.remove(prev);
      renderer.shadowMap.needsUpdate=true;
      const g=addSite(s,farm,phase,ghost);
      g.name=key;groups[i]=g;
    }
    groups.length=items.length;
    project();
  }
  let w=0,h=0;
  let sized=false;
  const resize=new ResizeObserver(()=>{
    w=host.clientWidth;h=host.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);rig.resize(w/h);
    if(!sized&&rig.get().dist===71)rig.zoom(Math.min(1.12,Math.max(.75,h/w*.57)));
    sized=true;
  });
  function project(){
    if(!w||!h)return;
    const pos=new T.Vector3();
    if(other.visible){
      pos.copy(other.position);pos.y=3.25;pos.project(camera);
      nameTag.style.left=((pos.x+1)*w/2)+"px";nameTag.style.top=((1-pos.y)*h/2)+"px";
    }
    for(const el of host.querySelectorAll("[data-site]")){
      const i=Number(el.dataset.site);
      if(i<0||!groups[i])continue;
      const s=sites[i];
      const isField=s.kind==="field";
      pos.copy(groups[i].position);pos.y=isField?.24:s.kind==="mail"?1.1:1.35;
      const distance=pos.distanceTo(camera.position);
      pos.project(camera);
      const pixels=h/(distance*.536);
      const width=Math.min(115,Math.max(38,pixels*(isField?2.5:buildings[s.kind].width/26)));
      el.style.cssText="left:"+((pos.x+1)*w/2)+"px;top:"+((1-pos.y)*h/2)+"px;width:"+width+"px;height:"+Math.max(34,width*(isField?.74:.91))+"px;z-index:"+Math.round(500-distance*3)+";visibility:"+(pos.z>1||pos.z<0?"hidden":"visible");
    }
  }
  let last=performance.now(),frame=0,closed=false;
  function draw(t){
    if(closed)return;
    frame=requestAnimationFrame(draw);
    if(t-last<31||document.hidden||!w||!h)return;
    const dt=Math.min(.09,(t-last)/1000);last=t;
    rig.update(dt);
    if(other.visible){
      if(otherRoute.length){
        const next=otherRoute[0],v=new T.Vector3(next.x,0,next.z).sub(other.position);
        other.rotation.y=Math.atan2(v.x,v.z);other.position.add(v.clone().clampLength(0,dt*5));
        if(v.length()<=dt*5)otherRoute.shift();
        idle.stop();walking.play();
      }else{walking.stop();idle.play()}
      partnerMixer.update(dt);
    }
    if(route.length||otherRoute.length||selected){renderer.shadowMap.needsUpdate=true;selected=null}
    if(route.length){
      const next=route[0],v=new T.Vector3(next.x,0,next.z).sub(farmer.position);
      farmer.rotation.y=Math.atan2(v.x,v.z);
      farmer.position.add(v.clone().clampLength(0,dt*6));
      if(v.length()<=dt*6)route.shift();
    }
    play(route.length?"Walk":"Idle");mixer.update(dt);
    for(const g of groups){
      const pet=g?.userData.pet;
      if(pet){pet.position.y=pet.userData.base+.05+.05*Math.sin(t/400);pet.rotation.y=-1+.48*Math.sin(t/1100)}
      if(g?.userData.sail)g.userData.sail.rotation.z+=dt*.72;
    }
    for(let i=petals.length-1;i>=0;i--){
      const p=petals[i];p.position.y-=dt*1.5;p.position.x+=Math.cos(t/350+i)*dt;p.rotation.x+=dt*2;
      if(p.position.y<0){scene.remove(p);petals.splice(i,1)}
    }
    project();renderer.render(scene,camera);
  }
  function groundPoint(p){
    ray.setFromCamera(new T.Vector2(p.x*2/w,-p.y*2/h),camera);
    return ray.ray.intersectPlane(floor,new T.Vector3())||farmer.position;
  }
  function dispose(){
    if(closed)return;closed=true;
    cancelAnimationFrame(frame);resize.disconnect();mixer.stopAllAction();
    canvas.removeEventListener("webglcontextlost",failed);
    for(const root of [...roots,scene])root.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(const mat of [m.material].flat()){mat.map?.dispose();mat.dispose()}}});
    materials.forEach(m=>m.dispose());light.shadow.dispose();renderer.dispose();nameTag.remove();canvas.remove();
  }
  canvas.addEventListener("webglcontextlost",failed);
  host.prepend(canvas);resize.observe(host);
  frame=requestAnimationFrame(draw);
  return {dispose,sync,presence,walk(p){
      selected=xyz(p);
      route=findPath(grid,farmer.position,selected)?.points||[];
      const view=selected.clone().project(camera);
      if(Math.abs(view.x)>.71||Math.abs(view.y)>.62)rig.focus(selected.x,selected.z);
    },zoom:f=>rig.zoom(f),orbit:a=>rig.orbit(a),focus(p){const v=xyz(p);rig.focus(v.x,v.z)},
    ground:p=>coord(groundPoint(p)),
    pan(dx,dy){const scale=rig.get().dist*.536/h;rig.pan(-dx*scale,dy*scale/Math.sin(rig.get().pitch))},
    blossom(i){
      if(!groups[i]||petals.length>42)return;
      const v=groups[i].position;
      for(let j=0;j<28;j++)petals.push(block(scene,0xff98b7,v.x+Math.cos(j)*1.7,2+Math.random()*2,v.z+Math.sin(j)*1.6,.18,.05,.12));
    }};
}
