# Creates a self-signed HTTPS certificate so phones on your Wi-Fi can use the microphone.
# Usage (from the project folder):  npm run cert
# Output: certs\cert.pfx (password: ielts-local, or set CERT_PASS before running)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'certs'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$pass = if ($env:CERT_PASS) { $env:CERT_PASS } else { 'ielts-local' }

$names = @('localhost', $env:COMPUTERNAME)
$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -ExpandProperty IPAddress
$san = ($names | ForEach-Object { "DNS=$_" }) + ($ips | ForEach-Object { "IPAddress=$_" }) + @('IPAddress=127.0.0.1')
$ext = "2.5.29.17={text}" + ($san -join '&')

$cert = New-SelfSignedCertificate -Subject 'CN=IELTS Coach (local)' -TextExtension @($ext) -CertStoreLocation 'Cert:\CurrentUser\My' -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(2) -KeyAlgorithm RSA -KeyLength 2048
$pfx = Join-Path $out 'cert.pfx'
Export-PfxCertificate -Cert $cert -FilePath $pfx -Password (ConvertTo-SecureString $pass -AsPlainText -Force) | Out-Null
Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)" -ErrorAction SilentlyContinue

Write-Host "Created $pfx"
Write-Host "Covers: $($names -join ', '), $($ips -join ', ')"
Write-Host "Restart the app (npm start). It will also listen on https://<your-ip>:3443"
Write-Host "Your phone will warn that the certificate is not trusted - that's expected for a self-signed certificate on your own network. Choose 'Advanced' > 'Proceed'."
