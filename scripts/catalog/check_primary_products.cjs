const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const data = JSON.parse(fs.readFileSync(`${root}/src/data/products.json`));
const ids = JSON.parse(fs.readFileSync(`${root}/src/data/primary-product-ids.json`));
const load = (file, imports) => {
  const js = ts.transpileModule(fs.readFileSync(`${root}/${file}`, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const exports = {};
  new Function('require','exports',js)(name => {assert(name in imports, name);return imports[name];}, exports);
  return exports;
};
const productImports = {'./products.json':data,'./primary-product-ids.json':ids,'@/config/site':{site:{storeUrl:'https://happycaremall.com',kakaoUrl:'https://pf.kakao.com/virtual'}}};
const p = load('src/data/products.ts', productImports);
const budget = load('src/lib/budget.ts', {'@/data/products':p});
assert(data.length > 0);
assert.equal(new Set(data.map(x=>x.id)).size,data.length);
assert.equal(new Set(ids).size,ids.length);
assert.deepEqual(data.map(x=>x.id),ids.filter(id=>data.some(p=>p.id===id)));
for(const item of data) {
  assert(ids.includes(item.id));
  if(item.needsConfirmation) {
    assert(!item.buy && !item.rent && !item.code);
    assert(!p.isSoldOut(item));
    assert(!p.hasAvailablePrice(item));
    assert.equal(p.productUrl(item),'https://pf.kakao.com/virtual');
  } else {
    assert(fs.existsSync(`${root}/public${item.img}`),`Missing image: ${item.name}`);
  }
  for(const listing of [item.buy,item.rent].filter(Boolean)) {
    assert.equal(typeof listing.soldOut,'boolean');
    assert(listing.price > 0);
    assert.equal(new URL(listing.url).hostname,'happycaremall.com');
  }
}
assert.equal(data.length,106);
for(const name of ['DCC1WA1A(코모랄)','MCK88-M','AB02','BFTL5','LNKS-WIP-04']) {
  // AB02's old mall listing is no longer available and must not be recreated.
  assert.equal(data.some(p=>p.name===name),name!=='AB02',name);
}
assert(data.every(p=>!p.needsConfirmation&&(p.buy||p.rent)));
for(const name of ['WS950','WS900','에스쁘아','NY(M)-1300','JP3030','SJ-003','DBW6','DREAM','R-245SL','KQ-A3311']) assert(!data.some(p=>p.name===name),name);
const clean49=data.find(p=>p.name==='Clean49');
assert(clean49);
assert.equal(clean49.buy.soldOut,false);
assert.equal(clean49.buy.price,657000);
assert.equal(new URL(clean49.buy.url).searchParams.get('idx'),'1118');
assert(p.productsFor('bathChair',3).some(p=>p.id===clean49.id));
assert.equal(p.productsFor('electricBed',1)[0].name,'NY(S)-II');
assert.equal(p.productsFor('electricBed',2)[1].name,'천년BED ST-30');
assert.equal(data.filter(p=>p.name==='천년BED ST-30').length,1);
assert.equal(p.productsFor('wheelchair',1)[0].name,'MIRAGE7(22D)-B');
assert.deepEqual(p.productsFor('walker',20).map(x=>x.name),['WAG02','스피릿X4']);
assert(data.filter(x=>x.category==='walker').length>2,'other handled walkers remain in the catalog');
for(const months of [3,6,12]) {
  assert.deepEqual(budget.modelChoices('walker',months).map(l=>l.product.name),['스피릿X4','WAG02']);
  for(const amount of [300000,500000,1000000,1600000])for(const withQty of [false,true]) {
    const result=budget.buildPlans(['walker'],months,amount,withQty);
    for(const plan of result.plans)for(const line of plan.lines)assert(['m1321','M06090217502'].includes(line.product.id));
  }
}
assert.deepEqual(budget.activePins({walker:'m1189'},3),{},'old model links cannot bypass the walker preference');
assert.deepEqual(p.primaryPicks([],100).filter(x=>x.category==='walker').map(x=>x.name),['WAG02']);
assert.deepEqual(p.primaryPicks([],100,['M06090217502']).filter(x=>x.category==='walker').map(x=>x.name),['스피릿X4']);
assert(!p.primaryPicks([],100,['M06090217502','m1321']).some(x=>x.category==='walker'),'no third walker fallback');
const walkersOut=data.map(x=>['M06090217502','m1321'].includes(x.id)?{...x,buy:{...x.buy,soldOut:true}}:x);
const outExports=load('src/data/products.ts',{...productImports,'./products.json':walkersOut});
const outBudget=load('src/lib/budget.ts',{'@/data/products':outExports});
assert.equal(outExports.categoryAvailability('walker'),'soldOut','only preferred walker stock controls budget availability');
assert.equal(outExports.productsFor('walker').length,0);
assert.equal(outBudget.modelChoices('walker',3).length,0);
assert(!outExports.primaryPicks([],100).some(x=>x.category==='walker'));
// Ledger monthly charges must not replace a mall purchase price or create a fake rental URL.
const mattress=data.find(p=>p.name==='YH-0301');
assert.equal(mattress.buy.price,253000);
assert.equal(mattress.rent,undefined);
assert.equal(p.copay(data.find(x=>x.name==='MIKI-LT3').rent.price,.15),4350);
const picks=p.primaryPicks();
assert.equal(picks.length,6);
assert.equal(new Set(picks.map(x=>x.category)).size,picks.length);
assert.equal(picks[0].name,'NY(S)-II');
assert(picks.every(x=>ids.includes(x.id)));
assert(picks.every(x=>x.img&&p.primaryListing(x)));
assert(!picks.some(x=>x.name==='CD-10'||x.category==='antiSlipSocks'||x.category==='incontinence'));
for(let i=2;i<picks.length;i++)assert(p.primaryListing(picks[i-1]).price>=p.primaryListing(picks[i]).price);
const replacement=p.primaryPicks([],6,['S03090200002','H12060037001']);
assert.equal(replacement.length,6);
assert(!replacement.some(x=>['S03090200002','H12060037001'].includes(x.id)));
assert.equal(replacement[0].name,'Clean49');
assert(!p.primaryPicks(['electricBed']).some(x=>x.category==='electricBed'));
assert.equal(p.primaryPicks([],0).length,0);
assert(!p.primaryPicks(['wheelchair']).some(x=>x.category==='wheelchair'));
for(const c of new Set(data.map(p=>p.category))) {
  const result=budget.buildPlans([c],3,1600000,false);
  for(const plan of result.plans) {
    const priced=data.some(x=>x.category===c&&p.hasAvailablePrice(x));
    assert.equal(plan.lines.length>0,priced);
    assert.equal(result.missing.includes(c),!priced);
    assert(plan.lines.every(l=>!l.product.needsConfirmation));
    assert(plan.lines.every(l=>data.some(p=>p.id===l.product.id)));
    assert.equal(plan.total,plan.lines.reduce((sum,l)=>sum+l.cost,0));
  }
}
for(const category of ['ramp','pressureCushion','simpleToilet','positioning','oralCleaner']) {
  assert.equal(p.categoryAvailability(category),'available');
  assert(budget.groupOfCategory(category));
  assert(p.productsFor(category).length>0);
}
assert.equal(p.categoryAvailability('bathtub'),'unlisted');
assert.equal(p.categoryAvailabilityLabel('bathtub'),'상품 확인');
assert.equal(p.categoryAvailability('wanderingSensor'),'soldOut');
assert.equal(p.productsFor('wanderingSensor').length,0);
assert(p.poleHandles().every(x=>p.hasAvailablePrice(x)&&ids.includes(x.id)));
assert.equal(p.isSoldOut({buy:{price:1,soldOut:true}}),true);
assert.equal(p.isSoldOut({}),false);
const mixed=budget.buildPlans(['ramp','bathtub','cane'],3,1600000,false);
assert.deepEqual(mixed.missing,['bathtub']);
assert(mixed.plans.every(x=>x.lines.length===2&&x.lines.every(l=>['ramp','cane'].includes(l.category))&&Number.isFinite(x.total)));
const unknownId='virtual-unlinked';
assert.deepEqual(budget.activePins({ramp:unknownId},3),{});
const unlinked={id:unknownId,name:'Virtual unlinked model',category:'ramp',img:'',needsConfirmation:true};
const outside={id:'outside-annual-history',name:'Not in annual orders',category:'cane',img:'',buy:{price:100,soldOut:false,url:'https://happycaremall.com'}};
const guarded=load('src/data/products.ts',{...productImports,'./products.json':[...data,unlinked,outside]});
assert.equal(guarded.products.length,data.length);
assert.equal(guarded.productsFor('ramp').length,p.productsFor('ramp').length);
assert.equal(guarded.countFor('ramp'),p.countFor('ramp'));
assert(!guarded.products.some(x=>x.id===outside.id));
assert(!guarded.productsFor('cane',100).some(x=>x.id===outside.id));
const fixture={id:'virtual',name:'Virtual model',category:'oralCleaner',img:'',buy:{price:100,soldOut:true,url:'https://happycaremall.com'}};
const fixtureExports=load('src/data/products.ts',{...productImports,'./products.json':[fixture],'./primary-product-ids.json':['virtual']});
assert.equal(fixtureExports.categoryAvailability('oralCleaner'),'soldOut');
assert.equal(fixtureExports.categoryAvailabilityLabel('oralCleaner'),'품절');
const {renderToStaticMarkup}=require('react-dom/server');
const React=require('react');
const {ProductCard}=load('src/components/ProductCard.tsx',{
  react:React,'react/jsx-runtime':require('react/jsx-runtime'),
  '@/data/products':p,'@/lib/utm':{withUtm:url=>url}
});
const html=renderToStaticMarkup(React.createElement(ProductCard,{product:unlinked,campaign:'test'}));
assert(html.includes('Virtual unlinked model')&&html.includes('가격·재고 상담'));
assert(!html.includes('품절')&&!html.includes('0원')&&!html.includes('<img'));
const soldHtml=renderToStaticMarkup(React.createElement(ProductCard,{product:fixture,campaign:'test'}));
assert(soldHtml.includes('품절'));
// Every amount-based plan at several budgets/durations must remain inside the annual cohort.
const activeCategories=[...new Set(data.filter(p.hasAvailablePrice).map(x=>x.category))];
for(const months of [3,6,12])for(const amount of [300000,500000,1000000,1600000]) {
  const result=budget.buildPlans(activeCategories,months,amount,false);
  for(const plan of result.plans)for(const line of plan.lines){
    assert(ids.includes(line.product.id));assert(p.hasAvailablePrice(line.product));
    assert.equal(line.unit,line.rental?line.monthly*months:line.product.buy.price);
    assert.equal(line.cost,line.unit*line.qty);
  }
}
for(const withQty of [false,true])for(const months of [3,6,12])for(const amount of [300000,500000,1000000,1600000]) {
  const result=budget.buildPlans(['electricBed','wheelchair','safetyHandle','positioning'],months,amount,withQty);
  for(const plan of result.plans){
    if(result.plans[0].total<=amount)assert(plan.total<=amount,'feasible sets fit the selected budget');
    assert.equal(plan.total,plan.lines.reduce((s,l)=>s+l.cost,0));
    for(const line of plan.lines){
      assert(ids.includes(line.product.id));assert(p.hasAvailablePrice(line.product));
      assert.equal(line.cost,line.unit*line.qty);
      assert(line.qty<=(line.rental?1:budget.QTY_CAP[line.category]??1));
    }
  }
}
console.log(`PASS: ${data.length} annual-order models; all recommendation/budget candidates confined to handled IDs, live stock and purchase/rental math verified.`);
