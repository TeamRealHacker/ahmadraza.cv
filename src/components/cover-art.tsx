"use client";

import { useEffect, useRef } from "react";

/**
 * Top banner: a painterly, slowly flowing violet "impasto" field that the
 * cursor can stir. Rebuilt small and cheap:
 *  - one full-screen triangle, a 3-octave unrolled fbm, no loops but the trail
 *  - rendered at ~half resolution and upscaled by CSS (it's paint, it forgives)
 *  - ~20 fps while calm, 60 fps only while the cursor is stirring it
 *  - starts after load + idle, stops offscreen (IntersectionObserver) and in
 *    hidden tabs; reduced motion gets one still frame; no WebGL keeps the CSS
 *    gradient that sits underneath anyway.
 */

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAG = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision mediump float;
uniform vec2 R;uniform float T;uniform float L;uniform vec3 M[5];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float b(vec2 p){float v=.5*n(p);p=p*2.03+vec2(1.7,9.2);v+=.25*n(p);p=p*2.03+vec2(1.7,9.2);return(v+.125*n(p))*1.1428;}
float s(float x,float e){return smoothstep(e-.035,e+.035,x);}
void main(){
vec2 uv=gl_FragCoord.xy/R;float a=R.x/R.y;vec2 p=vec2(uv.x*a,uv.y)*.55;
vec2 w=vec2(0);
for(int i=0;i<5;i++){vec3 m=M[i];if(m.z>.002){vec2 d=p-vec2(m.x*a,m.y)*.55;w+=exp(-dot(d,d)*55.)*m.z*(vec2(-d.y,d.x)*2.8-d*.55);}}
p+=w;uv+=vec2(w.x/a,w.y)/.55;
float t=T*.014;
vec2 q=vec2(b(p*1.4+t),b(p*1.4-t+5.2));
float r=b(p*1.6+3.2*q+vec2(1.7,9.2)+t);
float f=b(p*1.9+vec2(2.8*r,2.6*q.y));
vec3 c0=vec3(.035,.03,.06),c1=vec3(.10,.08,.20),c2=vec3(.30,.26,.58),
     w0=vec3(.08,.05,.12),w1=vec3(.33,.21,.55),w2=vec3(.64,.58,.94),cr=vec3(.92,.90,.98);
float k=s(1.-smoothstep(.35,.8,uv.x*.85+(q.x-.5)*1.25),.5);
vec3 col=mix(mix(mix(c0,c1,s(f,.38)),c2,s(f,.62)),mix(mix(w0,w1,s(f,.42)),w2,s(f,.6)),k);
col=mix(col,w1,s(r,.68)*(1.-k)*.85);
float dr=n(vec2(p.x*9.,p.y*1.2-t*.5))*.65+n(vec2(p.x*18.,p.y*2.4))*.35;
col=mix(col,cr,s(dr,.7)*smoothstep(.15,.5,uv.x)*(1.-smoothstep(.7,.95,uv.x))*.45);
col=mix(col,cr,s(q.y*.6+r*.4,.74)*.4);
#ifdef GL_OES_standard_derivatives
vec3 N=normalize(vec3(-dFdx(f)*R.y*.14,-dFdy(f)*R.y*.14,1.));col*=.84+.26*dot(N,vec3(-.39,.49,.78));
#endif
float lw=1.6/R.y;
float y1=.32+.14*sin(p.x*3.3+.5+t*3.)+.08*q.x,y2=.26+.18*sin(p.x*2.2+2.4-t*3.)+.08*q.y;
float ink=max((1.-smoothstep(lw,lw*2.2,abs(p.y-y1)))*smoothstep(.35,.55,q.x),(1.-smoothstep(lw*.7,lw*1.6,abs(p.y-y2)))*smoothstep(.4,.6,q.y));
vec2 ce=floor(p*5.+.37),lo=fract(p*5.+.37)-.5;float ds=.05+.07*h(ce+7.7);
ink=max(ink,step(.87,h(ce+1.3))*(1.-smoothstep(ds,ds+.02,length(lo-(vec2(h(ce),h(ce+3.1))-.5)*.6))));
col=mix(col,vec3(.03,.025,.05),ink*.8);
col*=mix(.66,1.,L);
col=mix(col,vec3(.97,.96,1.)-col*.18,L*.6);
col+=(h(gl_FragCoord.xy+fract(T))-.5)*.022;
gl_FragColor=vec4(col,1.);}`;

export function CoverArt() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let dispose = () => {};
    let idleId = 0, tId = 0;

    const init = () => {
      const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false });
      if (!gl) return;
      /* software GL (SwiftShader / llvmpipe) would burn the CPU: keep the painted CSS layer */
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      if (!location.search.includes("gl=force") && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return; }
      gl.getExtension("OES_standard_derivatives");
      const sh = (type: number, src: string) => { const x = gl.createShader(type)!; gl.shaderSource(x, src); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; };
      const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return;
      const pr = gl.createProgram()!;
      gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const uR = gl.getUniformLocation(pr, "R"), uT = gl.getUniformLocation(pr, "T"), uL = gl.getUniformLocation(pr, "L"), uM = gl.getUniformLocation(pr, "M");

      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const trail = new Float32Array(15);
      const t0 = performance.now() - 14000;
      let raf = 0, last = 0, visible = true, energy = 0, idx = 0, lx = -1, ly = -1;
      const light = () => gl.uniform1f(uL, document.documentElement.classList.contains("dark") ? 0 : 1);

      const draw = (now: number) => {
        gl.uniform1f(uT, still ? 14 : (now - t0) / 1000);
        gl.uniform3fv(uM, trail);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const resize = () => {
        /* half-res target, DPR capped at 1.5, never more than ~0.3 MP */
        let sc = Math.min(window.devicePixelRatio || 1, 1.5) * 0.45;
        const area = cv.clientWidth * cv.clientHeight * sc * sc;
        if (area > 180000) sc *= Math.sqrt(180000 / area);
        cv.width = Math.max(1, Math.round(cv.clientWidth * sc));
        cv.height = Math.max(1, Math.round(cv.clientHeight * sc));
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(uR, cv.width, cv.height);
        draw(performance.now());
      };
      const tick = (now: number) => {
        raf = 0;
        if (now - last >= (energy > 0.01 ? 15 : 48)) {
          last = now; energy = 0;
          for (let i = 2; i < 15; i += 3) energy = Math.max(energy, (trail[i] *= 0.982));
          draw(now);
        }
        sync();
      };
      const sync = () => {
        const run = visible && !document.hidden && (!still || energy > 0.002);
        if (run && !raf) raf = requestAnimationFrame(tick);
        else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
      };
      const onMove = (e: PointerEvent) => {
        if (!visible || e.pointerType === "touch") return;
        const r = cv.getBoundingClientRect();
        if (e.clientY > r.bottom || e.clientY < r.top) { lx = -1; return; }
        const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
        const d = lx < 0 ? 0 : Math.hypot(x - lx, y - ly);
        lx = x; ly = y;
        trail.set([x, y, Math.min(0.4 + d * 11, 1.05)], idx * 3);
        idx = (idx + 1) % 5; energy = 1;
        sync();
      };
      const onTheme = () => { light(); draw(performance.now()); };

      light();
      const ro = new ResizeObserver(resize); ro.observe(cv);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }); io.observe(cv);
      document.addEventListener("visibilitychange", sync);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("ar:theme", onTheme);
      resize();
      requestAnimationFrame(() => cv.classList.add("is-on"));
      sync();
      dispose = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        document.removeEventListener("visibilitychange", sync);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("ar:theme", onTheme);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
    };

    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const go = () => { tId = window.setTimeout(() => { if (w.requestIdleCallback) idleId = w.requestIdleCallback(() => { try { init(); } catch {} }, { timeout: 2000 }); else try { init(); } catch {} }, 300); };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
    return () => { clearTimeout(tId); if (idleId) w.cancelIdleCallback?.(idleId); window.removeEventListener("load", go); dispose(); };
  }, []);

  return <canvas ref={ref} className="cover-art" aria-hidden="true" />;
}
