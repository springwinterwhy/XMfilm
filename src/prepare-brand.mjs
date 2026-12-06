import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const ffmpeg = path.join(dir, '../media-tools/ffmpeg.exe');
const [portrait, logo] = process.argv.slice(2);
if (!portrait || !logo) throw new Error('Usage: node prepare-brand.mjs ICON.png LOGO.png');

function raster(file, size, codec) {
  const scale = 'scale=' + size + ':' + size + ':force_original_aspect_ratio=decrease:flags=lanczos,format=rgba,pad='
    + size + ':' + size + ':(ow-iw)/2:(oh-ih)/2:color=black@0';
  const proc = spawnSync(ffmpeg, ['-v','error','-i',file,'-map','0:v:0','-map_metadata','-1',
    '-vf',scale,'-frames:v','1','-pix_fmt',codec === 'bmp' ? 'bgra' : 'rgba',
    '-c:v',codec,'-f','image2pipe','pipe:1'], {windowsHide:true, maxBuffer:4194304});
  if (proc.status !== 0) throw proc.error || new Error(proc.stderr.toString());
  return proc.stdout;
}

// Small Windows icon entries use a DIB and a transparency mask. The large entry uses PNG.
const sizes = [16,20,24,32,40,48,64,96,128,256];
const images = sizes.map(size => {
  if (size === 256) return raster(portrait, size, 'png');
  const bmp = raster(portrait, size, 'bmp');
  const pixels = bmp.readUInt32LE(10);
  const header = Buffer.from(bmp.subarray(14, 54));
  header.writeInt32LE(size * 2, 8);
  return Buffer.concat([header, bmp.subarray(pixels), Buffer.alloc(Math.ceil(size / 32) * 4 * size)]);
});
const directory = Buffer.alloc(6 + 16 * sizes.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
sizes.forEach((size, i) => {
  const pos = 6 + i * 16;
  directory[pos] = directory[pos + 1] = size % 256;
  directory.writeUInt16LE(1, pos + 4);
  directory.writeUInt16LE(32, pos + 6);
  directory.writeUInt32LE(images[i].length, pos + 8);
  directory.writeUInt32LE(offset, pos + 12);
  offset += images[i].length;
});
fs.writeFileSync(path.join(dir,'xmfilm.ico'), Buffer.concat([directory,...images]));
fs.writeFileSync(path.join(dir,'xmfilm-logo.png'), raster(logo,256,'png'));
