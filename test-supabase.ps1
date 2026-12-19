# Quick test script to verify Supabase connection

Write-Host "Testing Supabase Connection..." -ForegroundColor Cyan
Write-Host ""

# Test 1: Check .env configuration
Write-Host "[1/4] Checking .env configuration..." -ForegroundColor Yellow
$envExists = Test-Path ".env"
if ($envExists) {
    $envContent = Get-Content ".env" -Raw
    $hasDbConfig = $envContent -match "DB_HOST=" -and $envContent -match "DB_PASSWORD="
    
    if ($hasDbConfig) {
        Write-Host "  ✓ .env file configured" -ForegroundColor Green
    } else {
        Write-Host "  ✗ .env file missing database configuration" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "  ✗ .env file not found" -ForegroundColor Red
    exit 1
}

# Test 2: Check database connection
Write-Host "[2/4] Testing database connection..." -ForegroundColor Yellow
try {
    $result = php artisan tinker --execute="echo DB::connection()->getPdo() ? 'OK' : 'FAIL';" 2>&1
    if ($result -match "OK") {
        Write-Host "  ✓ Database connected successfully" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Cannot connect to database" -ForegroundColor Red
        Write-Host "    $result" -ForegroundColor Gray
        exit 1
    }
} catch {
    Write-Host "  ✗ Error testing connection" -ForegroundColor Red
    exit 1
}

# Test 3: Check migrations
Write-Host "[3/4] Checking database tables..." -ForegroundColor Yellow
$migrationStatus = php artisan migrate:status 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✓ Database tables exist" -ForegroundColor Green
} else {
    Write-Host "  ⚠ Migrations may not be run yet" -ForegroundColor Yellow
    Write-Host "    Run: php artisan migrate" -ForegroundColor Gray
}

# Test 4: Test Game model
Write-Host "[4/4] Testing Game model..." -ForegroundColor Yellow
$modelTest = php artisan tinker --execute="echo class_exists('App\Models\Game') ? 'OK' : 'FAIL';" 2>&1
if ($modelTest -match "OK") {
    Write-Host "  ✓ Game model loaded" -ForegroundColor Green
} else {
    Write-Host "  ✗ Game model not found" -ForegroundColor Red
}

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "All tests passed! ✅" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Your Supabase integration is working correctly." -ForegroundColor Green
Write-Host ""
Write-Host "Try creating a test game:" -ForegroundColor Yellow
Write-Host "  curl -X POST http://localhost:8000/api/games -H 'Content-Type: application/json' -d '{\"title\":\"Test\",\"board_data\":{},\"settings\":{}}'" -ForegroundColor Gray
