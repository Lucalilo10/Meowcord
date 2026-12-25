// Builds the single-file Meowcord.exe launcher.
//
// The app is packed into one 7z archive and embedded (uncompressed) in a tiny
// NSIS stub. On first launch the stub extracts the app into
//   %LOCALAPPDATA%\Meowcord\app-<version>
// and afterwards just starts it straight away (fast, no re-extraction).
//
// Run automatically by `npm run dist` after electron-builder produces
// dist/win-unpacked.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const projectDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(projectDir, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const VERSION4 = /^\d+\.\d+\.\d+\.\d+$/.test(VERSION) ? VERSION : VERSION + '.0';

const unpackedDir = path.join(projectDir, 'dist', 'win-unpacked');
const appExe = path.join(unpackedDir, 'Meowcord.exe');
if (!fs.existsSync(appExe)) {
  console.error('make-launcher: dist/win-unpacked/Meowcord.exe is missing — run electron-builder first');
  process.exit(1);
}

function cacheRoot() {
  return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'electron-builder', 'Cache');
}

function findInDirs(base, relNames, prefix) {
  const out = [];
  let dirs = [];
  try { dirs = fs.readdirSync(base); } catch { return out; }
  for (const dir of dirs) {
    if (prefix && !dir.startsWith(prefix)) continue;
    for (const rel of relNames) {
      const p = path.join(base, dir, rel);
      if (fs.existsSync(p)) out.push(p);
    }
  }
  return out;
}

function findMakensis() {
  const hits = findInDirs(path.join(cacheRoot(), 'nsis'), [path.join('Bin', 'makensis.exe')], 'nsis-');
  if (hits.length) return hits[hits.length - 1];
  // fall back to whatever the package manager may have put in PATH
  return 'makensis.exe';
}

function findPluginDirs() {
  const dirs = [];
  const nsisHits = findInDirs(path.join(cacheRoot(), 'nsis'), [path.join('Plugins', 'x86-unicode')], 'nsis-');
  if (nsisHits.length) dirs.push(nsisHits[nsisHits.length - 1]);
  const resHits = findInDirs(path.join(cacheRoot(), 'nsis'), [path.join('plugins', 'x86-unicode')], 'nsis-resources-');
  if (resHits.length) dirs.push(resHits[resHits.length - 1]);
  return dirs;
}

