/**
 * Editorial Maritime WebGL Fluid-Light, Water Caustics & Analog Grain Engine
 * Renders subtle, museum-grade atmospheric water refraction, chiaroscuro light shafts,
 * and fine 35mm film grain—designed so copy, photography, and geometry read as one composition.
 */

(function (global) {
  const MOOD_PRESETS = {
    obsidian: {
      base: [0.055, 0.063, 0.075],      // #0E1013 matte architectural carbon
      mid: [0.090, 0.105, 0.125],       // subtle slate-silver swell
      highlight: [0.42, 0.46, 0.53],    // chiaroscuro silver rim
      caustic: 0.14,
      waveScale: 2.4,
      flowSpeed: 0.22
    },
    'amber-dusk': {
      base: [0.058, 0.044, 0.038],      // deep umber-obsidian
      mid: [0.34, 0.165, 0.092],        // burnt bronze / coastal dusk (Ref Slide 2 mood)
      highlight: [0.72, 0.47, 0.30],    // warm copper horizon light
      caustic: 0.20,
      waveScale: 1.9,
      flowSpeed: 0.18
    },
    'storm-slate': {
      base: [0.045, 0.058, 0.074],      // North Atlantic deep slate
      mid: [0.115, 0.155, 0.195],       // storm swell steel
      highlight: [0.56, 0.63, 0.70],    // crisp foam/crest silver
      caustic: 0.26,
      waveScale: 3.1,
      flowSpeed: 0.30
    },
    'abyssal-caustics': {
      base: [0.036, 0.046, 0.060],      // bathypelagic ink
      mid: [0.082, 0.118, 0.152],       // submerged slate
      highlight: [0.46, 0.56, 0.65],    // natural underwater caustic web
      caustic: 0.38,
      waveScale: 3.8,
      flowSpeed: 0.20
    },
    'petrol-current': {
      base: [0.048, 0.058, 0.076],      // dark naval slate
      mid: [0.095, 0.125, 0.180],       // deep maritime cobalt-slate
      highlight: [0.45, 0.50, 0.82],    // restrained periwinkle-steel accent (Ref Slide 1)
      caustic: 0.22,
      waveScale: 2.7,
      flowSpeed: 0.28
    }
  };

  // Friendly aliases so simple Markdown words map cleanly
  const SCENE_ALIASES = {
    horizon: 'obsidian',
    obsidian: 'obsidian',
    cover: 'obsidian',
    thermal: 'amber-dusk',
    'amber-dusk': 'amber-dusk',
    dusk: 'amber-dusk',
    bronze: 'amber-dusk',
    waves: 'storm-slate',
    'storm-slate': 'storm-slate',
    swell: 'storm-slate',
    abyss: 'abyssal-caustics',
    'abyssal-caustics': 'abyssal-caustics',
    caustics: 'abyssal-caustics',
    currents: 'petrol-current',
    radar: 'petrol-current',
    'petrol-current': 'petrol-current'
  };

  const VERTEX_SHADER = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAGMENT_SHADER = `
    precision highp float;

    uniform vec2 u_res;
    uniform float u_time;
    uniform vec2 u_pointer;
    uniform vec3 u_base;
    uniform vec3 u_mid;
    uniform vec3 u_highlight;
    uniform float u_caustic;
    uniform float u_waveScale;

    // Hash & 2D value noise for organic water surface & analog film grain
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    // Multi-octave water swell FBM
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 5; i++) {
        v += a * noise(p);
        p = rot * p * 2.03 + vec2(0.17, -0.11);
        a *= 0.5;
      }
      return v;
    }

    // Iterative underwater caustic light web
    float waterCaustics(vec2 uv, float t) {
      vec2 p = uv * u_waveScale;
      float c = 0.0;
      for (int i = 1; i <= 3; i++) {
        float fi = float(i);
        vec2 q = p * (1.0 + fi * 0.35);
        q.x += sin(q.y * 1.7 + t * (0.45 + fi * 0.12)) * 0.45;
        q.y += cos(q.x * 1.5 - t * (0.38 + fi * 0.10)) * 0.45;
        float ridge = abs(sin(q.x + q.y + fbm(q * 0.6 + t * 0.12) * 2.4));
        c += pow(1.0 - clamp(ridge, 0.0, 1.0), 5.5) / fi;
      }
      return clamp(c, 0.0, 1.0);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res.xy;
      vec2 aspectUv = vec2(uv.x * (u_res.x / max(u_res.y, 1.0)), uv.y);

      // Gentle pointer-reactive light drift
      vec2 ptr = vec2(u_pointer.x * (u_res.x / max(u_res.y, 1.0)), 1.0 - u_pointer.y);
      float ptrGlow = exp(-length(aspectUv - ptr) * 1.85);

      // Slow ocean swell elevation field
      vec2 flowUv = aspectUv * u_waveScale * 0.65 + vec2(u_time * 0.06, -u_time * 0.035);
      float swell = fbm(flowUv);
      float swell2 = fbm(flowUv * 1.7 - vec2(u_time * 0.08, u_time * 0.04));

      // Diagonal architectural chiaroscuro light beam from upper-right
      float beamCoord = uv.x * 0.68 + uv.y * 0.52;
      float beam = smoothstep(0.15, 0.92, beamCoord) * (0.55 + 0.45 * swell);

      // Base atmospheric gradient
      vec3 col = mix(u_base, u_mid, clamp(beam * 0.95 + ptrGlow * 0.25, 0.0, 1.0));

      // Subtle rolling wave crest sheen
      float crest = smoothstep(0.54, 0.84, swell * 0.6 + swell2 * 0.45);
      col = mix(col, u_highlight, crest * 0.16);

      // Underwater / water-surface caustic filaments
      float caust = waterCaustics(aspectUv, u_time * 0.75);
      col += u_highlight * caust * u_caustic * (0.35 + 0.65 * uv.y);

      // Soft vignette so slide edges anchor cleanly
      float distCenter = length((uv - 0.5) * vec2(1.15, 1.25));
      float vig = smoothstep(1.02, 0.22, distCenter);
      col *= mix(0.62, 1.0, vig);

      // Tactile 35mm analog film grain (static-seeded per frame pixel to eliminate banding)
      float grain = hash(gl_FragCoord.xy + fract(u_time) * 97.13) - 0.5;
      col += grain * 0.026;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  class OceanBackgroundEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = 0;
      this.height = 0;

      this.currentMoodKey = 'obsidian';
      this.state = {
        base: [...MOOD_PRESETS.obsidian.base],
        mid: [...MOOD_PRESETS.obsidian.mid],
        highlight: [...MOOD_PRESETS.obsidian.highlight],
        caustic: MOOD_PRESETS.obsidian.caustic,
        waveScale: MOOD_PRESETS.obsidian.waveScale,
        flowSpeed: MOOD_PRESETS.obsidian.flowSpeed
      };

      this.pointer = { x: 0.68, y: 0.34, tx: 0.68, ty: 0.34 };
      this.time = 12.4; // Non-zero initial phase for rich static frame
      this.lastTs = 0;
      this.rafId = null;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.isPaused = prefersReduced;

      this.gl = null;
      this.program = null;
      this.uniforms = {};
      this.ctx2d = null;

      this.initRenderer();

      this.handleResize = this.handleResize.bind(this);
      this.handlePointer = this.handlePointer.bind(this);
      this.tick = this.tick.bind(this);

      window.addEventListener('resize', this.handleResize, { passive: true });
      window.addEventListener('pointermove', this.handlePointer, { passive: true });

      this.handleResize();
      if (this.isPaused) {
        this.renderFrame(0);
      } else {
        this.start();
      }
    }

    initRenderer() {
      const gl =
        this.canvas.getContext('webgl', { antialias: false, depth: false, stencil: false }) ||
        this.canvas.getContext('experimental-webgl');

      if (!gl) {
        this.ctx2d = this.canvas.getContext('2d');
        return;
      }

      const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) {
        this.ctx2d = this.canvas.getContext('2d');
        return;
      }

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);

      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        this.ctx2d = this.canvas.getContext('2d');
        return;
      }

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const posLoc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      this.gl = gl;
      this.program = prog;
      this.uniforms = {
        res: gl.getUniformLocation(prog, 'u_res'),
        time: gl.getUniformLocation(prog, 'u_time'),
        pointer: gl.getUniformLocation(prog, 'u_pointer'),
        base: gl.getUniformLocation(prog, 'u_base'),
        mid: gl.getUniformLocation(prog, 'u_mid'),
        highlight: gl.getUniformLocation(prog, 'u_highlight'),
        caustic: gl.getUniformLocation(prog, 'u_caustic'),
        waveScale: gl.getUniformLocation(prog, 'u_waveScale')
      };
    }

    compileShader(gl, type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    handleResize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      if (this.gl) {
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      }
      if (this.isPaused) {
        this.renderFrame(0);
      }
    }

    handlePointer(e) {
      if (this.width && this.height) {
        this.pointer.tx = e.clientX / this.width;
        this.pointer.ty = e.clientY / this.height;
      }
    }

    setScene(rawName) {
      const key = SCENE_ALIASES[(rawName || 'obsidian').toLowerCase().trim()] || 'obsidian';
      this.currentMoodKey = key;
      if (this.isPaused) {
        const target = MOOD_PRESETS[key];
        this.state.base = [...target.base];
        this.state.mid = [...target.mid];
        this.state.highlight = [...target.highlight];
        this.state.caustic = target.caustic;
        this.state.waveScale = target.waveScale;
        this.state.flowSpeed = target.flowSpeed;
        this.renderFrame(0);
      }
    }

    togglePause() {
      this.isPaused = !this.isPaused;
      if (this.isPaused) {
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        this.renderFrame(0);
      } else {
        this.lastTs = 0;
        this.start();
      }
      return this.isPaused;
    }

    start() {
      if (!this.rafId) {
        this.rafId = requestAnimationFrame(this.tick);
      }
    }

    tick(ts) {
      if (this.isPaused) {
        this.rafId = null;
        return;
      }
      const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1000, 0.05) : 0.016;
      this.lastTs = ts;
      this.time += dt * (this.state.flowSpeed * 3.2);

      this.renderFrame(dt);
      this.rafId = requestAnimationFrame(this.tick);
    }

    lerpState(dt) {
      const target = MOOD_PRESETS[this.currentMoodKey] || MOOD_PRESETS.obsidian;
      const k = dt > 0 ? Math.min(1, dt * 2.4) : 1;
      for (let i = 0; i < 3; i++) {
        this.state.base[i] += (target.base[i] - this.state.base[i]) * k;
        this.state.mid[i] += (target.mid[i] - this.state.mid[i]) * k;
        this.state.highlight[i] += (target.highlight[i] - this.state.highlight[i]) * k;
      }
      this.state.caustic += (target.caustic - this.state.caustic) * k;
      this.state.waveScale += (target.waveScale - this.state.waveScale) * k;
      this.state.flowSpeed += (target.flowSpeed - this.state.flowSpeed) * k;
    }

    renderFrame(dt) {
      this.lerpState(dt);
      this.pointer.x += (this.pointer.tx - this.pointer.x) * 0.04;
      this.pointer.y += (this.pointer.ty - this.pointer.y) * 0.04;

      if (this.gl && this.program) {
        const gl = this.gl;
        gl.useProgram(this.program);
        gl.uniform2f(this.uniforms.res, this.canvas.width, this.canvas.height);
        gl.uniform1f(this.uniforms.time, this.time);
        gl.uniform2f(this.uniforms.pointer, this.pointer.x, this.pointer.y);
        gl.uniform3fv(this.uniforms.base, this.state.base);
        gl.uniform3fv(this.uniforms.mid, this.state.mid);
        gl.uniform3fv(this.uniforms.highlight, this.state.highlight);
        gl.uniform1f(this.uniforms.caustic, this.state.caustic);
        gl.uniform1f(this.uniforms.waveScale, this.state.waveScale);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (this.ctx2d) {
        const ctx = this.ctx2d;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const toRgb = (arr) =>
          `rgb(${Math.round(arr[0] * 255)}, ${Math.round(arr[1] * 255)}, ${Math.round(arr[2] * 255)})`;
        const grad = ctx.createLinearGradient(w * 0.8, 0, w * 0.1, h);
        grad.addColorStop(0, toRgb(this.state.mid));
        grad.addColorStop(1, toRgb(this.state.base));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }

  global.SMSLabDeck = global.SMSLabDeck || {};
  global.SMSLabDeck.OceanBackgroundEngine = OceanBackgroundEngine;
})(window);
