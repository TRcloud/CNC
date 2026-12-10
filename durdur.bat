@echo off
setlocal
cd /d "%~dp0" || goto failed

powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$project=[IO.Path]::GetFullPath((Get-Location).Path).TrimEnd('\'); $astro=Join-Path $project 'node_modules\astro\bin\astro.mjs'; try { if(!(Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue)) { throw 'Get-NetTCPConnection PowerShell komutu kullanılamıyor.' }; $ports=@(Get-NetTCPConnection -LocalPort 4321 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique); if(!$ports.Count) { Write-Output '4321 portunda çalışan bir sunucu yok.'; exit 0 }; $targets=@(); foreach($id in $ports) { $p=Get-CimInstance Win32_Process -Filter ('ProcessId = '+$id); if(!$p -or $p.Name -ne 'node.exe' -or $p.CommandLine.IndexOf($astro,[StringComparison]::OrdinalIgnoreCase) -lt 0 -or $p.CommandLine -notmatch '\bpreview\b' -or $p.CommandLine -notmatch '--port 4321') { throw '4321 portundaki süreç bu projeye ait Astro önizlemesi değil; hiçbir süreç kapatılmadı.' }; $targets+= [int]$id }; foreach($id in $targets) { Stop-Process -Id $id -ErrorAction Stop }; Write-Output 'Bu projeye ait Astro önizleme sunucusu durduruldu.' } catch { Write-Error $_; exit 1 }"
if not errorlevel 1 exit /b 0

:failed
echo Sunucu durdurulamadi. Portu kullanan surecin bu projeye ait oldugunu kontrol edin.
exit /b 1
