(function (global) {
  'use strict';

  var QUIZ_LENGTH = 4;
  var RECENT_PRODUCTS_LIMIT = 5;
  var INACTIVITY_LIMIT_SEC = 90;
  var INACTIVITY_WARN_SEC = 10;

  var stageEl = document.getElementById('storybook-stage');
  var soundToggleBtn = document.getElementById('sound-toggle');
  var soundIconEl = document.getElementById('sound-icon');
  var soundLabelEl = document.getElementById('sound-label');
  var homeBtn = document.getElementById('home-btn');
  var fullscreenBtn = document.getElementById('fullscreen-toggle');
  var fullscreenHelp = document.getElementById('fullscreen-help');
  var inactivityToastEl = document.getElementById('inactivity-toast');
  var inactivityTextEl = document.getElementById('inactivity-text');
  var srStatusEl = document.getElementById('sr-status');

  var state = {
    stage: 'registration',
    roundQuestions: [],
    lastQuestionIds: [],
    selectedOptions: [],
    currentQ: 0,
    recentProductIds: [],
    isBusy: false,
    runToken: 0,
    activeFastForwardRef: null,
    lastActivityAt: Date.now(),
    inactivityTimerId: null
  };

  /* ==========================================================================
     Safe Module Accessors & Utilities
     ========================================================================== */
  function getData() {
    return global.STORY_DATA || null;
  }

  function getAudio() {
    return global.StoryAudio || {
      unlock: function () {},
      playTypeTick: function () {},
      playPencilScratch: function () {},
      playBloomWhoosh: function () {},
      playBoxShake: function () {},
      playBoxOpen: function () {},
      playSoftClick: function () {},
      setMuted: function () { return false; },
      isMuted: function () { return false; },
      toggleMute: function () { return false; }
    };
  }

  function getAnim() {
    var noopPromise = function () { return Promise.resolve(); };
    return global.StoryAnim || {
      init: function () {},
      cancelStoryBloom: function () {},
      renderGiftBoxSVG: function () { return '<svg viewBox="0 0 120 120"></svg>'; },
      renderIconSVG: function () { return '<svg viewBox="0 0 64 64"></svg>'; },
      pencil: {
        idleAround: function () {},
        circleElement: noopPromise,
        sketchBurst: noopPromise,
        traceElement: function () {},
        followTyping: function () {},
        clearInk: function () {},
        hide: function () {}
      },
      playStoryBloom: function (_origin, onMidpoint) {
        if (typeof onMidpoint === 'function') {
          return Promise.resolve(onMidpoint());
        }
        return Promise.resolve();
      },
      typeText: function (el, text) {
        if (el) el.textContent = text || '';
        return Promise.resolve();
      }
    };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      global.setTimeout(resolve, ms);
    });
  }

  function announce(text) {
    if (srStatusEl) {
      srStatusEl.textContent = text || '';
    }
  }

  function setStage(nextStage) {
    state.stage = nextStage;
    document.body.dataset.stage = nextStage;
    if (homeBtn) {
      homeBtn.hidden = (nextStage === 'registration');
    }
    if (nextStage === 'registration') {
      stopInactivityTimer();
    } else {
      resetInactivityClock();
      startInactivityTimer();
    }
    global.scrollTo(0, 0);
  }

  function nextRunToken() {
    if (state.activeFastForwardRef) {
      state.activeFastForwardRef.skip = true;
      state.activeFastForwardRef = null;
    }
    state.runToken += 1;
    return state.runToken;
  }

  /* ==========================================================================
     Top Chrome: Sound, Home & Fullscreen
     ========================================================================== */
  function renderSoundIcon(muted) {
    if (muted) {
      return (
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" />' +
          '<path d="M16.5 9.2 L21 14.8" />' +
          '<path d="M21 9.2 L16.5 14.8" />' +
        '</svg>'
      );
    }
    return (
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" />' +
        '<path d="M16.2 8.8 C17.6 10.3 17.6 13.7 16.2 15.2" />' +
        '<path d="M18.8 6.4 C21.3 9.2 21.3 14.8 18.8 17.6" />' +
      '</svg>'
    );
  }

  function syncSoundButton() {
    var muted = !!getAudio().isMuted();
    if (soundToggleBtn) {
      soundToggleBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    }
    if (soundIconEl) {
      soundIconEl.innerHTML = renderSoundIcon(muted);
    }
    if (soundLabelEl) {
      soundLabelEl.textContent = muted ? 'เสียง: ปิด' : 'เสียง: เปิด';
    }
  }

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement;
  }

  function showFullscreenHelp(exiting) {
    var appleMobile = /iPad|iPhone|iPod/.test(global.navigator.userAgent) ||
      (global.navigator.platform === 'MacIntel' && global.navigator.maxTouchPoints > 1);
    var message = 'เบราว์เซอร์นี้เปิดเต็มจอไม่ได้ ลองเปิดลิงก์นี้ในแอปเบราว์เซอร์ของเครื่อง';
    if (exiting) {
      message = 'ลองกด Esc หรือใช้ปุ่มออกจากเต็มจอของเบราว์เซอร์';
    } else if (appleMobile) {
      message = 'เปิดหน้านี้ใน Safari แล้วแตะ แชร์ → เพิ่มไปยังหน้าจอโฮม เลือกเปิดเป็นเว็บแอป (ถ้ามี) จากนั้นเปิดเกมจากไอคอนบนหน้าจอโฮมเพื่อซ่อนแถบ Safari';
    }
    if (typeof fullscreenHelp.showModal !== 'function') {
      global.alert(message);
      return;
    }
    document.getElementById('fullscreen-help-text').textContent = message;
    if (!fullscreenHelp.open) fullscreenHelp.showModal();
  }

  function bindFullscreenButton() {
    var root = document.documentElement;
    var label = document.getElementById('fullscreen-label');
    var standalone = global.matchMedia('(display-mode: standalone)');
    var changing = false;

    function syncButton() {
      var active = !!getFullscreenElement();
      fullscreenBtn.classList.toggle('is-fullscreen', active);
      fullscreenBtn.hidden = !active && (standalone.matches || global.navigator.standalone === true);
      label.textContent = active ? 'ออกจากเต็มจอ' : 'เต็มจอ';
    }

    fullscreenBtn.addEventListener('click', async function () {
      if (changing) return;
      var exiting = !!getFullscreenElement();
      changing = true;
      resetInactivityClock();
      try {
        if (exiting && document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (exiting && document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (!exiting && document.fullscreenEnabled && root.requestFullscreen) {
          await root.requestFullscreen({ navigationUI: 'hide' });
        } else if (!exiting && document.webkitFullscreenEnabled && root.webkitRequestFullscreen) {
          root.webkitRequestFullscreen();
        } else {
          showFullscreenHelp(exiting);
        }
      } catch (_) {
        showFullscreenHelp(exiting);
      } finally {
        changing = false;
        syncButton();
      }
    });

    document.addEventListener('fullscreenchange', syncButton);
    document.addEventListener('webkitfullscreenchange', syncButton);
    document.addEventListener('webkitfullscreenerror', function () {
      showFullscreenHelp(!!getFullscreenElement());
    });
    syncButton();
  }

  function bindChromeEvents() {
    if (soundToggleBtn) {
      soundToggleBtn.addEventListener('click', function () {
        getAudio().toggleMute();
        syncSoundButton();
        resetInactivityClock();
      });
    }

    if (homeBtn) {
      homeBtn.addEventListener('click', function () {
        if (state.stage === 'registration') return;
        getAudio().unlock();
        getAudio().playSoftClick();
        goHome();
      });
    }
    if (fullscreenBtn) bindFullscreenButton();
  }

  /* ==========================================================================
     Kiosk 90-Second Inactivity Auto-Reset
     ========================================================================== */
  function hideInactivityToast() {
    if (inactivityToastEl) {
      inactivityToastEl.hidden = true;
    }
  }

  function resetInactivityClock() {
    state.lastActivityAt = Date.now();
    hideInactivityToast();
  }

  function stopInactivityTimer() {
    if (state.inactivityTimerId !== null) {
      global.clearInterval(state.inactivityTimerId);
      state.inactivityTimerId = null;
    }
    hideInactivityToast();
  }

  function startInactivityTimer() {
    if (state.inactivityTimerId !== null) return;
    state.inactivityTimerId = global.setInterval(function () {
      if (state.stage === 'registration') {
        stopInactivityTimer();
        return;
      }
      var elapsedSec = Math.floor((Date.now() - state.lastActivityAt) / 1000);
      var remainingSec = INACTIVITY_LIMIT_SEC - elapsedSec;

      if (remainingSec <= 0) {
        goHome({ silent: true });
        return;
      }

      if (remainingSec <= INACTIVITY_WARN_SEC) {
        if (inactivityTextEl) {
          inactivityTextEl.textContent = 'กลับหน้าลงทะเบียนอัตโนมัติใน ' + remainingSec + ' วิ';
        }
        if (inactivityToastEl) {
          inactivityToastEl.hidden = false;
        }
      } else {
        hideInactivityToast();
      }
    }, 500);
  }

  function bindActivityListeners() {
    var lastMoveMark = 0;
    function onUserActivity() {
      if (state.stage !== 'registration') {
        resetInactivityClock();
      }
    }
    function onPointerMove() {
      var now = Date.now();
      if (now - lastMoveMark < 400) return;
      lastMoveMark = now;
      onUserActivity();
    }

    global.addEventListener('pointerdown', onUserActivity, { passive: true });
    global.addEventListener('pointermove', onPointerMove, { passive: true });
    global.addEventListener('touchstart', onUserActivity, { passive: true });
    global.addEventListener('wheel', onUserActivity, { passive: true });
    global.addEventListener('keydown', function (event) {
      onUserActivity();
      handleGlobalKeydown(event);
    });
  }

  function handleGlobalKeydown(event) {
    if (event.defaultPrevented || (fullscreenHelp && fullscreenHelp.open)) return;
    if (event.key === 'Escape' && state.stage !== 'registration') {
      if (getFullscreenElement()) return;
      getAudio().unlock();
      getAudio().playSoftClick();
      goHome();
      return;
    }

    if (state.stage === 'quiz' && !state.isBusy) {
      if (event.key === '1' || event.key === '2' || event.key === '3') {
        var idx = Number(event.key) - 1;
        var card = stageEl.querySelector('.answer-card[data-option-index="' + idx + '"]');
        if (card) card.click();
      } else if ((event.key === 'Backspace' || event.key === 'ArrowLeft') && state.currentQ > 0) {
        var backBtn = document.getElementById('quiz-back-btn');
        if (backBtn) backBtn.click();
      }
    }
  }

  /* ==========================================================================
     Round Setup & Navigation
     ========================================================================== */
  function prepareNewRound() {
    var data = getData();
    if (!data || typeof data.pickQuizQuestions !== 'function') {
      return false;
    }
    var picked = data.pickQuizQuestions(QUIZ_LENGTH, state.lastQuestionIds);
    state.roundQuestions = Array.isArray(picked) ? picked.slice(0, QUIZ_LENGTH) : [];
    state.lastQuestionIds = state.roundQuestions.map(function (q) { return q.id; });
    state.selectedOptions = new Array(state.roundQuestions.length).fill(null);
    state.currentQ = 0;
    return state.roundQuestions.length > 0;
  }

  function goHome(options) {
    var anim = getAnim();
    nextRunToken();
    state.isBusy = false;
    try {
      anim.cancelStoryBloom();
      anim.pencil.clearInk();
      anim.pencil.hide();
    } catch (_) {}
    renderRegistration();
    if (!options || !options.silent) document.getElementById('registration-heading').focus();
  }

  async function startNewRoundFrom(originEl) {
    if (state.isBusy) return;
    if (!prepareNewRound()) return;

    var audio = getAudio();
    var anim = getAnim();
    var token = nextRunToken();

    state.isBusy = true;
    audio.unlock();
    audio.playSoftClick();
    try {
      anim.pencil.clearInk();
      anim.pencil.hide();
    } catch (_) {}

    await anim.playStoryBloom(originEl, function () {
      if (token !== state.runToken) return;
      renderQuestion(0, { token: token });
    });

    if (token === state.runToken) {
      state.isBusy = false;
    }
  }

  /* ==========================================================================
     STAGE 1 — Registration
     ========================================================================== */
  function renderRegistration() {
    setStage('registration');
    var template = document.getElementById('registration-template');
    stageEl.replaceChildren(template.content.cloneNode(true));

    var gift = stageEl.querySelector('.registration-gift');
    gift.innerHTML = getAnim().renderGiftBoxSVG('closed');

    var form = document.getElementById('registration-form');
    var button = form.querySelector('button');
    var buttonText = button.querySelector('span');
    var status = form.querySelector('.registration-status');
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (button.disabled) return;

      var fields = new FormData(form);
      var email = fields.get('email').trim();
      var role = fields.get('role');
      getAudio().unlock();
      button.disabled = true;
      buttonText.textContent = 'กำลังลงทะเบียน…';
      status.textContent = '';

      try {
        var response = await global.fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, role: role }),
          signal: AbortSignal.timeout(24000)
        });
        if (response.status === 400) {
          status.textContent = 'กรุณาตรวจสอบอีเมลและเลือกประเภทผู้เข้าร่วม';
          return;
        }
        if (!response.ok || (await response.json()).ok !== true) throw new Error();
        await startNewRoundFrom(gift);
      } catch (_) {
        status.textContent = 'ลงทะเบียนไม่สำเร็จ กรุณาลองอีกครั้ง';
      } finally {
        button.disabled = false;
        buttonText.textContent = 'ลงทะเบียน';
      }
    });
  }

  /* ==========================================================================
     STAGE 2 — 4-Question Random Storybook Quiz
     ========================================================================== */
  function renderProgressStarSVG(status) {
    if (status === 'done') {
      return (
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path d="M12 2.8 L14.5 8.8 L21 9.5 L16 13.8 L17.5 20.2 L12 16.8 L6.5 20.2 L8 13.8 L3 9.5 L9.5 8.8 Z" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />' +
        '</svg>'
      );
    }
    if (status === 'current') {
      return (
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path d="M12 2.2 V21.8 M3.6 7.1 L20.4 16.9 M20.4 7.1 L3.6 16.9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />' +
          '<circle cx="12" cy="12" r="3" fill="#faf7ef" stroke="currentColor" stroke-width="1.6" />' +
        '</svg>'
      );
    }
    return (
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 3.4 L14.2 9 L20.2 9.6 L15.6 13.5 L17 19.4 L12 16.3 L7 19.4 L8.4 13.5 L3.8 9.6 L9.8 9 Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2.4 2" stroke-linejoin="round" />' +
      '</svg>'
    );
  }

  function renderQuestion(index, opts) {
    var anim = getAnim();
    var question = state.roundQuestions[index];
    if (!question) {
      renderOpenBox();
      return;
    }

    var token = (opts && opts.token) ? opts.token : state.runToken;
    state.currentQ = index;
    setStage('quiz');

    var total = state.roundQuestions.length;
    var starsHtml = '';
    for (var s = 0; s < total; s++) {
      var st = s < index ? 'done' : (s === index ? 'current' : 'upcoming');
      starsHtml +=
        '<span class="progress-star is-' + st + '">' +
          renderProgressStarSVG(st) +
        '</span>';
    }

    var prevChosen = state.selectedOptions[index];
    var cardsHtml = question.options.map(function (option, optIdx) {
      var isPrev = prevChosen && prevChosen.label === option.label;
      return (
        '<button type="button" class="answer-card' + (isPrev ? ' is-selected' : '') + '" data-option-index="' + optIdx + '">' +
          '<span class="answer-card-num" aria-hidden="true">0' + (optIdx + 1) + '</span>' +
          '<span class="answer-icon-wrap boil-line" aria-hidden="true">' +
            anim.renderIconSVG(option.iconId) +
          '</span>' +
          '<span class="answer-copy">' +
            '<span class="answer-label">' + escapeHtml(option.label) + '</span>' +
            '<span class="answer-sub">' + escapeHtml(option.sub || '') + '</span>' +
          '</span>' +
        '</button>'
      );
    }).join('');

    stageEl.innerHTML =
      '<section class="screen quiz-screen" aria-labelledby="quiz-question-title">' +
        '<div class="quiz-header">' +
          '<div class="mini-box-wrap boil-line" id="quiz-mini-box" aria-hidden="true">' +
            anim.renderGiftBoxSVG('closed') +
          '</div>' +
          '<div class="progress-row" aria-label="คำถามที่ ' + (index + 1) + ' จาก ' + total + '">' +
            '<div class="progress-stars">' + starsHtml + '</div>' +
            '<span class="progress-text">คำถามที่ ' + (index + 1) + ' / ' + total + '</span>' +
          '</div>' +
        '</div>' +

        '<h2 class="quiz-question" id="quiz-question-title" tabindex="-1">' +
          escapeHtml(question.title) +
        '</h2>' +

        '<div class="answer-grid" role="group" aria-labelledby="quiz-question-title">' +
          cardsHtml +
        '</div>' +

        '<div class="quiz-footer">' +
          (index > 0
            ? '<button type="button" class="back-btn" id="quiz-back-btn"><span aria-hidden="true">←</span><span>ย้อนกลับ</span></button>'
            : '<span></span>') +
          '<span class="quiz-hint">แตะการ์ดที่ตรงใจคุณ 1 ใบ ✧</span>' +
        '</div>' +
      '</section>';

    var cards = stageEl.querySelectorAll('.answer-card');
    for (var c = 0; c < cards.length; c++) {
      (function (cardEl) {
        cardEl.addEventListener('click', function () {
          var optIdx = Number(cardEl.getAttribute('data-option-index'));
          handleAnswerSelect(index, optIdx, cardEl, token);
        });
      })(cards[c]);
    }

    var backBtn = document.getElementById('quiz-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        if (state.isBusy || index <= 0) return;
        getAudio().unlock();
        getAudio().playSoftClick();
        try {
          anim.pencil.clearInk();
          anim.pencil.hide();
        } catch (_) {}
        renderQuestion(index - 1);
      });
    }

    var heading = document.getElementById('quiz-question-title');
    if (heading && !(opts && opts.skipFocus)) {
      try {
        heading.focus({ preventScroll: true });
      } catch (_) {}
    }

    announce('คำถามที่ ' + (index + 1) + ' จาก ' + total + ': ' + question.title);
  }

  async function handleAnswerSelect(questionIndex, optionIndex, cardEl, token) {
    if (state.isBusy || token !== state.runToken) return;
    var question = state.roundQuestions[questionIndex];
    if (!question || !question.options[optionIndex]) return;

    var audio = getAudio();
    var anim = getAnim();

    state.isBusy = true;
    audio.unlock();
    audio.playSoftClick();
    resetInactivityClock();

    // Store selected option object cleanly (including option index metadata safely if needed)
    state.selectedOptions[questionIndex] = question.options[optionIndex];

    // Visual highlight & peeking mini gift box wiggle
    var allCards = stageEl.querySelectorAll('.answer-card');
    for (var i = 0; i < allCards.length; i++) {
      allCards[i].disabled = true;
      if (allCards[i] === cardEl) {
        allCards[i].classList.add('is-selected');
        allCards[i].classList.remove('is-dimmed');
      } else {
        allCards[i].classList.remove('is-selected');
        allCards[i].classList.add('is-dimmed');
      }
    }

    var miniBox = document.getElementById('quiz-mini-box');
    if (miniBox) {
      miniBox.classList.add('is-wiggling');
    }

    // Swoop the cobalt pencil in and hand-draw a cobalt oval around the chosen card
    if (anim.pauseBoil) anim.pauseBoil();
    try {
      await anim.pencil.circleElement(cardEl);
    } catch (_) {}

    if (token !== state.runToken) {
      if (anim.resumeBoil) anim.resumeBoil(0);
      return;
    }

    await wait(210);
    if (token !== state.runToken) {
      if (anim.resumeBoil) anim.resumeBoil(0);
      return;
    }

    try {
      anim.pencil.clearInk();
      anim.pencil.hide();
    } catch (_) {}

    state.isBusy = false;

    if (questionIndex < state.roundQuestions.length - 1) {
      renderQuestion(questionIndex + 1);
    } else {
      renderOpenBox();
    }
    if (anim.resumeBoil) anim.resumeBoil();
  }

  /* ==========================================================================
     STAGE 3 — Shake & Open the Blind Box
     ========================================================================== */
  function renderOpenBox() {
    var anim = getAnim();
    var data = getData();
    var token = state.runToken;
    setStage('openbox');

    var product = null;
    if (data && typeof data.matchProduct === 'function') {
      product = data.matchProduct(state.selectedOptions, state.recentProductIds);
    } else if (data && Array.isArray(data.products) && data.products.length > 0) {
      product = data.products[0];
    }
    var sketchImage = null;
    if (product) {
      // Start downloading only the chosen sketch while the player sees the box.
      sketchImage = new Image(768, 768);
      sketchImage.className = 'sketch-img';
      sketchImage.id = 'result-sketch-img';
      sketchImage.alt = 'ลายเส้นดินสอสีฟ้าของ ' + product.title;
      sketchImage.decoding = 'async';
      sketchImage.src = product.sketchSrc;
    }

    stageEl.innerHTML =
      '<section class="screen openbox-screen" aria-labelledby="openbox-heading">' +
        '<div class="poetic-pill">' +
          '<span aria-hidden="true">✧</span>' +
          '<span>ครบทั้ง ' + state.roundQuestions.length + ' คำตอบแล้ว · กล่องกำลังสั่นเบาๆ</span>' +
        '</div>' +

        '<button type="button" class="open-box-btn" id="openbox-trigger" aria-label="แตะเพื่อเขย่าและเปิดกล่องของขวัญ">' +
          '<div class="open-box-art boil-line is-trembling" id="openbox-art">' +
            anim.renderGiftBoxSVG('closed') +
          '</div>' +
        '</button>' +

        '<h2 class="openbox-title" id="openbox-heading" tabindex="-1">คำทำนายของคุณพร้อมแล้ว</h2>' +
        '<p class="openbox-sub">ลองเขย่าเบาๆ แล้วเปิดดูเค้าโครงของขวัญที่กำลังรอคุณอยู่</p>' +

        '<button type="button" class="storybook-cta is-solid" id="openbox-cta">' +
          '<span>แตะเพื่อเขย่าและเปิดกล่อง</span>' +
          '<span class="cta-spark boil-line" aria-hidden="true">✧</span>' +
        '</button>' +
      '</section>';

    var triggerBtn = document.getElementById('openbox-trigger');
    var boxArtEl = document.getElementById('openbox-art');
    var ctaBtn = document.getElementById('openbox-cta');

    function handleOpenTap() {
      openGiftBoxSequence(boxArtEl, triggerBtn, ctaBtn, product, sketchImage, token);
    }

    if (triggerBtn) triggerBtn.addEventListener('click', handleOpenTap);
    if (ctaBtn) ctaBtn.addEventListener('click', handleOpenTap);

    var heading = document.getElementById('openbox-heading');
    if (heading) {
      try {
        heading.focus({ preventScroll: true });
      } catch (_) {}
    }

    global.requestAnimationFrame(function () {
      global.requestAnimationFrame(function () {
        if (token !== state.runToken || state.stage !== 'openbox' || state.isBusy) return;
        if (boxArtEl) {
          try {
            anim.pencil.idleAround(boxArtEl);
          } catch (_) {}
        }
      });
    });

    announce('คำทำนายของคุณพร้อมแล้ว แตะเพื่อเขย่าและเปิดกล่อง');
  }

  function recordRecentProduct(productId) {
    if (productId == null) return;
    state.recentProductIds = state.recentProductIds.filter(function (id) {
      return id !== productId;
    });
    state.recentProductIds.push(productId);
    while (state.recentProductIds.length > RECENT_PRODUCTS_LIMIT) {
      state.recentProductIds.shift();
    }
  }

  async function openGiftBoxSequence(boxArtEl, triggerBtn, ctaBtn, product, sketchImage, token) {
    if (state.isBusy || token !== state.runToken) return;

    var audio = getAudio();
    var anim = getAnim();

    state.isBusy = true;
    audio.unlock();
    resetInactivityClock();

    if (triggerBtn) triggerBtn.disabled = true;
    if (ctaBtn) ctaBtn.disabled = true;

    // 1. Shake state + rattle sound + pencil radial burst in parallel
    if (boxArtEl) {
      boxArtEl.classList.remove('is-trembling');
      boxArtEl.innerHTML = anim.renderGiftBoxSVG('shaking');
      boxArtEl.classList.add('is-shaking');
    }

    audio.playBoxShake();
    await Promise.all([
      Promise.resolve().then(function () {
        return boxArtEl ? anim.pencil.sketchBurst(boxArtEl) : null;
      }).catch(function () {}),
      wait(560)
    ]);

    if (token !== state.runToken) return;

    // 2. Open state + ribbon untie chime + joyful beat
    if (boxArtEl) {
      boxArtEl.classList.remove('is-shaking');
      boxArtEl.innerHTML = anim.renderGiftBoxSVG('open');
      boxArtEl.classList.add('is-opened');
    }
    audio.playBoxOpen();

    await wait(380);
    if (token !== state.runToken) return;

    try {
      anim.pencil.clearInk();
      anim.pencil.hide();
    } catch (_) {}

    // 3. Stage 2 Full-Screen White Christmas Bloom Transition into Result Reveal
    await anim.playStoryBloom(boxArtEl, function () {
      if (token !== state.runToken) return;
      if (product) recordRecentProduct(product.id);
      renderResultShell(product, sketchImage, token);
    });

    if (token !== state.runToken) return;
    state.isBusy = false;

    // 4. Swing open storybook window shutters & run typewriter reveal
    revealResultSequence(product, token);
  }

  /* ==========================================================================
     STAGE 4 — Storybook Window Reveal & Typewriter Result
     ========================================================================== */
  function renderResultShell(product, sketchImage, token) {
    setStage('result');

    if (!product) {
      goHome({ silent: true });
      return;
    }

    var secretRibbonHtml = product.isSecret
      ? '<div class="secret-ribbon"><span aria-hidden="true">★</span><span>Secret Spark</span><span aria-hidden="true">★</span></div>'
      : '';

    var rarityClass = product.isSecret ? 'meta-badge is-secret' : 'meta-badge';
    var rarityPrefix = product.isSecret ? '★ ' : '✧ ';

    stageEl.innerHTML =
      '<section class="screen result-screen" aria-labelledby="result-product-title">' +
        '<article class="result-spread">' +

          /* Left Column: Storybook Window with 3D Swinging Shutters */
          '<div class="window-col">' +
            '<div class="storybook-window" id="storybook-window">' +
              secretRibbonHtml +
              '<div class="window-outer-frame">' +
                '<div class="window-frame-outline boil-line" aria-hidden="true"></div>' +
                '<div class="window-interior">' +
                  '<span class="window-sparkle sp-tl" aria-hidden="true">✧</span>' +
                  '<span class="window-sparkle sp-tr" aria-hidden="true">❄</span>' +
                  '<span class="window-sparkle sp-bl" aria-hidden="true">❄</span>' +
                  '<span class="window-sparkle sp-br" aria-hidden="true">✧</span>' +
                  '<div class="sketch-stage"></div>' +
                '</div>' +
                '<div class="window-shutters" aria-hidden="true">' +
                  '<div class="window-shutter shutter-left">' +
                    '<span class="shutter-emblem">❄</span>' +
                    '<span class="shutter-knob"></span>' +
                  '</div>' +
                  '<div class="window-shutter shutter-right">' +
                    '<span class="shutter-knob"></span>' +
                    '<span class="shutter-emblem">❄</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="window-sill boil-line" aria-hidden="true"></div>' +
            '</div>' +

            '<div class="product-meta">' +
              '<span class="meta-badge is-code">' + escapeHtml(product.code || 'NO. 01') + '</span>' +
              '<span class="' + rarityClass + '">' + rarityPrefix + escapeHtml(product.rarity || 'Storybook Piece') + '</span>' +
              '<span class="meta-badge is-hint">' + escapeHtml(product.hintTag || '') + '</span>' +
            '</div>' +
          '</div>' +

          /* Right Column: Typewriter Fortune Page */
          '<div class="fortune-col can-skip" id="fortune-col">' +
            '<header class="fortune-header">' +
              '<span class="fortune-kicker"><span aria-hidden="true">✧</span><span>คำใบ้ของขวัญในห้อง</span></span>' +
              '<h2 class="result-title" id="result-product-title" tabindex="-1">' + escapeHtml(product.title) + '</h2>' +
            '</header>' +

            '<hr class="fortune-divider">' +

            '<div class="fortune-blocks">' +
              '<div class="fortune-block" id="block-fortune">' +
                '<div class="fortune-label"><span aria-hidden="true">❄</span><span>คำทำนายของคุณ</span></div>' +
                '<p class="fortune-text" data-full-text="' + escapeHtml(product.fortune) + '"><span id="type-fortune"></span></p>' +
              '</div>' +

              '<div class="fortune-block" id="block-why">' +
                '<div class="fortune-label"><span aria-hidden="true">✧</span><span>ความพิเศษที่เหมาะกับคุณ</span></div>' +
                '<p class="fortune-text" data-full-text="' + escapeHtml(product.whyGood) + '"><span id="type-why"></span></p>' +
              '</div>' +

              '<div class="fortune-block is-blessing" id="block-blessing">' +
                '<div class="fortune-label"><span aria-hidden="true">★</span><span>คำอวยพรคืนคริสต์มาส</span></div>' +
                '<p class="fortune-text" data-full-text="' + escapeHtml(product.blessing) + '"><span id="type-blessing"></span></p>' +
              '</div>' +
            '</div>' +

            '<div class="skip-hint" id="skip-hint">แตะที่ข้อความเพื่ออ่านทั้งหมดทันที</div>' +

            '<footer class="result-footer">' +
              '<button type="button" class="storybook-cta is-solid" id="play-again-btn">' +
                '<span>เปิดกล่องใหม่อีกครั้ง</span>' +
                '<span class="cta-spark" aria-hidden="true">↻</span>' +
              '</button>' +
              '<p class="room-search-hint">ลองเดินตามหาของขวัญที่มีเค้าโครงนี้ในห้องดูนะ ✧</p>' +
            '</footer>' +
          '</div>' +

        '</article>' +
      '</section>';

    if (sketchImage) stageEl.querySelector('.sketch-stage').appendChild(sketchImage);

    var playAgainBtn = document.getElementById('play-again-btn');
    if (playAgainBtn) {
      playAgainBtn.addEventListener('click', function (event) {
        event.stopPropagation();
        if (state.activeFastForwardRef) {
          state.activeFastForwardRef.skip = true;
        }
        startNewRoundFrom(playAgainBtn);
      });
    }

    var titleEl = document.getElementById('result-product-title');
    if (titleEl && token === state.runToken) {
      try {
        titleEl.focus({ preventScroll: true });
      } catch (_) {}
    }

    announce('เปิดกล่องสำเร็จ ของขวัญที่เหมาะกับคุณคือ ' + product.title);
  }

  async function revealResultSequence(product, token) {
    if (!product || token !== state.runToken) return;

    var anim = getAnim();
    var windowEl = document.getElementById('storybook-window');
    var fortuneColEl = document.getElementById('fortune-col');
    var skipHintEl = document.getElementById('skip-hint');

    var blockFortune = document.getElementById('block-fortune');
    var blockWhy = document.getElementById('block-why');
    var blockBlessing = document.getElementById('block-blessing');

    var elFortune = document.getElementById('type-fortune');
    var elWhy = document.getElementById('type-why');
    var elBlessing = document.getElementById('type-blessing');

    // Open the 3D storybook window shutters cleanly
    await wait(90);
    if (token !== state.runToken) return;
    if (windowEl) {
      windowEl.classList.add('is-open');
    }

    // Prepare fast-forward click on fortune page
    var fastForwardRef = { skip: false };
    state.activeFastForwardRef = fastForwardRef;

    function onSkipClick(event) {
      if (event.target && event.target.closest('button, a')) return;
      fastForwardRef.skip = true;
      if (fortuneColEl) fortuneColEl.classList.remove('can-skip');
      if (skipHintEl) skipHintEl.classList.add('is-hidden');
    }

    if (fortuneColEl) {
      fortuneColEl.addEventListener('click', onSkipClick);
    }

    var sections = [
      { block: blockFortune, el: elFortune, text: product.fortune || '', speedMs: 28 },
      { block: blockWhy, el: elWhy, text: product.whyGood || '', speedMs: 26 },
      { block: blockBlessing, el: elBlessing, text: product.blessing || '', speedMs: 30 }
    ];

    for (var i = 0; i < sections.length; i++) {
      if (token !== state.runToken) return;
      var sec = sections[i];
      if (!sec.el) continue;

      if (sec.block) sec.block.classList.add('is-active');
      sec.el.classList.add('is-typing');

      if (!fastForwardRef.skip) {
        try {
          anim.pencil.followTyping(sec.el);
        } catch (_) {}
      }

      try {
        await anim.typeText(sec.el, sec.text, {
          speedMs: sec.speedMs,
          fastForwardRef: fastForwardRef
        });
      } catch (_) {
        sec.el.textContent = sec.text;
      }

      sec.el.classList.remove('is-typing');
      if (sec.block) sec.block.classList.remove('is-active');

      if (!fastForwardRef.skip && i < sections.length - 1) {
        await wait(190);
      }
    }

    if (token !== state.runToken) return;

    if (fortuneColEl) {
      fortuneColEl.removeEventListener('click', onSkipClick);
      fortuneColEl.classList.remove('can-skip');
    }
    if (skipHintEl) {
      skipHintEl.classList.add('is-hidden');
    }
    state.activeFastForwardRef = null;

    // Final star-drawing pass removed: put the pencil away once the fortune is typed.
    try {
      anim.pencil.clearInk();
      anim.pencil.hide();
    } catch (_) {}
  }

  /* ==========================================================================
     Bootstrap
     ========================================================================== */
  function bootstrap() {
    if (!stageEl) return;

    try {
      getAnim().init(document.body);
    } catch (_) {}

    syncSoundButton();
    bindChromeEvents();
    bindActivityListeners();
    renderRegistration();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
