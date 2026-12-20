// Runs before every build. Writes version.js so a local build shows which branch
// it is, e.g. "local - 48" after `test-pr.bat 48` (branch pr-48) or "local - main".
// On main, GitHub Actions publishes its own version.js with the real number instead.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let label = 'local';
try {
  const head = fs.readFileSync(path.join(root, '.git', 'HEAD'), 'utf8').trim();
  const m = head.match(/^ref: refs\/heads\/(.+)$/);
  if (m) label += ' - ' + m[1].replace(/^pr-(\d+)$/, '$1');
  else label += ' - ' + head.slice(0, 7);
} catch (e) { /* not a git folder: just "local" */ }

fs.writeFileSync(path.join(root, 'version.js'), `window.MILA_LOCAL = ${JSON.stringify(label)};\n`);
