@echo off
echo Instalando dependencias del backend...
cd backend
call npm install
cd ..
echo Instalando dependencias del frontend...
cd frontend
call npm install
cd ..
echo.
echo Listo. Ahora puedes ejecutar iniciar.bat
pause
