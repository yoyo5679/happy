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
const p = load('src/data/products.ts', {'./products.json':data,'@/config/site':{site:{storeUrl:'https://happycaremall.com',kakaoUrl:'https://pf.kakao.com/virtual'}}});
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
assert(!data.some(p=>p.name==='DCC1WA1A(코모랄)'));
assert.equal(data.length,47);
assert(data.every(p=>!p.needsConfirmation&&(p.buy||p.rent)));
for(const name of ['WS950','WS900','에스쁘아','NY(M)-1300','JP3030','SJ-003','DBW6','DREAM','R-245SL','KQ-A3311']) assert(!data.some(p=>p.name===name),name);
const clean49=data.find(p=>p.name==='Clean49');
assert(clean49);
assert.equal(clean49.buy.soldOut,false);
assert.equal(clean49.buy.price,657000);
assert.equal(new URL(clean49.buy.url).searchParams.get('idx'),'1118');
assert(p.productsFor('bathChair',3).some(p=>p.id===clean49.id));
assert.equal(p.productsFor('electricBed',1)[0].name,'NY(S)-II');
assert.equal(data[2].name,'천년BED ST-30');
assert.equal(data.filter(p=>p.name==='천년BED ST-30').length,1);
assert.equal(p.productsFor('wheelchair',1)[0].name,'MIRAGE7(22D)-B');
// Ledger monthly charges must not replace a mall purchase price or create a fake rental URL.
const mattress=data.find(p=>p.name==='YH-0301');
assert.equal(mattress.buy.price,253000);
assert.equal(mattress.rent,undefined);
assert.equal(p.copay(data.find(x=>x.name==='MIKI-LT3').rent.price,.15),4350);
const picks=p.primaryPicks();
assert.equal(picks.length,6);
assert.equal(new Set(picks.map(x=>x.category)).size,picks.length);
assert.equal(picks[0].name,'NY(S)-II');
assert.deepEqual(picks.map(x=>x.id),['S03090200002','H12060037001','m1118','m1321','T03030025009','F18030034016']);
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
for(const category of ['ramp','pressureCushion','simpleToilet','bathtub']) {
  assert.equal(p.categoryAvailability(category),'unlisted');
  assert.equal(p.categoryAvailabilityLabel(category),'상품 확인');
}
assert.equal(p.productsFor('ramp').length,0);
assert.equal(p.isSoldOut({buy:{price:1,soldOut:true}}),true);
assert.equal(p.isSoldOut({}),false);
const mixed=budget.buildPlans(['ramp','bathtub','cane'],3,1600000,false);
assert.deepEqual(mixed.missing,['ramp','bathtub']);
assert(mixed.plans.every(x=>x.lines.length===1&&x.lines[0].category==='cane'&&Number.isFinite(x.total)));
const unknownId='virtual-unlinked';
assert.deepEqual(budget.activePins({ramp:unknownId},3),{});
const unlinked={id:unknownId,name:'Virtual unlinked model',category:'ramp',img:'',needsConfirmation:true};
const guarded=load('src/data/products.ts',{'./products.json':[...data,unlinked],'@/config/site':{site:{kakaoUrl:'https://pf.kakao.com/virtual'}}});
assert.equal(guarded.products.length,data.length);
assert.equal(guarded.productsFor('ramp').length,0);
assert.equal(guarded.countFor('ramp'),0);
const fixture={id:'virtual',name:'Virtual model',category:'oralCleaner',img:'',buy:{price:100,soldOut:true,url:'https://happycaremall.com'}};
const fixtureExports=load('src/data/products.ts',{'./products.json':[fixture],'@/config/site':{site:{kakaoUrl:'https://pf.kakao.com/virtual'}}});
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
console.log(`PASS: ${data.length} mall-linked models; unlinked candidates excluded, budget calculations and stock labels verified.`);
