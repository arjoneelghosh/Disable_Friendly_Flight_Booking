Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Voice Input Diagnostic" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check 1: Windows Microphone Permission
Write-Host "1. Windows Microphone Permission:" -ForegroundColor Yellow
$micPermission = Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone" -Name Value -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Value
if ($micPermission -eq "Allow") {
    Write-Host "   ✓ Allowed" -ForegroundColor Green
} else {
    Write-Host "   ✗ Denied or Not Set" -ForegroundColor Red
    Write-Host "   Fix: Go to Settings > Privacy > Microphone > Turn ON" -ForegroundColor Yellow
}
Write-Host ""

# Check 2: Test if microphone devices exist
Write-Host "2. Microphone Devices:" -ForegroundColor Yellow
$audioDevices = Get-PnpDevice | Where-Object { $_.Class -eq "AudioEndpoint" -and $_.Status -eq "OK" -and $_.FriendlyName -like "*Mic*" }
if ($audioDevices) {
    Write-Host "   ✓ Found:" -ForegroundColor Green
    $audioDevices | ForEach-Object { Write-Host "     - $($_.FriendlyName)" -ForegroundColor Gray }
} else {
    Write-Host "   ⚠ No microphone devices found" -ForegroundColor Yellow
}
Write-Host ""

# Check 3: Internet connectivity to Google
Write-Host "3. Internet Connectivity to Google:" -ForegroundColor Yellow
try {
    $response = Test-NetConnection -ComputerName www.google.com -Port 443 -InformationLevel Quiet -WarningAction SilentlyContinue
    if ($response) {
        Write-Host "   ✓ Connected to Google servers" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Cannot reach Google servers" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Connection test failed" -ForegroundColor Red
}
Write-Host ""

# Check 4: Chrome is installed
Write-Host "4. Chrome/Edge Installation:" -ForegroundColor Yellow
$chrome = Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" -ErrorAction SilentlyContinue
$edge = Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" -ErrorAction SilentlyContinue
if ($chrome) {
    Write-Host "   ✓ Chrome installed" -ForegroundColor Green
}
if ($edge) {
    Write-Host "   ✓ Edge installed" -ForegroundColor Green
}
if (!$chrome -and !$edge) {
    Write-Host "   ✗ No supported browser found" -ForegroundColor Red
}
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Diagnosis:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "The 'network' error from Web Speech API is caused by:" -ForegroundColor Yellow
Write-Host ""
Write-Host "MOST COMMON CAUSES:" -ForegroundColor White
Write-Host "1. Chrome hasn't been granted microphone permission" -ForegroundColor Gray
Write-Host "   - Click the camera/mic icon in Chrome address bar" -ForegroundColor Gray
Write-Host "   - Or go to chrome://settings/content/microphone" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Google's Speech API servers are unreachable" -ForegroundColor Gray
Write-Host "   - Your ISP/firewall may block the API" -ForegroundColor Gray
Write-Host "   - VPN can interfere" -ForegroundColor Gray
Write-Host "   - Regional restrictions apply" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Browser needs to be restarted" -ForegroundColor Gray
Write-Host "   - Close ALL Chrome/Edge windows" -ForegroundColor Gray
Write-Host "   - Check Task Manager to ensure fully closed" -ForegroundColor Gray
Write-Host "   - Reopen and try again" -ForegroundColor Gray
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "SOLUTIONS TO TRY:" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Solution 1: Grant Chrome Microphone Access" -ForegroundColor Yellow
Write-Host "  1. Open Chrome" -ForegroundColor White
Write-Host "  2. Go to: chrome://settings/content/microphone" -ForegroundColor White
Write-Host "  3. Make sure 'Sites can ask to use your microphone' is ON" -ForegroundColor White
Write-Host "  4. Check 'Not allowed' list - remove localhost if present" -ForegroundColor White
Write-Host ""

Write-Host "Solution 2: Try Microsoft Edge" -ForegroundColor Yellow
Write-Host "  Edge sometimes works better with Web Speech API" -ForegroundColor White
Write-Host ""

Write-Host "Solution 3: Check Chrome flags" -ForegroundColor Yellow
Write-Host "  1. Go to: chrome://flags" -ForegroundColor White
Write-Host "  2. Search: 'speech'" -ForegroundColor White
Write-Host "  3. Reset any disabled speech-related flags" -ForegroundColor White
Write-Host ""

Write-Host "Solution 4: Test with Google.com" -ForegroundColor Yellow
Write-Host "  1. Go to www.google.com" -ForegroundColor White
Write-Host "  2. Click the microphone icon in search box" -ForegroundColor White
Write-Host "  3. If that doesn't work either, it's a system issue" -ForegroundColor White
Write-Host ""

Write-Host "Press any key to open Chrome settings..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Try to open Chrome settings
Start-Process "chrome://settings/content/microphone"
