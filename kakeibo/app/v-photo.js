(function () {
  'use strict';
  // 写真（端末の中のIndexedDBに保存。バックアップ・サーバーには含めない）
  const K = window.K, C = K.C, S = K.S, A = K.A, esc = K.esc, today = K.today;
  const DB = 'kakeibo.photos';
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('nodb'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || new Error('dberr'));
  }));
  const tx = (mode, fn) => open().then((db) => new Promise((res, rej) => { const t = db.transaction('p', mode), st = t.objectStore('p'); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }));
  const put = (rec) => tx('readwrite', (s) => s.put(rec));
  const get = (id) => tx('readonly', (s) => s.get(id));
  const del = (id) => tx('readwrite', (s) => s.delete(id));
  const keys = () => tx('readonly', (s) => s.getAllKeys());
  const urls = {}; // id -> {thumb, full}
  const pad = C.pad;

  function loadImg(file) {
    return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bad')); }; im.src = u; });
  }
  const shrink = (im, max, q) => new Promise((res, rej) => {
    const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', q);
  });
  async function addFile(file, fallbackDate) {
    let when = '';
    try { when = C.exifDate(await file.slice(0, 262144).arrayBuffer()); } catch (e) { /* 日付なし */ }
    const im = await loadImg(file);
    const full = await shrink(im, 1280, 0.72), thumb = await shrink(im, 360, 0.7);
    const id = K.nid('ph');
    await put({ id, full, thumb });
    const lm = when ? null : (file.lastModified ? null : null);
    return { id, date: when ? when.slice(0, 10) : fallbackDate, time: when ? when.slice(11, 16) : '', exif: !!when };
  }
  // 画面に出ている写真に、保存済みの画像を当てはめる
  function hydrate() {
    document.querySelectorAll('img[data-pid]').forEach((im) => {
      const id = im.dataset.pid, kind = im.dataset.kind || 'thumb', c = urls[id] || (urls[id] = {});
      if (c[kind]) { im.src = c[kind]; return; }
      get(id).then((rec) => { if (!rec || !rec[kind === 'full' ? 'full' : 'thumb']) { im.style.visibility = 'hidden'; return; } c[kind] = URL.createObjectURL(rec[kind === 'full' ? 'full' : 'thumb']); if (im.isConnected) im.src = c[kind]; else { const n = document.querySelector('img[data-pid="' + id + '"][data-kind="' + kind + '"]'); if (n) n.src = c[kind]; } }).catch(() => { im.style.visibility = 'hidden'; });
    });
  }
  const r0 = K.render; K.render = function () { r0.apply(this, arguments); hydrate(); };

  S.photoBusy = ''; S.photoView = null;
  K.photoCard = (date, list) => {
    const grid = list.length ? '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' + list.map((p) => '<button data-act="photoOpen" data-id="' + p.id + '" aria-label="写真を開く" style="padding:0;border:0;background:var(--soft,#e9e5dc);border-radius:10px;overflow:hidden;aspect-ratio:1/1;display:block"><img data-pid="' + p.id + '" data-kind="thumb" alt="写真" style="width:100%;height:100%;object-fit:cover;display:block"></button>').join('') + '</div>' : '<div class="empty" style="padding:6px 0">この日の写真はありません。</div>';
    return '<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><div class="hint" style="font-size:13px">写真' + (list.length ? '（' + list.length + '枚）' : '') + '</div>' + grid +
      '<label class="btn sec ' + (S.photoBusy ? 'off' : '') + '" style="display:flex;align-items:center;justify-content:center;cursor:pointer">' + (S.photoBusy ? esc(S.photoBusy) : '写真を足す') + '<input type="file" accept="image/*" multiple data-f="photoAdd" style="position:absolute;opacity:0;width:1px;height:1px" aria-label="写真を足す"' + (S.photoBusy ? ' disabled' : '') + '></label>' +
      '<div class="hint">写真はこのiPhoneの中だけに保存します（バックアップには入りません）。撮影日が読めるときは、その日に入ります。</div></div>';
  };
  K.F.photoAdd = { change: async (el) => {
    const files = Array.from(el.files || []); el.value = ''; if (!files.length) return;
    const sel = S.sel || today(); let ok = 0, bad = 0, moved = 0; const before = K.snapshot();
    for (let i = 0; i < files.length; i++) {
      S.photoBusy = '保存中… ' + (i + 1) + '/' + files.length; K.render();
      try { const m = await addFile(files[i], sel); S.data.photos.push({ id: m.id, date: m.date, time: m.time }); if (m.date !== sel) moved++; ok++; K.save(); } catch (e) { bad++; window.__perr = String(e && e.message || e); }
    }
    S.photoBusy = '';
    K.showToast(ok ? ok + '枚を追加しました' + (moved ? '（' + moved + '枚は撮影日に入りました）' : '') + (bad ? '。' + bad + '枚は読み込めませんでした' : '') : '写真を保存できませんでした', ok ? () => K.restore(before) : null);
    K.render();
  } };
  K.sheets.photo = function () {
    const p = S.data.photos.find((x) => x.id === S.photoView); if (!p) return '';
    const d = C.parse(p.date);
    return K.sheet(d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日' + (p.time ? ' ' + p.time : ''),
      '<img data-pid="' + p.id + '" data-kind="full" alt="写真" style="width:100%;border-radius:12px;display:block;background:var(--soft,#e9e5dc);min-height:120px">' +
      '<label class="f">日付を変える<input class="in" type="date" data-f="photoDate" value="' + esc(p.date) + '"></label>' +
      '<button class="btn sec danger" data-act="photoDel">この写真を削除</button>', '写真');
  };
  K.F.photoDate = { change: (el) => { const p = S.data.photos.find((x) => x.id === S.photoView); if (p && el.value) { p.date = el.value; K.save(); S.sel = p.date; S.calM = C.ym(p.date); S.sheet = null; K.render(); } } };
  Object.assign(A, {
    photoOpen: (d) => { S.photoView = d.id; S.sheet = 'photo'; K.render(); },
    photoDel: () => { const before = K.snapshot(), id = S.photoView; S.data.photos = S.data.photos.filter((x) => x.id !== id); S.photoView = null; S.sheet = null; K.save(); K.showToast('写真を削除しました', () => K.restore(before)); K.render(); },
  });
  const pc = K.onClose; K.onClose = () => { if (pc) pc(); S.photoView = null; };
  // 使われなくなった写真は、次に開いたときに片づける（「元に戻す」が効く間は残す）
  K.photoGC = () => keys().then((ks) => { const live = {}; S.data.photos.forEach((p) => { live[p.id] = 1; }); return Promise.all((ks || []).filter((k) => !live[k]).map(del)); }).catch(() => {});
  setTimeout(K.photoGC, 3000);
})();
