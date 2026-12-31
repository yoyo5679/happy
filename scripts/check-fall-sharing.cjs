// Offline synthetic answers only. Exercise both real share controls and their native/clipboard paths.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
function compile(file,imports={}){
 const e={};const js=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 new Function('exports','require',js)(e,id=>{assert(id in imports,'Unexpected import: '+id);return imports[id]});return e;
}
const site=compile('src/config/site.ts');
let active;
const equal=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const react={
 useState(initial){const h=active,i=h.cursor++;if(!(i in h.hooks))h.hooks[i]=typeof initial==='function'?initial():initial;return [h.hooks[i],v=>{h.hooks[i]=typeof v==='function'?v(h.hooks[i]):v;h.dirty=true}]},
 useEffect(fn,deps){const h=active,i=h.cursor++,prev=h.hooks[i];if(!prev||!equal(prev.deps,deps))h.pending.push(()=>{prev?.cleanup?.();h.hooks[i]={deps,cleanup:fn()}})},
};
const jsx=(type,props)=>({type,props});
const runtime={jsx,jsxs:jsx,Fragment:'fragment'};
const ShareText=compile('src/components/ShareText.tsx',{'react':react,'react/jsx-runtime':runtime}).ShareText;
function mount(component){const h={hooks:[],pending:[],cursor:0,dirty:true,tree:null};h.flush=()=>{let n=0;while(h.dirty){assert(++n<20,'render loop');h.dirty=false;h.cursor=0;active=h;h.tree=component();for(const f of h.pending.splice(0))f()}};h.flush();return h}
function nodes(t){if(t==null||typeof t!=='object')return [];if(Array.isArray(t))return t.flatMap(nodes);return [t,...nodes(t.props?.children),...nodes(t.props?.share)]}

const sharing=compile('src/lib/check-share.ts',{'@/config/site':site});
const gradeSharing=compile('src/lib/grade-share.ts',{'@/config/site':site});
const recommender=compile('src/lib/recommender.ts',{'@/data/products':{productsFor:()=>[{}]}});
const check=compile('src/lib/check.ts',{'./recommender':recommender});
const generic=compile('src/lib/share.ts',{'./utm':{source:()=> 'agency-test'},'./grade-share':gradeSharing,'./check-share':sharing});
const CheckTool=compile('src/app/check/CheckTool.tsx',new Proxy({react,'react/jsx-runtime':runtime,'@/components/ShareText':{ShareText},'@/lib/check-share':sharing,'@/lib/check':check},{has:()=>true,get:(o,k)=>k in o?o[k]:new Proxy({},{get:(_,name)=>String(name)})})).CheckTool;
const canonical='https://happycare.pages.dev/check';
let url=new URL(canonical+'?a='+('1'.repeat(check.checkItems.length))+'&r=6&src=agency-test#old');
const listeners={};
let pushed=0;
globalThis.window={get location(){return url},history:{state:{},replaceState(state,_,next){url=new URL(next,url)},pushState(){pushed++},back(){listeners.popstate()}},addEventListener(event,cb){listeners[event]=cb},removeEventListener(){},scrollTo(){}};
globalThis.fetch=()=>{throw Error('No network allowed in this test')};
const oldTimer=globalThis.setTimeout;globalThis.setTimeout=()=>0;
const withNavigator=value=>Object.defineProperty(globalThis,'navigator',{configurable:true,value});
(async()=>{
 const h=mount(CheckTool);
 const matches=()=>nodes(h.tree).filter(n=>n.type===ShareText);
 assert.equal(matches().length,0,'legacy links must not restore a result');
 assert.equal(url.href,canonical);
 const first=nodes(h.tree).find(n=>n.type==='button'&&n.props.role==='checkbox');
 assert.equal(first.props['aria-checked'],false);
 const fall=nodes(h.tree).find(n=>n.type==='button'&&n.props.role==='checkbox'&&n.props.children.some?.(c=>typeof c==='string'&&c.includes('넘어지신')));
 assert(fall,'recent fall question');fall.props.onClick();h.flush();
 nodes(h.tree).find(n=>n.type==='button'&&n.props.className==='btn primary').props.onClick();h.flush();
 assert.equal(pushed,1);
 assert.equal(matches().length,2);
 const rate=nodes(h.tree).find(n=>n.type==='RatePicker');assert(rate);rate.props.onChange(.06);h.flush();
 for(const path of ['/check','/check/','/check?a=legacy&r=6#old'])assert.equal(generic.resultUrl(path,check.checkItems,{},.06),canonical);
 for(const mode of ['native','clipboard','failure','cancel']){
  const shared=[],copied=[];
  withNavigator({share:mode==='clipboard'?undefined:async p=>{if(mode==='cancel')throw Object.assign(new Error(),{name:'AbortError'});if(mode==='failure')throw new Error();shared.push(p)},clipboard:{writeText:async t=>copied.push(t)}});
  for(const control of matches())await mount(()=>ShareText(control.props)).tree.props.onClick();
  const onlyText='[해피케어] 가정 낙상 위험 점검표\n\n집 안의 낙상 위험을 직접 점검해 보세요.\n\n👉 자세히 보기';
  if(mode==='native')assert.deepEqual(shared,Array.from({length:2},()=>({title:'가정 낙상 위험 점검표',text:onlyText,url:canonical})));
  else assert.deepEqual(shared,[]);
  assert.deepEqual(copied,['clipboard','failure'].includes(mode)?Array(2).fill(onlyText+'\n'+canonical):[]);
 }
 const back=nodes(h.tree).find(n=>n.type==='button'&&n.props.children==='점검표로 돌아가기');back.props.onClick();h.flush();
 assert.equal(matches().length,0);
 url=new URL(canonical+'?src=agency_happycare');
 mount(CheckTool);
 assert.equal(url.search,'?src=agency_happycare','plain source tag still works as entry attribution');
 console.log('PASS: fall checklist renders, legacy results are not restored, both controls share only the generic text and clean /check URL, cancel does not copy, back works.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{globalThis.setTimeout=oldTimer});
