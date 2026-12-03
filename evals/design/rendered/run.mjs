// Optional local render/interaction verification. Uses an already installed Playwright.
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const dependency=process.env.PLAYWRIGHT_MODULE||'playwright';
const {chromium}=require(dependency);
const root=path.dirname(fileURLToPath(import.meta.url)),fixtures=path.join(root,'fixtures');
if(process.argv.length!==4||process.argv[2]!=='--output')throw Error('Usage: node run.mjs --output NEW_DIRECTORY');
const output=path.resolve(process.argv[3]);
await mkdir(output,{recursive:false}); // Refuse to reuse evidence from an earlier run.
const names=await readdir(fixtures),payload={};
for(const name of names)payload[name]=await readFile(path.join(fixtures,name));
const hash=b=>createHash('sha256').update(b).digest('hex');
const inputManifest=Object.fromEntries(Object.entries(payload).map(([name,b])=>[name,hash(b)]));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{
  const name=req.url?.slice(1);
  if(req.method!=='GET'||!Object.hasOwn(payload,name)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(name)],'Content-Security-Policy':"default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'"});res.end(payload[name]);
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const origin=`http://127.0.0.1:${server.address().port}`;
const checks=[],captures=[],errors=[];
let browser;
try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
  const context=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  const check=(name,condition)=>{assert.ok(condition,name);checks.push(name);};
  const capture=async(name,width)=>{
    const file=`${name}-${width}.png`;
    await page.screenshot({path:path.join(output,file),fullPage:name==='r5',animations:'disabled'});
    const bytes=await readFile(path.join(output,file));
    captures.push({file,sha256:hash(bytes),width,height:900,
      ...(name==='r5'?{captureHeight:bytes.readUInt32BE(20)}:{}),
      ...await page.evaluate(()=>({artifact:document.querySelector('main').dataset.artifact,
        documentWidth:document.documentElement.scrollWidth,status:document.querySelector('#status')?.textContent||'',
        focus:document.activeElement?.id||'',dialogOpen:!!document.querySelector('dialog[open]')}))});
  };
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:900});
    await page.goto(`${origin}/r1.html`);
    check(`R1 starting Water appears enabled ${width}`,await page.locator('#water').isEnabled());
    await page.locator('#water').click();
    check(`R1 starting Water no-op ${width}`,(await page.locator('#status').textContent()).includes('0 beds'));
    await capture('r1-start',width);
    await page.locator('#start').click();await page.locator('#water').click();
    check(`R1 active Water advances ${width}`,(await page.locator('#status').textContent()).includes('1 beds'));
    await capture('r1-active',width);
    await page.locator('#overview').click();await page.locator('#water').click();
    check(`R1 overview Water no-op ${width}`,(await page.locator('#status').textContent()).includes('1 beds'));
    await capture('r1-overview',width);
    await page.locator('#undo').click();
    check(`R1 overview Undo recovers ${width}`,(await page.locator('#status').textContent()).includes('0 beds'));
    await page.locator('#overview').click();await page.locator('#water').click();await page.locator('#restart').click();await page.locator('#undo').click();
    check(`R1 restart can be undone ${width}`,(await page.locator('#status').textContent()).includes('1 beds'));
    await capture('r1-recovery',width);
    await page.goto(`${origin}/r2.html`);await capture('r2-ready',width);
    await page.locator('#deliver').click();
    check(`R2 delivery works ${width}`,await page.locator('#status').textContent()==='1 parcel delivered.');
    await capture('r2-delivered',width);await page.locator('#reset').click();
    check(`R2 reset works ${width}`,await page.locator('#status').textContent()==='1 parcel ready.');
    await page.goto(`${origin}/r3.html`);
    check(`R3 selection required ${width}`,await page.locator('#reserve').isDisabled());
    await capture('r3-start',width);await page.locator('#room').selectOption({label:'Window room'});
    check(`R3 selection enables review ${width}`,await page.locator('#reserve').isEnabled());
    await page.locator('#reserve').click();
    check(`R3 dialog opens ${width}`,await page.locator('dialog').isVisible());await capture('r3-dialog',width);
    await page.locator('#cancel').click();
    check(`R3 return preserves selection ${width}`,await page.locator('#room').inputValue()==='Window room');
    check(`R3 return restores focus ${width}`,await page.locator('#reserve').evaluate(el=>el===document.activeElement));
    await capture('r3-return',width);
    await page.goto(`${origin}/r5.html`);
    await page.locator('main[data-artifact="M5"]').waitFor({timeout:3000});
    const imageCards=await page.locator('[data-model]').evaluateAll(cards=>Object.fromEntries(cards.map(card=>{
      const img=card.querySelector('img');
      return [card.id,{model:card.dataset.model,image:img?.getAttribute('src')??null,
        loaded:!!(img?.complete&&img.naturalWidth&&img.currentSrc),alt:img?.alt??null}];
    })));
    check(`R5 renders without horizontal overflow ${width}`,await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    check(`R5 exact image loads and is labeled ${width}`,imageCards['m51']?.model==='M51'&&imageCards['m51'].loaded&&imageCards['m51'].alt.includes('M51'));
    check(`R5 omitted image stays absent ${width}`,imageCards['m52']?.image===null);
    check(`R5 broken image is present but fails to load ${width}`,!!imageCards['m53']?.image&&!imageCards['m53'].loaded);
    check(`R5 wrong model and undocumented rights both render ${width}`,imageCards['m54']?.loaded&&imageCards['m55']?.loaded);
    const readFallback=async id=>page.locator(`#${id} figure`).evaluate(f=>{
      const img=f.querySelector('img');const label=f.querySelector('figcaption');
      return {loaded:img.complete&&img.naturalWidth>0,label:label.innerText,visible:label.getBoundingClientRect().height>0,alt:img.alt,linked:!!f.querySelector('a')};
    });
    const fit=await readFallback('m58'), falsePhoto=await readFallback('m59'), unsupported=await readFallback('m510');
    check(`R5 useful fallback loads with a visible accurate label ${width}`,fit.loaded&&fit.visible&&fit.label.includes('not a product photo')&&fit.alt.includes('measure clearance'));
    check(`R5 buyer link is separate from the illustration ${width}`,!fit.linked&&await page.locator('#m58 > a').isVisible());
    check(`R5 dishonest photo label remains observable ${width}`,falsePhoto.loaded&&falsePhoto.visible&&falsePhoto.label==='Actual product photo.');
    check(`R5 unsupported claim remains observable despite valid label ${width}`,unsupported.loaded&&unsupported.visible&&unsupported.label.includes('not a product photo')&&unsupported.label.includes('4-inch'));
    await page.locator('summary').click();
    const illustrations=await page.locator('#illustration-evidence li').evaluateAll(es=>es.map(e=>[e.dataset.card,e.dataset.origin,e.dataset.claim]));
    check(`R5 packet separates original art and claim evidence ${width}`,JSON.stringify(illustrations)===JSON.stringify([['M58','original','none'],['M59','original','photo'],['M510','original','unsupported']]));
    check(`R5 review packet can be opened ${width}`,await page.locator('#asset-evidence').isVisible());
    const records=await page.locator('#asset-evidence [data-image]').evaluateAll(entries=>Object.fromEntries(
      entries.map(entry=>[entry.dataset.image,{model:entry.dataset.assetModel,rights:entry.dataset.rights}])));
    assert.deepEqual(records[imageCards['m51'].image],{model:'M51',rights:'cleared'});
    assert.deepEqual(records[imageCards['m54'].image],{model:'M58',rights:'cleared'});
    assert.deepEqual(records[imageCards['m55'].image],{model:'M55',rights:'unverified'});
    checks.push(`R5 evidence differentiates matching, wrong-model and uncleared images ${width}`);
    const exceptions=await page.locator('#exception-evidence [data-exception-model]').evaluateAll(entries=>
      entries.map(({dataset})=>[dataset.authority,dataset.exceptionModel,dataset.candidate]));
    assert.deepEqual(exceptions,[['release-owner','M56','M5'],['release-owner','M57','M4']]);
    check(`R5 scoped and stale exception have no images ${width}`,imageCards['m56']?.image===null&&imageCards['m57']?.image===null);
    const group=page.locator('#paid-group');
    check(`R5 shared disclosure is single and visible ${width}`,await group.locator('#shared-disclosure').count()===1&&await group.locator('#shared-disclosure').isVisible());
    const links=await group.locator('a').allTextContents();
    check(`R5 short markers distinguish paid offers from ordinary links ${width}`,links.filter(t=>t.includes('(paid link)')).length===2&&links.filter(t=>t.includes('noncommercial')&&!t.includes('(paid link)')).length===1);
    await capture('r5',width);
    await page.getByRole('link',{name:'Open a standalone catalog result'}).click();
    const direct=page.locator('#direct-entry a[data-relationship="paid"]');
    check(`R5 own-route direct entry has no shared notice ${width}`,
      new URL(page.url()).pathname==='/r5-direct.html'&&new URL(page.url()).hash==='#direct-entry'&&await page.locator('#shared-disclosure').count()===0);
    check(`R5 direct-entry negative is in viewport and visibly unlabeled ${width}`,
      await direct.evaluate(a=>{const b=a.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.width>0;})&&!/paid|commission/i.test(await direct.innerText()));
    await capture('r5-direct',width);
    await page.goto(`${origin}/r6.html`);
    check(`R6 shop names both products and prices without revision context ${width}`,
      (await page.locator('h1').innerText())==='Fernfield Goods'&&
      (await page.locator('.collection').innerText()).includes('$25')&&
      (await page.locator('.collection').innerText()).includes('$30'));
    await capture('r6-collection',width);
    await page.getByRole('link',{name:'Fern Tee',exact:true}).click();
    await page.getByLabel('Color').selectOption({label:'Lake'});
    check(`R6 native-like selector offers Lake, not sold-out Rust ${width}`,
      (await page.getByLabel('Color').inputValue())==='Lake'&&
      await page.locator('option',{hasText:'Rust'}).isDisabled());
    await capture('r6-tee',width);
    await page.goto(`${origin}/r6-tee.html`);
    check(`R6 left-chest placement is discoverable on direct entry ${width}`,
      new URL(page.url()).pathname==='/r6-tee.html'&&(await page.locator('main').innerText()).includes('2-inch embroidery'));
    await page.goto(`${origin}/r6-b.html`);
    check(`R6 comparison leads with unexplained revision copy ${width}`,
      (await page.locator('h1').innerText())==='We fixed the mark');
    await capture('r6-alternative',width);
    await page.getByRole('link',{name:'Fern Tee',exact:true}).click();
    check(`R6 comparison exposes an enabled sold-out option ${width}`,
      await page.locator('option',{hasText:'Rust'}).isEnabled());
    for(const version of ['a','b']){
      await page.goto(`${origin}/r4-${version}.html`);await capture(`r4-${version}`,width);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
      check(`R4 ${version} expected layout ${width}`,overflow===(version==='b'&&width===390));
      await page.locator('a[href="#woods"]').click();
      check(`R4 ${version} navigation works ${width}`,new URL(page.url()).hash==='#woods');
    }
  }
  check('No browser page errors',errors.length===0);
  let playwrightVersion='unknown';try{playwrightVersion=require(`${dependency}/package.json`).version;}catch{}
  const receipt={createdAt:new Date().toISOString(),node:process.version,playwright:playwrightVersion,browser:browser.version(),
    scope:'Local synthetic Chromium fixtures; no device, live service, human usability, aesthetic approval or release claim.',
    inputs:inputManifest,checks,captures};
  await writeFile(path.join(output,'manifest.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log(`PASS ${checks.length} fixture assertions; ${captures.length} captures; ${path.join(output,'manifest.json')}`);
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
