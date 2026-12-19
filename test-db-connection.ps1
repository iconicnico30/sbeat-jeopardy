# Quick Database Connection Test
# This tests ONLY the database connection (no anon key needed)

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Testing Database Connection" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Database Host: aws-0-eu-west-1.pooler.supabase.com" -ForegroundColor Gray
Write-Host "Database Port: 6543" -ForegroundColor Gray
Write-Host "Database User: postgres.ubywwoscrzysxkvjtg" -ForegroundColor Gray
Write-Host "Database Name: postgres" -ForegroundColor Gray
Write-Host ""

Write-Host "Testing connection..." -ForegroundColor Yellow

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "✗ .env file not found!" -ForegroundColor Red
    exit 1
}

# Test connection using PHP
$testResult = php -r "
try {
    `$host = 'aws-0-eu-west-1.pooler.supabase.com';
    `$port = '6543';
    `$dbname = 'postgres';
    `$user = 'postgres.ubywwoscrzysxkvjtg';
    `$password = '242715_Nico';
    
    `$dsn = \"pgsql:host=`$host;port=`$port;dbname=`$dbname;sslmode=require\";
    `$pdo = new PDO(`$dsn, `$user, `$password);
    `$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo 'SUCCESS';
} catch (Exception `$e) {
    echo 'ERROR: ' . `$e->getMessage();
}
" 2>&1

if ($testResult -match "SUCCESS") {
    Write-Host ""
    Write-Host "✓✓✓ DATABASE CONNECTED SUCCESSFULLY! ✓✓✓" -ForegroundColor Green
    Write-Host ""
    Write-Host "Great news! Your database credentials are working!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next step: Get your anon key from:" -ForegroundColor Yellow
    Write-Host "https://supabase.com/dashboard/project/ubywwoscrzysxkvjtg/settings/api" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Then run: .\setup-supabase.ps1" -ForegroundColor White
} else {
    Write-Host ""
    Write-Host "✗ Connection failed" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error details:" -ForegroundColor Gray
    Write-Host $testResult -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting:" -ForegroundColor Yellow
    Write-Host "1. Check if PHP PDO PostgreSQL extension is installed" -ForegroundColor Gray
    Write-Host "2. Verify password is correct: 242715_Nico" -ForegroundColor Gray
    Write-Host "3. Check your internet connection" -ForegroundColor Gray
    Write-Host "4. Ensure Supabase project is active" -ForegroundColor Gray
}

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