function find7za() {
  const candidates = [
    path.join(projectDir, 'node_modules', '7zip-bin', 'win', 'x64', '7za.exe'),
    path.join(projectDir, 'node_modules', '7zip-bin', 'win', 'ia32', '7za.exe')
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return path.join(baseCache7z(), '7za.exe');
}
function baseCache7z() { return path.join(cacheRoot(), '7zip'); }

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meowcord-launcher-'));
const archivePath = path.join(tmpDir, 'app.7z');
const scriptPath = path.join(tmpDir, 'launcher.nsi');
const outPath = path.join(projectDir, 'dist', 'Meowcord.exe');
const splashPath = path.join(__dirname, 'splash.bmp');
const iconPath = path.join(projectDir, 'assets', 'Meowcord.ico');

function run(cmd, args, opts = {}) {
  console.log('make-launcher:', path.basename(cmd), args.map((a) => (/[^\x20-\x7e]/.test(a) || a.length > 90 ? '<arg>' : a)).join(' '));
  execFileSync(cmd, args, { stdio: 'inherit', ...opts });
}

try {
  // 1) pack the unpacked app into one compressed archive
  const sevenZip = find7za();
  if (!fs.existsSync(sevenZip)) throw new Error('7za.exe not found at ' + sevenZip);
  run(sevenZip, ['a', '-t7z', '-mx=5', '-mmt=on', archivePath, '.'], { cwd: unpackedDir });

  // 2) write the NSIS launcher script
  const pluginDirs = findPluginDirs();
  const pluginLines = pluginDirs.map((d) => `!addplugindir /x86-unicode "${d}"`).join('\n');
  const splashLine = fs.existsSync(splashPath)
    ? `    File /oname=$PLUGINSDIR\\splash.bmp "${splashPath}"`
    : '';
  const script = `Unicode true
Name "Meowcord"
OutFile "${outPath}"
Icon "${iconPath}"
WindowIcon Off
AutoCloseWindow True
RequestExecutionLevel user
ShowInstDetails nevershow
VIProductVersion "${VERSION4}"
VIAddVersionKey /LANG=1033 "ProductName" "Meowcord"
VIAddVersionKey /LANG=1033 "FileDescription" "Meowcord desktop app - server and client in one"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "InternalName" "Meowcord"
VIAddVersionKey /LANG=1033 "OriginalFilename" "Meowcord.exe"
VIAddVersionKey /LANG=1033 "LegalCopyright" "Meowcord"
${pluginLines}
!include "LogicLib.nsh"
!include "FileFunc.nsh"

Var AppDir
Var ShowSplash
Var NeedExtract
Var StampNow
Var StampOld

Function .onInit
  InitPluginsDir
  StrCpy $AppDir "$LOCALAPPDATA\\Meowcord\\app-${VERSION}"
  StrCpy $ShowSplash "1"
  StrCpy $NeedExtract "1"
  ; The stamp is the last-write time of this launcher exe, so even a rebuilt exe
  ; with the same version number replaces an older extracted copy.
  StrCpy $StampNow "v${VERSION}"
  ClearErrors
  \${GetTime} "$EXEPATH" "M" $0 $1 $2 $3 $4 $5 $6
  IfErrors +2
    StrCpy $StampNow "v${VERSION}-$0$1$2$3$4$5$6"
  StrCpy $StampOld ""
  IfFileExists "$AppDir\\.ready" 0 init_done
    FileOpen $9 "$AppDir\\.ready" r
    FileRead $9 $StampOld
    FileClose $9
    StrCmp $StampOld $StampNow 0 init_done
      StrCpy $NeedExtract "0"
      StrCpy $ShowSplash "0"
      SetSilent silent
  init_done:
FunctionEnd

Function .onGUIInit
  \${If} $ShowSplash == "1"
${splashLine}
    BgImage::SetBg $PLUGINSDIR\\splash.bmp
    BgImage::Redraw
  \${EndIf}
FunctionEnd

Section
  \${If} $ShowSplash == "1"
    HideWindow
  \${EndIf}

  \${If} $NeedExtract == "1"
    RMDir /r "$AppDir"
    CreateDirectory "$AppDir"
    SetCompress off
    File /oname=$PLUGINSDIR\\app.7z "${archivePath}"
    SetCompress auto
    SetOutPath "$AppDir"
    Nsis7z::Extract "$PLUGINSDIR\\app.7z"
    SetOutPath $EXEDIR
    \${IfNot} \${FileExists} "$AppDir\\Meowcord.exe"
      MessageBox MB_OK|MB_ICONSTOP "Meowcord could not be extracted. Please try running it again." /SD IDOK
      Quit
    \${EndIf}
    FileOpen $0 "$AppDir\\.ready" w
    FileWrite $0 "$StampNow"
    FileClose $0
  \${EndIf}

  \${If} $ShowSplash == "1"
    BgImage::Destroy
  \${EndIf}

  \${GetParameters} $R0
  Exec '"$AppDir\\Meowcord.exe" $R0'
SectionEnd
`;
  fs.writeFileSync(scriptPath, script, 'utf8');

  // 3) compile the single exe
  const makensis = findMakensis();
  run(makensis, ['-INPUTCHARSET', 'UTF8', scriptPath]);

  if (!fs.existsSync(outPath)) throw new Error('makensis did not produce ' + outPath);

  // 4) Do NOT run rcedit on the launcher: rewriting the PE resources drops the
  //    NSIS data overlay (the embedded app.7z), leaving a ~300 KB empty stub.
  //    NSIS already stamps the icon and all version info via the script above.

  // 5) keep a copy next to the project root as well
  const rootOut = path.join(rootDir, 'Meowcord.exe');
  try {
    fs.copyFileSync(outPath, rootOut);
    console.log('make-launcher: copied to', rootOut);
  } catch (e) {
    console.warn('make-launcher: could not copy to project root:', e.message);
  }
  console.log('make-launcher: built', outPath, '(' + (fs.statSync(outPath).size / 1048576).toFixed(1) + ' MB)');
} finally {
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
}
