import { ANIMATIONS } from '../core/animation/animations';
import { SFX, type SfxCat } from '../core/audio/sfx';
import { CODING_STATUSES, hookConfig, PRESENCE_LABEL, SHOWS } from '../core/coding/status';
import { TOPIC_LABELS } from '../core/conversation/dialogues';
import { EXPRESSIONS } from '../core/expression/expressions';
import { activeCompanions, defaultConfig, sanitize, type CursorMode, type Settings, type SulkLevel } from '../core/persistence/config';
import { SCENES } from '../core/social/scenes';
import { platform } from '../platform/platform';
import type { Ctx, ViewFn } from './context';
import { button, h, row, section, segmented, select, slider, toggle } from './dom';
import { Preview } from './preview';

export const VERSION = '1.3.1';
const pct = (v: number) => `${Math.round(v * 100)}%`;
const STAGE = ['', 'bosan', 'cemberut', 'ngambek', 'membuang muka', 'asyik sendiri'];
const touchOnly = platform.kind === 'android';
export const CURSOR: [CursorMode, string, string][] = [
  ['follow', 'Follow', 'Mengikuti kursor dengan jarak aman.'], ['chase', 'Chase', 'Mengejar, lalu menerkam saat kursor dekat. Setelah capek ia istirahat.'], ['avoid', 'Avoid', 'Kabur saat kursor mendekat.'],
  ['hide', 'Hide and Seek', 'Bersembunyi di pinggir. Temukan dengan mengarahkan kursor ke tempatnya.'], ['catch', 'Catch the Character', 'Kebalikannya: kamu yang menangkap dia. Klik untuk menangkap.'], ['roam', 'Free Roam', 'Jalan-jalan sesukanya, sesekali melirik kursor.'], ['off', 'Off', 'Kursor diabaikan sepenuhnya.'],
];
const copy = async (x: Ctx, text: string, area?: HTMLTextAreaElement) => { try { await navigator.clipboard.writeText(text); x.toast('Disalin.'); } catch { area?.select(); x.toast('Tidak bisa menyalin otomatis. Teksnya sudah dipilih, salin manual.'); } };

function relations(x: Ctx) {
  const box = h('div', { class: 'rels' });
  x.onState((s) => box.replaceChildren(...(s.relations.length ? s.relations.slice(0, 12).map((r) => h('div', null, h('span', null, `${r.a} dan ${r.b}`), h('span', { class: 'meter' }, h('i', { style: `width:${r.v}%` })), h('small', null, `${r.level}, ${r.n} kali bersama${r.fav ? `, paling sering: ${r.fav}` : ''}`))) : [h('p', { class: 'hint' }, 'Belum ada cerita. Tampilkan dua karakter dan biarkan mereka bermain.')])));
  return box;
}
const note = (x: Ctx) => { const p = h('p', { class: 'note', role: 'status' }); x.onState((s) => { p.textContent = s.note; }); return p; };

export const dashboard: ViewFn = (x) => {
  const act = activeCompanions(x.cfg), S = x.cfg.settings, now = h('p', { class: 'now', role: 'status' }), pause = button('Jeda semua', () => x.send({ t: 'pause', on: !x.state?.paused }), 'main');
  const tiles = act.map((c) => { const p = new Preview(c.look, 'idle', 'happy'), a = h('span', null, 'Menunggu kabar...'), m = h('i', null), e = h('i', null); return { c, p, a, m, e, el: h('div', { class: 'pet' }, p.el, h('b', null, c.name), a, h('div', { class: 'mini' }, h('small', null, 'Suasana hati'), h('span', { class: 'meter' }, m), h('small', null, 'Energi'), h('span', { class: 'meter' }, e))) }; });
  x.onState((s) => {
    pause.textContent = s.paused ? 'Lanjutkan' : 'Jeda semua'; now.textContent = s.scene || (s.quiet ? 'Focus Mode aktif: semua tenang.' : 'Semua sedang santai.');
    for (const t of tiles) { const q = s.actors.find((a) => a.id === t.c.id); if (!q) continue; t.a.textContent = `${q.activity}, ${q.expr.toLowerCase()}${q.stage ? ` (${STAGE[q.stage]})` : ''}`; t.m.style.width = `${q.mood}%`; t.e.style.width = `${q.energy}%`; }
  });
  return [h('div', { class: 'lcd dash' }, now, h('div', { class: 'pets' }, tiles.map((t) => t.el))),
    h('div', { class: 'btns' }, pause, button('Ajak bermain bersama', () => x.send({ t: 'scene' })), button('Minta mengobrol', () => x.send({ t: 'chat' })), button('Atur karakter', () => x.go('companions'))), note(x),
    toggle('Focus Mode', S.focusMode, (v) => x.edit((c) => { c.settings.focusMode = v; }), 'Tidak mengejar kursor, tidak ngambek, tidak memulai obrolan.'),
    toggle('Bisukan semua suara', S.sound.mute, (v) => x.edit((c) => { c.settings.sound.mute = v; })),
    row(touchOnly ? 'Permainan sentuhan' : 'Permainan kursor', select(CURSOR.map(([k, l]) => [k, l] as const), S.cursorMode, (v) => x.edit((c) => { c.settings.cursorMode = v; }))),
    section('Hubungan antarkarakter', relations(x))];
};

