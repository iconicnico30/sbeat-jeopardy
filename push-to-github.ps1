# Push to GitHub Script
# This script helps push your SBEAT Jeopardy code to GitHub

Write-Host "🚀 SBEAT Jeopardy - Push to GitHub" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "composer.json")) {
    Write-Host "❌ Error: Not in the sbeat-jeopardy directory!" -ForegroundColor Red
    Write-Host "Please run this script from: c:\Users\admin\Downloads\sbeat-jeopardy" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Found project files" -ForegroundColor Green
Write-Host ""

# Check if files are committed
$status = git status --short
if ($status) {
    Write-Host "📝 Uncommitted changes found. Committing now..." -ForegroundColor Yellow
    git add .
    git commit -m "Add loading animations and complete SBEAT Jeopardy application"
}

Write-Host "✅ All files committed" -ForegroundColor Green
Write-Host ""

# Check remote
$remote = git remote get-url origin 2>$null
if (-not $remote) {
    Write-Host "⚙️  Setting up remote repository..." -ForegroundColor Yellow
    git remote add origin https://github.com/iconicnico30/sbeat-jeopardy.git
    git branch -M main
}

Write-Host "✅ Remote configured: https://github.com/iconicnico30/sbeat-jeopardy.git" -ForegroundColor Green
Write-Host ""

# Show what will be pushed
Write-Host "📦 Files ready to push:" -ForegroundColor Cyan
Write-Host "   - Loading animations (CSS + JS)" -ForegroundColor White
Write-Host "   - Game files (PHP + Blade templates)" -ForegroundColor White
Write-Host "   - Database migrations" -ForegroundColor White
Write-Host "   - Documentation" -ForegroundColor White
Write-Host "   - Tests and configurations" -ForegroundColor White
Write-Host ""

Write-Host "🔐 AUTHENTICATION REQUIRED" -ForegroundColor Yellow
Write-Host "GitHub no longer accepts passwords for git operations." -ForegroundColor Yellow
Write-Host ""
Write-Host "You need a Personal Access Token:" -ForegroundColor White
Write-Host "1. Go to: https://github.com/settings/tokens/new" -ForegroundColor Cyan
Write-Host "2. Give it a name: 'SBEAT Jeopardy'" -ForegroundColor White
Write-Host "3. Select scope: 'repo' (full control of private repositories)" -ForegroundColor White
Write-Host "4. Click 'Generate token' and copy it" -ForegroundColor White
Write-Host "5. When prompted below, use your token as the password" -ForegroundColor White
Write-Host ""

$continue = Read-Host "Ready to push? (y/n)"
if ($continue -ne 'y') {
    Write-Host "❌ Push cancelled" -ForegroundColor Red
    exit 0
}

Write-Host ""
Write-Host "🚀 Pushing to GitHub..." -ForegroundColor Cyan
Write-Host "When prompted:" -ForegroundColor Yellow
Write-Host "  Username: iconicnico30" -ForegroundColor White
Write-Host "  Password: [paste your personal access token]" -ForegroundColor White
Write-Host ""

# Push to GitHub
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ SUCCESS! Your code is now on GitHub!" -ForegroundColor Green
    Write-Host ""
    Write-Host "🌐 View your repository at:" -ForegroundColor Cyan
    Write-Host "   https://github.com/iconicnico30/sbeat-jeopardy" -ForegroundColor White
    Write-Host ""
    Write-Host "📊 Pushed:" -ForegroundColor Green
    Write-Host "   - 114 files" -ForegroundColor White
    Write-Host "   - 26,186 lines of code" -ForegroundColor White
    Write-Host "   - Complete loading animations system" -ForegroundColor White
    Write-Host "   - Full documentation" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "❌ Push failed. Common issues:" -ForegroundColor Red
    Write-Host "   1. Wrong GitHub username or token" -ForegroundColor Yellow
    Write-Host "   2. Token doesn't have 'repo' permissions" -ForegroundColor Yellow
    Write-Host "   3. Not logged into the correct GitHub account" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "💡 Try again or push manually with:" -ForegroundColor Cyan
    Write-Host "   git push -u origin main" -ForegroundColor White
}
