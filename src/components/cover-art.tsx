"use client";

import { useEffect, useRef } from "react";
import { subscribe, isScrolling } from "@/lib/ticker";
import { whenEngaged } from "@/lib/when-engaged";

/**
 * Top banner: the "Obsidian impasto" field from the reference banner, ported
 * shape for shape (domain-warped 3-octave fbm, banded paint, cream drips,
 * lit impasto relief, two ink strokes, ink blots, canvas weave, cursor swirl
 * trail), recoloured violet. Light mode gets a lavender palette with the
 * same structure.
 *
 * Cost: one full-screen triangle over a short inset band, rendered at the
 * screen's real pixel density (DPR capped at 2, so it stays crisp) - the
 * band is small enough that this is cheaper than the old full-width cover
 * at 0.6x. 15 fps while calm (the paint drifts a few px a second, so it
 * reads perfectly smooth), 60 fps only while the cursor stirs it; no frames
 * while the page scrolls, none offscreen or in hidden tabs. It starts right
 * on the visitor's first interaction. The CSS paint underneath is only the first frame
 * and the fallback when WebGL cannot give a context or the shader fails.
 */

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAG = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision mediump float;
uniform vec2 R;uniform float T;uniform float L;uniform vec3 M[6];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float b(vec2 p){float v=.5*n(p);p=p*2.03+vec2(1.7,9.2);v+=.25*n(p);p=p*2.03+vec2(1.7,9.2);return(v+.125*n(p))*1.1428;}
float s(float x,float e){return smoothstep(e-.032,e+.032,x);}
float cv(vec2 p,float fr,float ph,float am,float of,float t,float w,float q){
float y=of+am*sin(p.x*fr+ph+t*3.)+.08*q;return 1.-smoothstep(w,w*2.2,abs(p.y-y));}
void main(){
/* the band is a horizontal slice of the reference composition: the field is
   laid out on a virtual canvas ~3.6:1 (the old cover's shape) so the paint,
   strokes and blots keep their scale instead of shrinking to the band */
float V=max(R.y,R.x/3.6);vec2 o=vec2(0.,(V-R.y)*.42);
vec2 uv=(gl_FragCoord.xy+o)/vec2(R.x,V);float a=R.x/V;vec2 p=vec2(uv.x*a,uv.y)*.55;
vec2 w=vec2(0);
for(int i=0;i<6;i++){vec3 m=M[i];if(m.z>.002){vec2 mp=(vec2(m.x,m.y)*R+o)/vec2(R.x,V);vec2 d=p-vec2(mp.x*a,mp.y)*.55;w+=exp(-dot(d,d)*55.)*m.z*(vec2(-d.y,d.x)*2.8-d*.55);}}
p+=w;uv+=vec2(w.x/a,w.y)/.55;
float t=T*.012;
vec2 q=vec2(b(p*1.4+t),b(p*1.4-t+5.2));
float r=b(p*1.6+3.2*q+vec2(1.7,9.2)+t);
float f=b(p*1.9+vec2(2.8*r,2.6*q.y));
/* violet obsidian (dark) / lavender (light): same seven roles as the reference */
vec3 navy=mix(vec3(.045,.035,.075),vec3(.84,.81,.95),L),
     royal=mix(vec3(.11,.08,.21),vec3(.74,.68,.93),L),
     sky=mix(vec3(.29,.22,.52),vec3(.58,.50,.90),L),
     red=mix(vec3(.08,.05,.11),vec3(.90,.86,.97),L),
     ora=mix(vec3(.36,.20,.62),vec3(.56,.40,.92),L),
     yel=mix(vec3(.78,.56,1.),vec3(.36,.17,.80),L),
     cre=mix(vec3(.94,.92,.99),vec3(1.,.995,1.),L),
     ink=mix(vec3(.035,.03,.06),vec3(.13,.08,.25),L);
float wm=1.-smoothstep(.35,.8,uv.x*.85+(q.x-.5)*1.25);
vec3 warm=mix(mix(red,ora,s(f,.42)),yel,s(f,.58));
vec3 cool=mix(mix(navy,royal,s(f,.38)),sky,s(f,.62));
float k=s(wm,.5);
vec3 col=mix(cool,warm,k);
col=mix(col,ora,s(r,.68)*(1.-k)*.88);
float dr=n(vec2(p.x*9.,p.y*1.2-t*.5))*.65+n(vec2(p.x*18.,p.y*2.4))*.35;
col=mix(col,cre,s(dr,.68)*smoothstep(.15,.5,uv.x)*(1.-smoothstep(.7,.95,uv.x))*.88);
col=mix(col,cre,s(q.y*.6+r*.4,.73)*.82);
#ifdef GL_OES_standard_derivatives
vec3 N=normalize(vec3(-dFdx(f)*V*.14,-dFdy(f)*V*.14,1.));col*=.84+.26*dot(N,normalize(vec3(-.4,.5,.8)));
#endif
float lw=1.2/V;
float ik=cv(p,3.3,.5,.14,.32,t,lw,q.x)*smoothstep(.35,.55,q.x);
ik=max(ik,cv(p,2.2,2.4,.18,.26,-t,lw*.7,q.y)*smoothstep(.4,.6,q.y));
vec2 ce=floor(p*5.+.37),lo=fract(p*5.+.37)-.5;float ds=.05+.07*h(ce+7.7);
ik=max(ik,step(.87,h(ce+1.3))*(1.-smoothstep(ds,ds+.02,length(lo-(vec2(h(ce),h(ce+3.1))-.5)*.6))));
col=mix(col,ink,ik*.9);
col*=.96+.04*sin(gl_FragCoord.x*1.4)*sin(gl_FragCoord.y*1.4);
col+=(h(gl_FragCoord.xy)-.5)*.025;
gl_FragColor=vec4(col,1.);}`;

export function CoverArt() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let dispose = () => {};
    let tId = 0, rId = 0;

    const init = () => {
      const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false })
        || (cv.getContext("experimental-webgl") as WebGLRenderingContext | null);
      if (!gl) return;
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
      /* a CPU-emulated GPU still gets the real banner, just at half density */
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      const soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
      let calm = soft ? 8 : 15;
      /* a CPU-emulated GPU (no real graphics card) holds a still frame and
         only animates while the cursor stirs it: idle drift would cost a
         whole CPU core there */
      const idle = still || soft;
      /* tell the snow: with no real GPU every full-screen frame is drawn by the CPU */
      document.documentElement.dataset.gfx = soft ? "soft" : "gpu";
      /* quality governor: if the banner's own frames keep arriving late, it
         renders smaller (down to ~half) and calmer, never falls back */
      let q = 1, lastTk = 0, late = 0;
      const trail = new Float32Array(18);
      const t0 = performance.now();
      let visible = true, energy = 0, idx = 0, lx = -1, ly = -1, lost = false;
      const light = () => gl.uniform1f(uL, document.documentElement.classList.contains("dark") ? 0 : 1);

      const draw = (now: number) => {
        if (lost) return;
        gl.uniform1f(uT, still ? 12 : (now - t0) / 1000 + 12);
        gl.uniform3fv(uM, trail);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const box = { x: 0, y: 0, w: 1, h: 1 };
      const resize = () => {
        const r = cv.getBoundingClientRect();
        box.x = r.left; box.y = r.top + window.scrollY; box.w = Math.max(1, r.width); box.h = Math.max(1, r.height);
        /* real device pixels (DPR <= 2) on a GPU; a CPU-emulated GPU gets half */
        let sc = (soft ? 0.5 : Math.min(2, window.devicePixelRatio || 1)) * q;
        const cap = soft ? 90000 : 1300000;
        const area = cv.clientWidth * cv.clientHeight * sc * sc;
        if (area > cap) sc *= Math.sqrt(cap / area);
        cv.width = Math.max(1, Math.round(cv.clientWidth * sc));
        cv.height = Math.max(1, Math.round(cv.clientHeight * sc));
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(uR, cv.width, cv.height);
        draw(performance.now());
      };
      /* shared loop: 15 fps calm drift (on every other snow frame), 60 fps only while the cursor stirs it */
      let fast = false;
      const tk = subscribe((now) => {
        if (lastTk && !fast) {
          const gap = now - lastTk, want = 1000 / calm;
          if (gap > want * 1.7 && gap < 400) { if (++late > 30 && q > 0.55) { late = 0; q *= 0.8; calm = Math.max(12, Math.round(calm * 0.75)); tk.setFps(calm); resize(); } }
          else late = Math.max(0, late - 1);
        }
        lastTk = now;
        if (isScrolling(now) && !fast) return; /* the band just rides the scroll as a still layer */
        energy = 0;
        for (let i = 2; i < 18; i += 3) energy = Math.max(energy, (trail[i] *= fast ? 0.985 : 0.97));
        draw(now);
        if (fast && energy <= 0.01) { fast = false; tk.setFps(calm); }
        if (idle && energy <= 0.002) tk.stop();
      }, calm);
      const sync = () => {
        const run = !lost && visible && !document.hidden && (!idle || energy > 0.002);
        if (run) tk.start(); else tk.stop();
      };
      const onMove = (e: PointerEvent) => {
        if (!visible || e.pointerType === "touch") return;
        /* cached box (doc coords): no layout read per pointer move */
        const top = box.y - window.scrollY;
        if (e.clientY > top + box.h || e.clientY < top || e.clientX < box.x || e.clientX > box.x + box.w) { lx = -1; return; }
        const x = (e.clientX - box.x) / box.w, y = 1 - (e.clientY - top) / box.h;
        const d = lx < 0 ? 0 : Math.hypot(x - lx, y - ly);
        lx = x; ly = y;
        trail.set([x, y, Math.min(0.45 + d * 11, 1.1)], idx * 3);
        idx = (idx + 1) % 6; energy = 1;
        if (!fast) { fast = true; tk.setFps(soft ? 20 : 60); }
        sync();
      };
      const onTheme = () => { light(); draw(performance.now()); };
      const onLost = (e: Event) => { e.preventDefault(); lost = true; cv.classList.remove("is-on"); sync(); };

      light();
      const ro = new ResizeObserver(resize); ro.observe(cv);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }); io.observe(cv);
      document.addEventListener("visibilitychange", sync);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("ar:theme", onTheme);
      cv.addEventListener("webglcontextlost", onLost);
      resize();
      cv.classList.add("is-on");
      cv.dataset.gl = "on";
      sync();
      dispose = () => {
        tk.dispose(); ro.disconnect(); io.disconnect();
        document.removeEventListener("visibilitychange", sync);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("ar:theme", onTheme);
        cv.removeEventListener("webglcontextlost", onLost);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
    };

    /* on the visitor's first move, scroll or touch (or ~8 s after load): the CSS
       paint underneath is the first frame, so the shader compile never competes
       with hydration or LCP, and a visitor who never engages never pays for it
       until then */
    const cancel = whenEngaged(() => { tId = window.setTimeout(() => { try { init(); } catch {} }, 0); }, 8000);
    return () => { cancel(); cancelAnimationFrame(rId); clearTimeout(tId); dispose(); };
  }, []);

  return <canvas ref={ref} className="cover-art" aria-hidden="true" />;
}
