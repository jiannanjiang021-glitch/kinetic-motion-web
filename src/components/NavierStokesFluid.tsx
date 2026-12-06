import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { soundEngine } from '../utils/sound';
import { observeVisibility } from '../utils/visibility';
import type { ThemePreset } from './DirectorHud';

export interface FluidHandle {
  blast: () => void;
  clear: () => void;
}

interface NavierStokesFluidProps {
  theme: ThemePreset;
  vorticity: number;
  dissipation: number;
  splatRadius: number;
}

const PALETTES: Record<ThemePreset, [number, number, number][]> = {
  obsidian: [
    [0.18, 0.34, 1.0],
    [0.42, 0.62, 1.0],
    [0.1, 0.85, 0.96],
    [0.92, 0.96, 1.0],
    [0.34, 0.22, 0.98],
  ],
  chrome: [
    [0.88, 0.92, 1.0],
    [0.62, 0.68, 0.78],
    [0.98, 0.99, 1.0],
    [0.45, 0.55, 0.72],
  ],
  acid: [
    [0.78, 1.0, 0.16],
    [0.2, 0.95, 0.78],
    [0.94, 1.0, 0.72],
    [0.22, 0.44, 1.0],
  ],
};

const BASE_VS = `#version 300 es
in vec2 aPos;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
uniform vec2 texelSize;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SPLAT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 point;
uniform float radius;
void main() {
  vec2 p = vUv - point;
  p.x *= aspectRatio;
  vec3 splat = exp(-dot(p, p) / radius) * color;
  vec3 base = texture(uTarget, vUv).xyz;
  outColor = vec4(base + splat, 1.0);
}
`;

const ADVECTION_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform float dt;
uniform float dissipation;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
  vec4 result = texture(uSource, coord);
  float decay = 1.0 + dissipation * dt;
  outColor = result / decay;
}
`;

const DIVERGENCE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  float div = 0.5 * (R - L + T - B);
  outColor = vec4(div, 0.0, 0.0, 1.0);
}
`;

const CURL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  float vorticity = R - L - T + B;
  outColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
}
`;

const VORTICITY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 vel = texture(uVelocity, vUv).xy;
  vel += force * dt;
  vel = clamp(vel, -1000.0, 1000.0);
  outColor = vec4(vel, 0.0, 1.0);
}
`;

const PRESSURE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float div = texture(uDivergence, vUv).x;
  float pressure = (L + R + B + T - div) * 0.25;
  outColor = vec4(pressure, 0.0, 0.0, 1.0);
}
`;

const GRADIENT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 vel = texture(uVelocity, vUv).xy;
  vel -= vec2(R - L, T - B);
  outColor = vec4(vel, 0.0, 1.0);
}
`;

