"use client";
import {useEffect,useRef} from "react";
import {asset} from "./network";
import type {Row} from "./model";
declare global{interface Window{L:any}}
let leaflet:Promise<any>|undefined;
function loadMap(){return leaflet??=new Promise((resolve,reject)=>{const css=document.createElement("link");css.rel="stylesheet";css.href=asset("leaflet.css");document.head.appendChild(css);const script=document.createElement("script");script.src=asset("leaflet.js");script.onload=()=>resolve(window.L);script.onerror=()=>{leaflet=undefined;reject()};document.head.appendChild(script)})}
export default function Places({items,select,open,point}:{items:Row[];select?:(lat:string,lng:string)=>void;open?:(id:string)=>void;point?:number[]}){
 const el=useRef<HTMLDivElement>(null),callbacks=useRef({select,open});callbacks.current={select,open};
 const key=items.map(r=>r.id+r.rev).join(",");
 useEffect(()=>{let gone=false,map:any;loadMap().then(L=>{if(gone||!el.current)return;const pts=items.map(r=>[+r.data.lat,+r.data.lng]);map=L.map(el.current,{scrollWheelZoom:false}).setView(point||pts[0]||[34,105],point||pts.length?11:3);
 L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 const make=(p:number[],color:string)=>L.circleMarker(p,{radius:9,color:"#fff",weight:3,fillColor:color,fillOpacity:1}).addTo(map);
 items.forEach((r,i)=>{const label=document.createElement("span");label.textContent=r.data.title;make(pts[i],"#bd524e").bindTooltip(label).on("click",()=>callbacks.current.open?.(r.id))});
 if(pts.length>1)map.fitBounds(pts,{padding:[25,25],maxZoom:14});
 let chosen=point?make(point,"#127ab0"):null;map.on("click",(e:any)=>{if(!callbacks.current.select)return;const {lat,lng}=e.latlng;if(chosen)chosen.remove();chosen=make([lat,lng],"#127ab0");callbacks.current.select(lat.toFixed(5),lng.toFixed(5))});setTimeout(()=>{if(!gone)map.invalidateSize()},150)
 }).catch(()=>{if(el.current)el.current.textContent="地图暂时无法加载，可以在下方输入坐标。"});return()=>{gone=true;map?.remove()}},[key]);
 return <div className="map" ref={el} aria-label="地点地图"/>;
}
