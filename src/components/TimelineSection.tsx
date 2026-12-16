import React, { useRef, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { ACCENT_HEX, TIMELINE_EVENTS } from "../data/minnanData";
import { EditorialReveal, OPTICAL_EASE } from "./MotionPrimitives";

const ERA_FILTERS = [
  { id: "all", label: "全部编年（晋唐 – 当代）" },
  { id: "migration", label: "南迁与跨海" },
  { id: "manuscript", label: "明清刻本与辞典" },
  { id: "modern", label: "现代非遗与 AI" },
];

export const TimelineSection: React.FC = () => {
  const [filter, setFilter] = useState("all");
  const spineRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: spineRef,
    offset: ["start 75%", "end 65%"],
  });
  const smoothScaleY = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
  });

  const visibleEvents = TIMELINE_EVENTS.filter((event) => {
    if (filter === "all") return true;
    return event.era === filter;
  });

  return (
    <section
      id="timeline"
      className="scroll-mt-16 border-b border-[#E8EAED] bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <EditorialReveal>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#8F6100] uppercase">
                06 · HISTORICAL TIMELINE
              </p>
              <h2 className="mt-2.5 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[38px]">
                千年语音迁徙与文献编年轴
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.78] text-[#5F6368]">
                从晋唐中原衣冠南渡、宋元刺桐港帆影远扬，到明清《荔镜记》《十五音》与《厦英大辞典》，直至当代语保工程与神经网络口语翻译。
              </p>
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="按时期筛选编年"
            >
              {ERA_FILTERS.map((item) => {
                const isActive = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? "bg-[#202124] text-white"
                        : "border border-[#DADCE0] bg-white text-[#5F6368] hover:border-[#202124]/30 hover:text-[#202124]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </EditorialReveal>

        <div ref={spineRef} className="relative mt-14">
          <div
            aria-hidden="true"
            className="absolute bottom-2 left-[15px] top-2 w-[2px] bg-[#E8EAED] sm:left-[176px]"
          />
          <motion.div
            aria-hidden="true"
            style={{
              scaleY: smoothScaleY,
              background:
                "linear-gradient(180deg, #1A5F9C 0%, #C83E2B 35%, #C98A00 68%, #1F7A54 100%)",
            }}
            className="absolute bottom-2 left-[15px] top-2 w-[2px] origin-top sm:left-[176px]"
          />

          <ol className="space-y-8 sm:space-y-10">
            {visibleEvents.map((event) => (
              <motion.li
                key={event.year}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.52, ease: OPTICAL_EASE }}
                className="relative grid grid-cols-1 gap-2 pl-10 sm:grid-cols-[152px_1fr] sm:gap-12 sm:pl-0"
              >
                <div className="flex items-baseline gap-2.5 sm:flex-col sm:items-end sm:pt-1 sm:text-right">
                  <span className="font-mono-num text-lg font-semibold tracking-tight text-[#202124] sm:text-[21px]">
                    {event.year}
                  </span>
                  <span
                    className="text-xs font-medium"
                    style={{ color: ACCENT_HEX[event.accent] }}
                  >
                    {event.eraLabel}
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className="absolute left-[10px] top-[9px] h-3 w-3 rounded-full border-2 border-white shadow-xs ring-1 ring-[#DADCE0] sm:left-[171px] sm:top-[13px]"
                  style={{ backgroundColor: ACCENT_HEX[event.accent] }}
                />

                <div className="border-b border-[#E8EAED] pb-8 last:border-b-0 sm:pb-10">
                  <h3 className="font-serif-editorial text-lg font-semibold tracking-tight text-[#202124] sm:text-[20px]">
                    {event.title}
                  </h3>
                  <p className="mt-2.5 max-w-3xl text-[14.5px] leading-[1.82] text-[#5F6368]">
                    {event.description}
                  </p>
                  <p className="mt-3 text-[13px] font-medium text-[#3C4043]">
                    <span
                      className="mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle"
                      style={{ backgroundColor: ACCENT_HEX[event.accent] }}
                    />
                    {event.significance}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};
