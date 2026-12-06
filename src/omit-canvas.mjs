import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Remove only the pinned application's bundled extension. Project boards live
// in project folders and are never consulted by this packaging step.
const engine = fs.realpathSync(fileURLToPath(new URL('../runtime/node_modules/openfilm/', import.meta.url)));
const read = file => fs.readFileSync(file, 'utf8');
if (JSON.parse(read(path.join(engine, 'package.json'))).version !== '0.5.3') {
  throw Error('Review the Canvas bundle for this engine version');
}
const plugin = path.join(engine, 'plugins', 'canvas');
if (fs.existsSync(plugin)) {
  if (fs.realpathSync(plugin) !== plugin || JSON.parse(read(path.join(plugin, 'plugin.json'))).name !== 'canvas') {
    throw Error('Unexpected bundled Canvas directory');
  }
  fs.rmSync(plugin, {recursive: true});
}
const dist = path.join(engine, 'studio/ui/dist');
const js = '/assets/workbench-canvas-D2rOjPiu.js';
const css = '/assets/workbench-canvas-D_Y2VtPX.css';
const index = path.join(dist, 'index.html');
const html = read(index).replace(/(<script type="importmap">)([^]*?)(<\/script>)/, (_, open, raw, close) => {
  const map = JSON.parse(raw);
  for (const [key, url] of Object.entries(map.imports)) {
    if (url.split('?')[0] === js) delete map.imports[key];
  }
  return open + JSON.stringify(map) + close;
}).replace(/^[ \t]*<link[^>]+href="\/assets\/workbench-canvas-[^"]+"[^>]*>\r?\n/gm, '');
if (html.includes('workbench-canvas') || html.includes('openfilm/workbench/canvas')) {
  throw Error('Unexpected Canvas entry in Studio');
}
fs.writeFileSync(index, html);
for (const url of [js, css]) fs.rmSync(path.join(dist, url.slice(1)), {force: true});
