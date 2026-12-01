# TOP LINE — Premium Store & Management

## Contents
- `index.html`, `style.css`, `app.js`: storefront and admin interface.
- `config.js`: Supabase project URL and public anon/publishable key.
- `supabase_setup.sql`: database tables, roles, Row Level Security policies and image bucket setup.

## Important
The site is currently a frontend starter. Without Supabase configuration it displays sample products only. Sign-in, shared products, orders and admin operations require the Supabase setup below. Do not use this with real customer data until you complete the setup and test access rules.

## Setup
1. Create a Supabase project at https://supabase.com.
2. In Project Settings > API, copy the Project URL and the publishable (or legacy anon public) key.
3. Edit `config.js` and paste both values. Never put a `service_role` or secret key in this public website.
4. In Supabase > SQL Editor, run all of `supabase_setup.sql`.
5. In Authentication settings, configure your site's URL and allowed redirect URLs to your GitHub Pages URL, e.g. `https://YOUR-USERNAME.github.io/topline-pos/`.
6. Create your own account through the website.
7. In SQL Editor, promote your account to admin by running the commented UPDATE statement at the bottom of `supabase_setup.sql`, replacing the email with yours.
8. Publish all files to the root of your GitHub repository. Commit `config.js` only if it contains the public anon/publishable key; never commit private service-role keys.
9. Open the GitHub Pages URL and sign in.

## Current MVP notes
- Public storefront reads active products.
- Cart is held in browser memory until checkout.
- Customers must create an account and sign in to place orders.
- Staff/admin can view and update order status.
- Admin can add, edit and hide products.
- This starter does not yet implement payment gateway, automatic stock deduction, customer address/phone fields, image file uploader UI, advanced staff invitation flow, or full POS invoicing. Those should be added and tested before production use.
- For staff access, an admin must assign role `staff` to the staff member's profile from Supabase after they sign up.
