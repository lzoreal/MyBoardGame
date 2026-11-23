/* 下载官方剧本卡图：只下载 11 个手工化剧本事实包中的卡牌。
   用法：node tools/download-official-card-images.js [--force]
   源：https://arkhamdb.com/bundles/cards/<id>.png，背面为 <id>b.png
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'assets', 'arkham', 'cards');
const factFile = path.join(root, 'js', 'games', 'arkham-official-scenario-cards.js');
const force = process.argv.includes('--force');

fs.mkdirSync(outDir, { recursive: true });
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(factFile, 'utf8'), sandbox, { filename: factFile });
const data = sandbox.window.ArkhamScenarioCards || {};
const cards = data.cards || {};

const names = [];
for (const id of Object.keys(cards).sort()) {
  names.push(id + '.png');
  if (String(cards[id].backText || '').trim()) names.push(id + 'b.png');
}
// 事实包只覆盖剧本卡；核心遭遇组（怪物/阴谋）也要有卡面。
const extraCoreEncounters = Array.from({ length: 16 }, (_, i) => '011' + String(59 + i))
  .concat(['01117', '01135', '01136'])
  .concat(Array.from({ length: 8 }, (_, i) => '011' + String(75 + i)))
  .concat(['04094', '04095', '04096', '04097']);
for (const id of extraCoreEncounters) {
  names.push(id + '.png');
}

async function downloadOne(name) {
  const dest = path.join(outDir, name);
  if (!force && fs.existsSync(dest) && fs.statSync(dest).size > 1000) return 'skip';
  let lastErr = null;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch('https://arkhamdb.com/bundles/cards/' + name, {
        headers: { 'User-Agent': 'MyBoardGame/1.0' },
        signal: AbortSignal.timeout(30000)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000) throw new Error('too small ' + buf.length);
      const tmp = dest + '.tmp';
      fs.writeFileSync(tmp, buf);
      fs.renameSync(tmp, dest);
      await new Promise((r) => setTimeout(r, 250));
      return 'ok';
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastErr;
}

(async () => {
  let cursor = 0;
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;
  async function worker() {
    while (cursor < names.length) {
      const name = names[cursor++];
      try {
        const r = await downloadOne(name);
        if (r === 'ok') downloaded++;
        else skipped++;
      } catch (err) {
        failed++;
        console.log('FAIL ' + name + ' ' + err.message);
      }
    }
  }
  await Promise.all(Array.from({ length: process.argv.includes('--slow') ? 1 : 4 }, () => worker()));
  console.log('cards=' + Object.keys(cards).length + ' files=' + names.length + ' downloaded=' + downloaded + ' skipped=' + skipped + ' failed=' + failed);
  const files = fs.readdirSync(outDir).filter((n) => /^[0-9a-z]+\.png$/.test(n)).sort();
  const manifest = '/* 由 tools/download-official-card-images.js 生成 */\nwindow.ArkhamCardImages = ' + JSON.stringify(files) + ';\n';
  fs.writeFileSync(path.join(outDir, 'manifest.js'), manifest);
  console.log('manifest=' + files.length);
})();
