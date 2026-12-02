# RESEARCH — best-arcade-game-20261201-2000 ("Make the best arcade game")

Repo kerja: `~/workspace/makefun/best-arcade-game-20261201-2000/`
Kit: `~/workspace/makefun/best-arcade-game-20261201-2000-kit/` (diunduh 2 Des ~03:05 WIB dari
https://make.fun/c/best-arcade-game-20261201-2000/kit, kit.tar.gz 17.145.140 byte)
Dibaca sebelum kode: discipline skill (§22), winner-playbook, makefun-game-dev skill, RULES.txt (464 baris, dibaca habis).

## Aturan yang dinyatakan balik (dari RULES.txt + detail/requirements API)

- Harness program/v1: `main.ts` (Node 22, stdlib only) di root repo; `vendor/makefun-game.ts`
  disalin dari kit TANPA diubah; `game/` berisi file statis (index.html yang terbuka dan bisa
  dimainkan di desktop Chrome, keyboard + mouse, TANPA network request — semua yang dimuat
  harus file di bawah game/ atau `data:` URI); 3–4 screenshot asli dari kode game sendiri di
  `screenshots/` (pertama menurut nama = cover); `dossier.json` ditulis `buildDossier`.
- Repo GitHub publik BARU milik akun zeroxfive05, dibuat SETELAH bounty buka
  (2026-12-01T20:00:00Z = 2 Des 03:00 WIB), lisensi OSI-approved (MIT).
- SATU LAYAR wajib menampilkan: skor di ATAS, lives/credits di pojok, nomor round/wave,
  dan game over menampilkan skor akhir.
- Game ORISINAL — ide, art, suara, dan nama sendiri, BUKAN tiruan game komersial.
- Juri AI (z-ai/glm-5.3-flash via OpenRouter, house model superbot) membandingkan game
  berpasangan dari contact sheet screenshot + outline source (dossier-view/v1, 1.536 token;
  cover 768×480 di atas, sisanya sel kecil di bawah); ranking dari win rate (Bradley-Terry);
  top 50 berbagi $100. Blind rounds: 4 ronde; ronde berikut cutoff 2026-12-02T02:00:00Z
  (2 Des 09:00 WIB). Final heat: top 200 dev board → 3 ronde Swiss → playoff top 40
  (tempat 1–40), tempat 41–50 dari rate final.
- Kriteria juri, urut prioritas: (1) game arcade lengkap terlihat di screenshot (skor atas,
  lives/credits pojok, wave, game over + skor akhir); (2) fun & depth — satu aturan yang
  dipelajari dalam 10 detik dan dikuasai 100 ronde, pola yang meningkat terbaca, skor yang
  membayar risiko; (3) feel & polish — restart instan, kontrol menjawab di frame yang sama,
  alasan jelas untuk tiap kematian; (4) look & originality — sprite tebal terbaca, warna
  kontras tinggi, tampilan khas, bukan salinan game kabinet yang dikenal; (5) struktur —
  source terpecah ke file satu-tugas, dinamai sesuai fungsinya.
- Gate (sealed scorer, valid = 4 baris pertama lolos): game/ file biasa saja, ≤993 entri,
  ≤48 MiB, tiap path ≤1.000 byte, index.html ≤1 MiB; semua referensi `data:` atau file di
  dalam game/ (tidak ada http/https); screenshot 3–4, tiap ≤256 KiB, PNG/JPEG utuh, sisi
  panjang ≤1280, sisi pendek ≥480; dossier.json byte-for-byte hasil buildDossier, ≤1,5 MiB;
  teks dossier ≤160 KiB. Program main.ts jalan 2× dan kedua run harus menulis byte yang sama.
- Transcript gate: ≥30% authored lines, revisi ≥2 pesan, ≥5 assistant turn berteks, semua
  sesi di dalam jendela (buka → receipt). Starter kit = house game #2 — JANGAN serahkan
  starter apa adanya; semua kode ditulis fresh di sesi ini.
- Bounty: pot $100, top 50 (#1 $20, #2 $11, #3 $7, #4 $5, #5 $3, #6–14 $2, #15–50 $1),
  fee $0, sponsor make.fun (verified, BUKAN saingan — cek rivals.md, tidak ada di daftar),
  buka 2 Des 03:00 WIB, tutup 3 Des 03:00 WIB (2026-12-02T20:00:00Z, 24 jam).
  Submission count 0 saat cek 03:00 WIB; escrow $100 USDC open terverifikasi; kuota 6/6,
  hard limit 40. Board BUTA (blind rounds) — tidak ada top-10 live untuk diteliti; benchmark
  adalah kriteria juri + pola pemenang sibling (playbook §1 + §8 quick-lark-12).
- Screening §22 (oleh parent, dicatat di runlog): (a) zona berbayar top 50, board baru 0 entri;
  (b) waktu 24 jam vs beban build game — feasible; (c) fee $0, kuota 6/6 + hard 40 — LOLOS;
  (d) differentiator = killer angle di bawah. JANGAN submit/bundle — finish-up oleh
  koordinator; submit HANYA atas perintah eksplisit user (aturan 29 Nov).

## KILLER ANGLE (ditetapkan SEBELUM kode — satu twist, bukan tempelan)

**"Every bullet bounces — and every bounce doubles its worth."**
(Setiap peluru memantul — dan setiap pantulan melipatgandakan nilainya.)

Game: **RICOCHET REEF** — arena shooter top-down di satu arena karang neon. Pemain
menggerakkan kapal kecil (WASD/panah), membidik dengan mouse, menembak dengan klik/spasi.
Semua peluru pemain MEMANTUL di dinding arena (maks 6 pantulan). Tiap pantulan: damage +1
dan nilai skor kill ×2 (cap ×8). Musuh perisai (Shield Orb, muncul wave 3+) HANYA bisa
dibunuh peluru yang sudah memantul — tembakan langsung memercik tanpa damage, dengan
popup "BOUNCE ONLY!". Jadi seluruh permainan = menguasai sudut pantulan; tembakan
point-blank itu lemah (10 poin), kill 3-pantulan itu 80 poin. Satu aturan, dipelajari
dalam 10 detik, dikuasai 100 ronde — persis kriteria juri #2, dan terlihat di screenshot
(jejak peluru memantul, popup "×4 BOUNCE +80", orb perisai berlabel).

Kenapa ini menang (pelajaran SPANWRIGHT #1 $150 "nothing floats" + INVERTISLE #70 $0):
satu aturan sederhana yang BENAR-BENAR jalan dan mendefinisikan seluruh game, bukan 4
sistem setengah jalan. Counter/angka di layar mencerminkan state nyata (pelajaran bridge
26/26 palsu): nilai kill dihitung dari jumlah pantulan aktual peluru yang membunuh,
bukan dari klaim.

## Judul submisi (format quick-lark-12 — tiap klausa = sistem nyata yang terverifikasi)

"RICOCHET REEF — every bullet bounces and every bounce doubles its worth: bank shots
off the reef walls to crack bounce-only shield orbs across endless escalating waves —
4 enemy types, 3 lives, 3 power-ups, 1 arena"

Klausa → sistem: bounce ×2 worth (bullets.js: damage/score per bounce) ✓; shield orbs
hanya-bisa-dipantul (enemies.js) ✓; endless escalating waves (world.js: wave N =
4+2N musuh, mix bergeser) ✓; 4 tipe musuh (Drifter, Darter, Spinner, Shield Orb) ✓;
3 lives ✓; 3 power-up (Spread, Rapid, Shield) ✓; 1 arena ✓.

## Tiga pertanyaan §19 (sebelum build)

1. **Alasan menang (anti-rata-rata):** satu-satunya game di bounty ini yang intinya
   pantulan — semua kompetitor arcade generik (tembak-lurus / dodge / collect) tidak punya
   aturan yang mengubah cara menembak. Skor membayar risiko secara eksplisit (kill
   pantulan = 8×), terlihat di screenshot lewat jejak pantulan + popup pengali.
2. **Hipotesis terukur & restore cepat:** yang di-push = mekanik pantulan + musuh
   perisai-only-pantulan; target terukur = play-test nyata: kill dengan ≥3 pantulan
   terjadi, Shield Orb tidak bisa mati oleh tembakan langsung, skor naik sesuai rumus
   base × 2^pantulan, wave naik setelah wave bersih, lives berkurang saat tabrakan,
   game over menampilkan skor akhir. Bila hasil play-test gagal → perbaiki, bukan submit.
3. **Push vs pivot:** board buta + 0 entri saat buka + zona berbayar top 50 dari 200
   kontestan final — peluang realistis dengan satu build berkualitas dalam 24 jam;
   kuota 6/6 utuh. PUSH.

## Desain game (ringkas)

- Arena 960×640 (canvas 1280×800, HUD digambar di canvas yang sama), tema "reef" neon:
  latar navy gelap + bintang, karang di tepi arena, kapal pemain cyan "SPARK", musuh
  magenta/oranye/ungu. Semua sprite digambar prosedural di canvas (path) — art orisinal,
  tanpa aset gambar.
- HUD (satu layar, kriteria #1): SKOR besar di ATAS TENGAH (+ combo di bawahnya);
  LIVES sebagai ikon kapal di pojok KIRI ATAS; WAVE di pojok KANAN ATAS; bar power-up
  aktif + timer. Game over: panel tengah "GAME OVER" + FINAL SCORE besar + wave
  tercapai + kills + akurasi + best + "R / klik = main lagi (restart instan)".
- Musuh: DRIFTER (hp 1, melayang ke pemain, 10 pts), DARTER (hp 1, charge cepat
  bertelegraf, 20 pts), SPINNER (hp 2, gerak sinus, 30 pts, wave 2+), SHIELD ORB
  (hp 3, hanya peluru pantulan, 50 pts, wave 3+).
- Wave: wave N spawn 4+2N musuh; wave clear +250 bonus + banner; jeda 1,2 dtk.
- Power-up drop 12% per kill: SPREAD (3 arah, 12 dtk), RAPID (fire rate ×2, 10 dtk),
  SHIELD (tahan 1 hit). Ikon + timer bar terlihat.
- Feel: screen shake saat pemain kena, hit-stop 40 ms saat kill, partikel ledakan,
  popup skor melayang, muzzle flash, flash damage, SFX synth WebAudio (tembak, pantul
  nada naik per pantulan, ledakan, kena, wave-clear, game over) — tanpa file audio.
  Kontrol: WASD/panah gerak, mouse bidik, klik/spasi tembak, P pause, R restart, M mute.
- Restart instan (R / klik di game over), alasan kematian jelas (popup "HIT BY DARTER"
  + kilat merah + arah datang).

## Struktur source (kriteria juri #5 — satu file satu tugas, nama = fungsinya)

- `game/index.html` — canvas + memuat main.js (module)
- `game/src/config.js` — semua konstanta tuning (arena, kecepatan, skor, wave)
- `game/src/random.js` — RNG seed (mulberry32)
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — SFX synth WebAudio
- `game/src/arena.js` — dinding arena + matematika pantulan
- `game/src/bullets.js` — peluru pemain: gerak, pantul, damage/skor per pantulan
- `game/src/enemies.js` — 4 tipe musuh, spawn, AI, pola wave
- `game/src/player.js` — kapal: gerak, bidik, tembak, power-up
- `game/src/particles.js` — partikel ledakan + teks skor melayang
- `game/src/world.js` — state game, alur wave, skor, lives, tabrakan
- `game/src/render.js` — semua gambar canvas incl. HUD + layar title/pause/game-over
- `game/src/shots.js` — staging `?shot=` (autopilot memainkan aturan nyata maju,
  pola starter kit) untuk screenshot
- `game/src/main.js` — boot, loop fixed-step 1/60, state machine, `window.__game`
- `main.ts` (root, ditulis FRESH) — salin game/ + screenshots/ ke /output, tulis
  dossier.json via buildDossier dari vendor/makefun-game.ts (tidak diubah)
- `serve.ts` — server statis lokal untuk play-test (dev only, di luar game/)
- `LICENSE` — MIT; `shots.json` — daftar shot → query

## Screenshot (4, 1280×800 JPEG via CDP, render asli kode game)

1. `1-cover.jpg` — `?shot=cover&seed=7`: aksi wave 3, jejak peluru memantul, skor/lives/wave jelas.
2. `2-bounce-kill.jpg` — `?shot=bounce&seed=7`: kill pantulan ×4 + popup besar.
3. `3-powerup.jpg` — `?shot=powerup&seed=7`: SPREAD aktif + power-up di layar.
4. `4-gameover.jpg` — `?shot=end&seed=7`: game over + FINAL SCORE.

## Play-test (wajib, bukti nyata — counter bukan bukti)

Driver CDP (Node built-in WebSocket + chrome-headless-shell yang sudah terpasang):
serve game/ lokal → buka di headless Chrome 1280×800 → input NYATA via CDP
(keyboard/mouse) → baca `window.__game` berkala → assert: peluru tertembak > 0,
kill ≥ 1, skor naik sesuai rumus pantulan, Shield Orb kebal tembakan langsung,
wave naik setelah bersih, lives turun saat tabrakan, game over tampilkan skor akhir,
0 network request, 0 console error. Screenshot diambil dari sesi yang sama.
Determinisme main.ts: jalan 2× ke 2 dir, diff byte.

## Hasil play-test (2 Des ~03:20–03:35 WIB, driver CDP /tmp/rr-test/driver.mjs)

Driver: chrome-headless-shell + WebSocket CDP bawaan Node; input NYATA
(keyboard WASD/Enter/R + mouse aim/klik via Input.dispatch*); state dibaca
dari `window.__game`. Run ke-3 (final): exit 0, SEMUA fase lolos.
- A title: layar title naik, seed 7. B start: Enter → playing, wave 1.
- C main 40 dtk: 226 tembakan, 49 kill, skor 12.004, wave 5 tercapai,
  37 kill pantulan (76% kill) — mekanik inti TERBUKTI membayar, max 6
  pantulan pada satu kill.
- D Shield Orb: HP 3 TIDAK BERGERAK di bawah 1,5 dtk tembakan langsung
  (orb lalu mati oleh peluru pantulan — kedua sisi aturan terbukti sekaligus).
- E game over: skor akhir 15.568, wave 7, 62 kill, lives 3→0 dari tabrakan
  nyata. F restart: R → wave 1, skor 0, lives 3, instan.
- H network: 70 request, SEMUA localhost; 0 console error, 0 page exception.
- Screenshot (staging `?shot=`, autopilot memainkan aturan nyata maju):
  1-cover.jpg 53.578 B — wave 3, skor 564, "+480 x8 BOUNCE", 5× "BOUNCE ONLY!",
  Shield Orb "B?", power-up S + R, COMBO x1.3 (4). 2-bounce-kill.jpg 53.090 B —
  "+132 x4 BOUNCE". 3-powerup.jpg 63.036 B — kipas SPREAD + bar timer + R.
  4-gameover.jpg 48.853 B — FINAL SCORE 2416, WAVE 3 · KILLS 17 · ACCURACY 26% ·
  BOUNCE KILLS 6, BEST 9231. Semua 1280×800, ≤256 KiB. Title screen dicek
  terpisah (/tmp/rr-test/title.jpg): render benar.
- main.ts: jalan 2× ke 2 dir → diff byte-identik (deterministik).
  Dossier 350.934 byte (< 1,5 MiB), teks 57.004 byte (< 160 KiB, semua 14
  source utuh), 15 entri game/, 4 screenshot. package.json {"type":"module"}
  ditambahkan agar Node tak melempar warning reparse.
- Commit lokal: 38e627e78ee348503d96c2703c801de16e2bbad4 (branch main, tree bersih,
  1.967 baris kode game + main.ts). BELUM ada remote: `gh` tidak login di VM
  (no gh config/token) — pembuatan repo GitHub publik zeroxfive05 +
  push + set About/badges diserahkan ke koordinator.
- Defect yang diketahui: (1) popup skor yang spawn di dinding kiri bisa
  terpotong sedikit di tepi ("+480 x8 BOUNCE" di cover menyentuh tepi kiri —
  masih terbaca); (2) autopilot staging kadang membersihkan wave lebih cepat
  dari spawn sehingga frame bisa tertangkap di awal wave (cover run 2:
  ENEMIES 11 tapi baru 1 yang spawn) — diatasi run 3 dengan stop lebih awal.
  Tidak ada defect yang menghalangi submit.
- TIDAK ada submit/bundle/kit-check-submit di sesi ini (sesuai brief).

## Catatan repo

- `gh` TIDAK login di VM ini (no gh config, no token) — pembuatan repo GitHub publik
  zeroxfive05 + push diserahkan ke koordinator/parent (atau user). Build lokal + commit
  git lokal tetap dilakukan di sini; URL + SHA dilaporkan setelah push oleh koordinator.
- JANGAN submit, JANGAN bundle, JANGAN jalankan kit check untuk submit.