export const activities: ViewFn = (x) => {
  const S = x.cfg.settings, n = activeCompanions(x.cfg).length, now = h('p', { class: 'now', role: 'status' }); x.onState((s) => { now.textContent = s.scene ? `Sekarang: ${s.scene}` : 'Sekarang: bebas'; });
  const btns = (kind: string) => h('div', { class: 'acts' }, SCENES.filter((s) => s.kind === kind).map((s) => h('button', { type: 'button', class: 'btn', disabled: n < s.min, title: n < s.min ? `Perlu ${s.min} karakter aktif` : '', onclick: () => x.send({ t: 'scene', id: s.id }) }, s.label)));
  return [now, n < 2 ? h('p', { class: 'note' }, 'Kegiatan bersama perlu minimal dua karakter aktif. ', button('Tampilkan teman', () => x.go('companions'))) : note(x),
    section('Bermain bersama', toggle('Mulai sendiri dari waktu ke waktu', S.social, (v) => x.edit((c) => { c.settings.social = v; })), btns('social')),
    section('Collaborative Coding', toggle('Coding bersama', S.collab, (v) => x.edit((c) => { c.settings.collab = v; }), 'Tiap karakter bekerja sesuai perannya. Ini pertunjukan lokal, tidak menyentuh proyekmu.'), btns('collab')),
    section('Hubungan antarkarakter', relations(x), button('Lupakan semua hubungan', () => { x.send({ t: 'forget' }); x.toast('Hubungan dimulai dari awal.'); }, 'danger'))];
};

export const conversations: ViewFn = (x) => {
  const S = x.cfg.settings, log = h('ol', { class: 'log' }); x.onState((s) => { log.replaceChildren(...(s.log.length ? s.log.map((l) => h('li', null, h('b', null, l.who), ` ${l.text}`)) : [h('li', null, 'Belum ada yang bicara.')])); });
  const key = h('input', { type: 'password', autocomplete: 'off', spellcheck: false, placeholder: 'Tempel API key di sini' }), model = h('input', { type: 'text', value: S.ai.model, spellcheck: false, onchange: () => x.edit((c) => { c.settings.ai.model = model.value.trim(); }, true) });
  const setKey = async (k: string) => { await platform.save('ai', { key: k }); key.value = ''; x.send({ t: 'aiChanged' }); x.toast(k ? 'API key disimpan di perangkat ini.' : 'API key dihapus.'); };
  return [toggle('Biarkan mereka mengobrol sendiri', S.chat.enabled, (v) => x.edit((c) => { c.settings.chat.enabled = v; })), slider('Jarak antarobrolan', S.chat.every, [15, 600, 15], (v) => (v < 60 ? `${v} detik` : `${(v / 60).toFixed(v % 60 ? 1 : 0)} menit`), (v) => x.edit((c) => { c.settings.chat.every = v; })),
    section('Mulai obrolan tentang', h('div', { class: 'acts' }, Object.entries(TOPIC_LABELS).map(([k, l]) => button(l, () => x.send({ t: 'chat', topic: k })))), note(x)), section('Baru saja', log),
    section('Obrolan buatan AI (opsional)', h('p', { class: 'hint' }, 'Tanpa ini semua obrolan tetap jalan offline. Jika dinyalakan, nama, kepribadian, peran, dan tingkat keakraban dua karakter dikirim ke Claude API memakai API key milikmu, paling sering sekali tiap 2 menit, dan ditagihkan ke akunmu. Model bawaan mensyaratkan retensi data 30 hari di sisi API.'),
      toggle('Pakai AI untuk obrolan', S.ai.enabled, (v) => x.edit((c) => { c.settings.ai.enabled = v; })), row('Model', model), row('API key', key, 'Disimpan terpisah di perangkat ini tanpa enkripsi dan tidak ikut diekspor.'), h('div', { class: 'btns' }, button('Simpan API key', () => { if (key.value.trim()) void setKey(key.value.trim()); else x.toast('Tempel dulu API key-nya.'); }), button('Hapus API key', () => void setKey(''))))];
};

