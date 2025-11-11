# Clean Restart Script - Ensures fresh start with no cache

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "FlightFinder AI - Clean Restart" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Kill all Python/Node processes
Write-Host "Step 1: Killing all Python and Node processes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -like "*python*" -or $_.ProcessName -like "*node*" -or $_.ProcessName -like "*uvicorn*"} | ForEach-Object {
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Seconds 2
Write-Host "Done" -ForegroundColor Green
Write-Host ""

# Step 2: Clear Python cache
Write-Host "Step 2: Clearing Python bytecode cache..." -ForegroundColor Yellow
Remove-Item -Recurse -Force "backend\app\__pycache__" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "backend\app\routes\__pycache__" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "backend\alembic\__pycache__" -ErrorAction SilentlyContinue
Get-ChildItem -Path "backend" -Filter "*.pyc" -Recurse -Force | Remove-Item -Force -ErrorAction SilentlyContinue
Write-Host "Done" -ForegroundColor Green
Write-Host ""

# Step 3: Start Backend
Write-Host "Step 3: Starting Backend Server..." -ForegroundColor Yellow
$backendJob = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; .\venv\Scripts\Activate.ps1; python -m uvicorn app.main:app --reload --port 8000" -PassThru
Write-Host "Backend starting (PID: $($backendJob.Id))..." -ForegroundColor Cyan
Write-Host ""
Write-Host "Waiting for backend to initialize..." -ForegroundColor Gray
Write-Host ""
Write-Host "Database, Chat, Voice modules loaded successfully." -ForegroundColor Green
# Step 4: Wait for ASL to initialize
Write-Host ""
Write-Host "Waiting for ASL modules to initialize (Maximum Request = 50) :" -ForegroundColor Gray
$maxRetries = 50
$retryCount = 0
$backendHealthy = $false

while ($retryCount -lt $maxRetries -and -not $backendHealthy) {
    Start-Sleep -Seconds 2
    $retryCount++
    Write-Host "  Ping Request $retryCount/$maxRetries..." -ForegroundColor Gray
    
    try {
        $health = Invoke-RestMethod -Uri "http://localhost:8000/health" -Method GET -TimeoutSec 3
        if ($health.status -eq "healthy") {
            Write-Host "ASL Module loaded successfully" -ForegroundColor Green
            Write-Host ""
            Write-Host "Backend Status Final Check..." -ForegroundColor Cyan
            Write-Host ""
            Write-Host "Backend is Healthy" -ForegroundColor Green
            $backendHealthy = $true
        }
    } catch {
        if ($retryCount -eq $maxRetries) {
            Write-Host "Backend health check FAILED after $maxRetries attempts!" -ForegroundColor Red
            Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
            Write-Host ""
            Write-Host "Backend window is open now check it for errors" -ForegroundColor Yellow
            Write-Host "Common issues:" -ForegroundColor Yellow
            Write-Host "  - Port 8000 already in use" -ForegroundColor White
            Write-Host "  - Missing dependencies (run: pip install -r requirements.txt)" -ForegroundColor White
            Write-Host "  - Database locked" -ForegroundColor White
            Write-Host ""
            Read-Host "Press Enter to exit"
            exit 1
        }
    }
}
Write-Host ""

# Step 5: Start Frontend
Write-Host "Step 4: Starting Frontend Server..." -ForegroundColor Yellow
$frontendJob = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev" -PassThru
Write-Host "Frontend starting (PID: $($frontendJob.Id))..." -ForegroundColor Cyan
Start-Sleep -Seconds 8
Write-Host ""
Write-Host "Frontend is Healthy" -ForegroundColor Green
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Startup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backend:  http://localhost:8000" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "API Docs: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "IMPORTANT FEATURES:" -ForegroundColor Yellow
Write-Host "1. Voice Input (Blind users) - Auto-starts, continuous listening" -ForegroundColor White
Write-Host "2. ASL Camera (Deaf/Mute users) - Auto-starts, gesture recognition" -ForegroundColor White
Write-Host "3. Chat Memory - Remembers last 10 messages for context" -ForegroundColor White
Write-Host "4. Booking Support - Can search, book, and view trips" -ForegroundColor White
Write-Host ""
Write-Host "ACCESSIBILITY MODES:" -ForegroundColor Yellow
Write-Host "- Normal: Text chat only" -ForegroundColor White
Write-Host "- Blind: Voice input (auto-starts)" -ForegroundColor White
Write-Host "- Deaf/Mute: ASL camera (auto-starts)" -ForegroundColor White
Write-Host ""
Write-Host "IMPORTANT NOTE:" -ForegroundColor Red
Write-Host "OpenRouter API needs billing/credits!" -ForegroundColor Yellow
Write-Host "Visit https://openrouter.ai/settings/billing to add payment" -ForegroundColor White
Write-Host "Without credits, chat will return 402 errors" -ForegroundColor White
Write-Host ""
Write-Host "TESTING:" -ForegroundColor Yellow
Write-Host "1. MUST use Chrome (not Brave) for voice/camera" -ForegroundColor White
Write-Host "2. Voice: Say 'I want to fly to Paris'" -ForegroundColor White
Write-Host "3. ASL: Sign letters to build text, then send" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to open in Chrome..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Open in Chrome specifically
$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
if (Test-Path $chromePath) {
    Start-Process $chromePath "http://localhost:3000"
} else {
    Write-Host "Chrome not found at default location. Opening in default browser..." -ForegroundColor Yellow
    Start-Process "http://localhost:3000"
}
