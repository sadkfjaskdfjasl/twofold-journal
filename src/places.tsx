"use client";
import {useEffect,useRef,useState} from "react";
import {LocateFixed} from "lucide-react";
import {asset} from "./network";
import type {Row} from "./model";
declare global{interface Window{L:any}}
let leaflet:Promise<any>|undefined;
function loadMap(){return leaflet??=new Promise((resolve,reject)=>{const css=document.createElement("link");css.rel="stylesheet";css.href=asset("leaflet.css");document.head.appendChild(css);const script=document.createElement("script");script.src=asset("leaflet.js");script.onload=()=>resolve(window.L);script.onerror=()=>{leaflet=undefined;reject()};document.head.appendChild(script)})}
type Props = {
 items:Row[];
 select?:(lat:string,lng:string)=>void;
 open?:(id:string)=>void;
 point?:number[];
 autoLocate?:boolean;
};
type MapState = {L:any; map:any; markers:any; chosen:any; current:any};
export default function Places(props:Props){
 const container=useRef<HTMLDivElement>(null);
 const current=useRef(props);current.current=props;
 const state=useRef<MapState|null>(null);
 const [ready,setReady]=useState(false),[status,setStatus]=useState("");
 const sequence=useRef(0),manual=useRef(false);
 const markersKey=props.items.map(r=>r.id+':'+r.rev).join(',');
 const lat=props.point?.[0],lng=props.point?.[1];
 function locate(automatic:boolean){
   const view=state.current;
   if(!view)return;
   if(!navigator.geolocation){setStatus("此浏览器不支持定位，可手动点选地图。");return;}
   const attempt=++sequence.current;
   setStatus("正在获取当前位置…");
   navigator.geolocation.getCurrentPosition(position=>{
     if(sequence.current!==attempt || state.current!==view)return;
     const {latitude,longitude}=position.coords;
     if(Math.abs(latitude)>85){setStatus("当前位置超出地图范围，可手动选点。");return;}
     const coordinates=[latitude,longitude];
     view.current?.remove();
     view.current=view.L.circleMarker(coordinates,{radius:6,color:"#fff",weight:2,fillColor:"#167bb4",fillOpacity:1}).bindTooltip("当前位置").addTo(view.map);
     if(automatic && (manual.current || (current.current.select && current.current.point))){setStatus("");return;}
     view.map.setView(coordinates,15);
     current.current.select?.(latitude.toFixed(5),longitude.toFixed(5));
     setStatus(current.current.select?"已选中当前位置，可点地图微调。":"已定位到当前位置");
   },error=>{
     if(sequence.current!==attempt || state.current!==view)return;
     setStatus(error.code===1?"定位权限未开启，仍可手动浏览或选点。":"暂未取得位置，可重试或手动选点。");
   },{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
 }
 useEffect(()=>{
   let disposed=false;
   loadMap().then(L=>{
     if(disposed || !container.current)return;
     const {point,items,autoLocate}=current.current;
     const coords=items.map(r=>[Number(r.data.lat),Number(r.data.lng)]);
     const map=L.map(container.current,{scrollWheelZoom:false}).setView(point||coords[0]||[34,105],point||coords.length?12:3);
     if(coords.length>1)map.fitBounds(coords,{padding:[25,25],maxZoom:14});
     L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
     state.current={L,map,markers:L.layerGroup().addTo(map),chosen:null,current:null};
     setReady(true);
     map.on("dragstart",()=>{manual.current=true;});
     map.on("click",(e:any)=>{
       if(!current.current.select)return;
       manual.current=true;++sequence.current;
       current.current.select(e.latlng.lat.toFixed(5),e.latlng.lng.toFixed(5));setStatus("已选中地图上的地点");
     });
     if(autoLocate)locate(true);
     requestAnimationFrame(()=>{if(!disposed)map.invalidateSize();});
   }).catch(()=>{if(!disposed)setStatus("地图暂时无法加载，可稍后再试。");});
   return ()=>{disposed=true;++sequence.current;state.current?.map.remove();state.current=null;};
 },[]);
 useEffect(()=>{
   const view=state.current;if(!ready||!view)return;
   view.markers.clearLayers();
   for(const row of current.current.items){
     const label=document.createElement("span");label.textContent=row.data.title;
     view.L.circleMarker([+row.data.lat,+row.data.lng],{radius:9,color:"#fff",weight:3,fillColor:"#bd524e",fillOpacity:1})
       .bindTooltip(label).on("click",()=>current.current.open?.(row.id)).addTo(view.markers);
   }
 },[ready,markersKey]);
 useEffect(()=>{
   const view=state.current;if(!ready||!view)return;
   view.chosen?.remove();view.chosen=null;
   if(lat!==undefined&&lng!==undefined&&Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=85&&Math.abs(lng)<=180){
     view.chosen=view.L.circleMarker([lat,lng],{radius:10,color:"#176389",weight:2,fillOpacity:.2,interactive:false}).addTo(view.map);
   }
 },[lat,lng,ready]);
 return <div><div className="map" ref={container} aria-label="地点地图"/><div className="locateTools"><button type="button" className="soft" disabled={!ready} onClick={()=>locate(false)}><LocateFixed size={16}/>{props.select?"用当前位置":"定位到我"}</button><small role="status">{status}</small></div></div>;
}
