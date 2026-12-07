[CmdletBinding()]
param(
    [string]$JavaHome = 'C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot',
    [string]$AndroidSdk = (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$androidDir = Join-Path $projectRoot 'android'
$keystore = Join-Path $env:LOCALAPPDATA 'AutoLog\signing\autolog-release.jks'
$artifact = Join-Path $projectRoot 'AutoLog-v1.0.0.apk'
$expectedCertificate = 'DC96316E9F231F15FA469668C0ECCC736300EF8CD054487DA4768220A37B4BF6'
$signingVariables = @(
    'AUTOLOG_RELEASE_STORE_FILE',
    'AUTOLOG_RELEASE_STORE_PASSWORD',
    'AUTOLOG_RELEASE_KEY_PASSWORD'
)

function Assert-File([string]$Path) {
    if (!(Test-Path -LiteralPath $Path -PathType Leaf)) {
        throw "Required file is missing: $Path"
    }
}

function Invoke-Checked([string]$Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed: $([IO.Path]::GetFileName($Program)) (exit $LASTEXITCODE)."
    }
}

foreach ($name in $signingVariables) {
    if ($null -ne [Environment]::GetEnvironmentVariable($name, 'Process')) {
        throw 'Start the build with no AutoLog release signing variables set.'
    }
}

$config = (Get-Content -LiteralPath (Join-Path $projectRoot 'app.json') -Raw | ConvertFrom-Json).expo
if ($config.name -cne 'AutoLog' -or $config.android.package -cne 'com.hik0lai.autolog' -or
    $config.version -cne '1.0.0' -or $config.android.versionCode -ne 1 -or
    $config.plugins -cnotcontains './plugins/withAndroidReleaseSigning') {
    throw 'Unexpected AutoLog Expo release configuration.'
}
if (Test-Path -LiteralPath $artifact) {
    throw 'AutoLog-v1.0.0.apk already exists. Preserve it and run from a separate build checkout.'
}

$expo = Join-Path $projectRoot 'node_modules\expo\bin\cli'
$stagingScript = Join-Path $PSScriptRoot 'android-release-staging.init.gradle'
$java = Join-Path $JavaHome 'bin\java.exe'
$buildTools = Join-Path $AndroidSdk 'build-tools\37.0.0'
$aapt2 = Join-Path $buildTools 'aapt2.exe'
$apksigner = Join-Path $buildTools 'apksigner.bat'
$zipalign = Join-Path $buildTools 'zipalign.exe'
$ndkProperties = Join-Path $AndroidSdk 'ndk\27.1.12297006\source.properties'
$cmake = Join-Path $AndroidSdk 'cmake\3.30.5\bin\cmake.exe'
$platform = Join-Path $AndroidSdk 'platforms\android-37.0\android.jar'
foreach ($path in @($expo, $stagingScript, $java, $keystore, $aapt2, $apksigner, $zipalign, $ndkProperties, $cmake, $platform)) {
    Assert-File $path
}
if (!(Select-String -LiteralPath (Join-Path $JavaHome 'release') -Pattern '^JAVA_VERSION="17(?:\.|")' -Quiet)) {
    throw 'AutoLog release requires JDK 17.'
}
$node = (Get-Command node.exe -CommandType Application).Source
$drive = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($projectRoot))
Write-Host ('Build drive free space: {0:N2} GiB.' -f ($drive.AvailableFreeSpace / 1GB))

$appGradle = Join-Path $androidDir 'app\build.gradle'
if (Test-Path -LiteralPath $androidDir) {
    Assert-File $appGradle
    if (!(Select-String -LiteralPath $appGradle -Pattern '^// AutoLog Android release credentials$' -Quiet)) {
        throw 'Generated Android project already exists without AutoLog release signing. Use a fresh short-path checkout.'
    }
} else {
    # Expo prebuild can update run scripts even with --no-install.
    $manifestPath = Join-Path $projectRoot 'package.json'
    $manifestBytes = [IO.File]::ReadAllBytes($manifestPath)
    $manifestHash = (Get-FileHash -LiteralPath $manifestPath).Hash
    $dependencies = (Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json).dependencies.PSObject.Properties.Name
    Push-Location -LiteralPath $projectRoot
    try {
        Invoke-Checked $node @($expo, 'prebuild', '--platform', 'android', '--no-install', '--no-clean',
            '--skip-dependency-update', ($dependencies -join ','))
    } finally {
        Pop-Location
        if ((Get-FileHash -LiteralPath $manifestPath).Hash -ne $manifestHash) {
            [IO.File]::WriteAllBytes($manifestPath, $manifestBytes)
        }
    }
}

$gradle = Join-Path $androidDir 'gradlew.bat'
$wrapper = Join-Path $androidDir 'gradle\wrapper\gradle-wrapper.properties'
Assert-File $gradle
Assert-File $wrapper
$pluginPath = Join-Path $projectRoot 'plugins\withAndroidReleaseSigning.js'
Invoke-Checked $node @('-e', 'const fs=require(''node:fs''); const transform=require(process.argv[1]).transformAppBuildGradle; const source=fs.readFileSync(process.argv[2],''utf8''); if(transform(source)!==source) throw new Error(''AutoLog release signing was not applied.'');', $pluginPath, $appGradle)
$gradleSource = Get-Content -LiteralPath $appGradle -Raw
if ($gradleSource -cnotmatch '(?m)^\s*applicationId\s+[''"]com\.hik0lai\.autolog[''"]\s*$' -or
    $gradleSource -cnotmatch '(?m)^\s*versionName\s+[''"]1\.0\.0[''"]\s*$' -or
    $gradleSource -cnotmatch '(?m)^\s*versionCode\s+1\s*$' -or
    $gradleSource -cnotmatch '(?m)^\s*signingConfig signingConfigs\.release\s*$' -or
    @([regex]::Matches($gradleSource, '(?m)^\s*signingConfig signingConfigs\.debug\s*$')).Count -ne 1 -or
    !(Select-String -LiteralPath $wrapper -Pattern '^distributionUrl=.*gradle-9\.4\.1-bin\.zip$' -Quiet)) {
    throw 'Generated Android identity, release signing or Gradle version did not match the approved configuration.'
}

