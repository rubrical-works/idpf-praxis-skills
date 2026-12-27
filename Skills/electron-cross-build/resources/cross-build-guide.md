# Cross-Build Guide: Linux to Windows Electron Builds
Configuration examples are for electron-builder v26, the current stable line; notes mark what changes in v27 (prerelease).
## 1. Toolchain Setup
### Wine Installation
Wine is needed on Linux for Windows-specific build steps, such as editing the executable's icon and version metadata. It is not needed for file-based code signing (section 6). electron-builder uses the Wine installed on the host; by default it does not download one.
```bash
# Ubuntu/Debian
sudo dpkg --add-architecture i386
sudo apt update
sudo apt install -y wine wine32 wine64

# Initialize Wine prefix
wineboot --init
```
Verify installation:
```bash
wine --version
```
### Docker-Based Builds
Docker eliminates host dependency management. Use the electron-builder images on the GitHub Container Registry. The old Docker Hub repository, `electronuserland/builder`, is no longer updated.
```bash
# Basic build with Wine support
docker run --rm \
  -v "$(pwd):/project" \
  -w /project \
  ghcr.io/electron-userland/builder:wine \
  bash -c "npm ci && npx electron-builder --win --x64"

# Multi-platform build
docker run --rm \
  -v "$(pwd):/project" \
  -w /project \
  ghcr.io/electron-userland/builder:wine \
  bash -c "npm ci && npx electron-builder --linux --win"
```
Available Docker images (`ghcr.io/electron-userland/builder:<tag>`):
| Tag | Use Case |
|-----|----------|
| `wine` | Windows builds from Linux |
| `wine-mono` | Squirrel.Windows builds (adds Mono) |
| `wine-chrome` | Headless Electron testing (Chrome and xvfb) |
`wine`, `wine-mono` and `wine-chrome` move with every image release. For reproducible builds, pin a digest (or a versioned tag from the registry's tag list):
```bash
docker pull ghcr.io/electron-userland/builder:wine
docker inspect --format='{{index .RepoDigests 0}}' ghcr.io/electron-userland/builder:wine
# then use: ghcr.io/electron-userland/builder@sha256:<digest>
```
### NSIS
electron-builder downloads its own NSIS bundle, including a Linux `makensis`, so a system `nsis` package is not used. To supply a different build, set `toolsets.nsis`; v26 also reads the `ELECTRON_BUILDER_NSIS_DIR` environment variable.
## 2. electron-builder Configuration
### Basic Cross-Platform Config
```yaml
# electron-builder.yml
appId: com.example.myapp
productName: MyApp

linux:
  target:
    - AppImage
    - deb
  category: Utility

win:
  target:
    - target: nsis
      arch:
        - x64
  icon: build/icon.ico
  signtoolOptions:
    publisherName: "Your Company"  # v27: win.sign.publisherName, as a distinguished name
```
Installer options are in [section 5](#5-windows-installer-generation-nsis). Electron 44 removed 32-bit Windows, so add an `ia32` arch only for Electron 43 or lower (that line reaches end of life in January 2027).
### Build Commands
```bash
# Build only Windows from Linux
npx electron-builder --win --x64

# Build both Linux and Windows
npx electron-builder --linux --win

# Build with specific config
npx electron-builder --win --x64 --config electron-builder.yml
```
### Platform-Specific Files
Place platform-specific resources in the `build/` directory:
```
build/
  icon.ico           # Windows
  icon.png           # Linux (256x256 minimum)
  installerSidebar.bmp  # NSIS sidebar (164x314)
```
## 3. Electron Forge Configuration
### Makers for Windows from Linux
```javascript
// forge.config.js
module.exports = {
  packagerConfig: {
    icon: './build/icon', // No extension - Forge adds per platform
  },
  makers: [
    // ZIP maker works on all platforms without Wine
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32', 'linux'],
    },
    // Squirrel maker requires Wine and Mono on Linux
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'MyApp',
        setupIcon: './build/icon.ico',
      },
      platforms: ['win32'],
    },
  ],
};
```
### Build Commands
```bash
# Package for Windows
npx electron-forge package --platform=win32 --arch=x64

# Make distributables for Windows
npx electron-forge make --platform=win32 --arch=x64
```
**Squirrel.Windows on Linux** needs both Wine and Mono (`sudo apt install -y mono-complete`), or the `ghcr.io/electron-userland/builder:wine-mono` image.
**Limitation:** Electron Forge's Squirrel.Windows maker has limited Linux support. For full installer generation from Linux, electron-builder with NSIS is more reliable.
## 4. Native Module Handling
A native (node-gyp) module must ship a Windows binary. A Linux host cannot compile one for Windows, in Docker or with `@electron/rebuild`. Work through this for every native dependency, in order:
1. **Find where its Windows binary comes from:** Node-API binaries inside the npm package (`prebuildify` with `node-gyp-build`), a per-platform optional package (sharp), or, for legacy modules, a `prebuild-install` download matching the target Electron ABI. `prebuild-install` and `prebuild` are deprecated and unmaintained.
2. **Install and package it** so the Windows binary is present. Optional packages need the target platform named at install time (below).
3. **Check the packaged output:** run `find dist/win-unpacked -name '*.node' -exec file {} +` and confirm the binary the app loads on Windows is `PE32+`.
4. **No Windows build available?** Stop: build on a Windows runner.
### Bundled prebuilds
```json
{
  "dependencies": {
    "better-sqlite3": "^13.0.0"
  }
}
```
better-sqlite3 13 and later ships its Node-API binaries inside the package and needs Node.js 22 or later.
### Per-platform optional packages (sharp)
A package manager installs only the current platform's binary, so name the target and unpack it from the ASAR archive:
```bash
npm install --os=win32 --cpu=x64 sharp
```
```json
{
  "build": {
    "asarUnpack": ["**/node_modules/sharp/**/*", "**/node_modules/@img/**/*"]
  }
}
```
In v27 the `asarUnpack` key becomes `asar.unpack`.
### Modules without a Windows prebuild
Build these on a Windows runner:
```bash
npm install --save-dev @electron/rebuild
npx electron-rebuild --arch=x64
```
For electron-builder, native module rebuilding is automatic when the `electronVersion` is specified.
### Common Native Modules
| Module | Prebuilds Available? | Notes |
|--------|---------------------|-------|
| `better-sqlite3` | Yes | Inside the package since 13.0 |
| `node-pty` | Yes | Prebuilds for major platforms |
| `sharp` | Yes | Per-platform optional packages |
| `serialport` | Yes | Serial port access |
| Custom C++ addons | No | Build on a Windows runner |
For credential storage, do not use `keytar`: it has been archived and unmaintained since December 2022. Use Electron's built-in `safeStorage` with its async methods (`encryptStringAsync`, `decryptStringAsync`); the synchronous ones are deprecated in Electron 45.
## 5. Windows Installer Generation (NSIS)
electron-builder creates Windows installers with its bundled NSIS (section 1).
### Configuration
```yaml
# electron-builder.yml
nsis:
  artifactName: ${productName}-Setup-${version}.${ext}  # default has spaces
  oneClick: false
  perMachine: false
  allowElevation: true
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
  createStartMenuShortcut: true
  shortcutName: "My Application"
  installerIcon: build/installerIcon.ico
  uninstallerIcon: build/uninstallerIcon.ico
  installerSidebar: build/installerSidebar.bmp
  license: LICENSE
```
### Custom NSIS Script
Advanced installer behavior, via a custom NSIS include script:
```yaml
nsis:
  include: build/installer.nsh
```
```nsis
; build/installer.nsh
!macro customInstall
  ; Add custom registry entries, file associations, etc.
  WriteRegStr HKCU "Software\MyApp" "InstallPath" "$INSTDIR"
!macroend
```
## 6. Code Signing
### Choose by where the private key lives
Since 1 June 2023, publicly trusted code signing keys must be generated, stored and used in a hardware crypto module, so a newly issued public certificate does not come as a PFX file. Certificates issued from 1 March 2026 are valid for at most 460 days.
| Key lives in | electron-builder v26 | v27 (prerelease) |
|--------------|----------------------|------------------|
| Cloud signing service (e.g. SSL.com eSigner) | `signtoolOptions.sign` hook | `win.sign.sign` hook |
| HSM, PKCS#11 token or cloud PKCS#11 module | `signtoolOptions.sign` hook calling `osslsigncode` | `win.sign` with `type: pkcs11` (beta) |
| Azure Artifact Signing | `azureSignOptions`, on a Windows runner | `win.sign` with `type: azure` (beta; uses Wine on Linux) |
| Azure Key Vault | AzureSignTool, on a Windows runner | same |
| PFX file (legacy, private-CA or test certificates only) | `signtoolOptions.certificateFile` | `win.sign` with `type: signtool` |
v27 replaces `signtoolOptions` and `azureSignOptions` with one `win.sign` object; `npx electron-builder migrate-schema` rewrites the configuration. In v27, `publisherName` must be a distinguished name.
Sign through electron-builder (a config option or hook), not by hand afterwards: it signs the app executable before NSIS packs it, then signs the installer.
### Cloud signing service (SSL.com eSigner)
```yaml
# electron-builder.yml (v26)
win:
  signtoolOptions:
    sign: ./sign.js
    signingHashAlgorithms: [sha256]  # the default runs the hook twice (sha1, sha256)
    publisherName: "Your Company"    # exactly as on the certificate
```
```yaml
# electron-builder.yml (v27)
win:
  sign:
    type: signtool
    sign: ./sign.js
    signingHashAlgorithms: [sha256]
    publisherName: "CN=Your Company, O=Your Company, C=US"
```
```javascript
// sign.js: signs configuration.path in place
const { execFileSync } = require('child_process');

exports.default = async function (configuration) {
  execFileSync('CodeSignTool.sh', [ // needs a Java runtime on Linux
    'sign',
    `-credential_id=${process.env.SSL_COM_CREDENTIAL_ID}`,
    `-username=${process.env.SSL_COM_USERNAME}`,
    `-password=${process.env.SSL_COM_PASSWORD}`,
    `-totp_secret=${process.env.SSL_COM_TOTP}`,
    `-input_file_path=${configuration.path}`,
    '-override=true', // without this it prompts before overwriting
  ], { stdio: 'inherit' });
};
```
### HSM or PKCS#11 token
In v26, point `signtoolOptions.sign` at a hook (set `signingHashAlgorithms` and `publisherName` as above):
```javascript
// sign-pkcs11.js: needs the osslsigncode package and an OpenSSL 3 PKCS#11 provider
const { execFileSync } = require('child_process');
const fs = require('fs');

exports.default = async function ({ path: file }) {
  const signed = `${file}.signed`;
  execFileSync('osslsigncode', [
    'sign',
    '-provider', process.env.PKCS11_PROVIDER,
    '-pkcs11module', process.env.PKCS11_MODULE,
    '-pkcs11cert', process.env.PKCS11_CERT_URI,
    '-key', process.env.PKCS11_KEY_URI,
    '-h', 'sha256',
    '-ts', 'http://timestamp.digicert.com',
    '-in', file,
    '-out', signed,
  ], { stdio: 'inherit' });
  fs.renameSync(signed, file);
};
```
In v27, no hook is needed:
```yaml
win:
  sign:
    type: pkcs11
    pkcs11Module: /usr/lib/x86_64-linux-gnu/opensc-pkcs11.so
    pkcs11KeyUri: "pkcs11:token=MyToken;object=MyKey;type=private"
    publisherName: "CN=Your Company, O=Your Company, C=US"
```
### Azure
**Artifact Signing** (formerly Trusted Signing) is Microsoft's managed service; who can sign up is limited by region. Authenticate with `AZURE_TENANT_ID`, `AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET`.
```yaml
# electron-builder.yml (v26): run on a Windows runner
win:
  azureSignOptions:
    publisherName: "Your Company"
    endpoint: https://weu.codesigning.azure.net/
    codeSigningAccountName: my-account
    certificateProfileName: my-profile
```
In v27 the same keys go under `win.sign` with `type: azure`.
**Azure Key Vault with AzureSignTool** (Windows runner only; it does not run on Linux):
```bash
# Windows runner, bash shell. The .NET tool needs the .NET 10 SDK
dotnet tool install --global AzureSignTool

azuresigntool sign \
  --azure-key-vault-url https://your-vault.vault.azure.net \
  --azure-key-vault-client-id $AZURE_CLIENT_ID \
  --azure-key-vault-client-secret $AZURE_CLIENT_SECRET \
  --azure-key-vault-tenant-id $AZURE_TENANT_ID \
  --azure-key-vault-certificate $CERT_NAME \
  --timestamp-rfc3161 http://timestamp.digicert.com \
  --file-digest sha256 \
  "path/to/app.exe"
```
### PFX file (legacy, private-CA or test certificates only)
electron-builder signs a PFX on Linux with its bundled `osslsigncode`; neither Wine nor `signtool.exe` is involved.
```yaml
# electron-builder.yml (v26)
win:
  signtoolOptions:
    certificateFile: certificate.pfx
    signingHashAlgorithms: [sha256]
```
```yaml
# electron-builder.yml (v27)
win:
  sign:
    type: signtool
    certificateFile: certificate.pfx
    signingHashAlgorithms: [sha256]
```
```bash
# The password comes from the environment; CSC_LINK can replace certificateFile
export CSC_LINK=certificate.pfx
export CSC_KEY_PASSWORD=your-password
npx electron-builder --win
```
For a file electron-builder does not produce, sign it by hand:
```bash
# Install
sudo apt install -y osslsigncode

# Sign with PFX
osslsigncode sign \
  -pkcs12 certificate.pfx \
  -pass "password" \
  -t http://timestamp.digicert.com \
  -h sha256 \
  -in app-unsigned.exe \
  -out app.exe
```
### Verify the signature
After any signing route:
```bash
osslsigncode verify -in "dist/MyApp-Setup-1.0.0.exe"
```
## 7. CI/CD Pipeline Example
### GitHub Actions: Linux to Windows Build
```yaml
name: Build Windows from Linux

on:
  push:
    tags:
      - 'v*'

jobs:
  build-windows:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v7

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm

      - name: Install system dependencies
        run: |
          sudo dpkg --add-architecture i386
          sudo apt-get update
          sudo apt-get install -y wine64 wine32

      - name: Install project dependencies
        run: npm ci

      - name: Build Windows installer
        env:
          # PFX secrets work only for legacy or private-CA certificates. For a
          # hardware-held key, use a section 6 hook and pass its secrets instead.
          CSC_LINK: ${{ secrets.WIN_CERTIFICATE_BASE64 }}
          CSC_KEY_PASSWORD: ${{ secrets.WIN_CERTIFICATE_PASSWORD }}
        run: npx electron-builder --win --x64

      - name: Upload artifacts
        uses: actions/upload-artifact@v7
        with:
          name: windows-installer
          path: dist/*.exe
```
### Docker-Based CI Pipeline
```yaml
name: Build with Docker

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    runs-on: ubuntu-latest

    container:
      # digest of ghcr.io/electron-userland/builder:wine (section 1)
      image: ghcr.io/electron-userland/builder@sha256:<digest>

    steps:
      - uses: actions/checkout@v7

      - name: Install dependencies
        run: npm ci

      - name: Build all platforms
        run: |
          npx electron-builder --linux --x64
          npx electron-builder --win --x64

      - name: Upload Windows artifacts
        uses: actions/upload-artifact@v7
        with:
          name: windows-build
          path: dist/*.exe

      - name: Upload Linux artifacts
        uses: actions/upload-artifact@v7
        with:
          name: linux-build
          path: |
            dist/*.AppImage
            dist/*.deb
```
## 8. Testing Strategies
### Wine-Based Smoke Testing
Run the built Windows executable under Wine:
```bash
# Run the portable executable
wine ./dist/MyApp-1.0.0.exe --smoke-test

# A non-zero exit code fails the smoke test
```
**Limitations:**
- Wine does not perfectly emulate Windows; some APIs behave differently
- GPU-accelerated rendering may not work
- Windows-specific system calls may fail
- Suitable for startup verification, not full functional testing
### VM-Based Testing
For full testing, use a Windows VM or the Windows runner job below.
### CI with Windows Runners
For full integration testing, a separate Windows job:
```yaml
test-windows:
  needs: build-windows
  runs-on: windows-latest

  steps:
    - name: Download installer
      uses: actions/download-artifact@v8
      with:
        name: windows-installer

    - name: Install application
      run: |
        # /D= sets the install directory; it must be last and unquoted
        Start-Process -Wait -FilePath "MyApp-Setup-1.0.0.exe" -ArgumentList "/S","/D=C:\MyApp"
      shell: powershell

    - name: Run smoke tests
      run: |
        & "C:\MyApp\MyApp.exe" --smoke-test
      shell: powershell
```
## Troubleshooting
| Issue | Diagnosis | Fix |
|-------|-----------|-----|
| `Cannot find module 'node-gyp'` | Native module rebuild failed | Install build tools: `apt install build-essential` |
| `wine: command not found` | Wine not installed | `apt install wine` |
| `makensis: not found` | NSIS bundle missing or overridden | Unset `ELECTRON_BUILDER_NSIS_DIR` (or fix its path) and let electron-builder download its bundle |
| `Error: Exit code: 1. Command failed: wine` | Wine prefix broken | Test with a fresh prefix: `export WINEPREFIX="$(mktemp -d)" && wineboot --init && wine --version` |
| Installer shows garbled text | Missing Windows fonts in Wine | `winetricks -q corefonts` |
| Code signing fails with "certificate not found" | PFX path or password incorrect | Verify `CSC_LINK` and `CSC_KEY_PASSWORD` env vars; file-based signing does not use Wine |
| `.ico` icon not found | No Windows icon provided | Put a pre-built `.ico` file in `build/` |
| DLL not found at runtime | Missing Visual C++ redistributables | Bundle the required DLLs or link statically |
| Build succeeds but exe crashes on Windows | Native module platform mismatch | Check the packaged `.node` files are Windows binaries (section 4) |
| ASAR integrity check fails | Files modified after packaging | Ensure no post-processing modifies ASAR contents |
