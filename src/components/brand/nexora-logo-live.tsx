"use client";

import { cn } from "cn";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { siteConfig } from "@/config/site";

import { NEXORA_LOGO_FRAG, NEXORA_LOGO_VERT } from "./nexora-logo-shader";

/** Parameter sesuai spesifikasi desain (README `web/nexora-logo`). */
const OPTS = {
  idle: 0.35,
  wing: 1,
  shine: 1,
  hoverNear: 0.55,
  hoverFar: 1.15,
  easeMs: 280,
  tapHoldMs: 900,
  maxDpr: 2,
} as const;

const UNIFORMS = [
  "u_res",
  "u_time",
  "u_mouse",
  "u_content",
  "u_force",
  "u_freeze",
  "u_idle",
  "u_wing",
  "u_shine",
] as const;
type UniformName = (typeof UNIFORMS)[number];

function clamp(x: number, a: number, b: number) {
  return Math.min(b, Math.max(a, x));
}
function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) throw new Error("shader");
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "compile");
  return s;
}

/** Gambar logo gaya "contain" ke kanvas seukuran logo, sama seperti pen.dev mengisi u_content. */
function containInto(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const ia = img.naturalWidth / img.naturalHeight;
  const na = w / h;
  let dw = w;
  let dh = h;
  if (na > ia) dw = h * ia;
  else dh = w / ia;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/**
 * Menjalankan shader logo pada kanvas. Mengembalikan fungsi pembersih, atau null bila WebGL
 * tidak tersedia (PNG statis tetap tampil).
 */
function mountLogo(canvas: HTMLCanvasElement, src: string, onReady: () => void): (() => void) | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;

  let prog: WebGLProgram | null;
  try {
    prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, NEXORA_LOGO_VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, NEXORA_LOGO_FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  } catch {
    return null;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = {} as Record<UniformName, WebGLUniformLocation | null>;
  for (const n of UNIFORMS) U[n] = gl.getUniformLocation(prog, n);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const img = new window.Image();
  img.decoding = "async";
  img.src = src;
  const off = document.createElement("canvas");
  const offCtx = off.getContext("2d");
  let ready = false;
  let W = 1;
  let H = 1;

  function resize() {
    if (!gl || !offCtx) return;
    const r = canvas.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, OPTS.maxDpr);
    W = Math.max(1, Math.round(r.width * d));
    H = Math.max(1, Math.round(r.height * d));
    canvas.width = W;
    canvas.height = H;
    off.width = W;
    off.height = H;
    gl.viewport(0, 0, W, H);
    if (img.complete && img.naturalWidth) {
      containInto(offCtx, img, W, H);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      ready = true;
    }
  }
  img.onload = resize;

  let pointer: { x: number; y: number } | null = null;
  let hold = 0;
  let hover = 0;
  let last = 0;
  let raf = 0;
  let visible = true;
  let announced = false;
  const t0 = performance.now();

  function target(now: number) {
    if (now < hold) return 1;
    if (!pointer) return 0;
    const r = canvas.getBoundingClientRect();
    const dx = (pointer.x - (r.left + r.width / 2)) / r.width;
    const dy = (pointer.y - (r.top + r.height / 2)) / r.width;
    return 1 - smoothstep(OPTS.hoverNear, OPTS.hoverFar, Math.hypot(dx, dy));
  }

  function frame(now: number) {
    raf = 0;
    if (!gl) return;
    const dt = last ? Math.min(now - last, 100) : 16;
    last = now;
    hover += (target(now) - hover) * (1 - Math.exp(-dt / (OPTS.easeMs / 3)));
    if (ready) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.u_res, W, H);
      gl.uniform1f(U.u_time, (now - t0) / 1000);
      gl.uniform2f(U.u_mouse, 0, 0);
      gl.uniform1f(U.u_force, Math.max(hover, 0));
      gl.uniform1f(U.u_freeze, 0);
      gl.uniform1f(U.u_idle, OPTS.idle);
      gl.uniform1f(U.u_wing, OPTS.wing);
      gl.uniform1f(U.u_shine, OPTS.shine);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(U.u_content, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!announced) {
        announced = true;
        onReady();
      }
    }
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (!raf && visible && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  const onMove = (e: PointerEvent) => {
    pointer = { x: e.clientX, y: e.clientY };
  };
  const onDown = (e: PointerEvent) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (e.pointerType === "touch") hold = Infinity;
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerType === "touch") {
      hold = performance.now() + OPTS.tapHoldMs;
      pointer = null;
    }
  };
  const onLeaveDoc = () => {
    pointer = null;
  };
  const onVis = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else start();
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  canvas.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });
  window.addEventListener("pointercancel", onUp, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeaveDoc);
  document.addEventListener("visibilitychange", onVis);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    if (visible) start();
  });
  io.observe(canvas);

  resize();
  start();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    document.documentElement.removeEventListener("pointerleave", onLeaveDoc);
    document.removeEventListener("visibilitychange", onVis);
    ro.disconnect();
    io.disconnect();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

/**
 * Logo Nexora hidup (≥ 120 px): sayap mengibas, halaman buku berbalik, api obor bergerak, tulisan
 * berkilau. PNG statis selalu dirender dulu (SSR) dan tetap dipakai bila `prefers-reduced-motion`
 * atau WebGL tidak tersedia; kanvas baru menggantikannya setelah frame pertama tergambar.
 */
export function NexoraLogoLive({
  width,
  className,
  priority = false,
}: {
  /** Lebar logo (px); tinggi mengikuti rasio 674:892. */
  width: number;
  className?: string;
  priority?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const src = siteConfig.logo.mark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cleanup: (() => void) | null = null;

    const apply = () => {
      cleanup?.();
      cleanup = null;
      setLive(false);
      if (!mq.matches) cleanup = mountLogo(canvas, src, () => setLive(true));
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      cleanup?.();
    };
  }, [src]);

  const height = Math.round(width / siteConfig.logo.markRatio);
  return (
    <span
      role="img"
      aria-label={`Logo ${siteConfig.university}`}
      className={cn("relative block shrink-0", className)}
      style={{ width, height }}
    >
      <Image
        src={src}
        alt=""
        width={width}
        height={height}
        priority={priority}
        className={cn("size-full transition-opacity duration-300", live && "opacity-0")}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn(
          "pointer-events-auto absolute inset-0 size-full opacity-0 transition-opacity duration-300",
          live && "opacity-100",
        )}
      />
    </span>
  );
}
