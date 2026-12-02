"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useTranslations } from "next-intl";
import { ArrowUp, Download, Lightbulb, ShieldCheck } from "lucide-react";
import type { PointerEvent } from "react";
import type { Idea, Maker, Product } from "@/lib/types";
import { Avatar, ProductGlyph, Rating } from "@/components/ui/primitives";
import { BuildLine } from "@/components/build-line";
import { formatCount } from "@/lib/utils";

/**
 * Hero composition: one real story from the platform shown as three layers
 * in depth — the idea (back), the build room (middle), the released app (front).
 * The layers arrive in that order once on load; afterwards only the pointer
 * moves them (≤ 7° tilt). Reduced motion: static and flat.
 */
export function HeroStage({ idea, product, author, builder }: { idea: Idea; product: Product; author: Maker; builder: Maker }) {
  const reduce = useReducedMotion();
  const t = useTranslations("home");
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 18 });
  const sy = useSpring(my, { stiffness: 120, damping: 18 });
  const rotY = useTransform(sx, [-0.5, 0.5], [-7, 7]);
  const rotX = useTransform(sy, [-0.5, 0.5], [6, -6]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  const last = idea.updates.at(-1)!;
  // Each layer keeps its depth (z) through Motion; the entrance itself is CSS
  // (.hero-layer in globals.css) so the layers are visible in the server HTML.
  const enter = (i: number, z: number) => ({ style: { z, "--d": `${150 + i * 320}ms` } as Record<string, unknown> });

  return (
    <div className="relative mx-auto h-[540px] w-[560px] [perspective:1400px] max-lg:hidden" onPointerMove={onMove} onPointerLeave={reset}>
      <motion.div className="absolute inset-0 [transform-style:preserve-3d]" style={reduce ? undefined : { rotateX: rotX, rotateY: rotY }}>
        {/* the path the idea travels */}
        <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 560 540" fill="none" aria-hidden style={{ transform: "translateZ(-60px)" }}>
          <defs>
            <linearGradient id="hero-path" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--accent-copper)" />
              <stop offset="0.5" stopColor="var(--secondary)" />
              <stop offset="1" stopColor="var(--accent-emerald)" />
            </linearGradient>
          </defs>
          <path id="hero-route" d="M140 172 C 140 222, 200 228, 270 228 S 330 262, 330 300" stroke="url(#hero-path)" strokeWidth="1.5" strokeDasharray="3 6" opacity="0.8" />
        </svg>
        {!reduce && (
          <span
            aria-hidden
            className="absolute left-0 top-0 size-2.5 rounded-full bg-copper shadow-[0_0_14px_4px_var(--accent-copper)]"
            style={{
              offsetPath: `path("M140 172 C 140 222, 200 228, 270 228 S 330 262, 330 300")`,
              animation: "travel 5.5s cubic-bezier(.45,0,.25,1) 1.6s infinite",
              transform: "translateZ(-60px)",
              offsetRotate: "0deg",
            }}
          />
        )}

        {/* 1 — the idea (furthest back) */}
        <motion.div {...enter(0, -140)} className="absolute left-0 top-0 w-[280px]">
          <div className="hero-layer rounded-lg glass-strong p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-copper">
              <Lightbulb className="size-3.5" aria-hidden /> {t("heroIdeaPosted", { name: author.displayName })}
            </div>
            <p className="mt-2 font-display text-[17px] font-semibold leading-snug text-ink">{idea.title}</p>
            <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-2">{idea.problem}</p>
            <div className="mt-3 flex items-center gap-1.5 text-sm text-ink tabular">
              <ArrowUp className="size-4 text-copper" aria-hidden /> {t("heroWant", { count: idea.votes })}
            </div>
          </div>
        </motion.div>

        {/* 2 — the build room (middle) */}
        <motion.div {...enter(1, -40)} className="absolute right-0 top-[150px] w-[290px]">
          <div className="hero-layer rounded-lg glass-strong p-4">
            <div className="flex items-center gap-2.5">
              <Avatar maker={builder} size={28} />
              <div className="min-w-0 text-[13px] leading-tight">
                <p className="font-medium text-ink">{t("storyBuilt", { name: builder.displayName.split(" ")[0] })}</p>
                <p className="text-ink-muted">{t("heroLastUpdate")}</p>
              </div>
              <span className="ml-auto font-display text-lg font-semibold text-violet tabular">{last.progress}%</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--secondary-grad-start),var(--primary))]" style={{ width: `${last.progress}%` }} />
            </div>
            <p className="mt-3 text-[13px] leading-snug text-ink-2">{last.text}</p>
          </div>
        </motion.div>

        {/* 3 — the released app (front) */}
        <motion.div {...enter(2, 70)} className="absolute bottom-2 left-10 w-[360px]">
          <div className="hero-layer rounded-xl glass-strong lit-border p-5 shadow-[0_40px_80px_-30px_var(--glass-shadow),0_0_60px_-20px_var(--primary-glow)]">
            <div className="flex items-start gap-3">
              <ProductGlyph glyph={product.glyph} hue={product.hue} size={52} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">{product.title}</p>
                <p className="text-[13px] text-ink-2">{t("heroVersion", { version: product.version })}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-4 text-[13px]">
              <Rating value={product.rating} count={product.reviewCount} />
              <span className="text-ink-muted tabular">{t("heroDownloads", { count: formatCount(product.downloads) })}</span>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <span className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[linear-gradient(180deg,var(--primary-hover),var(--primary))] text-sm font-medium text-on-accent">
                <Download className="size-4" aria-hidden /> {t("heroDownload")}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald">
                <ShieldCheck className="size-4" aria-hidden /> {product.scan || product.files?.every((f) => f.scanned) ? t("heroScannedClean") : t("heroReleased")}
              </span>
            </div>
            <BuildLine status="completed" size="sm" showLabels={false} className="mt-5" />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
