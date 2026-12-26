const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const b = await chromium.launch(); const p = await b.newPage();
  for (const it of list) {
    await p.goto('file://' + it.html);
    await p.pdf({ path: it.pdf, format: 'A4', printBackground: true });
  }
  await b.close(); console.log('pdfs:', list.length);
})();
