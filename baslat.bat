@echo off
setlocal
cd /d "%~dp0" || goto failed

where npm.cmd >nul 2>&1 || (
    echo Node.js ve npm bulunamadi.
    goto failed
)

if not exist "node_modules\astro\bin\astro.mjs" (
    call npm.cmd ci || goto failed
)

call npm.cmd run build
if errorlevel 1 goto failed

powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$project=[IO.Path]::GetFullPath((Get-Location).Path).TrimEnd('\'); $astro=Join-Path $project 'node_modules\astro\bin\astro.mjs'; $url='http://127.0.0.1:4321/'; function Test-ProjectServer($id) { $p=Get-CimInstance Win32_Process -Filter ('ProcessId = '+$id); return $p -and $p.Name -eq 'node.exe' -and $p.CommandLine.IndexOf($astro,[StringComparison]::OrdinalIgnoreCase) -ge 0 -and $p.CommandLine -match '\bpreview\b' -and $p.CommandLine -match '--port 4321' }; try { $ports=@(Get-NetTCPConnection -LocalPort 4321 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique); if($ports.Count) { foreach($id in $ports) { if(!(Test-ProjectServer $id)) { throw '4321 portu bu projeye ait olmayan bir süreç tarafından kullanılıyor; süreç kapatılmadı.' } }; $response=Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3; if($response.StatusCode -ne 200) { throw 'Proje önizleme sunucusu başarılı yanıt vermedi.' }; Start-Process $url; exit 0 }; $argumentLine='\"'+$astro+'\" preview --host 127.0.0.1 --port 4321 --strictPort'; $server=Start-Process -FilePath node.exe -ArgumentList $argumentLine -WorkingDirectory $project -WindowStyle Hidden -PassThru; for($i=0; $i -lt 30 -and !$server.HasExited; $i++) { try { $response=Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 1; $owners=@(Get-NetTCPConnection -LocalPort 4321 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique); if($response.StatusCode -eq 200 -and $owners -contains $server.Id -and (Test-ProjectServer $server.Id)) { Start-Process $url; exit 0 } } catch { }; Start-Sleep -Milliseconds 500 }; throw 'Proje önizleme sunucusu zamanında başlamadı veya port sahipliği doğrulanamadı.' } catch { Write-Error $_; exit 1 }"
if not errorlevel 1 exit /b 0

:failed
echo Site baslatilamadi. Yukaridaki hatalari kontrol edin.
pause
exit /b 1
