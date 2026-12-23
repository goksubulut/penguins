const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [svgPath, outPath] = process.argv.slice(2);
  const svg = fs.readFileSync(svgPath, 'utf8');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 640, height: 640 }, deviceScaleFactor: 2 });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await p.waitForTimeout(300);
  await p.screenshot({
    path: outPath,
    omitBackground: true,
    clip: { x: 0, y: 0, width: 640, height: 640 },
  });
  await b.close();
})();
