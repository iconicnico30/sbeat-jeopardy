# Supabase Setup Script for Laravel Jeopardy
# This script helps you configure and test your Supabase connection

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Jeopardy - Supabase Setup Wizard" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "Creating .env file from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
}

# Get Supabase credentials from user
Write-Host "Please enter your Supabase credentials:" -ForegroundColor Green
Write-Host "(You can find these in your Supabase dashboard > Project Settings)"
Write-Host ""

$dbPassword = Read-Host "Database Password"
$anonKey = Read-Host "Anon Public Key"

Write-Host ""
Write-Host "Updating .env file..." -ForegroundColor Yellow

# Update .env file
$envContent = Get-Content ".env" -Raw

# Replace database credentials
$envContent = $envContent -replace 'DB_HOST=.*', 'DB_HOST=aws-0-eu-west-1.pooler.supabase.com'
$envContent = $envContent -replace 'DB_PORT=.*', 'DB_PORT=6543'
$envContent = $envContent -replace 'DB_DATABASE=.*', 'DB_DATABASE=postgres'
$envContent = $envContent -replace 'DB_USERNAME=.*', 'DB_USERNAME=postgres.ubywwoscrzysxkvjtg'
$envContent = $envContent -replace 'DB_PASSWORD=.*', "DB_PASSWORD=$dbPassword"
$envContent = $envContent -replace 'SUPABASE_URL=.*', 'SUPABASE_URL=https://ubywwoscrzysxkvjtg.supabase.co'
$envContent = $envContent -replace 'SUPABASE_ANON_KEY=.*', "SUPABASE_ANON_KEY=$anonKey"

Set-Content ".env" $envContent

Write-Host "✓ .env file updated" -ForegroundColor Green
Write-Host ""

# Install dependencies
Write-Host "Installing Composer dependencies..." -ForegroundColor Yellow
Write-Host "(This may take a few minutes)" -ForegroundColor Gray
$null = composer install 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Dependencies installed" -ForegroundColor Green
} else {
    Write-Host "✗ Error installing dependencies" -ForegroundColor Red
    Write-Host "Please run 'composer install' manually" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Generate app key if not exists
$envCheck = Get-Content ".env" -Raw
if ($envCheck -match 'APP_KEY=\s*$' -or $envCheck -match 'APP_KEY=$') {
    Write-Host "Generating application key..." -ForegroundColor Yellow
    php artisan key:generate
    Write-Host "✓ Application key generated" -ForegroundColor Green
} else {
    Write-Host "✓ Application key already exists" -ForegroundColor Green
}

Write-Host ""

# Test database connection
Write-Host "Testing database connection..." -ForegroundColor Yellow
$dbTest = php artisan tinker --execute="echo DB::connection()->getPdo() ? 'connected' : 'failed';" 2>&1

if ($dbTest -match "connected") {
    Write-Host "✓ Database connection successful!" -ForegroundColor Green
} else {
    Write-Host "✗ Database connection failed" -ForegroundColor Red
    Write-Host "Please check your credentials in .env file" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Error details:" -ForegroundColor Gray
    Write-Host $dbTest -ForegroundColor Gray
    exit 1
}

Write-Host ""

# Run migrations
Write-Host "Running database migrations..." -ForegroundColor Yellow
$migration = php artisan migrate --force 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Migrations completed successfully!" -ForegroundColor Green
} else {
    Write-Host "✗ Migration failed" -ForegroundColor Red
    Write-Host $migration -ForegroundColor Gray
    exit 1
}

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Setup Complete! 🎉" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Your Jeopardy app is now connected to Supabase!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Start the development server: php artisan serve" -ForegroundColor White
Write-Host "2. Visit: http://localhost:8000" -ForegroundColor White
Write-Host "3. Read SUPABASE_SETUP.md for API documentation" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
