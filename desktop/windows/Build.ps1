# Build on 64-bit Windows 10 / 11 with .NET Framework 4.8. Only the first run needs NuGet.
param(
    [string]$OutDir = (Join-Path $PSScriptRoot "release"),
    [string]$Package = (Join-Path $PSScriptRoot "WebView2.nupkg")
)
$ErrorActionPreference = 'Stop'
$version = '1.0.4370.26'
$expectedHash = '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4'
$compiler = Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler)) { throw "Install .NET Framework 4.8 for x64 Windows." }
if (!(Test-Path -LiteralPath $Package)) {
    $url = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg"
    Invoke-WebRequest -Uri $url -OutFile $Package -UseBasicParsing
}
if ((Get-FileHash -LiteralPath $Package -Algorithm SHA256).Hash -ne $expectedHash) {
    throw 'Unexpected WebView2 package hash. Build stopped.'
}
$lib = Join-Path $OutDir 'WebView2'
New-Item -Path $lib -ItemType Directory -Force | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Package).Path)
try {
    foreach ($name in @('lib/net462/Microsoft.Web.WebView2.Core.dll', 'lib/net462/Microsoft.Web.WebView2.WinForms.dll', 'runtimes/win-x64/native/WebView2Loader.dll', 'LICENSE.txt', 'NOTICE.txt')) {
        $item = $zip.GetEntry($name)
        $dest = Join-Path $lib $item.Name
        [IO.Compression.ZipFileExtensions]::ExtractToFile($item, $dest, $true)
    }
} finally { $zip.Dispose() }
$exe = Join-Path $OutDir 'Tripscape.exe'
$refs = @('/reference:System.Drawing.dll', '/reference:System.Windows.Forms.dll',
          "/reference:$lib\Microsoft.Web.WebView2.Core.dll", "/reference:$lib\Microsoft.Web.WebView2.WinForms.dll")
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /debug- @refs "/out:$exe" "/win32icon:$PSScriptRoot\app.ico" "/win32manifest:$PSScriptRoot\app.manifest" "$PSScriptRoot\Launcher.cs"
if ($LASTEXITCODE -ne 0) { throw 'Compilation failed.' }
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'app.config') -Destination "$exe.config" -Force
Write-Output "Built $exe. Keep WebView2 and Tripscape.exe.config beside it."
