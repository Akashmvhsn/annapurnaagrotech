# Annapoorneshwari Agro Tech – MERN Catalogue Website

A public website where customers browse agricultural equipment without logging in, plus an admin panel at `/login` for managing content.

## Setup

```bash
npm run install:all          # installs server + client dependencies
```

Edit `server/.env`:

| Key | Meaning |
|---|---|
| `MONGODB_URI` | Your MongoDB connection string |
| `JWT_SECRET` | Long random string (already generated) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First admin, created automatically when the database has no admin |

Optional: `npm run seed` adds sample categories and products.

## Run (development)

```bash
npm run dev:server   # API on http://localhost:5000
npm run dev:client   # website on http://localhost:5173 (proxies /api to the server)
```

## Run (production)

```bash
npm run build        # builds client/dist
npm start            # Express serves the API and the website on PORT
```

Uploaded images are stored inside MongoDB (`images` collection, max 5 MB each) and served from `GET /api/images/:id`, so nothing is saved on the server's disk and a database backup includes every image. If you have old images in `server/uploads/` from an earlier version, run `npm run migrate:images` once to copy them into the database.

## Features

**Public (no login):** home page with banners, search, and New Arrivals / Trending / Offers tabs · categories · product listing with filters and sort · product page with gallery, specs, EMI calculator, share, WhatsApp and call buttons · enquiry cart for requesting quotes (no payment) · favourites and recently viewed (saved on the device) · contact, service booking, rental and "suggest a product" forms · floating WhatsApp button.

**Admin (`/login`):** dashboard stats · add/edit products (name, description, price, MRP/discount, main image and gallery uploads, category, brand, specs, stock status, rental price, flags) · soft delete with a Trash tab and restore (products, categories, enquiries) · hide/show and feature toggles · categories manager · enquiry inbox with status, notes, call/WhatsApp links and CSV export · business settings, home banners, announcement bar · change password.

## API summary

Public: `GET /api/products`, `GET /api/products/:slug`, `GET /api/categories`, `GET /api/settings`, `POST /api/enquiries`.
Admin (Bearer token): `POST /api/auth/login`, product/category CRUD (`DELETE` = soft delete, `PATCH /:id/restore`), `/api/products/admin/list?status=active|hidden|deleted`, `/api/enquiries`, `/api/stats`, `/api/upload`, `PUT /api/settings`.
