// Turns a video into contact sheets (a grid of small frames, each stamped with its time) that Claude can look at.
// It plays the video in Microsoft Edge (which can decode ordinary .mp4 files), jumps through it, and saves JPEG sheets.
//
//   node tools/videoframes.js "path/to/video.mp4" [--every 2] [--from 0] [--to end] [--width 400] [--cols 4] [--rows 3] [--out folder]
//
// --every   seconds between frames (default: about 2 s, more apart for long videos so there are at most ~120 frames)
// --from/--to  only part of the video (seconds), e.g. to look closely at one moment with --every 0.25
// --width   width of each frame in pixels; --cols/--rows  frames per sheet
// --out     where the sheets go (default: a "frames" folder next to the video)
// Prints the video's length and size and the sheet file names. Keep videos and sheets of Lisa's play in lisa-materials/.
const { chromium } = require('playwright');
const path = require("path"), fs = require("fs");

const args = process.argv.slice(2);
const video = args.find(a => !a.startsWith('--') && !/^[\d.]+$/.test(a));
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
if (!video || !fs.existsSync(video)) { console.error('Usage: node tools/videoframes.js video.mp4 [--every s] [--from s] [--to s] [--width px] [--cols n] [--rows n] [--out dir]'); process.exit(1); }
const out = path.resolve(opt('out', path.join(path.dirname(video), 'frames')));
fs.mkdirSync(out, { recursive: true });

(async () => {
  let b;
  try { b = await chromium.launch({ channel: 'msedge' }); } catch { b = await chromium.launch(); }
  const p = await b.newPage();
  // serve the file from a made-up web address, so the browser lets the page read the frames' pixels
  const bytes = fs.readFileSync(video), type = /\.webm$/i.test(video) ? 'video/webm' : /\.mov$/i.test(video) ? 'video/quicktime' : 'video/mp4';
  await p.route('http://video.local/**', r => {
    if (r.request().url().endsWith('/page')) return r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><video src="/video" preload="auto" muted></video>' });
    const range = r.request().headers().range;
    if (!range) return r.fulfill({ status: 200, contentType: type, body: bytes, headers: { 'accept-ranges': 'bytes' } });
    const [a, z] = range.replace('bytes=', '').split('-'), s = +a, e = z ? +z : bytes.length - 1;
    return r.fulfill({ status: 206, contentType: type, body: bytes.subarray(s, e + 1), headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${s}-${e}/${bytes.length}` } });
  });
  await p.goto('http://video.local/page');
  await p.waitForSelector('video');
  const info = await p.evaluate(() => new Promise((res, rej) => {
    const v = document.querySelector('video'); v.pause(); v.muted = true;
    const done = () => res({ d: v.duration, w: v.videoWidth, h: v.videoHeight });
    if (v.readyState >= 1) done(); else { v.onloadedmetadata = done; v.onerror = () => rej(new Error('cannot decode this video')); }
  }));
  const from = +opt('from', 0), to = Math.min(+opt('to', info.d), info.d);
  const span = to - from;
  const every = +opt('every', Math.max(2, Math.ceil(span / 120)));
  const width = +opt('width', 400), cols = +opt('cols', 4), rows = +opt('rows', 3);
  const times = []; for (let t = from; t < to - 0.05; t += every) times.push(+t.toFixed(2));
  if (!times.length) times.push(from);
  console.log(`video ${info.w}x${info.h}, ${info.d.toFixed(1)} s; ${times.length} frames every ${every} s from ${from} to ${to.toFixed(1)} s`);

  const perSheet = cols * rows, sheets = [];
  for (let s = 0; s * perSheet < times.length; s++) {
    const ts = times.slice(s * perSheet, (s + 1) * perSheet);
    const data = await p.evaluate(async ([ts, width, cols]) => {
      const v = document.querySelector('video');
      const fh = Math.round(width * v.videoHeight / v.videoWidth), lab = 18, gap = 4;
      const rowsUsed = Math.ceil(ts.length / cols);
      const c = document.createElement('canvas');
      c.width = cols * (width + gap) + gap; c.height = rowsUsed * (fh + lab + gap) + gap;
      const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < ts.length; i++) {
        await new Promise(r => { v.onseeked = r; v.currentTime = ts[i]; });
        const x = gap + (i % cols) * (width + gap), y = gap + Math.floor(i / cols) * (fh + lab + gap);
        g.drawImage(v, x, y + lab, width, fh);
        const t = ts[i], m = Math.floor(t / 60), sec = (t % 60).toFixed(t % 1 ? 1 : 0).padStart(t % 1 ? 4 : 2, '0');
        g.fillStyle = '#ffd84a'; g.font = 'bold 14px sans-serif'; g.fillText(`${m}:${sec}`, x + 2, y + 14);
      }
      return c.toDataURL('image/jpeg', 0.82).split(',')[1];
    }, [ts, width, cols]);
    const f = path.join(out, `sheet${String(s + 1).padStart(2, '0')}_${ts[0]}s-${ts[ts.length - 1]}s.jpg`);
    fs.writeFileSync(f, Buffer.from(data, 'base64')); sheets.push(f);
  }
  console.log(sheets.join('\n'));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
