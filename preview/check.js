const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve('preview/preview.html'));
  const pairs = await p.$$('pre[data-links]');
  const shots = [[pairs[0], '.hljs-cloudron-cli', 'light-cli'], [pairs[1], '.hljs-cloudron-env', 'dark-env'], [pairs[0], '.hljs-cloudron-path', 'light-path'], [pairs[3], '.hljs-cloudron-image', 'dark-image']];
  for (const [pre, sel, name] of shots) {
    await (await pre.$(sel)).hover();
    await p.waitForTimeout(80);
    const tip = await pre.$eval('.cr-doc-tip', t => [t.hidden, t.textContent, t.querySelector('a').href].join(' | '));
    console.log(name, tip);
    await pre.screenshot({ path: `preview/${name}.png` });
    await p.mouse.move(0, 0); await p.waitForTimeout(400);
  }
  console.log('blocks with hints:', await p.$$eval('pre.markdown-highlight .cr-doc-tip', t => t.length));
  console.log('errors:', errs);
  await b.close();
})();
