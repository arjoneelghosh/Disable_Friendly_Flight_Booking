# FlightFinder AI - Setup Script for Windows
# Run this script in PowerShell to set up the entire project

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "FlightFinder AI - Setup Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "Creating .env file from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "OK - .env created. Please edit it with your API keys!" -ForegroundColor Green
    Write-Host ""
    Write-Host "You need:" -ForegroundColor Yellow
    Write-Host "  - OpenRouter API Key from https://openrouter.ai" -ForegroundColor Yellow
    Write-Host "  - Amadeus API Key from https://developers.amadeus.com" -ForegroundColor Yellow
    Write-Host ""
    $continue = Read-Host "Press Enter when you have added your API keys to .env (or type skip to continue)"
    if ($continue -eq "skip") {
        Write-Host "Continuing without API keys (mock data will be used)..." -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setting up Backend..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Setup backend
Set-Location backend

# Check if venv exists
if (-not (Test-Path "venv")) {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Yellow
    python -m venv venv
    Write-Host "OK - Virtual environment created" -ForegroundColor Green
}

Write-Host "Activating virtual environment..." -ForegroundColor Yellow
& ".\venv\Scripts\Activate.ps1"

Write-Host "Installing Python dependencies..." -ForegroundColor Yellow
pip install -r requirements.txt

Write-Host "OK - Backend setup complete!" -ForegroundColor Green
Write-Host ""

Set-Location ..

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setting up Frontend..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Set-Location frontend

if (-not (Test-Path ".env.local")) {
    Write-Host "Creating frontend .env.local..." -ForegroundColor Yellow
    Copy-Item ".env.local.example" ".env.local"
    Write-Host "OK - .env.local created" -ForegroundColor Green
}

Write-Host "Installing Node.js dependencies (this may take a few minutes)..." -ForegroundColor Yellow
npm install

Write-Host "OK - Frontend setup complete!" -ForegroundColor Green
Write-Host ""

Set-Location ..

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "To start the application:" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Backend (in one PowerShell window):" -ForegroundColor Yellow
Write-Host "   cd backend" -ForegroundColor White
Write-Host "   .\venv\Scripts\Activate.ps1" -ForegroundColor White
Write-Host "   uvicorn app.main:app --reload --port 8000" -ForegroundColor White
Write-Host ""
Write-Host "2. Frontend (in another PowerShell window):" -ForegroundColor Yellow
Write-Host "   cd frontend" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "3. Open browser to: http://localhost:3000" -ForegroundColor Yellow
Write-Host ""
Write-Host "For detailed instructions, see QUICKSTART.md" -ForegroundColor Cyan
Write-Host ""
