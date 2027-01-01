@echo off
chcp 65001 >nul
cd /d "%~dp0"
title RATATAI - Expo

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js не найден. Установите версию LTS с https://nodejs.org и запустите этот файл снова.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Первая установка зависимостей, это займёт несколько минут...
  call npm ci
  if errorlevel 1 (
    echo Установка не удалась. Пришлите текст ошибки выше.
    pause
    exit /b 1
  )
)

echo.
echo Когда появится QR-код, наведите на него камеру iPhone и откройте ссылку в Expo Go.
echo Телефон и компьютер должны быть в одной сети Wi-Fi.
echo Чтобы остановить, нажмите Ctrl+C.
echo.
call npx expo start %*
pause
