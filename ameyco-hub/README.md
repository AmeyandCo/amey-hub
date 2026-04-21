# Amey&Co — The Feed

Your daily intelligence hub. Briefings, client ideas, live AI news,
design trends, and studio inspiration — all in one feed, tagged by client.

---

## Why this can't be uploaded via Netlify Drop

Netlify Drop accepts only pre-built static sites (plain HTML/CSS/JS).
This app is built in Next.js and has backend functions (for keeping
your API key secret and running live web search) that need to be
**built** by Netlify's servers before they can run.

The fix is simple: use Netlify's "Import from Git" option instead of
drag-and-drop. Same Netlify account, same simplicity, it just builds
the app for you automatically. Full walkthrough below.

---

## Deploying in 15 minutes (no terminal, no code)

You need:
- Your Anthropic API key (10 minutes to get, ~£10 of credit)
- A free GitHub account (2 minutes if you don't have one)
- Your existing Netlify account

### Step 1 · Get your Anthropic API key

1. Go to https://console.anthropic.com and sign up with your email.
2. Click **Settings → Billing** in the sidebar.
3. Add £10 of credit using a card. This will last you months — most
   daily use runs £3–8/month.
4. Click **API keys** in the sidebar → **Create key**. Name it
   "Amey&Co Hub".
5. **Copy the key immediately** — it starts with `sk-ant-api03-`.
   You cannot see it again after closing the page. Paste it into
   Notes for later.

### Step 2 · Put the code on GitHub

1. Go to https://github.com and sign up (or log in). Free.
2. Click the **+** icon top-right → **New repository**.
3. Name it `amey-hub`. Leave everything else default. Tick
   **Public** (Netlify's free tier prefers public repos). Click
   **Create repository**.
4. On the empty repository page, find the line that says *"Get started
   by..."* and click **"uploading an existing file"**.
5. On your computer, unzip `ameyco-hub.zip`. You'll see a folder
   called `ameyco-hub`. Open it.
6. Select **all the files and folders inside** (not the parent folder
   itself — you want `app/`, `lib/`, `package.json`, etc.). On Mac,
   Cmd+A to select all. On Windows, Ctrl+A.
7. Drag them all into GitHub's upload box on the page. Wait for them
   to upload (a few seconds).
8. Scroll down, leave the commit message as-is, click **Commit changes**.

Your code is now on GitHub.

### Step 3 · Connect Netlify to your GitHub repo

1. Log into Netlify.
2. Click **Add new site → Import an existing project**.
3. Choose **Deploy with GitHub**.
4. If it asks for permissions, authorise Netlify. You can give it
   access to just this one repo if you prefer.
5. Pick your `amey-hub` repository from the list.
6. Netlify will auto-detect it's a Next.js app. The build settings
   should show:
   - Build command: `npm run build`
   - Publish directory: `.next`
7. **Before clicking Deploy**, scroll down to "Add environment
   variables" (or "Advanced" section, depending on the version).
   - Key: `ANTHROPIC_API_KEY`
   - Value: paste your Anthropic key (starts with `sk-ant-`)
8. Click **Deploy site**. Wait 2–3 minutes for the first build.

If you forget step 7, no problem — you can add it afterwards at
**Site configuration → Environment variables**, then trigger a
redeploy.

### Step 4 · You're live

When Netlify shows "Published" or "Site is live", click the URL.
It'll be something like `https://sparkling-llama-12345.netlify.app`.

Click "Generate Briefing" to test. First load takes 30–60 seconds as
it does live web research.

### Step 5 · Customising the URL (optional, 2 minutes)

1. In Netlify: **Site configuration → Site information → Change
   site name**.
2. Type something you like, e.g. `amey-hub`.
3. Your URL becomes `https://amey-hub.netlify.app`.

### Using your own domain (optional, ~£10/year)

For something like `hub.amey.co`:
1. Buy a domain from Namecheap, Cloudflare, Squarespace, wherever.
2. In Netlify: **Domain management → Add a domain**. Follow the
   instructions — Netlify will show you records to add at your domain
   registrar. Wait an hour, done.

---

## If something goes wrong

**Build fails on Netlify**
Click the failing deploy in Netlify to see the log. Most common cause
is a missing environment variable — make sure `ANTHROPIC_API_KEY` is
set, then retry.

**"Briefing failed" or similar when using the site**
Your API key is either missing or invalid. Check **Site configuration
→ Environment variables** in Netlify. The value should start with
`sk-ant-api03-`. After fixing, trigger a redeploy from the Deploys tab.

**First request takes forever**
Netlify's serverless functions "cold start" after inactivity.
Subsequent requests are fast. This is normal.

**Content looks dated or generic**
Live web search is doing its best, but if results feel off, hit
"Refresh" on the briefing or re-run news/trends/inspiration.

---

## Your data

Your feed, clients, sources, and saved ideas are stored in your
browser's localStorage. That means:

- They persist between sessions on the same device and browser.
- They are local to each device — phone and laptop will have
  separate lists.
- They survive page reloads and closing the tab.
- They would be lost if you clear your browser data.

For true multi-device sync, we'd add a database (Supabase or Neon,
both have free tiers). That's a v2 enhancement — ask me when you're
ready.

---

## Running costs

- **Hosting on Netlify**: £0/month (well within free tier)
- **Anthropic API usage**: £3–£8/month for daily use

The briefing uses Opus (smarter, slightly more expensive). To reduce
costs, open `app/api/briefing/route.js` and change the model from
`claude-opus-4-6` to `claude-sonnet-4-20250514` — costs drop about 5x.

---

## What's included in v1

- Daily briefing (headline, calendar, one big idea, trend, quick wins)
- Unified feed with client tagging across Ideas, News, Trends,
  Inspiration
- Client manager (add/edit unlimited clients with brand colours,
  context, lens)
- Sources manager (studios and publications)
- "Pitch This" — turn any feed item into a ready-to-send client email
- Filtering by client and by type
- Star, archive, delete items
- Live web search for news, trends, and inspiration
- Opus for the briefing, Sonnet for bulk generation

## What could come next (v2 ideas)

- Database-backed storage for multi-device sync
- Morning email digest delivered to inbox at 7am
- Moodboard capture from pasted image URLs
- Awards-season calendar view for Netflix work
- Team/collaborator access with shared feeds

Ask me when you're ready to add any of these.

---

Built with Next.js 14, Tailwind CSS, and the Anthropic SDK.
