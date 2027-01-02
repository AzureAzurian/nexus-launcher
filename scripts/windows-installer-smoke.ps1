param(
    [string]$BundleRoot = "src-tauri/target/release/bundle",
    [int]$LaunchTrials = 3,
    [int]$WindowTimeoutSeconds = 60,
    [int]$StabilitySeconds = 10
)

$ErrorActionPreference = "Stop"
$reportPath = Join-Path $env:GITHUB_WORKSPACE "windows-startup-report.json"
$results = [System.Collections.Generic.List[object]]::new()
$installed = [System.Collections.Generic.List[object]]::new()

function Invoke-InstallerProcess {
    param([string]$FilePath, [string[]]$Arguments, [string]$Description)
    Write-Host "==> $Description"
    $process = Start-Process -FilePath $FilePath -ArgumentList $Arguments -Wait -PassThru
    if ($process.ExitCode -notin @(0, 3010)) {
        throw "$Description failed with exit code $($process.ExitCode)."
    }
}

function Find-InstalledExecutable {
    param([string]$InstallerType, [string]$InstallDir)

    $appPath = Join-Path $InstallDir "nexus-launcher.exe"
    if (Test-Path $appPath) { return $appPath }

    if ($InstallerType -eq "MSI") {
        $uninstallRoots = @(
            "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
            "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
        )
        $entry = Get-ItemProperty $uninstallRoots -ErrorAction SilentlyContinue |
            Where-Object { $_.DisplayName -like "NEXUS Link*" } |
            Select-Object -First 1

        if ($entry -and $entry.InstallLocation) {
            $candidate = Join-Path $entry.InstallLocation "nexus-launcher.exe"
            if (Test-Path $candidate) { return $candidate }
        }

        $candidate = Get-ChildItem "$env:ProgramFiles" -Filter "nexus-launcher.exe" -File -Recurse -ErrorAction SilentlyContinue |
            Select-Object -First 1
        if ($candidate) { return $candidate.FullName }
    }

    throw "$InstallerType installation completed but nexus-launcher.exe could not be located."
}

function Install-Package {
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

    $appPath = Find-InstalledExecutable -InstallerType $InstallerType -InstallDir $installDir
    $installed.Add([pscustomobject]@{
        Type = $InstallerType
        InstallerPath = $InstallerPath
        InstallDir = $installDir
        AppPath = $appPath
    })
    Write-Host "Located $InstallerType application at: $appPath"
}

