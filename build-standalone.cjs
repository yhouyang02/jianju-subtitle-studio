// Produces the offline single-file edition from the canonical web/ source.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, 'web', file), 'utf8');
const script = name => '<script>\n' + read(name).replace(/<\/script/gi, '<\\/script') + '\n</script>';
const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('jianju.svg')).toString('base64');
const html = read('index.html')
  .replaceAll('jianju.svg', () => icon)
  .replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + read('styles.css') + '\n</style>')
  .replace('<script defer src="engine.js"></script>', () => '')
  .replace('<script defer src="history.js"></script>', () => '')
  .replace('<script defer src="app.js"></script>', () => '')
  .replace('</body>', () => script('engine.js') + '\n' + script('history.js') + '\n' + script('app.js') + '\n</body>')
  .replace('href="./index.html"', 'href="#"');
fs.writeFileSync(path.join(__dirname, 'jianju.html'), html);
console.log('已生成 jianju.html');
