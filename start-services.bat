@echo off
TITLE Lanzador de Servicios - Banco Contactar
echo ========================================================
echo     LANZANDO SERVICIOS DE GESTION DE USUARIOS...
echo ========================================================
echo Ejecutando script principal en PowerShell con directiva Bypass...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-services.ps1"
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Hubo un problema al inicializar los servicios.
    pause
)
