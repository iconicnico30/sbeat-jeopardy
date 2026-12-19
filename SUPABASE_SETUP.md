# Supabase Integration Setup Guide

This guide will walk you through connecting your Jeopardy application to Supabase.

## Step 1: Get Your Supabase Credentials

1. Go to your Supabase project dashboard: https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg

2. **Get Database Password:**
   - Click on "Project Settings" (gear icon in sidebar)
   - Click on "Database"
   - You'll see your database password (or reset it if needed)
   - Note: The password was shown when you first created the project

3. **Get Connection String:**
   - In "Database" settings, scroll to "Connection string"
   - Select "URI" and copy the connection pooler string
   - It should look like: `postgresql://postgres.ubywwoscrzysxkvjtg:[YOUR-PASSWORD]@aws-0-eu-west-1.pooler.supabase.com:6543/postgres`

4. **Get API Keys:**
   - Click on "Project Settings" > "API"
   - Copy the `anon` `public` key (this is your SUPABASE_ANON_KEY)
   - Copy the Project URL

## Step 2: Update Your .env File

Open the `.env` file in the project root and update these values:

```env
DB_CONNECTION=pgsql
DB_HOST=aws-0-eu-west-1.pooler.supabase.com
DB_PORT=6543
DB_DATABASE=postgres
DB_USERNAME=postgres.ubywwoscrzysxkvjtg
DB_PASSWORD=YOUR_ACTUAL_PASSWORD_HERE
DB_SCHEMA=public
PGSQL_SSL_MODE=require

SUPABASE_URL=https://ubywwoscrzysxkvjtg.supabase.co
SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE
```

Replace:
- `YOUR_ACTUAL_PASSWORD_HERE` with your database password
- `YOUR_ANON_KEY_HERE` with your anon public key from the API settings

## Step 3: Install Dependencies

If you haven't already, install Composer dependencies:

```bash
composer install
```

## Step 4: Generate Application Key

```bash
php artisan key:generate
```

## Step 5: Run Migrations

This will create the necessary tables in your Supabase database:

```bash
php artisan migrate
```

The following tables will be created:
- `games` - Stores game boards and settings
- `game_states` - Stores current game state (teams, scores, answered squares)
- `sessions` - For session management
- `cache` - For caching

## Step 6: Test the Connection

Test that the database connection works:

```bash
php artisan migrate:status
```

You should see a list of migrations with their status.

## Step 7: Start the Application

```bash
php artisan serve
```

Visit http://localhost:8000 to see your application running!

## New Features with Supabase Integration

### API Endpoints

The application now has these new endpoints for database-backed games:

#### Create a new game
```http
POST /api/games
Content-Type: application/json

{
  "title": "My Jeopardy Game",
  "board_data": { /* your board structure */ },
  "settings": { /* game settings */ }
}
```

#### Get all games for current host
```http
GET /api/games
```

#### Get specific game
```http
GET /api/games/{id}
```

#### Update game state
```http
PUT /api/games/{id}/state
Content-Type: application/json

{
  "teams": [ /* team data */ ],
  "answered_squares": [ /* answered squares */ ],
  "status": "active"
}
```

#### Delete a game
```http
DELETE /api/games/{id}
```

## Verifying in Supabase Dashboard

You can view your data directly in Supabase:

1. Go to "Table Editor" in your Supabase dashboard
2. You should see the new tables: `games`, `game_states`, `sessions`, `cache`
3. After creating games through the app, you'll see data appear here
4. You can query and modify data directly through the SQL Editor

## Troubleshooting

### Connection Issues

If you get a connection error, verify:
- Database password is correct
- Using the connection pooler URL (port 6543, not 5432)
- SSL mode is set to `require`

### Migration Issues

If migrations fail:
```bash
# Check database connection
php artisan tinker
# Then type: DB::connection()->getPdo();
```

If you need to reset:
```bash
php artisan migrate:fresh
```

### View Logs

Check Laravel logs for errors:
```bash
# Windows
Get-Content storage/logs/laravel.log -Tail 50
```

## Security Notes

- Never commit your `.env` file to version control
- The `.env.example` file should NOT contain real credentials
- Use environment variables for production deployment
- Consider using Row Level Security (RLS) in Supabase for multi-tenant scenarios

## Next Steps

Consider adding:
- User authentication via Supabase Auth
- Real-time updates using Supabase Realtime
- File storage for uploaded Excel files using Supabase Storage
- API rate limiting
- Game sharing functionality

## Support

For Supabase-specific issues:
- Supabase Documentation: https://supabase.com/docs
- Supabase Discord: https://discord.supabase.com

For Laravel issues:
- Laravel Documentation: https://laravel.com/docs
