$ErrorActionPreference = 'Stop'
$log = 'C:\dev\portfolio\.factory\state\push-Breakpoint-finish.log'
$body = 'C:\dev\portfolio\.factory\state\Breakpoint-finish-pr-body.md'
& {
    $login = gh api user --jq .login
    if ($LASTEXITCODE -ne 0 -or $login -ne 'Shmy1234') { throw 'ABORT: active gh account is not Shmy1234' }
    Set-Location -LiteralPath 'C:\dev\portfolio\Breakpoint'
    $branch = git branch --show-current
    if ($LASTEXITCODE -ne 0 -or $branch -ne 'agent/v01-base') { throw 'ABORT: expected agent/v01-base' }
    $dirty = git status --porcelain
    if ($LASTEXITCODE -ne 0 -or $dirty) { throw 'ABORT: commit the reviewed changes before pushing' }
    if (-not (Test-Path -LiteralPath $body)) { throw 'ABORT: PR body file is missing' }
    $changed = git diff --name-only origin/main...HEAD
    if ($LASTEXITCODE -ne 0) { throw 'ABORT: cannot inspect branch changes' }
    $patterns = @(Get-Content -LiteralPath 'scripts/protected-paths.txt') + @('package.json', 'pyproject.toml', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'Cargo.lock', 'go.sum', 'poetry.lock', 'uv.lock')
    $protectedChanged = $false
    foreach ($path in $changed) {
        foreach ($pattern in $patterns) {
            if ($path -like $pattern -or $path -eq $pattern.TrimEnd('/')) { $protectedChanged = $true }
        }
    }
    git push -u origin agent/v01-base
    if ($LASTEXITCODE -ne 0) { throw 'ABORT: push refused' }
    $prUrl = gh pr create --repo 'Shmy1234/Breakpoint' --base main --head agent/v01-base --title 'v1: finish and polish' --body-file $body
    if ($LASTEXITCODE -ne 0) { throw 'ABORT: PR creation failed' }
    if ($protectedChanged) {
        gh pr edit $prUrl --repo 'Shmy1234/Breakpoint' --add-label 'protected-change'
        if ($LASTEXITCODE -ne 0) { throw 'ABORT: PR created but protected-change label failed' }
    }
    "OPENED Breakpoint $prUrl"
} *>&1 | Tee-Object -FilePath $log
