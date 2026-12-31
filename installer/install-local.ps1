$ErrorActionPreference = 'Stop'

Write-Host 'Instalando PRT_CHRT para lectura de BD local...' -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js no está instalado. Instale Node.js LTS y vuelva a ejecutar este script.'
}

if (-not (Test-Path '.env') -and (Test-Path '.env.local.example')) {
  Copy-Item '.env.local.example' '.env'
  Write-Host 'Se creó .env desde .env.local.example. Complete MYSQL_PASSWORD antes de iniciar.' -ForegroundColor Yellow
}

& npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci falló.' }

& npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'La compilación falló.' }

& npm.cmd test -- --run
if ($LASTEXITCODE -ne 0) { throw 'Las pruebas fallaron.' }

Write-Host 'Instalación completada. Ejecute npm.cmd start para iniciar la API.' -ForegroundColor Green
