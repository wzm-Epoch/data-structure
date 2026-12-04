/* Run with node tests/concept-guide-ui.cjs [path-to-playwright-core]. */
const {chromium} = require(process.argv[2] || 'playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const url = name => pathToFileURL(path.resolve(__dirname,'..',name+'.html')).href;
const chapters = [
  ['sequence','array-input',[0,1,2,9],['输出 78','移动 3 次','输出 92','返回 ERROR']],
  ['linked','array-input',[0,1,2,8],['返回 OK','结构异常','释放 1 次','返回 ERROR']],
  ['stack-queue','array-input',[0,1,6,9],['返回 OK','输出 12','返回 ERROR','输出 12']],
  ['string','text',[0,1,3,4],['匹配比较 7 次','匹配比较 9 次','返回 1','返回 1']],
  ['tree','text',[0,1,2,4],['[2,4,1,3]','[1,2,4,3]','[4,2,3,1]','[]']],
  ['graph','graph-input',[0,1,5,7],['边数 1','总权 2','负环影响','工期 5']],
  ['search','values',[0,1,2,3],['比较 3 次','比较 7 次','返回 0','返回 3']],
  ['sort','values',[0,1,2,5],['保序：是','保序：否','保序：是','模拟块读']],
  ['algorithm','input',[0,1,7,8],['答案 3','答案 6','答案 0','答案 -2']]
];
const rejectedCases = {graph:8,search:4,sort:7};
const fieldValues = {sequence:'17, 19',linked:'17, 19','stack-queue':'17, 19',string:'旧值',tree:'[9,8]',graph:'草稿图',search:'3, 4',sort:'9X,1Y',algorithm:'{"draft":12}'};

async function finish(page){
  await page.locator('#cg-timeline').focus();
  await page.keyboard.press('End');
  return page.locator('#cg-cost').innerText();
}
async function chapter(page,name,field,cases,expected,width) {
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url(name));
  assert(await page.locator('#view-demo').isVisible(),name+' default');
  const originalStorage = await page.evaluate(()=>({...localStorage}));
  await page.locator('#next').click();
  const originalStep=await page.locator('#timeline').inputValue();
  const originalInput=page.locator('#'+field);
  const closedSummary=originalInput.locator('xpath=ancestor::details[not(@open)][last()]/summary');
  while (await closedSummary.count()) await closedSummary.click();
  await originalInput.fill(fieldValues[name]);
  if (width===360) await page.locator('#tab-concept').tap();
  else {
    await page.locator('#tab-demo').focus();
    const order = await page.locator('.tabs button').evaluateAll(tabs=>tabs.map(b=>b.id));
    await page.keyboard.press(order.indexOf('tab-concept') < order.indexOf('tab-demo') ? 'ArrowLeft' : 'ArrowRight');
  }
  assert(await page.locator('#view-concept').isVisible(),name+' guide tab');
  assert.equal(await page.locator('.cg-toc button').count(),5);
  await page.locator('#cg-forward').click();
  assert.equal(await page.locator('.cg-toc [aria-current=step]').getAttribute('data-part'),'1');
  if (name==='graph'){
    const controls=page.locator('#cg-model-matrix');
    await controls.getByRole('button',{name:'B · 0',exact:true}).click();
    assert.match(await page.locator('#cg-model-edge-status').innerText(),/has = 1 · weight = 0/);
    assert.equal(await page.locator('#cg-model-edges [aria-pressed=true]').count(),1);
    await controls.getByRole('button',{name:'A · 无边',exact:true}).click();
    assert.match(await page.locator('#cg-model-edge-status').innerText(),/has = 0.*空路径距离为 0/);
    assert.equal(await page.locator('#cg-model-edges [aria-pressed=true]').count(),0);
  }
  await page.locator('#cg-back').click();
  if (name==='sequence'){
    await page.locator('.cg-toc [data-part="2"]').click();
    await page.locator('#cg-address').selectOption('3');
    assert.match(await page.locator('#cg-body-2 output').innerText(),/1012/);
  }
  await page.locator('.cg-toc [data-part="3"]').click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'cg-heading-3');
  const snapshot=()=>page.locator('#cg-snapshot').innerHTML();
  const start=await snapshot(), step0=await page.locator('#cg-step').innerText();
  assert.match(step0,/尚未执行/);
  const steps=[start], stepLabels=[step0];
  while (steps.length<9 && !(await page.locator('#cg-next').isDisabled())) {
    if (steps.length===1 && width===360) await page.locator('#cg-next').tap();
    else await page.locator('#cg-next').click();
    steps.push(await snapshot());
    stepLabels.push(await page.locator('#cg-step').innerText());
  }
  for (let i=steps.length-2;i>=0;i--){
    await page.locator('#cg-prev').click();
    assert.equal(await snapshot(),steps[i],name+' rollback snapshot '+i);
    assert.equal(await page.locator('#cg-step').innerText(),stepLabels[i],name+' rollback line '+i);
  }
  await page.locator('#cg-next').click();
  await page.locator('#cg-reset').click();
  assert.equal(await snapshot(),start);
  for(const [i,id] of cases.entries()){
    await page.locator('#cg-case').selectOption(String(id));
    assert.match(await page.locator('#cg-step').innerText(),/^0 \/ .*尚未执行/);
    assert.ok((await finish(page)).includes(expected[i]),name+' terminal '+id);
  }
  assert.deepEqual(await page.evaluate(()=>({...localStorage})),originalStorage,name+' guide must not change progress');
  await page.locator('#cg-case').selectOption('0');
  await page.locator('#cg-next').click();
  const retained=await snapshot();
  const input=page.locator('#cg-fields textarea').first();
  if (['sequence','linked','stack-queue','graph','search','algorithm'].includes(name)) {
    await input.fill('[');
    await page.locator('#cg-apply').click();
    assert(await page.locator('#cg-error').isVisible());
    assert.equal(await snapshot(),retained);
  }
  if (name==='sequence'){
    await input.fill('[6,7,8]');
    await page.locator('#cg-apply').click();
    assert.match(await page.locator('#cg-step').innerText(),/^0 \/ .*尚未执行/);
    assert.match(await finish(page),/输出 8/);
  }
  const reject=rejectedCases[name];
  if(reject!==undefined){
    await page.locator('#cg-case').selectOption(String(reject));
    assert(await page.locator('#cg-error').isVisible(),name+' rejected preset');
    assert.equal(await snapshot(),retained);
  }
  await page.locator('#cg-case').selectOption('0');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,name+' guide overflows viewport');
  await page.locator('#cg-open').click();
  assert(await page.locator('#view-demo').isVisible(),name+' handoff');
  assert.equal(await page.locator('#timeline').inputValue(),'0');
  assert.notEqual(await page.locator('#'+field).inputValue(),fieldValues[name],name+' handoff input');
  await page.locator('#next').click();
  assert.notEqual(await page.locator('#timeline').inputValue(),'0');
  await page.locator('#tab-concept').click();
  await page.locator('#cg-restore').click();
  assert.equal(await page.locator('#'+field).inputValue(),fieldValues[name],name+' form recovery');
  assert.equal(await page.locator('#timeline').inputValue(),originalStep,name+' original trace recovery');
  await page.locator('.cg-toc [data-part="4"]').click();
  await page.locator('#cg-body-4 .cg-choices button').first().click();
  assert.match(await page.locator('#cg-body-4 [aria-live]').first().innerText(),/判断正确|再想一步/);
  if (width===1366) {
    const compare={
      string:['打开 BF / KMP / nextval 同输入对比','#compare-results','匹配 7'],
      graph:['同一起点做 BFS / Dijkstra 对照','#comparison','距离'],
      search:['同输入比较及 ASL','#compare-results','成功ASL'],
      sort:['同输入比较直接插入与简单选择','#compare-results','本次保序✗'],
      algorithm:['同输入比较背包实现','#compare-results','完全背包']
    }[name];
    if(compare){
      const [label,selector,result]=compare;
      await page.locator('#cg-body-4').getByRole('button',{name:label,exact:true}).click();
      assert(await page.locator('#view-compare').isVisible());
      await page.locator('#compare-run').click();
      assert.ok((await page.locator(selector).innerText()).includes(result),name+' comparison result');
    }
  }
  assert.deepEqual(errors,[],name+' uncaught errors');
}
async function handoffPresets(browser){
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  let tested=0;
  for (const [name] of chapters){
    await page.goto(url(name)+'#view-concept');
    await page.locator('.cg-toc [data-part="3"]').click();
    const count=await page.locator('#cg-case option').count();
    for (let i=0;i<count;i++){
      if (i===rejectedCases[name]) continue;
      await page.locator('#cg-case').selectOption(String(i));
      const expected=await page.locator('#cg-timeline').getAttribute('max');
      await page.locator('#cg-open').click();
      assert(await page.locator('#view-demo').isVisible(),name+' preset '+i+' handoff');
      assert.equal(await page.locator('#timeline').getAttribute('max'),expected,name+' preset '+i+' trace length');
      assert.equal(await page.locator('#timeline').inputValue(),'0',name+' preset '+i+' initial step');
      await page.locator('#tab-concept').click();
      tested++;
    }
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(tested+' preset handoffs OK');
}
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'})});
  try{
    for(const width of [1366,360]){
      const context=await browser.newContext({viewport:{width,height:width===360?800:768},offline:true,
        hasTouch:width===360,reducedMotion:width===360?'reduce':'no-preference'});
      for(const [name,field,cases,expected] of chapters){
        const page=await context.newPage();
        await chapter(page,name,field,cases,expected,width);
        await page.close();
        console.log(width,name,'OK');
      }
      await context.close();
    }
    const context=await browser.newContext({offline:true});
    await context.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage denied','SecurityError');}});
    });
    const page=await context.newPage();
    await page.goto(url('linked')+'#view-concept');
    assert(await page.locator('#view-concept').isVisible());
    await page.locator('.cg-toc [data-part="3"]').click();
    await page.locator('#cg-next').click();
    assert.match(await page.locator('#cg-step').innerText(),/^1 \/ /);
    for(const [name,id,operation] of [['tree','level','level'],['tree','huffman','huffman'],['graph','unweighted-route','bfsPath'],
      ['graph','mst','kruskal'],['search','binary','binary'],['sort','merge','merge']]){
      await page.goto(url(name)+'?guide-case='+id);
      assert.equal(await page.locator('#operation').inputValue(),operation);
      assert(await page.locator('#view-demo').isVisible());
    }
    await page.goto(url('graph')+'?guide-case=unknown');
    assert.equal(await page.locator('#operation').inputValue(),'dfs');
    await context.close();
    console.log('Offline deep links and disabled storage OK');
    const previous=await browser.newContext({offline:true});
    await previous.addInitScript(()=>localStorage.setItem('zhixu-learning-v1',JSON.stringify({completed:['delete'],mastered:[0]})));
    const savedPage=await previous.newPage();
    await savedPage.goto(url('sequence')+'#view-concept');
    assert.equal(await savedPage.locator('#completed-count').textContent(),'1 / 3');
    await savedPage.locator('#tab-quiz').click();
    assert.match(await savedPage.locator('#quiz-score').innerText(),/1 \/ 5/);
    await previous.close();
    console.log('Existing completion and quiz data loaded');
    const rapid=await browser.newPage({viewport:{width:1366,height:768},offline:true});
    await rapid.goto(url('sequence')+'#view-concept');
    await rapid.locator('.cg-toc [data-part="3"]').click();
    await rapid.locator('#cg-case').selectOption('1');
    await rapid.locator('#cg-next').evaluate(b=>{for(let i=0;i<8;i++) b.click();});
    await rapid.setViewportSize({width:360,height:800});
    await rapid.locator('#cg-reset').click();
    assert.match(await rapid.locator('#cg-step').innerText(),/^0 \/ .*尚未执行/);
    assert.equal(await rapid.locator('#cg-snapshot .cg-read,#cg-snapshot .cg-write').count(),0);
    assert.equal(await rapid.evaluate(()=>document.documentElement.scrollWidth),360);
    await rapid.close();
    console.log('Rapid steps, resize and reset OK');
    await handoffPresets(browser);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
