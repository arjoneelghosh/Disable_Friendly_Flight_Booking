# Test OpenRouter API Key directly
Write-Host "Testing OpenRouter API Key..." -ForegroundColor Cyan

# Read key from .env file
$envContent = Get-Content ".\backend\.env"
$keyLine = $envContent | Where-Object { $_ -match "^OPENROUTER_API_KEY=" }
$apiKey = $keyLine -replace "^OPENROUTER_API_KEY=", ""

Write-Host "Using key: $($apiKey.Substring(0, 20))..." -ForegroundColor Yellow

# Test API call
$body = @{
    model = "openai/gpt-4o-mini"
    messages = @(
        @{
            role = "user"
            content = "Say 'test successful' if you can read this."
        }
    )
} | ConvertTo-Json -Depth 10

try {
    Write-Host "`nSending test request to OpenRouter..." -ForegroundColor Cyan
    
    $response = Invoke-RestMethod -Method Post `
        -Uri 'https://openrouter.ai/api/v1/chat/completions' `
        -Headers @{
            Authorization = "Bearer $apiKey"
            "Content-Type" = "application/json"
            "HTTP-Referer" = "http://localhost:3000"
            "X-Title" = "FlightFinder"
        } `
        -Body $body
    
    Write-Host "`n✅ SUCCESS! OpenRouter API key is working." -ForegroundColor Green
    Write-Host "`nResponse:" -ForegroundColor Cyan
    Write-Host $response.choices[0].message.content -ForegroundColor White
    Write-Host "`nModel used: $($response.model)" -ForegroundColor Yellow
    Write-Host "Tokens used: $($response.usage.total_tokens)" -ForegroundColor Yellow
    
} catch {
    Write-Host "`n❌ FAILED! OpenRouter API error." -ForegroundColor Red
    Write-Host "Status Code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response.StatusCode.value__ -eq 402) {
        Write-Host "`n⚠️  HTTP 402 Payment Required - This means:" -ForegroundColor Yellow
        Write-Host "  1. Your OpenRouter account has no credits/balance" -ForegroundColor Yellow
        Write-Host "  2. Or billing is not set up properly" -ForegroundColor Yellow
        Write-Host "`nPlease:" -ForegroundColor Cyan
        Write-Host "  • Visit https://openrouter.ai/settings/billing" -ForegroundColor White
        Write-Host "  • Add a payment method" -ForegroundColor White
        Write-Host "  • Or add credits to your account" -ForegroundColor White
    }
}
