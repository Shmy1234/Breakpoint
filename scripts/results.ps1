$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    & go run ./cmd/breakpoint demo -no-open @args
    if ($LASTEXITCODE -ne 0) { throw 'Simulation results generation failed' }
} finally {
    Pop-Location
}
