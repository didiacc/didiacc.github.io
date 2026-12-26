/* 砥砥 DiDi — 健檢小工具（不收資料，結果直接在網頁上算，需要幫忙就帶入 LINE 訊息） */
(function () {
  var LINE_ADD = 'https://lin.ee/uncbnNn';
  var LINE_MSG = function (t) { return 'https://line.me/R/oaMessage/@352evqff/?' + encodeURIComponent(t); };
  var LOGO = '/assets/logo.png?v=2';
  var QR = '/assets/line-qr.png';
  var KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];
  // 接收資料的 Google Apps Script 網址（存進砥砥的 Google 試算表）
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwTcJOLMqhNqIf32fsMb8Dt3feXExqn7UaKcEyhh49HsDIXAIC4aaq-K6p34nLpSdJn/exec';

  function record(data, beacon) {
    if (!ENDPOINT) return;
    var body = JSON.stringify(data);
    try {
      if (beacon && navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain;charset=utf-8' }))) return;
      fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, keepalive: true });
    } catch (e) { /* 記錄失敗不影響使用 */ }
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }

  // 手機才能直接打開 LINE 帶入訊息；電腦打開會被 LINE 導到首頁，所以電腦改用 QR Code
  var UA = navigator.userAgent;
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile|Line\//i.test(UA) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(UA));

  // 在 el 裡畫一個 QR Code：手機掃了會打開砥砥的 LINE 並帶入訊息；畫不出來就改放加好友的 QR Code
  function qrInto(el, url) {
    var fallback = function () { el.innerHTML = '<img class="qr" src="' + QR + '" alt="砥砥 DiDi LINE 官方帳號 QR Code">'; };
    var draw = function () {
      try {
        // 可愛版 QR Code：圓點、圓角大方塊、中間放砥砥的山（容錯 Q，中間被山蓋住也掃得到）
        var q = qrcode(0, 'Q'); q.addData(url); q.make();
        var n = q.getModuleCount(), ink = '#554740';
        var lz = Math.floor(n * 0.26); if ((n - lz) % 2) lz++;
        var l0 = (n - lz) / 2, l1 = l0 + lz;
        var eye = function (r, c) { return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7); };
        var dots = '';
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
          if (!q.isDark(r, c) || eye(r, c) || (r >= l0 && r < l1 && c >= l0 && c < l1)) continue;
          dots += '<circle cx="' + (c + 0.5) + '" cy="' + (r + 0.5) + '" r="0.42"/>';
        }
        var eyes = [[0, 0], [0, n - 7], [n - 7, 0]].map(function (p) {
          return '<rect x="' + (p[1] + 0.5) + '" y="' + (p[0] + 0.5) + '" width="6" height="6" rx="1" fill="none" stroke="' + ink + '" stroke-width="1"/>' +
            '<rect x="' + (p[1] + 2) + '" y="' + (p[0] + 2) + '" width="3" height="3" rx="0.6"/>';
        }).join('');
        var lw = lz - 1, lh = lw * 289 / 400;
        var svg = '<svg role="img" aria-label="用手機 LINE 掃描，打開砥砥的 LINE" viewBox="0 0 ' + n + ' ' + n + '" style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg">' +
          '<g fill="' + ink + '">' + dots + eyes + '</g>' +
          '<image href="' + LOGO + '" x="' + (l0 + 0.5) + '" y="' + (l0 + (lz - lh) / 2) + '" width="' + lw + '" height="' + lh + '"/></svg>';
        el.style.textDecoration = 'none';
        el.innerHTML = '<div style="width:220px;max-width:72%;margin:18px auto 6px;padding:18px;background:#FFFFFF;border:1px solid #D8CCC2;border-radius:16px">' + svg + '</div>' +
          '<p style="text-align:center;font-size:14px;color:#7A6A63;margin:0 0 8px;text-decoration:none">用手機 LINE 掃描</p>';
      } catch (e) { fallback(); }
    };
    if (window.qrcode) return draw();
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
    s.onload = draw; s.onerror = fallback;
    document.head.appendChild(s);
  }

  function copyText(text, done) {
    var old = function () {
      var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (e) { /* 忽略 */ }
      document.body.removeChild(t); done();
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, old); else old();
  }

  window.DIDI = { LINE_ADD: LINE_ADD, LINE_MSG: LINE_MSG, LOGO: LOGO, QR: QR, esc: esc, record: record, MOBILE: MOBILE, qrInto: qrInto, copyText: copyText };

  window.runQuiz = function (cfg) {
    var app = document.getElementById('app');
    var st = { ans: cfg.questions.map(function () { return null; }), help: null };
    var history = [];
    var current = null;
    var rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

    function payload(line) {
      var t = tier();
      return {
        type: 'quiz',
        id: rid,
        quiz: cfg.shortName,
        answers: st.ans.map(function (a, i) { return a == null ? '' : cfg.questions[i].opts[a]; }),
        score: pct(),
        tier: t ? (t.name || t.html.replace(/<[^>]+>/g, '')) : '',
        help: st.help == null ? '' : cfg.helpOpts[st.help],
        picks: [],
        other: '',
        line: !!line
      };
    }

    function score() {
      return st.ans.reduce(function (s, a) { return s + (a === 0 ? 2 : a === 1 ? 1 : 0); }, 0);
    }
    // 顯示用：換算成 100 分（結果分段仍用原始分數判斷）
    function pct() { return Math.round(score() / (cfg.questions.length * 2) * 100); }
    function tier() {
      var s = score();
      for (var i = 0; i < cfg.tiers.length; i++) if (s >= cfg.tiers[i].min && s <= cfg.tiers[i].max) return cfg.tiers[i];
    }
    // 山形風格：上面米白（砥砥 DiDi＋健檢名稱），山從深咖啡色地面長出來；最下面深咖啡色頁尾
    if (!document.getElementById('hero')) {
      app.insertAdjacentHTML('beforebegin', '<header class="hero" id="hero"><p class="brand"><a href="/">砥砥 DiDi</a></p><h1>' + esc(cfg.shortName) +
        '</h1><img class="mtn" src="' + LOGO + '" alt="砥砥 DiDi" width="400" height="289"></header>');
      app.insertAdjacentHTML('afterend', '<footer class="ground-foot"><a href="/">回主頁</a>　<a href="/checkup/">看其他健檢</a>　<a href="/links/">砥砥的所有連結</a><br>© 2026 DiDi</footer>');
    }
    function logo() { return ''; }
    function back() { return history.length ? '<button type="button" class="back" data-act="back">← 返回</button>' : ''; }

    function go(name, push) {
      if (push !== false && current) history.push(current);
      current = name;
      app.innerHTML = logo() + (/^end/.test(name) ? '' : back()) + screens[name]();
      window.scrollTo(0, 0);
      bind();
      // 電腦版 QR Code 只帶一句短訊息（點點才不會密密麻麻）；完整答案已經存進試算表
      if (name === 'result' && !MOBILE) qrInto(document.getElementById('qrbox'), LINE_MSG('我做完' + cfg.shortName + '了'));
    }

    // 答案順序每個人隨機（最好的答案不會固定在 A）；「不清楚」這類答案固定放最後。value 仍是原本的序號，分數照算
    var order = cfg.questions.map(function (q) {
      var free = [], last = [];
      q.opts.forEach(function (o, i) { (/^不(太)?清楚$/.test(o) ? last : free).push(i); });
      for (var k = free.length - 1; k > 0; k--) {
        var r = Math.floor(Math.random() * (k + 1)), x = free[k]; free[k] = free[r]; free[r] = x;
      }
      return free.concat(last);
    });

    function radioQ(id, title, opts, chosen, ord) {
      var h = '<fieldset class="q" id="' + id + '"><legend>' + esc(title) + '<span class="req">*</span></legend>';
      ord.forEach(function (i, j) {
        var o = opts[i];
        h += '<label class="opt' + (chosen === i ? ' on' : '') + '"><input type="radio" name="' + id + '" value="' + i + '"' +
          (chosen === i ? ' checked' : '') + '><span class="key">' + KEYS[j] + '</span><span>' + esc(o) + '</span></label>';
      });
      return h + '<p class="err" hidden>請選一個答案</p></fieldset>';
    }

    var screens = {
      intro: function () {
        return cfg.introHtml +
          '<div class="actions"><button class="btn" data-act="next">下一步 →</button></div>';
      },
      quiz: function () {
        var h = cfg.separateIntro ? '' : cfg.introHtml;
        cfg.questions.forEach(function (q, i) { h += radioQ('q' + i, two(i + 1) + '｜' + q.q, q.opts, st.ans[i], order[i]); });
        return h + '<div class="actions"><button class="btn" data-act="next">下一步 →</button></div>' +
          '<p class="note">※ 答案不記名，用來了解老闆們最常遇到的問題。</p>';
      },
      result: function () {
        var t = tier();
        var h = '<p class="score"><strong>' + esc(cfg.scoreLabel) + pct() + ' 分</strong></p>';
        h += '<div class="tier">' + t.html + '</div>';
        var good = [], bad = [];
        st.ans.forEach(function (a, i) { if (a === 0) good.push(i); else bad.push(i); });
        h += '<div class="lines">';
        if (good.length && cfg.goodHeading) h += '<p><strong>' + esc(cfg.goodHeading) + '</strong></p>';
        good.forEach(function (i) { h += cfg.goodHtml(i); });
        if (bad.length && cfg.improveHeading) h += '<p style="margin-top:16px"><strong>' + esc(cfg.improveHeading) + '</strong></p>';
        bad.forEach(function (i) { h += cfg.improveHtml(i); });
        h += '</div><p class="note">' + esc(cfg.disclaimer) + '</p>';
        // 需要幫忙就直接加 LINE；不需要的人看完關掉就好
        if (!MOBILE) {
          h += '<div id="cta"><p style="margin-top:28px"><strong>需要砥砥幫忙？用手機 LINE 掃描下面的 QR Code 👇</strong></p>' +
            '<p class="muted">掃描後會打開砥砥的 LINE，按「傳送」砥砥就收到了。</p>' +
            '<div id="qrbox"></div>' +
            '<div class="actions" style="margin-top:12px"><button type="button" class="btn ghost" data-act="copy">複製我的健檢結果</button></div>' +
            '<p class="muted" style="margin-top:8px">電腦有裝 LINE 的話，也可以複製後貼到砥砥的 LINE 聊天室。</p></div>';
          return h;
        }
        h += '<div id="cta"><div class="actions"><a class="btn wide" href="' + LINE_ADD + '" target="_blank" rel="noopener" data-act="line">需要砥砥幫忙？加 LINE 聊聊 →</a></div>' +
          '<p class="muted" style="margin-top:12px">按下後會打開砥砥的 LINE，並帶入您的健檢結果，按「傳送」砥砥才會收到。</p></div>';
        return h;
      }
    };

    function thanks() {
      return '<div class="actions"><p><strong>謝謝！在 LINE 按「傳送」，砥砥就收到了 ⛰️</strong></p></div>' +
        '<p class="muted" style="margin-top:8px">如果 LINE 沒有自動打開，可以直接加砥砥的 LINE 官方帳號：<a href="' + LINE_ADD + '" target="_blank" rel="noopener">' + LINE_ADD + '</a></p>';
    }

    function message() {
      var t = tier();
      var bad = [];
      st.ans.forEach(function (a, i) { if (a !== 0) bad.push(i); });
      var m = '你好，我剛做完「' + cfg.shortName + '」，想請砥砥幫忙整理。\n總分：' + pct() + ' 分' + (t.name ? '（' + t.name + '）' : '');
      m += '\n要加強的題目：' + (bad.length ? bad.map(function (i) { return '第 ' + (i + 1) + ' 題' + (cfg.topic ? ' ' + cfg.topic[i] : ''); }).join('、') : '沒有');
      return m;
    }

    function check(ids) {
      var first = null;
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        var ok = !!el.querySelector('input:checked');
        el.classList.toggle('bad', !ok);
        el.querySelector('.err').hidden = ok;
        if (!ok && !first) first = el;
      });
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return !first;
    }

    function bind() {
      app.querySelectorAll('.q input[type=radio]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var fs = inp.closest('.q');
          fs.querySelectorAll('.opt').forEach(function (l) { l.classList.remove('on'); });
          inp.closest('.opt').classList.add('on');
          fs.classList.remove('bad');
          fs.querySelector('.err').hidden = true;
          st.ans[+fs.id.slice(1)] = +inp.value;
        });
      });

      app.querySelectorAll('[data-act]').forEach(function (b) {
        b.addEventListener('click', function () {
          var act = b.getAttribute('data-act');
          if (act === 'back') { current = null; go(history.pop(), false); return; }
          if (act === 'line') {
            st.help = 0; // 需要
            record(payload(true), true);
            b.href = LINE_MSG(message());
            setTimeout(function () { var c = document.getElementById('cta'); if (c) c.innerHTML = thanks(); }, 300);
            return;
          }
          if (act === 'copy') {
            copyText(message(), function () { b.textContent = '已複製 ✓'; });
            if (st.help !== 0) { st.help = 0; record(payload(false)); } // 電腦版：按複製就當作「需要」
            return;
          }
          if (act === 'next') {
            if (current === 'intro') return go('quiz');
            if (current === 'quiz') {
              if (!check(cfg.questions.map(function (_, i) { return 'q' + i; }))) return;
              record(payload(false));
              return go('result');
            }
          }
        });
      });
    }

    go(cfg.separateIntro ? 'intro' : 'quiz');
  };
})();
