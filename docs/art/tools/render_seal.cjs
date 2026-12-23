// node render_seal.cjs a.svg a.png [b.svg b.png ...]: renders 640-grid SVGs at 512 px (2x of 256), transparent.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const args = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 512, height: 512 } });
  for (let i = 0; i < args.length; i += 2) {
    const svg = fs
      .readFileSync(args[i], 'utf8')
      .replace('width="640" height="640"', 'width="512" height="512"');
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.waitForTimeout(150);
    await p.screenshot({
      path: args[i + 1],
      omitBackground: true,
      clip: { x: 0, y: 0, width: 512, height: 512 },
    });
  }
  await b.close();
})();
