# Lance les DEUX serveurs dans deux fenêtres séparées.
# À utiliser uniquement quand backend\node_modules ET frontend\node_modules existent.
# Usage : .\start.ps1

$root = $PSScriptRoot

$backendCmd  = "cd '$root\backend'; npm run dev"
$frontendCmd = "cd '$root\frontend'; npm run dev"

Start-Process powershell -ArgumentList '-NoExit', '-Command', $backendCmd  -WindowTitle 'API - port 5004'
Start-Process powershell -ArgumentList '-NoExit', '-Command', $frontendCmd -WindowTitle 'Vite - port 5176'

Write-Host "Serveurs lances dans deux nouvelles fenetres." -ForegroundColor Green
Write-Host "Ouvre http://localhost:5176 quand Vite affiche 'Local:'." -ForegroundColor Green
Write-Host "Lance .\status.ps1 pour verifier." -ForegroundColor Gray
