// Offline synthetic answers only. Exercise both real share controls and their native/clipboard paths.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
function compile(file,imports={}){
 const e={};const js=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 new Function('exports','require',js)(e,id=>{assert(id in imports,'Unexpected import: '+id);return imports[id]});return e;
}
const site=compile('src/config/site.ts');
const grade=compile('src/lib/grade.ts');
const sharing=compile('src/lib/grade-share.ts',{'@/config/site':site});
const generic=compile('src/lib/share.ts',{'./utm':{source:()=> 'synthetic-private-source'},'./grade-share':sharing,'./check-share':compile('src/lib/check-share.ts',{'@/config/site':site})});
let active;
const equal=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const react={
 useState(initial){const h=active,i=h.cursor++;if(!(i in h.hooks))h.hooks[i]=typeof initial==='function'?initial():initial;return [h.hooks[i],v=>{h.hooks[i]=typeof v==='function'?v(h.hooks[i]):v;h.dirty=true}]},
 useEffect(fn,deps){const h=active,i=h.cursor++,prev=h.hooks[i];if(!prev||!equal(prev.deps,deps))h.pending.push(()=>{prev?.cleanup?.();h.hooks[i]={deps,cleanup:fn()}})},
};
const jsx=(type,props)=>({type,props});
const runtime={jsx,jsxs:jsx,Fragment:'fragment'};
const ShareText=compile('src/components/ShareText.tsx',{'react':react,'react/jsx-runtime':runtime}).ShareText;
const GradeTool=compile('src/app/grade/GradeTool.tsx',new Proxy({react,'react/jsx-runtime':runtime,'@/components/ShareText':{ShareText},'@/lib/grade-share':sharing,'@/lib/grade':grade},{has:()=>true,get:(o,k)=>k in o?o[k]:new Proxy({},{get:(_,name)=>String(name)})})).GradeTool;
function mount(component){const h={hooks:[],pending:[],cursor:0,dirty:true,tree:null};h.flush=()=>{let n=0;while(h.dirty){assert(++n<20,'render loop');h.dirty=false;h.cursor=0;active=h;h.tree=component();for(const f of h.pending.splice(0))f()}};h.flush();return h}
function nodes(t){if(t==null||typeof t!=='object')return [];if(Array.isArray(t))return t.flatMap(nodes);return [t,...nodes(t.props?.children),...nodes(t.props?.share)]}
const answers=Object.fromEntries(grade.gradeQuestions.map(q=>[q.id,q.options.at(-1).value]));answers.age=1;answers.dementia=1;
const encoded=generic.encodeAnswers(grade.gradeQuestions,answers);
let current=new URL(`https://happycare.pages.dev/grade?a=${encoded}&r=6&src=synthetic-private-source#legacy`);
const historyState={hcStep:0};
globalThis.window={get location(){return current},history:{state:historyState,replaceState(state,_,url){assert.equal(state,historyState);current=new URL(url,current)},go(){}},scrollTo(){}};
globalThis.fetch=()=>{throw Error('This regression check must not send answers to a server')};
const normalSetTimeout=globalThis.setTimeout;globalThis.setTimeout=()=>0;
function navigatorWith(value){Object.defineProperty(globalThis,'navigator',{configurable:true,value})}
const canonical='https://happycare.pages.dev/grade';
function controls(h){const c=nodes(h.tree).filter(n=>n.type===ShareText);assert.equal(c.length,2,'main and fixed-bar share controls');return c}
function quiz(h){return nodes(h.tree).find(n=>n.type==='Quiz')}
function include(h,value){const c=nodes(h.tree).find(n=>n.type==='input'&&n.props.type==='checkbox');assert(c);c.props.onChange({target:{checked:value}});h.flush()}
function validate(payload,result,includeGrade){
 assert.equal(payload.url,canonical);assert.equal(new URL(payload.url).search,'');assert.equal(new URL(payload.url).hash,'');
 const text=JSON.stringify(payload);
 assert(!text.includes(encoded));assert(!text.includes('synthetic-private-source'));
 assert(!text.includes('본인부담'));assert(!text.includes(result.headline));assert(!text.includes(result.detail));
 assert(!text.includes('준비하면 좋은 용품'));assert(!text.includes('치매 진단'));assert(!text.includes('모의 점수'));
 assert.equal(text.includes(result.grade),includeGrade,'grade requires the explicit checkbox');
}
async function exercise(h,result,includeGrade,mode){
 const sent=[],copied=[];
 navigatorWith({share:mode==='native'?async p=>sent.push(p):mode==='failure'?async()=>{throw Error('Synthetic share failure')}:undefined,clipboard:{writeText:async t=>copied.push(t)}});
 for(const node of controls(h)){
  assert(!('answers' in node.props));assert(!('questions' in node.props));assert(!('rate' in node.props));
  const button=mount(()=>ShareText(node.props));await button.tree.props.onClick();
 }
 if(mode==='native'){assert.equal(sent.length,2);assert.equal(copied.length,0);for(const payload of sent)validate(payload,result,includeGrade)}
 else {assert.equal(copied.length,2);for(const text of copied){const parts=text.split('\n');validate({url:parts.pop(),text:parts.join('\n')},result,includeGrade)}}
}
(async()=>{
 const h=mount(GradeTool);
 assert(quiz(h),'legacy URL opens questions, not a restored result');
 assert.equal(nodes(h.tree).filter(n=>n.type===ShareText).length,0);
 assert.equal(current.href,canonical,'legacy answer/rate URL removed from the address bar');
 assert.equal(window.history.state,historyState,'question history is preserved');
 for(const route of ['/grade','/grade/','/grade?a=synthetic&r=15#legacy'])assert.equal(generic.resultUrl(route,grade.gradeQuestions,answers,.06),canonical,'generic helper cannot reintroduce grade answers');
 quiz(h).props.onComplete(answers);h.flush();
 const result=grade.calcGrade(answers);
 assert.equal(nodes(h.tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.checked,false);
 for(const mode of ['native','clipboard','failure'])await exercise(h,result,false,mode);
 include(h,true);for(const mode of ['native','clipboard'])await exercise(h,result,true,mode);
 const rate=nodes(h.tree).find(n=>n.type==='RatePicker');rate.props.onChange(.06);h.flush();await exercise(h,result,true,'native');
 include(h,false);await exercise(h,result,false,'native');
 include(h,true);quiz(h).props.onReturn();h.flush();assert.equal(controlsIfAny(h).length,0);
 quiz(h).props.onComplete(answers);h.flush();await exercise(h,result,false,'native');
 const copied=[];navigatorWith({share:async()=>{throw Object.assign(new Error('Synthetic cancellation'),{name:'AbortError'})},clipboard:{writeText:async t=>copied.push(t)}});
 for(const node of controls(h))await mount(()=>ShareText(node.props)).tree.props.onClick();assert.equal(copied.length,0,'cancel does not silently copy');
 console.log('PASS: both grade share buttons, native share and clipboard send only the clean calculator URL; grade is opt-in, consent resets, legacy URLs do not restore answers, no network requests.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{globalThis.setTimeout=normalSetTimeout});
function controlsIfAny(h){return nodes(h.tree).filter(n=>n.type===ShareText)}
