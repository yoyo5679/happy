const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const data = JSON.parse(fs.readFileSync(`${root}/src/data/products.json`));
const ids = JSON.parse(fs.readFileSync(`${root}/src/data/primary-product-ids.json`));
const load = (file, imports) => {
  const js = ts.transpileModule(fs.readFileSync(`${root}/${file}`, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
  const exports = {};
  new Function('require','exports',js)(name => {assert(name in imports, name);return imports[name];}, exports);
  return exports;
};
const p = load('src/data/products.ts', {'./products.json':data,'@/config/site':{site:{storeUrl:'https://happycaremall.com'}}});
const budget = load('src/lib/budget.ts', {'@/data/products':p});
assert(data.length > 0);
assert.equal(new Set(data.map(x=>x.id)).size,data.length);
assert.equal(new Set(ids).size,ids.length);
assert.deepEqual(data.map(x=>x.id),ids.filter(id=>data.some(p=>p.id===id)));
for(const item of data) {
  assert(ids.includes(item.id));
  assert(!p.isSoldOut(item));
  assert(fs.existsSync(`${root}/public${item.img}`),`Missing image: ${item.name}`);
  for(const listing of [item.buy,item.rent].filter(Boolean)) {
    assert.equal(listing.soldOut,false);
    assert(listing.price > 0);
    assert.equal(new URL(listing.url).hostname,'happycaremall.com');
  }
}
assert(!data.some(p=>p.name==='DCC1WA1A(코모랄)'||p.name==='WS950'));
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
assert.equal(picks[0].name,'MIRAGE7(22D)-B');
assert(!p.primaryPicks(['wheelchair']).some(x=>x.category==='wheelchair'));
for(const c of new Set(data.map(p=>p.category))) {
  const result=budget.buildPlans([c],3,1600000,false);
  for(const plan of result.plans) {
    assert(plan.lines.length>0);
    assert(plan.lines.every(l=>data.some(p=>p.id===l.product.id)));
    assert.equal(plan.total,plan.lines.reduce((sum,l)=>sum+l.cost,0));
  }
}
console.log(`PASS: ${data.length} primary products, available listings, images, stable recommendations and budget plans.`);
