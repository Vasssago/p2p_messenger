$ErrorActionPreference = "Stop"

$iconPath = "c:\Users\User\Documents\rust\project_p2p_messenger\src-tauri\icons\icon.ico"
$iconDir = Split-Path -Path $iconPath -Parent
if (-not (Test-Path $iconDir)) {
  New-Item -Path $iconDir -ItemType Directory | Out-Null
}

Add-Type -AssemblyName System.Drawing

$bitmap = New-Object System.Drawing.Bitmap 16,16
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.Clear([System.Drawing.Color]::FromArgb(0,198,179))
$brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(241,124,13))
$graphics.FillEllipse($brush, 2, 2, 12, 12)

$icon = [System.Drawing.Icon]::FromHandle($bitmap.GetHicon())
$stream = [System.IO.File]::Open($iconPath, [System.IO.FileMode]::Create)
$icon.Save($stream)
$stream.Close()

$brush.Dispose()
$graphics.Dispose()
$icon.Dispose()
$bitmap.Dispose()
