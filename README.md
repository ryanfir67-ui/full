# Speed Test Internet

Website speed test internet lengkap untuk mengukur:

- Ping
- Jitter
- Download speed
- Upload speed
- Grafik kecepatan realtime
- Riwayat hasil test di browser

## Cara Menjalankan di Laptop/PC

1. Install Node.js dari https://nodejs.org
2. Buka folder proyek ini di terminal
3. Jalankan:

```bash
npm install
npm start
```

4. Buka browser:

```text
http://localhost:3000
```

## Struktur File

```text
speedtest-internet/
├── server.js
├── package.json
├── README.md
└── public/
    ├── index.html
    ├── style.css
    └── app.js
```

## Deploy ke VPS

```bash
npm install
npm start
```

Agar tetap berjalan, gunakan PM2:

```bash
npm install -g pm2
pm2 start server.js --name speedtest-internet
pm2 save
```

## Catatan Penting

Upload test membutuhkan backend/server. Karena itu proyek ini memakai Node.js Express.
Kalau hanya dibuka langsung sebagai file HTML tanpa server, fitur upload/download internal tidak akan berjalan.

Untuk hasil paling akurat, deploy di server/VPS yang koneksinya stabil dan bandwidth tinggi.
