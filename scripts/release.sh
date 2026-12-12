#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
VERSION="${1:-$(git describe --tags --always --dirty)}"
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
  rm -f "$OUT/$NAME.zip"
  (cd "$STAGE" && "$PY" -m zipfile -c "../$NAME.zip" "$NAME")
done
rm -rf "$STAGE"
(cd "$OUT" && sha256sum breakpoint-"$VERSION"-*.zip > SHA256SUMS)
ls -l "$OUT"
