# Panduan untuk AI agent dan engineer

Berlaku untuk semua AI coding agent dan anggota tim.
Bahasa dokumentasi, komentar kode, dan teks UI: Indonesia. Nama identifier kode: Inggris.

## Konteks

- Web pengguna (pengendara) Park-On: beli karcis harian, lihat karcis, cek saldo, isi saldo (voucher),
  dan akun kendaraan lewat login OTP (QR plat, kartu, saldo).
- Rancangan dan keputusan produk: repo knowledge `bayuleo20/PARK-ON`,
  `knowledge/70-project-claude/brief-web-dan-app-pengguna.md`. Backend: `bayuleo20/PARK-ON-BACKEND`.
- Hanya buat layar untuk data yang endpoint-nya sudah ada di backend. Jangan membuat layar dengan data palsu.
- Repo ini publik. Jangan menulis alamat server internal, kredensial, atau data pengguna di repo.

## Aturan produk (Bayu, 2026-12-21)

- Saldo (voucher) melekat ke **kendaraan + pemakainya** (akun atau kartu), bukan ke plat saja (Bayu, 2026-12-22).
  Satu plat bisa punya beberapa saldo terpisah. Berlaku lintas tenant dan daerah.
- Satu saldo boleh punya sampai 3 kartu RFID aktif dan dipakai bersama lewat undangan. Setiap anggota punya QR sendiri.
- Akun: masuk dengan email + OTP, nomor HP hanya dicatat. Pengguna menambah kendaraan sendiri dan parkir pakai QR, yang
  bisa disimpan, dicetak, diganti, dan dimatikan. Kartu yang hilang diblokir dari akun oleh pemilik saldo.
- Karcis sekali beli **tidak punya saldo dan tidak bisa diisi**. QR karcis hanya menunjukkan status karcis.
- Kartu baru hanya dari petugas atau merchant. Menghubungkan kartu ke akun hanya di app (butuh NFC).
- Pembayaran online (isi saldo, karcis) lewat QRIS Midtrans, masih **sandbox**; OTP lewat email (atau **dummy**, mengikuti backend). Teks "Uji coba" di
  form pembayaran dihapus saat Midtrans production dipasang.
- Berhasil atau tidaknya pembayaran hanya dari server (`QrisPayment` memantau `GET /v1/public/payments/{id}`). Jangan
  menulis "berhasil" sebelum `paid`. Setelah lunas, permintaan awal dikirim ulang untuk mengambil karcis atau saldo.
- Pembelian karcis yang belum dibayar disimpan di `localStorage` (`src/lib/ticketOrder.ts`) sampai karcisnya tersimpan,
  karena pembeli pindah ke aplikasi e-wallet dan halaman bisa dimuat ulang.

## Stack

- Next.js 15 (App Router) + TypeScript strict, Ant Design 5 (locale `id_ID`), TanStack Query. Sama dengan web admin.
- Tampilan untuk HP dulu (lebar maks 480 px).
- Client API: `openapi-fetch` dengan tipe dari `api/openapi.yaml`. **Jangan menulis tipe request/response API dengan tangan.**

## Kontrak API

- `api/openapi.yaml` adalah salinan dari repo backend. Perbarui dengan `npm run api:sync` (dari `../PARK-ON-BACKEND`)
  atau `npm run api:sync -- --github [ref]`, lalu commit `api/openapi.yaml` dan `src/api/schema.d.ts` bersama.
  CI gagal jika keduanya tidak sinkron.
- Endpoint belum ada di spec → ubah spec di repo backend dulu.
- Error API: `{"code","message","request_id"}`. Tampilkan `message`; pakai `code` untuk logika. Jangan mencocokkan teks `message`.

## Proxy dan sesi (BFF)

- Browser **tidak pernah** memegang token. Semua panggilan API lewat `/api/backend/<path backend>`
  (`src/app/api/backend/[...path]/route.ts`). Backend tidak perlu CORS.
- Path yang boleh lewat ada di `src/lib/server/routes.ts`: `public` (tanpa login, cookie tidak diteruskan) dan
  `user` (token pengguna ditempel dari cookie). Tambahkan path baru di sana beserta test-nya.
- Login: `POST /v1/user/otp/request` lewat proxy, lalu `POST /api/auth/verify` yang menyimpan token di cookie httpOnly
  `pu_access` dan `pu_refresh`. Keluar: `POST /api/auth/logout`. Refresh hanya di `src/lib/server/session.ts`
  (diserialkan per token karena refresh token sekali pakai).
- Respons 401 `session_expired` → client mengarahkan ke `/masuk?next=...`. Middleware hanya menjaga `/akun`.
- Proxy meneruskan `x-forwarded-for`. Agar batas laju backend berlaku per pengguna, alamat server web ini harus ada di
  `PARKON_TRUSTED_PROXIES` backend.
- Kode di `src/lib/server/` hanya untuk server (`import "server-only"`).

## Aturan UI

