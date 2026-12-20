@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title Publicar - Asignaciones del Salon

echo.
echo ==============================================
echo   Publicar Asignaciones del Salón del Reino
echo ==============================================
echo.

rem ---------- 1. Herramientas ----------
where git >nul 2>&1 || (echo No encuentro git. Instalalo desde git-scm.com & goto :fin)
where node >nul 2>&1 || (echo No encuentro Node.js. Instalalo desde nodejs.org & goto :fin)

rem ---------- 2. Que hay para publicar ----------
git fetch -q origin
set PEND=0
for /f %%c in ('git rev-list --count origin/main..HEAD') do set PEND=%%c
set ATRAS=0
for /f %%c in ('git rev-list --count HEAD..origin/main') do set ATRAS=%%c
if not "%ATRAS%"=="0" (
  echo En GitHub hay %ATRAS% cambio^(s^) que no tenes en esta PC.
  echo Antes de publicar, traelos con:  git pull
  goto :fin
)

set FN=0
set REGLAS=0
if /i "%~1"=="funciones" set FN=1
for /f "delims=" %%f in ('git diff --name-only origin/main..HEAD -- push-salon-2026/functions') do set FN=1
for /f "delims=" %%f in ('git diff --name-only origin/main..HEAD -- push-salon-2026/firestore.rules push-salon-2026/storage.rules') do set REGLAS=1

if "%PEND%"=="0" if "%FN%"=="0" (
  echo No hay nada nuevo para publicar: GitHub ya tiene todo lo de esta PC.
  echo ^(Si queres volver a subir las funciones igual:  publicar.bat funciones^)
  goto :fin
)

set SINGUARDAR=0
for /f "delims=" %%f in ('git status --porcelain --untracked-files=no') do set SINGUARDAR=1
if "%SINGUARDAR%"=="1" (
  echo OJO: hay archivos modificados sin commit. Esos NO se publican:
  git status --short --untracked-files=no
  echo.
)

rem ---------- 3. Pruebas ----------
echo Corriendo las pruebas de la vista...
node tests\ver.test.js > "%TEMP%\asig-ver.txt" 2>&1
if errorlevel 1 (
  type "%TEMP%\asig-ver.txt" | findstr /c:"❌" /c:"Error"
  echo.
  echo Fallaron pruebas de la vista. No publico nada.
  goto :fin
)
for /f "delims=" %%l in ('findstr /c:"pruebas OK" "%TEMP%\asig-ver.txt"') do echo   %%l

echo Corriendo las pruebas de las funciones...
pushd push-salon-2026\functions
node test-diff.js > "%TEMP%\asig-fn.txt" 2>&1
set ERRFN=!errorlevel!
popd
findstr /c:"HAY FALLAS" "%TEMP%\asig-fn.txt" >nul && set ERRFN=1
if not "%ERRFN%"=="0" (
  type "%TEMP%\asig-fn.txt" | findstr /c:"FALLA"
  echo.
  echo Fallaron pruebas de las funciones. No publico nada.
  goto :fin
)
for /f "delims=" %%l in ('findstr /c:"pruebas OK" "%TEMP%\asig-fn.txt"') do echo   %%l
if "%REGLAS%"=="1" (
  echo Corriendo las pruebas de las reglas del servidor ^(emuladores, tarda un poco^)...
  pushd push-salon-2026\pruebas-reglas
  call npm test > "%TEMP%\asig-reglas.txt" 2>&1
  set ERRR=!errorlevel!
  popd
  if not "!ERRR!"=="0" (
    type "%TEMP%\asig-reglas.txt" | findstr /c:"❌" /c:"Error"
    echo.
    echo Fallaron pruebas de las reglas. No publico nada.
    goto :fin
  )
  for /f "delims=" %%l in ('findstr /c:" OK, " "%TEMP%\asig-reglas.txt"') do echo   %%l
)
echo.

rem ---------- 4. Resumen y confirmacion ----------
if not "%PEND%"=="0" (
  echo Se van a publicar estos cambios:
  git log --oneline origin/main..HEAD
  echo.
)
if "%FN%"=="1" echo + Se suben las funciones en la nube ^(firebase deploy --only functions^)
if "%REGLAS%"=="1" echo + Se suben las reglas de Firestore y Storage
echo.
choice /c SN /m "¿Publicar ahora? (S = si, N = no)"
if errorlevel 2 (echo No se publico nada. & goto :fin)
echo.

rem ---------- 5. Publicar ----------
if not "%PEND%"=="0" (
  echo Subiendo a GitHub...
  git push
  if errorlevel 1 (echo. & echo No se pudo subir a GitHub. Revisa el mensaje de arriba. & goto :fin)
  echo La app y la vista se actualizan en GitHub Pages en 1 o 2 minutos.
  echo.
)
if "%FN%"=="1" (
  where firebase >nul 2>&1 || (echo No encuentro firebase. Instalalo con:  npm install -g firebase-tools & goto :fin)
  echo Subiendo las funciones en la nube ^(tarda unos minutos^)...
  pushd push-salon-2026
  call firebase deploy --only functions
  set ERRD=!errorlevel!
  popd
  if not "!ERRD!"=="0" (echo. & echo Fallo la subida de las funciones. Revisa el mensaje de arriba. & goto :fin)
)
if "%REGLAS%"=="1" (
  pushd push-salon-2026
  call firebase deploy --only firestore:rules,storage
  popd
)
echo.
echo ==============================================
echo   Listo: todo publicado.
echo ==============================================

:fin
echo.
pause
endlocal
