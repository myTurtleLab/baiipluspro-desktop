"""Build the portable Windows 64-bit package of PracCalc Financial (build script reused from the owner's
Sci-991CWUK 0.5.3; route A: official python.org embeddable Python + PyPI wheels; no PyInstaller,
no generated .exe). Adds static checks: only python.exe / pythonw.exe, both signed by the PSF;
every standard-library module the app imports is in the package.

    python tools/build_portable.py [--python 3.13.17] [--out dist]

Runs on any OS with internet access to python.org and PyPI. Produces
dist/PracCalcFinancial-portable-win64-v<version>.zip with one top folder PracCalcFinancial\\.
"""

from __future__ import annotations

import argparse
import hashlib
import shutil
import subprocess
import sys
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from praccalc_fin import version  # noqa: E402

APP_FILES = ["run.bat", "Start PracCalc Financial (show messages).bat", "create-shortcut.bat",
             "THIRD-PARTY-NOTICES.txt", "README.txt", "LICENSE.txt", "requirements-lock.txt", "CHANGELOG.md"]
# Standard-library modules the app imports (checked to be inside python313.zip or bundled .pyd).
STDLIB = ["json", "math", "os", "tempfile", "threading", "pathlib", "re", "webbrowser", "posixpath",
          "urllib.parse", "ctypes", "ctypes.wintypes", "glob", "traceback", "time"]
# pywebview's edgechromium.py looks up all three runtimes/win-* folders and the x86
# interop DLL at import time, so they must stay (1.0.0/1.0.1 defect D-02).
REQUIRED = ["webview/lib/runtimes/win-arm64/native/WebView2Loader.dll",
            "webview/lib/runtimes/win-x64/native/WebView2Loader.dll",
            "webview/lib/runtimes/win-x86/native/WebView2Loader.dll",
            "webview/lib/WebBrowserInterop.x64.dll", "webview/lib/WebBrowserInterop.x86.dll",
            "webview/lib/Microsoft.Web.WebView2.Core.dll", "webview/lib/Microsoft.Web.WebView2.WinForms.dll",
            "pythonnet/runtime/Python.Runtime.dll", "clr_loader/ffi/dlls/amd64/ClrLoader.dll"]
TRIM = ["webview/lib/pywebview-android.jar",
        "webview/platforms/android", "webview/__pyinstaller", "bin",
        "clr_loader/ffi/dlls/x86", "clr_loader/ffi/dlls/amd64/ClrLoader.pdb"]


def download(url: str, dest: Path) -> Path:
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        print("download", url)
        with urllib.request.urlopen(url) as r, open(dest.with_suffix(".part"), "wb") as f:
            shutil.copyfileobj(r, f)
        dest.with_suffix(".part").replace(dest)
    return dest


def pip(*args):
    subprocess.check_call([sys.executable, "-m", "pip", *args])


