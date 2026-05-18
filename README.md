# IndustrialMart Backend API

Node.js + Express + MongoDB REST API for the IndustrialMart e-commerce platform.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — set your MONGO_URI and JWT_SECRET

# 3. Seed the database (optional)
npm run seed

# 4. Start development server
npm run dev

# 5. Start production server
npm start
```

**Default admin credentials after seeding:**
| Email | Password | Role |
|---|---|---|
| admin@industrialmart.in | Admin@1234 | admin |
| manager@industrialmart.in | Manager@1234 | manager |

---

## Project Structure

```
src/
├── server.js                 # Express app entry point
├── config/
│   └── db.js                 # MongoDB connection
├── models/
│   ├── Product.js            # Product schema
│   ├── Category.js           # Category schema
│   └── User.js               # Admin user schema
├── controllers/
│   ├── authController.js     # Auth logic
│   ├── productController.js  # Product CRUD + search + filter
│   └── categoryController.js # Category CRUD
├── routes/
│   ├── auth.js               # /api/auth/*
│   ├── products.js           # /api/products/*
│   └── categories.js         # /api/categories/*
├── middleware/
│   ├── auth.js               # JWT protect + restrictTo
│   ├── upload.js             # Multer + Sharp image processing
│   ├── validate.js           # express-validator rules
│   └── errorHandler.js       # Global error handler + AppError
├── utils/
│   └── seeder.js             # DB seed / clear script
└── uploads/                  # Served at /uploads/*
    ├── products/
    ├── categories/
    └── datasheets/
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Server port |
| `NODE_ENV` | `development` | Environment |
| `MONGO_URI` | `mongodb://localhost:27017/industrial_mart` | MongoDB connection string |
| `JWT_SECRET` | — | Secret for signing JWTs (change in production!) |
| `JWT_EXPIRES_IN` | `7d` | JWT expiry |
| `JWT_COOKIE_EXPIRES` | `7` | Cookie expiry in days |
| `MAX_FILE_SIZE` | `5242880` | Max image upload size (bytes) |
| `RATE_LIMIT_MAX` | `100` | Max requests per window |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | CORS allowed origins (comma-separated) |

---

## API Reference

Base URL: `http://localhost:5000/api`

---

### Auth

#### Login
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@industrialmart.in",
  "password": "Admin@1234"
}
```
Response:
```json
{
  "success": true,
  "token": "eyJhbGci...",
  "data": { "user": { "name": "Admin User", "email": "...", "role": "admin" } }
}
```

#### Get current user
```
GET /api/auth/me
Authorization: Bearer <token>
```

#### Update password
```
PATCH /api/auth/update-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "Admin@1234",
  "newPassword": "NewSecurePass@5678"
}
```

#### Register new user (admin only)
```
POST /api/auth/register
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "name": "John Manager",
  "email": "john@industrialmart.in",
  "password": "Secure@1234",
  "role": "manager"
}
```

#### Logout
```
POST /api/auth/logout
```

---

### Products

#### Get all products (with filtering + pagination)
```
GET /api/products
GET /api/products?page=1&limit=20
GET /api/products?category=pressure-transmitters
GET /api/products?brand=Rosemount,Yokogawa
GET /api/products?minPrice=50000&maxPrice=200000
GET /api/products?inStock=true
GET /api/products?rating=4
GET /api/products?badge=bestseller
GET /api/products?isFeatured=true
GET /api/products?sort=price_asc
GET /api/products?sort=price_desc
GET /api/products?sort=rating
GET /api/products?sort=newest
```

Query parameters:
| Param | Type | Description |
|---|---|---|
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 20, max: 100) |
| `sort` | string | `price_asc`, `price_desc`, `rating`, `newest`, `oldest`, `name_asc`, `name_desc` |
| `category` | string | Category ObjectId or slug |
| `brand` | string | Brand name(s), comma-separated |
| `minPrice` | number | Minimum price filter |
| `maxPrice` | number | Maximum price filter |
| `inStock` | boolean | `true` or `false` |
| `rating` | number | Minimum rating (0–5) |
| `badge` | string | `bestseller`, `new`, `sale`, `limited` |
| `isFeatured` | boolean | Featured products only |
| `subcategory` | string | Subcategory name |
| `tags` | string | Tags, comma-separated |

#### Search products
```
GET /api/products/search?q=pressure+transmitter
GET /api/products/search?q=rosemount&limit=5
GET /api/products/search?q=HART&page=2
```

#### Get filter metadata (brands, price range, etc.)
```
GET /api/products/filters/meta
GET /api/products/filters/meta?category=<categoryId>
```

#### Get single product (by ID or slug)
```
GET /api/products/PT-3051-001
GET /api/products/rosemount-3051-pressure-transmitter
GET /api/products/64b8f1234abc567def890123
```

#### Create product (admin | manager)
```
POST /api/products
Authorization: Bearer <token>
Content-Type: multipart/form-data

Fields:
  name            (required) string
  productCode     (required) string
  brand           (required) string
  category        (required) MongoDB ObjectId
  price           (required) number
  originalPrice            number
  gstRate                  0|5|12|18|28
  shortDescription         string
  description              string
  features                 JSON array string
  applications             JSON array string
  specifications           JSON array string (see schema)
  subcategory              string
  tags                     JSON array string
  inStock                  boolean
  stockQuantity            number
  badge                    bestseller|new|sale|limited
  isFeatured               boolean
  images                   file(s) — up to 10 images
