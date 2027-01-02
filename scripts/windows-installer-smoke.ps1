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

    if ($InstallerType -eq "MSI" -and -not (Test-Path $appPath)) {
        # Tauri's MSI may use its own Program Files directory instead of the
        # NSIS-style custom path. Discover the installed executable.
        $uninstallRoots = @(
            "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
            "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
        )
        $entry = Get-ItemProperty $uninstallRoots -ErrorAction SilentlyContinue |
            Where-Object { $_.DisplayName -like "NEXUS Link*" } |
            Select-Object -First 1

        if ($entry -and $entry.InstallLocation) {
            $candidate = Join-Path $entry.InstallLocation "nexus-launcher.exe"
            if (Test-Path $candidate) { $appPath = $candidate }
        }

        if (-not (Test-Path $appPath)) {
            $candidate = Get-ChildItem "$env:ProgramFiles" -Filter "nexus-launcher.exe" -File -Recurse -ErrorAction SilentlyContinue |
                Select-Object -First 1
            if ($candidate) { $appPath = $candidate.FullName }
        }
    }

    if (-not (Test-Path $appPath)) {
        throw "$InstallerType installation completed but the app executable could not be located. Checked: $appPath"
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
