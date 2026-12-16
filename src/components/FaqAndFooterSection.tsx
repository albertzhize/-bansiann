import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, BookOpen, HeartHandshake, Plus } from "lucide-react";
import { FAQ_ITEMS } from "../data/minnanData";
import { EditorialReveal, FourDotMark, OPTICAL_EASE } from "./MotionPrimitives";

interface FaqAndFooterSectionProps {
  onOpenProfile: () => void;
  onOpenCredits: () => void;
}

export const FaqAndFooterSection: React.FC<FaqAndFooterSectionProps> = ({
  onOpenProfile,
  onOpenCredits,
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleIndex = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <section id="faq" className="scroll-mt-16 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <EditorialReveal>
            <div className="text-center">
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#C83E2B] uppercase">
                08 · FREQUENTLY ASKED QUESTIONS
              </p>
              <h2 className="mt-2.5 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[36px]">
                关于闽南话发音与档案的常见问答
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#5F6368]">
                精选梳理学习与研究闽南语时最常被追问的六个核心语言学问题。
              </p>
            </div>
          </EditorialReveal>

          <EditorialReveal delay={0.08}>
            <div className="mt-10 divide-y divide-[#E8EAED] rounded-2xl border border-[#DADCE0] bg-white">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => toggleIndex(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#FAF9F7]"
                    >
                      <span className="text-[15px] font-medium text-[#202124] sm:text-[16px]">
                        {item.q}
                      </span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E8EAED] text-[#5F6368] transition-transform duration-300 ${
                          isOpen
                            ? "rotate-45 border-[#C83E2B]/35 bg-[#FCEBE8] text-[#C83E2B]"
                            : "bg-white"
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: OPTICAL_EASE }}
                          className="overflow-hidden"
                        >
                          <div className="px-6 pb-5 pr-12 text-[14.5px] leading-[1.84] text-[#5F6368]">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </EditorialReveal>
        </div>
      </section>

      <footer className="border-t border-[#E8EAED] bg-white">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2.5">
                <FourDotMark size={6} />
                <span className="font-serif-editorial text-base font-semibold tracking-tight text-[#202124]">
                  闽声 Bân-siann · 闽南话声音档案与研究馆
                </span>
              </div>
              <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-[#5F6368]">
                本页面延续「闽声 Bân-siann · 闽南话双向翻译与朗读」定位，基于既有年报档案架构改造而成。全部文献条目、调值数据、词典外链与视频索引均来自联网核验的公开权威资料：中国语言资源保护工程、教育部臺灣台語常用詞辭典、ChhoeTaigi、iTaigi、UNESCO 南音档案（00199）、Meta AI（UST / ACL 2023）及 YouTube 公开学术频道。页面三幅主题摄影为风格化建筑与器物意象视觉。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenCredits}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1A5F9C]/40 bg-[#F4F8FD] px-4 py-2 text-xs font-semibold text-[#134978] transition-colors hover:bg-[#EAF2FA]"
              >
                <HeartHandshake className="h-3.5 w-3.5 text-[#1A5F9C]" />
                <span>鸣谢与开源授权</span>
              </button>
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 py-2 text-xs font-medium text-[#202124] transition-colors hover:border-[#C83E2B]/50 hover:text-[#9A2A1B]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#C83E2B]" />
                <span>打开速查手册</span>
              </button>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F3F4] px-4 py-2 text-xs font-medium text-[#202124] transition-colors hover:bg-[#E8EAED]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>返回顶部</span>
              </button>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-2 border-t border-[#E8EAED] pt-6 text-xs text-[#70757A] sm:flex-row">
            <span>
              代码与资料分离授权：原创源码 MIT；辞书语料各自沿用原授权——中華民國教育部《臺灣台語常用詞辭典》（CC BY-ND 3.0 TW，非官方服务）、《台日大辭典（台文譯本）》與 1913《甘字典（林俊育數位編修版）》（均為 CC BY-NC-SA 3.0 TW，限非商業）、《台文華文線頂辭典》與 taibun 詞表（CC BY-SA 4.0）、iTaigi（CC0）、OpenCC（Apache-2.0 / MIT）；整段语音调用意传科技「台灣媠聲」公开示范服务。
              <button
                type="button"
                onClick={onOpenCredits}
                className="ml-1 font-medium text-[#1A5F9C] underline-offset-4 hover:underline"
              >
                查看完整鸣谢与导出合规文件 →
              </button>
            </span>
            <span className="font-mono-num">ISO 639-3: nan · Bân-lâm-gú</span>
          </div>
        </div>
        <div className="spectrum-line h-[3px] w-full" aria-hidden="true" />
      </footer>
    </>
  );
};
