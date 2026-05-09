# Trivia Night — Setup & Deployment

## Project structure

```
trivia-night/
├── src/
│   ├── lib/
│   │   ├── supabase.js       ← Supabase client
│   │   ├── auth.jsx          ← Auth context (login/logout)
│   │   └── queries.js        ← All DB queries
│   ├── components/
│   │   ├── Nav.jsx
│   │   └── Toast.jsx
│   ├── pages/
│   │   ├── LoginPage.jsx     ← /login
│   │   ├── SetupPage.jsx     ← / (pick topics, start game)
│   │   ├── GamePage.jsx      ← /game (the board)
│   │   ├── ResultsPage.jsx   ← /results
│   │   └── admin/
│   │       ├── AdminLayout.jsx
│   │       ├── AdminQuestions.jsx ← browse, add, toggle active
│   │       ├── AdminImport.jsx    ← CSV upload
│   │       ├── AdminCategories.jsx
│   │       └── AdminSessions.jsx
│   ├── App.jsx               ← routes
│   ├── main.jsx
│   └── index.css
├── supabase/
│   └── migrations/
│       └── 001_initial.sql   ← run this once in Supabase
├── .env.example              ← copy to .env.local
├── vite.config.js
└── package.json
```

---

## Step 1 — Create your Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in (free account)
2. Click **New project** → give it a name like `trivia-night`
3. Choose a region close to you, set a database password (save it somewhere)
4. Wait ~2 minutes for the project to spin up

### Run the migration

1. In your Supabase project, go to **SQL Editor** → **New query**
2. Paste the entire contents of `supabase/migrations/001_initial.sql`
3. Click **Run**

This creates the `categories`, `questions`, and `sessions` tables, sets up Row Level Security, and seeds the 10 starter categories.

---

## Step 2 — Create your admin user

1. In Supabase, go to **Authentication** → **Users** → **Add user**
2. Enter your email and a strong password
3. This is the account you'll use to log in at `/login` and manage questions

---

## Step 3 — Get your API keys

1. In Supabase, go to **Settings** → **API**
2. Copy:
   - **Project URL** (looks like `https://xxxx.supabase.co`)
   - **anon / public** key (the long string under "Project API keys")

---

## Step 4 — Local development

```bash
# Install dependencies
npm install

# Copy env file and fill in your values
cp .env.example .env.local
# Edit .env.local:
#   VITE_SUPABASE_URL=https://your-project-id.supabase.co
#   VITE_SUPABASE_ANON_KEY=your-anon-key

# Start dev server
npm run dev
# → opens at http://localhost:5173
```

---

## Step 5 — Deploy to Netlify (free)

### Option A: Netlify UI (easiest)

1. Push your project to a GitHub repo
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import from Git**
3. Connect GitHub, select your repo
4. Build settings (Netlify usually auto-detects these):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
5. Under **Site configuration** → **Environment variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon key
6. Click **Deploy site**

### Option B: Netlify CLI

```bash
npm install -g netlify-cli
netlify login
netlify init
netlify env:set VITE_SUPABASE_URL https://your-project-id.supabase.co
netlify env:set VITE_SUPABASE_ANON_KEY your-anon-key
netlify deploy --build --prod
```

Add a `netlify.toml` at the root for SPA routing:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### Option C: Vercel

```bash
npm install -g vercel
vercel
# Follow prompts, then:
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel --prod
```

Add a `vercel.json` for SPA routing:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

## Importing questions

### Via the admin panel
1. Go to your deployed URL, click **Admin** in the nav
2. Sign in with the credentials you created in Step 2
3. Go to **Import CSV** → upload your file

### CSV format
```
category_id,question,answer,hint,fun_fact,difficulty
emo2000s,"What is Simple Plan sorry for not being?","Perfect","The word means flawless","Pierre wrote it about his father",1
```

See `trivia-question-generator-prompt.md` for the full prompt to generate questions with AI.

---

## Adding new categories

1. Go to **Admin** → **Categories** → fill in the form
2. Use the new `category_id` in your CSV imports
3. The category immediately appears on the game setup screen

---

## How the game works

- `/` — Setup screen: enter names, pick 5 categories, click Start
- Questions are fetched from Supabase at game start (shuffled, 5 per category)
- Game state is stored in `sessionStorage` — no account needed to play
- After each game, scores are written back to the `sessions` table
- `/admin` (auth required) — manage everything

---

## Security notes

- The Supabase **anon key** is public — this is expected and safe. Supabase Row Level Security (RLS) controls what it can do.
- Anyone can **read** active questions (needed for the game to work without login)
- Only authenticated users (your admin account) can **write** to any table
- Game sessions are public-insert (anyone can save a score), public-read (you can see history)
- The admin password lives only in Supabase Auth — never in your code or env files
