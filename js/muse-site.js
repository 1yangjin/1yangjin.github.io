/* Muse site player + PJAX: include once per page (except homepage).
   <script src="/js/muse-site.js" defer></script>
   Keeps the playlist playing across page switches by only swapping article.main. */
(function () {
  if (window.__museSiteLoaded) return;
  window.__museSiteLoaded = true;

  var BASE = '/';
  var PLAYLIST_ID = '6913419280';

  function isHome(u) {
    return u.pathname === BASE || u.pathname === BASE + 'index.html';
  }

  /* ---------- styles ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#aplayer.aplayer-fixed{background:transparent;box-shadow:none;max-width:340px;z-index:9999}',
    '#aplayer .aplayer-title,#aplayer .aplayer-author{color:#333}',
    '#aplayer .aplayer-list{background:rgba(255,255,255,.9)}',
    '#aplayer.aplayer-fixed:hover .aplayer-body{width:min(340px,calc(100vw - 20px))}',
    '#aplayer.aplayer-fixed:hover .aplayer-info{display:block!important}',
    '#aplayer .aplayer-info .aplayer-music{color:#333}',
    '#aplayer .aplayer-body{background:rgba(255,255,255,.55)}',
    /* lyrics: no frosted glass over them, keep readable on any background */
    '.aplayer-lrc{bottom:76px!important;transition:bottom .3s ease,opacity .3s ease;background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;z-index:10000!important;pointer-events:none}',
    'body .aplayer-lrc p{color:#444!important;text-shadow:0 1px 2px rgba(255,255,255,.95),0 0 8px rgba(255,255,255,.9)}',
    'body .aplayer-lrc p.aplayer-lrc-current{color:#111!important;font-weight:600}',
    '#aplayer.aplayer-narrow .aplayer-lrc{bottom:8px!important;opacity:.75}',
    'html.dark #aplayer .aplayer-body{background:rgba(28,28,28,.9)}html.dark #aplayer .aplayer-title,html.dark #aplayer .aplayer-author,html.dark #aplayer .aplayer-info .aplayer-music{color:#a8a8a8}html.dark #aplayer .aplayer-list{background:rgba(28,28,28,.96);color:#9a9a9a;border-color:#333}html.dark #aplayer .aplayer-list ol li{border-top-color:#333}html.dark #aplayer .aplayer-list ol li.aplayer-list-light{background:#2e2e2e}html.dark #aplayer .aplayer-list ol li:hover{background:#2a2a2a}html.dark #aplayer .aplayer-list{scrollbar-color:#444 #1c1c1c}html.dark #aplayer .aplayer-list::-webkit-scrollbar{width:6px}html.dark #aplayer .aplayer-list::-webkit-scrollbar-thumb{background:#444}html.dark #aplayer .aplayer-list::-webkit-scrollbar-track{background:#1c1c1c}html.dark #aplayer .aplayer-body{border-top:1px solid #333;background:#1c1c1c}html.dark #aplayer.aplayer-narrow .aplayer-body{background:#1c1c1c}html.dark #aplayer .aplayer-miniswitcher{background:#2e2e2e}html.dark body .aplayer-lrc p{color:#8c8c8c!important;text-shadow:0 1px 2px rgba(0,0,0,.9)}html.dark body .aplayer-lrc p.aplayer-lrc-current{color:#b5b5b5!important}'
  ].join('\n');
  document.head.appendChild(css);

  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://cdn.jsdelivr.net/npm/aplayer@1.10.1/dist/APlayer.min.css';
  document.head.appendChild(link);

  /* ---------- player ---------- */
  function initPlayer() {
    if (document.getElementById('aplayer')) return;
    var div = document.createElement('div');
    div.id = 'aplayer';
    document.body.appendChild(div);

    var apis = [
      'https://api.i-meto.com/meting/api?server=netease&type=playlist&id=' + PLAYLIST_ID,
      'https://api.injahow.cn/meting/?server=netease&type=playlist&id=' + PLAYLIST_ID
    ];
    function tryApi(i) {
      if (i >= apis.length) return;
      fetch(apis[i] + '&_=' + Date.now()).then(function (r) { return r.json(); }).then(function (list) {
        if (!list || !list.length) throw new Error('empty');
        var vipReplace = {'22701048':'410373'};
        list = list.map(function(t){var m=(t.url||'').match(/id=(\d+)/);var id=m?m[1]:'';if(vipReplace[id])id=vipReplace[id];return {name:t.name||t.title,artist:t.artist||t.author,url:id?('https://api.injahow.cn/meting/?server=netease&type=url&id='+id):t.url,pic:t.pic||t.cover,lrc:id?('https://api.injahow.cn/meting/?server=netease&type=lrc&id='+id):t.lrc};});
        var extraIds = ['3437184607']; /* 弥漫的烟散不出留在房间-池袋西口 + Dramamine x2 */
        Promise.all(extraIds.map(function (id) {
          return fetch('https://api.injahow.cn/meting/?server=netease&type=song&id=' + id + '&_=' + Date.now())
            .then(function (r) { return r.json(); }).then(function (x) { return x && x[0]; }).catch(function () { return null; });
        })).then(function (extra) {
          var seen = {};
          list.forEach(function (t) { seen[t.name + '|' + t.artist] = true; });
          extra.forEach(function (t) {
            if (t && !seen[t.name + '|' + t.artist]) {
              var idx = list.findIndex(function (x) { return x.name === '致你'; });
              if (idx >= 0) list.splice(idx, 0, t); else list.push(t);
            }
          });
          window.__musePlayer = new APlayer({
          container: div, fixed: true, mini: false, autoplay: false,
          order: 'random', volume: 0.8, lrcType: 3, audio: list
          });
        });
      }).catch(function () { tryApi(i + 1); });
    }
    if (window.APlayer) { tryApi(0); return; }
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/aplayer@1.10.1/dist/APlayer.min.js';
    s.onload = function () { tryApi(0); };
    document.body.appendChild(s);
  }

  /* ---------- nav active state ---------- */
  function updateNav(url) {
    var path = new URL(url, location.href).pathname;
    document.querySelectorAll('.masthead .menu li').forEach(function (li) {
      var a = li.querySelector('a'); if (!a) return;
      var ap = new URL(a.href).pathname;
      var active = ap === '/' ? path === '/' : path.indexOf(ap) === 0;
      li.classList.toggle('active', active);
    });
  }

  /* ---------- PJAX navigation ---------- */
  function go(url, push) {
    fetch(url, { headers: { 'X-Requested-With': 'pjax' } })
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var next = doc.querySelector('article.main');
        var cur = document.querySelector('article.main');
        if (!cur) throw new Error('no main');
        if (next) {
          cur.innerHTML = next.innerHTML;
        } else {
          /* older posts have malformed HTML that DOMParser reshapes;
             fall back to extracting article.main by regex */
          var m = html.match(/<article class="main">([\s\S]*?)<\/article>/);
          if (!m) throw new Error('no main in fetched page');
          cur.innerHTML = m[1];
        }
        var tm = html.match(/<title[^>]*>([^<]*)<\/title>/);
        document.title = tm ? tm[1] : doc.title;
        updateNav(url);
        if (push) history.pushState({ pjax: true }, '', url);
        window.scrollTo(0, 0);
      })
      .catch(function () { location.href = url; });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    var url;
    try { url = new URL(a.href, location.href); } catch (_) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname.indexOf(BASE) !== 0) return;
    if (isHome(url)) return; /* homepage: normal navigation, music stops */
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    go(url.href, true);
  });

  window.addEventListener('popstate', function () {
    var url = new URL(location.href);
    if (isHome(url)) { location.reload(); return; }
    go(location.href, false);
  });

  updateNav(location.href);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPlayer);
  } else {
    initPlayer();
  }
})();

/* Click heart effect, restored 2026-12-30 */
(function(){var colors=['#e91e63','#f06292','#ff8a80','#ba68c8','#64b5f6'];document.addEventListener('click',function(e){var h=document.createElement('span');h.textContent='❤';h.style.cssText='position:fixed;left:'+(e.clientX-8)+'px;top:'+(e.clientY-8)+'px;color:'+colors[Math.floor(Math.random()*colors.length)]+';font-size:16px;pointer-events:none;z-index:99999;transition:all 1s ease-out;opacity:1';document.body.appendChild(h);requestAnimationFrame(function(){h.style.top=(e.clientY-60)+'px';h.style.opacity='0'});setTimeout(function(){h.remove()},1050)});})();
