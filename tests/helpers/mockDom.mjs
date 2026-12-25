// Lightweight browser/Canvas2D mock for headless Node tests (zero dependencies)
const noop = () => {};

export function makeMockCtx(w = 450, h = 700) {
  return {
    save: noop,
    restore: noop,
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    setTransform: noop,
    setLineDash: noop,
    drawImage: noop,
    fillText: noop,
    strokeText: noop,
    measureText: () => ({ width: 40 }),
    createPattern: () => ({}),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    canvas: { width: w, height: h }
  };
}

export function makeMockCanvas(w = 450, h = 700) {
  const ctx = makeMockCtx(w, h);
  return {
    width: w,
    height: h,
    clientWidth: w,
    clientHeight: h,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h, bottom: h, right: w })
  };
}

export function installMockBrowser() {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); }
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true
  });

  globalThis.window = {
    devicePixelRatio: 1,
    innerWidth: 450,
    innerHeight: 700,
    localStorage: storage,
    addEventListener: noop,
    removeEventListener: noop
  };

  globalThis.performance = { now: () => 1000 };

  globalThis.document = {
    hidden: false,
    addEventListener: noop,
    removeEventListener: noop,
    createElement: (tag) => (tag === 'canvas'
      ? makeMockCanvas(450, 700)
      : { style: {}, classList: { add: noop, remove: noop, toggle: noop } }),
    documentElement: { lang: 'es' }
  };

  globalThis.Image = class MockImage {
    constructor() {
      this.complete = true;
      this.naturalWidth = 576;
      this.naturalHeight = 384;
    }
  };

  return { storage };
}
