/**
 * Percakapan offline orisinal. Baris: "A@ekspresi:teks|B:teks|..."; {a}/{b} = nama. Slot lain diisi acak dari SLOTS,
 * sehingga satu template menghasilkan banyak variasi. Awalan "60>" = butuh keakraban minimal 60.
 */
export const SLOTS: Record<string, string[]> = {
  makanan: ['mi ayam', 'bakso', 'nasi goreng', 'martabak', 'seblak', 'soto', 'pisang goreng', 'sate', 'gado-gado', 'cilok'],
  minuman: ['es teh', 'kopi susu', 'jus alpukat', 'wedang jahe', 'cokelat panas', 'es cendol'],
  bahasa: ['Rust', 'Python', 'TypeScript', 'Kotlin', 'Go', 'C', 'Lua', 'Haskell'],
  proyek: ['aplikasi catatan', 'game ular', 'bot pengingat minum', 'kalkulator resep', 'peta warung', 'jam piksel', 'radio mini', 'pelacak tanaman'],
  game: ['balap siput', 'catur piksel', 'petak umpet', 'tebak gambar', 'susun balok', 'lompat awan'],
  hari: ['Senin', 'Jumat', 'Sabtu', 'Minggu'], angka: ['3', '7', '12', '42', '99', '404'],
  benda: ['kaktus', 'awan', 'topi', 'roket', 'jamur', 'kapal kertas'], hobi: ['menggambar', 'main yo-yo', 'berkebun', 'main gitar', 'memancing', 'melipat pesawat kertas'],
};
export const TOPICS: Record<string, string[]> = {
  coding: [
    'A@confused:Kenapa error lagi?|B@analyzing:Coba cek bagian ini.|A@idea:Oalah, ketemu!|B:Jalankan lagi.|A@compileok:Berhasil!',
    'A:Tab atau spasi?|B@suspicious:Jangan mulai...|A@giggle:Hehe.', 'A@proud:Aku belajar {bahasa}!|B@amazed:Wah, susah?|A@nervous:Baru halaman {angka}.',
    'A:Fungsiku {angka} baris.|B@shocked:Pecah dulu, dong!|A@guilty:Iya, iya...', 'A@thinking:Nama variabel apa, ya?|B:Yang jelas maksudnya.|A@silly:"dataBaruFinalV2"?|B@speechless:...',
    'A@focused:Jangan ganggu, lagi mengalir.|B@whispering:Oke. Semangat.', 'B@curious:Itu {bahasa}?|A:Iya, baru coba.|B@cheerful:Ajari aku nanti!', 'A:Komentar kode itu penting.|B@skeptical:Punyamu isinya "jangan disentuh".|A@caught:Itu juga penting.',
    'A@hacker:Lihat aku ngetik!|B@amazed:Cepat banget!|A@guilty:Salah semua, sih.', 'A:Sudah commit?|B@panic:Belum!|A@surprised:Cepat, sebelum lupa!', 'A@inspired:Kodenya sekarang rapi.|B@reviewing:Sini kulihat.|B@proud:Setuju. Rapi.',
    'A@hopeful:Kalau ini jalan, aku traktir {minuman}.|B@cheering:Jalan dong, jalan!',
  ],
  bug: [
    'A@debugging:Bug-nya hilang sendiri.|B@spooked:Itu lebih seram.', 'A@suspicious:Bug ini muncul tiap {hari}.|B@thinking:Mungkin ia kerja shift.', 'A@triumphant:Bug ke-{angka} beres!|B@cheering:Pahlawan!',
    'B@curious:Itu bug atau fitur?|A@mischief:Tergantung siapa yang tanya.', 'A@crying:Ternyata cuma salah ketik.|B@caring:Semua orang pernah.', 'A@confused:Di komputerku jalan.|B@giggle:Kirim komputermu saja.',
    'A@bugfound:Ada bug di balik {benda}!|B@startled:Mana?!|A@giggle:Bercanda.', 'A:Sudah coba dimatikan lalu dinyalakan?|B@speechless:...ternyata jalan.', 'A@analyzing:Log-nya bilang "undefined".|B@puzzled:Samar sekali.',
    'A@nervous:Kubetulkan satu, muncul {angka}.|B@caring:Satu-satu, ya.', 'A@zen:Aku berdamai dengan bug ini.|B@skeptical:Jangan. Perbaiki.',
  ],
  game: [
    'A@wantplay:Main {game}, yuk!|B@excited:Ayo!', 'A@proud:Skorku {angka}.|B@smirk:Skorku {angka} juga. Dua kali.', 'B@grumpy:Aku kalah terus di {game}.|A@caring:Mau kuajari triknya?|B@hopeful:Mau!',
    'A@playful:Satu ronde lagi.|B@bored:Katamu itu sejam lalu.', 'A@cool:Aku raja {game}.|B@skeptical:Kemarin kalah dari {benda}.', 'A@curious:Kalau hidup ada tombol save?|B@daydream:Kusimpan hari ini.',
    'A@focused:Bos terakhir...|B@whispering:Jangan lupa napas.|A@triumphant:Menang!', 'B@teasing:Yang kalah beli {minuman}.|A@determined:Siapa takut!', 'A@dizzy:Levelnya berputar-putar.|B@caring:Istirahat dulu matanya.', 'A@excited:Aku nemu level rahasia!|B@gossip:Di mana, di mana?',
  ],
  santai: [
    'A:Lagi ngapain?|B@inspired:Bikin desain.|A@focused:Aku lagi coding.|B@cheering:Semangat!', 'A:Tadi aku lihat {benda}.|B@curious:Terus?|A@speechless:Sudah, itu saja.', 'A@happy:Hari {hari} enaknya {hobi}.|B@cheerful:Ikut!',
    'B@curious:Kamu suka {hobi}?|A@excited:Suka banget!', 'A@bored:Bosan...|B:Hitung awan, yuk.|A@calculating:Satu... {angka}...', 'A@cool:Gayaku hari ini gimana?|B@amazed:Kotak. Klasik.', 'A@daydream:Kalau punya {benda}, kunamai "Budi".|B@giggle:Kenapa Budi?|A@silly:Kenapa tidak?',
    'B@singing:La la la...|A@listening:Lagu apa itu?|B@proud:Baru kukarang.', 'A@remembering:Tadi aku mau apa, ya?|B@speechless:Mana kutahu.', 'A@curious:Kamu bisa kedip sebelah?|B@playful:Nih!|A@amazed:Keren.', 'A@cheerful:Aku baru belajar {hobi}.|B@amazed:Tunjukkan, dong!',
  ],
  cuaca: [
    'A@hopeful:Kelihatannya cerah.|B@skeptical:Kamu lihat dari mana?|A@silly:Perasaan.', 'A@cozy:Enaknya hujan-hujan begini...|B:Minum {minuman}.|A@yummy:Setuju!', 'B@frozen:Dingin!|A@caring:Sini, dekat kipas laptop.', 'A@cpuhot:Panas...|B@giggle:Itu prosesormu.',
    'A@curious:Awan itu mirip {benda}.|B@amazed:Eh, iya!', 'A@spooked:Tadi ada petir?|B@giggle:Itu notifikasi.', 'B@daydream:Pelangi muncul habis hujan.|A@touched:Seperti test hijau habis merah.', 'A@sleepy:Cuaca begini bikin ngantuk.|B@skeptical:Semua cuaca bikin kamu ngantuk.', 'A@excited:Anginnya pas buat layangan!|B@cheerful:Aku pegang benangnya!',
  ],
  makanan: [
    'A@hungry:Aku kepikiran {makanan}.|B@hungry:Jangan disebut, aku jadi lapar.', 'A:Pilih {makanan} atau {makanan}?|B@thinking:Kenapa tidak dua-duanya?|A@idea:Jenius.', 'B@yummy:{makanan} paling enak hari {hari}.|A@skeptical:Kenapa {hari}?|B@speechless:Percaya saja.',
    'A@hopeful:Masih ada {makanan}?|B@caught:...tadi ada.', 'A@proud:Aku masak {makanan}!|B@nervous:Yang kemarin gosong itu?|A@offended:Itu renyah.', 'A@curious:{minuman} pakai es?|B@cool:Selalu.', 'B@hungry:Coding sambil ngemil?|A@guilty:Remahnya masuk keyboard.', 'A@yummy:Hidup itu seperti {makanan}.|B@puzzled:Maksudnya?|A@hungry:Tidak tahu. Lapar.', 'A@receive:Kamu simpan {makanan} buatku?|B@shy:Sedikit.',
  ],
  proyek: [
    'A@idea:Bikin {proyek}, yuk!|B@excited:Aku desain, kamu kode!', 'A@inspired:Bayangkan {proyek}, tapi pakai {benda}.|B@puzzled:Kenapa ada {benda}?|A@proud:Itu nilai jualnya.', 'B@curious:Proyek {proyek} sampai mana?|A@guilty:Sampai... nama foldernya.', 'A@thinking:Mulai kecil dulu.|B@understanding:Satu fitur, satu hari.',
    'A@excited:Versi pertama jadi!|B@touched:Aku pengguna pertamanya!', 'A@calculating:Butuh {angka} hari.|B@skeptical:Kali dua, berarti.', 'B@idea:Kalau {proyek} bisa ngomong?|A@amazed:Tulis, tulis!', 'A@gossip:Aku punya {angka} ide.|B:Selesaikan satu dulu.|A@pout:Iya...', 'A@hopeful:Suatu hari {proyek} kita dipakai banyak orang.|B@cheering:Pasti!',
  ],
  teknologi: [
    'A@curious:Kenapa komputer pakai 0 dan 1?|B@robotic:Karena 2 sedang cuti.', 'A@amazed:Satu piksel itu kecil sekali.|B@proud:Tapi tanpa piksel, kita tidak ada.', 'B@analyzing:Backup sudah?|A@frozen:Backup apa?|B@panic:SEKARANG.', 'A:Mode gelap atau terang?|B@cool:Mode piksel.', 'A@hacker:Kata sandiku kuat.|B@skeptical:"{angka}{angka}"?|A@caught:...kuganti sekarang.',
    'A@daydream:Apa kursor punya perasaan?|B@thinking:Dia sering diklik.', 'B@curious:Cloud itu awan beneran?|A@giggle:Komputer orang lain.', 'A@cpuhot:{angka} tab terbuka.|B@shocked:Kasihan RAM-nya!', 'A@understanding:Offline itu tenang, ya.|B@zen:Sangat.', 'A@robotic:Bip bop.|B@silly:Bop bip!',
  ],
  pengguna: [
    'A@gossip:Dia lagi serius kerja.|B@whispering:Pelan-pelan jalannya.', 'A@loved:Tadi aku dielus!|B@jealous:Aku kapan?', 'B@curious:Dia sudah minum belum, ya?|A@caring:Semoga sudah.', 'A@giggle:Tadi aku diangkat tinggi!|B@amazed:Lihat apa di atas?|A@daydream:Ikon-ikon.', 'A@proud:Orang kita rajin.|B@cheering:Semangat, Orang Kita!', 'A@suspicious:Kursornya diam.|B@thinking:Mungkin lagi baca.', 'A@hopeful:Nanti kita diajak main?|B@happy:Pasti. Sabar.', 'B@caring:Punggungnya harus tegak.|A@stretching:Kita contohkan!',
  ],
  persahabatan: [
    'A@happy:Untung ada kamu.|B@shy:Ah, bisa saja.', '35>A:Ingat pertama ketemu?|B@giggle:Kamu menabrak {benda}.', '60>A@touched:Kamu teman terbaikku.|B@loved:Kamu juga, {a}.', '35>B@caring:Kamu kelihatan capek.|A@grateful:Terima kasih sudah tanya.', 'A@curious:{b}, warna favoritmu apa?|B@cool:Warnaku, dong.', '60>A@teasing:Rahasiamu aman denganku.|B@panic:Rahasia yang mana?!', 'A@guilty:Maaf tadi aku berisik.|B@happy:Tidak apa-apa, {a}.', '35>A@cheerful:Kita tim yang bagus.|B@proud:Paling bagus.', '15>B@hopeful:Besok main lagi?|A@excited:Besok, lusa, terus!', 'A@greeting:Halo, {b}!|B@cheerful:Halo, {a}!',
  ],
  istirahat: [
    'A@sleepy:Lima menit saja...|B@skeptical:Lima menitmu itu sejam.', 'A@caring:Istirahat dulu, yuk.|B@relieved:Akhirnya ada yang bilang.', 'B@yawning:Hoaam.|A@yawning:Hoaam. Menular!', 'A@zen:Tarik napas...|B@zen:...buang pelan-pelan.', 'A@lazy:Rebahan itu seni.|B@understanding:Dan kamu senimannya.', 'A@dreaming:Tadi mimpi naik {benda}.|B@amazed:Seru?|A@sleepy:Belum selesai. Lanjut tidur.', 'B@cozy:Selimut plus {minuman}.|A@yummy:Kombinasi sempurna.', 'A@exhausted:Bateraiku {angka} persen.|B@caring:Sini, duduk dulu.', 'A@stretch:Regangkan badan!|B@relieved:Kretek. Enak.',
  ],
};
export const TOPIC_LABELS: Record<string, string> = { coding: 'Coding', bug: 'Bug', game: 'Game', santai: 'Sehari-hari', cuaca: 'Cuaca', makanan: 'Makanan', proyek: 'Ide proyek', teknologi: 'Teknologi', pengguna: 'Tentang pengguna', persahabatan: 'Persahabatan', istirahat: 'Istirahat' };

