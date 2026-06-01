# Deploy Speed Test Internet ke domain my.id.biz

## Yang dibutuhkan

- VPS Ubuntu 22.04/24.04 dengan Node.js 20+
- Domain/subdomain `my.id.biz` mengarah ke IP VPS
- Port 80 dan 443 terbuka

## 1. Setting DNS domain

Di panel DNS domain, buat record:

```text
Type: A
Name: @ atau my
Value: IP_VPS_KAMU
TTL: Auto
```

Jika ingin `www.my.id.biz` juga aktif:

```text
Type: CNAME
Name: www
Value: my.id.biz
TTL: Auto
```

Tunggu propagasi DNS.

## 2. Upload proyek ke VPS

```bash
scp speedtest-internet.zip root@IP_VPS_KAMU:/var/www/
ssh root@IP_VPS_KAMU
cd /var/www
unzip speedtest-internet.zip
cd speedtest-internet
```

## 3. Install Node.js dan jalankan aplikasi

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs unzip
npm install --omit=dev
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

Cek aplikasi:

```bash
curl http://127.0.0.1:3000/health
```

## 4A. Cara paling mudah: Caddy + SSL otomatis

```bash
apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
apt update
apt install -y caddy
cp Caddyfile /etc/caddy/Caddyfile
systemctl reload caddy
```

Buka:

```text
https://my.id.biz
```

## 4B. Alternatif: Nginx + Certbot

```bash
apt install -y nginx certbot python3-certbot-nginx
cp nginx-my.id.biz.conf /etc/nginx/sites-available/my.id.biz
ln -s /etc/nginx/sites-available/my.id.biz /etc/nginx/sites-enabled/my.id.biz
nginx -t
systemctl reload nginx
certbot --nginx -d my.id.biz -d www.my.id.biz
```

## 5. Update aplikasi setelah edit

```bash
cd /var/www/speedtest-internet
pm2 restart speedtest-internet
```

## Catatan domain

Saya tidak bisa membeli atau mengubah DNS domain dari sini. Domain `my.id.biz` harus kamu punya akses panel DNS-nya. Jika belum punya VPS atau IP server, beli/siapkan VPS dulu, lalu arahkan DNS ke IP VPS tersebut.
