/*
 * VOICES // PRESENCE CONFIG
 * ------------------------------------------------------------
 * Настройки блока NETWORK.STATUS (статус «в сети» в Telegram и Discord).
 *
 *  telegramUser   — твой ник в Telegram (для ссылки t.me/...)
 *  discordId      — твой Discord User ID (только цифры), нужен для Lanyard:
 *                   1) зайди на сервер Lanyard: https://discord.gg/lanyard
 *                   2) Discord → Настройки → Расширенные → Режим разработчика
 *                   3) ПКМ по своему профилю → «Копировать ID пользователя»
 *                   Пока пусто — Discord показывается как «НЕТ ДАННЫХ».
 *  telegramTopic  — топик ntfy.sh, куда presence/heartbeat.ps1 шлёт пинг,
 *                   пока Telegram Desktop запущен на ПК. Пусто — «НЕТ ДАННЫХ».
 *  telegramMaxAge — сколько секунд без пинга считать «не в сети».
 */
window.VOICES_PRESENCE = {
  telegramUser: 'Voices1337',
  discordId: '956849508631863341',
  telegramTopic: 'voices-presence-9c4f1e7a62b84d05',
  telegramMaxAge: 85
};