```

Example with curl:
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer <token>" \
  -F "name=Rosemount 3051 Pressure Transmitter" \
  -F "productCode=3051CD1A22A1" \
  -F "brand=Rosemount" \
  -F "category=64b8f1234abc567def890123" \
  -F "price=85000" \
  -F "originalPrice=94000" \
  -F 'features=["±0.04% accuracy","5-year stability","SIL 2/3 capable"]' \
  -F 'specifications=[{"key":"Accuracy","value":"±0.04% of span","group":"Performance"}]' \
  -F "images=@/path/to/product.jpg" \
  -F "images=@/path/to/product2.jpg"
```

#### Update product (admin | manager)
```
PATCH /api/products/:id
Authorization: Bearer <token>
Content-Type: multipart/form-data

(Same fields as create — all optional. New images are appended, not replaced.)
```

#### Delete product (admin only)
```
DELETE /api/products/:id
Authorization: Bearer <admin-token>
```

#### Upload datasheet PDF (admin | manager)
```
POST /api/products/:id/datasheet
Authorization: Bearer <token>
Content-Type: multipart/form-data

Fields:
  datasheet   file (PDF, max 20MB)
  label       string (optional, default: "Product Datasheet")
```

#### Delete a product image (admin | manager)
```
DELETE /api/products/:id/images/:imageId
Authorization: Bearer <token>
```

#### Set primary image (admin | manager)
```
PATCH /api/products/:id/images/:imageId/primary
Authorization: Bearer <token>
```

---

### Categories

#### Get all categories
```
GET /api/categories
GET /api/categories?includeCount=true
```

#### Get single category (by ID or slug)
```
GET /api/categories/pressure-transmitters
GET /api/categories/64b8f1234abc567def890123
```

#### Create category (admin | manager)
```
POST /api/categories
Authorization: Bearer <token>
Content-Type: multipart/form-data

Fields:
  name            (required) string
  description              string
  icon                     gauge|droplets|thermometer|layers|settings|beaker|zap|cpu|activity
  subcategories            JSON array or comma-separated string
  sortOrder                number
  isActive                 boolean
  image                    file (JPEG/PNG/WebP)
```

#### Update category (admin | manager)
```
PATCH /api/categories/:id
Authorization: Bearer <token>
Content-Type: multipart/form-data
(Same fields as create — all optional)
```

#### Delete category (admin only)
```
DELETE /api/categories/:id
Authorization: Bearer <admin-token>
```
Note: Will fail if any products are assigned to this category.

#### Reorder categories (admin | manager)
```
PATCH /api/categories/reorder
Authorization: Bearer <token>
Content-Type: application/json

{
  "order": [
    { "id": "64b8f1234abc567def890123", "sortOrder": 1 },
    { "id": "64b8f1234abc567def890124", "sortOrder": 2 }
  ]
}
```

---

## Image Upload Details

- **Accepted formats:** JPEG, PNG, WebP, GIF
- **Max file size:** 5 MB per image
- **Max images per product:** 10
- **Processing:** All images are automatically resized to max 800×800px and converted to WebP format for web optimization
- **Thumbnails:** 200×200px thumbnails are auto-generated for each image
- **Served at:** `http://localhost:5000/uploads/products/<filename>`

### Datasheet Upload
- **Accepted format:** PDF only
- **Max file size:** 20 MB
- **Served at:** `http://localhost:5000/uploads/datasheets/<filename>`

---

## MongoDB Schemas

### Product
```
name, slug, productCode, brand, model
category (ref: Category), subcategory, tags[]
price, originalPrice, currency, gstRate
shortDescription, description
features[], applications[]
specifications[]: { key, value, unit, group }
images[]: { url, filename, alt, isPrimary }
datasheets[]: { label, url, filename, fileSize }
inStock, stockQuantity, leadTimeDays, minOrderQty
rating, reviewCount
isActive, isFeatured, badge
metaTitle, metaDescription
createdBy (ref: User), updatedBy (ref: User)
createdAt, updatedAt
```

### Category
```
name, slug, description
image: { url, filename }
icon, subcategories[], isActive, sortOrder
metaTitle, metaDescription
createdAt, updatedAt
```

### User
```
name, email, password (hashed)
role: admin | manager | viewer
isActive, lastLogin
loginAttempts, lockUntil (brute-force protection)
passwordChangedAt, passwordResetToken, passwordResetExpires
createdAt, updatedAt
```

---

## Security Features

- **JWT Authentication** with httpOnly cookie + Bearer token support
- **Role-based access control**: admin > manager > viewer
- **Brute-force protection**: Account locked for 2h after 5 failed login attempts
- **Rate limiting**: 100 req/15min globally, 20 req/15min on auth endpoints
- **Helmet**: Secure HTTP headers
- **MongoDB sanitization**: Prevents NoSQL injection
- **Input validation**: express-validator on all mutation endpoints
- **CORS**: Configurable allowed origins

---

## Connecting to Next.js Frontend

Update `lib/data.ts` or create `lib/api.ts` in the Next.js project:

```typescript
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function fetchProducts(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/products?${qs}`);
  return res.json();
}

export async function fetchProduct(id: string) {
  const res = await fetch(`${API_BASE}/products/${id}`);
  return res.json();
}

export async function fetchCategories() {
  const res = await fetch(`${API_BASE}/categories`);
  return res.json();
}
```

Add to Next.js `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## Seeder Commands

```bash
# Seed database with sample data
npm run seed

# Clear all data
node src/utils/seeder.js --clear
```
#   s a - e n t e r p r i s e s - b a c k e n d  
 