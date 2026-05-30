# ==============================================================================
# Script de Inicializacion de Servicios - Banco Contactar (Gestion de Usuarios)
# ==============================================================================
# Este script verifica prerequisitos, restaura dependencias y lanza el backend
# .NET Core, el frontend React + Vite (Portal) y el Backoffice de GAM en consolas 
# independientes para desarrollo local.

$ErrorActionPreference = "Stop"

# Obtener rutas absolutas basadas en la ubicacion del script
$RootPath = $PSScriptRoot
$BackendPath = Join-Path $RootPath "src\Web"
$FrontendPath = Join-Path $RootPath "src\TnlUI"
$BackofficePath = Join-Path $RootPath "src\WebUI"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "     INICIALIZADOR DE SERVICIOS - BANCO CONTACTAR       " -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Ruta raiz: $RootPath`n" -ForegroundColor DarkGray

# --- 1. VERIFICACION DE PREREQUISITOS ---
Write-Host "[INFO] Verificando prerequisitos en el sistema..." -ForegroundColor Yellow

# Verificar .NET SDK
try {
    $dotnetVersion = dotnet --version
    Write-Host " [OK] .NET Core SDK instalado (v$dotnetVersion)" -ForegroundColor Green
} catch {
    Write-Host " [ERROR] .NET SDK no esta instalado o no se encuentra en el PATH." -ForegroundColor Red
    Write-Host " Por favor, instalalo de: https://dotnet.microsoft.com/download" -ForegroundColor Yellow
    Exit 1
}

# Verificar Node.js
try {
    $nodeVersion = node -v
    Write-Host " [OK] Node.js instalado ($nodeVersion)" -ForegroundColor Green
} catch {
    Write-Host " [ERROR] Node.js no esta instalado o no se encuentra en el PATH." -ForegroundColor Red
    Write-Host " Por favor, instalalo de: https://nodejs.org/" -ForegroundColor Yellow
    Exit 1
}

# --- 2. VERIFICACION Y PREPARACION DE DEPENDENCIAS FRONTEND ---
# 2.1. Portal TNL
Write-Host "`n[INFO] Verificando dependencias del Portal TNL (src/TnlUI)..." -ForegroundColor Yellow
$frontendModulesPath = Join-Path $FrontendPath "node_modules"

if (-not (Test-Path $frontendModulesPath)) {
    Write-Host " [WARN] No se detecto 'node_modules' en TnlUI. Instalando dependencias de React (esto puede tardar)..." -ForegroundColor Yellow
    Push-Location $FrontendPath
    try {
        npm install
        Write-Host " [OK] Dependencias del Portal TNL instaladas con exito." -ForegroundColor Green
    } catch {
        Write-Host " [ERROR] Al ejecutar 'npm install' en TnlUI." -ForegroundColor Red
        Pop-Location
        Exit 1
    }
    Pop-Location
} else {
    Write-Host " [OK] Carpeta 'node_modules' del Portal TNL detectada." -ForegroundColor Green
}

# 2.2. Backoffice GAM
Write-Host "`n[INFO] Verificando dependencias del Backoffice GAM (src/WebUI)..." -ForegroundColor Yellow
$backofficeModulesPath = Join-Path $BackofficePath "node_modules"

if (-not (Test-Path $backofficeModulesPath)) {
    Write-Host " [WARN] No se detecto 'node_modules' en WebUI. Instalando dependencias del Backoffice (esto puede tardar)..." -ForegroundColor Yellow
    Push-Location $BackofficePath
    try {
        npm install
        Write-Host " [OK] Dependencias del Backoffice GAM instaladas con exito." -ForegroundColor Green
    } catch {
        Write-Host " [ERROR] Al ejecutar 'npm install' en WebUI." -ForegroundColor Red
        Pop-Location
        Exit 1
    }
    Pop-Location
} else {
    Write-Host " [OK] Carpeta 'node_modules' del Backoffice GAM detectada." -ForegroundColor Green
}

# --- 3. LANZAMIENTO DE SERVICIOS ---
Write-Host "`n[INFO] Lanzando servicios locales..." -ForegroundColor Yellow

# Lanzar Backend .NET
Write-Host " -> Arrancando backend en http://localhost:5273 (Consola independiente)..." -ForegroundColor Cyan
try {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "
        `$Host.UI.RawUI.WindowTitle = 'Banco Contactar - Backend API'
        Write-Host '==================================================' -ForegroundColor Green
        Write-Host '   BANCO CONTACTAR - BACKEND (WEB API)' -ForegroundColor Green
        Write-Host '==================================================' -ForegroundColor Green
        Write-Host 'Iniciando migracion y ejecucion del servidor...' -ForegroundColor Gray
        dotnet run --launch-profile http
    " -WorkingDirectory $BackendPath
    Write-Host " [OK] Proceso del Backend iniciado." -ForegroundColor Green
} catch {
    Write-Host " [ERROR] Al lanzar el proceso del Backend." -ForegroundColor Red
    Exit 1
}

# Lanzar Frontend Portal TNL
Write-Host " -> Arrancando Portal TNL en http://localhost:3050 (Consola independiente)..." -ForegroundColor Cyan
try {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "
        `$Host.UI.RawUI.WindowTitle = 'Banco Contactar - Portal TNL'
        Write-Host '==================================================' -ForegroundColor Cyan
        Write-Host '   BANCO CONTACTAR - FRONTEND (PORTAL TNL)' -ForegroundColor Cyan
        Write-Host '==================================================' -ForegroundColor Cyan
        Write-Host 'Lanzando servidor de desarrollo de Vite...' -ForegroundColor Gray
        npm run dev
    " -WorkingDirectory $FrontendPath
    Write-Host " [OK] Proceso del Portal TNL iniciado." -ForegroundColor Green
} catch {
    Write-Host " [ERROR] Al lanzar el proceso del Portal TNL." -ForegroundColor Red
    Exit 1
}

# Lanzar Backoffice GAM
Write-Host " -> Arrancando Backoffice GAM en http://localhost:3000 (Consola independiente)..." -ForegroundColor Cyan
try {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "
        `$Host.UI.RawUI.WindowTitle = 'Banco Contactar - Backoffice GAM'
        Write-Host '==================================================' -ForegroundColor Yellow
        Write-Host '   BANCO CONTACTAR - BACKOFFICE GAM (WEBUI)' -ForegroundColor Yellow
        Write-Host '==================================================' -ForegroundColor Yellow
        Write-Host 'Lanzando servidor de desarrollo de Vite...' -ForegroundColor Gray
        npm run dev
    " -WorkingDirectory $BackofficePath
    Write-Host " [OK] Proceso del Backoffice GAM iniciado." -ForegroundColor Green
} catch {
    Write-Host " [ERROR] Al lanzar el proceso del Backoffice GAM." -ForegroundColor Red
    Exit 1
}

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "      ¡TODOS LOS SERVICIOS FUERON INICIALIZADOS!        " -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "👉 Portal del Frontend: http://localhost:3050" -ForegroundColor Yellow
Write-Host "👉 Backoffice GAM:     http://localhost:3000" -ForegroundColor Yellow
Write-Host "👉 API de Backend:       http://localhost:5273" -ForegroundColor Yellow
Write-Host "👉 Documentacion API:   http://localhost:5273/scalar/v1" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "`nPodes cerrar esta consola principal. Los servicios seguiran corriendo en sus ventanas correspondientes." -ForegroundColor Gray
