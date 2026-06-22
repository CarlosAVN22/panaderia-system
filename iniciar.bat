@echo off
start "Panaderia Backend" cmd /k "cd backend && npm run dev"
start "Panaderia Frontend" cmd /k "cd frontend && npm run dev"
