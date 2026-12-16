import React from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, BookOpen, MapPin, Play } from "lucide-react";
import { ACCENT_HEX, HERO_FACTS } from "../data/minnanData";
import {
  EditorialReveal,
  MetricCounter,
  OPTICAL_EASE,
  ParallaxFrame,
} from "./MotionPrimitives";

interface HeroSectionProps {
  onOpenProfile: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onOpenProfile }) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="overview"
      className="relative scroll-mt-16 overflow-x-clip border-b border-[#E8EAED] bg-white"
    >
      <div
        aria-hidden="true"
        className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,white_35%,transparent_100%)]"
      />

      <div className="relative mx-auto max-w-6xl px-5 pb-14 pt-11 sm:px-8 sm:pt-15 lg:pb-16 lg:pt-18">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <EditorialReveal immediate delay={0.04} y={14}>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E8EAED] bg-[#FAF9F7] px-3.5 py-1.5 text-xs font-medium text-[#5F6368]">
                <span className="h-2 w-2 rounded-full bg-[#C83E2B]" />
                <span>闽声 Bân-siann · 闽南话声音档案、双向译读与音韵研究</span>
              </div>
            </EditorialReveal>

            <EditorialReveal immediate delay={0.12} y={18}>
              <h1 className="font-serif-editorial text-[35px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#202124] sm:text-[45px] lg:text-[50px]">
                跨海千年的活态古音，
                <br />
                听见
                <span className="highlight-underline-minnan font-semibold">
                  刺桐与南洋的乡音
                </span>
              </h1>
            </EditorialReveal>

            <EditorialReveal immediate delay={0.2} y={16}>
              <p className="mt-5 max-w-xl text-[15.5px] leading-[1.82] text-[#5F6368] sm:text-[16px]">
                延续{" "}
                <strong className="font-medium text-[#202124]">
                  「闽声 Bân-siann」
                </strong>{" "}
                双向翻译与朗读定位，重构升级为综合性闽南话数字档案库。本站汇集{" "}
                <strong className="font-medium text-[#202124]">
                  中国语保工程、教育部台语辞典、ChhoeTaigi 35 万开源词库、UNESCO
                  泉州南音档案
                </strong>{" "}
                与交互式八音七调连读变调实验室，连接福建原乡、台湾与东南亚的共同声景。
              </p>
            </EditorialReveal>

            <EditorialReveal immediate delay={0.28} y={14}>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection("translator")}
                  className="inline-flex items-center gap-2 rounded-full bg-[#C83E2B] px-6 py-3 text-[14px] font-medium text-white shadow-sm shadow-[#C83E2B]/20 transition-all hover:bg-[#A63121] active:scale-[0.99]"
                >
                  <span>自由整句翻译与朗读</span>
                  <ArrowDownRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("places")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4.5 py-3 text-[14px] font-medium text-[#202124] transition-all hover:border-[#C98A00]/60 hover:bg-[#FFFDF7] hover:text-[#8F6100]"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#C98A00]" />
                  <span>台闽地名读音</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("videos")}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[13.5px] font-medium text-[#5F6368] transition-colors hover:bg-[#F1F3F4] hover:text-[#202124]"
                >
                  <Play className="h-3.5 w-3.5 text-[#1A5F9C]" />
                  <span>影像库</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[13.5px] font-medium text-[#5F6368] transition-colors hover:bg-[#F1F3F4] hover:text-[#202124]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>速查</span>
                </button>
              </div>
            </EditorialReveal>
          </div>

          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.78, delay: 0.14, ease: OPTICAL_EASE }}
              className="relative"
            >
              <ParallaxFrame
                src="./images/minnan-courtyard.jpg"
                alt="泉州红砖燕尾脊古厝与当代极简石材美术馆庭院共生的建筑意象"
                className="aspect-[16/10] w-full rounded-2xl border border-[#E8EAED] shadow-[0_20px_50px_-24px_rgba(32,33,36,0.18)] lg:aspect-[4/3]"
              >
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#202124]/55 to-transparent" />
                <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs text-white/95">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="h-3.5 w-3.5" />
                    闽南原乡 · 刺桐红砖古厝与当代声景馆意象
                  </span>
                  <span className="hidden font-mono-num text-[11px] text-white/80 sm:inline">
                    24.8741° N, 118.6757° E
                  </span>
                </div>
              </ParallaxFrame>
            </motion.div>
          </div>
        </div>

        <EditorialReveal immediate delay={0.34} y={14}>
          <div className="mt-12 grid grid-cols-2 divide-y divide-[#E8EAED] border-t border-[#E8EAED] pt-8 sm:grid-cols-4 sm:divide-x sm:divide-y-0 lg:mt-15">
            {HERO_FACTS.map((fact, idx) => (
              <div
                key={fact.label}
                className={`${idx === 0 ? "pr-4 pb-5 sm:pb-0 sm:pr-6" : ""} ${
                  idx === 1 ? "pl-4 pb-5 sm:px-6 sm:pb-0" : ""
                } ${idx === 2 ? "pt-5 pr-4 sm:px-6 sm:pt-0" : ""} ${
                  idx === 3 ? "pt-5 pl-4 sm:pl-6 sm:pt-0" : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: ACCENT_HEX[fact.accent] }}
                  />
                  <span className="text-xs font-medium text-[#5F6368]">
                    {fact.label}
                  </span>
                </div>
                <div className="mt-2 text-2xl font-semibold tracking-tight text-[#202124] sm:text-[29px]">
                  <MetricCounter
                    value={fact.value}
                    suffix={fact.suffix}
                    decimals={fact.decimals}
                  />
                </div>
                <p className="mt-1 text-xs text-[#70757A]">{fact.detail}</p>
              </div>
            ))}
          </div>
        </EditorialReveal>
      </div>
    </section>
  );
};
