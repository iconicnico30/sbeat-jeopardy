# Supabase Credentials Template

Fill in this template with your actual Supabase credentials, then use it to update your `.env` file.

## 📍 Where to Find These

**Supabase Dashboard:** https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg

---

## 🔐 Database Credentials

### Database Password
**Location:** Project Settings → Database → Database Password

```
[ Paste your database password here ]
```

> **Note:** If you don't have this, you can reset it in the Supabase dashboard.

---

## 🔑 API Keys

### Anon Key (Public)
**Location:** Project Settings → API → Project API keys → `anon` `public`

```
[ Paste your anon key here - starts with eyJ... ]
```

### Service Role Key (Optional - for admin operations)
**Location:** Same place as anon key → `service_role` `secret`

```
[ Paste service role key here - keep this secret! ]
```

> ⚠️ **Warning:** Service role key bypasses Row Level Security. Keep it secure!

---

## 📝 Complete .env Configuration

Copy this into your `.env` file:

```env
APP_NAME="Jeopardy"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_URL=http://localhost:8000

APP_LOCALE=en
APP_FALLBACK_LOCALE=en

# Supabase Database Configuration
DB_CONNECTION=pgsql
DB_HOST=aws-0-eu-west-1.pooler.supabase.com
DB_PORT=6543
DB_DATABASE=postgres
DB_USERNAME=postgres.ubywwoscrzysxkvjtg
DB_PASSWORD=PASTE_YOUR_DATABASE_PASSWORD_HERE
DB_SCHEMA=public
PGSQL_SSL_MODE=require

# Supabase API Keys
SUPABASE_URL=https://ubywwoscrzysxkvjtg.supabase.co
SUPABASE_ANON_KEY=PASTE_YOUR_ANON_KEY_HERE
SUPABASE_SERVICE_KEY=PASTE_YOUR_SERVICE_KEY_HERE

# Session and Cache
SESSION_DRIVER=database
SESSION_LIFETIME=120
CACHE_STORE=database
QUEUE_CONNECTION=sync

# Logging
LOG_CHANNEL=stderr
LOG_LEVEL=debug
```

---

## ✅ Verification Checklist

After filling in credentials:

- [ ] Database password pasted (no quotes needed)
- [ ] Anon key pasted (starts with `eyJ`)
- [ ] Service key pasted (optional)
- [ ] No extra spaces or line breaks
- [ ] DB_PORT is `6543` (not 5432)
- [ ] DB_USERNAME includes project ID: `postgres.ubywwoscrzysxkvjtg`
- [ ] PGSQL_SSL_MODE is `require`

---

## 🧪 Test Your Credentials

**Method 1: Use the setup script**
```powershell
.\setup-supabase.ps1
```

**Method 2: Manual test**
```powershell
# Save your .env file first, then:
php artisan config:clear
php artisan tinker --execute="echo DB::connection()->getPdo() ? 'Connected!' : 'Failed';"
```

If you see "Connected!" - you're good to go! ✅

---

## 🔄 Reset Credentials (if needed)

### Reset Database Password:
1. Go to: https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg/settings/database
2. Scroll to "Database Password"
3. Click "Reset Database Password"
4. Copy the new password immediately (shown only once)
5. Update `.env` file

### Regenerate API Keys:
1. Go to: https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg/settings/api
2. Keys are static - no need to regenerate
3. If compromised, contact Supabase support

---

## 🔒 Security Reminders

- ✅ Never commit `.env` to Git
- ✅ Keep service role key secret
- ✅ Use anon key for public operations
- ✅ Enable Row Level Security in production
- ✅ Use HTTPS in production
- ✅ Rotate keys periodically

---

## 📞 Need Help?

**Can't find credentials?**
- Database password: Reset in dashboard
- API keys: Always visible in Project Settings → API

**Connection fails?**
- Double-check password (no typos)
- Verify port 6543
- Ensure SSL mode is `require`
- Check Supabase project is active

**Still stuck?**
- Supabase Discord: https://discord.supabase.com
- Supabase Docs: https://supabase.com/docs
- Check GETTING_STARTED.md for troubleshooting

---

## 🎯 Next Steps

1. Fill in credentials above
2. Update `.env` file
3. Run `.\setup-supabase.ps1`
4. Start server: `php artisan serve`
5. Test: http://localhost:8000

**Good luck! 🚀**