const CLEAR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uTexture;
uniform float value;
void main() {
  outColor = value * texture(uTexture, vUv);
}
`;

const DISPLAY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
uniform sampler2D uTexture;
void main() {
  vec3 c = texture(uTexture, vUv).rgb;
  // Tactile specular lighting across fluid density ridges
  vec3 lc = texture(uTexture, vL).rgb;
  vec3 rc = texture(uTexture, vR).rgb;
  vec3 tc = texture(uTexture, vT).rgb;
  vec3 bc = texture(uTexture, vB).rgb;
  float dx = length(rc) - length(lc);
  float dy = length(tc) - length(bc);
  vec3 n = normalize(vec3(dx * 2.4, dy * 2.4, 0.42));
  vec3 lightDir = normalize(vec3(0.4, 0.65, 1.0));
  float diff = clamp(dot(n, lightDir) * 0.65 + 0.55, 0.65, 1.35);
  float spec = pow(max(0.0, dot(reflect(-lightDir, n), vec3(0.0, 0.0, 1.0))), 20.0);

  vec3 base = vec3(0.024, 0.028, 0.042);
  vec3 col = base + c * diff + vec3(0.85, 0.92, 1.0) * spec * smoothstep(0.08, 0.6, length(c)) * 0.35;
  // Subtle ACES-like filmic curve
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

export const NavierStokesFluid = forwardRef<FluidHandle, NavierStokesFluidProps>(
  function NavierStokesFluid({ theme, vorticity, dissipation, splatRadius }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const paramsRef = useRef({ theme, vorticity, dissipation, splatRadius });
    paramsRef.current = { theme, vorticity, dissipation, splatRadius };

    const blastFnRef = useRef<(() => void) | null>(null);
    const clearFnRef = useRef<(() => void) | null>(null);

    useImperativeHandle(ref, () => ({
      blast: () => blastFnRef.current?.(),
      clear: () => clearFnRef.current?.(),
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const gl = canvas.getContext('webgl2', {
        alpha: false,
        depth: false,
        stencil: false,
        antialias: false,
        powerPreference: 'high-performance',
      });
      if (!gl) return;

      const extColorFloat = gl.getExtension('EXT_color_buffer_float');
      gl.getExtension('OES_texture_float_linear');
      const useFloat = Boolean(extColorFloat);
      const internalFormat = useFloat ? gl.RGBA16F : gl.RGBA8;
      const texType = useFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

      const compile = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.error('Fluid shader error:', gl.getShaderInfoLog(s));
        }
        return s;
      };

      const makeProgram = (fsSrc: string) => {
        const vs = compile(gl.VERTEX_SHADER, BASE_VS);
        const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        const p = gl.createProgram()!;
        gl.attachShader(p, vs);
        gl.attachShader(p, fs);
        gl.linkProgram(p);
        const uniforms: Record<string, WebGLUniformLocation | null> = {};
        const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < count; i++) {
          const info = gl.getActiveUniform(p, i);
          if (info) uniforms[info.name] = gl.getUniformLocation(p, info.name);
        }
        return { program: p, uniforms };
      };

      const quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

      const splatProg = makeProgram(SPLAT_FS);
      const advectProg = makeProgram(ADVECTION_FS);
      const divProg = makeProgram(DIVERGENCE_FS);
      const curlProg = makeProgram(CURL_FS);
      const vortProg = makeProgram(VORTICITY_FS);
      const pressProg = makeProgram(PRESSURE_FS);
      const gradProg = makeProgram(GRADIENT_FS);
      const clearProg = makeProgram(CLEAR_FS);
      const displayProg = makeProgram(DISPLAY_FS);

      const blit = (target: FBO | null, prog: WebGLProgram) => {
        const loc = gl.getAttribLocation(prog, 'aPos');
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        if (target === null) {
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        } else {
          gl.viewport(0, 0, target.width, target.height);
          gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      const createFBO = (w: number, h: number): FBO => {
        gl.activeTexture(gl.TEXTURE0);
        const texture = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, texType, null);

        const fbo = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);

        return {
          texture,
          fbo,
          width: w,
          height: h,
          attach(id: number) {
            gl.activeTexture(gl.TEXTURE0 + id);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            return id;
          },
        };
      };

      const createDoubleFBO = (w: number, h: number): DoubleFBO => {
        let f1 = createFBO(w, h);
        let f2 = createFBO(w, h);
        return {
          width: w,
          height: h,
          get read() { return f1; },
          get write() { return f2; },
          swap() {
            const tmp = f1;
            f1 = f2;
            f2 = tmp;
          },
        };
      };

      const resizeCanvas = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(2, Math.floor(canvas.clientWidth * dpr));
        canvas.height = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      };
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);

      const simW = 192;
      const simH = 120;
      const dyeW = 512;
      const dyeH = 320;

      const velocity = createDoubleFBO(simW, simH);
      const dye = createDoubleFBO(dyeW, dyeH);
      const divergence = createFBO(simW, simH);
      const curl = createFBO(simW, simH);
      const pressure = createDoubleFBO(simW, simH);

      let colorCursor = 0;
      const pickColor = () => {
        const pal = PALETTES[paramsRef.current.theme];
        const c = pal[colorCursor % pal.length];
        colorCursor++;
        return c;
      };

      const splat = (x: number, y: number, dx: number, dy: number, col: [number, number, number], radScale = 1.0) => {
        const aspect = canvas.width / Math.max(1, canvas.height);
        const rad = (0.0014 + paramsRef.current.splatRadius * 0.0055) * radScale;

        gl.useProgram(splatProg.program);
        gl.uniform1i(splatProg.uniforms.uTarget, velocity.read.attach(0));
        gl.uniform1f(splatProg.uniforms.aspectRatio, aspect);
        gl.uniform2f(splatProg.uniforms.point, x, y);
        gl.uniform3f(splatProg.uniforms.color, dx, dy, 0.0);
        gl.uniform1f(splatProg.uniforms.radius, rad);
        blit(velocity.write, splatProg.program);
        velocity.swap();

        gl.uniform1i(splatProg.uniforms.uTarget, dye.read.attach(0));
        gl.uniform3f(splatProg.uniforms.color, col[0] * 0.65, col[1] * 0.65, col[2] * 0.65);
        gl.uniform1f(splatProg.uniforms.radius, rad * 1.15);
        blit(dye.write, splatProg.program);
        dye.swap();
      };

      const blast = () => {
        soundEngine.pulse();
        for (let i = 0; i < 7; i++) {
          const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
          const x = 0.5 + Math.cos(angle) * 0.16;
          const y = 0.5 + Math.sin(angle) * 0.16;
          const speed = 380 + Math.random() * 260;
          splat(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, pickColor(), 1.35);
        }
      };

      const clearAll = () => {
        gl.useProgram(clearProg.program);
        gl.uniform1f(clearProg.uniforms.value, 0.0);
        gl.uniform1i(clearProg.uniforms.uTexture, dye.read.attach(0));
        blit(dye.write, clearProg.program);
        dye.swap();
        gl.uniform1i(clearProg.uniforms.uTexture, velocity.read.attach(0));
        blit(velocity.write, clearProg.program);
        velocity.swap();
      };

      blastFnRef.current = blast;
      clearFnRef.current = clearAll;

      // Initial artistic silk vortex burst so viewport looks astonishing immediately
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + 0.35;
        splat(
          0.5 + Math.cos(a) * 0.22,
          0.5 + Math.sin(a) * 0.18,
          -Math.sin(a) * 420,
          Math.cos(a) * 420,
          pickColor(),
          1.45,
        );
      }

      const pointer = { x: 0.5, y: 0.5, prevX: 0.5, prevY: 0.5, initialized: false };

      const onMove = (e: MouseEvent) => {
        const rect = canvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
        if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
        if (!pointer.initialized) {
          pointer.prevX = nx;
          pointer.prevY = ny;
          pointer.initialized = true;
        }
        const dx = (nx - pointer.prevX) * 2600;
        const dy = (ny - pointer.prevY) * 2600;
        pointer.prevX = nx;
        pointer.prevY = ny;
        if (Math.hypot(dx, dy) > 4) {
          splat(nx, ny, dx, dy, pickColor(), 1.0);
        }
      };

      const onDown = (e: MouseEvent) => {
        const rect = canvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
        if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
        soundEngine.pulse();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6;
          splat(nx, ny, Math.cos(a) * 480, Math.sin(a) * 480, pickColor(), 1.25);
        }
      };

      canvas.addEventListener('mousemove', onMove, { passive: true });
      canvas.addEventListener('mousedown', onDown, { passive: true });

      let raf = 0;
      let isVisible = true;
      const stopVis = observeVisibility(canvas, (v) => {
        isVisible = v;
      });
      let lastTime = performance.now();
      let autoPulseTimer = 0;

      const step = (now: number) => {
        raf = requestAnimationFrame(step);
        if (!isVisible) {
          lastTime = now;
          return;
        }
        const dt = Math.min((now - lastTime) * 0.001, 0.0166);
        lastTime = now;
        autoPulseTimer += dt;

        // Gentle autonomous living vortex every 2.8s so it never goes dead while recording
        if (autoPulseTimer > 2.8) {
          autoPulseTimer = 0;
          const a = now * 0.0012;
          splat(
            0.5 + Math.cos(a) * 0.28,
            0.5 + Math.sin(a * 1.3) * 0.22,
            -Math.sin(a) * 320,
            Math.cos(a) * 320,
            pickColor(),
            1.1,
          );
        }

        const simTexelX = 1 / simW;
        const simTexelY = 1 / simH;

        // 1. Curl
        gl.useProgram(curlProg.program);
        gl.uniform2f(curlProg.uniforms.texelSize, simTexelX, simTexelY);
        gl.uniform1i(curlProg.uniforms.uVelocity, velocity.read.attach(0));
        blit(curl, curlProg.program);

        // 2. Vorticity confinement
        gl.useProgram(vortProg.program);
        gl.uniform2f(vortProg.uniforms.texelSize, simTexelX, simTexelY);
        gl.uniform1i(vortProg.uniforms.uVelocity, velocity.read.attach(0));
        gl.uniform1i(vortProg.uniforms.uCurl, curl.attach(1));
        gl.uniform1f(vortProg.uniforms.curl, paramsRef.current.vorticity * 36.0);
        gl.uniform1f(vortProg.uniforms.dt, dt);
        blit(velocity.write, vortProg.program);
        velocity.swap();

        // 3. Divergence
        gl.useProgram(divProg.program);
        gl.uniform2f(divProg.uniforms.texelSize, simTexelX, simTexelY);
        gl.uniform1i(divProg.uniforms.uVelocity, velocity.read.attach(0));
        blit(divergence, divProg.program);

        // 4. Clear pressure partially
        gl.useProgram(clearProg.program);
        gl.uniform1i(clearProg.uniforms.uTexture, pressure.read.attach(0));
        gl.uniform1f(clearProg.uniforms.value, 0.8);
        blit(pressure.write, clearProg.program);
        pressure.swap();

        // 5. Pressure Jacobi solver (10 iterations — silky smooth at 60fps)
        gl.useProgram(pressProg.program);
        gl.uniform2f(pressProg.uniforms.texelSize, simTexelX, simTexelY);
        gl.uniform1i(pressProg.uniforms.uDivergence, divergence.attach(0));
        for (let i = 0; i < 10; i++) {
          gl.uniform1i(pressProg.uniforms.uPressure, pressure.read.attach(1));
          blit(pressure.write, pressProg.program);
          pressure.swap();
        }

        // 6. Gradient subtraction
        gl.useProgram(gradProg.program);
        gl.uniform2f(gradProg.uniforms.texelSize, simTexelX, simTexelY);
        gl.uniform1i(gradProg.uniforms.uPressure, pressure.read.attach(0));
        gl.uniform1i(gradProg.uniforms.uVelocity, velocity.read.attach(1));
        blit(velocity.write, gradProg.program);
        velocity.swap();

        // 7. Advect velocity
        gl.useProgram(advectProg.program);
        gl.uniform2f(advectProg.uniforms.texelSize, simTexelX, simTexelY);
        gl.uniform1i(advectProg.uniforms.uVelocity, velocity.read.attach(0));
        gl.uniform1i(advectProg.uniforms.uSource, velocity.read.attach(0));
        gl.uniform1f(advectProg.uniforms.dt, dt);
        gl.uniform1f(advectProg.uniforms.dissipation, 0.35);
        blit(velocity.write, advectProg.program);
        velocity.swap();

        // 8. Advect dye
        gl.uniform2f(advectProg.uniforms.texelSize, 1 / dyeW, 1 / dyeH);
        gl.uniform1i(advectProg.uniforms.uVelocity, velocity.read.attach(0));
        gl.uniform1i(advectProg.uniforms.uSource, dye.read.attach(1));
        gl.uniform1f(advectProg.uniforms.dissipation, 0.15 + paramsRef.current.dissipation * 0.9);
        blit(dye.write, advectProg.program);
        dye.swap();

        // 9. Display with specular shading
        gl.useProgram(displayProg.program);
        gl.uniform2f(displayProg.uniforms.texelSize, 1 / dyeW, 1 / dyeH);
        gl.uniform1i(displayProg.uniforms.uTexture, dye.read.attach(0));
        blit(null, displayProg.program);
      };

      raf = requestAnimationFrame(step);

      return () => {
        stopVis();
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resizeCanvas);
        canvas.removeEventListener('mousemove', onMove);
        canvas.removeEventListener('mousedown', onDown);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        data-cursor="FLUID"
        className="w-full h-full block"
      />
    );
  },
);