function detectClaude(x: Ctx) {
  const N = window.Native, desk = platform.kind === 'tauri'; if (!desk && !N?.requestUsage) return null;
  const on = x.cfg.settings.detectClaude, now = h('p', { class: 'hint', role: 'status' }), ok = desk || !!N?.usageAllowed?.();
  if (desk) x.onState((s) => { now.textContent = !on ? '' : s.presence ? `Terdeteksi: ${PRESENCE_LABEL[s.presence]}.` : 'Claude sedang tidak di depan.'; });
  return section('Kenali saat Claude dibuka', h('p', { class: 'hint' }, desk
    ? 'Karakter menyapa saat kamu masuk ke Claude Desktop atau claude.ai di browser, lalu tenang selama kamu memakainya. Selama ini menyala, aplikasi memeriksa nama program yang sedang di depan. Khusus browser, judul jendelanya juga dibaca. Judul itu bisa memuat nama obrolan, jadi hanya dicocokkan sesaat dan tidak disimpan atau dikirim. Isi percakapan tidak dibaca.'
    : 'Karakter melayang menyapa saat kamu membuka aplikasi Claude, lalu tenang selama kamu memakainya. Hanya bekerja saat karakter melayang menyala. Aplikasi memeriksa nama aplikasi yang sedang di depan, tidak menyimpannya, dan tidak membaca isinya. Claude yang dibuka lewat browser HP tidak bisa dikenali.'),
    toggle(desk ? 'Kenali Claude Desktop dan Claude web' : 'Kenali aplikasi Claude', on, (v) => x.edit((c) => { c.settings.detectClaude = v; }, true)), now,
    ok || !on ? null : h('p', { class: 'note' }, 'Perlu izin "Akses penggunaan" dari Android. ', button('Buka pengaturan izin', () => N!.requestUsage!())));
}
export const coding: ViewFn = (x) => {
  const S = x.cfg.settings, cur = h('b', null, 'Idle'), area = h('textarea', { readOnly: true, rows: 12, spellcheck: false, 'aria-label': 'Konfigurasi hook' });
  const grid = h('div', { class: 'acts', role: 'group', 'aria-label': 'Status' }, CODING_STATUSES.map((s) => h('button', { type: 'button', class: 'btn', 'data-s': s, 'aria-pressed': 'false', onclick: () => x.send({ t: 'status', s }) }, SHOWS[s].label)));
  x.onState((s) => { cur.textContent = SHOWS[s.status].label; grid.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === s.status))); });
  const hooks = platform.kind === 'tauri' ? section('Claude Code (opsional)', h('p', { class: 'hint' }, 'Memakai fitur hook resmi Claude Code. Yang diterima hanya nama status seperti "coding" atau "testing". Isi percakapan, kode, dan perintah diabaikan.'),
    toggle('Terima status dari Claude Code', S.claudeCode, (v) => x.edit((c) => { c.settings.claudeCode = v; })),
    h('p', null, 'Gabungkan bagian "hooks" ini ke file settings.json Claude Code (biasanya di folder .claude pada direktori pengguna), lalu buka sesi baru. Aplikasi ini tidak mengubah file itu sendiri.'), area, h('div', { class: 'btns' }, button('Salin konfigurasi', () => void copy(x, area.value, area))))
    : section('Claude Code', h('p', { class: 'hint' }, 'Sambungan otomatis lewat hook resmi tersedia di versi Windows. Di sini status dipilih manual.'));
  if (platform.kind === 'tauri') void import('@tauri-apps/api/core').then((m) => m.invoke<string>('exe_path')).then((p) => { area.value = JSON.stringify(hookConfig(p), null, 2); });
  return [h('p', null, 'Status sekarang: ', cur), grid, h('p', { class: 'hint' }, 'Saat status aktif, karakter ikut bekerja: tidak mengejar kursor dan tidak ngambek. Status kembali ke Idle bila lama tidak diperbarui.'), ...[detectClaude(x)].filter((q): q is HTMLElement => !!q), hooks,
    section('Claude Chat', h('p', { class: 'hint' }, 'Claude Chat tidak menyediakan cara resmi untuk membagikan status aktivitas, jadi aplikasi ini tidak tahu apakah Claude sedang berpikir atau menjawab. Pilih statusnya manual dengan tombol di atas.'))];
};

