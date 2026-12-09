(function () {
  'use strict';

  /* ---------- category filter (home page) ---------- */
  document.querySelectorAll('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cat = btn.getAttribute('data-filter');
      document.querySelectorAll('[data-filter]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      document.querySelectorAll('#products .card').forEach(function (c) {
        c.hidden = !(cat === 'all' || c.getAttribute('data-cat') === cat);
      });
    });
  });

  /* ---------- bidi: isolate latin runs inside arabic text ---------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, BDI: 1, CODE: 1, PRE: 1, TEXTAREA: 1, SVG: 1 };
  var LATIN = /[A-Za-z][A-Za-z0-9&+._'’\/-]*/g;

  function isolate(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var p = node.parentNode;
      if (!p || SKIP[p.nodeName]) return;
      var t = node.nodeValue;
      if (!t || t.indexOf('Latin') === 0 || !/[A-Za-z]/.test(t)) return;
      LATIN.lastIndex = 0;
      var frag = document.createDocumentFragment(), last = 0, m, hit = false;
      while ((m = LATIN.exec(t))) {
        hit = true;
        if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
        var b = document.createElement('bdi');
        b.setAttribute('dir', 'ltr');
        b.textContent = m[0];
        frag.appendChild(b);
        last = m.index + m[0].length;
      }
      if (!hit) return;
      if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
      p.replaceChild(frag, node);
    });
  }

  try { isolate(document.body); } catch (e) { /* keep the page usable */ }

  /* ---------- product gallery + fullscreen lightbox ---------- */
  var gal = document.querySelector('.gallery');
  var mainImg = gal ? gal.querySelector('.gmain img') : null;
  var thumbBtns = gal ? [].slice.call(gal.querySelectorAll('.thumbs button')) : [];
  var srcs = thumbBtns.map(function (b) {
    return b.getAttribute('data-src') || (b.querySelector('img') || {}).src || '';
  }).filter(Boolean);

  if (gal && mainImg && srcs.length) {
    var idx = 0;
    var lb = document.createElement('div');
    lb.className = 'lb';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'صور المنتج بالحجم الكامل');
    lb.innerHTML =
      '<div class="lb-bar"><span class="lb-count" aria-live="polite"></span>' +
      '<button type="button" class="lb-close" aria-label="إغلاق الصور">✕</button></div>' +
      '<div class="lb-stage">' +
      '<img class="lb-img" alt="" draggable="false">' +
      '<button type="button" class="lb-prev" aria-label="الصورة التالية">‹</button>' +
      '<button type="button" class="lb-next" aria-label="الصورة السابقة">›</button>' +
      '<p class="lb-hint">دبل تاتش أو إصبعين للتكبير</p>' +
      '</div><div class="lb-strip"></div>';
    document.body.appendChild(lb);

    var lbImg = lb.querySelector('.lb-img');
    var lbCount = lb.querySelector('.lb-count');
    var lbStrip = lb.querySelector('.lb-strip');
    var stage = lb.querySelector('.lb-stage');
    var gcountEl = null;

    srcs.forEach(function (src, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'صورة ' + (i + 1));
      b.setAttribute('data-i', String(i));
      var im = document.createElement('img');
      im.src = src;
      im.alt = '';
      im.loading = 'lazy';
      b.appendChild(im);
      b.addEventListener('click', function () { show(i); });
      lbStrip.appendChild(b);
    });

    var scale = 1, tx = 0, ty = 0;

    function apply() {
      lbImg.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
      lbImg.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
    }
    function resetZoom() { scale = 1; tx = 0; ty = 0; apply(); }
    function zoomAt(factor, cx, cy) {
      var next = Math.min(4, Math.max(1, scale * factor));
      if (next === scale) return;
      var r = lbImg.getBoundingClientRect();
      var ox = cx - (r.left + r.width / 2);
      var oy = cy - (r.top + r.height / 2);
      tx = ox - (ox - tx) * (next / scale);
      ty = oy - (oy - ty) * (next / scale);
      scale = next;
      if (scale === 1) { tx = 0; ty = 0; }
      apply();
    }
    function clampPan() {
      if (scale <= 1) { tx = 0; ty = 0; return; }
      var maxX = (lbImg.clientWidth * (scale - 1)) / 2 + 40;
      var maxY = (lbImg.clientHeight * (scale - 1)) / 2 + 40;
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
    }

    function show(i) {
      idx = (i + srcs.length) % srcs.length;
      lbImg.src = srcs[idx];
      lbCount.textContent = (idx + 1) + ' / ' + srcs.length;
      if (gcountEl) gcountEl.textContent = (idx + 1) + ' / ' + srcs.length;
      resetZoom();
      [].forEach.call(lbStrip.children, function (b, j) {
        b.setAttribute('aria-current', j === idx ? 'true' : 'false');
      });
      thumbBtns.forEach(function (b, j) {
        b.setAttribute('aria-current', j === idx ? 'true' : 'false');
      });
      if (mainImg) mainImg.src = srcs[idx];
    }

    function open(i) {
      show(typeof i === 'number' ? i : idx);
      lb.hidden = false;
      document.body.classList.add('lb-open');
      lb.querySelector('.lb-close').focus();
    }
    function close() {
      lb.hidden = true;
      document.body.classList.remove('lb-open');
      resetZoom();
      if (mainImg) mainImg.focus && mainImg.focus();
    }

    mainImg.parentElement.classList.add('zoomable');
    mainImg.parentElement.addEventListener('click', function () { open(idx); });
    lb.querySelector('.lb-close').addEventListener('click', close);
    /* RTL: the left (start) arrow advances, the right arrow goes back — matches swipe and keyboard */
    lb.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
    lb.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });

    /* swipe / drag / pinch */
    var pointers = {}, startDist = 0, startScale = 1, dragging = false, sx = 0, sy = 0, moved = 0;

    stage.addEventListener('pointerdown', function (e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        startDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        startScale = scale;
      } else {
        dragging = scale > 1;
        sx = e.clientX; sy = e.clientY; moved = 0;
      }
      if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
    });

    stage.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var target = Math.min(4, Math.max(1, startScale * (d / startDist)));
        scale = target;
        clampPan();
        apply();
        e.preventDefault();
        return;
      }
      if (scale > 1) {
        tx += e.clientX - sx;
        ty += e.clientY - sy;
        sx = e.clientX; sy = e.clientY;
        clampPan();
        apply();
        e.preventDefault();
      } else {
        moved = Math.max(moved, Math.abs(e.clientX - sx));
      }
    });

    function endPointer(e) {
      var ids = Object.keys(pointers);
      if (ids.length === 1 && scale === 1 && moved > 50 && e.clientX !== undefined) {
        var dx = e.clientX - sx;
        if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      }
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length < 2) startDist = 0;
      if (scale <= 1) { tx = 0; ty = 0; apply(); }
      moved = 0;
    }
    stage.addEventListener('pointerup', endPointer);
    stage.addEventListener('pointercancel', endPointer);

    /* double tap / double click zoom */
    var lastTap = 0, lastX = 0, lastY = 0;
    stage.addEventListener('pointerup', function (e) {
      var now = Date.now();
      if (now - lastTap < 320 && Math.hypot(e.clientX - lastX, e.clientY - lastY) < 40) {
        if (scale > 1) { resetZoom(); } else { zoomAt(2.5, e.clientX, e.clientY); }
        lastTap = 0;
      } else {
        lastTap = now; lastX = e.clientX; lastY = e.clientY;
      }
    });
    stage.addEventListener('wheel', function (e) {
      if (lb.hidden) return;
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY);
    }, { passive: false });

    /* keyboard */
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { close(); }
      else if (e.key === 'ArrowRight') { show(idx - 1); }
      else if (e.key === 'ArrowLeft') { show(idx + 1); }
      else if (e.key === '+' || e.key === '=') { zoomAt(1.3, window.innerWidth / 2, window.innerHeight / 2); }
      else if (e.key === '-') { zoomAt(1 / 1.3, window.innerWidth / 2, window.innerHeight / 2); }
    });

    /* thumbs on the page switch the main image too */
    thumbBtns.forEach(function (b, i) {
      b.addEventListener('click', function () { show(i); });
    });

    /* in-page swipe/drag on the main image */
    var gmain = mainImg.parentElement;
    mainImg.draggable = false;
    mainImg.style.webkitUserDrag = 'none';
    var gx = 0, gy = 0, gdown = false, gswiped = false, gdragging = false;

    gcountEl = document.createElement('span');
    gcountEl.className = 'gcount';
    gcountEl.setAttribute('aria-hidden', 'true');
    gcountEl.textContent = (idx + 1) + ' / ' + srcs.length;
    gmain.appendChild(gcountEl);

    gmain.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      gdown = true; gswiped = false; gdragging = false; gx = e.clientX; gy = e.clientY;
    });

    gmain.addEventListener('pointermove', function (e) {
      if (!gdown) return;
      var dx = e.clientX - gx, dy = e.clientY - gy;
      if (!gdragging && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { gdragging = true; }
      if (!gdragging) return;
      e.preventDefault();
      gmain.style.transform = 'translateX(' + Math.max(-48, Math.min(48, dx * 0.35)) + 'px)';
    });

    function gEnd(e) {
      if (!gdown) return;
      gdown = false;
      var dx = (e && e.clientX !== undefined ? e.clientX : gx) - gx;
      gmain.style.transform = '';
      if (gdragging && Math.abs(dx) > 40) { gswiped = true; show(idx + (dx < 0 ? 1 : -1)); }
      gdragging = false;
    }
    gmain.addEventListener('pointerup', gEnd);
    gmain.addEventListener('pointercancel', function () { gdown = false; gdragging = false; gmain.style.transform = ''; });

    /* a swipe must not also open the lightbox */
    gmain.addEventListener('click', function (e) {
      if (gswiped) { e.stopPropagation(); e.preventDefault(); gswiped = false; }
    }, true);

    apply();
  }

  /* ---------- analytics ---------- */
  document.querySelectorAll('a[data-item-id]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (typeof gtag !== 'function') return;
      gtag('event', 'select_item', {
        item_list_name: 'amazon-picks',
        items: [{
          item_id: a.getAttribute('data-item-id'),
          item_name: a.getAttribute('data-item-name') || '',
          item_brand: a.getAttribute('data-item-brand') || '',
          price: parseFloat(a.getAttribute('data-item-price') || '0')
        }]
      });
    });
  });
})();