- Uang: rupiah integer (`rupiah()` di `src/lib/format.ts`), jangan float. Nominal isi saldo 10.000 sampai 2.000.000.
- Kunci idempoten (`ticket_id`, `client_txn_id`) dibuat sekali per isi form dan dipakai ulang saat tombol ditekan lagi,
  supaya jaringan putus tidak membuat karcis atau isi saldo ganda.
- Karcis: token di bagian `#` alamat `/karcis#<token>`, jangan dipindah ke path atau query. Isi QR backend bisa token saja
  atau `PARKON_TICKET_WEB_URL#token` (`ticketToken()`). Set `PARKON_TICKET_WEB_URL` backend ke `<domain web ini>/karcis`.
- Karcis yang dibeli disimpan di `localStorage` HP itu (`src/lib/tickets.ts`), supaya bisa dibuka lagi tanpa login.
- Cek/isi saldo tanpa login: scan atau unggah QR kendaraan (`QrReader`, dibaca di HP). Plat + 4 karakter terakhir UID kartu
  hanya cadangan dan terlipat. Backend menjawab 404 yang sama untuk semua sebab. Kamera langsung hanya jalan di HTTPS;
  di HTTP tombol Scan QR membuka aplikasi kamera.
- Warna, font, dan logo: `BRAND` dan `themeFor()` di `src/lib/theme.ts`, dengan pasangan variabel CSS di `globals.css`.
  Teks di atas oranye memakai `ink`. Mode gelap mengikuti pengaturan HP; cek setiap layar di terang dan gelap.
- Tampilan sama dengan app pengguna (Bayu, 2026-12-24). Semua yang berurusan dengan parkir (karcis, QR kendaraan, saldo, beli
  karcis) memakai gambar parkir `ParkingScene` dan `Ticket`.
- QRIS hanya untuk membayar: `QrisCard` (standar nasional ASPI, tanpa gambar parkir atau logo Park-On), dan tombol yang
  berujung membayar memakai logo `QrisMark`. Ikon QR biasa hanya untuk QR parkir. Tulis "QR karcis" atau "QR kendaraan",
  jangan "QR" saja.
- Gambar unduhan dibuat di `src/lib/cardImage.ts` dan harus sama bentuknya dengan kartu di layar. Tombolnya `ImageActions`
  (Unduh dan Bagikan berdampingan). Bagikan hanya tampil di HTTPS.
- Komponen Ant Design dipakai di komponen client (`"use client"`); `Typography.Title` dkk. tidak jalan di server component.
- Path URL dalam bahasa Indonesia: `/karcis/beli`, `/karcis`, `/saldo`, `/isi-saldo`, `/masuk`, `/gabung`, `/akun`, `/bantuan`.

## Aturan UI untuk semua kalangan (Bayu, 2026-12-21)

Pengguna web ini siapa saja: wisatawan, warga lokal, orang tua, HP murah, layar silau, sinyal lemah di lokasi parkir.

- Huruf minimal 16 px, catatan minimal 14 px (`Note`, `SMALL_TEXT`). Tombol dan isian minimal 48 px. Jangan `fontSize: 12`.
- Satu pertanyaan per layar untuk alur panjang (beli karcis). Pilihan berupa tombol besar, bukan dropdown atau kalender kecil.
- Plat selalu dikonfirmasi dengan tampilan seperti plat asli (`PlateView`) sebelum bayar, karena karcis tidak bisa diubah.
- Halaman karcis menggambar QR langsung dari alamat tanpa menunggu server. Status diperbarui saat server menjawab.
- Aksi yang jarang dan berisiko (ganti/matikan QR, blokir kartu, keluar dari saldo) disimpan di bagian "Kelola", bukan di tampilan utama.
- Anggota saldo bersama (Bayu, 2026-12-24), sama dengan app: diatur dari kartu kendaraan. Undangan berupa kode atau tautan
  `/gabung#<kode>` (kode setelah `#`, jangan di query), jangan dibuat QR supaya tidak tertukar dengan QR kendaraan dan QRIS.
  `/gabung` publik: kode dulu, lalu masuk, lalu bergabung otomatis, lalu diarahkan membuat QR kendaraan sendiri.
- Bahasa awam dan sapaan "Anda". Hindari istilah teknis. Tulis "keluar", bukan "checkout"; peringatannya memakai
  `CheckoutNotice` dan hanya tampil di layar QR.
  "QR plat" ditulis "QR kendaraan" (nama di API tetap QR plat).
- QR di lokasi parkir bisa mengarah ke `/karcis/beli?lokasi=<location_id>` supaya lokasi terisi otomatis.
- Nomor WhatsApp CS dari env `NEXT_PUBLIC_PARKON_CS_WHATSAPP`, tidak ditulis di repo.

## Perintah

```
npm run dev         # http://localhost:3001, butuh PARKON_API_URL di .env.local
npm run typecheck
npm run lint
npm test
npm run build
```