export const cursor: ViewFn = (x) => {
  const S = x.cfg.settings, c = h('p', null, ''); x.onState((s) => { c.textContent = s.caught ? `Kamu sudah menangkap mereka ${s.caught} kali.` : ''; });
  return [h('div', { class: 'modes', role: 'radiogroup', 'aria-label': 'Mode kursor' }, CURSOR.map(([k, l, d]) => h('label', null, h('input', { type: 'radio', name: 'cm', checked: S.cursorMode === k, onchange: () => x.edit((q) => { q.settings.cursorMode = k; }) }), h('span', null, h('b', null, l), h('small', null, touchOnly ? d.replace(/kursor/g, 'sentuhan jarimu').replace('Klik', 'Ketuk') : d))))), c,
    h('p', { class: 'hint' }, touchOnly ? 'Hanya sentuhan di dalam aplikasi ini yang dibaca.' : 'Aplikasi hanya membaca posisi kursor. Kursor aslimu tidak pernah digerakkan, dikunci, atau disembunyikan, dan ketikan tidak dibaca.'),
    toggle('Focus Mode', S.focusMode, (v) => x.edit((q) => { q.settings.focusMode = v; }), 'Menghentikan semua permainan saat kamu bekerja.'), ...(touchOnly ? [] : [toggle('Tenang otomatis saat ada aplikasi layar penuh', S.autoFocusFullscreen, (v) => x.edit((q) => { q.settings.autoFocusFullscreen = v; }))])];
};

const CAT: Record<SfxCat, string> = { character: 'Karakter', animation: 'Animasi', coding: 'Coding', interaction: 'Interaksi' };
export const sound: ViewFn = (x) => {
  const s = x.cfg.settings.sound, up = (f: (q: Settings['sound']) => void) => x.edit((c) => f(c.settings.sound)), v = (l: string, k: 'master' | 'character' | 'animation' | 'coding' | 'interaction', t: string) => slider(l, s[k], [0, 1, 0.05], pct, (n) => { up((q) => { q[k] = n; }); x.audio.play(t, x.who(), 0, true); });
  return [v('Master Volume', 'master', 'touch'), v('Character Voice', 'character', 'laugh'), v('Animation Sounds', 'animation', 'jump'), v('Coding Sounds', 'coding', 'typing'), v('Interaction Sounds', 'interaction', 'touch'),
    toggle('Mute All', s.mute, (n) => up((q) => { q.mute = n; })), toggle('Quiet Mode', s.quiet, (n) => up((q) => { q.quiet = n; }), 'Lebih pelan, dan hanya suara penting serta balasan sentuhanmu.'),
    slider('Maximum Sound Frequency', s.maxPerMin, [0, 240, 5], (n) => (n ? `${n} suara per menit` : 'hanya balasan sentuhan'), (n) => up((q) => { q.maxPerMin = n; })),
    ...(Object.keys(CAT) as SfxCat[]).map((c) => h('details', null, h('summary', null, `Dengarkan suara ${CAT[c].toLowerCase()}`), h('div', { class: 'acts' }, Object.entries(SFX).filter(([, d]) => d.cat === c).map(([id, d]) => button(d.label, () => x.audio.play(id, x.who(), 0, true))))))];
};

