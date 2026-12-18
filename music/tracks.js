/*
 * ПЛЕЙЛІСТ / PLAYLIST
 * ------------------------------------------------------------
 * Щоб додати свій трек — скопіюй будь-який блок нижче і зміни:
 *   title    — назва треку
 *   artist   — виконавець
 *   youtube  — ID відео з YouTube (частина після watch?v=)
 *   lrclib   — ID пісні на lrclib.net (звідти беруться синхронізовані слова)
 *              або lrc: `[00:12.34] рядок тексту` (свої слова вручну)
 *   duration — тривалість у секундах (підказка, поки YouTube не завантажився)
 *   cover    — обкладинка у папці music/covers/
 *   syncOffset — (необов'язково) точне підстроювання слів у секундах:
 *                плюс — слова раніше, мінус — слова пізніше (за замовчуванням 0)
 *
 * Перший трек у списку — «Лирика» (SABYST): сайт завжди починає автовідтворення з нього.
 *
 * Аудіофайли на сайті не зберігаються: треки грає офіційний YouTube-плеєр,
 * а слова підтягуються з відкритої бази LRCLIB (lrclib.net) під час відтворення.
 */
(function () {
  var MUSIC_BASE = new URL('.', document.currentScript.src).href;

  var tracks = [
    {
      title: 'Лирика',
      artist: 'SABYST',
      youtube: 'ZHYvlEBFmNM',
      lrclib: 34348786,
      duration: 83,
      cover: 'covers/01.svg'
    },
    {
      title: 'All The Things She Said',
      artist: 't.A.T.u. — PET3RPUNX Hypertechno Remix',
      youtube: '4OzMLd02dT0',
      lrclib: 42361730,
      duration: 184,
      cover: 'covers/02.svg'
    },
    {
      title: 'Пьяный',
      artist: 'Катрин Штоль',
      youtube: 't32JgC_C8-8',
      lrclib: 38141609,
      duration: 219,
      cover: 'covers/03.svg'
    },
    {
      title: 'Белая Ночь',
      artist: 'Черниковская Хата',
      youtube: 'sKMccxgUD9s',
      lrclib: 35555834,
      duration: 245,
      cover: 'covers/04.svg'
    },
    {
      title: 'I Really Want to Stay at Your House',
      artist: 'Rosa Walton & Hallie Coggins',
      youtube: 'gzbLODUb1sA',
      lrclib: 33157727,
      duration: 246,
      cover: 'covers/05.svg'
    },
    {
      title: 'Bury the Light',
      artist: 'Casey Edwards feat. Victor Borba',
      youtube: 'pvy9km7g6fw',
      lrclib: 9859907,
      duration: 581,
      cover: 'covers/06.svg'
    },
    {
      title: 'After Dark x Sweater Weather',
      artist: 'mikeeysmind',
      youtube: 'n-beEGDTcsg',
      lrclib: 5405244,
      duration: 288,
      cover: 'covers/07.svg'
    }
  ];

  tracks.forEach(function (t) {
    if (t.cover) t.cover = new URL(t.cover, MUSIC_BASE).href;
  });

  window.PORTFOLIO_TRACKS = tracks;
})();
