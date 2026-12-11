# Task 1: Thread & Tin — E-commerce Store

Features: product listings, product details, cart, checkout/order processing, register/login, order history.

## Setup
```bash
# 1. Server
cd server
cp .env.example .env     # add your MongoDB URI + a long random JWT_SECRET
npm install
npm run seed             # loads demo products
npm run dev              # http://localhost:5000

# 2. Client (new terminal)
cd client
npm install
npm run dev              # http://localhost:5173
```

## API
| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/register | – | Create account |
| POST | /api/auth/login | – | Log in, returns JWT |
| GET | /api/auth/me | ✔ | Current user |
| GET | /api/products?search=&category= | – | List products |
| GET | /api/products/:id | – | Product details |
| POST | /api/orders | ✔ | Place order (prices checked on server) |
| GET | /api/orders/mine | ✔ | My orders |
