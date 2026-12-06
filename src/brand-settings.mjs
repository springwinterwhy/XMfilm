import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import './omit-canvas.mjs';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(app, 'runtime/node_modules/openfilm/studio/ui/dist');
const changes = new Map();

// The Studio UI is distributed as pinned compiled modules. Stop the build if
// the corresponding component has changed instead of patching the wrong one.
function patch(file, transform) {
  const target = path.join(dist, 'assets', file);
  const before = fs.readFileSync(target, 'utf8');
  const after = transform(before);
  fs.writeFileSync(target, after);
  const url = '/assets/' + file;
  changes.set(url, url + '?xmfilm=' + createHash('sha256').update(after).digest('hex').slice(0, 16));
}
function replaceOnce(text, from, to) {
  if (!text.includes(from) || text.indexOf(from) !== text.lastIndexOf(from)) {
    throw Error('Unexpected Studio component: ' + from.slice(0, 80));
  }
  return text.replace(from, () => to);
}

patch('top-bar-nQNVvuiB.js', text => {
  if (!text.includes('/* xmfilm-local-settings */')) {
    const footer = /,e\.jsx\("div",\{className:"mt-auto px-2\.5 pt-6 text-\[13px\][^"]*",children:e\.jsxs\("button",\{type:"button","data-openfilm-settings":""[^]*?children:\[n\("pluginSettings\.openfilm"\),e\.jsx\(_s,\{size:14,"aria-hidden":!0\}\)\]\}\)\}\)/;
    const match = text.match(footer);
    if (!match) throw Error('Cannot locate the editor settings footer');
    text = replaceOnce(text, match[0], '/* xmfilm-local-settings */');
    text = replaceOnce(text, 'openfilm:"OpenFilm",premiere:', 'openfilm:"XMfilm",premiere:');
  }
  // The project switcher is a separate dialog from Settings. Omit the
  // upstream account and news components before they mount or request data.
  if (!text.includes('/* xmfilm-project-library */')) {
    text = replaceOnce(text, 'children:[a&&e.jsx(m3,{}),e.jsx("div",{className:hs.group',
      'children:[/* xmfilm-project-library */e.jsx("div",{className:hs.group');
    text = replaceOnce(text,
      ',e.jsxs("div",{className:hs.foot,children:[Re?null:e.jsx(h3,{}),e.jsx(x3,{}),e.jsx(f3,{})]})', '');
    // Help and feedback from the product menu belong to this distribution.
    const community = /,e\.jsxs\("button",\{ref:m,type:"button",role:"menuitem"[^]*?children:a\("appMenu\.community"\)\}\),e\.jsx\(_s,\{"aria-hidden":!0\}\)\]\}\)/;
    const row = text.match(community);
    if (!row || row[0].length > 1100) throw Error('Cannot locate the upstream community menu');
    text = replaceOnce(text, row[0], '');
    text = replaceOnce(text, 'oe("appMenu.feedback",hp.feedback,',
      'oe("appMenu.feedback","https://github.com/springwinterwhy/XMfilm/issues",');
    text = replaceOnce(text, 'oe("appMenu.star",hp.github,',
      'oe("appMenu.star","https://github.com/springwinterwhy/XMfilm",');
  }
  return text;
});
patch('base-Dh-gEMKa.js', text => {
  // Older tabs can briefly receive the previous server's list or cached
  // workbenches during an upgrade. Drop Canvas before any editor mounts.
  if (!text.includes('/* xmfilm-cut-only */')) {
    text = replaceOnce(text, 'if(ue(e))return e}catch{}return $e}',
      'if(ue(e))return e.filter(p=>p.id!=="canvas")}catch{}return $e}');
    text = replaceOnce(text, 'function O(e,o,a){Pe=e;', 'function O(e,o,a){/* xmfilm-cut-only */e=e.filter(p=>p.id!=="canvas");Pe=e;');
    text = replaceOnce(text, 'new Set(a.split(",")),i=o.filter', 'new Set(a.split(",").filter(id=>id!=="canvas")),i=o.filter');
  }
  // Change local product labels in each locale. Service identities, protocol
  // keys, shortcuts stored in user preferences, and document content stay intact.
  return text.replace(/(\b(?:languageHint|ours):")([^"]*)"/g,
    (_, key, label) => key + label.replaceAll('OpenFilm', 'XMfilm') + '"').replace(
      /(\breport:\{title:"[^"]*",hint:")([^"]*)"/g,
      (_, key, label) => key + label.replaceAll('OpenFilm', 'XMfilm') + '"').replace(
      /(\bown:\{title:"[^"]*",note:")([^"]*)"/g,
      (_, key, label) => key + label.replaceAll('OpenFilm', 'XMfilm') + '"');
});
patch('SettingsModal-wEi63kKI.js', text => {
  const providerList = 'providers:s.state.providers.map(u=>u.id==="local"';
  if (text.includes(providerList)) {
    text = replaceOnce(text, providerList,
      'providers:s.state.providers.filter(u=>u.id!=="openfilm").map(u=>u.id==="local"');
  } else if (!text.includes('providers:s.state.providers.filter(u=>u.id!=="openfilm")')) {
    throw Error('Cannot identify the local services list');
  }
  if (text.includes('/* xmfilm-about */')) {
    return text.replace(/(\/\* xmfilm-about \*\/[^\n]*?title:")XMfilm \d+\.\d+\.\d+(")/, '$1XMfilm 0.1.3$2');
  }
  // The desktop's upstream account and updater do not describe this distribution.
  text = replaceOnce(text, 'e.jsx(oC,{}),e.jsxs(Et,{title:s("settings.appearance.group")',
    'e.jsxs(Et,{title:s("settings.appearance.group")');
  text = replaceOnce(text, 'qe?.update?.onState?e.jsx(BN,{}):e.jsx(zN,{})',
    '/* xmfilm-about */e.jsx(Et,{title:s("settings.about.group"),children:e.jsx(dt,{title:"XMfilm 0.1.3"})})');
  return replaceOnce(text,
    '[{label:"settings.links.github",href:"https://github.com/openfilm/openfilm"},{label:"settings.links.site",href:"https://openfilm.dev"}]',
    '[{label:"settings.links.github",href:"https://github.com/springwinterwhy/XMfilm"}]');
});

// Refresh every changed dependency even for clients with immutable cached chunks.
const index = path.join(dist, 'index.html');
let html = fs.readFileSync(index,'utf8');
html = html.replace(/(<script type="importmap">)([^]*?)(<\/script>)/, (_, open, raw, close) => {
  const map = JSON.parse(raw);
  for (const [key, value] of Object.entries(map.imports)) {
    const changed = changes.get(value.split('?')[0]);
    if (changed) map.imports[key] = changed;
  }
  for (const [url, versioned] of changes) map.imports[url] = versioned;
  return open + JSON.stringify(map) + close;
});
html = html.replace(/(href|src)="(\/assets\/[^"?]+)(?:\?[^"]*)?"/g,
  (previous, attribute, url) => changes.has(url) ? attribute+'="'+changes.get(url)+'"' : previous);
fs.writeFileSync(index,html);

