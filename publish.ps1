<#
  publish.ps1 — публікація портфоліо на GitHub + GitHub Pages.

  Як користуватись (з папки сайту):
    powershell -ExecutionPolicy Bypass -File .\publish.ps1
    powershell -ExecutionPolicy Bypass -File .\publish.ps1 -RepoName my-site
    powershell -ExecutionPolicy Bypass -File .\publish.ps1 -Private

  Потрібно: git, GitHub CLI (gh) і виконаний вхід `gh auth login`.
  Скрипт створює репозиторій (якщо його ще немає), пушить гілку main
  і вмикає GitHub Pages (main / root).
#>
param(
  [string]$RepoName = 'portfolio',
  [switch]$Private,
  [string]$Description = 'Voices - portfolio: Telegram bots, scripts and automation'
)

# Увага: не використовуємо $ErrorActionPreference = 'Stop', бо в PowerShell 5.1
# це ламає перехоплення stderr від native-команд (git, gh). Кожен крок перевіряємо вручну.
$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

function Stop-WithError([string]$Message) {
  Write-Host ""
  Write-Host "  [x] $Message" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "  VOICES // publish to GitHub Pages" -ForegroundColor Cyan
Write-Host "  ---------------------------------" -ForegroundColor DarkGray

# 1. Інструменти
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Stop-WithError "Git не знайдено. Встанови: winget install Git.Git"
}
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  Stop-WithError "GitHub CLI (gh) не знайдено. Встанови: winget install GitHub.cli"
}

Set-Location -LiteralPath $PSScriptRoot

# 2. Авторизація GitHub
& gh auth status *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "  Потрібно увійти в GitHub. Зараз відкриється вхід через браузер..." -ForegroundColor Yellow
  & gh auth login --hostname github.com --git-protocol https --web
  if ($LASTEXITCODE -ne 0) { Stop-WithError "Вхід у GitHub не завершено." }
}

$login = (& gh api user -q .login 2>$null | Out-String).Trim()
if (-not $login) { Stop-WithError "Не вдалося визначити GitHub-логін." }
Write-Host "  GitHub акаунт: $login"

# 3. Git-репозиторій
if (-not (Test-Path -LiteralPath ".git")) {
  & git init -b main | Out-Null
}

$gitName = (& git config user.name 2>$null | Out-String).Trim()
$gitEmail = (& git config user.email 2>$null | Out-String).Trim()
if (-not $gitName) { & git config user.name $login }
if (-not $gitEmail) { & git config user.email "$login@users.noreply.github.com" }

& git add -A
& git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  & git commit -m "Portfolio: redesign + music player" | Out-Null
  Write-Host "  Створено коміт."
} else {
  Write-Host "  Нових змін для коміту немає."
}

# 4. Репозиторій на GitHub + push
$remote = (& git remote get-url origin 2>$null | Out-String).Trim()
if (-not $remote) {
  & gh repo view "$login/$RepoName" *> $null
  if ($LASTEXITCODE -ne 0) {
    Write-Host "  Створюю репозиторій $login/$RepoName ..."
    $visArgs = @('repo', 'create', "$login/$RepoName", '--source', '.', '--remote', 'origin', '--push', '--description', $Description)
    if ($Private) { $visArgs += '--private' } else { $visArgs += '--public' }
    & gh @visArgs
    if ($LASTEXITCODE -ne 0) { Stop-WithError "Не вдалося створити репозиторій або запушити код." }
  } else {
    & git remote add origin "https://github.com/$login/$RepoName.git"
    & git push -u origin main
    if ($LASTEXITCODE -ne 0) { Stop-WithError "Не вдалося запушити код (git push)." }
  }
} else {
  Write-Host "  Відправляю зміни: git push"
  & git push -u origin main
  if ($LASTEXITCODE -ne 0) { Stop-WithError "Не вдалося запушити код (git push)." }
}

# 5. GitHub Pages
$branch = (& gh api "repos/$login/$RepoName" -q .default_branch 2>$null | Out-String).Trim()
if (-not $branch) { $branch = 'main' }

$pagesJson = '{"source":{"branch":"' + $branch + '","path":"/"}}'
& gh api "repos/$login/$RepoName/pages" *> $null
if ($LASTEXITCODE -eq 0) {
  $pagesJson | & gh api -X PUT "repos/$login/$RepoName/pages" --input - *> $null
} else {
  $pagesJson | & gh api -X POST "repos/$login/$RepoName/pages" --input - *> $null
}
if ($LASTEXITCODE -ne 0) {
  Write-Host "  [!] Не вдалося увімкнути Pages автоматично." -ForegroundColor Yellow
  Write-Host "      Зроби це вручну: Settings -> Pages -> Deploy from a branch -> $branch / (root) -> Save" -ForegroundColor Yellow
}

# 6. Підсумок
if ($RepoName -ieq "$login.github.io") {
  $url = "https://$login.github.io/"
} else {
  $url = "https://$login.github.io/$RepoName/"
}

Write-Host ""
Write-Host "  Готово!" -ForegroundColor Green
Write-Host "  Репозиторій: https://github.com/$login/$RepoName"
Write-Host "  Сайт:        $url" -ForegroundColor Cyan
Write-Host "  RU-версія:   ${url}ru/"
Write-Host "  GitHub Pages збирається 1-2 хвилини." -ForegroundColor DarkGray
Write-Host ""
