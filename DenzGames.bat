@echo off
setlocal
set "DENZGAMES_PROJECT=%~dp0project"
cd /d "%DENZGAMES_PROJECT%" || (
    echo Folder project DenzGames tidak ditemukan.
    pause
    exit /b 1
)

:: 1. Cek rilis mandiri di folder artifacts (paling cepat & stabil)
if exist "%DENZGAMES_PROJECT%\artifacts\launcher-win-x64\DenzGames.Launcher.exe" (
    start "" /d "%DENZGAMES_PROJECT%" "%DENZGAMES_PROJECT%\artifacts\launcher-win-x64\DenzGames.Launcher.exe"
    exit /b 0
)

:: 2. Cek build Release di folder bin
if exist "%DENZGAMES_PROJECT%\launcher\DenzGames.Launcher\bin\Release\net8.0-windows\win-x64\DenzGames.Launcher.exe" (
    start "" /d "%DENZGAMES_PROJECT%" "%DENZGAMES_PROJECT%\launcher\DenzGames.Launcher\bin\Release\net8.0-windows\win-x64\DenzGames.Launcher.exe"
    exit /b 0
)

:: 3. Cek build Debug di folder bin
if exist "%DENZGAMES_PROJECT%\launcher\DenzGames.Launcher\bin\Debug\net8.0-windows\DenzGames.Launcher.exe" (
    start "" /d "%DENZGAMES_PROJECT%" "%DENZGAMES_PROJECT%\launcher\DenzGames.Launcher\bin\Debug\net8.0-windows\DenzGames.Launcher.exe"
    exit /b 0
)

:: 4. Fallback jika executable belum di-build
echo Menyiapkan dan menjalankan DenzGames Launcher...
dotnet run --project "%DENZGAMES_PROJECT%\launcher\DenzGames.Launcher\DenzGames.Launcher.csproj"
