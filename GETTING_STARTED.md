# Getting Started with Supabase Integration

## 🎯 What You Need

Before starting, gather these from your Supabase dashboard (https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg):

### 1. Database Password
**Where to find:**
- Click "⚙️ Project Settings" in the left sidebar
- Click "Database"
- Scroll to "Database Password"
- If you forgot it, click "Reset Database Password"

**What it looks like:** A long random string

---

### 2. Anon Key (API Key)
**Where to find:**
- Click "⚙️ Project Settings" in the left sidebar  
- Click "API"
- Find "Project API keys"
- Copy the `anon` `public` key

**What it looks like:** Starts with `eyJ...` (a JWT token)

---

## 🚀 Setup Options

### Option A: Automated Setup (Recommended)

**Step 1:** Open PowerShell in the project folder

**Step 2:** Run the setup script:
```powershell
.\setup-supabase.ps1
```

**Step 3:** When prompted, paste:
- Your database password
- Your anon key

**Step 4:** Wait for the script to complete (installs dependencies and migrates database)

**Done!** Run `php artisan serve` to start the application.

---

### Option B: Manual Setup

**Step 1:** Create `.env` file
```powershell
Copy-Item .env.example .env
```

**Step 2:** Edit `.env` file and update these lines:
```env
DB_CONNECTION=pgsql
DB_HOST=aws-0-eu-west-1.pooler.supabase.com
DB_PORT=6543
DB_DATABASE=postgres
DB_USERNAME=postgres.ubywwoscrzysxkvjtg
DB_PASSWORD=paste_your_password_here
DB_SCHEMA=public
PGSQL_SSL_MODE=require

SUPABASE_URL=https://ubywwoscrzysxkvjtg.supabase.co
SUPABASE_ANON_KEY=paste_your_anon_key_here
```

**Step 3:** Install dependencies
```powershell
composer install
```

**Step 4:** Generate application key
```powershell
php artisan key:generate
```

**Step 5:** Run database migrations
```powershell
php artisan migrate
```

**Step 6:** Start the server
```powershell
php artisan serve
```

**Done!** Visit http://localhost:8000

---

## ✅ Verify Setup

**Run the test script:**
```powershell
.\test-supabase.ps1
```

**Or manually test:**
```powershell
# Check database connection
php artisan tinker
```
Then type:
```php
DB::connection()->getPdo();
```
If you see a PDO object, you're connected! Type `exit` to quit.

**Check migrations:**
```powershell
php artisan migrate:status
```
You should see a list of migrations with "Ran" status.

---

## 🌐 View Your Data in Supabase

**Step 1:** Go to your Supabase dashboard

**Step 2:** Click "🗂️ Table Editor" in the left sidebar

**Step 3:** You should see these tables:
- `games` - Your game boards
- `game_states` - Live game progress  
- `sessions` - User sessions
- `cache` - Cached data
- `migrations` - Migration history

**Step 4:** Try creating a test game through the API (see below)

**Step 5:** Refresh the Table Editor and you'll see the data!

---

## 🧪 Test the API

**Create a test game using curl:**
```powershell
curl -X POST http://localhost:8000/api/games `
  -H "Content-Type: application/json" `
  -d '{\"title\":\"Test Game\",\"board_data\":{\"categories\":[],\"questions\":[]},\"settings\":{\"timer\":30}}'
```

**Or using PowerShell:**
```powershell
$body = @{
    title = "Test Game"
    board_data = @{
        categories = @()
        questions = @()
    }
    settings = @{
        timer = 30
    }
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8000/api/games" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"
```

**List all games:**
```powershell
curl http://localhost:8000/api/games
```

---

## 🎮 Using the Application

The application now has **two modes**:

### Mode 1: Browser-Only (Original)
- No database connection needed
- Games saved in browser localStorage
- Works offline
- No persistence across devices

**How to use:** Just open http://localhost:8000 and play!

### Mode 2: Database-Backed (New)
- Games saved to Supabase
- Access from any device
- Game history preserved
- Share games with others

**How to use:** Use the API endpoints to save/load games (documentation in DATABASE_FEATURES.md)

---

## 🔧 Troubleshooting

### "Connection refused" error
**Problem:** Can't connect to Supabase

**Solutions:**
1. Check `.env` file has correct credentials
2. Verify using port `6543` (not `5432`)
3. Ensure `PGSQL_SSL_MODE=require` is set
4. Check your Supabase project is active (not paused)

---

### "Could not find driver" error  
**Problem:** PostgreSQL driver not installed

**Solution:** Install PHP PostgreSQL extension:
```powershell
# Check current PHP version
php -v

# If using XAMPP, edit php.ini and uncomment:
# extension=pdo_pgsql
# extension=pgsql

# Restart Apache/PHP
```

---

### Migrations fail
**Problem:** Can't create tables

**Solutions:**
1. Test connection first:
   ```powershell
   php artisan tinker
   DB::connection()->getPdo();
   ```
2. Clear configuration cache:
   ```powershell
   php artisan config:clear
   ```
3. Try again:
   ```powershell
   php artisan migrate
   ```

---

### Wrong password error
**Problem:** "authentication failed for user"

**Solution:** Reset your database password in Supabase:
1. Go to Project Settings > Database
2. Click "Reset Database Password"
3. Copy the new password
4. Update `.env` file
5. Try connecting again

---

## 📝 Configuration Reference

### Essential .env Variables

```env
# Database Connection
DB_CONNECTION=pgsql                                    # Use PostgreSQL
DB_HOST=aws-0-eu-west-1.pooler.supabase.com          # Supabase pooler
DB_PORT=6543                                           # Pooler port (not 5432!)
DB_DATABASE=postgres                                   # Database name
DB_USERNAME=postgres.ubywwoscrzysxkvjtg               # Your project username
DB_PASSWORD=your_password                              # Your password
PGSQL_SSL_MODE=require                                # Required for Supabase

# Supabase API (optional)
SUPABASE_URL=https://ubywwoscrzysxkvjtg.supabase.co  # Your project URL
SUPABASE_ANON_KEY=your_anon_key                       # Public API key

# Session & Cache (use database for persistence)
SESSION_DRIVER=database                                # Store sessions in DB
CACHE_STORE=database                                   # Store cache in DB
```

---

## 🎓 Next Steps

1. **Read the docs:**
   - `DATABASE_FEATURES.md` - API documentation
   - `SUPABASE_SETUP.md` - Detailed setup guide

2. **Try the features:**
   - Create games via API
   - View data in Supabase dashboard
   - Update game states in real-time

3. **Enhance the app:**
   - Add user authentication
   - Implement real-time multiplayer
   - Create game templates
   - Add game sharing

4. **Deploy to production:**
   - Use Render, Heroku, or Laravel Forge
   - Set up SSL certificates
   - Configure environment variables
   - Enable Supabase production settings

---

## 📞 Get Help

- **Supabase Docs:** https://supabase.com/docs
- **Supabase Discord:** https://discord.supabase.com
- **Laravel Docs:** https://laravel.com/docs
- **This project's docs:** See README.md, SUPABASE_SETUP.md, DATABASE_FEATURES.md

---

**Happy coding! 🎉**
