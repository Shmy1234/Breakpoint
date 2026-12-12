import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile


release = Path("artifacts/release")
platform = "windows-amd64" if os.name == "nt" else "linux-amd64"
binary = "breakpoint.exe" if os.name == "nt" else "breakpoint"
archives = []
for line in (release / "SHA256SUMS").read_text().splitlines():
    digest, name = line.split()
    name = name.lstrip("*")
    path = release / name
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(name)
    if name.endswith(platform + ".zip"):
        archives.append(path)
archive, = archives


def run(expected, *args):
    case = subprocess.run([exe, *args], cwd=root, capture_output=True, text=True, timeout=90)
    if case.returncode != expected:
        raise RuntimeError(args, case.returncode, case.stdout, case.stderr)
    return case.stdout


with tempfile.TemporaryDirectory() as directory:
    root = Path(directory) / archive.stem
    with zipfile.ZipFile(archive) as package:
        expected = [f"{archive.stem}/{name}" for name in ("LICENSE", "README.md", binary)]
        if sorted(package.namelist()) != sorted(expected):
            raise ValueError(package.namelist())
        package.extractall(directory)
        exe = root / binary
        exe.chmod((package.getinfo(expected[-1]).external_attr >> 16) & 0o777)
    run(0, "discover", "-seed", "1234", "-report", "demo.html")
    run(2, "live", "-service", "external")
    for service, invariant in (("inventory", "stock-never-negative"), ("payments", "no-double-charge")):
        for fault in ("crash", "latency"):
            output = run(1, "live", "-service", service, "-orders", "a,b,c", "-target", "b",
                         "-fault", fault, "-timeout", "500ms", "-report", "live.html")
            command = output.split("repro: breakpoint ")[1].splitlines()[0]
            replay = run(1, *command.split())
            recovered = run(0, *command.split(), "-recover")
            counts = "1, timeouts observed: 0" if fault == "crash" else "0, timeouts observed: 1"
            entry = "b ledger reservations=1 stock=0" if service == "inventory" else "b ledger charges=1"
            if any(value not in recovered for value in (counts, entry, "same ledger unchanged after replay")):
                raise ValueError(recovered)
            page = (root / "live.html").read_text(encoding="utf8")
            marker = f'class="live-edge" data-caller="orders" data-callee="{service}"'
            if marker not in page or invariant not in replay or "minimized to 1 of 3" not in output:
                raise ValueError(output, replay)
            if service == "inventory":
                (release.parent / "inventory.html").write_bytes((root / "live.html").read_bytes())
            print(platform, service, fault, command, invariant)
        run(0, "live", "-service", service, "-orders", "a,b,c")
    print(archive.name, "PASS")