export const performanceView: ViewFn = (x) => {
  const S = x.cfg.settings, m = h('p', { class: 'now' }, 'Mengukur...');
  x.onState((s) => { m.textContent = s.paused ? 'Dijeda: tidak ada yang digambar sama sekali.' : `Terukur ${s.fps} FPS, ${s.ms.toFixed(1)} ms kerja per frame${s.sleepingLoop ? '. FPS sedang diturunkan otomatis' : ''}.`; });
  return [h('div', { class: 'lcd dash' }, m), segmented('Batas FPS', [['60', '60 FPS'], ['30', '30 FPS'], ['15', '15 FPS']], String(S.fps) as '60' | '30' | '15', (v) => x.edit((c) => { c.settings.fps = +v as 60; })),
    toggle('Battery Saver', S.batterySaver, (v) => x.edit((c) => { c.settings.batterySaver = v; }), 'Paling tinggi 30 FPS dan lebih jarang beraksi.'), toggle('Reduced Motion', S.reducedMotion, (v) => x.edit((c) => { c.settings.reducedMotion = v; }, false), 'Goyangan, putaran, dan partikel dikurangi. Pengaturan sistemmu juga diikuti.'),
    slider('Kecepatan animasi', S.animSpeed, [0.5, 2, 0.1], (v) => `${v.toFixed(1)}x`, (v) => x.edit((c) => { c.settings.animSpeed = v; })), h('p', { class: 'hint' }, 'Saat semua karakter tidur, FPS turun ke 15. Saat dijeda atau disembunyikan, loop animasi berhenti total.')];
};

