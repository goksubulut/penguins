// `npm run assets`: which design files are delivered and which still use a placeholder.
import { existsSync } from 'node:fs';
import { ASSETS } from '../src/ui/assets/specs';

let missingRequired = 0;
for (const a of ASSETS) {
  const found = ['svg', 'png', 'webp'].some(
    (e) =>
      existsSync(`public/assets/${a.dir}/${a.key}.${e}`) ||
      existsSync(`public/assets/${a.dir}/${a.key}_1.${e}`),
  );
  if (!found && a.priority === 'required') missingRequired++;
  console.log(
    `${found ? '✅' : a.priority === 'required' ? '⬜' : '·'}  ${a.dir}/${a.key}  (${a.size.join('×')}) ${a.note}`,
  );
}
console.log(`\nZorunlu eksik: ${missingRequired}`);
