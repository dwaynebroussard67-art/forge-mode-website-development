import { Check, Sparkles } from "lucide-react";

/* Decorative hero backdrop: an AI building a website, on a loop.
 * A translucent browser window assembles itself block by block (nav →
 * headline → button → cards) while code lines appear beside it and a
 * progress bar fills — the visual version of "tell the AI, watch it
 * build." Pure CSS animation (see .fm-build-* in index.css), aria-hidden,
 * pointer-events none, and stilled under prefers-reduced-motion. */

const block = (delay: number) => ({ animationDelay: `${delay}s` });

function CheckBadge({ delay }: { delay: number }) {
  return (
    <span
      className="fm-build-pop grid h-4 w-4 shrink-0 place-items-center rounded-full bg-go text-white"
      style={block(delay)}
      aria-hidden="true"
    >
      <Check size={10} strokeWidth={3} />
    </span>
  );
}

export default function AiBuildBackdrop() {
  return (
    <div
      className="pointer-events-none relative w-full select-none"
      aria-hidden="true"
      data-testid="ai-build-backdrop"
    >
      {/* floating ember sparkles, tucked behind the window's edges */}
      <div className="absolute -inset-6 overflow-hidden">
        {[
          ["4%", "10%", "0s"], ["92%", "22%", "1.4s"], ["8%", "86%", "2.2s"],
          ["96%", "74%", "0.8s"], ["50%", "2%", "1.9s"],
        ].map(([left, top, delay], i) => (
          <span
            key={i}
            className="fm-build-float absolute text-ember/70"
            style={{ left, top, animationDelay: delay }}
          >
            <Sparkles size={i % 2 ? 14 : 20} />
          </span>
        ))}
      </div>

      {/* the browser window being built — in flow, so nothing can cover it */}
      <div className="relative w-full">
        <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/[0.05] shadow-2xl backdrop-blur-[2px]">
          {/* browser chrome */}
          <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
              <span className="h-2.5 w-2.5 rounded-full bg-ember/80" />
            </span>
            <span className="rounded-md bg-white/10 px-3 py-1 font-mono text-[10px] tracking-widest text-white/70">
              your-business.com
            </span>
            <span className="ml-auto inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-ember">
              <span className="ember-dot" /> AI building…
            </span>
          </div>

          <div className="grid grid-cols-[1.25fr_1fr] gap-3 p-3.5 sm:p-4">
            {/* website wireframe assembling itself */}
            <div className="space-y-2">
              <div className="fm-build-block flex items-center justify-between rounded-lg bg-white/10 px-3 py-2" style={block(0)}>
                <span className="h-2 w-16 rounded bg-white/50" />
                <span className="flex gap-1.5">
                  <span className="h-2 w-8 rounded bg-white/30" />
                  <span className="h-2 w-8 rounded bg-white/30" />
                  <span className="h-2 w-8 rounded bg-white/30" />
                </span>
              </div>
              <div className="fm-build-block space-y-2 rounded-lg bg-white/[0.07] p-3" style={block(0.7)}>
                <div className="h-3.5 w-4/5 rounded bg-white/60" />
                <div className="h-3.5 w-3/5 rounded bg-white/60" />
                <div className="h-2 w-2/3 rounded bg-white/30" />
                <div className="flex items-center gap-2 pt-1">
                  <span className="rounded-full bg-ember px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white">Call today</span>
                  <CheckBadge delay={1.15} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[1.5, 2.1, 2.7].map((d, i) => (
                  <div key={i} className="fm-build-block rounded-lg bg-white/[0.07] p-2.5" style={block(d)}>
                    <span className="block h-6 rounded bg-white/20" />
                    <span className="mt-2 block h-2 w-4/5 rounded bg-white/40" />
                    <span className="mt-1 block h-2 w-3/5 rounded bg-white/25" />
                    <span className="mt-2 flex"><CheckBadge delay={d + 0.45} /></span>
                  </div>
                ))}
              </div>
            </div>

            {/* code being written beside it */}
            <div className="hidden rounded-lg border border-white/10 bg-ink/50 p-3 font-mono text-[10px] leading-relaxed text-white/60 sm:block">
              <p className="fm-build-block" style={block(0.4)}><span className="text-ember">&lt;section</span> className=<span className="text-amber-200/80">"hero"</span><span className="text-ember">&gt;</span></p>
              <p className="fm-build-block" style={block(1.1)}>&nbsp;&nbsp;<span className="text-ember">&lt;h1&gt;</span>Your business,<span className="text-ember">&lt;/h1&gt;</span></p>
              <p className="fm-build-block" style={block(1.8)}>&nbsp;&nbsp;<span className="text-ember">&lt;p&gt;</span>open in {`Abbeville`}<span className="text-ember">&lt;/p&gt;</span></p>
              <p className="fm-build-block" style={block(2.5)}><span className="text-ember">&lt;/section&gt;</span></p>
              <p className="fm-build-block" style={block(3.1)}><span className="text-go">✓</span> hours · phone · services</p>
              <p className="fm-build-block" style={block(3.7)}><span className="text-go">✓</span> real facts only</p>
              <p className="fm-build-block" style={block(4.3)}>
                <span className="text-go">✓</span> ready to preview<span className="fm-build-caret ml-1 inline-block h-3 w-1.5 translate-y-0.5 bg-ember" />
              </p>
            </div>
          </div>

          {/* build progress */}
          <div className="border-t border-white/10 px-3.5 py-2.5">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="fm-build-progress h-full rounded-full bg-ember" />
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-white/50">
              <span>Research ✓</span>
              <span>Design ✓</span>
              <span className="text-ember">Building…</span>
            </div>
          </div>
        </div>

        {/* the builder's cursor, wandering the page it is assembling */}
        <span className="fm-build-cursor absolute left-[16%] top-[30%] h-2.5 w-2.5 rounded-full bg-ember shadow-[0_0_12px_rgba(255,77,18,0.9)]" />
      </div>
    </div>
  );
}
