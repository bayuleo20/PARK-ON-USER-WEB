# Park-On Web Pengguna

Web untuk pengendara: beli karcis parkir harian, lihat karcis, cek saldo, isi saldo, dan akun kendaraan
(QR plat, kartu, saldo). Next.js + TypeScript + Ant Design, memanggil backend
[PARK-ON-BACKEND](https://github.com/bayuleo20/PARK-ON-BACKEND) lewat route handler Next.js
(token di cookie httpOnly, tanpa CORS).

Aturan untuk engineer dan AI agent: [AGENTS.md](AGENTS.md).

## Halaman

| Halaman | Login | Endpoint backend |
|---|---|---|
| `/` beranda, daftar karcis yang dibeli di HP ini | Tidak | - |
| `/karcis/beli` beli karcis harian (lokasi, jenis, tanggal, plat) | Tidak | `GET /v1/public/locations`, `GET /v1/public/tickets/quote`, `POST /v1/public/tickets`, `GET /v1/public/payments/{id}` |
| `/karcis#<token>` karcis dan statusnya | Tidak | `POST /v1/public/tickets/view` |
| `/saldo` cek saldo (QR kendaraan; cadangan plat + 4 karakter akhir kartu) | Tidak | `POST /v1/public/balance` |
| `/isi-saldo` isi saldo (sama) | Tidak | `POST /v1/public/balance`, `POST /v1/public/topups`, `GET /v1/public/payments/{id}` |
| `/masuk` masuk atau daftar dengan OTP email | - | `POST /v1/user/otp/request`, `/otp/verify` |
| `/akun` tambah kendaraan, saldo, isi saldo, QR, undangan dan anggota, blokir kartu, nomor HP | Ya | `/v1/user/me`, `/v1/user/wallets/...`, `/v1/user/invitations/accept`, `POST /v1/user/topups` |

Pembayaran mengikuti backend `PARKON_ONLINE_PAYMENT_PROVIDER`: `dummy` (langsung lunas) atau `midtrans` (QRIS, masih sandbox).
Kode OTP mengikuti backend `PARKON_OTP_PROVIDER`: `dummy` (tampil di layar) atau `smtp` (email).

## Menjalankan

Butuh Node.js 20+ dan backend Park-On (OpenAPI 0.17.0 atau lebih baru).

```
cp .env.example .env.local   # isi PARKON_API_URL
npm install
npm run dev                  # http://localhost:3001
```

Backend perlu `PARKON_DATA_KEY` (login pengguna dan QR plat) dan sebaiknya
`PARKON_TICKET_WEB_URL=<alamat web ini>/karcis`, supaya QR karcis bisa dibuka dengan kamera HP.

Dev server kantor (WSL, Docker): dari root repo jalankan `./scripts/dev-server-up.sh`. Web pengguna jalan di port 8091
(web admin 8090, API 8080). Aman dijalankan ulang setelah `git pull`.

Docker: `docker build -t parkon-user-web .` lalu `docker run -p 3000:3000 -e PARKON_API_URL=... parkon-user-web`.
