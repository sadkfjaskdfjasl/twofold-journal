import type {FarmState,Site,Point} from "../farmModel";
export type View={
  sync(farm:FarmState,now:number,preview:{site:Site;source:number}|null,valid:boolean):void;
  presence(point:Point|undefined,nickname:string):void;
  walk(p:Point):void;focus(p:Point):void;zoom(factor:number):void;
  orbit(radians:number):void;pan(dx:number,dy:number):void;
  ground(p:Point):Point;dispose():void;blossom(index:number):void;
}
export function createWorld(host:HTMLElement,me:string,signal:AbortSignal,failed:()=>void):Promise<View>;
