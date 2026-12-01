# Shubh Kankotri — Wedding Invitation SaaS Platform

Custom digital Gujarati & Indian wedding invitation platform (`oursite.com/abc-couple`) built with **Next.js (App Router)**, **Supabase (Auth, Postgres, Storage Buckets)**, and **Razorpay**.

## Key Features
- **Storefront (`/`)**: Live template gallery with admin-controlled per-template pricing (`₹`).
- **Couple Login (`/login`)**: Email/password and Magic Link authentication via Supabase Auth.
- **Invitation Builder (`/create`)**:
  - Real-time URL slug availability check (`/api/slug-check`)
  - Photo uploads into Supabase Storage (`couple-photos` bucket)
  - Bilingual Gujarati & English fields + Mangalik event builder
  - Live draft preview & **Razorpay** checkout (`/api/razorpay/order` & `/api/razorpay/verify`)
- **Dynamic Couple Site (`/[slug]`)**: Published immediately after payment, automatically expires **7 days after the wedding date** (configurable in `/admin`).
- **Couple Dashboard (`/dashboard`)**: View status, expiry date, and live link.
- **Admin Panel (`/admin`)**:
  - Set **price per template** & toggle template active status
  - View/extend **invitations & expiry dates**
  - View **registered users**
  - Configure **platform settings & user storage buckets** (`couple-photos`, `couple-audio`, max photos, max MB, expiry days)

## Setup
1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
2. Copy `.env.example` to `.env.local` and fill in your Supabase, Razorpay, and `ADMIN_EMAILS` keys.
3. Run locally:
   ```bash
   npm install
   npm run dev
   ```
4. Deploy to Vercel and add the same environment variables in Vercel Project Settings.
