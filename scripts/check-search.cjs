// Check actual exported HTML: crawlers must receive useful content and working links.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'out');
const routes=['/app','/guide/copay','/guide/electric-bed','/guide/care-grade'];
const htmlFor=route=>fs.readFileSync(path.join(out,route==='/'?'index.html':route.slice(1)+'.html'),'utf8');
const visible=html=>html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]+>/g,' ');
const store='https://play.google.com/store/apps/details?id=com.happycaremall.app';
const headers=fs.readFileSync(path.join(out,'_headers'),'utf8');
const crypto=require('node:crypto');
const sitemap=fs.readFileSync(path.join(out,'sitemap.xml'),'utf8');
const home=htmlFor('/');
for(const route of routes){
 const html=htmlFor(route),text=visible(html);
 assert(html.includes(`rel="canonical" href="https://happycare.pages.dev${route}"`),route+' canonical');
 assert(html.includes('content="index, follow"'),route+' indexable');
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert(sitemap.includes(`<loc>https://happycare.pages.dev${route}</loc>`),route+' in sitemap');
 assert(home.includes(`href="${route}"`),route+' linked from home');
 const csp=headers.split('\n\n').find(block=>block.startsWith(route+'\n'));
 assert(csp,route+' security policy');
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!/\bsrc\s*=/.test(m[1]))assert(csp.includes('sha256-'+crypto.createHash('sha256').update(m[2]).digest('base64')),route+' script authorized by CSP');
 assert(html.includes(store),'working Play Store destination');
 for(const m of html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)(?:[?#][^"]*)?"/g)){
  assert(fs.existsSync(path.join(out,m[1]==='/'?'index.html':m[1].slice(1)+'.html')),route+' links to exported '+m[1]);
 }
 if(route.startsWith('/guide/')){
  assert(text.length>750,route+' useful text available without JavaScript');
  assert((html.match(/<h2\b/g)||[]).length>=4);
  assert(html.includes('https://www.longtermcare.or.kr/'));
 }
}
const app=htmlFor('/app');
const entries=[...app.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
const software=entries.find(x=>x['@type']==='SoftwareApplication');
assert(software);
assert.equal(software.installUrl,store);
assert.equal(software.operatingSystem,'Android');
assert.equal(software.offers.price,'0');
assert(!software.aggregateRating&&!software.review,'no invented reviews or ratings');
assert(visible(app).includes('복지용구 구입·대여 비용은 별도'));
assert(app.includes('아이폰')&&app.includes('웹에서 바로 이용하기'));
assert(home.includes('google-site-verification')&&home.includes('naver-site-verification'));
assert(fs.readFileSync(path.join(out,'robots.txt'),'utf8').includes('Sitemap: https://happycare.pages.dev/sitemap.xml'));
console.log('PASS: app/store identity, crawlable guides, canonical URLs, sitemap, internal links, ownership tags and honest app metadata.');
