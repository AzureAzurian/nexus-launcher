param(
    [string]$BundleRoot = "src-tauri/target/release/bundle"
)

$ErrorActionPreference = "Stop"

function Invoke-InstallerProcess {
    param([string]$FilePath, [string[]]$Arguments, [string]$Description)
    Write-Host "==> $Description"
    $process = Start-Process -FilePath $FilePath -ArgumentList $Arguments -Wait -PassThru
    if ($process.ExitCode -notin @(0, 3010)) {
        throw "$Description failed with exit code $($process.ExitCode)."
    }
}

function Test-InstalledApplication {
    param([string]$InstallerType, [string]$InstallerPath)

    $installDir = Join-Path $env:RUNNER_TEMP "NEXUS-Link-$InstallerType"
    if (Test-Path $installDir) { Remove-Item $installDir -Recurse -Force }

    if ($InstallerType -eq "NSIS") {
        Invoke-InstallerProcess -FilePath $InstallerPath -Arguments @("/S", "/D=$installDir") -Description "Install NSIS package silently"
    } else {
        $quotedInstaller = '"' + $InstallerPath + '"'
        $quotedInstallDir = 'INSTALLDIR="' + $installDir + '"'
        Invoke-InstallerProcess -FilePath "msiexec.exe" -Arguments @("/i", $quotedInstaller, "/qn", "/norestart", $quotedInstallDir) -Description "Install MSI package silently"
    }

    $appPath = Join-Path $installDir "nexus-launcher.exe"
    if (-not (Test-Path $appPath)) {
        throw "$InstallerType installation completed but the expected app executable was not found at $appPath."
    }

    Write-Host "==> Launch installed NEXUS Link executable"
    $app = Start-Process -FilePath $appPath -PassThru
    Start-Sleep -Seconds 8
    $app.Refresh()
    if ($app.HasExited) {
        throw "NEXUS Link exited during the 8-second launch smoke test (exit code $($app.ExitCode))."
    }

    Write-Host "NEXUS Link remained running for 8 seconds (PID $($app.Id))."
    Stop-Process -Id $app.Id -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2

    if ($InstallerType -eq "NSIS") {
        $uninstaller = Join-Path $installDir "uninstall.exe"
        if (-not (Test-Path $uninstaller)) { throw "NSIS uninstaller was not found at $uninstaller." }
        Invoke-InstallerProcess -FilePath $uninstaller -Arguments @("/S") -Description "Uninstall NSIS package silently"
    } else {
        $quotedInstaller = '"' + $InstallerPath + '"'
        Invoke-InstallerProcess -FilePath "msiexec.exe" -Arguments @("/x", $quotedInstaller, "/qn", "/norestart") -Description "Uninstall MSI package silently"
    }

    if (Test-Path $installDir) { Remove-Item $installDir -Recurse -Force -ErrorAction SilentlyContinue }
    Write-Host "PASS: $InstallerType install, launch, and uninstall smoke test."
}

$nsis = Get-ChildItem (Join-Path $BundleRoot "nsis") -Filter "*.exe" -File | Select-Object -First 1
$msi = Get-ChildItem (Join-Path $BundleRoot "msi") -Filter "*.msi" -File | Select-Object -First 1

if (-not $nsis) { throw "NSIS installer was not found under $BundleRoot/nsis." }
if (-not $msi) { throw "MSI installer was not found under $BundleRoot/msi." }

Test-InstalledApplication -InstallerType "NSIS" -InstallerPath $nsis.FullName
Test-InstalledApplication -InstallerType "MSI" -InstallerPath $msi.FullName

Write-Host "All Windows installer smoke tests passed."
