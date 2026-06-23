@echo off
echo ===================================================
echo Iniciando o Sistema Axial Filament (Teleprompter)
echo ===================================================
echo.

cd web
echo Instalando dependencias pendentes (se houver)...
call npm install

echo.
echo Iniciando o servidor web em segundo plano...
start /min cmd /k "title Servidor Axial Filament && npm run dev"

echo.
echo Iniciando o Remotion Studio em segundo plano...
start /min cmd /k "title Remotion Studio && cd ../tools/render-engine && npm run dev"

echo.
echo Aguardando o servidor iniciar para abrir o navegador...
timeout /t 5 /nobreak >nul

start chrome "http://localhost:3000"

exit
