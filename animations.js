(function (global) {
  'use strict';

  // Strict Monochrome Winter Cobalt Blue on Ivory Paper Palette
  var PALETTE = {
    inkDark: '#264b78',
    inkMid: '#356296',
    inkSoft: '#5d86b3',
    frost: '#dce7f2',
    frostLight: '#eef4fa',
    paper: '#faf7ef',
    paperBright: '#fdfbf5'
  };

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var PENCIL_TIP_X = 6;
  var PENCIL_TIP_Y = 98;

  var initialized = false;
  var boilIntervalId = null;
  var boilFrame = 0;
  var boilPauseCount = 0;
  var boilResumeTimer = null;
  var reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');

  var overlayEl = null;
  var inkSvgEl = null;
  var pencilEl = null;
  var bloomCanvasEl = null;
  var bloomCtx = null;
  var snowCanvasEl = null;
  var snowCtx = null;
  var snowFlakes = [];
  var snowRafId = null;
  var snowResizeRafId = null;
  var snowLastTs = 0;
  var snowWorker = null;
  var snowWidth = 0;
  var snowHeight = 0;

  // Pencil runtime state
  var pencilToken = 0;
  var pencilState = {
    x: 0,
    y: 0,
    angle: 0,
    opacity: 0,
    scale: 1
  };
  var activeRafIds = [];
  var activeTimeouts = [];
  var pendingPencilMotions = new Set();
  var bloomRunId = 0;

  function prefersReducedMotion() {
    return reducedMotion.matches;
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t) {
    t = clamp(t, 0, 1);
    var c1 = 1.65;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function waitMs(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function getViewportScale() {
    var w = global.innerWidth || 1280;
    return w < 560 ? 0.82 : 1;
  }

  function safeAudio(methodName, arg) {
    try {
      if (global.StoryAudio && typeof global.StoryAudio[methodName] === 'function') {
        global.StoryAudio[methodName](arg);
      }
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // 1. HERO COBALT PENCIL SVG MARKUP (tip precisely at x=6, y=98 in 108x108)
  // ---------------------------------------------------------------------------
  function buildHeroPencilSVG() {
    return (
      '<svg viewBox="0 0 108 108" width="108" height="108" fill="none" aria-hidden="true">' +
      '  <g stroke-linecap="round" stroke-linejoin="round">' +
      // Soft drop shadow whisper beneath pencil
      '    <path d="M12 101 L98 22" stroke="rgba(38,75,120,0.12)" stroke-width="11" />' +
      // Sharpened wood cone (ivory paper with subtle cobalt wood grain)
      '    <path d="M6 98 L21 71 L35 85 Z" fill="' + PALETTE.paper + '" stroke="' + PALETTE.inkDark + '" stroke-width="2" />' +
      '    <path d="M7.5 97 L22 72.5 M14 91 L26 78 M19 88 L30 82" stroke="' + PALETTE.inkSoft + '" stroke-width="1.15" opacity="0.7" />' +
      // Colored-pencil cobalt lead tip
      '    <path d="M6 98 L12.5 86.2 L17.8 91.5 Z" fill="' + PALETTE.inkDark + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.4" />' +
      '    <path d="M8.5 95.5 L12.2 89.2" stroke="' + PALETTE.frost + '" stroke-width="1" opacity="0.65" />' +
      // Scalloped wood-to-lacquer collar
      '    <path d="M21 71 Q25.5 74 26.5 77.5 Q30.5 79 35 85" stroke="' + PALETTE.inkDark + '" stroke-width="1.8" fill="none" />' +
      // Hexagonal Cobalt Pencil Body (3 shaded facets)
      // Upper-left light facet
      '    <path d="M21 71 L74 18 L79.5 21.8 L26.5 74.8 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.7" />' +
      // Center mid-cobalt facet
      '    <path d="M26.5 74.8 L79.5 21.8 L84.8 27.1 L31.8 80.1 Z" fill="' + PALETTE.inkSoft + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.7" />' +
      // Lower-right deep cobalt facet
      '    <path d="M31.8 80.1 L84.8 27.1 L88 32 L35 85 Z" fill="' + PALETTE.inkMid + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.8" />' +
      // Hand-drawn double contour & subtle pencil hatching along barrel
      '    <path d="M22.2 69.5 L73 18.7" stroke="' + PALETTE.inkMid + '" stroke-width="1.1" opacity="0.6" />' +
      '    <path d="M36 85.4 L88.4 33" stroke="' + PALETTE.inkDark + '" stroke-width="1.2" opacity="0.7" />' +
      '    <path d="M40 73 L46 75 M48 65 L54 67 M56 57 L62 59 M64 49 L70 51" stroke="' + PALETTE.inkDark + '" stroke-width="1" opacity="0.48" />' +
      // Tiny stamped snowflake motif on the pencil barrel
      '    <g transform="translate(55 49) rotate(-45)" stroke="' + PALETTE.paperBright + '" stroke-width="1.1" opacity="0.85">' +
      '      <path d="M-3.5 0 L3.5 0 M0 -3.5 L0 3.5 M-2.4 -2.4 L2.4 2.4 M-2.4 2.4 L2.4 -2.4" />' +
      '    </g>' +
      // Metal ferrule with sketchy ridges
      '    <path d="M74 18 L81.5 10.5 L95.5 24.5 L88 32 Z" fill="' + PALETTE.frostLight + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.8" />' +
      '    <path d="M76.8 15.2 L90.8 29.2 M79.2 12.8 L93.2 26.8" stroke="' + PALETTE.inkSoft + '" stroke-width="1.3" />' +
      // Rounded eraser cap
      '    <path d="M81.5 10.5 L86.5 5.5 C90 2 95.5 2.5 99 6 C102.5 9.5 103 15 99.5 18.5 L95.5 24.5 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.9" />' +
      '    <path d="M88 7.5 Q94 6 97.5 10" stroke="' + PALETTE.paperBright + '" stroke-width="1.4" opacity="0.8" />' +
      '  </g>' +
      '</svg>'
    );
  }

  // ---------------------------------------------------------------------------
  // 2. INIT: BOIL FILTERS + OVERLAY + CANVAS
  // ---------------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById('story-anim-styles')) return;
    var style = document.createElement('style');
    style.id = 'story-anim-styles';
    style.textContent =
      '#story-anim-overlay {\n' +
      '  position: fixed;\n' +
      '  inset: 0;\n' +
      '  width: 100vw;\n' +
      '  height: 100vh;\n' +
      '  pointer-events: none;\n' +
      '  overflow: hidden;\n' +
      '  z-index: 9000;\n' +
      '}\n' +
      '#pencil-ink-layer {\n' +
      '  position: fixed;\n' +
      '  inset: 0;\n' +
      '  width: 100%;\n' +
      '  height: 100%;\n' +
      '  overflow: visible;\n' +
      '  pointer-events: none;\n' +
      '}\n' +
      '#hero-pencil {\n' +
      '  position: fixed;\n' +
      '  left: 0;\n' +
      '  top: 0;\n' +
      '  width: 108px;\n' +
      '  height: 108px;\n' +
      '  transform-origin: 6px 98px;\n' +
      '  pointer-events: none;\n' +
      '  will-change: transform, opacity;\n' +
      '  opacity: 0;\n' +
      '  filter: drop-shadow(0 5px 7px rgba(38, 75, 120, 0.16));\n' +
      '}\n' +
      '#hero-pencil > svg {\n' +
      '  display: block;\n' +
      '  transform-origin: 6px 98px;\n' +
      '}\n' +
      '#hero-pencil > svg.is-hovering {\n' +
      '  animation: hero-pencil-hover 12s linear infinite;\n' +
      '}\n' +
      '@keyframes hero-pencil-hover {\n' +
      '  0% { transform: translate(0.00px,0.00px) rotate(0.00deg); }\n' +
      '  1.042% { transform: translate(2.73px,2.37px) rotate(1.37deg); }\n' +
      '  2.083% { transform: translate(5.36px,4.67px) rotate(2.68deg); }\n' +
      '  3.125% { transform: translate(7.78px,6.74px) rotate(3.89deg); }\n' +
      '  4.167% { transform: translate(9.90px,8.46px) rotate(4.95deg); }\n' +
      '  5.208% { transform: translate(11.64px,9.73px) rotate(5.82deg); }\n' +
      '  6.25% { transform: translate(12.93px,10.46px) rotate(6.47deg); }\n' +
      '  7.292% { transform: translate(13.73px,10.65px) rotate(6.87deg); }\n' +
      '  8.333% { transform: translate(14.00px,10.29px) rotate(7.00deg); }\n' +
      '  9.375% { transform: translate(13.73px,9.45px) rotate(6.87deg); }\n' +
      '  10.42% { transform: translate(12.93px,8.21px) rotate(6.47deg); }\n' +
      '  11.46% { transform: translate(11.64px,6.68px) rotate(5.82deg); }\n' +
      '  12.5% { transform: translate(9.90px,5.00px) rotate(4.95deg); }\n' +
      '  13.54% { transform: translate(7.78px,3.32px) rotate(3.89deg); }\n' +
      '  14.58% { transform: translate(5.36px,1.79px) rotate(2.68deg); }\n' +
      '  15.62% { transform: translate(2.73px,0.55px) rotate(1.37deg); }\n' +
      '  16.67% { transform: translate(0.00px,-0.29px) rotate(0.00deg); }\n' +
      '  17.71% { transform: translate(-2.73px,-0.65px) rotate(-1.37deg); }\n' +
      '  18.75% { transform: translate(-5.36px,-0.46px) rotate(-2.68deg); }\n' +
      '  19.79% { transform: translate(-7.78px,0.27px) rotate(-3.89deg); }\n' +
      '  20.83% { transform: translate(-9.90px,1.54px) rotate(-4.95deg); }\n' +
      '  21.88% { transform: translate(-11.64px,3.26px) rotate(-5.82deg); }\n' +
      '  22.92% { transform: translate(-12.93px,5.33px) rotate(-6.47deg); }\n' +
      '  23.96% { transform: translate(-13.73px,7.63px) rotate(-6.87deg); }\n' +
      '  25% { transform: translate(-14.00px,10.00px) rotate(-7.00deg); }\n' +
      '  26.04% { transform: translate(-13.73px,12.29px) rotate(-6.87deg); }\n' +
      '  27.08% { transform: translate(-12.93px,14.33px) rotate(-6.47deg); }\n' +
      '  28.12% { transform: translate(-11.64px,15.98px) rotate(-5.82deg); }\n' +
      '  29.17% { transform: translate(-9.90px,17.12px) rotate(-4.95deg); }\n' +
      '  30.21% { transform: translate(-7.78px,17.66px) rotate(-3.89deg); }\n' +
      '  31.25% { transform: translate(-5.36px,17.54px) rotate(-2.68deg); }\n' +
      '  32.29% { transform: translate(-2.73px,16.74px) rotate(-1.37deg); }\n' +
      '  33.33% { transform: translate(-0.00px,15.29px) rotate(-0.00deg); }\n' +
      '  34.38% { transform: translate(2.73px,13.28px) rotate(1.37deg); }\n' +
      '  35.42% { transform: translate(5.36px,10.79px) rotate(2.68deg); }\n' +
      '  36.46% { transform: translate(7.78px,7.98px) rotate(3.89deg); }\n' +
      '  37.5% { transform: translate(9.90px,5.00px) rotate(4.95deg); }\n' +
      '  38.54% { transform: translate(11.64px,2.02px) rotate(5.82deg); }\n' +
      '  39.58% { transform: translate(12.93px,-0.79px) rotate(6.47deg); }\n' +
      '  40.62% { transform: translate(13.73px,-3.28px) rotate(6.87deg); }\n' +
      '  41.67% { transform: translate(14.00px,-5.29px) rotate(7.00deg); }\n' +
      '  42.71% { transform: translate(13.73px,-6.74px) rotate(6.87deg); }\n' +
      '  43.75% { transform: translate(12.93px,-7.54px) rotate(6.47deg); }\n' +
      '  44.79% { transform: translate(11.64px,-7.66px) rotate(5.82deg); }\n' +
      '  45.83% { transform: translate(9.90px,-7.12px) rotate(4.95deg); }\n' +
      '  46.88% { transform: translate(7.78px,-5.98px) rotate(3.89deg); }\n' +
      '  47.92% { transform: translate(5.36px,-4.33px) rotate(2.68deg); }\n' +
      '  48.96% { transform: translate(2.73px,-2.29px) rotate(1.37deg); }\n' +
      '  50% { transform: translate(0.00px,-0.00px) rotate(0.00deg); }\n' +
      '  51.04% { transform: translate(-2.73px,2.37px) rotate(-1.37deg); }\n' +
      '  52.08% { transform: translate(-5.36px,4.67px) rotate(-2.68deg); }\n' +
      '  53.12% { transform: translate(-7.78px,6.74px) rotate(-3.89deg); }\n' +
      '  54.17% { transform: translate(-9.90px,8.46px) rotate(-4.95deg); }\n' +
      '  55.21% { transform: translate(-11.64px,9.73px) rotate(-5.82deg); }\n' +
      '  56.25% { transform: translate(-12.93px,10.46px) rotate(-6.47deg); }\n' +
      '  57.29% { transform: translate(-13.73px,10.65px) rotate(-6.87deg); }\n' +
      '  58.33% { transform: translate(-14.00px,10.29px) rotate(-7.00deg); }\n' +
      '  59.38% { transform: translate(-13.73px,9.45px) rotate(-6.87deg); }\n' +
      '  60.42% { transform: translate(-12.93px,8.21px) rotate(-6.47deg); }\n' +
      '  61.46% { transform: translate(-11.64px,6.68px) rotate(-5.82deg); }\n' +
      '  62.5% { transform: translate(-9.90px,5.00px) rotate(-4.95deg); }\n' +
      '  63.54% { transform: translate(-7.78px,3.32px) rotate(-3.89deg); }\n' +
      '  64.58% { transform: translate(-5.36px,1.79px) rotate(-2.68deg); }\n' +
      '  65.62% { transform: translate(-2.73px,0.55px) rotate(-1.37deg); }\n' +
      '  66.67% { transform: translate(-0.00px,-0.29px) rotate(-0.00deg); }\n' +
      '  67.71% { transform: translate(2.73px,-0.65px) rotate(1.37deg); }\n' +
      '  68.75% { transform: translate(5.36px,-0.46px) rotate(2.68deg); }\n' +
      '  69.79% { transform: translate(7.78px,0.27px) rotate(3.89deg); }\n' +
      '  70.83% { transform: translate(9.90px,1.54px) rotate(4.95deg); }\n' +
      '  71.88% { transform: translate(11.64px,3.26px) rotate(5.82deg); }\n' +
      '  72.92% { transform: translate(12.93px,5.33px) rotate(6.47deg); }\n' +
      '  73.96% { transform: translate(13.73px,7.63px) rotate(6.87deg); }\n' +
      '  75% { transform: translate(14.00px,10.00px) rotate(7.00deg); }\n' +
      '  76.04% { transform: translate(13.73px,12.29px) rotate(6.87deg); }\n' +
      '  77.08% { transform: translate(12.93px,14.33px) rotate(6.47deg); }\n' +
      '  78.12% { transform: translate(11.64px,15.98px) rotate(5.82deg); }\n' +
      '  79.17% { transform: translate(9.90px,17.12px) rotate(4.95deg); }\n' +
      '  80.21% { transform: translate(7.78px,17.66px) rotate(3.89deg); }\n' +
      '  81.25% { transform: translate(5.36px,17.54px) rotate(2.68deg); }\n' +
      '  82.29% { transform: translate(2.73px,16.74px) rotate(1.37deg); }\n' +
      '  83.33% { transform: translate(0.00px,15.29px) rotate(0.00deg); }\n' +
      '  84.38% { transform: translate(-2.73px,13.28px) rotate(-1.37deg); }\n' +
      '  85.42% { transform: translate(-5.36px,10.79px) rotate(-2.68deg); }\n' +
      '  86.46% { transform: translate(-7.78px,7.98px) rotate(-3.89deg); }\n' +
      '  87.5% { transform: translate(-9.90px,5.00px) rotate(-4.95deg); }\n' +
      '  88.54% { transform: translate(-11.64px,2.02px) rotate(-5.82deg); }\n' +
      '  89.58% { transform: translate(-12.93px,-0.79px) rotate(-6.47deg); }\n' +
      '  90.62% { transform: translate(-13.73px,-3.28px) rotate(-6.87deg); }\n' +
      '  91.67% { transform: translate(-14.00px,-5.29px) rotate(-7.00deg); }\n' +
      '  92.71% { transform: translate(-13.73px,-6.74px) rotate(-6.87deg); }\n' +
      '  93.75% { transform: translate(-12.93px,-7.54px) rotate(-6.47deg); }\n' +
      '  94.79% { transform: translate(-11.64px,-7.66px) rotate(-5.82deg); }\n' +
      '  95.83% { transform: translate(-9.90px,-7.12px) rotate(-4.95deg); }\n' +
      '  96.88% { transform: translate(-7.78px,-5.98px) rotate(-3.89deg); }\n' +
      '  97.92% { transform: translate(-5.36px,-4.33px) rotate(-2.68deg); }\n' +
      '  98.96% { transform: translate(-2.73px,-2.29px) rotate(-1.37deg); }\n' +
      '  100% { transform: translate(-0.00px,-0.00px) rotate(-0.00deg); }\n' +
      '}\n' +
      '@media (prefers-reduced-motion: reduce) {\n' +
      '  #hero-pencil > svg.is-hovering { animation: none; }\n' +
      '}\n' +
      '#story-bloom-layer {\n' +
      '  position: fixed;\n' +
      '  inset: 0;\n' +
      '  width: 100%;\n' +
      '  height: 100%;\n' +
      '  pointer-events: none;\n' +
      '  z-index: 9500;\n' +
      '  opacity: 0;\n' +
      '}\n' +
      '#ambient-snow-layer {\n' +
      '  position: fixed;\n' +
      '  inset: 0;\n' +
      '  width: 100%;\n' +
      '  height: 100vh;\n' +
      '  height: 100lvh;\n' +
      '  pointer-events: none;\n' +
      '  z-index: 2;\n' +
      '}\n';
    document.head.appendChild(style);
  }

  function injectBoilFilters(container) {
    if (document.getElementById('story-boil-filters')) return;
    var holder = document.createElement('div');
    holder.innerHTML =
      '<svg id="story-boil-filters" aria-hidden="true" width="0" height="0" ' +
      'style="position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;">' +
      '  <defs>' +
      '    <filter id="pencil-boil-0" x="-6%" y="-6%" width="112%" height="112%">' +
      '      <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="2" result="noise0" />' +
      '      <feDisplacementMap in="SourceGraphic" in2="noise0" scale="1.5" xChannelSelector="R" yChannelSelector="G" />' +
      '    </filter>' +
      '    <filter id="pencil-boil-1" x="-6%" y="-6%" width="112%" height="112%">' +
      '      <feTurbulence type="fractalNoise" baseFrequency="0.031" numOctaves="2" seed="7" result="noise1" />' +
      '      <feDisplacementMap in="SourceGraphic" in2="noise1" scale="1.85" xChannelSelector="R" yChannelSelector="G" />' +
      '    </filter>' +
      '    <filter id="pencil-boil-2" x="-6%" y="-6%" width="112%" height="112%">' +
      '      <feTurbulence type="fractalNoise" baseFrequency="0.026" numOctaves="2" seed="13" result="noise2" />' +
      '      <feDisplacementMap in="SourceGraphic" in2="noise2" scale="1.6" xChannelSelector="R" yChannelSelector="G" />' +
      '    </filter>' +
      '  </defs>' +
      '</svg>';
    container.appendChild(holder.firstChild);
  }

  function resizeBloomCanvas() {
    if (!bloomCanvasEl) return;
    var w = global.innerWidth || 1280;
    var h = global.innerHeight || 800;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    bloomCanvasEl.width = Math.max(1, Math.floor(w * dpr));
    bloomCanvasEl.height = Math.max(1, Math.floor(h * dpr));
    if (bloomCtx) {
      bloomCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  // ---------------------------------------------------------------------------
  // 2B. CONTINUOUS AMBIENT MONOCHROME COBALT SNOWFALL LAYER
  // ---------------------------------------------------------------------------
  var SNOW_COLORS = ['#356296', '#5c84b2', '#7fa3c9'];

  function createSnowFlake(w, h, randomY) {
    var roll = Math.random();
    var kind = roll < 0.36 ? 'flake' : (roll < 0.80 ? 'dot' : 'star');
    var depth = 0.45 + Math.random() * 0.55; // subtle foreground/background parallax
    var size;
    if (kind === 'flake') {
      size = lerp(4.6, 9.6, depth);
    } else if (kind === 'star') {
      size = lerp(3.6, 6.8, depth);
    } else {
      size = lerp(1.4, 3.2, depth);
    }

    return {
      kind: kind,
      x: Math.random() * w,
      y: randomY ? Math.random() * h : (-size * 2 - Math.random() * 40),
      size: size,
      speedY: (kind === 'dot' ? lerp(12, 24, depth) : lerp(18, 36, depth)),
      swayAmp: lerp(10, 28, Math.random()),
      swayFreq: lerp(0.45, 1.05, Math.random()),
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() > 0.5 ? 1 : -1) * lerp(0.18, 0.58, Math.random()),
      baseAlpha: lerp(0.18, 0.50, depth * 0.7 + Math.random() * 0.3),
      twinkleFreq: lerp(1.4, 2.8, Math.random()),
      hollow: kind === 'dot' && Math.random() < 0.32,
      color: SNOW_COLORS[Math.floor(Math.random() * SNOW_COLORS.length)]
    };
  }

  function populateSnowFlakes(w, h, targetCount) {
    if (snowFlakes.length === 0) {
      for (var i = 0; i < targetCount; i++) {
        snowFlakes.push(createSnowFlake(w, h, true));
      }
      return;
    }
    // Rescale existing flake positions proportionally on viewport resize
    if (snowWidth > 0 && snowHeight > 0) {
      var rx = w / snowWidth;
      var ry = h / snowHeight;
      for (var j = 0; j < snowFlakes.length; j++) {
        snowFlakes[j].x = (snowFlakes[j].x * rx) % w;
        snowFlakes[j].y = (snowFlakes[j].y * ry) % h;
      }
    }
    while (snowFlakes.length < targetCount) {
      snowFlakes.push(createSnowFlake(w, h, true));
    }
    if (snowFlakes.length > targetCount) {
      snowFlakes.length = targetCount;
    }
  }

  function drawAmbientSnowFlake(ctx, f, tSec) {
    var drawX = f.x + Math.sin(tSec * f.swayFreq + f.phase) * f.swayAmp;
    var alpha = f.baseAlpha;
    if (f.kind === 'star') {
      alpha = clamp(f.baseAlpha * (0.68 + 0.36 * Math.sin(tSec * f.twinkleFreq + f.phase)), 0.14, 0.52);
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(drawX, f.y);

    if (f.kind === 'dot') {
      ctx.beginPath();
      ctx.arc(0, 0, f.size, 0, Math.PI * 2);
      if (f.hollow) {
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else {
        ctx.fillStyle = f.color;
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    ctx.rotate(f.rot);
    ctx.strokeStyle = f.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (f.kind === 'star') {
      var r = f.size;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
      ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
      ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
      ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Sketched 6-point winter snowflake
    var rad = f.size;
    ctx.lineWidth = Math.max(1.0, rad * 0.14);
    for (var arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -rad);
      if (rad >= 6.2) {
        ctx.moveTo(-rad * 0.28, -rad * 0.68);
        ctx.lineTo(0, -rad * 0.46);
        ctx.lineTo(rad * 0.28, -rad * 0.68);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Off-main-thread snow: the canvas is handed to a Web Worker (OffscreenCanvas)
  // so the page's main thread no longer has to produce a new frame 60x/second.
  // Without that, every CSS sway animation was dragged through a main-thread
  // commit each frame. Falls back to the main-thread loop where unsupported.
  // ---------------------------------------------------------------------------
  function buildSnowWorkerSource() {
    return [
      'var SNOW_COLORS = ' + JSON.stringify(SNOW_COLORS) + ';',
      lerp.toString(),
      clamp.toString(),
      createSnowFlake.toString(),
      drawAmbientSnowFlake.toString(),
      '(' + function () {
        var canvas = null, ctx = null, flakes = [], W = 0, H = 0;
        var running = false, reduced = false, last = 0, raf = null;
        var tick = self.requestAnimationFrame
          ? function (fn) { return self.requestAnimationFrame(fn); }
          : function (fn) { return setTimeout(function () { fn(performance.now()); }, 16); };
        var untick = self.cancelAnimationFrame
          ? function (id) { self.cancelAnimationFrame(id); }
          : function (id) { clearTimeout(id); };

        function populate(w, h, n) {
          if (flakes.length === 0) {
            for (var i = 0; i < n; i++) flakes.push(createSnowFlake(w, h, true));
            return;
          }
          if (W > 0 && H > 0) {
            var rx = w / W, ry = h / H;
            for (var j = 0; j < flakes.length; j++) {
              flakes[j].x = (flakes[j].x * rx) % w;
              flakes[j].y = (flakes[j].y * ry) % h;
            }
          }
          while (flakes.length < n) flakes.push(createSnowFlake(w, h, true));
          if (flakes.length > n) flakes.length = n;
        }

        function render(tSec) {
          if (!ctx) return;
          ctx.clearRect(0, 0, W, H);
          for (var i = 0; i < flakes.length; i++) drawAmbientSnowFlake(ctx, flakes[i], tSec);
        }

        function step(now) {
          raf = null;
          if (!running || reduced || !ctx) return;
          var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
          last = now;
          var tSec = now / 1000;
          var breeze = Math.sin(tSec * 0.28) * 6;
          for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.y += f.speedY * dt;
            f.x += breeze * dt;
            f.rot += f.rotSpeed * dt;
            var margin = f.size * 2 + 16;
            if (f.y > H + margin) { f.y = -margin; f.x = Math.random() * W; }
            if (f.x < -40) f.x = W + 32; else if (f.x > W + 40) f.x = -32;
          }
          render(tSec);
          raf = tick(step);
        }

        function schedule() {
          if (running && !reduced && raf === null) { last = 0; raf = tick(step); }
          else if ((!running || reduced) && raf !== null) { untick(raf); raf = null; }
        }

        self.onmessage = function (e) {
          var m = e.data;
          if (m.type === 'init') {
            canvas = m.canvas;
            ctx = canvas.getContext('2d');
          } else if (m.type === 'resize') {
            canvas.width = Math.max(1, Math.floor(m.w * m.dpr));
            canvas.height = Math.max(1, Math.floor(m.h * m.dpr));
            ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
            populate(m.w, m.h, m.count);
            W = m.w; H = m.h;
            render(reduced ? 0 : performance.now() / 1000);
          } else if (m.type === 'state') {
            running = m.running;
            reduced = m.reduced;
            if (reduced) render(0);
            schedule();
          }
        };
      }.toString() + ')();'
    ].join('\n');
  }

  function tryStartSnowWorker(canvasEl) {
    try {
      if (!canvasEl.transferControlToOffscreen || typeof Worker === 'undefined' ||
          typeof Blob === 'undefined' || !global.URL || !URL.createObjectURL) {
        return false;
      }
      var url = URL.createObjectURL(new Blob([buildSnowWorkerSource()], { type: 'text/javascript' }));
      var worker = new Worker(url);
      URL.revokeObjectURL(url);
      var offscreen = canvasEl.transferControlToOffscreen();
      worker.postMessage({ type: 'init', canvas: offscreen }, [offscreen]);
      snowWorker = worker;
      return true;
    } catch (err) {
      snowWorker = null;
      return false;
    }
  }

  function postSnowState() {
    if (!snowWorker) return;
    snowWorker.postMessage({ type: 'state', running: !document.hidden, reduced: prefersReducedMotion() });
  }

  function renderAmbientSnowFrame(tSec) {
    if (!snowCtx || !snowCanvasEl) return;
    snowCtx.clearRect(0, 0, snowWidth, snowHeight);
    for (var i = 0; i < snowFlakes.length; i++) {
      drawAmbientSnowFlake(snowCtx, snowFlakes[i], tSec);
    }
  }

  function stepAmbientSnow(now) {
    snowRafId = null;
    if (!snowCtx || !snowCanvasEl || !snowCanvasEl.isConnected) return;
    if (document.hidden || prefersReducedMotion()) {
      snowLastTs = 0;
      if (prefersReducedMotion()) {
        renderAmbientSnowFrame(0);
      }
      return;
    }

    var dt = snowLastTs ? Math.min(0.05, (now - snowLastTs) / 1000) : 0.016;
    snowLastTs = now;
    var tSec = now / 1000;
    var breeze = Math.sin(tSec * 0.28) * 6; // subtle shared horizontal winter breeze

    for (var i = 0; i < snowFlakes.length; i++) {
      var f = snowFlakes[i];
      f.y += f.speedY * dt;
      f.x += breeze * dt;
      f.rot += f.rotSpeed * dt;

      var margin = f.size * 2 + 16;
      if (f.y > snowHeight + margin) {
        f.y = -margin;
        f.x = Math.random() * snowWidth;
      }
      if (f.x < -40) {
        f.x = snowWidth + 32;
      } else if (f.x > snowWidth + 40) {
        f.x = -32;
      }
    }

    renderAmbientSnowFrame(tSec);
    snowRafId = global.requestAnimationFrame(stepAmbientSnow);
  }

  function startAmbientSnow() {
    if (snowWorker) {
      postSnowState();
      return;
    }
    if (!snowCanvasEl || !snowCtx) return;
    if (prefersReducedMotion()) {
      if (snowRafId !== null) {
        global.cancelAnimationFrame(snowRafId);
        snowRafId = null;
      }
      renderAmbientSnowFrame(0);
      return;
    }
    if (document.hidden) return;
    if (snowRafId === null) {
      snowLastTs = 0;
      renderAmbientSnowFrame(0);
      snowRafId = global.requestAnimationFrame(stepAmbientSnow);
    }
  }

  function resizeSnowCanvas() {
    if (!snowCanvasEl) return;
    // The large viewport stays stable as the phone's browser toolbar moves.
    var w = snowCanvasEl.clientWidth || global.innerWidth;
    var h = snowCanvasEl.clientHeight || global.innerHeight;
    var targetCount = w < 560 ? 45 : 56;
    var dpr = 1; // snow is soft and thin; 1x cuts per-frame pixel work ~4x on phones
    if (snowWorker) {
      if (w === snowWidth && h === snowHeight) return;
      snowWidth = w;
      snowHeight = h;
      snowWorker.postMessage({ type: 'resize', w: w, h: h, dpr: dpr, count: targetCount });
      return;
    }
    var width = Math.max(1, Math.floor(w * dpr));
    var height = Math.max(1, Math.floor(h * dpr));
    if (w === snowWidth && h === snowHeight && snowFlakes.length === targetCount &&
        snowCanvasEl.width === width && snowCanvasEl.height === height) return;
    snowCanvasEl.width = width;
    snowCanvasEl.height = height;
    if (snowCtx) {
      snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    populateSnowFlakes(w, h, targetCount);
    snowWidth = w;
    snowHeight = h;
    if (prefersReducedMotion()) {
      renderAmbientSnowFrame(0);
    }
  }

  function handleWindowResize() {
    if (snowResizeRafId !== null) return;
    snowResizeRafId = global.requestAnimationFrame(function () {
      snowResizeRafId = null;
      resizeSnowCanvas();
    });
  }

  function syncMotionPreferences() {
    if (prefersReducedMotion()) pencil.hide();
    startBoilLoop();
    resizeSnowCanvas();
    startAmbientSnow();
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      if (snowRafId !== null) {
        global.cancelAnimationFrame(snowRafId);
        snowRafId = null;
      }
      snowLastTs = 0;
      postSnowState();
      global.clearInterval(boilIntervalId);
      boilIntervalId = null;
    } else {
      startAmbientSnow();
      startBoilLoop();
    }
  }

  function startBoilLoop() {
    if (prefersReducedMotion()) {
      global.clearInterval(boilIntervalId);
      boilIntervalId = null;
      document.documentElement.removeAttribute('data-boil');
      return;
    }
    if (boilIntervalId !== null || document.hidden) return;
    injectBoilFilters(document.body);
    document.documentElement.setAttribute('data-boil', String(boilFrame));
    boilIntervalId = global.setInterval(function () {
      // Hold the boil still while the pencil is drawing: each boil step restyles
      // the whole page and re-runs every SVG displacement filter, which collided
      // with the pencil's per-frame work and caused visible hitches.
      if (boilPauseCount > 0) return;
      boilFrame = (boilFrame + 1) % 3;
      document.documentElement.setAttribute('data-boil', String(boilFrame));
    }, 180);
  }

  function pauseBoil() {
    boilPauseCount += 1;
    if (boilResumeTimer !== null) {
      global.clearTimeout(boilResumeTimer);
      boilResumeTimer = null;
    }
  }

  // Resume after a short grace period so a following screen change settles first.
  function resumeBoil(delayMs) {
    if (boilResumeTimer !== null) global.clearTimeout(boilResumeTimer);
    boilResumeTimer = global.setTimeout(function () {
      boilResumeTimer = null;
      boilPauseCount = 0;
    }, delayMs == null ? 450 : delayMs);
  }

  function init(rootEl) {
    if (initialized && overlayEl && document.body && document.body.contains(overlayEl)) {
      return;
    }
    var mountTarget = (rootEl && rootEl.appendChild) ? rootEl : document.body;
    if (!mountTarget) return;

    injectStyles();
    startBoilLoop();

    // Remove stale overlay if re-initializing
    var existingOverlay = document.getElementById('story-anim-overlay');
    if (existingOverlay && existingOverlay.parentNode) {
      existingOverlay.parentNode.removeChild(existingOverlay);
    }
    var existingBloom = document.getElementById('story-bloom-layer');
    if (existingBloom && existingBloom.parentNode) {
      existingBloom.parentNode.removeChild(existingBloom);
    }
    var existingSnow = document.getElementById('ambient-snow-layer');
    if (existingSnow && existingSnow.parentNode) {
      existingSnow.parentNode.removeChild(existingSnow);
    }

    snowCanvasEl = document.createElement('canvas');
    snowCanvasEl.id = 'ambient-snow-layer';
    snowCanvasEl.setAttribute('aria-hidden', 'true');
    if (snowWorker) {
      snowWorker.terminate();
      snowWorker = null;
    }
    snowWidth = 0;
    snowHeight = 0;
    snowCtx = null;
    if (!tryStartSnowWorker(snowCanvasEl)) {
      snowCtx = snowCanvasEl.getContext('2d');
    }

    overlayEl = document.createElement('div');
    overlayEl.id = 'story-anim-overlay';
    overlayEl.setAttribute('aria-hidden', 'true');

    inkSvgEl = document.createElementNS(SVG_NS, 'svg');
    inkSvgEl.setAttribute('id', 'pencil-ink-layer');
    inkSvgEl.setAttribute('aria-hidden', 'true');
    overlayEl.appendChild(inkSvgEl);

    pencilEl = document.createElement('div');
    pencilEl.id = 'hero-pencil';
    pencilEl.setAttribute('aria-hidden', 'true');
    pencilEl.innerHTML = buildHeroPencilSVG();
    overlayEl.appendChild(pencilEl);

    bloomCanvasEl = document.createElement('canvas');
    bloomCanvasEl.id = 'story-bloom-layer';
    bloomCanvasEl.setAttribute('aria-hidden', 'true');

    var bodyTarget = document.body || mountTarget;
    bodyTarget.appendChild(snowCanvasEl);
    bodyTarget.appendChild(overlayEl);
    bodyTarget.appendChild(bloomCanvasEl);

    resizeSnowCanvas();
    startAmbientSnow();
    if (!initialized) {
      global.addEventListener('resize', handleWindowResize, { passive: true });
      document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true });
      reducedMotion.addEventListener('change', syncMotionPreferences);
    }

    // Initialize pencil resting gracefully off upper-right
    pencilState.x = (global.innerWidth || 1280) * 0.72;
    pencilState.y = (global.innerHeight || 800) * 0.25;
    pencilState.angle = 0;
    pencilState.opacity = 0;
    pencilState.scale = getViewportScale();
    applyPencilTransform();

    initialized = true;
  }

  function ensureInitialized() {
    if (!initialized || !pencilEl || !inkSvgEl) {
      init(document.body);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. HAND-DRAWN HERO GIFT BOX SVG ("closed" | "shaking" | "open")
  // ---------------------------------------------------------------------------
  function renderGiftBoxSVG(state) {
    var mode = (state === 'shaking' || state === 'open') ? state : 'closed';

    // Reusable sketchy snowflakes & stars around the box
    var ambientFlakes =
      '  <g stroke="' + PALETTE.inkSoft + '" stroke-linecap="round" fill="none">' +
      // Top-left 6-point snowflake
      '    <g transform="translate(36 58)" stroke-width="1.5">' +
      '      <path d="M0 -11 L0 11 M-9.5 -5.5 L9.5 5.5 M-9.5 5.5 L9.5 -5.5" />' +
      '      <path d="M-2.5 -7.5 L0 -5.5 L2.5 -7.5 M-2.5 7.5 L0 5.5 L2.5 7.5" />' +
      '    </g>' +
      // Top-right 4-point star
      '    <path d="M222 46 Q223 55 231 56 Q223 57 222 66 Q221 57 213 56 Q221 55 222 46 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.5" />' +
      // Lower-left tiny star
      '    <path d="M32 164 Q33 170 39 171 Q33 172 32 178 Q31 172 25 171 Q31 170 32 164 Z" fill="' + PALETTE.frostLight + '" stroke="' + PALETTE.inkSoft + '" stroke-width="1.3" />' +
      // Lower-right tiny snowflake
      '    <g transform="translate(226 156)" stroke-width="1.4">' +
      '      <path d="M0 -8 L0 8 M-7 -4 L7 4 M-7 4 L7 -4" />' +
      '    </g>' +
      // Floating pencil snow dots
      '    <circle cx="58" cy="36" r="2" fill="' + PALETTE.inkSoft + '" stroke="none" opacity="0.65" />' +
      '    <circle cx="204" cy="88" r="1.8" fill="' + PALETTE.inkMid + '" stroke="none" opacity="0.6" />' +
      '    <circle cx="48" cy="118" r="1.7" fill="' + PALETTE.inkSoft + '" stroke="none" opacity="0.55" />' +
      '    <circle cx="215" cy="198" r="2.1" fill="' + PALETTE.inkSoft + '" stroke="none" opacity="0.5" />' +
      '  </g>';

    // Grounding sketchy shadow under box
    var groundShadow =
      '  <g stroke="' + PALETTE.inkSoft + '" stroke-linecap="round" opacity="0.45">' +
      '    <ellipse cx="130" cy="228" rx="74" ry="10" fill="' + PALETTE.frost + '" stroke="none" />' +
      '    <path d="M68 228 Q104 233 134 232 Q166 233 194 227" stroke-width="1.4" fill="none" />' +
      '    <path d="M84 233 Q128 237 176 232" stroke-width="1.1" fill="none" />' +
      '  </g>';

    // Sketchy box body (used across all 3 states, transformed slightly on shaking)
    var boxBody =
      '    <g class="gift-box-body">' +
      // Main ivory paper box body with soft frost side shade
      '      <path d="M66 118 L194 117 L191 218 C191 222 187 224 182 224 L78 224 C73 224 69 221 69 217 Z" fill="' + PALETTE.paperBright + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.6" />' +
      // Double hand-drawn contour whisper
      '      <path d="M68 121 L192 120 L189 216 C189 220 185 222 180 222 L80 222 C75 222 71 219 71 216 Z" fill="none" stroke="' + PALETTE.inkSoft + '" stroke-width="1.1" opacity="0.6" />' +
      // Right-side colored pencil diagonal shading
      '      <path d="M162 120 L192 120 L190 218 L162 221 Z" fill="' + PALETTE.frostLight + '" opacity="0.72" stroke="none" />' +
      '      <g stroke="' + PALETTE.inkSoft + '" stroke-width="1.15" opacity="0.55">' +
      '        <path d="M170 130 L189 124 M168 141 L190 134 M168 152 L190 145 M168 163 L190 156 M168 174 L190 167 M168 185 L189 178 M168 196 L189 189 M168 207 L188 200 M170 217 L187 211" />' +
      '      </g>' +
      // Subtle under-lid drop shadow hatch
      '      <path d="M68 122 L192 121 M71 126 L188 125 M75 130 L184 129" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" opacity="0.45" />' +
      // Vertical cobalt gingham / cross-hatched ribbon down center
      '      <path d="M116 118 L144 118 L143 223 L117 223 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.1" />' +
      '      <g stroke="' + PALETTE.inkMid + '" stroke-width="1.15" opacity="0.75">' +
      '        <path d="M123 119 L123 222 M130 119 L130 222 M137 119 L137 222" />' +
      '        <path d="M117 132 L143 132 M117 146 L143 146 M117 160 L143 160 M117 174 L143 174 M117 188 L143 188 M117 202 L143 202 M117 215 L143 215" />' +
      '      </g>' +
      // Subtle left-side sketchbook highlight lines
      '      <path d="M77 142 L77 196 M83 150 L83 172" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" opacity="0.4" />' +
      // Cute tiny stitched snowflake emblem on front panel
      '      <g transform="translate(94 176)" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" opacity="0.65">' +
      '        <path d="M0 -6 L0 6 M-5.2 -3 L5.2 3 M-5.2 3 L5.2 -3" />' +
      '      </g>' +
      '    </g>';

    // Sketchy overhanging lid + big puffy storybook bow
    var boxLidAndBow =
      '    <g class="gift-box-lid">' +
      // Lid body
      '      <path d="M56 92 C56 88 59 85 64 85 L196 84 C201 84 204 87 204 91 L202 117 C202 120 199 122 195 122 L64 123 C60 123 57 120 57 117 Z" fill="' + PALETTE.paperBright + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.6" />' +
      '      <path d="M59 90 L201 89 M60 119 L200 118" stroke="' + PALETTE.inkSoft + '" stroke-width="1.1" opacity="0.6" />' +
      // Lid right-side pencil shading
      '      <path d="M170 86 L202 86 L200 119 L170 120 Z" fill="' + PALETTE.frostLight + '" opacity="0.7" stroke="none" />' +
      '      <path d="M176 92 L198 88 M175 101 L199 97 M175 110 L199 106 M176 118 L197 115" stroke="' + PALETTE.inkSoft + '" stroke-width="1.1" opacity="0.55" />' +
      // Ribbon band across lid
      '      <path d="M114 85 L146 85 L145 122 L115 122 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.1" />' +
      '      <path d="M122 86 L122 121 M130 86 L130 121 M138 86 L138 121 M116 96 L144 96 M116 108 L144 108" stroke="' + PALETTE.inkMid + '" stroke-width="1.15" opacity="0.75" />' +
      // Fluttering ribbon tails beneath bow
      '      <path d="M119 85 C106 94 94 104 86 112 L94 114 L98 121 C106 111 116 101 124 92" fill="' + PALETTE.frostLight + '" stroke="' + PALETTE.inkDark + '" stroke-width="2" />' +
      '      <path d="M141 85 C154 94 166 103 175 111 L167 113 L163 120 C155 110 145 101 137 92" fill="' + PALETTE.frostLight + '" stroke="' + PALETTE.inkDark + '" stroke-width="2" />' +
      // Big puffy left bow loop
      '      <path d="M125 82 C102 68 72 56 72 74 C72 88 97 92 122 86 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.4" />' +
      '      <path d="M117 81 C100 72 82 67 81 75 C81 82 98 85 116 83" fill="none" stroke="' + PALETTE.inkMid + '" stroke-width="1.4" />' +
      '      <path d="M88 70 L95 82 M98 72 L104 83 M108 75 L113 83" stroke="' + PALETTE.inkSoft + '" stroke-width="1.05" opacity="0.65" />' +
      // Big puffy right bow loop
      '      <path d="M135 82 C158 68 188 56 188 74 C188 88 163 92 138 86 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.4" />' +
      '      <path d="M143 81 C160 72 178 67 179 75 C179 82 162 85 144 83" fill="none" stroke="' + PALETTE.inkMid + '" stroke-width="1.4" />' +
      '      <path d="M172 70 L165 82 M162 72 L156 83 M152 75 L147 83" stroke="' + PALETTE.inkSoft + '" stroke-width="1.05" opacity="0.65" />' +
      // Upper back ribbon curl loops for extra storybook puffiness
      '      <path d="M124 79 C112 52 90 48 93 63 C95 70 110 75 123 80" fill="' + PALETTE.paperBright + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.1" />' +
      '      <path d="M136 79 C148 52 170 48 167 63 C165 70 150 75 137 80" fill="' + PALETTE.paperBright + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.1" />' +
      // Center bow knot
      '      <path d="M121 78 C121 72 139 72 139 78 L138 88 C138 92 122 92 122 88 Z" fill="' + PALETTE.inkMid + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.2" />' +
      '      <path d="M125 79 Q130 76 135 79 M125 85 Q130 87 135 85" stroke="' + PALETTE.frost + '" stroke-width="1.2" opacity="0.85" />' +
      '    </g>';

    if (mode === 'closed') {
      return (
        '<svg class="story-gift-svg story-gift-closed" viewBox="0 0 260 260" fill="none" aria-hidden="true">' +
        '  <g stroke-linecap="round" stroke-linejoin="round">' +
        ambientFlakes +
        groundShadow +
        boxBody +
        boxLidAndBow +
        // Delicate sparkle right above the bow
        '    <path d="M130 22 Q131.5 32 141 33.5 Q131.5 35 130 45 Q128.5 35 119 33.5 Q128.5 32 130 22 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.6" />' +
        '  </g>' +
        '</svg>'
      );
    }

    if (mode === 'shaking') {
      var motionArcs =
        '  <g stroke="' + PALETTE.inkMid + '" stroke-linecap="round" fill="none">' +
        // Left playful double motion-arc lines
        '    <path d="M40 94 C28 116 26 144 36 168" stroke-width="2.3" />' +
        '    <path d="M26 106 C18 124 17 142 24 158" stroke-width="1.6" opacity="0.7" />' +
        '    <path d="M52 72 L40 62 M44 82 L30 77" stroke-width="1.8" />' +
        // Right playful double motion-arc lines
        '    <path d="M220 92 C232 114 234 142 224 166" stroke-width="2.3" />' +
        '    <path d="M234 104 C242 122 243 140 236 156" stroke-width="1.6" opacity="0.7" />' +
        '    <path d="M208 70 L220 60 M216 80 L230 75" stroke-width="1.8" />' +
        // Joyful exclamation sparks above lid
        '    <path d="M108 42 L100 28 M130 34 L130 18 M152 42 L160 28" stroke="' + PALETTE.inkDark + '" stroke-width="2.1" />' +
        '  </g>';

      return (
        '<svg class="story-gift-svg story-gift-shaking" viewBox="0 0 260 260" fill="none" aria-hidden="true">' +
        '  <g stroke-linecap="round" stroke-linejoin="round">' +
        ambientFlakes +
        groundShadow +
        motionArcs +
        '    <g transform="translate(130 165) rotate(-5) translate(-130 -169)">' +
        boxBody +
        '      <g transform="translate(130 104) rotate(4) translate(-130 -106)">' +
        boxLidAndBow +
        '      </g>' +
        '    </g>' +
        '  </g>' +
        '</svg>'
      );
    }

    // State: "open" — lid lifted joyfully + swirling storybook stardust & snowflakes emerging!
    var openInnerGlow =
      '  <g>' +
      // Dark cobalt interior rim of the open box
      '    <path d="M68 118 L192 117 L186 105 L74 106 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="2.2" />' +
      '    <path d="M74 112 L186 111" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" opacity="0.65" />' +
      // Radiating storybook rays & magical swirling trails emerging upward
      '    <path d="M112 114 C96 86 78 66 56 54" stroke="' + PALETTE.inkMid + '" stroke-width="1.8" stroke-dasharray="5 5" fill="none" />' +
      '    <path d="M126 112 C118 82 116 54 122 24" stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none" />' +
      '    <path d="M138 112 C148 84 162 64 176 46" stroke="' + PALETTE.inkSoft + '" stroke-width="1.7" stroke-dasharray="4 5" fill="none" />' +
      // Swirling ribbon gust
      '    <path d="M98 110 C76 94 74 72 92 64 C104 59 112 72 102 79 C95 84 89 76 94 71" stroke="' + PALETTE.inkMid + '" stroke-width="1.8" fill="none" />' +
      '    <path d="M150 108 C166 92 184 96 184 108" stroke="' + PALETTE.inkSoft + '" stroke-width="1.6" fill="none" />' +
      // Emerging 4-point storybook stars
      '    <path d="M120 14 Q122 26 134 28 Q122 30 120 42 Q118 30 106 28 Q118 26 120 14 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.8" />' +
      '    <path d="M76 34 Q77.5 42 85 43.5 Q77.5 45 76 53 Q74.5 45 67 43.5 Q74.5 42 76 34 Z" fill="' + PALETTE.paperBright + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.6" />' +
      '    <path d="M148 52 Q149 58 155 59 Q149 60 148 66 Q147 60 141 59 Q147 58 148 52 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkDark + '" stroke-width="1.5" />' +
      // Emerging sketched snowflake
      '    <g transform="translate(96 42)" stroke="' + PALETTE.inkDark + '" stroke-width="1.6">' +
      '      <path d="M0 -10 L0 10 M-8.6 -5 L8.6 5 M-8.6 5 L8.6 -5" />' +
      '      <path d="M-2.5 -7 L0 -5 L2.5 -7 M-2.5 7 L0 5 L2.5 7" />' +
      '    </g>' +
      // Stardust pencil dots
      '    <circle cx="105" cy="86" r="2.4" fill="' + PALETTE.inkDark + '" />' +
      '    <circle cx="136" cy="74" r="2.1" fill="' + PALETTE.inkMid + '" />' +
      '    <circle cx="84" cy="78" r="1.9" fill="' + PALETTE.inkSoft + '" />' +
      '    <circle cx="154" cy="34" r="2.2" fill="' + PALETTE.inkSoft + '" />' +
      '    <circle cx="62" cy="70" r="2.0" fill="' + PALETTE.inkMid + '" />' +
      '  </g>';

    return (
      '<svg class="story-gift-svg story-gift-open" viewBox="0 0 260 260" fill="none" aria-hidden="true">' +
      '  <g stroke-linecap="round" stroke-linejoin="round">' +
      ambientFlakes +
      groundShadow +
      openInnerGlow +
      boxBody +
      // Joyfully popped & tilted lid floating off upper-right
      '    <g transform="translate(40 -38) rotate(24 130 104)">' +
      boxLidAndBow +
      '    </g>' +
      '  </g>' +
      '</svg>'
    );
  }

  // ---------------------------------------------------------------------------
  // 4. ALL 16 HAND-DRAWN COBALT STORYBOOK ICONS (viewBox="0 0 64 64")
  // ---------------------------------------------------------------------------
  var ICONS = {
    snowflake:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M32 8 L32 56 M11.2 20 L52.8 44 M11.2 44 L52.8 20" />' +
      '  <path d="M27 14 L32 19 L37 14 M27 50 L32 45 L37 50" />' +
      '  <path d="M16 17 L21 25.5 L13.5 27.5 M48 47 L43 38.5 L50.5 36.5" />' +
      '  <path d="M13.5 36.5 L21 38.5 L16 47 M50.5 27.5 L43 25.5 L48 17" />' +
      '  <polygon points="32,25 38,28.5 38,35.5 32,39 26,35.5 26,28.5" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.6" />' +
      '  <circle cx="32" cy="8" r="1.8" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '  <circle cx="32" cy="56" r="1.8" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '</g>',

    star:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M32 9 L38.5 23.5 L54 25 L42.2 35.5 L45.6 51 L32 43 L18.4 51 L21.8 35.5 L10 25 L25.5 23.5 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M32 13 L37 24.5 L49.5 25.8 L40 34.4 L42.7 46.8 L32 40.4" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" />' +
      '  <path d="M26 31 L36 28 M24 37 L38 33" stroke="' + PALETTE.inkSoft + '" stroke-width="1.1" opacity="0.65" />' +
      '  <path d="M51 12 L51 18 M48 15 L54 15" stroke="' + PALETTE.inkMid + '" stroke-width="1.5" />' +
      '  <circle cx="14" cy="46" r="1.7" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '</g>',

    candle:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M32 9 C36.5 15 37.5 20.5 32 24.5 C26.5 20.5 27.5 15 32 9 Z" fill="' + PALETTE.frost + '" />' +
      '  <path d="M32 15 C33.5 18 33.5 21 32 23" stroke="' + PALETTE.inkMid + '" stroke-width="1.3" />' +
      '  <path d="M22 14 L18 11 M42 14 L46 11 M32 5 L32 3" stroke="' + PALETTE.inkSoft + '" stroke-width="1.5" />' +
      '  <path d="M23 28 L41 28 L40 50 L24 50 Z" fill="' + PALETTE.paperBright + '" />' +
      '  <path d="M23 28 C25 33 27 33 28.5 29 C30 35 33.5 35 35 30 C37 33 39 32 41 28" fill="' + PALETTE.frostLight + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.6" />' +
      '  <path d="M34 36 L38 35 M34 41 L38 40 M34 46 L38 45" stroke="' + PALETTE.inkSoft + '" stroke-width="1.15" />' +
      '  <path d="M15 50 C18 55 46 55 49 50 Z" fill="' + PALETTE.frost + '" />' +
      '  <path d="M48 48 C53 48 54 53 48 53" stroke-width="1.8" />' +
      '</g>',

    mug:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M24 19 C22 15 26 13 24 9 M32 18 C30 14 34 11 32 7 M40 19 C38 15 42 13 40 9" stroke="' + PALETTE.inkSoft + '" stroke-width="1.6" />' +
      '  <path d="M15 25 L43 25 L41 47 C40.5 51 37 53 32 53 L26 53 C21 53 17.5 51 17 47 Z" fill="' + PALETTE.paperBright + '" />' +
      '  <ellipse cx="29" cy="25" rx="14" ry="3.2" fill="' + PALETTE.frost + '" />' +
      '  <path d="M42.5 29 C51 29 52 42 42 43" stroke-width="2.1" />' +
      '  <path d="M43 32.5 C47.5 32.5 48 39 42.5 39.5" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" />' +
      '  <g transform="translate(29 39)" stroke="' + PALETTE.inkMid + '" stroke-width="1.4">' +
      '    <path d="M0 -5.5 L0 5.5 M-4.8 -2.8 L4.8 2.8 M-4.8 2.8 L4.8 -2.8" />' +
      '  </g>' +
      '  <path d="M13 55 Q29 58 46 55" stroke="' + PALETTE.inkSoft + '" stroke-width="1.6" />' +
      '</g>',

    ribbon:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M28 29 C14 17 7 24 10 34 C12.5 41 22 39 29 33 Z" fill="' + PALETTE.frost + '" />' +
      '  <path d="M36 29 C50 17 57 24 54 34 C51.5 41 42 39 35 33 Z" fill="' + PALETTE.frost + '" />' +
      '  <path d="M15 27 C19 30 23 31 27 31 M49 27 C45 30 41 31 37 31" stroke="' + PALETTE.inkMid + '" stroke-width="1.3" />' +
      '  <path d="M29 34 C24 42 18 48 14 54 L22 52 L24 57 C27 49 30 42 32 36" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M35 34 C40 42 46 48 50 54 L42 52 L40 57 C37 49 34 42 32 36" fill="' + PALETTE.frostLight + '" />' +
      '  <rect x="27" y="25" width="10" height="11" rx="4" fill="' + PALETTE.inkMid + '" />' +
      '  <path d="M29.5 28 L34.5 28 M29.5 32.5 L34.5 32.5" stroke="' + PALETTE.paperBright + '" stroke-width="1.1" />' +
      '</g>',

    pine:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M32 7 L33.5 11.5 L38 12 L34.5 15 L35.5 19 L32 16.5 L28.5 19 L29.5 15 L26 12 L30.5 11.5 Z" fill="' + PALETTE.frost + '" stroke-width="1.5" />' +
      '  <path d="M32 18 L21 31 L27 31 L17 42 L24 42 L14 52 L50 52 L40 42 L47 42 L37 31 L43 31 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M24 31 Q32 34 40 31 M20 42 Q32 45.5 44 42" stroke="' + PALETTE.inkMid + '" stroke-width="1.4" />' +
      '  <path d="M29 52 L29 58 L35 58 L35 52" fill="' + PALETTE.frost + '" />' +
      '  <circle cx="29" cy="36" r="1.5" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '  <circle cx="36" cy="46" r="1.5" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '  <circle cx="25" cy="47" r="1.4" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '</g>',

    moon:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M40 13 C27 14 18 24 19 36 C20 48 31 55 43 52 C33 50 28 41 29 31 C30 22 34 16 40 13 Z" fill="' + PALETTE.frost + '" />' +
      '  <path d="M23 30 L27 29 M22 36 L27 35 M24 42 L29 41" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" />' +
      '  <path d="M44 16 L44 28" stroke="' + PALETTE.inkSoft + '" stroke-width="1.3" stroke-dasharray="2.5 2.5" />' +
      '  <path d="M44 28 Q45 33 50 34 Q45 35 44 40 Q43 35 38 34 Q43 33 44 28 Z" fill="' + PALETTE.paperBright + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.6" />' +
      '  <circle cx="15" cy="18" r="1.7" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '  <circle cx="51" cy="21" r="1.5" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '</g>',

    bell:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <circle cx="32" cy="12" r="3.2" fill="' + PALETTE.frost + '" />' +
      '  <path d="M32 15 C22 16 19 25 18 35 C17 42 13 45 12 47 L52 47 C51 45 47 42 46 35 C45 25 42 16 32 15 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M26 20 C24 26 23 33 22 39" stroke="' + PALETTE.inkSoft + '" stroke-width="1.3" />' +
      '  <path d="M27 47 C27 52 37 52 37 47" fill="' + PALETTE.frost + '" />' +
      '  <circle cx="32" cy="52" r="2.2" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '  <path d="M11 26 C8 30 8 36 11 40 M53 26 C56 30 56 36 53 40" stroke="' + PALETTE.inkSoft + '" stroke-width="1.6" />' +
      '</g>',

    sparkle:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M32 9 Q34.5 29 53 32 Q34.5 35 32 55 Q29.5 35 11 32 Q29.5 29 32 9 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M32 17 L32 47 M19 32 L45 32" stroke="' + PALETTE.inkSoft + '" stroke-width="1.15" opacity="0.65" />' +
      '  <path d="M49 12 Q50 17 55 18 Q50 19 49 24 Q48 19 43 18 Q48 17 49 12 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.5" />' +
      '  <path d="M16 44 Q16.8 48 21 48.8 Q16.8 49.6 16 54 Q15.2 49.6 11 48.8 Q15.2 48 16 44 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.4" />' +
      '  <circle cx="15" cy="17" r="1.8" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '</g>',

    heart:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M32 52 C20 43 11 34 11 24 C11 16.5 17 12 23.5 13 C27.5 13.6 30.5 16.5 32 19.5 C33.5 16.5 36.5 13.6 40.5 13 C47 12 53 16.5 53 24 C53 34 44 43 32 52 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M32 48 C22 40 15 33 15 24.5 C15 19 19 16 23.5 16.5" stroke="' + PALETTE.inkSoft + '" stroke-width="1.25" />' +
      '  <path d="M39 23 L46 21 M38 29 L47 26 M35 35 L44 32" stroke="' + PALETTE.inkSoft + '" stroke-width="1.15" opacity="0.65" />' +
      '  <path d="M51 10 L51 15 M48.5 12.5 L53.5 12.5" stroke="' + PALETTE.inkMid + '" stroke-width="1.5" />' +
      '</g>',

    cookie:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <circle cx="32" cy="17" r="8.5" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M25 24 L14 27 C11 28 11.5 33.5 15 33.5 L23 32 L21 44 L17 52 C15.5 55 20.5 57.5 22.5 54 L28 45 L36 45 L41.5 54 C43.5 57.5 48.5 55 47 52 L43 44 L41 32 L49 33.5 C52.5 33.5 53 28 50 27 L39 24 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <circle cx="29" cy="15.5" r="1.3" fill="' + PALETTE.inkDark + '" stroke="none" />' +
      '  <circle cx="35" cy="15.5" r="1.3" fill="' + PALETTE.inkDark + '" stroke="none" />' +
      '  <path d="M29 19.5 Q32 22.2 35 19.5" stroke="' + PALETTE.inkDark + '" stroke-width="1.5" />' +
      '  <circle cx="32" cy="31" r="1.6" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '  <circle cx="32" cy="38" r="1.6" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '  <path d="M17 29 Q18 31 19.5 30 M44.5 30 Q46 31 47 29" stroke="' + PALETTE.inkSoft + '" stroke-width="1.3" />' +
      '</g>',

    gift:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <rect x="14" y="28" width="36" height="26" rx="3" fill="' + PALETTE.paperBright + '" />' +
      '  <rect x="11" y="21" width="42" height="9" rx="2.5" fill="' + PALETTE.frostLight + '" />' +
      '  <rect x="28" y="21" width="8" height="33" fill="' + PALETTE.frost + '" />' +
      '  <path d="M32 21 C24 12 16 14 19 20 C21 22 27 21.5 32 21 Z" fill="' + PALETTE.frost + '" />' +
      '  <path d="M32 21 C40 12 48 14 45 20 C43 22 37 21.5 32 21 Z" fill="' + PALETTE.frost + '" />' +
      '  <path d="M40 35 L46 33 M40 41 L46 39 M40 47 L46 45" stroke="' + PALETTE.inkSoft + '" stroke-width="1.15" />' +
      '  <circle cx="52" cy="13" r="1.6" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '</g>',

    window:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M16 52 L16 26 C16 15 23 10 32 10 C41 10 48 15 48 26 L48 52 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M32 10 L32 52 M16 32 L48 32" stroke-width="1.9" />' +
      '  <path d="M12 52 L52 52 L50 56 L14 56 Z" fill="' + PALETTE.frost + '" />' +
      // Tiny snowfall dots & star outside the frosted window
      '  <path d="M24 19 L24 25 M21 22 L27 22" stroke="' + PALETTE.inkMid + '" stroke-width="1.4" />' +
      '  <circle cx="40" cy="21" r="1.5" fill="' + PALETTE.inkMid + '" stroke="none" />' +
      '  <circle cx="23" cy="41" r="1.5" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '  <circle cx="41" cy="43" r="1.7" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '  <path d="M36 37 L44 37" stroke="' + PALETTE.inkSoft + '" stroke-width="1.2" opacity="0.6" />' +
      '</g>',

    music:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M25 46 L25 18 L48 13 L48 41" />' +
      '  <path d="M25 25 L48 20" stroke="' + PALETTE.inkMid + '" stroke-width="1.8" />' +
      '  <ellipse cx="20" cy="47" rx="6" ry="4.5" transform="rotate(-18 20 47)" fill="' + PALETTE.frost + '" />' +
      '  <ellipse cx="43" cy="42" rx="6" ry="4.5" transform="rotate(-18 43 42)" fill="' + PALETTE.frost + '" />' +
      '  <path d="M13 21 Q14 25 18 25.5 Q14 26 13 30 Q12 26 8 25.5 Q12 25 13 21 Z" fill="' + PALETTE.frostLight + '" stroke="' + PALETTE.inkSoft + '" stroke-width="1.3" />' +
      '  <circle cx="53" cy="26" r="1.6" fill="' + PALETTE.inkSoft + '" stroke="none" />' +
      '</g>',

    key:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <circle cx="22" cy="23" r="10.5" fill="' + PALETTE.frostLight + '" />' +
      '  <circle cx="22" cy="23" r="4.5" fill="' + PALETTE.paperBright + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.6" />' +
      '  <path d="M22 10 L22 12.5 M11 23 L13 23" stroke="' + PALETTE.inkSoft + '" stroke-width="1.5" />' +
      '  <path d="M29.5 30.5 L51 52" stroke-width="2.4" />' +
      '  <path d="M43 44 L49 38 M47.5 48.5 L53 43" stroke-width="2.2" />' +
      '  <path d="M35 36 L38 33" stroke="' + PALETTE.inkMid + '" stroke-width="1.6" />' +
      '  <path d="M46 16 L46 22 M43 19 L49 19" stroke="' + PALETTE.inkSoft + '" stroke-width="1.5" />' +
      '</g>',

    feather:
      '<g stroke="' + PALETTE.inkDark + '" stroke-width="2" fill="none">' +
      '  <path d="M15 53 C21 43 32 28 50 12" stroke-width="1.9" />' +
      '  <path d="M20 45 C17 33 25 18 50 12 C48 31 37 43 22 46 Z" fill="' + PALETTE.frostLight + '" />' +
      '  <path d="M25 32 L32 30 M29 25 L37 23 M35 19 L42 18 M28 41 L35 38" stroke="' + PALETTE.inkSoft + '" stroke-width="1.25" />' +
      '  <path d="M42 29 L46 27" stroke="' + PALETTE.paperBright + '" stroke-width="2.2" />' +
      '  <path d="M17 19 Q18 23 22 23.5 Q18 24 17 28 Q16 24 12 23.5 Q16 23 17 19 Z" fill="' + PALETTE.frost + '" stroke="' + PALETTE.inkMid + '" stroke-width="1.3" />' +
      '</g>'
  };

  function renderIconSVG(iconId) {
    var key = (typeof iconId === 'string' && Object.prototype.hasOwnProperty.call(ICONS, iconId))
      ? iconId
      : 'sparkle';
    return (
      '<svg class="story-icon-svg" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      ICONS[key] +
      '</svg>'
    );
  }

  // ---------------------------------------------------------------------------
  // 5. PENCIL CONTROLLER & LIVE INK LAYER
  // ---------------------------------------------------------------------------
  function setPencilHovering(on) {
    var art = pencilEl && pencilEl.firstElementChild;
    if (art) art.classList.toggle('is-hovering', !!on);
  }

  function cancelPencilLoops() {
    pencilToken += 1;
    setPencilHovering(false);
    while (activeRafIds.length) {
      global.cancelAnimationFrame(activeRafIds.pop());
    }
    while (activeTimeouts.length) {
      global.clearTimeout(activeTimeouts.pop());
    }
    pendingPencilMotions.forEach(function (finish) { finish(false); });
    return pencilToken;
  }

  function scheduleTimeout(fn, delay) {
    var id = global.setTimeout(function () {
      var idx = activeTimeouts.indexOf(id);
      if (idx !== -1) activeTimeouts.splice(idx, 1);
      fn();
    }, delay);
    activeTimeouts.push(id);
    return id;
  }

  function scheduleRaf(fn) {
    var id = global.requestAnimationFrame(function (ts) {
      var idx = activeRafIds.indexOf(id);
      if (idx !== -1) activeRafIds.splice(idx, 1);
      fn(ts);
    });
    activeRafIds.push(id);
    return id;
  }

  function applyPencilTransform() {
    if (!pencilEl) return;
    var tx = pencilState.x - PENCIL_TIP_X;
    var ty = pencilState.y - PENCIL_TIP_Y;
    pencilEl.style.transform =
      'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) ' +
      'rotate(' + pencilState.angle.toFixed(2) + 'deg) ' +
      'scale(' + pencilState.scale.toFixed(3) + ')';
    pencilEl.style.opacity = String(clamp(pencilState.opacity, 0, 1));
  }

  function getSafeRect(targetEl) {
    var vw = global.innerWidth || 1280;
    var vh = global.innerHeight || 800;
    if (targetEl && typeof targetEl.getBoundingClientRect === 'function') {
      var r = targetEl.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        return r;
      }
    }
    return {
      left: vw * 0.35,
      top: vh * 0.35,
      right: vw * 0.65,
      bottom: vh * 0.65,
      width: vw * 0.30,
      height: vh * 0.30
    };
  }

  function createInkPath(d, opts) {
    ensureInitialized();
    if (!inkSvgEl) return null;
    var path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', (opts && opts.stroke) || PALETTE.inkDark);
    path.setAttribute('stroke-width', String((opts && opts.strokeWidth) || 2.6));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    if (opts && opts.opacity != null) {
      path.setAttribute('opacity', String(opts.opacity));
    }
    if (!opts || opts.boil !== false) {
      path.setAttribute('class', 'boil-line');
    }
    inkSvgEl.appendChild(path);
    return path;
  }

  function fadeAndRemovePath(path, delayMs, fadeMs) {
    if (!path) return;
    setTimeout(function () {
      if (!path.parentNode) return;
      path.style.transition = 'opacity ' + (fadeMs || 550) + 'ms ease-out';
      path.style.opacity = '0';
      setTimeout(function () {
        if (path.parentNode) {
          path.parentNode.removeChild(path);
        }
      }, (fadeMs || 550) + 40);
    }, delayMs || 0);
  }

  function swoopPencilTo(targetX, targetY, targetAngle, durationMs, token, targetOpacity) {
    return new Promise(function (resolve) {
      ensureInitialized();
      if (token !== pencilToken) return resolve(false);
      function finish(completed) {
        pendingPencilMotions.delete(finish);
        resolve(completed);
      }
      pendingPencilMotions.add(finish);

      var startX = pencilState.x;
      var startY = pencilState.y;
      var startAngle = pencilState.angle;
      var startOpacity = pencilState.opacity;
      var endOpacity = targetOpacity != null ? targetOpacity : 1;
      var baseScale = getViewportScale();

      // If previously invisible, start softly nearby so it glides in gracefully
      if (startOpacity < 0.05) {
        startX = targetX + 44;
        startY = targetY - 38;
        startAngle = targetAngle + 14;
      }

      var startTs = performance.now();
      var dur = Math.max(40, durationMs || 200);

      function step(now) {
        if (token !== pencilToken) return finish(false);
        var p = clamp((now - startTs) / dur, 0, 1);
        var e = easeOutCubic(p);
        var liftArc = Math.sin(p * Math.PI) * 14;
        pencilState.x = lerp(startX, targetX, e);
        pencilState.y = lerp(startY, targetY, e) - liftArc;
        pencilState.angle = lerp(startAngle, targetAngle, e);
        pencilState.opacity = lerp(startOpacity, endOpacity, Math.min(1, p * 2.2));
        pencilState.scale = baseScale * (1 + Math.sin(p * Math.PI) * 0.04);
        applyPencilTransform();

        if (p < 1) {
          scheduleRaf(step);
        } else {
          pencilState.scale = baseScale;
          applyPencilTransform();
          finish(true);
        }
      }
      scheduleRaf(step);
    });
  }

  function traceInkPathWithPencil(pathEl, durationMs, token, wobbleAmp) {
    return new Promise(function (resolve) {
      if (!pathEl || token !== pencilToken) return resolve(false);
      var totalLen = 0;
      try {
        totalLen = pathEl.getTotalLength();
      } catch (_) {
        totalLen = 0;
      }
      if (!totalLen || totalLen < 1) {
        return resolve(true);
      }
      function finish(completed) {
        pendingPencilMotions.delete(finish);
        resolve(completed);
      }
      pendingPencilMotions.add(finish);

      pathEl.style.strokeDasharray = String(totalLen);
      pathEl.style.strokeDashoffset = String(totalLen);

      // Sample the path once up front; querying SVG geometry every frame was
      // one of the heaviest parts of each drawing frame on phones.
      var SAMPLES = 24;
      var samples = [];
      try {
        for (var si = 0; si <= SAMPLES; si++) {
          var sp = pathEl.getPointAtLength((totalLen * si) / SAMPLES);
          samples.push(sp.x, sp.y);
        }
      } catch (_) {
        samples = null;
      }
      function pointAt(dist) {
        var f = clamp(dist / totalLen, 0, 1) * SAMPLES;
        var i0 = Math.min(SAMPLES - 1, Math.floor(f));
        var t = f - i0;
        return {
          x: samples[i0 * 2] + (samples[i0 * 2 + 2] - samples[i0 * 2]) * t,
          y: samples[i0 * 2 + 1] + (samples[i0 * 2 + 3] - samples[i0 * 2 + 1]) * t
        };
      }

      var startTs = performance.now();
      var dur = Math.max(60, durationMs || 320);
      var baseScale = getViewportScale();
      var amp = wobbleAmp != null ? wobbleAmp : 5.5;

      function step(now) {
        if (token !== pencilToken) return finish(false);
        var p = clamp((now - startTs) / dur, 0, 1);
        var e = easeInOutCubic(p);
        var dist = e * totalLen;
        pathEl.style.strokeDashoffset = String(Math.max(0, totalLen - dist));

        try {
          var pt = samples ? pointAt(dist) : pathEl.getPointAtLength(dist);
          pencilState.x = pt.x;
          pencilState.y = pt.y;
          pencilState.angle = -4 + Math.sin(p * Math.PI * 5) * amp;
          pencilState.opacity = 1;
          pencilState.scale = baseScale;
          applyPencilTransform();
        } catch (_) {}

        if (p < 1) {
          scheduleRaf(step);
        } else {
          pathEl.style.strokeDashoffset = '0';
          finish(true);
        }
      }
      scheduleRaf(step);
    });
  }

  // Generate an authentic imperfect hand-drawn cobalt oval loop around an element
  function buildHandDrawnOvalPath(rect, padX, padY, jitterScale) {
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var rx = rect.width / 2 + (padX != null ? padX : 10);
    var ry = rect.height / 2 + (padY != null ? padY : 9);
    var j = jitterScale != null ? jitterScale : 1;

    var steps = 30;
    var startAngle = -Math.PI * 0.78;
    var sweep = Math.PI * 2.15; // Slightly overlaps past 360 deg like a genuine hand circle!
    var pts = [];

    for (var i = 0; i <= steps; i++) {
      var frac = i / steps;
      var a = startAngle + frac * sweep;
      // Squircle-oval blend so it hugs rectangular cards gracefully
      var ca = Math.cos(a);
      var sa = Math.sin(a);
      var signX = ca < 0 ? -1 : 1;
      var signY = sa < 0 ? -1 : 1;
      var exp = 0.86;
      var bx = signX * Math.pow(Math.abs(ca), exp) * rx;
      var by = signY * Math.pow(Math.abs(sa), exp) * ry;

      // Subtle deterministic hand-drawn organic wobble + slight spiral offset at overlap
      var wobbleX = Math.sin(a * 3.1 + 0.5) * 2.4 * j + (frac > 0.85 ? (frac - 0.85) * 24 : 0);
      var wobbleY = Math.cos(a * 2.7 - 0.4) * 2.2 * j - (frac > 0.85 ? (frac - 0.85) * 18 : 0);

      pts.push({
        x: cx + bx + wobbleX,
        y: cy + by + wobbleY
      });
    }

    var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (var k = 1; k < pts.length - 1; k++) {
      var mx = ((pts[k].x + pts[k + 1].x) / 2).toFixed(1);
      var my = ((pts[k].y + pts[k + 1].y) / 2).toFixed(1);
      d += ' Q ' + pts[k].x.toFixed(1) + ' ' + pts[k].y.toFixed(1) + ' ' + mx + ' ' + my;
    }
    var last = pts[pts.length - 1];
    d += ' L ' + last.x.toFixed(1) + ' ' + last.y.toFixed(1);
    return d;
  }

  // Mini hand-drawn doodle generators (star / swirl / snow flick) for idle & trace
  function buildMiniDoodlePath(x, y, variant) {
    var s = 8 + Math.random() * 5;
    if (variant % 3 === 0) {
      // 4-point storybook sparkle
      return (
        'M ' + x.toFixed(1) + ' ' + (y - s).toFixed(1) +
        ' Q ' + (x + 1.5).toFixed(1) + ' ' + (y - 1.5).toFixed(1) + ' ' + (x + s).toFixed(1) + ' ' + y.toFixed(1) +
        ' Q ' + (x + 1.5).toFixed(1) + ' ' + (y + 1.5).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + s).toFixed(1) +
        ' Q ' + (x - 1.5).toFixed(1) + ' ' + (y + 1.5).toFixed(1) + ' ' + (x - s).toFixed(1) + ' ' + y.toFixed(1) +
        ' Q ' + (x - 1.5).toFixed(1) + ' ' + (y - 1.5).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y - s).toFixed(1)
      );
    }
    if (variant % 3 === 1) {
      // Whimsical cobalt curl swirl
      return (
        'M ' + (x - s).toFixed(1) + ' ' + (y + s * 0.4).toFixed(1) +
        ' C ' + (x - s * 0.2).toFixed(1) + ' ' + (y - s * 1.1).toFixed(1) + ' ' +
        (x + s * 1.1).toFixed(1) + ' ' + (y - s * 0.7).toFixed(1) + ' ' +
        (x + s * 0.6).toFixed(1) + ' ' + (y + s * 0.3).toFixed(1) +
        ' C ' + (x + s * 0.2).toFixed(1) + ' ' + (y + s * 0.9).toFixed(1) + ' ' +
        (x - s * 0.4).toFixed(1) + ' ' + (y + s * 0.2).toFixed(1) + ' ' +
        (x + s * 0.1).toFixed(1) + ' ' + (y - s * 0.1).toFixed(1)
      );
    }
    // Delicate 5-point quick sketch star
    return (
      'M ' + (x - s * 0.8).toFixed(1) + ' ' + (y + s * 0.7).toFixed(1) +
      ' L ' + x.toFixed(1) + ' ' + (y - s).toFixed(1) +
      ' L ' + (x + s * 0.8).toFixed(1) + ' ' + (y + s * 0.7).toFixed(1) +
      ' L ' + (x - s).toFixed(1) + ' ' + (y - s * 0.25).toFixed(1) +
      ' L ' + (x + s).toFixed(1) + ' ' + (y - s * 0.25).toFixed(1) +
      ' Z'
    );
  }

  var pencil = {
    idleAround: function (targetEl) {
      ensureInitialized();
      var token = cancelPencilLoops();
      var baseScale = getViewportScale();

      if (prefersReducedMotion()) {
        var rr = getSafeRect(targetEl);
        pencilState.x = clamp(rr.right - 6, 32, (global.innerWidth || 1280) - 36);
        pencilState.y = clamp(rr.top + 18, 40, (global.innerHeight || 800) - 40);
        pencilState.angle = -4;
        pencilState.opacity = 0.92;
        pencilState.scale = baseScale;
        applyPencilTransform();
        return;
      }

      var hoverStart = performance.now();
      var isSketching = false;
      var doodleIdx = 0;

      function getHomePoint() {
        var r = getSafeRect(targetEl);
        var vw = global.innerWidth || 1280;
        var vh = global.innerHeight || 800;
        return {
          x: clamp(r.right + 14, 48, vw - 44),
          y: clamp(r.top + r.height * 0.24, 68, vh - 68),
          rect: r
        };
      }

      // Hover is a compositor-only CSS animation on the pencil's inner SVG
      // (see .is-hovering), so it costs the main thread nothing between doodles.
      function startHover() {
        var home = getHomePoint();
        pencilState.x = home.x;
        pencilState.y = home.y;
        pencilState.angle = -5;
        pencilState.opacity = 1;
        pencilState.scale = getViewportScale();
        applyPencilTransform();
        setPencilHovering(true);
      }

      var initialHome = getHomePoint();
      swoopPencilTo(initialHome.x, initialHome.y, -4, 340, token, 1).then(function (ok) {
        if (!ok || token !== pencilToken) return;
        hoverStart = performance.now();
        startHover();

        function scheduleNextDoodle() {
          if (token !== pencilToken) return;
          scheduleTimeout(function () {
            if (token !== pencilToken) return;
            if (document.hidden) {
              scheduleNextDoodle();
              return;
            }
            isSketching = true;
            setPencilHovering(false);
            var r = getSafeRect(targetEl);
            var vw = global.innerWidth || 1280;
            var vh = global.innerHeight || 800;
            // Pick a charming spot around upper-right / top-left / mid-right of target
            var spots = [
              { x: r.right + 12, y: r.top + r.height * 0.16 },
              { x: r.left - 14, y: r.top + r.height * 0.22 },
              { x: r.right + 18, y: r.top + r.height * 0.56 },
              { x: r.left + r.width * 0.22, y: r.top - 10 }
            ];
            var spot = spots[doodleIdx % spots.length];
            var dx = clamp(spot.x, 34, vw - 38);
            var dy = clamp(spot.y, 44, vh - 44);
            var d = buildMiniDoodlePath(dx, dy, doodleIdx);
            doodleIdx += 1;

            swoopPencilTo(dx, dy, -2, 220, token, 1).then(function (arrived) {
              if (!arrived || token !== pencilToken) return;
              var path = createInkPath(d, {
                stroke: PALETTE.inkSoft,
                strokeWidth: 1.9,
                opacity: 0.85
              });
              traceInkPathWithPencil(path, 380, token, 6).then(function (done) {
                fadeAndRemovePath(path, 1600, 900);
                if (!done || token !== pencilToken) return;
                var home = getHomePoint();
                swoopPencilTo(home.x, home.y, -5, 320, token, 1).then(function () {
                  if (token !== pencilToken) return;
                  isSketching = false;
                  hoverStart = performance.now();
                  startHover();
                  scheduleNextDoodle();
                });
              });
            });
          }, 2350);
        }

        scheduleNextDoodle();
      });
    },

    circleElement: function (targetEl) {
      ensureInitialized();
      var token = cancelPencilLoops();
      var rect = getSafeRect(targetEl);

      // Build primary cobalt ink loop + light colored-pencil whisper stroke
      var mainD = buildHandDrawnOvalPath(rect, 9, 8, 1.0);
      var echoD = buildHandDrawnOvalPath(rect, 11.5, 10, 1.35);

      if (prefersReducedMotion()) {
        var staticMain = createInkPath(mainD, { stroke: PALETTE.inkDark, strokeWidth: 2.8, opacity: 0.92, boil: false });
        var staticEcho = createInkPath(echoD, { stroke: PALETTE.inkSoft, strokeWidth: 1.3, opacity: 0.55, boil: false });
        safeAudio('playPencilScratch', 240);
        fadeAndRemovePath(staticMain, 1200, 500);
        fadeAndRemovePath(staticEcho, 1200, 500);
        return waitMs(220);
      }

      var mainPath = createInkPath(mainD, { stroke: PALETTE.inkDark, strokeWidth: 2.8, opacity: 0.95 });
      var echoPath = createInkPath(echoD, { stroke: PALETTE.inkSoft, strokeWidth: 1.35, opacity: 0.52 });

      var startPt = { x: rect.left + 12, y: rect.top + 4 };
      try {
        if (mainPath) {
          var p0 = mainPath.getPointAtLength(0);
          startPt = { x: p0.x, y: p0.y };
        }
        if (echoPath) {
          var echoLen = echoPath.getTotalLength();
          echoPath.style.strokeDasharray = String(echoLen);
          echoPath.style.strokeDashoffset = String(echoLen);
        }
      } catch (_) {}

      return swoopPencilTo(startPt.x, startPt.y, -6, 110, token, 1).then(function (ok) {
        if (!ok || token !== pencilToken) {
          fadeAndRemovePath(mainPath, 0, 200);
          fadeAndRemovePath(echoPath, 0, 200);
          return;
        }
        safeAudio('playPencilScratch', 420);

        // Reveal echo whisper stroke softly right behind main stroke
        if (echoPath) {
          echoPath.style.transition = 'stroke-dashoffset 380ms ease-in-out';
          echoPath.style.strokeDashoffset = '0';
        }

        return traceInkPathWithPencil(mainPath, 360, token, 6.5).then(function (traced) {
          fadeAndRemovePath(mainPath, 1300, 550);
          fadeAndRemovePath(echoPath, 1300, 550);
          if (!traced || token !== pencilToken) return;
          // Joyful slight wrist lift after completing the circle
          return swoopPencilTo(pencilState.x + 14, pencilState.y - 16, 4, 90, token, 0.96);
        });
      });
    },

    sketchBurst: function (targetEl) {
      ensureInitialized();
      var token = cancelPencilLoops();
      var rect = getSafeRect(targetEl);
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var rx = Math.max(68, rect.width * 0.54);
      var ry = Math.max(68, rect.height * 0.54);

      var angles = [-2.55, -1.95, -1.2, -0.5, 0.25, 2.75];
      var createdPaths = [];

      if (prefersReducedMotion()) {
        for (var r = 0; r < angles.length; r++) {
          var ra = angles[r];
          var x1 = cx + Math.cos(ra) * (rx * 0.92);
          var y1 = cy + Math.sin(ra) * (ry * 0.92);
          var x2 = cx + Math.cos(ra) * (rx * 1.18);
          var y2 = cy + Math.sin(ra) * (ry * 1.18);
          var sp = createInkPath('M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L ' + x2.toFixed(1) + ' ' + y2.toFixed(1), {
            stroke: PALETTE.inkMid,
            strokeWidth: 2.2,
            boil: false
          });
          fadeAndRemovePath(sp, 500, 350);
        }
        return waitMs(260);
      }

      var idx = 0;
      function nextTick() {
        if (token !== pencilToken || idx >= angles.length) {
          for (var i = 0; i < createdPaths.length; i++) {
            fadeAndRemovePath(createdPaths[i], 420, 480);
          }
          return Promise.resolve();
        }
        var a = angles[idx];
        var isSparkle = idx % 2 === 1;
        idx += 1;

        var d;
        var sx;
        var sy;
        if (isSparkle) {
          sx = cx + Math.cos(a) * (rx * 1.08);
          sy = cy + Math.sin(a) * (ry * 1.08);
          d = buildMiniDoodlePath(sx, sy, 0);
        } else {
          sx = cx + Math.cos(a) * (rx * 0.90);
          sy = cy + Math.sin(a) * (ry * 0.90);
          var ex = cx + Math.cos(a) * (rx * 1.18);
          var ey = cy + Math.sin(a) * (ry * 1.18);
          var mx = (sx + ex) / 2 + Math.sin(a) * 4;
          var my = (sy + ey) / 2 - Math.cos(a) * 4;
          d = 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
        }

        if (idx === 1 || idx === 4) {
          safeAudio('playPencilScratch', 160);
        }

        return swoopPencilTo(sx, sy, -8 + idx * 3, 35, token, 1).then(function (ok) {
          if (!ok || token !== pencilToken) return;
          var p = createInkPath(d, {
            stroke: isSparkle ? PALETTE.inkDark : PALETTE.inkMid,
            strokeWidth: isSparkle ? 1.9 : 2.4
          });
          createdPaths.push(p);
          return traceInkPathWithPencil(p, 55, token, 8).then(nextTick);
        });
      }

      return nextTick();
    },

    traceElement: function (targetEl) {
      ensureInitialized();
      var token = cancelPencilLoops();
      var rect = getSafeRect(targetEl);
      var vw = global.innerWidth || 1280;
      var vh = global.innerHeight || 800;

      if (prefersReducedMotion()) {
        pencilState.x = clamp(rect.right - 8, 32, vw - 36);
        pencilState.y = clamp(rect.top + 12, 40, vh - 40);
        pencilState.angle = -4;
        pencilState.opacity = 0.9;
        pencilState.scale = getViewportScale();
        applyPencilTransform();
        return;
      }

      // Gracefully glide along top rim of revealed storybook frame sketching 3 little winter stars
      var starSpots = [
        { x: clamp(rect.left + 16, 28, vw - 36), y: clamp(rect.top - 8, 36, vh - 36) },
        { x: clamp(rect.left + rect.width * 0.5, 28, vw - 36), y: clamp(rect.top - 11, 36, vh - 36) },
        { x: clamp(rect.right - 14, 28, vw - 36), y: clamp(rect.top + 8, 36, vh - 36) }
      ];

      var sIdx = 0;
      function drawNextStar() {
        if (token !== pencilToken) return;
        if (sIdx >= starSpots.length) {
          // Settle into calm corner rest
          var restX = clamp(rect.right + 10, 40, vw - 42);
          var restY = clamp(rect.top + 26, 56, vh - 56);
          swoopPencilTo(restX, restY, -4, 280, token, 0.92).then(function (ok) {
            if (!ok || token !== pencilToken) return;
            var t0 = performance.now();
            function calmBreath(now) {
              if (token !== pencilToken) return;
              if (!document.hidden) {
                var sec = (now - t0) / 1000;
                var rr = getSafeRect(targetEl);
                pencilState.x = clamp(rr.right + 10, 40, (global.innerWidth || 1280) - 42) + Math.sin(sec * 1.1) * 4;
                pencilState.y = clamp(rr.top + 26, 56, (global.innerHeight || 800) - 56) + Math.cos(sec * 1.5) * 4;
                pencilState.angle = -4 + Math.sin(sec * 1.2) * 3;
                pencilState.opacity = 0.9;
                pencilState.scale = getViewportScale();
                applyPencilTransform();
              }
              scheduleRaf(calmBreath);
            }
            scheduleRaf(calmBreath);
          });
          return;
        }

        var pt = starSpots[sIdx];
        var v = sIdx;
        sIdx += 1;
        swoopPencilTo(pt.x, pt.y, -5, 190, token, 1).then(function (ok) {
          if (!ok || token !== pencilToken) return;
          var path = createInkPath(buildMiniDoodlePath(pt.x, pt.y, v === 1 ? 0 : 2), {
            stroke: PALETTE.inkMid,
            strokeWidth: 1.85,
            opacity: 0.85
          });
          traceInkPathWithPencil(path, 220, token, 5).then(function () {
            fadeAndRemovePath(path, 2200, 900);
            drawNextStar();
          });
        });
      }

      drawNextStar();
    },

    followTyping: function (targetEl) {
      ensureInitialized();
      var token = cancelPencilLoops();
      var vw = global.innerWidth || 1280;
      var vh = global.innerHeight || 800;

      function getTypingAnchor() {
        var r = getSafeRect(targetEl);
        return {
          x: clamp(r.right - 12, 40, (global.innerWidth || 1280) - 44),
          y: clamp(r.bottom - 6, 60, (global.innerHeight || 800) - 36)
        };
      }

      var anchor = getTypingAnchor();
      if (prefersReducedMotion()) {
        pencilState.x = anchor.x;
        pencilState.y = anchor.y;
        pencilState.angle = -3;
        pencilState.opacity = 0.85;
        pencilState.scale = getViewportScale();
        applyPencilTransform();
        return;
      }

      swoopPencilTo(anchor.x, anchor.y, -5, 220, token, 0.94).then(function (ok) {
        if (!ok || token !== pencilToken) return;
        var t0 = performance.now();
        function typingBob(now) {
          if (token !== pencilToken) return;
          if (!document.hidden) {
            var sec = (now - t0) / 1000;
            var a = getTypingAnchor();
            // Gentle rhythmic pencil-writing tap/bob
            pencilState.x = a.x + Math.sin(sec * 7.5) * 4.5;
            pencilState.y = a.y + Math.abs(Math.sin(sec * 11.2)) * -4.2;
            pencilState.angle = -6 + Math.sin(sec * 9.4) * 5.2;
            pencilState.opacity = 0.94;
            pencilState.scale = getViewportScale();
            applyPencilTransform();
          }
          scheduleRaf(typingBob);
        }
        scheduleRaf(typingBob);
      });
    },

    clearInk: function () {
      if (!inkSvgEl) return;
      while (inkSvgEl.firstChild) {
        inkSvgEl.removeChild(inkSvgEl.firstChild);
      }
    },

    hide: function () {
      ensureInitialized();
      var token = cancelPencilLoops();
      if (prefersReducedMotion() || pencilState.opacity === 0) {
        pencilState.opacity = 0;
        applyPencilTransform();
        return;
      }
      var vw = global.innerWidth || 1280;
      var targetX = clamp(pencilState.x + 64, vw * 0.65, vw + 28);
      var targetY = Math.max(24, pencilState.y - 44);
      swoopPencilTo(targetX, targetY, 12, 220, token, 0);
    }
  };

  // ---------------------------------------------------------------------------
  // 6. FULL-SCREEN WHITE CHRISTMAS MONOCHROME COBALT STORYBOOK BLOOM
  // ---------------------------------------------------------------------------
  function drawPaperCloud(ctx, r, strokeColor, fillColor) {
    ctx.beginPath();
    var puffs = 7;
    for (var i = 0; i < puffs; i++) {
      var a1 = (i / puffs) * Math.PI * 2;
      var a2 = ((i + 0.5) / puffs) * Math.PI * 2;
      var a3 = ((i + 1) / puffs) * Math.PI * 2;
      var rOuter = r * (0.94 + (i % 2) * 0.14);
      var rPeak = r * 1.18;
      var x1 = Math.cos(a1) * rOuter;
      var y1 = Math.sin(a1) * rOuter;
      var cx = Math.cos(a2) * rPeak;
      var cy = Math.sin(a2) * rPeak;
      var x2 = Math.cos(a3) * rOuter;
      var y2 = Math.sin(a3) * rOuter;
      if (i === 0) ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Subtle hand-drawn inner sketchy hatch crescent
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0.3, 1.55);
    ctx.strokeStyle = PALETTE.frost;
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  function drawDetailedSnowflake(ctx, r, strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.5, r * 0.042);

    for (var i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      // Outer chevron branch
      ctx.moveTo(-r * 0.24, -r * 0.72);
      ctx.lineTo(0, -r * 0.52);
      ctx.lineTo(r * 0.24, -r * 0.72);
      // Mid chevron branch
      ctx.moveTo(-r * 0.17, -r * 0.42);
      ctx.lineTo(0, -r * 0.28);
      ctx.lineTo(r * 0.17, -r * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    // Center frost hexagon
    ctx.beginPath();
    for (var h = 0; h < 6; h++) {
      var ha = (h * Math.PI) / 3;
      var hx = Math.cos(ha) * r * 0.22;
      var hy = Math.sin(ha) * r * 0.22;
      if (h === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.frostLight;
    ctx.fill();
    ctx.stroke();
  }

  function drawPineSprig(ctx, r, strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.7, r * 0.045);

    // Curved central twig
    ctx.beginPath();
    ctx.moveTo(0, r * 0.9);
    ctx.quadraticCurveTo(r * 0.12, 0, 0, -r * 0.95);
    ctx.stroke();

    // Sketched winter pine needles along both sides
    var pairs = 7;
    for (var i = 0; i < pairs; i++) {
      var t = i / (pairs - 1);
      var y = lerp(r * 0.68, -r * 0.75, t);
      var span = r * (0.56 - t * 0.26);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(-span, y - r * 0.24);
      ctx.moveTo(0, y);
      ctx.lineTo(span, y - r * 0.24);
      ctx.stroke();
    }

    // Tiny frost berries near base
    ctx.fillStyle = PALETTE.frost;
    ctx.beginPath();
    ctx.arc(-r * 0.14, r * 0.48, r * 0.09, 0, Math.PI * 2);
    ctx.arc(r * 0.15, r * 0.36, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawHollyCluster(ctx, r, strokeColor) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.7, r * 0.044);

    // Two hand-drawn scalloped holly leaves
    var leafAngles = [-0.55, 0.55];
    for (var k = 0; k < 2; k++) {
      ctx.save();
      ctx.rotate(leafAngles[k]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-r * 0.38, -r * 0.22, -r * 0.42, -r * 0.52);
      ctx.quadraticCurveTo(-r * 0.24, -r * 0.66, 0, -r * 0.98);
      ctx.quadraticCurveTo(r * 0.24, -r * 0.66, r * 0.42, -r * 0.52);
      ctx.quadraticCurveTo(r * 0.38, -r * 0.22, 0, 0);
      ctx.closePath();
      ctx.fillStyle = PALETTE.frostLight;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      // Leaf center vein
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.1);
      ctx.lineTo(0, -r * 0.85);
      ctx.strokeStyle = PALETTE.inkSoft;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // Trio of cobalt winter berries
    var berries = [
      { x: 0, y: r * 0.06 },
      { x: -r * 0.18, y: r * 0.16 },
      { x: r * 0.18, y: r * 0.16 }
    ];
    for (var b = 0; b < berries.length; b++) {
      ctx.beginPath();
      ctx.arc(berries[b].x, berries[b].y, r * 0.125, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.frost;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  function drawCoiledRibbon(ctx, r, strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, r * 0.055);

    // Double ribbon streamer curl
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.35);
    ctx.bezierCurveTo(-r * 0.35, -r * 0.8, r * 0.45, -r * 0.75, r * 0.25, -r * 0.08);
    ctx.bezierCurveTo(r * 0.1, r * 0.38, -r * 0.28, r * 0.15, -r * 0.05, -r * 0.22);
    ctx.bezierCurveTo(r * 0.25, -r * 0.65, r * 0.82, -r * 0.25, r * 0.92, r * 0.25);
    ctx.stroke();

    // Lighter parallel pencil edge for ribbon width
    ctx.strokeStyle = PALETTE.inkSoft;
    ctx.lineWidth = Math.max(1.2, r * 0.028);
    ctx.beginPath();
    ctx.moveTo(-r * 0.86, r * 0.48);
    ctx.bezierCurveTo(-r * 0.30, -r * 0.65, r * 0.50, -r * 0.60, r * 0.30, r * 0.06);
    ctx.stroke();
  }

  function drawStoryStar(ctx, r, strokeColor, points) {
    ctx.beginPath();
    if (points === 4) {
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.14, -r * 0.14, r, 0);
      ctx.quadraticCurveTo(r * 0.14, r * 0.14, 0, r);
      ctx.quadraticCurveTo(-r * 0.14, r * 0.14, -r, 0);
      ctx.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r);
    } else {
      for (var i = 0; i < 10; i++) {
        var rad = i % 2 === 0 ? r : r * 0.44;
        var a = (i * Math.PI) / 5 - Math.PI / 2;
        var x = Math.cos(a) * rad;
        var y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.frostLight;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.6, r * 0.048);
    ctx.stroke();
  }

  function drawSnowGust(ctx, r, strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.6, r * 0.045);

    ctx.beginPath();
    ctx.moveTo(-r * 0.95, r * 0.18);
    ctx.quadraticCurveTo(-r * 0.2, -r * 0.35, r * 0.55, -r * 0.15);
    ctx.bezierCurveTo(r * 0.95, -r * 0.05, r * 0.88, -r * 0.62, r * 0.42, -r * 0.56);
    ctx.bezierCurveTo(r * 0.16, -r * 0.52, r * 0.2, -r * 0.24, r * 0.42, -r * 0.30);
    ctx.stroke();

    // Little tumbling pencil snow dots around gust
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.beginPath();
    ctx.arc(-r * 0.55, -r * 0.32, Math.max(1.8, r * 0.055), 0, Math.PI * 2);
    ctx.arc(r * 0.12, r * 0.25, Math.max(1.8, r * 0.05), 0, Math.PI * 2);
    ctx.arc(r * 0.75, r * 0.28, Math.max(1.5, r * 0.042), 0, Math.PI * 2);
    ctx.fill();
  }

  function buildBloomParticles(ox, oy, w, h) {
    var maxDist = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) * 1.12;
    var items = [];
    var motifTypes = ['snowflake', 'pine', 'holly', 'ribbon', 'star4', 'star5', 'gust', 'snowflake'];
    var strokes = [PALETTE.inkDark, PALETTE.inkMid, PALETTE.inkSoft];

    // Layer A: 28 large overlapping soft ivory paper clouds with cobalt outlines
    var cloudRings = [
      { count: 1, distFrac: 0.0, size: Math.max(w, h) * 0.20, delay: 0 },
      { count: 7, distFrac: 0.28, size: Math.max(w, h) * 0.21, delay: 75 },
      { count: 10, distFrac: 0.58, size: Math.max(w, h) * 0.23, delay: 165 },
      { count: 10, distFrac: 0.90, size: Math.max(w, h) * 0.25, delay: 255 }
    ];

    for (var cr = 0; cr < cloudRings.length; cr++) {
      var ring = cloudRings[cr];
      for (var ci = 0; ci < ring.count; ci++) {
        var ca = (ci / ring.count) * Math.PI * 2 + cr * 0.42 + (Math.random() - 0.5) * 0.28;
        var dist = ring.distFrac * maxDist * (0.9 + Math.random() * 0.22);
        items.push({
          layer: 0,
          type: 'cloud',
          x: ox + Math.cos(ca) * dist,
          y: oy + Math.sin(ca) * dist,
          angle: ca,
          baseRot: (Math.random() - 0.5) * 0.8,
          spin: (Math.random() - 0.5) * 0.55,
          size: ring.size * (0.88 + Math.random() * 0.28),
          delay: ring.delay + Math.random() * 65,
          stroke: ci % 2 === 0 ? PALETTE.inkSoft : PALETTE.inkMid,
          fill: ci % 3 === 0 ? PALETTE.frostLight : PALETTE.paper,
          driftDist: 45 + Math.random() * 55
        });
      }
    }

    // Layer B: 50 crisp hand-drawn monochrome cobalt botanical & White Christmas illustrations
    var motifRings = [
      { count: 6, distFrac: 0.14, sizeMin: 34, sizeMax: 54, delay: 30 },
      { count: 12, distFrac: 0.36, sizeMin: 36, sizeMax: 62, delay: 110 },
      { count: 16, distFrac: 0.64, sizeMin: 40, sizeMax: 68, delay: 195 },
      { count: 16, distFrac: 0.92, sizeMin: 38, sizeMax: 64, delay: 280 }
    ];

    var motifCursor = 0;
    for (var mr = 0; mr < motifRings.length; mr++) {
      var mRing = motifRings[mr];
      for (var mi = 0; mi < mRing.count; mi++) {
        var ma = (mi / mRing.count) * Math.PI * 2 + mr * 0.35 + (Math.random() - 0.5) * 0.22;
        var mDist = mRing.distFrac * maxDist * (0.86 + Math.random() * 0.26);
        var type = motifTypes[motifCursor % motifTypes.length];
        motifCursor += 1;
        items.push({
          layer: 1,
          type: type,
          x: ox + Math.cos(ma) * mDist,
          y: oy + Math.sin(ma) * mDist,
          angle: ma,
          baseRot: (Math.random() - 0.5) * Math.PI,
          spin: (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.65),
          size: lerp(mRing.sizeMin, mRing.sizeMax, Math.random()),
          delay: mRing.delay + Math.random() * 75,
          stroke: strokes[motifCursor % strokes.length],
          fill: PALETTE.frostLight,
          driftDist: 65 + Math.random() * 90
        });
      }
    }

    return { items: items, maxDist: maxDist };
  }

  function renderBloomItem(ctx, item, scale, rot, alpha) {
    if (scale <= 0.01 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.translate(item.x, item.y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    switch (item.type) {
      case 'cloud':
        drawPaperCloud(ctx, item.size, item.stroke, item.fill);
        break;
      case 'snowflake':
        drawDetailedSnowflake(ctx, item.size, item.stroke);
        break;
      case 'pine':
        drawPineSprig(ctx, item.size, item.stroke);
        break;
      case 'holly':
        drawHollyCluster(ctx, item.size, item.stroke);
        break;
      case 'ribbon':
        drawCoiledRibbon(ctx, item.size, item.stroke);
        break;
      case 'star4':
        drawStoryStar(ctx, item.size, item.stroke, 4);
        break;
      case 'star5':
        drawStoryStar(ctx, item.size, item.stroke, 5);
        break;
      case 'gust':
      default:
        drawSnowGust(ctx, item.size, item.stroke);
        break;
    }
    ctx.restore();
  }

  function cancelStoryBloom() {
    bloomRunId += 1;
    if (bloomCanvasEl) bloomCanvasEl.style.opacity = '0';
  }

  function playStoryBloom(originEl, onMidpoint) {
    ensureInitialized();
    if (bloomCanvasEl && !bloomCtx) bloomCtx = bloomCanvasEl.getContext('2d');
    resizeBloomCanvas();

    var myRun = ++bloomRunId;
    var w = global.innerWidth || 1280;
    var h = global.innerHeight || 800;

    // Origin defaults to originEl center or viewport center
    var ox = w / 2;
    var oy = h / 2;
    if (originEl && typeof originEl.getBoundingClientRect === 'function') {
      var r = originEl.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        ox = clamp(r.left + r.width / 2, 0, w);
        oy = clamp(r.top + r.height / 2, 0, h);
      }
    }

    safeAudio('playBloomWhoosh');

    // Graceful reduced-motion crossfade wash
    if (prefersReducedMotion() || !bloomCtx || !bloomCanvasEl) {
      return new Promise(function (resolve) {
        if (!bloomCtx || !bloomCanvasEl) {
          Promise.resolve().then(function () {
            if (typeof onMidpoint === 'function') return onMidpoint();
          }).catch(function () {}).then(resolve);
          return;
        }
        bloomCanvasEl.style.opacity = '1';
        var startTs = performance.now();
        var swapped = false;

        function fadeIn(now) {
          if (myRun !== bloomRunId) return resolve();
          var p = clamp((now - startTs) / 200, 0, 1);
          bloomCtx.clearRect(0, 0, w, h);
          bloomCtx.fillStyle = PALETTE.paper;
          bloomCtx.globalAlpha = easeOutCubic(p);
          bloomCtx.fillRect(0, 0, w, h);
          bloomCtx.globalAlpha = easeOutCubic(p) * 0.45;
          bloomCtx.save();
          bloomCtx.translate(w / 2, h / 2);
          drawDetailedSnowflake(bloomCtx, Math.min(w, h) * 0.14, PALETTE.inkSoft);
          bloomCtx.restore();

          if (p < 1) {
            global.requestAnimationFrame(fadeIn);
          } else if (!swapped) {
            swapped = true;
            pencil.clearInk();
            Promise.resolve().then(function () {
              if (typeof onMidpoint === 'function') return onMidpoint();
            }).catch(function () {}).then(function () {
              var outStart = performance.now();
              function fadeOut(now2) {
                if (myRun !== bloomRunId) return resolve();
                var p2 = clamp((now2 - outStart) / 240, 0, 1);
                var inv = 1 - easeInOutCubic(p2);
                bloomCtx.clearRect(0, 0, w, h);
                bloomCtx.fillStyle = PALETTE.paper;
                bloomCtx.globalAlpha = inv;
                bloomCtx.fillRect(0, 0, w, h);
                if (p2 < 1) {
                  global.requestAnimationFrame(fadeOut);
                } else {
                  bloomCtx.clearRect(0, 0, w, h);
                  bloomCanvasEl.style.opacity = '0';
                  resolve();
                }
              }
              global.requestAnimationFrame(fadeOut);
            });
          }
        }
        global.requestAnimationFrame(fadeIn);
      });
    }

    // Full Clip-2-inspired White Christmas Storybook Bloom (~1350ms total)
    var built = buildBloomParticles(ox, oy, w, h);
    var items = built.items;
    var maxDist = built.maxDist;

    bloomCanvasEl.style.opacity = '1';

    return new Promise(function (resolve) {
      var phase1Dur = 680;
      var holdDur = 80;
      var phase2Dur = 590;
      var startTs = performance.now();

      function drawFramePhase1(elapsed) {
        bloomCtx.clearRect(0, 0, w, h);

        // Expanding warm ivory storybook paper base guarantees 100% seamless full-screen coverage
        var waveP = easeOutCubic(clamp(elapsed / 640, 0, 1));
        var coverR = waveP * maxDist * 1.18;
        if (coverR > 2) {
          var grad = bloomCtx.createRadialGradient(ox, oy, Math.max(1, coverR * 0.72), ox, oy, coverR);
          grad.addColorStop(0, PALETTE.paper);
          grad.addColorStop(0.86, PALETTE.paper);
          grad.addColorStop(0.95, PALETTE.frostLight);
          grad.addColorStop(1, 'rgba(250, 247, 239, 0)');
          bloomCtx.save();
          bloomCtx.globalAlpha = clamp(waveP * 1.28, 0, 1);
          bloomCtx.fillStyle = grad;
          bloomCtx.fillRect(0, 0, w, h);
          bloomCtx.restore();
        }

        // Solidify full ivory veil cleanly right before midpoint swap
        if (elapsed > 500) {
          var solidAlpha = easeOutCubic((elapsed - 500) / 160);
          bloomCtx.save();
          bloomCtx.globalAlpha = solidAlpha;
          bloomCtx.fillStyle = PALETTE.paper;
          bloomCtx.fillRect(0, 0, w, h);
          bloomCtx.restore();
        }

        // Draw Layer 0 (paper snow clouds) then Layer 1 (detailed cobalt winter motifs)
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var localT = clamp((elapsed - it.delay) / 360, 0, 1);
          if (localT <= 0) continue;
          var s = easeOutBack(localT);
          var rot = it.baseRot + it.spin * localT * 0.7;
          var alpha = clamp(localT * 1.5, 0, 1);
          renderBloomItem(bloomCtx, it, s, rot, alpha);
        }
      }

      function drawFramePhase2(elapsed2) {
        bloomCtx.clearRect(0, 0, w, h);
        var p = clamp(elapsed2 / phase2Dur, 0, 1);
        var ease = easeInOutCubic(p);

        // Soft ivory storybook page dissolve
        var baseAlpha = 1 - easeOutCubic(clamp(p * 1.15, 0, 1));
        if (baseAlpha > 0.01) {
          bloomCtx.save();
          bloomCtx.globalAlpha = baseAlpha;
          bloomCtx.fillStyle = PALETTE.paper;
          bloomCtx.fillRect(0, 0, w, h);
          bloomCtx.restore();
        }

        // Motifs drift outward gently & dissolve like turning a storybook page
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var radialLag = (it.delay / 340) * 0.18;
          var localP = clamp((p - radialLag * 0.45) / (1 - radialLag * 0.35), 0, 1);
          var localEase = easeInOutCubic(localP);
          var fade = 1 - localEase;
          if (fade <= 0.01) continue;

          var drift = localEase * it.driftDist;
          var moved = {
            type: it.type,
            size: it.size,
            stroke: it.stroke,
            fill: it.fill,
            x: it.x + Math.cos(it.angle) * drift + localEase * 24,
            y: it.y + Math.sin(it.angle) * drift - localEase * 14
          };
          var scale = it.layer === 0 ? lerp(1.0, 1.18, localEase) : lerp(1.0, 0.76, localEase);
          var rot = it.baseRot + it.spin * (0.7 + localEase * 0.9);
          renderBloomItem(bloomCtx, moved, scale, rot, fade);
        }
      }

      function stepPhase1(now) {
        if (myRun !== bloomRunId) return resolve();
        var elapsed = now - startTs;
        drawFramePhase1(Math.min(elapsed, phase1Dur));

        if (elapsed < phase1Dur) {
          global.requestAnimationFrame(stepPhase1);
          return;
        }

        // Midpoint reached: screen is 100% blanketed in ivory + cobalt storybook art!
        pencil.clearInk();
        Promise.resolve()
          .then(function () {
            if (typeof onMidpoint === 'function') {
              return onMidpoint();
            }
          })
          .catch(function () {})
          .then(function () {
            return waitMs(holdDur);
          })
          .then(function () {
            if (myRun !== bloomRunId) return resolve();
            var start2 = performance.now();
            function stepPhase2(now2) {
              if (myRun !== bloomRunId) return resolve();
              var elapsed2 = now2 - start2;
              drawFramePhase2(elapsed2);
              if (elapsed2 < phase2Dur) {
                global.requestAnimationFrame(stepPhase2);
              } else {
                bloomCtx.clearRect(0, 0, w, h);
                bloomCanvasEl.style.opacity = '0';
                resolve();
              }
            }
            global.requestAnimationFrame(stepPhase2);
          });
      }

      global.requestAnimationFrame(stepPhase1);
    });
  }

  // ---------------------------------------------------------------------------
  // 7. ORGANIC TYPEWRITER ENGINE WITH "ต้อกแต้ก" AUDIO & SKIP SUPPORT
  // ---------------------------------------------------------------------------
  var THAI_COMBINING_RE = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  var PAUSE_MED_RE = /[,·—\-–:]/;
  var PAUSE_LONG_RE = /[.!?…\n]/;

  function typeText(el, text, options) {
    var opts = options || {};
    var fullText = text == null ? '' : String(text);
    if (!el) return Promise.resolve();

    var speedMs = Number(opts.speedMs);
    if (!isFinite(speedMs) || speedMs <= 0) speedMs = 38;
    speedMs = Math.max(8, speedMs);
    if (prefersReducedMotion()) speedMs = Math.min(speedMs, 14);

    var fastForwardRef = opts.fastForwardRef || null;
    var chars = Array.from(fullText);
    var wasConnected = !!el.isConnected;

    var textNode = document.createTextNode('');
    el.replaceChildren(textNode);
    if (chars.length === 0) {
      if (typeof opts.onDone === 'function') {
        try { opts.onDone(); } catch (_) {}
      }
      return Promise.resolve();
    }

    if (fastForwardRef && fastForwardRef.skip) {
      textNode.data = fullText;
      if (typeof opts.onDone === 'function') {
        try { opts.onDone(); } catch (_) {}
      }
      return Promise.resolve();
    }

    return new Promise(function (resolve) {
      var index = 0;

      function finish(completedFull) {
        if (completedFull && index < chars.length) {
          textNode.data = fullText;
        }
        if (typeof opts.onDone === 'function') {
          try { opts.onDone(); } catch (_) {}
        }
        resolve();
      }

      function nextChar() {
        // Stop cleanly if element was unmounted (e.g. guest hit Home mid-typing)
        if (wasConnected && !el.isConnected) {
          return finish(false);
        }

        if (fastForwardRef && fastForwardRef.skip) {
          return finish(true);
        }

        if (index >= chars.length) {
          return finish(true);
        }

        var ch = chars[index];
        index += 1;
        textNode.appendData(ch);
        if (!document.hidden) safeAudio('playTypeTick', ch);

        if (typeof opts.onChar === 'function') {
          try { opts.onChar(ch, index - 1); } catch (_) {}
        }

        if (index >= chars.length) {
          return finish(true);
        }

        var delay = speedMs;
        if (ch === ' ') {
          delay = speedMs * 1.35;
        } else if (PAUSE_LONG_RE.test(ch)) {
          delay = speedMs * 3.1;
        } else if (PAUSE_MED_RE.test(ch)) {
          delay = speedMs * 2.1;
        } else if (THAI_COMBINING_RE.test(ch)) {
          delay = speedMs * 0.52;
        } else {
          delay = speedMs * (0.85 + Math.random() * 0.32);
        }

        global.setTimeout(nextChar, Math.round(delay));
      }

      nextChar();
    });
  }

  // ---------------------------------------------------------------------------
  // EXPORT GLOBAL API
  // ---------------------------------------------------------------------------
  global.StoryAnim = {
    init: init,
    renderGiftBoxSVG: renderGiftBoxSVG,
    renderIconSVG: renderIconSVG,
    pencil: pencil,
    playStoryBloom: playStoryBloom,
    cancelStoryBloom: cancelStoryBloom,
    pauseBoil: pauseBoil,
    resumeBoil: resumeBoil,
    typeText: typeText
  };
})(window);
