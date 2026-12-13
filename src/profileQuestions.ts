import type {Data} from "./model";

export type ProfileQuestion = {id:string; prompt:string; answer:string};

const legacyQuestions = [
  ["drink","最近爱喝什么"],
  ["comfort","累的时候，希望怎么陪我"],
  ["gift","会让我开心的小事"]
] as const;

export function parseQuestions(value:string):ProfileQuestion[] {
  const items:unknown = JSON.parse(value);
  if(!Array.isArray(items)) throw Error("问答格式有误");
  const ids=new Set<string>();
  return items.map(item=>{
    if(!item || typeof item.id!=="string" || !item.id || ids.has(item.id) ||
       typeof item.prompt!=="string" || !item.prompt.trim() || typeof item.answer!=="string") {
      throw Error("请为每条问答填写问题");
    }
    ids.add(item.id);
    return {id:item.id,prompt:item.prompt.trim(),answer:item.answer.trim()};
  });
}

export function profileQuestions(data:Data = {}):ProfileQuestion[] {
  if(data.questions!==undefined)return parseQuestions(data.questions);
  if(!legacyQuestions.some(([id])=>data[id]!==undefined))return [];
  return legacyQuestions.map(([id,prompt])=>({id,prompt,answer:data[id]||""}));
}

// Older pages can still edit the original three answers. Preserve custom prompts and rows.
export function writeProfileQuestions(incoming:Data, previous:Data, result:Data) {
  if(incoming.questions===undefined && previous.questions===undefined)return;
  const items=incoming.questions===undefined
    ? profileQuestions(previous).map(item=>({
        ...item,answer:legacyQuestions.some(([id])=>id===item.id) && typeof incoming[item.id]==="string"
          ? incoming[item.id].trim() : item.answer
      }))
    : parseQuestions(incoming.questions);
  result.questions=JSON.stringify(items);
  for(const [id] of legacyQuestions){
    const item=items.find(row=>row.id===id);
    if(item)result[id]=item.answer;
    else delete result[id];
  }
}
