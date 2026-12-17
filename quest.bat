@echo off
title BludTag - Quest link
echo.
echo  1) Start the game server first (double-click start.bat and leave it open).
echo  2) Plug the Quest in with USB and put the headset on, accept "Allow USB debugging".
echo.
where adb >nul 2>nul
if errorlevel 1 (
  echo  adb was not found. Install "Android platform-tools" from developer.android.com, or use the
  echo  Meta Quest Developer Hub (it includes adb), then run this file again.
  echo.
  pause
  exit /b
)
adb devices
adb reverse tcp:8080 tcp:8080
echo.
echo  Done. In the Quest browser open:  http://localhost:8080   then tap ENTER VR.
echo.
pause
