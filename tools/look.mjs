import { build } from 'esbuild'; import { readFileSync as rd, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['tools/look.js'], bundle: true, minify: true, format: 'iife', write: false }); const b = f => rd('assets/v3/' + f).toString('base64');
writeFileSync(process.argv[2], `<!doctype html><body style="margin:0">` + [['d-human', 'human.bin'], ['d-hatlas', 'hatlas.webp'], ['d-hnorm', 'hnorm.webp']].map(([i, f]) => `<script type="text/plain" id="${i}">${b(f)}</script>`).join('') + '<script>' + r.outputFiles[0].text.replace(/<\/script/g, '<\\/script') + '</script>');