const SULK: [SulkLevel, string][] = [['off', 'Off'], ['low', 'Low'], ['normal', 'Normal'], ['high', 'High'], ['dramatic', 'Dramatic']];
function androidOverlay(x: Ctx) {
  const N = window.Native; if (!N?.startOverlay) return null;
  const allowed = N.overlayAllowed?.(), t = toggle('Tampilkan karakter di atas aplikasi lain', !!N.overlayRunning?.(), (v) => { if (v) { N.startOverlay!(); x.toast('Karakter muncul saat kamu keluar dari aplikasi ini.'); } else N.stopOverlay!(); }, 'Sampai 3 karakter aktif berjalan di atas aplikasi lain, sama seperti tombol Keluarkan di layar utama. Kotak kecil di sekitar tiap karakter ikut menangkap sentuhan. Aplikasi ini tidak membaca isi layarmu. Bisa dimatikan di sini atau dari notifikasinya.');
  if (!allowed) t.querySelector('input')!.disabled = true;
  return section('Karakter melayang', t, allowed ? null : h('p', { class: 'note' }, 'Perlu izin "Tampilkan di atas aplikasi lain" dari Android. ', button('Buka pengaturan izin', () => N.requestOverlay!())));
}
function phone(x: Ctx) {
  const N = window.Native; if (!N?.phone) return null;
  const P = x.cfg.settings.phone, up = (f: (p: Settings['phone']) => void, re = false) => x.edit((c) => f(c.settings.phone), re), wa = !!N.waSupported?.(), can = !!N.notifAllowed?.(), over = !!N.overlayAllowed?.();
  return section(wa ? 'Baterai, WhatsApp, dan layar kunci' : 'Baterai dan layar kunci', h('p', { class: 'hint' }, 'Pengingat bekerja selama aplikasi ini terbuka atau karakter sedang dikeluarkan.'),
    toggle('Tampilkan persentase baterai', P.battery, (v) => up((p) => { p.battery = v; }, true), 'Karakter juga mengingatkan untuk mengecas, lengkap dengan notifikasi.'),
    P.battery ? slider('Ingatkan mengecas mulai', P.lowAt, [10, 50, 5], (v) => `${v}%`, (v) => up((p) => { p.lowAt = v; })) : null,
    !wa ? null : toggle('Beri tahu kalau ada WhatsApp', P.whatsapp, (v) => up((p) => { p.whatsapp = v; }, true), 'Yang dipakai hanya jumlah chat dari WhatsApp dan WhatsApp Business. Isi pesan tidak dibaca. Notifikasi aplikasi lain diabaikan.'),
    wa && P.whatsapp && !can ? h('p', { class: 'note' }, 'Perlu izin "Akses notifikasi" dari Android. Izin itu secara teknis mencakup semua notifikasi, jadi nyalakan hanya kalau kamu setuju. ', button('Buka pengaturan izin', () => N.requestNotif!()), ' Kalau tombolnya abu-abu, buka info aplikasi, ketuk titik tiga, lalu pilih "Izinkan setelan terbatas". ', button('Buka info aplikasi', () => N.appInfo!())) : null,
    wa && P.whatsapp ? toggle('Sebut nama pengirim', P.waName, (v) => up((p) => { p.waName = v; }), 'Nama terlihat di balon karakter saat HP terbuka, tidak di layar kunci.') : null,
    toggle('Muncul di layar kunci', P.lock, (v) => up((p) => { p.lock = v; }, true), 'Saat layar mati, layar kunci bergambar karakter disiapkan di atas layar kunci bawaan. PIN, pola, dan sidik jari tetap dari HP-mu. Hanya bekerja selama karakter dikeluarkan.'),
    P.lock && !over ? h('p', { class: 'note' }, 'Perlu izin "Tampilkan di atas aplikasi lain" dari Android. ', button('Buka pengaturan izin', () => N.requestOverlay!())) : null);
}
export const settings: ViewFn = (x) => {
  const S = x.cfg.settings, up = (f: (s: Settings) => void, re = false) => x.edit((c) => f(c.settings), re), area = h('textarea', { rows: 5, spellcheck: false, 'aria-label': 'Data pengaturan', placeholder: 'Tempel data yang pernah disalin di sini, lalu tekan Pulihkan.' });
  const desk = platform.kind === 'tauri' ? [toggle('Selalu di atas jendela lain', S.onTop, (v) => up((s) => { s.onTop = v; })), toggle('Klik menembus karakter', S.clickThrough, (v) => up((s) => { s.clickThrough = v; }), 'Karakter tidak bisa disentuh atau diseret. Matikan lagi dari ikon di system tray atau di sini.')] : [];
  return [slider('Ukuran karakter', S.size, [1, 6, 0.5], (v) => `${v}x`, (v) => up((s) => { s.size = v; })), slider('Opacity', S.opacity, [0.2, 1, 0.05], pct, (v) => up((s) => { s.opacity = v; })), ...desk,
    segmented('Tingkat ngambek', SULK, S.sulk, (v) => up((s) => { s.sulk = v; })), h('p', { class: 'hint' }, 'Seberapa cepat mereka cari perhatian saat didiamkan. Selalu mati dalam Focus Mode dan Coding Mode.'), androidOverlay(x), phone(x),
    section('Cadangkan dan pulihkan', h('p', { class: 'hint' }, 'Berisi karakter dan pengaturan. API key tidak ikut.'), area, h('div', { class: 'btns' }, button('Salin data', () => { area.value = JSON.stringify(x.cfg); void copy(x, area.value, area); }),
      button('Pulihkan', () => { try { const d = JSON.parse(area.value); if (!Array.isArray(d?.companions)) throw 0; const n = sanitize(d); x.edit((c) => Object.assign(c, n), true); x.toast('Data dipulihkan.'); } catch { x.toast('Data tidak dikenali. Pastikan seluruh teksnya tersalin.'); } }),
      button('Kembalikan semua ke awal', (e) => { const b = e.currentTarget as HTMLButtonElement; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tekan lagi untuk menghapus semua perubahan'; return; } x.edit((c) => Object.assign(c, defaultConfig()), true); x.toast('Semua kembali seperti awal.'); }, 'danger')))].filter((q): q is HTMLElement => !!q);
};

export const about: ViewFn = (x) => [h('div', { class: 'lcd dash' }, new Preview(x.who().look, 'wave', 'greeting', 'full').el, h('p', null, `Clawd Companion ${VERSION}`)),
  h('p', null, `${EXPRESSIONS.length} ekspresi, ${ANIMATIONS.length} animasi, ${Object.keys(SFX).length} efek suara, ${SCENES.length} kegiatan bersama. Semua gambar dan suara dibuat khusus untuk aplikasi ini.`),
  section('Yang tidak dilakukan aplikasi ini', h('ul', null, ['Membaca ketikan keyboard atau merekam layar.', 'Menggerakkan, mengunci, atau menyembunyikan kursor.', 'Membuka file pribadi, percakapan Claude, atau isi pesan WhatsApp.', 'Mengirim telemetri, atau menampilkan iklan.', 'Terhubung ke internet, kecuali obrolan AI yang kamu nyalakan sendiri.'].map((t) => h('li', null, t)))),
  section('Data', h('p', null, 'Karakter, pengaturan, dan hubungan disimpan hanya di perangkat ini.')), section('Lisensi', h('p', null, 'Kode dan aset: MIT. Font Jersey 15 dan Hanken Grotesk: SIL Open Font License 1.1. Proyek independen, tidak berafiliasi dengan Anthropic.'))];
