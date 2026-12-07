# 🍩 DonatKu — Backend API

REST API untuk aplikasi pemesanan donat **DonatKu** (UMKM). Dibangun dengan **Node.js + Express 5**, database **MySQL**, autentikasi **JWT**, dan upload gambar produk ke **Cloudinary**.

> Pasangan dari aplikasi mobile/web Flutter di repo **Project_Frontend_AAS** (lihat `README_Frontend.md`).

---

## Daftar Isi

1. [Fitur](#1-fitur)
2. [Tech Stack & Dependency (npm)](#2-tech-stack--dependency-npm)
3. [Struktur Folder](#3-struktur-folder)
4. [Prasyarat](#4-prasyarat)
5. [Instalasi & Menjalankan](#5-instalasi--menjalankan)
6. [Environment Variable](#6-environment-variable)
7. [Skema Database](#7-skema-database)
8. [Ringkasan Endpoint](#8-ringkasan-endpoint)
9. [Detail Endpoint](#9-detail-endpoint)
10. [Format Response & Error](#10-format-response--error)
11. [Autentikasi & Hak Akses](#11-autentikasi--hak-akses)
12. [Upload Gambar](#12-upload-gambar)
13. [Alur Pesanan](#13-alur-pesanan)
14. [Contoh Pemakaian (cURL)](#14-contoh-pemakaian-curl)
15. [Catatan Penting & Masalah yang Ditemukan](#15-catatan-penting--masalah-yang-ditemukan)

---

## 1. Fitur

- Register & login (password di-hash dengan bcrypt, token JWT).
- Dua role: **customer** dan **admin**.
- CRUD **kategori** (admin).
- CRUD **produk** + upload gambar ke Cloudinary (admin).
- Customer membuat **pesanan** (multi-produk, COD / Transfer).
- Stok berkurang otomatis saat pesanan dibuat, memakai **transaksi database** (aman dari stok minus / rebutan stok).
- Admin melihat semua pesanan, mengubah status (`Menunggu → Diproses → Selesai`), dan menghapus pesanan.
- Customer hanya melihat pesanannya sendiri.
- Waktu di database disimpan sebagai **UTC**; aplikasi Flutter yang mengubah ke WIB.
- Kolom `orders.completed_at` dibuat otomatis saat server start jika belum ada.

---

## 2. Tech Stack & Dependency (npm)

| Package | Versi | Fungsi |
|---|---|---|
| `express` | ^5.3.0 | Web framework |
| `mysql2` | ^3.24.6 | Driver MySQL (pool + promise) |
| `jsonwebtoken` | ^9.0.3 | Membuat & verifikasi JWT |
| `bcryptjs` | ^3.0.3 | Hash password |
| `multer` | ^2.5.0 | Menerima upload file (`multipart/form-data`) |
| `cloudinary` | ^2.11.0 | Menyimpan gambar produk di cloud |
| `cors` | ^2.8.6 | Mengizinkan akses dari aplikasi Flutter |
| `dotenv` | ^18.0.10 | Membaca file `.env` |
| `pg` | ^8.23.1 | ⚠️ Terpasang tapi **tidak dipakai** (kode memakai MySQL) |
| `zod` | ^4.6.7 | ⚠️ Terpasang tapi **belum dipakai** |

**Dev dependency:** `nodemon`, `typescript`, `ts-node`, `@types/express`, `@types/jsonwebtoken`, `@types/node`
(TypeScript hanya ada di konfigurasi `tsconfig.json`; seluruh kode masih **JavaScript ES Module** — `"type": "module"`).

### NPM Scripts

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan server dengan **nodemon** (auto-restart) → `nodemon src/server.js` |
| `npm test` | Belum ada test (placeholder) |

> Tidak ada script `start` untuk production. Untuk production jalankan `node src/server.js` (atau tambahkan `"start": "node src/server.js"` di `package.json`).

---

## 3. Struktur Folder

```
Project_Backend AAS/
├── .env                     # Konfigurasi rahasia (JANGAN di-commit / dibagikan)
├── .env.example             # Template konfigurasi
├── .gitignore               # node_modules, .env, .env.local
├── package.json
├── tsconfig.json
└── src/
    ├── server.js            # Entry point: middleware, routing, listen, siapkanDatabase()
    ├── config/
    │   └── database.js      # Pool koneksi MySQL (SSL, timezone UTC)
    ├── cloudinary/
    │   ├── cloudinary.js        # Konfigurasi Cloudinary
    │   └── uploadToCloudinary.js# Upload buffer → folder "donatku"
    ├── middleware/
    │   ├── authMiddleware.js    # verifyToken & isAdmin
    │   ├── uploadMinddleware.js # Multer (memory, max 2 MB, JPG/PNG/WEBP)
    │   └── erorHandler.js       # Global error handler
    ├── routes/
    │   ├── authRoutes.js        # /api/auth
    │   ├── categoriRoutes.js    # /api/categories
    │   ├── ProductRoutes.js     # /api/products
    │   └── orderRoutes.js       # /api/orders
    └── controllers/
        ├── authControllers.js
        ├── categoryController.js
        ├── productControllers.js
        └── orderControllers.js
```

---

## 4. Prasyarat

- **Node.js** v18 atau lebih baru (disarankan LTS terbaru) + **npm**
- **MySQL** 8.x (lokal, atau cloud seperti Aiven — kode memakai SSL)
- Akun **Cloudinary** (gratis) untuk upload gambar

---

## 5. Instalasi & Menjalankan

```bash
# 1. Masuk ke folder backend
cd "Project_Backend AAS"

# 2. Install dependency
npm install

# 3. Buat file .env dari template, lalu isi nilainya
cp .env.example .env        # Windows: copy .env.example .env

# 4. Siapkan database (lihat bagian 7), buat tabel-tabelnya

# 5. Jalankan mode development
npm run dev
```

Jika berhasil, terminal menampilkan:

```
Server berjalan di http://localhost:5000
```

Cek di browser / Postman: `GET http://localhost:5000/` →

```json
{ "success": true, "message": "API DonatKu berjalan" }
```

> ⚠️ **Port:** Aplikasi Flutter memakai port **5000**. Isi `PORT=5000` di `.env` (di `.env.example` tertulis `3000` — samakan dengan yang dipakai frontend). Jika `PORT` kosong, server memakai default `5000`.

---

## 6. Environment Variable

Salin `.env.example` menjadi `.env`, lalu isi:

| Variable | Wajib | Contoh | Keterangan |
|---|---|---|---|
| `PORT` | Tidak | `5000` | Port server (default 5000) |
| `DB_HOST` | Ya | `localhost` / host Aiven | Alamat MySQL |
| `DB_PORT` | Ya | `3306` | Port MySQL |
| `DB_USER` | Ya | `root` | User MySQL |
| `DB_PASSWORD` | Ya | `••••••` | Password MySQL |
| `DB_NAME` | Ya | `donatku` | Nama database |
| `JWT_SECRET` | Ya | string acak panjang | Kunci penandatangan token |
| `JWT_EXPIRES_IN` | Tidak | `30d` | ⚠️ Saat ini **tidak dipakai** — masa berlaku token di-hardcode **1 hari** di `authControllers.js` |
| `CLOUDINARY_CLOUD_NAME` | Ya | `my-cloud` | Dari dashboard Cloudinary |
| `CLOUDINARY_API_KEY` | Ya | `1234567890` | Dari dashboard Cloudinary |
| `CLOUDINARY_API_SECRET` | Ya | `••••••` | Dari dashboard Cloudinary |

**Membuat `JWT_SECRET`:**

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

> 🔒 **SSL database:** `database.js` memakai `ssl: { rejectUnauthorized: false }` (dibuat untuk Aiven). Jika memakai MySQL lokal tanpa SSL, hapus/ubah baris tersebut.

---

## 7. Skema Database

> ℹ️ File SQL **tidak disertakan** di project. Skema di bawah ini **direkonstruksi dari query di kode** (nama tabel/kolom pasti, tipe data adalah perkiraan). Sesuaikan jika database aslimu berbeda.

```sql
CREATE DATABASE IF NOT EXISTS donatku;
USE donatku;

CREATE TABLE users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,                 -- hash bcrypt
  role        ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
  id_category INT AUTO_INCREMENT PRIMARY KEY,        -- dipakai di JOIN produk
  name        VARCHAR(100) NOT NULL,
  description TEXT NULL
);

CREATE TABLE products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  id_category INT NOT NULL,
  created_by  INT NOT NULL,                          -- id admin pembuat
  name        VARCHAR(150) NOT NULL,
  description TEXT NULL,
  price       DECIMAL(12,2) NOT NULL,
  stock       INT NOT NULL DEFAULT 0,
  image_url   VARCHAR(500) NULL,                     -- secure_url Cloudinary
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_category) REFERENCES categories(id_category),
  FOREIGN KEY (created_by)  REFERENCES users(id)
);

CREATE TABLE orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  customer_name  VARCHAR(100) NOT NULL,
  phone          VARCHAR(30)  NOT NULL,
  address        TEXT NOT NULL,
  note           TEXT NULL,
  payment_method ENUM('COD','TRANSFER') NOT NULL,
  total_price    DECIMAL(12,2) NOT NULL,
  status         ENUM('Menunggu','Diproses','Selesai') NOT NULL DEFAULT 'Menunggu',
  completed_at   DATETIME NULL,                      -- dibuat otomatis oleh server bila belum ada
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE order_details (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT NOT NULL,
  product_id  INT NOT NULL,
  quantity    INT NOT NULL,
  subtotal    DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

**Membuat akun admin** (register selalu membuat `customer`, jadi admin diangkat manual):

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@contoh.com';
```

**Relasi:**

```
users 1───* orders 1───* order_details *───1 products *───1 categories
users 1───* products (created_by)
```

---

## 8. Ringkasan Endpoint

**Base URL:** `http://localhost:5000/api`

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| GET | `/` (di luar `/api`) | Publik | Cek server hidup |
| POST | `/auth/register` | Publik | Daftar akun customer |
| POST | `/auth/login` | Publik | Login, dapat token |
| GET | `/categories` | Publik | Daftar kategori |
| POST | `/categories` | 🔐 Admin | Tambah kategori |
| PUT | `/categories/:id` | 🔐 Admin | Ubah kategori |
| DELETE | `/categories/:id` | 🔐 Admin | Hapus kategori |
| GET | `/products` | Publik | Daftar produk |
| GET | `/products/:id` | Publik | Detail produk |
| POST | `/products` | 🔐 Admin | Tambah produk (+ gambar) |
| PUT | `/products/:id` | 🔐 Admin | Ubah produk (+ gambar opsional) |
| DELETE | `/products/:id` | 🔐 Admin | Hapus produk |
| POST | `/orders` | 🔐 Login | Buat pesanan |
| GET | `/orders` | 🔐 Login | Lihat pesanan (admin: semua, customer: miliknya) |
| PATCH | `/orders/:id/status` | 🔐 Admin | Ubah status pesanan |
| DELETE | `/orders/:id` | 🔐 Admin | Hapus pesanan |

Keterangan: 🔐 = wajib header `Authorization: Bearer <token>`.

---

## 9. Detail Endpoint

### 9.1 Auth

#### `POST /api/auth/register`

**Body (JSON):**

| Field | Tipe | Wajib | Aturan |
|---|---|---|---|
| `name` | string | Ya | – |
| `email` | string | Ya | Harus unik |
| `password` | string | Ya | Minimal 6 karakter |

**Request:**
```json
{ "name": "Budi", "email": "budi@mail.com", "password": "rahasia123" }
```

**201 Created:**
```json
{
  "success": true,
  "message": "Register berhasil",
  "data": { "id": 7, "name": "Budi", "email": "budi@mail.com" }
}
```

**Error:** `400` data kurang / password < 6 • `409` email sudah digunakan • `500` server error.

---

#### `POST /api/auth/login`

**Body (JSON):** `email`, `password` (keduanya wajib)

**200 OK:**
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": 7, "name": "Budi", "email": "budi@mail.com", "role": "customer" }
  }
}
```

Token berisi payload `{ id, role }` dan berlaku **1 hari**.

**Error:** `400` field kosong • `401` "Email atau password salah" • `500`.

---

### 9.2 Kategori

#### `GET /api/categories` — publik

**200 OK:**
```json
{
  "success": true,
  "data": [
    { "id_category": 1, "name": "Donat Klasik", "description": "Donat original" }
  ]
}
```
(`SELECT * FROM categories`, jadi nama kolom mengikuti tabel.)

#### `POST /api/categories` — admin

Body: `name` (wajib), `description` (opsional).

**201:**
```json
{ "success": true, "message": "Kategori berhasil ditambahkan",
  "data": { "id": 3, "name": "Donat Premium", "description": "Topping spesial" } }
```
Error: `400` nama kosong.

#### `PUT /api/categories/:id` — admin

Body: `name` (wajib), `description`. **200:** `"Kategori berhasil diubah"`. Error: `400`, `404 Kategori tidak ditemukan`.

#### `DELETE /api/categories/:id` — admin

**200:** `"Kategori berhasil dihapus"`. Error: `404`.
> Jika kategori masih dipakai produk (foreign key), MySQL menolak dan server membalas `500`.

> ⚠️ Lihat [catatan #1](#15-catatan-penting--masalah-yang-ditemukan): `PUT`/`DELETE` kategori memakai kolom `id`, sedangkan tabel memakai `id_category`.

---

### 9.3 Produk

#### `GET /api/products` — publik

Diurutkan dari produk terbaru. Menyertakan `category_name`.

**200 OK:**
```json
{
  "success": true,
  "data": [
    {
      "id": 12,
      "id_category": 1,
      "created_by": 1,
      "name": "Donat Coklat",
      "description": "Topping meses",
      "price": "8000.00",
      "stock": 25,
      "image_url": "https://res.cloudinary.com/.../donatku/abc.jpg",
      "category_name": "Donat Klasik"
    }
  ]
}
```

> Catatan: memakai `JOIN` (inner join), jadi produk **tanpa kategori valid tidak akan muncul**.

#### `GET /api/products/:id` — publik

**200:** `data` berisi satu objek produk (struktur sama di atas). Error: `404 Produk tidak ditemukan`.

#### `POST /api/products` — admin (`multipart/form-data`)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id_category` | number | Ya | Harus ada di tabel kategori |
| `name` | string | Ya | – |
| `description` | string | Tidak | – |
| `price` | number | Ya | – |
| `stock` | number | Ya | – |
| `image` | file | **Ya** | JPG/PNG/WEBP, maks 2 MB |

**201:**
```json
{
  "success": true,
  "message": "Produk berhasil ditambahkan",
  "data": {
    "id": 13, "id_category": "1", "name": "Donat Keju", "description": null,
    "price": "9000", "stock": "30",
    "image_url": "https://res.cloudinary.com/.../donatku/xyz.jpg"
  }
}
```
Error: `400` data kurang / kategori tidak ditemukan / gambar tidak diupload / format file salah / ukuran > 2 MB • `500` gagal upload Cloudinary atau gagal simpan.

#### `PUT /api/products/:id` — admin (`multipart/form-data`)

Field sama seperti POST, tetapi **`image` opsional** — jika tidak dikirim, gambar lama dipertahankan.

**200:** `{ "success": true, "message": "Produk berhasil diubah" }`
Error: `404` produk tidak ada • `400` data kurang / kategori tidak valid • `500`.

#### `DELETE /api/products/:id` — admin

**200:** `"Produk berhasil dihapus"`. Error: `404`.
> Produk yang sudah pernah dipesan (ada di `order_details`) tidak bisa dihapus karena foreign key → balasan `500 Gagal menghapus produk`.

---

### 9.4 Pesanan

#### `POST /api/orders` — login (customer/admin)

**Body (JSON):**

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `items` | array | Ya | Minimal 1 item |
| `items[].product_id` | number | Ya | ID produk |
| `items[].quantity` | number | Ya | > 0 |
| `customer_name` | string | Ya | Nama penerima |
| `phone` | string | Ya | No. HP |
| `address` | string | Ya | Alamat pengiriman |
| `note` | string | Tidak | Catatan |
| `payment_method` | string | Ya | `"COD"` atau `"TRANSFER"` |

**Request:**
```json
{
  "items": [
    { "product_id": 12, "quantity": 2 },
    { "product_id": 13, "quantity": 1 }
  ],
  "customer_name": "Budi",
  "phone": "081234567890",
  "address": "Jl. Mawar No. 5, Bekasi",
  "note": "Jangan pedas",
  "payment_method": "COD"
}
```

**201 Created:**
```json
{
  "success": true,
  "message": "Pesanan berhasil dibuat",
  "data": {
    "id": 41,
    "total_price": 25000,
    "payment_method": "COD",
    "items": [
      { "product_id": 12, "quantity": 2, "subtotal": 16000 },
      { "product_id": 13, "quantity": 1, "subtotal": 9000 }
    ]
  }
}
```

**Error:** `400` items kosong / `product_id`/`quantity` tidak valid / stok tidak cukup / metode pembayaran tidak valid / data customer kurang • `404` produk tidak ditemukan • `401` tanpa token.

**Yang terjadi di server:**
1. Validasi tiap item, cek stok, hitung total dari **harga di database** (harga dari client diabaikan → aman).
2. Dalam **satu transaksi**: insert `orders` → kurangi stok (`UPDATE ... WHERE stock >= qty`) → insert `order_details`.
3. Jika stok ternyata habis di tengah jalan → **rollback** semua, balas `400 Stok produk tidak mencukupi`.

#### `GET /api/orders` — login

- **Admin** → semua pesanan.
- **Customer** → hanya pesanan miliknya.
- Urut dari terbaru (`id DESC`). Tiap pesanan berisi array `items`.

**200 OK:**
```json
{
  "success": true,
  "data": [
    {
      "id": 41,
      "user_id": 7,
      "customer_name": "Budi",
      "phone": "081234567890",
      "address": "Jl. Mawar No. 5, Bekasi",
      "note": "Jangan pedas",
      "payment_method": "COD",
      "total_price": "25000.00",
      "status": "Menunggu",
      "completed_at": null,
      "created_at": "2026-12-07T03:15:00.000Z",
      "items": [
        {
          "product_name": "Donat Coklat",
          "image_url": "https://res.cloudinary.com/.../abc.jpg",
          "quantity": 2,
          "subtotal": "16000.00"
        }
      ]
    }
  ]
}
```
Waktu dalam **UTC** (akhiran `Z`).

#### `PATCH /api/orders/:id/status` — admin

**Body:** `{ "status": "Diproses" }` — nilai yang diterima: `Menunggu`, `Diproses`, `Selesai` (case-sensitive).

- Status `Selesai` → `completed_at = NOW()`.
- Status lain → `completed_at = NULL`.

**200:** `{ "success": true, "message": "Status pesanan berhasil diubah" }`
Error: `400 Status pesanan tidak valid` • `404 Pesanan tidak ditemukan`.

#### `DELETE /api/orders/:id` — admin

**200:** `"Pesanan berhasil dihapus"`. Error: `404`.
> ⚠️ Menghapus pesanan **tidak mengembalikan stok**.

---

## 10. Format Response & Error

Semua response berbentuk JSON dengan field `success`:

```json
{ "success": true,  "message": "…", "data": { } }
{ "success": false, "message": "Penjelasan error" }
```

| Kode | Arti |
|---|---|
| 200 | Berhasil |
| 201 | Data berhasil dibuat |
| 400 | Input tidak valid / data kurang |
| 401 | Token tidak ada / tidak valid / kedaluwarsa, atau login salah |
| 403 | Bukan admin (`Hanya admin yang boleh melakukan tindakan ini`) |
| 404 | Data / endpoint tidak ditemukan (`Endpoint tidak ditemukan` untuk route tak dikenal) |
| 409 | Konflik, mis. email sudah dipakai |
| 500 | Kesalahan server (`Terjadi kesalahan pada server`) |

> Endpoint produk (create/update/delete) saat 500 juga mengirim field `error` berisi pesan teknis. Sebaiknya dihapus di production.

---

## 11. Autentikasi & Hak Akses

1. Login → dapat `token`.
2. Kirim di setiap request yang butuh login:
   ```
   Authorization: Bearer <token>
   ```
3. `verifyToken` memverifikasi token dan menyimpan `{ id, role }` ke `req.user`.
4. `isAdmin` mengecek `req.user.role === "admin"`, kalau bukan → `403`.

Urutan middleware pada route admin produk: `verifyToken → isAdmin → upload.single("image") → controller`.

---

## 12. Upload Gambar

- Field form bernama **`image`**.
- Disimpan sementara di memori (`multer.memoryStorage`), lalu di-stream ke Cloudinary folder **`donatku`**.
- Batas: **2 MB**; tipe: `image/jpeg`, `image/png`, `image/webp`.
- URL hasil upload (`secure_url`, HTTPS) disimpan di `products.image_url`.
- Gambar lama di Cloudinary **tidak dihapus** saat produk diedit/dihapus.

---

## 13. Alur Pesanan

```
Customer checkout
      │  POST /api/orders
      ▼
 [Menunggu] ──(admin) PATCH status──► [Diproses] ──(admin) PATCH status──► [Selesai]
                                                                          (completed_at terisi)
```

Stok berkurang **saat pesanan dibuat** (bukan saat selesai).

---

## 14. Contoh Pemakaian (cURL)

```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@contoh.com","password":"rahasia123"}'

# Lihat produk
curl http://localhost:5000/api/products

# Tambah produk (admin)
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer <TOKEN>" \
  -F "id_category=1" -F "name=Donat Coklat" -F "description=Meses" \
  -F "price=8000" -F "stock=25" -F "image=@/path/donat.jpg"

# Buat pesanan
curl -X POST http://localhost:5000/api/orders \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"items":[{"product_id":12,"quantity":2}],"customer_name":"Budi","phone":"0812345678","address":"Jl. Mawar 5","payment_method":"COD"}'

# Ubah status (admin)
curl -X PATCH http://localhost:5000/api/orders/41/status \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"status":"Diproses"}'
```

---

## 15. Catatan Penting & Masalah yang Ditemukan

Hasil pembacaan kode — sebaiknya diperbaiki:

1. 🔴 **File `.env` ikut ter-zip** dan berisi kredensial asli (database, JWT secret, Cloudinary). Jangan upload ke GitHub / bagikan. Jika sudah terlanjur terkirim, **ganti password database, `JWT_SECRET`, dan API secret Cloudinary**.
2. 🟠 **Inkonsistensi kolom kategori.** `getProducts`/`createProduct` memakai `categories.id_category`, tetapi `updateCategory` & `deleteCategory` memakai `WHERE id = ?`. Jika primary key tabel adalah `id_category`, PUT/DELETE kategori akan error. Ganti ke `WHERE id_category = ?`. Response `createCategory` juga mengembalikan key `id`, bukan `id_category`.
3. 🟠 **`JWT_EXPIRES_IN` tidak dipakai.** Token di-hardcode `1d`. Ganti `expiresIn: "1d"` menjadi `process.env.JWT_EXPIRES_IN || "1d"`.
4. 🟡 **Dependency tidak terpakai:** `pg`, `zod`, dan setup TypeScript. Error handler juga memakai kode error PostgreSQL (`23503`, `23505`) padahal database MySQL (kode MySQL: `ER_DUP_ENTRY`, `ER_ROW_IS_REFERENCED_2`). Pesan error "ERROR REGISTER" di handler juga salah label.
5. 🟡 **Hapus pesanan tidak mengembalikan stok** dan **hapus produk yang sudah dipesan gagal** (foreign key).
6. 🟡 **`GET /orders` untuk admin:** `SELECT orders.*, users.name AS customer_name` menimpa `orders.customer_name` dengan nama akun user. Nama penerima pesanan bisa tidak sama dengan yang diisi saat checkout.
7. 🟡 **Validasi `price`/`stock`** hanya cek "tidak kosong" — nilai negatif atau bukan angka belum ditolak (stok `"0"` tetap lolos karena dikirim sebagai string via multipart).
8. 🟡 **Tidak ada rate limiting / helmet.** `cors()` terbuka untuk semua origin. Batasi untuk production.
9. 🟡 **Console log berlebihan** di `createProduct` (`BODY`, `FILE`, `USER`) — hapus untuk production.
10. ℹ️ Tidak ada endpoint profil / ubah password / lupa password, dan tidak ada pagination di daftar produk & pesanan.
11. ℹ️ Nama file mengandung typo (`uploadMinddleware.js`, `erorHandler.js`, `categoriRoutes.js`); fungsi tetap normal, hanya perlu hati-hati saat import.