function Measure-Startup {
    param([object]$Package, [int]$Trial)

    Write-Host "==> $($Package.Type) startup measurement $Trial/$LaunchTrials"
    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    $app = Start-Process -FilePath $Package.AppPath -PassThru
    $windowReady = $false

    while ($timer.Elapsed.TotalSeconds -lt $WindowTimeoutSeconds) {
        Start-Sleep -Milliseconds 100
        try {
            $app.Refresh()
            if ($app.HasExited) {
                throw "NEXUS Link exited before its main window appeared (exit code $($app.ExitCode))."
            }
            if ($app.MainWindowHandle -ne [IntPtr]::Zero) {
                $windowReady = $true
                break
            }
        } catch {
            if ($_.Exception.Message -like "NEXUS Link exited*") { throw }
        }
    }

    if (-not $windowReady) {
        Stop-Process -Id $app.Id -Force -ErrorAction SilentlyContinue
        throw "Timed out after $WindowTimeoutSeconds seconds waiting for the NEXUS Link main window."
    }

    $timer.Stop()
    $windowReadyMs = [math]::Round($timer.Elapsed.TotalMilliseconds, 1)

    # Keep the window alive to catch immediate crashes and collect steady-state
    # process metrics. This is a window-creation timing, not a pixel/interaction test.
    Start-Sleep -Seconds $StabilitySeconds
    $app.Refresh()
    if ($app.HasExited) {
        throw "NEXUS Link exited during the $StabilitySeconds-second stability period."
    }

    $metrics = [pscustomobject]@{
        Installer = $Package.Type
        Trial = $Trial
        WindowReadyMilliseconds = $windowReadyMs
        StabilitySeconds = $StabilitySeconds
        ProcessId = $app.Id
        MainWindowTitle = $app.MainWindowTitle
        WorkingSetMiB = [math]::Round($app.WorkingSet64 / 1MB, 1)
        PrivateMemoryMiB = [math]::Round($app.PrivateMemorySize64 / 1MB, 1)
        CpuSeconds = [math]::Round($app.TotalProcessorTime.TotalSeconds, 2)
        StayedRunning = $true
    }
    $results.Add($metrics)
    Write-Host ("RESULT: {0} trial {1}: main window in {2} ms; working set {3} MiB; private memory {4} MiB." -f $Package.Type, $Trial, $windowReadyMs, $metrics.WorkingSetMiB, $metrics.PrivateMemoryMiB)

    Stop-Process -Id $app.Id -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

function Uninstall-Package {
    param([object]$Package)

    if ($Package.Type -eq "NSIS") {
        $uninstaller = Join-Path $Package.InstallDir "uninstall.exe"
        if (-not (Test-Path $uninstaller)) { throw "NSIS uninstaller was not found at $uninstaller." }
        Invoke-InstallerProcess -FilePath $uninstaller -Arguments @("/S") -Description "Uninstall NSIS package silently"
    } else {
        $quotedInstaller = '"' + $Package.InstallerPath + '"'
        Invoke-InstallerProcess -FilePath "msiexec.exe" -Arguments @("/x", $quotedInstaller, "/qn", "/norestart") -Description "Uninstall MSI package silently"
    }
    if (Test-Path $Package.InstallDir) {
        Remove-Item $Package.InstallDir -Recurse -Force -ErrorAction SilentlyContinue
    }
    Write-Host "PASS: $($Package.Type) uninstall completed after startup data collection."
}

$nsis = Get-ChildItem (Join-Path $BundleRoot "nsis") -Filter "*.exe" -File | Select-Object -First 1
$msi = Get-ChildItem (Join-Path $BundleRoot "msi") -Filter "*.msi" -File | Select-Object -First 1
if (-not $nsis) { throw "NSIS installer was not found under $BundleRoot/nsis." }
if (-not $msi) { throw "MSI installer was not found under $BundleRoot/msi." }

try {
    Install-Package -InstallerType "NSIS" -InstallerPath $nsis.FullName
    Install-Package -InstallerType "MSI" -InstallerPath $msi.FullName

    foreach ($package in $installed) {
        for ($trial = 1; $trial -le $LaunchTrials; $trial++) {
            Measure-Startup -Package $package -Trial $trial
        }
    }
}
finally {
    $report = [pscustomobject]@{
        Product = "NEXUS Link"
        GeneratedAtUtc = (Get-Date).ToUniversalTime().ToString("o")
        RunnerOS = [System.Environment]::OSVersion.VersionString
        Measurement = "Process start to Windows main-window handle availability; not first rendered frame or confirmed UI interactivity."
        LaunchTrialsPerInstaller = $LaunchTrials
        StabilitySecondsPerTrial = $StabilitySeconds
        Results = @($results)
    }
    $report | ConvertTo-Json -Depth 6 | Set-Content -Path $reportPath -Encoding utf8
    Write-Host "Startup benchmark report saved to $reportPath"

    foreach ($package in $installed) {
        try { Uninstall-Package -Package $package }
        catch { Write-Warning "Uninstall failed for $($package.Type): $_" }
    }
}

if ($results.Count -ne ($LaunchTrials * 2)) {
    throw "Expected $($LaunchTrials * 2) startup measurements, but collected $($results.Count)."
}

Write-Host "All Windows installer startup measurements and uninstall checks completed."
