import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../runtime/node_modules/openfilm');
function adapt(file,from,to){
 const target=path.join(base,file),text=fs.readFileSync(target,'utf8');
 if(text.includes(to))return;
 if(text.split(from).length!==2)throw Error('Unexpected upstream code in '+file);
 fs.writeFileSync(target,text.replace(from,()=>to));
}
// A nested timeline already waits for each visible video. The outer timeline treated
// its dormant videos (intentionally without decoded data) like footage in a custom page.
adapt('plugins/film/lib/timeline.mjs','c.follows = await mediaShown(win.document, steady);',
  "c.follows = nestedFilm(c.row.src) && typeof win.__filmSpans === 'function' ? false : await mediaShown(win.document, steady);");
adapt('plugins/film/lib/timeline.mjs','    steerFootage(win);',
  "    if (!(nestedFilm(c.row.src) && typeof win.__filmSpans === 'function')) steerFootage(win);");
