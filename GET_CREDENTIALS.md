# How to Get Your Supabase Credentials

You have: `sb_publishable_Ij5lASs40dfmYqaD74cZbQ_rf_8QnCl`

This is a **publishable key**, but we need the **anon key** and **database password**.

## 🔍 Step-by-Step Guide

### 1. Get Your Anon Key (JWT Token)

Go to: https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg/settings/api

Look for the section **"Project API keys"**

You'll see two keys:
- **`anon` `public`** ← This is what we need! Copy this one.
- **`service_role` `secret`** ← Keep this secret for now

The anon key should look like:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVieXd3b3Njcnp5c3hrdmp0ZyIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNjk...
```
(Very long string starting with `eyJ`)

---

### 2. Get Your Database Password

**Option A: If you saved it when creating the project**
- Find where you saved the password originally

**Option B: Reset the password**

1. Go to: https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg/settings/database

2. Scroll down to **"Database Password"** section

3. You'll see either:
   - The masked password (••••••••)
   - Or a "Reset Database Password" button

4. Click **"Reset Database Password"**

5. **IMPORTANT:** Copy the new password immediately! It's only shown once.

6. Click "I've stored this password securely"

---

## 📋 Fill This Template

Once you have both credentials, paste them here:

```
Database Password: [paste here]

Anon Key: [paste here - should start with eyJ]

Publishable Key (you already have): sb_publishable_Ij5lASs40dfmYqaD74cZbQ_rf_8QnCl
```

---

## 🚀 Then Run Setup

After getting both credentials, run:

```powershell
.\setup-supabase.ps1
```

Or manually update your `.env` file:

```env
DB_PASSWORD=your_database_password_here
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_PUBLISHABLE_KEY=sb_publishable_Ij5lASs40dfmYqaD74cZbQ_rf_8QnCl
```

---

## 🤔 What's the Difference?

| Key Type | Format | Use Case |
|----------|--------|----------|
| **Database Password** | Random string | Direct database connection (Laravel) |
| **Anon Key** | JWT (eyJ...) | Public API calls, row-level security |
| **Publishable Key** | sb_publishable_... | Newer Supabase features (optional) |

For Laravel connection, we need the **Database Password** most importantly!

---

## ✅ Quick Test

After getting credentials, test the connection:

```powershell
# Update .env file first, then:
php artisan config:clear
php artisan tinker --execute="DB::connection()->getPdo();"
```

If it works, you'll see a PDO object!

---

Need help? The credentials page has helpful tooltips and documentation links.
