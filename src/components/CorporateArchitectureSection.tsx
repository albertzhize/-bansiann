import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, ExternalLink, Library, Sparkles } from "lucide-react";
import {
  ACCENT_HEX,
  ACCENT_SOFT_BG,
  ARCHIVE_PILLARS,
  ArchivePillar,
} from "../data/minnanData";
import { EditorialReveal, OPTICAL_EASE } from "./MotionPrimitives";

export const CorporateArchitectureSection: React.FC = () => {
  const [activePillarId, setActivePillarId] =
    useState<ArchivePillar["id"]>("corpora");
  const [selectedItemId, setSelectedItemId] = useState<string>("yubao-china");

  const activePillar =
    ARCHIVE_PILLARS.find((p) => p.id === activePillarId) ?? ARCHIVE_PILLARS[0];
  const selectedItem =
    activePillar.items.find((i) => i.id === selectedItemId) ??
    activePillar.items[0];

  const handleSelectPillar = (pillar: ArchivePillar) => {
    setActivePillarId(pillar.id);
    setSelectedItemId(pillar.items[0].id);
  };

  return (
    <section
      id="architecture"
      className="scroll-mt-16 border-b border-[#E8EAED] bg-[#FAF9F7] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <EditorialReveal>
          <div className="max-w-2xl">
            <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#1A5F9C] uppercase">
              03 · TAXONOMY & ARCHIVES
            </p>
            <h2 className="mt-2.5 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[38px]">
              闽南语系谱、百年典籍与数字档案库
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.78] text-[#5F6368]">
              从顶层语言谱系出发，完整梳理{" "}
              <span className="font-medium text-[#202124]">
                泉漳台及南洋方言腔调
              </span>
              、跨越 460 年的{" "}
              <span className="font-medium text-[#202124]">
                戏文刻本与清代十五音韵书
              </span>
              ，以及当代全球开放检索的{" "}
              <span className="font-medium text-[#202124]">
                官方与开源有声语料库
              </span>
              。
            </p>
          </div>
        </EditorialReveal>

        <EditorialReveal delay={0.08}>
          <div className="mt-10 rounded-2xl border border-[#DADCE0] bg-white p-5 sm:p-6">
            <div className="flex flex-col items-start justify-between gap-4 border-b border-dashed border-[#DADCE0] pb-5 md:flex-row md:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8EAED] bg-white text-[#202124]">
                  <Library className="h-5 w-5 text-[#C83E2B]" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif-editorial text-base font-semibold text-[#202124]">
                      闽南语 · Bân-lâm-gú / Hokkien
                    </span>
                    <span className="rounded-full border border-[#E8EAED] bg-white px-2.5 py-0.5 font-mono-num text-[11px] font-medium text-[#5F6368]">
                      ISO 639-3: nan
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#5F6368]">
                    汉藏语系 → 汉语族 → 闽语支 → 闽南语（核心代表：泉漳片 ·
                    姊妹分支：潮汕片、浙南片）
                  </p>
                </div>
              </div>
              <div className="font-mono-num text-xs text-[#5F6368]">
                厦音标音：
                <span className="font-medium text-[#202124]">
                  [ban˨ lam˨ ɡu˥˧]
                </span>
              </div>
            </div>

            <div className="relative mt-5">
              <div
                aria-hidden="true"
                className="mx-auto hidden h-4 w-px bg-[#DADCE0] md:block"
              />
              <div
                role="tablist"
                aria-label="闽南语档案三大板块"
                className="grid grid-cols-1 gap-3 md:grid-cols-3"
              >
                {ARCHIVE_PILLARS.map((pillar) => {
                  const isActive = pillar.id === activePillarId;
                  return (
                    <button
                      key={pillar.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => handleSelectPillar(pillar)}
                      className={`relative rounded-xl border px-4 py-3.5 text-left transition-all ${
                        isActive
                          ? "border-[#202124]/25 bg-white shadow-xs"
                          : "border-[#E8EAED] bg-white/65 hover:border-[#DADCE0] hover:bg-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="pillar-top-bar"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 35,
                          }}
                          className="absolute left-3 right-3 top-0 h-[2.5px] rounded-b-full"
                          style={{ backgroundColor: ACCENT_HEX[pillar.accent] }}
                        />
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#202124]">
                          {pillar.label}
                        </span>
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: ACCENT_HEX[pillar.accent] }}
                        />
                      </div>
                      <p className="mt-0.5 font-mono-num text-[11px] text-[#70757A]">
                        {pillar.enLabel} · {pillar.items.length} 项重点
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5F6368]">
                        {pillar.role}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </EditorialReveal>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            <p className="px-1 text-xs leading-relaxed text-[#5F6368]">
              {activePillar.description}
            </p>
            <div className="space-y-2.5 pt-1">
              {activePillar.items.map((item) => {
                const isSelected = item.id === selectedItem.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedItemId(item.id)}
                    className={`group flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all ${
                      isSelected
                        ? "border-[#C83E2B]/45 bg-[#FFFDFC] shadow-sm shadow-[#202124]/[0.05]"
                        : "border-[#E8EAED] bg-[#FAF9F7]/70 hover:border-[#DADCE0] hover:bg-white"
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: ACCENT_HEX[item.accent] }}
                        />
                        <span className="text-[14.5px] font-semibold text-[#202124]">
                          {item.name}
                        </span>
                        {item.featuredBadge && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2FA] px-2 py-0.5 text-[10.5px] font-medium text-[#134978]">
                            <Sparkles className="h-2.5 w-2.5" />
                            {item.featuredBadge}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[12.5px] text-[#5F6368]">
                        {item.subtitle} ·{" "}
                        <span className="text-[#70757A]">{item.year}</span>
                      </p>
                    </div>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isSelected
                          ? "translate-x-0.5 text-[#C83E2B]"
                          : "text-[#9AA0A6] group-hover:translate-x-0.5 group-hover:text-[#5F6368]"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.article
                key={selectedItem.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: OPTICAL_EASE }}
                className="flex h-full flex-col justify-between rounded-2xl border border-[#DADCE0] bg-white p-6 sm:p-8"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-medium ${ACCENT_SOFT_BG[selectedItem.accent]}`}
                    >
                      {activePillar.label} · {selectedItem.year}
                    </span>
                    {selectedItem.url && (
                      <a
                        href={selectedItem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A5F9C] underline-offset-4 hover:underline"
                      >
                        <span>{selectedItem.urlLabel ?? "访问档案源"}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <h3 className="mt-5 font-serif-editorial text-2xl font-semibold tracking-tight text-[#202124] sm:text-[27px]">
                    {selectedItem.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#5F6368]">
                    {selectedItem.subtitle}
                  </p>

                  <blockquote
                    className="mt-5 border-l-2 pl-4 text-[15px] font-medium leading-relaxed text-[#202124]"
                    style={{ borderColor: ACCENT_HEX[selectedItem.accent] }}
                  >
                    {selectedItem.tagline}
                  </blockquote>

                  <p className="mt-4 text-[14.5px] leading-[1.84] text-[#5F6368]">
                    {selectedItem.summary}
                  </p>

                  <div className="mt-7 grid grid-cols-1 gap-3 border-t border-[#E8EAED] pt-6 sm:grid-cols-3">
                    {selectedItem.highlights.map((h) => (
                      <div
                        key={h.label}
                        className="rounded-xl bg-[#F8F9FA] px-3.5 py-3"
                      >
                        <div className="text-[11.5px] text-[#5F6368]">
                          {h.label}
                        </div>
                        <div className="mt-1 text-[13.5px] font-semibold text-[#202124]">
                          {h.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-[#E8EAED] bg-[#FAF9F7] px-4 py-3 text-[13px] leading-relaxed text-[#5F6368] sm:flex-row sm:items-center">
                  <div>
                    <span className="font-medium text-[#202124]">学术注记：</span>
                    {selectedItem.milestone}
                  </div>
                  {selectedItem.url && (
                    <a
                      href={selectedItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#202124] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#3C4043]"
                    >
                      <span>直达打开</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
