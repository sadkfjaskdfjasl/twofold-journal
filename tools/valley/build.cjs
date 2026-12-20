const fs=require('node:fs'),path=require('node:path');
const locale=require('./language.cjs');
const here=__dirname,app=path.resolve(here,'../..');
const work=path.resolve(app,'../../work');
const pkg=process.env.HOLLOW_DIR||path.join(work,'harvest-hollow');
const esbuild=require(path.join(work,'journal-api/node_modules/esbuild'));
const read=f=>fs.readFileSync(f,'utf8');
const source=path.join(pkg,'public');
const out=path.join(app,'public','valley');
const root='/twofold-journal/valley';
const revision='9b23e1a1fe2b19e117a3005efce21417052ded97';
const version='v'+revision.slice(0,7);
async function build(){
  fs.mkdirSync(out,{recursive:true});
  if(!fs.existsSync(out+'/assets')){
    fs.cpSync(source+'/assets',out+'/assets',{recursive:true,filter:file=>!file.includes('/assets/landing')});
    fs.cpSync(source+'/css',out+'/css',{recursive:true});
    fs.copyFileSync(pkg+'/LICENSE',out+'/LICENSE.txt');
    fs.copyFileSync(source+'/favicon.svg',out+'/favicon.svg');
    fs.copyFileSync(app+'/public/hollow/credits.txt',out+'/credits.txt');
  }
  const result=await esbuild.build({
    absWorkingDir:app,entryPoints:[source+'/js/main.js'],bundle:true,format:'esm',target:'es2022',minify:true,metafile:true,
    nodePaths:[app+'/node_modules'],entryNames:'app-[hash]',outdir:out,legalComments:'eof',
    plugins:[{name:'journal',setup(api){
      api.onLoad({filter:/\/public\/js\/main\.js$/},({path:file})=>({contents:read(file).replace('${BRAND} ·','我们的山谷 ·')}));
      api.onResolve({filter:/\/net\/socket\.js$/},()=>({path:here+'/socket.js'}));
      api.onLoad({filter:/\/net\/asset-base\.js$/},({path:file})=>({contents:read(file).replace('export const ASSET_BASE = readBase();',"export const ASSET_BASE = '"+root+"';")}));
      api.onLoad({filter:/\/i18n\/core\.js$/},({path:file})=>({contents:read(here+'/zh.js')+'\n'+locale.core(read(file)).replace('EN[k] = en[k];','EN[k] = zhValue(k,en[k]);')}));
      api.onLoad({filter:/\/ui\/toolbar\.js$/},({path:file})=>({contents:read(file).replace("if (!def) return fallback;","if (!def) return fallback; if (def.id==='hand') return '手';")}));
      api.onLoad({filter:/\/ui\/harness\/boot\.js$/},()=>({contents:"export function bootHarness(){return ()=>{}}"}));
      api.onLoad({filter:/\/i18n\/names\.js$/},({path:file})=>({contents:locale.names(read(file)).replace('const enName = (id, family) => {',read(here+'/items.js')+'\nconst enName = (id, family) => {if(Object.hasOwn(itemZh,id))return itemZh[id];').replaceAll('pluralOf(enName(id, family), v)','enName(id, family)').replaceAll('pluralOf(en, 2)','en').replace("if (lang() !== 'bg') return english;", "if (family==='TUTORIAL'&&lessons[id])return lessons[id];if (lang() !== 'bg') return english;")}));
      api.onLoad({filter:/\/public\/js\/ui\/.*\.js$/},({path:file})=>({contents:locale.ui(file,read(file))}));
    }}]
  });
  const js=path.basename(Object.keys(result.metafile.outputs)[0]);
  for(const f of fs.readdirSync(out))if(/^app-.*\.js$/.test(f)&&f!==js)fs.unlinkSync(out+'/'+f);
  let html=read(source+'/index.html').replace(/<script type="importmap">[\s\S]+?<\/script>/,'')
    .replace(/<link rel="manifest".*?>/,'').replaceAll('="/','="./')
    .replace('<head>','<head><meta name="hh-build" content="'+version+'">')
    .replaceAll('Waking up the farm…','正在唤醒山谷…').replaceAll('Opening the gate…','正在开门…').replace('./js/main.js','./'+js).replace('</head>', '<style>'+read(here+'/journal.css')+'</style></head>');
  fs.writeFileSync(out+'/index.html',locale.html(html));
  console.log(js);
}
build().catch(e=>{console.error(e.message);process.exit(1)});