def check_package(stage: Path, tag: str) -> None:
    """Static checks (build-portable-python-app skill): the only .exe files are the PSF-signed
    python.exe and pythonw.exe, and every standard-library module the app imports is present."""
    exes = sorted(p.relative_to(stage).as_posix() for p in stage.rglob("*.exe"))
    if exes != ["python/python.exe", "python/pythonw.exe"]:
        raise SystemExit(f"unexpected .exe files: {exes}")
    for exe in exes:
        data = (stage / exe).read_bytes()
        # Authenticode certificate table (PE optional header data directory 4) must exist and
        # name the Python Software Foundation.
        pe = int.from_bytes(data[0x3C:0x40], "little")
        opt = pe + 24
        magic = int.from_bytes(data[opt:opt + 2], "little")
        dd = opt + (112 if magic == 0x20B else 96)
        off = int.from_bytes(data[dd + 32:dd + 36], "little")
        size = int.from_bytes(data[dd + 36:dd + 40], "little")
        cert = data[off:off + size] if off and size else b""
        if b"Python Software Foundation" not in cert:
            raise SystemExit(f"{exe} is not signed by the Python Software Foundation")
    with zipfile.ZipFile(stage / "python" / f"python{tag}.zip") as z:
        names = set(z.namelist())
    pyds = {p.stem for p in (stage / "python").glob("*.pyd")}
    missing = []
    for mod in STDLIB:
        path = mod.replace(".", "/")
        if not ({f"{path}.pyc", f"{path}/__init__.pyc", f"{path}.py", f"{path}/__init__.py"} & names) \
                and mod.split(".")[0] not in sys.builtin_module_names and f"_{mod}" not in pyds:
            missing.append(mod)
    if "_ctypes" not in pyds:
        missing.append("_ctypes.pyd")
    if missing:
        raise SystemExit(f"standard-library modules missing from the package: {missing}")
    print("checks: only signed python.exe/pythonw.exe; standard-library modules present")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--python", default="3.13.17")
    ap.add_argument("--out", default=str(ROOT / "dist"))
    a = ap.parse_args()

    out = Path(a.out)
    cache = out / "_downloads"
    stage = out / "stage" / version.SHORT_NAME
    if stage.parent.exists():
        shutil.rmtree(stage.parent)
    stage.mkdir(parents=True)

    # 1. Official embeddable Python.
    pyv = a.python
    emb = download(f"https://www.python.org/ftp/python/{pyv}/python-{pyv}-embed-amd64.zip",
                   cache / f"python-{pyv}-embed-amd64.zip")
    pydir = stage / "python"
    with zipfile.ZipFile(emb) as z:
        z.extractall(pydir)
    tag = "".join(pyv.split(".")[:2])  # 313
    (pydir / f"python{tag}._pth").write_text(
        f"python{tag}.zip\n.\nLib\\site-packages\n..\n#import site\n", encoding="ascii")

    # 2. Wheels. proxy_tools is published as source only (pure Python): build its wheel here.
    wheels = cache / "wheels"
    wheels.mkdir(parents=True, exist_ok=True)
    pip("wheel", "--no-deps", "-w", str(wheels), "proxy_tools==0.1.0", "-q")
    pyver = ".".join(pyv.split(".")[:2])
    pip("install", "--target", str(pydir / "Lib" / "site-packages"), "--platform", "win_amd64",
        "--python-version", pyver, "--implementation", "cp", "--abi", f"cp{tag}",
        "--only-binary=:all:", "--no-compile", "--find-links", str(wheels),
        "-r", str(ROOT / "requirements-lock.txt"), "-q")
    sp = pydir / "Lib" / "site-packages"
    for rel in TRIM:
        p = sp / rel
        if p.is_dir():
            shutil.rmtree(p)
        elif p.exists():
            p.unlink()
    missing = [r for r in REQUIRED if not (sp / r).is_file()]
    if missing:
        raise SystemExit(f"required runtime files missing after trim: {missing}")
    for p in list(sp.rglob("__pycache__")):
        shutil.rmtree(p, ignore_errors=True)

    # 3. App.
    shutil.copytree(ROOT / "praccalc_fin", stage / "praccalc_fin",
                    ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "contrast.py", "app-256.png"))
    shutil.copytree(ROOT / "src", stage / "src", ignore=shutil.ignore_patterns("main.js"))
    check_package(stage, tag)
    for name in APP_FILES:
        shutil.copy2(ROOT / name, stage / name)

    # 4. Zip with one top folder.
    zname = f"{version.SHORT_NAME}-portable-win64-v{version.VERSION}.zip"
    zpath = out / zname
    if zpath.exists():
        zpath.unlink()
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(stage.rglob("*")):
            if f.is_file():
                z.write(f, Path(version.SHORT_NAME) / f.relative_to(stage))
    h = hashlib.sha256(zpath.read_bytes()).hexdigest()
    print(f"{zpath}  {zpath.stat().st_size:,} bytes  SHA-256 {h}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
