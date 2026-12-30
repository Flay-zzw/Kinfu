(function () {
  'use strict';

  var data = window.require('data');
  var rel = window.require('relation');
  var quiz = window.require('quiz');
  var card = window.require('card');

  var appEl = document.getElementById('app');
  var navBack = document.getElementById('navBack');
  var navTitle = document.getElementById('navTitle');
  var navHome = document.getElementById('navHome');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  // 对应 miniprogram/utils/store.js
  var store = {
    isUnlocked: function () { return localStorage.getItem('hot3_unlocked') === '1'; },
    unlock: function () { localStorage.setItem('hot3_unlocked', '1'); },
    getBest: function () {
      try { return JSON.parse(localStorage.getItem('quiz_best') || 'null'); }
      catch (e) { return null; }
    },
    setBest: function (v) { localStorage.setItem('quiz_best', JSON.stringify(v)); },
    reset: function () {
      localStorage.removeItem('hot3_unlocked');
      localStorage.removeItem('quiz_best');
    }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2000);
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showToast(msg || '已复制'); },
        function () { fallbackCopy(text, msg); }
      );
    } else {
      fallbackCopy(text, msg);
    }
  }

  function fallbackCopy(text, msg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(msg || '已复制');
    } catch (e) {
      showToast('复制失败，请手动选中复制');
    }
    document.body.removeChild(ta);
  }

  // 页面路由栈
  var stack = [{ page: 'index', params: {} }];
  var cardPayload = null;

  function curRoute() { return stack[stack.length - 1]; }

  function go(page, params) {
    stack.push({ page: page, params: params || {} });
    render();
    appEl.scrollTop = 0;
  }

  function jumpRoot(page) {
    stack = [{ page: 'index', params: {} }];
    if (page !== 'index') stack.push({ page: page, params: {} });
    render();
    appEl.scrollTop = 0;
  }

  function back() {
    if (stack.length > 1) {
      stack.pop();
      render();
      appEl.scrollTop = 0;
    }
  }

  function setNav(title) {
    navTitle.textContent = title;
    navBack.classList.toggle('hidden', stack.length <= 1);
    var cur = curRoute().page;
    var activeTab = cur === 'answer' ? 'defense' : cur;
    document.querySelectorAll('.plink[data-jump]').forEach(function (b) {
      b.classList.toggle('plink-active', b.dataset.jump === activeTab);
    });
  }

  // ========== 1. 首页 ==========
  function renderIndex() {
    setNav('春节生存指南');
    var best = store.getBest();
    var quizDesc = best ? ('上次称号：' + esc(best.title) + '（' + best.score + ' 分）') : '亲戚连问 10 题，测测你是哪路高手';

    appEl.innerHTML =
      '<div class="hero">' +
        '<div class="hero-top">' +
          '<div class="seal-mini serif">稳</div>' +
          '<span class="hero-tag">过年实用手册</span>' +
        '</div>' +
        '<div class="home-title serif">春节生存指南</div>' +
        '<div class="home-sub">亲戚问到的，体面接住；认不清的，两秒算清</div>' +
      '</div>' +
      '<button class="entry entry-main" data-go="defense">' +
        '<div class="entry-icon">🛡</div>' +
        '<div class="entry-body"><div class="entry-title">亲戚问题防御</div><div class="entry-desc">工资、对象、买房……18 类问题，180 句回法</div></div>' +
        '<span class="entry-arrow">›</span>' +
      '</button>' +
      '<button class="entry" data-go="relation">' +
        '<div class="entry-icon">👪</div>' +
        '<div class="entry-body"><div class="entry-title">亲戚称呼计算器</div><div class="entry-desc">爸爸的哥哥的老婆叫什么？点几下就知道</div></div>' +
        '<span class="entry-arrow">›</span>' +
      '</button>' +
      '<button class="entry" data-go="quiz">' +
        '<div class="entry-icon">🎯</div>' +
        '<div class="entry-body"><div class="entry-title">防御等级测试</div><div class="entry-desc">' + quizDesc + '</div></div>' +
        '<span class="entry-arrow">›</span>' +
      '</button>' +
      '<div class="foot">回答均为原创整理，图一乐，别真跟长辈吵起来</div>';

    appEl.querySelectorAll('[data-go]').forEach(function (el) {
      el.addEventListener('click', function () { go(el.dataset.go); });
    });
  }

  // ========== 2. 亲戚问题防御（极简：输入问题 -> 直接列出 5 种风格回复 + 存卡片） ==========
  function renderDefense() {
    setNav('亲戚问题防御');

    appEl.innerHTML =
      '<div class="ask-input-bar">' +
        '<input class="ask-input" id="defInput" placeholder="输入亲戚问了什么" />' +
        '<button class="ask-clear" id="defClear" style="display:none" aria-label="清空">✕</button>' +
      '</div>' +
      '<div id="defReplies"></div>';

    var input = document.getElementById('defInput');
    var clearBtn = document.getElementById('defClear');
    var repliesWrap = document.getElementById('defReplies');

    function paint(rawVal) {
      var val = (rawVal || '').trim();
      clearBtn.style.display = rawVal ? '' : 'none';
      if (!val) {
        repliesWrap.innerHTML = '<div class="def-empty">输入亲戚问的问题，直接给出不同风格的回复</div>';
        return;
      }
      var res = data.matchQuestion(val);
      var replies = data.STYLE_KEYS.map(function (k) {
        var picked = data.answersOf(res.cat.id, k)[0];
        return {
          id: picked.id,
          style: k,
          styleName: data.STYLES[k].name,
          text: picked.text
        };
      });

      repliesWrap.innerHTML = '<div class="reply-list">' + replies.map(function (it, idx) {
        return '<div class="paper reply-item">' +
          '<div class="reply-top">' +
            '<span class="reply-style">' + esc(it.styleName) + '</span>' +
            '<button class="save-btn" data-save="' + idx + '">存卡片</button>' +
          '</div>' +
          '<div class="reply-text">' + esc(it.text) + '</div>' +
        '</div>';
      }).join('') + '</div>';

      repliesWrap.querySelectorAll('[data-save]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = replies[Number(btn.dataset.save)];
          cardPayload = {
            kind: 'answer',
            categoryName: res.cat.name,
            question: val,
            answer: item.text,
            styleLabel: item.styleName,
            hotIcon: '',
            hotName: '',
            answerId: item.id
          };
          go('card');
        });
      });
    }

    input.addEventListener('input', function () { paint(input.value); });
    clearBtn.addEventListener('click', function () { input.value = ''; paint(''); input.focus(); });
    paint('');
  }

  // ========== 3. 回答锦囊页 ==========
  function renderAnswer(params) {
    var cat = data.category(params.cat) || data.categories()[0];
    var state = { askIdx: 0, style: '', idx: 0 };
    var styleTabs = [{ key: '', label: '✨ 全部' }].concat(
      data.STYLE_KEYS.map(function (k) { return { key: k, label: data.STYLES[k].label }; })
    );
    setNav(cat.icon + ' ' + cat.name + '怎么回');

    function draw() {
      var unlocked = store.isUnlocked();
      var list = data.answersOf(cat.id, state.style).map(function (a) {
        return {
          id: a.id, text: a.text, style: a.style, hot: a.hot,
          styleLabel: data.STYLES[a.style].label,
          hotIcon: data.HOT_LABEL[a.hot],
          hotName: data.HOT_NAME[a.hot],
          locked: a.hot >= 3 && !unlocked
        };
      });
      if (state.idx >= list.length) state.idx = 0;
      var cur = list[state.idx];
      var ask = cat.ask[state.askIdx];

      var bodyHtml = cur.locked
        ? '<div class="locked-box">' +
            '<div class="seal serif">三辣绝杀 · 封</div>' +
            '<div class="locked-desc">这句话后劲较大，请酌情使用</div>' +
            '<div class="locked-sub muted">小程序内为转发解锁 · Web 预览可点击下方直接体验解锁</div>' +
            '<button class="btn btn-red btn-full" id="btnUnlock" style="margin-top:16px">模拟转发给战友，立刻解锁</button>' +
          '</div>'
        : '<div class="card-body">' +
            '<div class="answer-text">' + esc(cur.text) + '</div>' +
            '<div class="answer-id muted">编号 ' + esc(cur.id) + '</div>' +
          '</div>';

      appEl.innerHTML =
        '<div class="ask-box" id="askBox">' +
          '<div class="ask-head">' +
            '<span class="ask-tag">' + cat.icon + ' 亲戚发问</span>' +
            (cat.ask.length > 1 ? '<span class="ask-tip">点此换个问法 (' + (state.askIdx + 1) + '/' + cat.ask.length + ')</span>' : '') +
          '</div>' +
          '<div class="ask-quote serif">「' + esc(ask) + '」</div>' +
        '</div>' +
        '<div class="style-grid">' +
          styleTabs.map(function (t) {
            return '<button class="style-pill ' + (state.style === t.key ? 'style-active' : '') + '" data-style="' + t.key + '">' + t.label + '</button>';
          }).join('') +
        '</div>' +
        '<div class="paper ans-card">' +
          '<div class="card-meta">' +
            '<div class="meta-left">' +
              '<span class="meta-style">' + cur.styleLabel + '</span>' +
              '<span class="meta-hot hot-' + cur.hot + '">' + cur.hotIcon + ' ' + cur.hotName + '</span>' +
            '</div>' +
            '<span class="meta-idx">' + (state.idx + 1) + ' / ' + list.length + '</span>' +
          '</div>' +
          bodyHtml +
        '</div>' +
        '<div class="actions">' +
          '<button class="btn btn-gold" id="btnNextAns">🎲 换一句</button>' +
          (!cur.locked ? '<button class="btn btn-ghost" id="btnCopyAns">📋 复制</button>' : '') +
          (!cur.locked ? '<button class="btn btn-ghost" id="btnCardAns">🖼 存卡片</button>' : '') +
        '</div>' +
        '<div class="list-section">' +
          '<div class="list-head">' +
            '<span class="list-title serif">本组全部回法（' + list.length + ' 条）</span>' +
            '<button class="list-hint" id="btnBackCats">换个问题 ›</button>' +
          '</div>' +
          list.map(function (it, i) {
            return '<button class="list-item ' + (i === state.idx ? 'list-item-active' : '') + '" data-pick="' + i + '">' +
              '<div class="item-top"><span class="item-style">' + it.styleLabel + '</span><span class="item-hot">' + it.hotIcon + '</span></div>' +
              '<div class="item-text ' + (it.locked ? 'item-locked' : '') + '">' +
                (it.locked ? '🔒 三辣绝杀话术，点击上方解锁后查看' : esc(it.text)) +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>';

      document.getElementById('askBox').addEventListener('click', function () {
        if (cat.ask.length > 1) { state.askIdx = (state.askIdx + 1) % cat.ask.length; draw(); }
      });
      appEl.querySelectorAll('[data-style]').forEach(function (b) {
        b.addEventListener('click', function () { state.style = b.dataset.style; state.idx = 0; draw(); });
      });
      document.getElementById('btnNextAns').addEventListener('click', function () {
        if (list.length <= 1) { showToast('这个风格本类只有 1 句，切「全部」看看'); return; }
        state.idx = (state.idx + 1) % list.length;
        draw();
      });
      var btnUnlock = document.getElementById('btnUnlock');
      if (btnUnlock) {
        btnUnlock.addEventListener('click', function () {
          store.unlock();
          showToast('已解锁全套 18 条三辣狠话');
          draw();
        });
      }
      var btnCopy = document.getElementById('btnCopyAns');
      if (btnCopy) btnCopy.addEventListener('click', function () { copyText(cur.text, '已复制，可直接发家族群'); });
      var btnCard = document.getElementById('btnCardAns');
      if (btnCard) {
        btnCard.addEventListener('click', function () {
          cardPayload = {
            kind: 'answer', categoryName: cat.name, categoryIcon: cat.icon,
            question: ask, answer: cur.text,
            styleLabel: cur.styleLabel, hotIcon: cur.hotIcon, hotName: cur.hotName, answerId: cur.id
          };
          go('card');
        });
      }
      document.getElementById('btnBackCats').addEventListener('click', function () { back(); });
      appEl.querySelectorAll('[data-pick]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.idx = Number(b.dataset.pick);
          draw();
          appEl.scrollTop = 0;
        });
      });
    }

    draw();
  }

  // ========== 4. 亲戚称呼计算器页 ==========
  function renderRelation() {
    setNav('亲戚称呼计算器');
    var st = {
      tab: 'calc', sex: 1, region: 'default', reverse: false, chain: [],
      lookupWord: '', lookupQueried: '', lookupChains: [], lookupRev: ''
    };

    function draw() {
      var tabsHtml =
        '<div class="mode-tabs">' +
          '<button class="mode-tab ' + (st.tab === 'calc' ? 'mode-tab-active' : '') + '" data-tab="calc">按关系算称呼</button>' +
          '<button class="mode-tab ' + (st.tab === 'lookup' ? 'mode-tab-active' : '') + '" data-tab="lookup">输入称呼查关系</button>' +
        '</div>';

      if (st.tab === 'calc') {
        var endGender = rel.currentGender(st.chain, st.sex);
        var res = rel.calc(st.chain, st.sex, st.region, st.reverse);
        var primaryText = res.primary.join(' / ');
        var otherText = res.other.join(' / ');

        var resultHtml = primaryText
          ? '<div class="result-main serif">' + esc(primaryText) + '</div>'
          : (st.chain.length
              ? '<div class="result-empty">关系太绕或太远啦，按辈分礼貌喊一声叔叔阿姨 / 哥姐准没错</div>'
              : '<div class="result-idle serif">该叫啥？</div>');

        var keysHtml = rel.KEYS.map(function (k) {
          var dis = k.needGender !== undefined && k.needGender !== endGender;
          return '<button class="key" data-ktext="' + k.text + '"' + (dis ? ' disabled' : '') + '>' +
            '<span class="key-short serif">' + k.short + '</span>' +
            '<span class="key-sub">' + k.text + '</span>' +
          '</button>';
        }).join('') +
          '<button class="key key-func" id="relBack"><span class="key-short">⌫</span><span class="key-sub">退格</span></button>' +
          '<button class="key key-clear" id="relClear"><span class="key-short serif">C</span><span class="key-sub">清空</span></button>';

        appEl.innerHTML = tabsHtml +
          '<div class="opts-row">' +
            '<div class="seg">' +
              '<button class="seg-btn ' + (st.sex === 1 ? 'seg-active' : '') + '" data-sex="1">我是男</button>' +
              '<button class="seg-btn ' + (st.sex === 0 ? 'seg-active' : '') + '" data-sex="0">我是女</button>' +
            '</div>' +
            '<div class="seg">' +
              rel.REGIONS.map(function (r) {
                return '<button class="seg-btn ' + (st.region === r.key ? 'seg-active' : '') + '" data-region="' + r.key + '">' + r.name + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="paper screen">' +
            '<div class="screen-top">' +
              '<span class="dir-tag">' + (st.reverse ? '对方叫我' : '我叫对方') + '</span>' +
              '<button class="swap-btn" id="relSwap">⇄ 互换谁叫谁</button>' +
            '</div>' +
            (res.expression
              ? '<div class="chain-text">' + esc(res.expression) + '</div>'
              : '<div class="chain-placeholder">点下方按钮，像按计算器一样拼出亲戚关系</div>') +
            '<div class="result-area">' + resultHtml + '</div>' +
            (otherText ? '<div class="other-line">' + (st.reverse ? '我该叫对方' : '对方该叫我') + '：<span class="other-val">' + esc(otherText) + '</span></div>' : '') +
            (res.regionDiffs.length ? '<div class="region-line">' + res.regionDiffs.map(function (d) {
              return '<span class="region-item">' + d.region + '常叫：' + esc(d.text) + '</span>';
            }).join('') + '</div>' : '') +
            (primaryText ? '<div class="screen-actions">' +
              '<button class="mini-act" id="relCopy">📋 复制结果</button>' +
              '<button class="mini-act mini-act-red" id="relCard">🖼 存称呼卡</button>' +
            '</div>' : '') +
          '</div>' +
          '<div class="keypad">' + keysHtml + '</div>' +
          '<div class="presets">' +
            '<div class="presets-title">常见容易叫错的（点一下直接算）：</div>' +
            '<div class="chip-wrap">' + rel.PRESETS.map(function (p, i) {
              return '<button class="chip" data-preset="' + i + '">' + esc(p.label) + '</button>';
            }).join('') + '</div>' +
          '</div>';

        appEl.querySelectorAll('[data-sex]').forEach(function (b) {
          b.addEventListener('click', function () {
            var ns = Number(b.dataset.sex);
            if (ns === st.sex) return;
            if (st.chain.length && ((ns === 1 && st.chain[0] === '老公') || (ns === 0 && st.chain[0] === '老婆'))) st.chain = [];
            st.sex = ns;
            draw();
          });
        });
        appEl.querySelectorAll('[data-region]').forEach(function (b) {
          b.addEventListener('click', function () { st.region = b.dataset.region; draw(); });
        });
        document.getElementById('relSwap').addEventListener('click', function () { st.reverse = !st.reverse; draw(); });
        appEl.querySelectorAll('[data-ktext]').forEach(function (b) {
          b.addEventListener('click', function () {
            if (st.chain.length >= 10) { showToast('最多拼 10 层关系啦'); return; }
            st.chain.push(b.dataset.ktext);
            draw();
          });
        });
        document.getElementById('relBack').addEventListener('click', function () { if (st.chain.length) { st.chain.pop(); draw(); } });
        document.getElementById('relClear').addEventListener('click', function () { if (st.chain.length) { st.chain = []; draw(); } });
        appEl.querySelectorAll('[data-preset]').forEach(function (b) {
          b.addEventListener('click', function () {
            var item = rel.PRESETS[Number(b.dataset.preset)];
            if (item.sex !== undefined) st.sex = item.sex;
            st.chain = item.chain.slice();
            st.reverse = false;
            draw();
          });
        });
        var cp = document.getElementById('relCopy');
        if (cp) cp.addEventListener('click', function () {
          var lines = [res.expression + '（' + (st.reverse ? '对方叫我' : '我叫对方') + '）：' + primaryText];
          if (otherText) lines.push((st.reverse ? '我叫对方' : '对方叫我') + '：' + otherText);
          copyText(lines.join('\n'), '称呼结果已复制');
        });
        var mk = document.getElementById('relCard');
        if (mk) mk.addEventListener('click', function () {
          cardPayload = {
            kind: 'relation', expression: res.expression,
            direction: st.reverse ? '对方该叫我' : '我该叫对方',
            result: primaryText,
            otherLine: otherText ? ((st.reverse ? '我该叫对方' : '对方该叫我') + '：' + otherText) : '',
            regionLine: res.regionDiffs.map(function (d) { return d.region + '：' + d.text; }).join('  ')
          };
          go('card');
        });
      } else {
        appEl.innerHTML = tabsHtml +
          '<div class="lookup-bar">' +
            '<input class="lookup-input" id="lkInput" placeholder="输入称呼，如：舅公、连襟、表叔" value="' + esc(st.lookupWord) + '" />' +
            '<button class="lookup-btn" id="lkGo">查关系</button>' +
          '</div>' +
          '<div class="chip-wrap">' + rel.LOOKUP_EXAMPLES.map(function (w) {
            return '<button class="chip" data-lk="' + esc(w) + '">' + esc(w) + '</button>';
          }).join('') + '</div>' +
          '<div class="paper lookup-card" id="lkResult"></div>';

        var lkInput = document.getElementById('lkInput');
        var lkRes = document.getElementById('lkResult');

        function paintLookup() {
          if (!st.lookupQueried) {
            lkRes.innerHTML = '<div class="lookup-title serif">亲戚自报家门听懵了？</div><div class="muted" style="font-size:13.5px">输入对方称呼，立刻帮你翻成「爸爸的妈妈的兄弟」这种白话关系链。</div>';
            return;
          }
          if (!st.lookupChains.length) {
            lkRes.innerHTML = '<div class="lookup-title serif">「' + esc(st.lookupQueried) + '」是谁？</div><div class="muted" style="font-size:13.5px">没查到这个称呼，换个常见叫法试试（如 伯母、姨夫、舅公、堂嫂）</div>';
            return;
          }
          lkRes.innerHTML = '<div class="lookup-title serif">「' + esc(st.lookupQueried) + '」是谁？</div>' +
            st.lookupChains.map(function (c) { return '<div class="lookup-item"><span class="lookup-bullet">•</span><span>' + esc(c) + '</span></div>'; }).join('') +
            (st.lookupRev ? '<div class="other-line" style="margin-top:8px">对方叫我（' + (st.sex === 1 ? '男' : '女') + '）：<span class="other-val">' + esc(st.lookupRev) + '</span></div>' : '');
        }

        function runLookup(word) {
          var w = (word || '').trim();
          if (!w) { showToast('先输入一个亲戚称呼吧'); return; }
          var r = rel.lookupTitle(w, st.sex);
          st.lookupWord = w;
          st.lookupQueried = w;
          st.lookupChains = r.chains;
          st.lookupRev = r.reverseCall.join(' / ');
          lkInput.value = w;
          paintLookup();
        }

        document.getElementById('lkGo').addEventListener('click', function () { runLookup(lkInput.value); });
        lkInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') runLookup(lkInput.value); });
        appEl.querySelectorAll('[data-lk]').forEach(function (b) {
          b.addEventListener('click', function () { runLookup(b.dataset.lk); });
        });
        paintLookup();
      }

      appEl.querySelectorAll('[data-tab]').forEach(function (b) {
        b.addEventListener('click', function () { st.tab = b.dataset.tab; draw(); });
      });
    }

    draw();
  }

  // ========== 5. 防御等级测试页 ==========
  function renderQuiz() {
    setNav('防御等级测试');
    var st = { phase: 'intro', questions: [], step: 0, picked: -1, reaction: '', choices: [], result: null };

    function start() {
      st.phase = 'playing';
      st.questions = quiz.buildQuestions(store.isUnlocked());
      st.step = 0;
      st.picked = -1;
      st.reaction = '';
      st.choices = [];
      st.result = null;
      draw();
      appEl.scrollTop = 0;
    }

    function draw() {
      if (st.phase === 'intro') {
        var best = store.getBest();
        appEl.innerHTML =
          '<div class="paper intro-card">' +
            '<div class="intro-badge serif">过年实战模拟</div>' +
            '<div class="intro-title serif">防御等级测试</div>' +
            '<div class="intro-desc">亲戚轮番上阵连问 10 题，凭直觉选你最想回的那一句。看看今年回家，你是「太极宗师」「嘴硬王者」还是「发疯艺术家」。</div>' +
            (best ? '<div class="best-box"><span class="muted">上次战绩：</span><span class="best-val serif">' + esc(best.title) + '（' + best.score + ' 分）</span></div>' : '') +
            '<button class="btn btn-red btn-full" id="quizStart" style="margin-top:20px">开始接招（共 10 题）</button>' +
          '</div>';
        document.getElementById('quizStart').addEventListener('click', start);
        return;
      }

      if (st.phase === 'playing') {
        var q = st.questions[st.step];
        var pct = Math.round(((st.step + 1) / st.questions.length) * 100);
        appEl.innerHTML =
          '<div class="progress-row"><span>第 ' + (st.step + 1) + ' / ' + st.questions.length + ' 题</span><span class="progress-cat">' + q.catIcon + ' ' + esc(q.catName) + '</span></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="q-card"><div class="q-who">' + esc(q.relative) + ' 笑眯眯地问你：</div><div class="q-ask serif">「' + esc(q.ask) + '」</div></div>' +
          '<div class="opt-list">' + q.options.map(function (o, i) {
            var cls = st.picked === i ? ' opt-picked' : (st.picked >= 0 ? ' opt-dim' : '');
            return '<button class="opt-item' + cls + '" data-opt="' + i + '"' + (st.picked >= 0 ? ' disabled' : '') + '>' +
              '<span class="opt-letter">' + o.letter + '</span>' +
              '<div><div class="opt-text">' + esc(o.text) + '</div>' +
                (st.picked === i ? '<div class="opt-style">' + o.styleLabel + '</div>' : '') +
              '</div></button>';
          }).join('') + '</div>' +
          (st.picked >= 0 ? '<div class="paper reaction">' +
            '<div class="reaction-tag">现场战报</div>' +
            '<div class="reaction-text">' + esc(st.reaction) + '</div>' +
            '<button class="btn btn-red btn-full" id="quizNext" style="margin-top:12px">' +
              (st.step + 1 >= st.questions.length ? '揭晓我的防御称号' : '接下一招 →') +
            '</button></div>' : '');

        appEl.querySelectorAll('[data-opt]').forEach(function (b) {
          b.addEventListener('click', function () {
            if (st.picked >= 0) return;
            var idx = Number(b.dataset.opt);
            var opt = q.options[idx];
            st.picked = idx;
            st.reaction = quiz.getReaction(opt.style);
            st.choices.push({ catId: q.catId, style: opt.style, hot: opt.hot });
            draw();
          });
        });
        var nextBtn = document.getElementById('quizNext');
        if (nextBtn) {
          nextBtn.addEventListener('click', function () {
            if (st.step + 1 < st.questions.length) {
              st.step += 1; st.picked = -1; st.reaction = '';
              draw(); appEl.scrollTop = 0;
            } else {
              st.result = quiz.evaluate(st.choices);
              store.setBest({ title: st.result.title, rank: st.result.rank, score: st.result.score });
              st.phase = 'result';
              draw(); appEl.scrollTop = 0;
            }
          });
        }
        return;
      }

      var r = st.result;
      appEl.innerHTML =
        '<div class="paper result-card">' +
          '<div class="res-top">你的过年防御称号</div>' +
          '<div class="res-title serif">' + esc(r.title) + '</div>' +
          '<div class="res-badge">' + esc(r.rank) + ' · 防御力 ' + r.score + ' 分</div>' +
          '<div class="res-summary">' + esc(r.summary) + '</div>' +
          '<div class="bars"><div class="bars-head">你的应对流派分布</div>' +
            r.bars.map(function (b) {
              return '<div class="bar-row"><span class="bar-label">' + b.label + '</span>' +
                '<div class="bar-track"><div class="bar-fill" style="width:' + b.pct + '%"></div></div>' +
                '<span class="bar-count">' + b.count + ' 题</span></div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="actions">' +
          '<button class="btn btn-gold" id="quizCard">🖼 生成战绩卡</button>' +
          '<button class="btn btn-ghost" id="quizShare">📋 复制战绩</button>' +
        '</div>' +
        '<button class="btn btn-ghost btn-full" id="quizRetry" style="margin-top:10px">🔄 再来一局（换 10 道新题）</button>';

      document.getElementById('quizCard').addEventListener('click', function () {
        cardPayload = { kind: 'quiz', title: r.title, rank: r.rank, score: r.score, seal: r.seal, summary: r.summary, bars: r.bars };
        go('card');
      });
      document.getElementById('quizShare').addEventListener('click', function () {
        copyText('我在春节生存指南防御测试拿了「' + r.title + '」（防御力 ' + r.score + ' 分）！' + r.summary, '战绩文案已复制');
      });
      document.getElementById('quizRetry').addEventListener('click', start);
    }

    draw();
  }

  // ========== 6. 分享卡片页（复用 miniprogram/utils/card.js） ==========
  function renderCard() {
    setNav('生成分享卡片');
    var payload = cardPayload || {
      kind: 'answer', categoryName: '工资', question: '一个月挣多少啊？',
      answer: '够花，还能给您包个红包，您就放心吧！',
      styleLabel: '😇 高情商', hotIcon: '🌶️', hotName: '温和'
    };
    var theme = 'paper';
    var SCALE = 2;

    appEl.innerHTML =
      '<div class="card-page">' +
        '<div class="theme-bar">' +
          '<button class="theme-pill theme-active" data-theme="paper">素雅宣纸</button>' +
          '<button class="theme-pill" data-theme="red">暗夜墨韵</button>' +
        '</div>' +
        '<div class="card-canvas-wrap"><canvas id="webCardCanvas" width="' + (card.W * SCALE) + '" height="' + (card.H * SCALE) + '"></canvas></div>' +
        '<div class="card-tip">此卡片由小程序同款 Canvas 代码实时绘制（1200×1680）</div>' +
        '<div class="actions" style="width:100%;max-width:310px">' +
          '<button class="btn btn-gold" id="btnDlCard">💾 下载高清图</button>' +
          '<button class="btn btn-ghost" id="btnBackCard">返回</button>' +
        '</div>' +
      '</div>';

    var cv = document.getElementById('webCardCanvas');
    var ctx = cv.getContext('2d');
    ctx.scale(SCALE, SCALE);

    function paint() {
      card.drawCard(ctx, payload, theme);
    }
    paint();

    appEl.querySelectorAll('[data-theme]').forEach(function (b) {
      b.addEventListener('click', function () {
        theme = b.dataset.theme;
        appEl.querySelectorAll('[data-theme]').forEach(function (x) {
          x.classList.toggle('theme-active', x.dataset.theme === theme);
        });
        paint();
      });
    });

    document.getElementById('btnDlCard').addEventListener('click', function () {
      try {
        var a = document.createElement('a');
        a.download = '春节生存指南-' + payload.kind + '.png';
        a.href = cv.toDataURL('image/png');
        a.click();
        showToast('高清 PNG 卡片已开始下载');
      } catch (e) {
        showToast('下载失败，请右键图片另存为');
      }
    });
    document.getElementById('btnBackCard').addEventListener('click', back);
  }

  function render() {
    var r = curRoute();
    if (r.page === 'defense') renderDefense();
    else if (r.page === 'answer') renderAnswer(r.params);
    else if (r.page === 'relation') renderRelation();
    else if (r.page === 'quiz') renderQuiz();
    else if (r.page === 'card') renderCard();
    else renderIndex();
  }

  navBack.addEventListener('click', back);
  navHome.addEventListener('click', function () { jumpRoot('index'); });
  document.querySelectorAll('.plink[data-jump]').forEach(function (b) {
    b.addEventListener('click', function () { jumpRoot(b.dataset.jump); });
  });
  document.getElementById('btnReset').addEventListener('click', function () {
    store.reset();
    showToast('已重置三辣解锁状态与测试战绩');
    render();
  });

  render();
})();
