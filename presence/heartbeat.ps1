<#
  heartbeat.ps1 — «пульс» для статуса Telegram на сайте.

  Пока на ПК запущен Telegram Desktop, скрипт раз в 30 секунд отправляет
  пинг в топик ntfy.sh. Сайт читает этот топик и показывает в блоке
  NETWORK.STATUS «В МЕРЕЖІ» / «В СЕТИ». Закрыл Telegram (или выключил ПК) —
  через ~1,5 минуты статус сам станет «НЕ В МЕРЕЖІ».

  Запуск (окно можно свернуть, главное — не закрывать):
    powershell -ExecutionPolicy Bypass -File .\presence\heartbeat.ps1

  Автозапуск при входе в Windows (один раз):
    powershell -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut(\"$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\voices-heartbeat.lnk\"); $s.TargetPath='powershell.exe'; $s.Arguments='-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"C:\Users\n3ver1ucky\Desktop\portfolio\presence\heartbeat.ps1\"'; $s.Save()"

  Проверка одного пинга:
    powershell -ExecutionPolicy Bypass -File .\presence\heartbeat.ps1 -Once

  Топик должен совпадать с telegramTopic в presence/config.js.
#>
param(
  [string]$Topic = 'voices-presence-9c4f1e7a62b84d05',
  [int]$IntervalSec = 30,
  [switch]$Once
)

$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

$Url = "https://ntfy.sh/$Topic"

# Один экземпляр: если heartbeat уже работает — тихо выходим (кроме -Once)
if (-not $Once) {
  $createdNew = $false
  $script:HeartbeatMutex = New-Object System.Threading.Mutex($true, 'Global\VoicesHeartbeat', [ref]$createdNew)
  if (-not $createdNew) { exit 0 }
}

function Test-TelegramRunning {
  $names = @('Telegram', 'TelegramDesktop', 'Telegram Desktop', 'Kotatogram', '64Gram', 'AyuGram', 'TDesktop')
  $procs = Get-Process -ErrorAction SilentlyContinue | Where-Object { $names -contains $_.ProcessName }
  return [bool]$procs
}

function Send-Heartbeat {
  try {
    Invoke-WebRequest -Uri $Url -Method Post -Body 'online' -ContentType 'text/plain' -TimeoutSec 10 -UseBasicParsing | Out-Null
    return $true
  } catch {
    return $false
  }
}

Write-Host "VOICES // heartbeat -> $Url (Ctrl+C чтобы остановить)"
$lastSent = 0.0
while ($true) {
  if (Test-TelegramRunning) {
    $ok = Send-Heartbeat
    $stamp = Get-Date -Format 'HH:mm:ss'
    if ($ok) {
      $lastSent = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() / 1000.0
      Write-Host "[$stamp] ok: Telegram запущен, пинг отправлен"
    } else {
      Write-Host "[$stamp] !: не удалось отправить пинг (нет сети?)"
    }
  } else {
    Write-Host ("[" + (Get-Date -Format 'HH:mm:ss') + "] --: Telegram не запущен, пинг не нужен")
  }
  if ($Once) { break }
  Start-Sleep -Seconds $IntervalSec
}