/** Ucapan tunggal per peristiwa; {n} = nama sendiri. */
export const LINES: Record<string, string[]> = {
  touch: ['Boop!', 'Hehe, geli.', 'Iya?', 'Halo!', 'Ada apa?', 'Hihi.'], pet: ['Nyaman...', 'Lagi, dong.', 'Makasih!'], tickle: ['Ahaha, stop!', 'Geli, geli!', 'Hahaha!'], toomuch: ['Sudah, sudah!', 'Hei, pusing!', 'Aku butuh ruang.'],
  lift: ['Waa!', 'Tinggi!', 'Turunkan aku!', 'Terbang!', 'Eeeh?!'], land: ['Hup!', 'Mendarat!', 'Fiuh.', 'Aman.'], landhard: ['Aduduh!', 'Pusing...', 'Bintangnya banyak.'], friendlift: ['Eh, dia terbang!', 'Hati-hati!', 'Aku juga mau!'],
  bored: ['Sepi, ya.', 'Hmm...', 'La la la...'], pout: ['Halo?', 'Aku di sini, lho.'], sulk: ['Hmph.', 'Terserah.', 'Aku tidak ngambek.'], back: ['Eh?! Kamu kembali!', 'Oh! Halo!'], shy: ['A-aku tidak ngambek, kok.', 'Kamu lihat, ya?', 'Tadi cuma latihan akting.'], glad: ['Senang kamu kembali!', 'Yuk, main!'],
  caught: ['Ketangkep!', 'Yah, kena.', 'Kamu cepat!'], found: ['Ketemu!', 'Kok tahu, sih?', 'Tadi hampir!'], hide: ['Cari aku!', 'Hitung sampai sepuluh!'], giveup: ['Aku di sini!', 'Menyerah? Hehe.'], chase: ['Tunggu!', 'Mau ke mana?', 'Kejar!'], got: ['Dapat!', 'Kena kau, panah kecil!'], tired: ['Istirahat dulu...', 'Hah... hah...'], hello: ['Hai! Aku {n}.', 'Halo, aku {n}!', '{n} hadir!'], bye: ['Dadah!', 'Sampai nanti!'],
};
