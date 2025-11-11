# Module Testing Script - Tests all app functionality

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "FlightFinder AI - Module Tests" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$baseUrl = "http://localhost:8000"

# Test 1: Health Check
Write-Host "Test 1: Health Check..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "$baseUrl/health" -Method GET
    Write-Host "✓ PASSED - Status: $($health.status)" -ForegroundColor Green
} catch {
    Write-Host "✗ FAILED - $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Test 2: Signup NEW User (with unique email)
Write-Host "Test 2: User Signup..." -ForegroundColor Yellow
$timestamp = [int][double]::Parse((Get-Date -UFormat %s))
$testEmail = "test_$timestamp@example.com"
$testPassword = "Test123!@#"

$signupBody = @{
    email = $testEmail
    password = $testPassword
    name = "Test User $timestamp"
    accessibility_mode = "normal"
} | ConvertTo-Json

try {
    $signupResponse = Invoke-RestMethod -Uri "$baseUrl/auth/signup" -Method POST -Body $signupBody -ContentType "application/json"
    $token = $signupResponse.access_token
    $userId = $signupResponse.user.id
    Write-Host "✓ PASSED - User ID: $userId" -ForegroundColor Green
    Write-Host "  Token (first 20 chars): $($token.Substring(0, 20))..." -ForegroundColor Gray
} catch {
    Write-Host "✗ FAILED - $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) {
        Write-Host "  Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
    exit 1
}
Write-Host ""

# Test 3: Decode Token (check if sub is string)
Write-Host "Test 3: Token Validation..." -ForegroundColor Yellow
try {
    $decodedToken = python -c "import jwt; token='$token'; payload=jwt.decode(token, options={'verify_signature': False}); print(f'sub type: {type(payload[\"sub\"]).__name__}, value: {payload[\"sub\"]}')"
    Write-Host "✓ Token decoded: $decodedToken" -ForegroundColor Green
    if ($decodedToken -like "*sub type: str*") {
        Write-Host "✓ PASSED - Subject is STRING (correct!)" -ForegroundColor Green
    } else {
        Write-Host "✗ FAILED - Subject is NOT string (still integer)" -ForegroundColor Red
    }
} catch {
    Write-Host "⚠ WARNING - Could not decode token: $($_.Exception.Message)" -ForegroundColor Yellow
}
Write-Host ""

# Test 4: Get Trips (authenticated endpoint)
Write-Host "Test 4: Get Trips (Authenticated)..." -ForegroundColor Yellow
$headers = @{
    "Authorization" = "Bearer $token"
}
try {
    $trips = Invoke-RestMethod -Uri "$baseUrl/trips" -Method GET -Headers $headers
    Write-Host "✓ PASSED - Retrieved trips successfully" -ForegroundColor Green
    Write-Host "  Trip count: $($trips.trips.Count)" -ForegroundColor Gray
} catch {
    Write-Host "✗ FAILED - $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) {
        Write-Host "  Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}
Write-Host ""

# Test 5: Chat (AI functionality)
Write-Host "Test 5: Chat AI..." -ForegroundColor Yellow
$chatBody = @{
    message = "Hello, I need a flight to Paris"
    accessibility_mode = "normal"
} | ConvertTo-Json

try {
    $chatResponse = Invoke-RestMethod -Uri "$baseUrl/chat" -Method POST -Body $chatBody -Headers $headers -ContentType "application/json"
    Write-Host "✓ PASSED - AI response received" -ForegroundColor Green
    Write-Host "  Response preview: $($chatResponse.response.Substring(0, [Math]::Min(50, $chatResponse.response.Length)))..." -ForegroundColor Gray
} catch {
    Write-Host "✗ FAILED - $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) {
        Write-Host "  Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}
Write-Host ""

# Test 6: Flight Search
Write-Host "Test 6: Flight Search..." -ForegroundColor Yellow
$searchParams = "origin=LAX&destination=JFK&departureDate=2025-12-01&adults=1&travelClass=ECONOMY"
try {
    $flights = Invoke-RestMethod -Uri "$baseUrl/flights/search?$searchParams" -Method GET -Headers $headers
    Write-Host "✓ PASSED - Flight search successful" -ForegroundColor Green
    Write-Host "  Flights found: $($flights.data.Count)" -ForegroundColor Gray
} catch {
    Write-Host "✗ FAILED - $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) {
        Write-Host "  Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Test Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "If all tests passed, your app is working!" -ForegroundColor Green
Write-Host "If Test 4 (Get Trips) failed, the JWT issue persists" -ForegroundColor Yellow
Write-Host ""
