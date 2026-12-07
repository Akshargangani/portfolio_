# Contact Form — Web3Forms Setup

## 1. Get your access key

1. Open [https://web3forms.com](https://web3forms.com)
2. Enter the email where you want messages (e.g. your Gmail)
3. Verify your email (one-time)
4. Copy your **Access Key**

## 2. Configure `.env.local`

Edit `.env.local` in the project root (same folder as `package.json`) and add:

```env
VITE_WEB3FORMS_ACCESS_KEY=your-real-web3forms-access-key
VITE_CONTACT_EMAIL=your.email@gmail.com
```

## 3. Restart dev server

```bash
npm run dev
```

Vite only loads `.env.local` after a restart.

## 4. Test

1. Open `/contact` (or the Contact section on `/`)
2. Fill name, email, message (min 10 characters)
3. Click **Send message**
4. You should see a green toast: **Message sent!**
5. Check your inbox (and spam)

## How it works

The form submits directly from the browser to Web3Forms (`https://api.web3forms.com/submit`) so it works on both `npm run dev` and static deployments (Vercel, Netlify, Cloudflare Pages) with no backend server required.

## Production (Vercel)

Add the same variables in **Vercel Project Settings → Environment Variables**:

- `VITE_WEB3FORMS_ACCESS_KEY`
- `VITE_CONTACT_EMAIL`

Then redeploy so Vite bundles them into the client build.

## Troubleshooting

| Error | Fix |
|-------|-----|
| "Web3Forms key required" | Add real `VITE_WEB3FORMS_ACCESS_KEY` in `.env.local` and restart `npm run dev` |
| Still not working | Ensure `.env.local` is in the project root (same level as `package.json`) |
| Web3Forms error | Confirm your email is verified at web3forms.com |
