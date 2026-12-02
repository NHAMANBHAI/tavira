# tavira

Multi-tenant Grocery SaaS Platform (INR `₹` + GST) with **NFC/QR Customer Storefront, Unified POS, MySQL 8.0 ERP, Picker & Delivery Rider OTP Workflow, and 8 Role-Separated Portals**.

## 1. Environment Setup (`.env`)

Copy `.env.example` to `.env` locally (never commit `.env` to Git):

```bash
cp .env.example .env
```

Required environment variables:

```env
DATABASE_URL="mysql://root:root@localhost:3306/tavira_grocery"
JWT_SECRET="replace-with-a-strong-random-32-char-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## 2. Local Development Commands

```powershell
# 1. Install dependencies (auto-runs prisma generate via postinstall)
npm install

# 2. Apply MySQL migrations locally
npm run db:deploy

# 3. Seed demo users, stores, products & NFC tags
npm run db:seed

# 4. Start development server
npm run dev
```

Open `http://localhost:3000`.

### Demo Accounts (Password: `password123`)
- **Super Admin:** `9000000001` → `/super-admin/dashboard`
- **Platform Admin:** `9000000002` → `/admin/dashboard`
- **Store Owner (FreshMart):** `9100000001` → `/owner/dashboard`
- **Store Owner (DailyNeeds):** `9200000001` → `/owner/dashboard`
- **Store Manager:** `9100000002` → `/manager/dashboard`
- **POS Cashier:** `9100000003` → `/cashier/billing`
- **Order Picker:** `9100000004` → `/picker/queue`
- **Delivery Rider:** `9100000005` → `/rider/deliveries`
- **Customer NFC/QR Links:** `/t/FRSH-MAG-01`, `/t/FRSH-DAIRY-02`, `/t/DLY-CTR-01`

---

## 3. Live Production Deployment Commands

1. Provision a live **MySQL 8.0** database and set `DATABASE_URL`, `JWT_SECRET`, and `NEXT_PUBLIC_APP_URL` in your hosting environment.
2. Run migrations and build:

```bash
npm ci
npx prisma migrate deploy
npm run db:seed   # optional: only for initial starter plans/admin
npm run build
npm run start
```
