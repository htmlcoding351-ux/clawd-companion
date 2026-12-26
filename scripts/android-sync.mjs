// Menyalin hasil build web dan ikon ke proyek Android.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
const root = new URL('../', import.meta.url), p = (s) => new URL(s, root);
if (!existsSync(p('dist/index.html'))) { console.error('dist/ belum ada. Jalankan npm run build dulu.'); process.exit(1); }
const www = p('android/app/src/main/assets/www/'); rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true });
for (const f of ['index.html', 'pet.html', 'lock.html', 'assets']) cpSync(p(`dist/${f}`), new URL(f, www), { recursive: true });
mkdirSync(p('android/app/src/main/res/drawable-nodpi/'), { recursive: true }); cpSync(p('assets/icons/foreground.png'), p('android/app/src/main/res/drawable-nodpi/ic_foreground.png'));
console.log('Aset Android diperbarui.');
