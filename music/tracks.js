/*
 * ПЛЕЙЛІСТ / PLAYLIST
 * ------------------------------------------------------------
 * Щоб додати свій трек — скопіюй будь-який блок нижче і зміни:
 *   title    — назва треку
 *   artist   — виконавець
 *   audio    — mp3-файл у папці music/ (наприклад, 'audio/08.mp3')
 *   lrclib   — ID пісні на lrclib.net (звідти беруться синхронізовані слова)
 *              або lrc: `[00:12.34] рядок тексту` (свої слова вручну)
 *   duration — тривалість у секундах (підказка, поки аудіо не завантажилося)
 *   cover    — обкладинка у папці music/covers/
 *   syncOffset — (необов'язково) точне підстроювання слів у секундах:
 *                плюс — слова раніше, мінус — слова пізніше (за замовчуванням 0)
 *
 * Перший трек у списку — «I Really Want to Stay at Your House» (Rosa Walton & Hallie Coggins):
 * сайт завжди починає автовідтворення з нього.
 *
 * Усі треки — локальні mp3-файли в music/audio/ (без YouTube-вбудовувань і реклами).
 * Слова підтягуються з відкритої бази LRCLIB (lrclib.net).
 */
(function () {
  var MUSIC_BASE = new URL('.', document.currentScript.src).href;

  var tracks = [
    {
      title: 'I Really Want to Stay at Your House',
      artist: 'Rosa Walton & Hallie Coggins',
      audio: 'audio/05.mp3',
      lrclib: 33157727,
      duration: 247,
      cover: 'covers/05.svg',
      syncOffset: 0.4
    },
    {
      title: 'Лирика',
      artist: 'SABYST',
      audio: 'audio/01.mp3',
      lrclib: 34348786,
      duration: 83,
      cover: 'covers/01.svg'
    },
    {
      title: 'All The Things She Said',
      artist: 't.A.T.u. — PET3RPUNX Hypertechno Remix',
      audio: 'audio/02.mp3',
      lrclib: 42361730,
      duration: 183,
      cover: 'covers/02.svg'
    },
    {
      title: 'Пьяный',
      artist: 'Катрин Штоль',
      audio: 'audio/03.mp3',
      lrclib: 38141609,
      duration: 219,
      cover: 'covers/03.svg'
    },
    {
      title: 'Белая Ночь',
      artist: 'Черниковская Хата',
      audio: 'audio/04.mp3',
      lrclib: 35555834,
      duration: 245,
      cover: 'covers/04.svg'
    },
    {
      title: 'Bury the Light',
      artist: 'Casey Edwards feat. Victor Borba',
      audio: 'audio/06.mp3',
      lrclib: 9859907,
      duration: 581,
      cover: 'covers/06.svg'
    },
    {
      title: 'After Dark x Sweater Weather',
      artist: 'mikeeysmind',
      audio: 'audio/07.mp3',
      lrclib: 5405244,
      duration: 288,
      cover: 'covers/07.svg'
    }
  ];

  tracks.forEach(function (t) {
    if (t.cover) t.cover = new URL(t.cover, MUSIC_BASE).href;
    if (t.audio) t.audio = new URL(t.audio, MUSIC_BASE).href;
  });

  window.PORTFOLIO_TRACKS = tracks;
})();
