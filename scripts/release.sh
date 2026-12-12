#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
VERSION="${1:-$(git describe --tags --always --dirty)}"
case "$VERSION" in
  ""|*[!A-Za-z0-9._-]*) echo "Invalid release version" >&2; exit 2 ;;
esac
OUT=artifacts/release
STAGE="$OUT/stage"
rm -rf "$STAGE"
mkdir -p "$STAGE"
PY=python3
command -v python3 >/dev/null 2>&1 && python3 -c "" >/dev/null 2>&1 || PY=python
for TARGET in windows/amd64 linux/amd64 darwin/arm64; do
  GOOS=${TARGET%/*}
  GOARCH=${TARGET#*/}
  NAME="breakpoint-$VERSION-$GOOS-$GOARCH"
  EXE=breakpoint
  [ "$GOOS" = windows ] && EXE=breakpoint.exe
  mkdir -p "$STAGE/$NAME"
  CGO_ENABLED=0 GOOS=$GOOS GOARCH=$GOARCH go build -trimpath -ldflags "-s -w" -o "$STAGE/$NAME/$EXE" ./cmd/breakpoint
  cp LICENSE "$STAGE/$NAME/LICENSE"
  cp docs/release.md "$STAGE/$NAME/README.md"
  "$PY" - "$STAGE/$NAME" "$OUT/$NAME.zip" "$EXE" <<'PYTHON'
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(sys.argv[1])
with ZipFile(sys.argv[2], "w") as archive:
    for name in ("LICENSE", "README.md", sys.argv[3]):
        entry = ZipInfo(f"{root.name}/{name}")
        entry.create_system = 3
        entry.external_attr = (0o100755 if name == sys.argv[3] else 0o100644) << 16
        archive.writestr(entry, (root / name).read_bytes(), ZIP_DEFLATED)
PYTHON
done
rm -rf "$STAGE"
(cd "$OUT" && sha256sum breakpoint-"$VERSION"-*.zip > SHA256SUMS)
ls -l "$OUT"
