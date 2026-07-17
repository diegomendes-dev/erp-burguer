@echo off
TITLE SISTEMA BURGUER HOUSE
COLOR 0A

echo ==========================================
echo      INICIANDO SISTEMA...
echo ==========================================
echo.
echo 1. Iniciando Banco de Dados...
cd backend
start /min cmd /k "node server.js"

echo 2. Aguardando sistema carregar...
timeout /t 5 /nobreak >nul

echo 3. Abrindo navegador...
start http://localhost:3000

echo.
echo SISTEMA ONLINE! 
echo Pode minimizar esta janela.
echo.
exit