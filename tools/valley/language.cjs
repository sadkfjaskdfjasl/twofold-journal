// The upstream "en" slot is the always-loaded base locale. Replace its user-facing
// catalog at build time. Never run translations on nicknames, player chat or notes.
const strings=require('./strings.json');
for(const [key,text] of Object.entries(strings)){
 const slots=s=>[...s.matchAll(/\{([\w$]+)(?::[\w-]+)?\}/g)].map(m=>m[1]).sort().join(',');
 if(slots(key)!==slots(text)||/[a-zA-Zа-яА-Я⁇]/.test(text.replace(/\{[\w:$-]+\}/g,'')))throw Error('请检查译文 '+key);
}
const dict=JSON.stringify(strings);
const fixed=String.raw`
const chinese=${dict};
export function valleyText(value){
 if(Array.isArray(value))return value.map(valleyText);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,v])=>[key,valleyText(v)]));
 return typeof value==='string'&&Object.hasOwn(chinese,value)?chinese[value]:value;
}
`;
function core(s){
 return fixed+s.replace("export const lang = () => cur;","export const lang = () => 'zh-CN';").replace("['en', 'bg']","['en']").replace("en: 'English'","en: '简体中文'")
 .replace(/let want = isBrowser .*?;/,"let want = 'en';")
 .replace("document.documentElement.lang = l","document.documentElement.lang = 'zh-CN'")
 .replaceAll("'en-GB'","'zh-CN'").replaceAll("'en-US'","'zh-CN'")
 .replace("if (cur !== 'en' || !s) return s;","return s;")
 .replace("&& cur === 'en' && p.textContent","&& false")
 .replace("cur === 'en' ? 'en' : cur","'zh-CN'")
 .replace("if (a < 1_000_000) return `${(v / 1000).toFixed(a < 100_000 ? 1 : 0).replace(/\\.0$/, '')}k`;","return a<1e8 ? fmtDec(v/1e4,1)+'万':fmtDec(v/1e8,1)+'亿';")
 .replace(/en: \{ s: \(n\) => [^\n]+/,"en: {s:n=>n+'秒',m:n=>n+'分',h:n=>n+'时',d:n=>n+'天'},")
 .replace("export function ordinal(n, g = 'm') {","export function ordinal(n, g = 'm') {return '第'+fmtNum(n);");
}
function names(s){
 return "import {valleyText} from './core.js';\n"+s
 .replace("if (lang() !== 'bg') return english;","if(family==='TUTORIAL'&&lessons[id])return lessons[id];if (lang() !== 'bg') return valleyText(english);")
 .replace("if (lang() !== 'bg') return null;","if(lang()==='zh-CN'){const name=enName(id,family);return name&&!/[a-zA-Z]/.test(name)?{name,pl:name,lc:name}:null;} if(lang()!=='bg')return null;")
 .replace("return (d && (d.name ?? d.title)) || String(id ?? '').replace(/_/g, ' ');","return valleyText((d && (d.name ?? d.title)) || String(id ?? '').replace(/_/g, ' '));")
 .replaceAll("pluralOf(enName(ref.$qty, ref.family), ref.n)","enName(ref.$qty, ref.family)");
}
function html(s){
 return s.replaceAll('Harness Hollow','我们的山谷').replaceAll('lang="en"','lang="zh-CN"')
 .replace(/<picture><source srcset="[^"]+logo[^]*?<\/picture>/g,'<span class="valleyWordmark">我们的山谷</span>')
 .replace(/<div class="lang-pick"[^]*?<\/div>/g,'')
 .replace(/var T = \{ en:[^]*?var opts =/,"var T={en:'正在唤醒山谷…'},L='en'; var opts =")
 .replace('document.documentElement.lang = l;', "document.documentElement.lang = 'zh-CN';")
 .replace(/<noscript>.*?<\/noscript>/,'<noscript>请启用脚本和图形加速以进入山谷。</noscript>')
 .replace(/>([^<>\n]+)</g,(raw,v)=>strings[v]?'>'+strings[v]+'<':raw)
 .replace(/(aria-label|data-tip|title)="([^"]+)"/g,(raw,k,v)=>strings[v]?k+'="'+strings[v].replaceAll('"','&quot;')+'"':raw)
 .replaceAll('0 / 25 XP','0 / 25 经验');
}
module.exports={core,names,html};

function ui(file,s){
 const id=file.split('/').pop();
 // Route UI-only choices to the translated branches. Leave protocol tags,
 // stable object identifiers and catalog registration untouched.
 s=s.replaceAll("'en-GB'","'zh-CN'").replaceAll("'en-US'","'zh-CN'");
 if(id==='fair.js')s=s.replace("['', 'I', 'II', 'III']","['','一','二','三']");
 if(id==='core.js')s=s.replace("label: m.label ?? m.item","label: it ? N(m.item) : (m.label ?? m.item)");
 if(id==='journal.js')s=s.replaceAll('${q.chain}${q.id.slice(1)}','第${"一二三四五六七八九十"[q.chain.charCodeAt(0)-65]}章 · ${q.id.slice(1)}');
 if(id==='goal-text.js')s=s.replaceAll(' ч','小时').replaceAll(' мин','分');
 if(id==='hud.js')s=s.replace(/b.dataset.tip = b.dataset.kk [^;]+;/,'b.dataset.tip = label;').replace('d.hotkey && !touchPlayer(controller)','false');
 if(id==='goals-model.js')s=s.replace('export function counted(n, id) {',"export function counted(n, id) {if(itemOf(id))return zhQty(id,n);").replace('import { taskMsg }',"import {qty as zhQty} from '../../i18n/names.js';import { taskMsg }");
 if(id==='settings.js'){
    const keyText=String.raw`
function chineseKey(label){
 const labels={Shift:'上档键',Control:'控制键',Ctrl:'控制键',Space:'空格',Enter:'回车',Escape:'退出键',Esc:'退出键',Tab:'制表键',Backspace:'退格',Alt:'换档键',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',F3:'功能键三',Delete:'删除键'};
 return String(label).replace(/[a-zA-Z]+[0-9]*/g,key=>{
  if(labels[key])return labels[key];
  for(const [i,row] of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].entries())if(key.length===1&&row.includes(key.toUpperCase()))return '字母'+'上中下'[i]+'排第'+(row.indexOf(key.toUpperCase())+1)+'键';
  return valleyText(key);
 })
}
`;
    s=keyText+"import {valleyText} from '../i18n/core.js';\n"+s.replace('langRow(),','').replace('keyHints: true','keyHints: false').replace("tr.title),","valleyText(tr.title)),").replace("artist: tr.artist","artist: valleyText(tr.artist)").replaceAll("h('kbd', k)","h('kbd', chineseKey(k))");
 }
 return s;
}
module.exports.ui=ui;
