# 🚀 Supabase Integration - Quick Start

## ✅ Current Status

Your Laravel Jeopardy app is **ready to connect** to Supabase!

**What's done:**
- ✅ Database migrations created
- ✅ Models and controllers set up
- ✅ API routes configured
- ✅ Setup scripts ready
- ✅ Publishable key saved: `sb_publishable_Ij5lASs40dfmYqaD74cZbQ_rf_8QnCl`

**What you need:**
- 🔐 Database password
- 🔑 Anon key

---

## 🎯 3-Step Setup

### Step 1: Get Credentials (3 minutes)

**Database Password:**
https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg/settings/database
- Click "Reset Database Password"
- Copy immediately (shown once!)

**Anon Key:**
https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg/settings/api
- Copy the "anon public" key (starts with `eyJ`)

---

### Step 2: Run Setup Script (2 minutes)

```powershell
.\setup-supabase.ps1
```

Paste credentials when prompted. That's it!

---

### Step 3: Start Server (10 seconds)

```powershell
php artisan serve
```

Visit: http://localhost:8000

**Done!** 🎉

---

## 📚 Documentation

| File | Use For |
|------|---------|
| **NEXT_STEPS.md** | What to do right now |
| **GET_CREDENTIALS.md** | How to find credentials |
| **GETTING_STARTED.md** | Detailed setup guide |
| **SUPABASE_SETUP.md** | Technical details |
| **DATABASE_FEATURES.md** | API documentation |

---

## 🛠️ Commands

```powershell
# Setup
.\setup-supabase.ps1

# Test connection
.\test-supabase.ps1

# Start server
php artisan serve

# Check migrations
php artisan migrate:status

# View routes
php artisan route:list
```

---

## 🌐 API Endpoints

```
GET    /api/games           - List all games
POST   /api/games           - Create new game
GET    /api/games/{id}      - Get game details
PUT    /api/games/{id}/state - Update game state
DELETE /api/games/{id}      - Delete game
```

---

## 🔍 Your Supabase Project

- **Project:** ubywwoscrzysxkvjtg
- **URL:** https://ubywwoscrzysxkvjtg.supabase.co
- **Region:** Europe West (Ireland)
- **Database:** PostgreSQL 15

**Dashboard:** https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg

---

## 📊 Database Tables

After migration, you'll have:
- `games` - Game boards and settings
- `game_states` - Live game progress
- `sessions` - User sessions
- `cache` - Application cache

---

## 🎮 Dual Mode Operation

**Browser Mode (Original):**
- No database needed
- Games in localStorage
- Works offline
- Zero setup

**Database Mode (New):**
- Persistent storage
- Multi-device access
- Game history
- API access

Both work simultaneously!

---

## 🆘 Troubleshooting

**Connection fails?**
```powershell
php artisan config:clear
.\test-supabase.ps1
```

**Setup script errors?**
Check `GETTING_STARTED.md` → Troubleshooting

**Need help?**
- Supabase Discord: https://discord.supabase.com
- Supabase Docs: https://supabase.com/docs

---

## 🎓 Next Steps After Setup

1. **Create a test game** via API
2. **View data** in Supabase Table Editor
3. **Integrate** with frontend JavaScript
4. **Add features:**
   - User authentication
   - Real-time updates
   - Game sharing
   - Analytics

---

## 📝 Configuration Summary

Your `.env` needs:

```env
DB_CONNECTION=pgsql
DB_HOST=aws-0-eu-west-1.pooler.supabase.com
DB_PORT=6543
DB_DATABASE=postgres
DB_USERNAME=postgres.ubywwoscrzysxkvjtg
DB_PASSWORD=YOUR_DB_PASSWORD
PGSQL_SSL_MODE=require

SUPABASE_URL=https://ubywwoscrzysxkvjtg.supabase.co
SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_PUBLISHABLE_KEY=sb_publishable_Ij5lASs40dfmYqaD74cZbQ_rf_8QnCl
```

---

## ✨ What You Get

✅ **Persistence** - Games survive browser clears
✅ **Multi-device** - Access from anywhere
✅ **History** - Keep all past games
✅ **API** - RESTful endpoints
✅ **Scalable** - PostgreSQL database
✅ **Secure** - SSL connections
✅ **Real-time ready** - Supabase Realtime available
✅ **Professional** - Production-ready setup

---

**Ready to get started? Run `.\setup-supabase.ps1` now!** 🚀

For step-by-step help, open `NEXT_STEPS.md`
