# Wibble N Wobble — Website v1

Static landing page matching the Gemini mockup + your HTML template.

## Preview locally

```bash
cd /home/ubuntu/wibblenwobble-site
python3 -m http.server 8080
```

Open `http://localhost:8080` (or your server IP:8080).

## Deploy to wibblenwobble.com (free hosting)

Your domain uses **Squarespace DNS**. Easiest host: **Vercel** (free).

### Step 1 — Put the site on GitHub (optional but recommended)

1. Create a new repo on GitHub, e.g. `wibblenwobble-site`
2. Push this folder:

```bash
cd /home/ubuntu/wibblenwobble-site
git init
git add .
git commit -m "Wibble N Wobble website v1"
git remote add origin YOUR_GITHUB_REPO_URL
git push -u origin main
```

### Step 2 — Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) → sign up free
2. **Add New Project** → import your GitHub repo  
   (or drag-and-drop the folder without GitHub)
3. Framework: **Other** (static HTML)
4. Deploy — you get a URL like `wibblenwobble-site.vercel.app`

### Step 3 — Add your domain in Vercel

1. Vercel project → **Settings** → **Domains**
2. Add `wibblenwobble.com` and `www.wibblenwobble.com`
3. Vercel shows DNS records to add (usually):

| Type | Host | Value |
|------|------|--------|
| A | `@` | `76.76.21.21` |
| CNAME | `www` | `cname.vercel-dns.com` |

(Use the exact values Vercel shows — they can change.)

### Step 4 — Update DNS in Squarespace Domains

1. Log in at [domains.squarespace.com](https://domains.squarespace.com)
2. Open **wibblenwobble.com** → **DNS Settings**
3. Remove or replace old Squarespace **A** records pointing at their parking page
4. Add the **A** and **CNAME** records from Vercel
5. Save — wait 15 minutes to 48 hours

### Step 5 — Disconnect old Squarespace “Coming Soon” site

Your domain currently points to Squarespace’s placeholder. After DNS propagates, Vercel serves the new site instead. You do **not** need a paid Squarespace website plan if you use Vercel.

## Costs

| Item | Cost |
|------|------|
| Domain renewal | ~£10–15/year (already paid) |
| Vercel hosting | **£0** on free tier |
| SSL (HTTPS) | **Free** via Vercel |

## Checkout (Tech-Tee + Apple Pay)

See **[CHECKOUT.md](CHECKOUT.md)** for Stripe setup, Apple Pay domain verification, and Vercel environment variables.

## Next versions

- Real product photos
- Stripe / Shopify checkout
- Instagram embed on Media section
- Email signup for “notify me”
