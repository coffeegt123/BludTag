# Fallback web server for Windows PCs without Python (uses PowerShell only).
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8080
$mime = @{
  '.html'='text/html'; '.js'='text/javascript'; '.mjs'='text/javascript'; '.css'='text/css'; '.json'='application/json';
  '.webmanifest'='application/manifest+json'; '.png'='image/png'; '.jpg'='image/jpeg'; '.svg'='image/svg+xml';
  '.glb'='model/gltf-binary'; '.ogg'='audio/ogg'; '.wav'='audio/wav'; '.wasm'='application/wasm';
  '.bin'='application/octet-stream'; '.bvh'='application/octet-stream'
}
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$port/")
$l.Start()
Write-Host ""
Write-Host "  BludTag is running at http://localhost:$port/"
Write-Host "  Leave this window open while you play. Close it to stop."
Write-Host ""
Start-Process "http://localhost:$port/"
while ($l.IsListening) {
  $ctx = $l.GetContext()
  try {
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if ($path.EndsWith('/')) { $path += 'index.html' }
    $full = [IO.Path]::GetFullPath((Join-Path $root ($path.TrimStart('/').Replace('/', '\'))))
    if (-not $full.StartsWith($root) -or -not (Test-Path -LiteralPath $full -PathType Leaf)) {
      $ctx.Response.StatusCode = 404
    } else {
      $ext = [IO.Path]::GetExtension($full).ToLower()
      if ($mime.ContainsKey($ext)) { $ctx.Response.ContentType = $mime[$ext] } else { $ctx.Response.ContentType = 'application/octet-stream' }
      $ctx.Response.Headers.Add('Cache-Control', 'no-cache')
      $fs = [IO.File]::OpenRead($full)
      $ctx.Response.ContentLength64 = $fs.Length
      if ($ctx.Request.HttpMethod -ne 'HEAD') { $fs.CopyTo($ctx.Response.OutputStream) }
      $fs.Close()
    }
  } catch { }
  try { $ctx.Response.Close() } catch { }
}
