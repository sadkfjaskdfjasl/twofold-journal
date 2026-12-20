import {asset} from "./network";
import {varieties} from "./hollow/seeds";
export function icon(key:string){
  const extra=({coop:"chicken",cherry:"cherry_blossom",arbor:"heart_arbor"} as Record<string,string>)[key];
  return asset(extra||Object.hasOwn(varieties,key)?"hollow/"+(extra||key)+".png":"art/farm-"+key+".webp");
}

