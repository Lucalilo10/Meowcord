// Stamp the app icon + version info onto the unpacked Meowcord.exe.
// electron-builder's built-in resource editing needs symlink privileges to unpack
// winCodeSign on Windows, so we invoke rcedit directly when it is available.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function findRcedit() {
  const cache = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'electron-builder', 'Cache', 'winCodeSign');
  try {
    for (const dir of fs.readdirSync(cache)) {
      for (const name of ['rcedit-x64.exe', 'rcedit-ia32.exe']) {
        const p = path.join(cache, dir, name);
        if (fs.existsSync(p)) return p;
      }
    }
  } catch { /* cache not present */ }
  return null;
}

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const rcedit = findRcedit();
  if (!rcedit) { console.warn('afterPack: rcedit not found in electron-builder cache, skipping exe resource stamping'); return; }
  const projectDir = context.packager.info.projectDir;
  const exe = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  const icon = path.join(projectDir, 'assets', 'Meowcord.ico');
  const version = context.packager.appInfo.version;
  execFileSync(rcedit, [
    '--set-icon', icon,
    '--set-file-version', version,
    '--set-product-version', version,
    '--set-version-string', 'FileDescription', context.packager.appInfo.description || 'Meowcord',
    '--set-version-string', 'ProductName', context.packager.appInfo.productFilename,
    '--set-version-string', 'InternalName', context.packager.appInfo.productFilename,
    '--set-version-string', 'OriginalFilename', path.basename(exe),
    exe
  ], { stdio: 'inherit' });
  console.log('afterPack: stamped icon and metadata onto', exe);
};
