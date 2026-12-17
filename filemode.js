// BludTag loader.  Classic script (not a module) so it also works when index.html is simply double-clicked.
//
// Why start.bat existed: a page opened from disk (file://) is not allowed to read other files next to it - not the
// maps, models or sounds - and cannot load ES modules.  So there are two ways the game starts now:
//
//   http://localhost / a web host  -> loads js/main.js as a normal module (exactly as before, start.bat still works)
//   double-clicked index.html      -> loads the pre-built bludtag.bundle.js (all the js/ files in one classic script),
//                                     and the game's data files are read from the game folder, which you pick ONCE
//                                     with a folder-picker button (Chrome / Edge remember it for next time).
(function () {
  'use strict';

  var IS_FILE = location.protocol === 'file:';
  // Over http(s) without packed files (an old-style folder with the raw maps/models/sounds) the game loads as normal modules.
  function bootModules() {
    var m = document.createElement('script');
    m.type = 'module';
    m.src = 'js/main.js';
    document.body.appendChild(m);
    var g = document.getElementById('bt-gate');
    if (g) g.remove();
  }

  var BASE = new URL('./', location.href).href; // file:///.../BludTag/
  var MIME = {
    html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json',
    webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml',
    glb: 'model/gltf-binary', gltf: 'model/gltf+json', ogg: 'audio/ogg', wav: 'audio/wav', mp3: 'audio/mpeg',
    wasm: 'application/wasm', bin: 'application/octet-stream', bvh: 'application/octet-stream',
  };
  var lookup = null; // async (relativePath) -> File | null   (set once the folder is chosen)

  // ------------------------------------------------------------------ path helpers
  function relPath(url) {
    var u;
    try { u = new URL(url, document.baseURI).href; } catch (e) { return null; }
    if (u.indexOf(BASE) !== 0) return null;
    var p = u.slice(BASE.length).split(/[?#]/)[0];
    try { p = decodeURIComponent(p); } catch (e) { /* keep as is */ }
    return p === '' || p.slice(-1) === '/' ? p + 'index.html' : p;
  }
  function mimeOf(path) {
    return MIME[path.slice(path.lastIndexOf('.') + 1).toLowerCase()] || 'application/octet-stream';
  }

  // ------------------------------------------------------------------ the shims (installed once a folder is chosen)
  function installShims() {
    var realFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var isReq = typeof Request !== 'undefined' && input instanceof Request;
      var url = isReq ? input.url : String(input);
      var rel = relPath(url);
      if (rel === null) return realFetch(input, init);
      var method = ((init && init.method) || (isReq && input.method) || 'GET').toUpperCase();
      if (method !== 'GET' && method !== 'HEAD') return Promise.resolve(new Response(null, { status: 404 })); // photo uploads, ban/report mailboxes: need a server
      return lookup(rel).then(function (file) {
        if (!file) return new Response(null, { status: 404, statusText: 'Not Found' });
        return new Response(method === 'HEAD' ? null : file, {
          status: 200,
          headers: { 'content-type': mimeOf(rel), 'content-length': String(file.size) },
        });
      });
    };

    // Textures loaded through <img> can't be used by WebGL from file:// (the browser treats them as cross-site), so image
    // files are read from the chosen folder and handed over as blob: URLs instead.
    var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      configurable: true,
      enumerable: d.enumerable,
      get: function () { return d.get.call(this); },
      set: function (v) {
        var img = this, rel = relPath(v);
        if (rel === null) { d.set.call(img, v); return; }
        lookup(rel).then(function (file) {
          if (!file) { d.set.call(img, v); return; }
          var blobUrl = URL.createObjectURL(file);
          var free = function () { setTimeout(function () { URL.revokeObjectURL(blobUrl); }, 1000); };
          img.addEventListener('load', free, { once: true });
          img.addEventListener('error', free, { once: true });
          d.set.call(img, blobUrl);
        });
      },
    });
  }

  // ------------------------------------------------------------------ ways of reading the folder
  function fromDirectoryHandle(root) {
    var dirs = new Map();
    function dir(p) {
      if (p === '') return Promise.resolve(root);
      if (!dirs.has(p)) {
        var i = p.lastIndexOf('/');
        dirs.set(p, dir(i < 0 ? '' : p.slice(0, i)).then(function (parent) {
          return parent ? parent.getDirectoryHandle(p.slice(i + 1)).catch(function () { return null; }) : null;
        }));
      }
      return dirs.get(p);
    }
    return function (path) {
      var i = path.lastIndexOf('/');
      return dir(i < 0 ? '' : path.slice(0, i)).then(function (d) {
        return d ? d.getFileHandle(path.slice(i + 1)).then(function (h) { return h.getFile(); }).catch(function () { return null; }) : null;
      });
    };
  }
  function fromFileList(files) {
    var map = new Map();
    for (var i = 0; i < files.length; i++) {
      var p = files[i].webkitRelativePath || files[i].name;
      map.set(p.slice(p.indexOf('/') + 1), files[i]); // drop the picked folder's own name
    }
    return function (path) { return Promise.resolve(map.get(path) || null); };
  }

  // remembered folder (Chrome / Edge): the handle is kept in IndexedDB, one per copy of the game
  var KEY = 'folder:' + BASE;
  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('bludtag-file-mode', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('h'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet() {
    return idb().then(function (db) {
      return new Promise(function (res) {
        var q = db.transaction('h').objectStore('h').get(KEY);
        q.onsuccess = function () { res(q.result || null); };
        q.onerror = function () { res(null); };
      });
    }).catch(function () { return null; });
  }
  function idbPut(h) {
    return idb().then(function (db) {
      return new Promise(function (res) {
        var t = db.transaction('h', 'readwrite');
        t.objectStore('h').put(h, KEY);
        t.oncomplete = t.onerror = function () { res(); };
      });
    }).catch(function () {});
  }

  // ------------------------------------------------------------------ the little start screen
  var gate = document.createElement('div');
  gate.id = 'bt-gate';
  gate.style.cssText = 'position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;' +
    'background:#04342c;color:#fff;font:500 18px Fredoka,system-ui,sans-serif;text-align:center;padding:24px';
  document.body.appendChild(gate);
  function btnCss(big) {
    return 'font:700 ' + (big ? 26 : 16) + 'px Fredoka,system-ui,sans-serif;padding:' + (big ? '16px 34px' : '8px 16px') + ';border:0;border-radius:14px;cursor:pointer;' +
      'background:' + (big ? '#ffd23f' : 'rgba(255,255,255,.15)') + ';color:' + (big ? '#04342c' : '#fff');
  }
  function screen(msg, buttons, err) {
    gate.textContent = '';
    var h = document.createElement('div');
    h.textContent = 'BLUDTAG';
    h.style.cssText = 'font:700 44px Fredoka,system-ui,sans-serif;letter-spacing:2px';
    gate.appendChild(h);
    if (msg) {
      var p = document.createElement('div');
      p.textContent = msg;
      p.style.cssText = 'max-width:560px;line-height:1.35;opacity:.92';
      gate.appendChild(p);
    }
    if (err) {
      var e = document.createElement('div');
      e.textContent = err;
      e.style.cssText = 'max-width:560px;color:#ff9f9f;line-height:1.35';
      gate.appendChild(e);
    }
    (buttons || []).forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.label;
      el.style.cssText = btnCss(b.big);
      el.onclick = b.run;
      gate.appendChild(el);
    });
  }

  function startGame(find) {
    return find('index.html').then(function (f) {
      if (!f) throw new Error("That folder doesn't look like the BludTag folder (no index.html inside). Pick the folder that contains this index.html.");
      return find('bludtag.bundle.js');
    }).then(function (b) {
      if (!b) throw new Error('bludtag.bundle.js is missing from the game folder. Copy it in next to index.html.');
      lookup = find;
      installShims();
      screen('Starting...');
      var s = document.createElement('script');
      s.src = 'bludtag.bundle.js';
      s.onload = function () { gate.remove(); };
      s.onerror = function () { screen('', [], 'Could not load bludtag.bundle.js.'); };
      document.body.appendChild(s);
    });
  }

  var HELP = 'Pick the BludTag game folder (the one this page is in). You only need to do this once - after that it remembers.';
  var HELP_NOMEM = 'Pick the BludTag game folder (the one this page is in). Your browser will ask you to confirm - that just lets the page read the game files.';
  var canHandle = typeof window.showDirectoryPicker === 'function';

  function pickWithInput(errMsg) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.webkitdirectory = true;
    inp.multiple = true;
    inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = function () {
      if (!inp.files.length) return;
      screen('Reading the file list...');
      startGame(fromFileList(inp.files)).catch(function (e) { choose(e.message); });
    };
    inp.click();
  }
  function pickWithHandle() {
    window.showDirectoryPicker({ id: 'bludtag', mode: 'read' }).then(function (h) {
      return startGame(fromDirectoryHandle(h)).then(function () { return idbPut(h); });
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return; // closed the picker: stay on this screen
      choose(e && e.message ? e.message : String(e));
    });
  }
  function choose(err) {
    var b = [];
    if (canHandle) {
      b.push({ label: 'SELECT THE BLUDTAG FOLDER', big: true, run: pickWithHandle });
      b.push({ label: 'use the older folder picker instead', run: pickWithInput });
    } else {
      b.push({ label: 'SELECT THE BLUDTAG FOLDER', big: true, run: pickWithInput });
    }
    screen(canHandle ? HELP : HELP_NOMEM, b, err);
  }

  // ------------------------------------------------------------------ packed mode: data/*.js (no folder picker at all)
  // make-data.py packs every map / model / sound into small .js files, which a page opened from disk IS allowed to load.
  // base64 -> Blob without fetch('data:...'), which some browsers / extensions refuse for big strings
  function b64ToBlob(b64) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u]);
  }
  // Packs: maps/p000.js, models/p000.js ... each holds many files (or 12 MB pieces of a big one) as base64 text.
  var packLoads = {};
  function loadPack(id, force) {
    if (force) delete packLoads[id];
    if (!packLoads[id]) {
      packLoads[id] = new Promise(function (ok, no) {
        var tries = 0;
        (function go() {
          var sc = document.createElement('script');
          sc.src = id + '.js' + (tries ? '?retry' + tries : '');
          sc.onload = function () { sc.remove(); ok(); };
          sc.onerror = function () {
            sc.remove();
            if (++tries < 2) { go(); return; }
            delete packLoads[id];
            no(new Error('Could not load ' + id + '.js - it is missing from the folder or something is blocking script files (ad blocker?).'));
          };
          document.head.appendChild(sc);
        })();
      });
    }
    return packLoads[id];
  }
  var smallCache = new Map();
  function embeddedLookup() {
    var M = window.__BTM;
    return function (path) {
      var info = M[path];
      if (!info) return Promise.resolve(null);
      if (smallCache.has(path)) return Promise.resolve(smallCache.get(path));
      var packs = info[1], parts = new Array(packs.length), i = 0;
      function chunk(k, force) {
        var key = path + '#' + k;
        return loadPack(packs[k], force).then(function () {
          var b64 = window.__BTC && window.__BTC[key];
          if (b64 === undefined) {
            if (force) throw new Error('bad data chunk ' + key);
            return chunk(k, true); // another request already took it: load the pack again
          }
          if (b64.length > 2000000) delete window.__BTC[key]; // big ones are not kept as text
          parts[k] = b64ToBlob(b64);
        });
      }
      function next() { return i >= packs.length ? Promise.resolve() : chunk(i++).then(next); }
      return next().then(function () {
        var bl = new Blob(parts);
        if (bl.size < 2000000) smallCache.set(path, bl);
        return bl;
      }).catch(function (e) { console.warn(e.message); return null; });
    };
  }
  function bootPacked() {
    lookup = embeddedLookup();
    installShims();
    var s = document.createElement('script');
    s.src = 'bludtag.bundle.js';
    s.onload = function () { gate.remove(); };
    s.onerror = function () { screen('', [], 'Could not load bludtag.bundle.js - is it in the same folder as index.html?'); };
    document.body.appendChild(s);
  }
  var probe = document.createElement('script');
  probe.src = 'packed-manifest.js';
  probe.onload = function () { bootPacked(); };
  probe.onerror = function () {
    probe.remove();
    if (IS_FILE) { bootPicker(); return; }
    // a web host: is it an old-style folder with js/main.js and the raw assets? otherwise say what is missing
    window.fetch('js/main.js', { method: 'HEAD' }).then(function (r) {
      if (r.ok) bootModules();
      else screen('', [], 'The game files are not all on this site: packed-manifest.js (and the maps / models / sounds / js / vendor folders) must be uploaded next to index.html.');
    }).catch(function () { screen('', [], 'Could not reach the game files (packed-manifest.js).'); });
  };
  document.head.appendChild(probe);

  // boot (folder-picker fallback, only when there is no packed-manifest.js): reuse the remembered folder if there is one
  function bootPicker() {
  if (!canHandle) { choose(); return; }
  idbGet().then(function (h) {
    if (!h || !h.queryPermission) { choose(); return; }
    h.queryPermission({ mode: 'read' }).then(function (state) {
      var go = function () {
        startGame(fromDirectoryHandle(h)).catch(function (e) { choose(e.message); });
      };
      if (state === 'granted') { go(); return; }
      screen('Welcome back! The browser needs one click to let the game read its files again.', [
        {
          label: 'PLAY  (folder: ' + h.name + ')', big: true,
          run: function () {
            h.requestPermission({ mode: 'read' }).then(function (s) { if (s === 'granted') go(); else choose(); }).catch(function () { choose(); });
          },
        },
        { label: 'choose a different folder', run: function () { choose(); } },
      ]);
    }).catch(function () { choose(); });
  });
  }
})();
