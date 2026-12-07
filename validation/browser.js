async (page) => {
  let count = 0;
  const assert = (ok, label) => {if (!ok) throw new Error(label); count++;};
  const fixtures = [
    {name:{first:'John',last:'Smith'},major:'Computer Science',numCredits:12,fromWisconsin:false,interests:['Coffee','Programming']},
    {name:{first:'Cole',last:'Jones'},major:'Computer Science',numCredits:15,fromWisconsin:true,interests:['Coffee']},
    {name:{first:'Jane',last:'Smith'},major:'Biology',numCredits:3,fromWisconsin:false,interests:[]},
    {name:{first:'Alice',last:'Bow'},major:'Computer Science',numCredits:6,fromWisconsin:true,interests:['Bowling','Coffee cake']},
    {name:{first:'<img src=x onerror=alert(1)>',last:'Example'},major:'<b>Art</b>',numCredits:0,fromWisconsin:false,interests:['<script>danger</script>']}
  ];
  let fail = false;
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const logged = [];
  page.on('console', msg => {if (msg.type() === 'log') logged.push(msg.args()[0].jsonValue());});
  await page.route('https://cdn.jsdelivr.net/npm/bootstrap@5.3.6/dist/css/bootstrap.min.css', route => route.fulfill({path:'node_modules/bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'}));
  await page.route('https://cs571api.cs.wisc.edu/**', async route => {
    if (route.request().url().endsWith('badgerguard.js')) {
      await route.fulfill({contentType:'application/javascript',body:'window.CS571 = {getBadgerId: () => "fixture-only"};'});
    } else {
      assert(route.request().headers()['x-cs571-id'] === 'fixture-only','request ID header');
      await route.fulfill({status:fail ? 503 : 200,contentType:'application/json',body:JSON.stringify(fixtures)});
    }
  });
  await page.goto('http://127.0.0.1:8765/index.html');
  await page.waitForFunction(() => document.getElementById('num-results').innerText === '5');
  assert(await page.locator('#students > article').count() === 5,'initial complete rendering');
  const text = await page.locator('#students').innerText();
  for (const s of fixtures) {
    assert(text.includes(`${s.name.first} ${s.name.last}`) && text.includes(s.major) && text.includes(`Credits: ${s.numCredits}`),'all student fields');
  }
  assert(text.includes('Not from Wisconsin') && text.includes('From Wisconsin'),'WI status displayed');
  assert(await page.locator('#students > article > ul').count() === 5,'unordered lists including empty interests');
  assert(await page.locator('#students img, #students script, #students b').count() === 0,'API text is never parsed as HTML');
  for (const [width, columns] of [[400,1],[640,1],[800,2],[1024,3],[1280,4]]) {
    await page.setViewportSize({width,height:1000});
    const boxes = await page.locator('#students > article').evaluateAll(nodes => nodes.map(node => {const r=node.getBoundingClientRect();return {top:r.top,width:r.width};}));
    assert(boxes.filter(box => Math.abs(box.top-boxes[0].top)<1).length === columns,`responsive ${width}: ${columns} columns`);
    await page.screenshot({path:`output/playwright/layout-${width}.png`,fullPage:true});
  }
  const search = async (name,major,interest,expected) => {
    await page.locator('#search-name').fill(name);
    await page.locator('#search-major').fill(major);
    await page.locator('#search-interest').fill(interest);
    await page.locator('#search-btn').click();
    assert(await page.locator('#num-results').innerText() === String(expected.length),'filtered count');
    assert(JSON.stringify(await page.locator('#students h2').allTextContents()) === JSON.stringify(expected),'filtered exact students');
  };
  for (const name of ['john','smith','john smith','ohn smi',' JOHN SMITH ']) {
    await search(name,'computer','program',['John Smith']);
  }
  await search('','  COMPUTER SCIENCE  ','  cOfFeE  ',['John Smith','Cole Jones','Alice Bow']);
  await search('','biology','',['Jane Smith']);
  await search('','','bow',['Alice Bow']);
  await search('Cole','Biology','',[]);
  await search('','','',fixtures.map(s => `${s.name.first} ${s.name.last}`));
  await search('John','Science','',['John Smith']);
  await page.locator('#students li button').filter({hasText:/^Coffee$/}).click();
  assert(await page.locator('#search-name').inputValue() === '' && await page.locator('#search-major').inputValue() === '', 'interest click clears other terms');
  assert(await page.locator('#search-interest').inputValue() === 'Coffee','interest click sets interest');
  assert(await page.locator('#num-results').innerText() === '3','interest click searches full retained dataset');
  assert((await Promise.all(logged)).some(value => JSON.stringify(value) === JSON.stringify(fixtures)),'fetched array logged');
  fail = true;
  await page.reload();
  await page.getByRole('alert').waitFor();
  assert(await page.locator('#num-results').innerText() === '0','failed request displays explicit error');
  assert(errors.length === 0,'no uncaught page errors');
  return {marker:'HW2_BROWSER_CHECKS_PASSED',checks:count,api:'explicit fixtures; real-provider and Badger ID pending'};
}