$toolEnvironment = @{
    JAVA_HOME = $JavaHome
    ANDROID_HOME = $AndroidSdk
    ANDROID_SDK_ROOT = $AndroidSdk
    NODE_ENV = 'production'
    Path = "$(Join-Path $JavaHome 'bin');$(Join-Path $AndroidSdk 'platform-tools');$env:Path"
}
$sha256 = [Security.Cryptography.SHA256]::Create()
try {
    $checkoutHash = [BitConverter]::ToString($sha256.ComputeHash([Text.Encoding]::UTF8.GetBytes($projectRoot))).Replace('-', '')
} finally {
    $sha256.Dispose()
}
$toolEnvironment.AUTOLOG_CMAKE_STAGE = Join-Path ([IO.Path]::GetTempPath()) "al-cxx-$($checkoutHash.Substring(0, 8))"
$previousEnvironment = @{}
$securePassword = $null
$passwordBuffer = [IntPtr]::Zero

try {
    foreach ($name in $toolEnvironment.Keys) {
        $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
        [Environment]::SetEnvironmentVariable($name, $toolEnvironment[$name], 'Process')
    }

    $securePassword = Read-Host 'AutoLog release keystore password' -AsSecureString
    if ($securePassword.Length -eq 0) {
        throw 'A keystore password is required.'
    }
    $passwordBuffer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    try {
        $passwordText = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordBuffer)
        [Environment]::SetEnvironmentVariable('AUTOLOG_RELEASE_STORE_FILE', $keystore, 'Process')
        [Environment]::SetEnvironmentVariable('AUTOLOG_RELEASE_STORE_PASSWORD', $passwordText, 'Process')
        [Environment]::SetEnvironmentVariable('AUTOLOG_RELEASE_KEY_PASSWORD', $passwordText, 'Process')
    } finally {
        $passwordText = $null
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordBuffer)
        $passwordBuffer = [IntPtr]::Zero
    }

    Push-Location -LiteralPath $androidDir
    try {
        Invoke-Checked $gradle @(':app:assembleRelease', '--console=plain', '--no-daemon',
            '--no-configuration-cache', '--max-workers=2', '--no-parallel', '--init-script', $stagingScript,
            '-Pandroid.builder.sdkDownload=false', '-Pandroid.cmakeVersion=3.30.5',
            '-Pexpo.android.cmakeObjectPathMax=240', '-PreactNativeArchitectures=arm64-v8a')
    } finally {
        Pop-Location
    }
} finally {
    foreach ($name in $signingVariables) {
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
    foreach ($name in $previousEnvironment.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')
    }
    if ($null -ne $securePassword) { $securePassword.Dispose() }
}

$apk = Join-Path $androidDir 'app\build\outputs\apk\release\app-release.apk'
Assert-File $apk
$badging = (Invoke-Checked $aapt2 @('dump', 'badging', $apk)) -join "`n"
if ($badging -cnotmatch "(?m)^package: name='com\.hik0lai\.autolog' versionCode='1' versionName='1\.0\.0'(?:\s|$)" -or
    $badging -cnotmatch "(?m)^native-code: 'arm64-v8a'[ \t]*$" -or
    $badging -match '(?m)^application-debuggable(?:\s|$)') {
    throw 'APK package, version, architecture or debuggable flag did not match the approved release.'
}

$hadJavaHome = [Environment]::GetEnvironmentVariable('JAVA_HOME', 'Process')
try {
    $env:JAVA_HOME = $JavaHome
    $verification = (Invoke-Checked $apksigner @('verify', '--verbose', '--print-certs', $apk)) -join "`n"
} finally {
    [Environment]::SetEnvironmentVariable('JAVA_HOME', $hadJavaHome, 'Process')
}
$fingerprints = @([regex]::Matches($verification, '(?im)certificate SHA-256 digest:\s*([0-9a-f:]+)') |
    ForEach-Object { $_.Groups[1].Value.Replace(':', '').ToUpperInvariant() } | Sort-Object -Unique)
if ($verification -notmatch '(?m)^Number of signers:\s*1\s*$' -or
    $fingerprints.Count -ne 1 -or $fingerprints[0] -cne $expectedCertificate) {
    throw 'APK certificate does not match the approved permanent AutoLog certificate.'
}

Invoke-Checked $zipalign @('-c', '-P', '16', '4', $apk)
[IO.File]::Copy($apk, $artifact, $false)
$apkHash = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash
if ((Get-FileHash -LiteralPath $artifact -Algorithm SHA256).Hash -cne $apkHash) {
    throw 'The copied artifact failed SHA-256 verification.'
}
Write-Host "Validated APK: $artifact"
Write-Host "SHA-256: $apkHash"
