@echo off
rem Doble clic despues de meter o quitar canciones: apunta en lista.js las que hay en esta carpeta y sus subcarpetas
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$r=(Get-Location).Path.Length+1; $f=@(Get-ChildItem -Recurse -File | Where-Object { $_.Extension -match '^\.(mp3|ogg|opus|m4a|aac|wav|flac)$' } | Sort-Object FullName | ForEach-Object { $_.FullName.Substring($r).Replace('\','/') }); $j=if($f.Count){ConvertTo-Json -InputObject $f -Compress}else{'[]'}; [IO.File]::WriteAllText((Join-Path (Get-Location).Path 'lista.js'), 'const MUSICA = '+$j+';', (New-Object Text.UTF8Encoding $false)); Write-Host ($f.Count.ToString()+' canciones apuntadas')"
if not "%1"=="auto" timeout /t 3 >nul
