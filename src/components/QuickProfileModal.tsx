import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Check, Copy, ExternalLink, X } from "lucide-react";
import { POJ_TAILO_MAP, QUICK_LINKS } from "../data/minnanData";
import { FourDotMark, OPTICAL_EASE } from "./MotionPrimitives";

interface QuickProfileModalProps {
  open: boolean;
  onClose: () => void;
}

const LINEAGE_CHAIN = [
  {
    name: "汉藏语系 · 汉语族",
    note: "Sino-Tibetan → Sinitic",
    tone: "border-[#DADCE0] bg-[#F8F9FA] text-[#202124]",
  },
  {
    name: "闽语支（沿海闽语）",
    note: "上古汉语最早分化出的独立支系之一，保留古无轻唇与古无舌上音",
    tone: "border-[#C9DDF0] bg-[#F2F7FC] text-[#134978]",
  },
  {
    name: "闽南语（ISO 639-3: nan）",
    note: "下辖泉漳片（主体）、潮汕片、浙南苍南片、大田片、龙岩片",
    tone: "border-[#C6E4D4] bg-[#F1FAF5] text-[#155C3E]",
  },
  {
    name: "跨海活态方言群",
    note: "泉州 / 厦门 / 漳州 · 台湾通行腔 · 新马印福建话 · 菲律宾咱人话",
    tone: "border-[#C83E2B] bg-[#C83E2B] text-white",
  },
];

export const QuickProfileModal: React.FC<QuickProfileModalProps> = ({
  open,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const handleCopySummary = async () => {
    const text =
      "闽南语（Bân-lâm-gú / Hokkien，ISO 639-3: nan）属汉藏语系汉语族闽语支，以泉漳片为主体，分布于福建南部、台湾、粤东、浙南及东南亚华社（全球广义使用人口约 7,000–8,000 万）。现存最早刻本为 1566 年明嘉靖《荔镜记》，经典韵书有 1800 年《汇音妙悟》与 1818 年《汇集雅俗通十五音》。权威在线查询：中国语保工程 zhongguoyuyan.cn、教育部台语辞典 sutian.moe.edu.tw、ChhoeTaigi chhoe.taigi.info。";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#202124]/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.3, ease: OPTICAL_EASE }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DADCE0] bg-white shadow-2xl shadow-[#202124]/15"
          >
            <div className="spectrum-line h-[3px] w-full shrink-0" />

            <div className="flex items-start justify-between border-b border-[#E8EAED] px-6 py-5">
              <div>
                <div className="mb-1.5 flex items-center gap-2">
                  <FourDotMark size={5} />
                  <span className="font-mono-num text-xs font-medium tracking-wider text-[#5F6368] uppercase">
                    BÂN-SIANN QUICK REFERENCE
                  </span>
                </div>
                <h2
                  id="profile-modal-title"
                  className="font-serif-editorial text-xl font-semibold tracking-tight text-[#202124]"
                >
                  闽南话谱系、拼写对照与资源速查手册
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-[#5F6368] transition-colors hover:bg-[#F1F3F4] hover:text-[#202124]"
                aria-label="关闭弹窗"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 overflow-y-auto px-6 py-5">
              <div>
                <p className="mb-2.5 text-xs font-medium tracking-wider text-[#5F6368]">
                  语言学谱系一图看懂
                </p>
                <div className="flex flex-col items-center gap-1">
                  {LINEAGE_CHAIN.map((node, idx) => (
                    <React.Fragment key={node.name}>
                      <div
                        className={`w-full rounded-xl border px-4 py-2 text-center ${node.tone}`}
                      >
                        <div className="text-sm font-semibold">{node.name}</div>
                        <div
                          className={`mt-0.5 text-[11.5px] ${
                            idx === LINEAGE_CHAIN.length - 1
                              ? "text-white/88"
                              : "text-[#5F6368]"
                          }`}
                        >
                          {node.note}
                        </div>
                      </div>
                      {idx < LINEAGE_CHAIN.length - 1 && (
                        <ArrowDown className="h-3 w-3 text-[#9AA0A6]" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium tracking-wider text-[#5F6368]">
                  白话字（POJ）与台罗拼音（Tâi-lô）主要拼写差异
                </p>
                <div className="overflow-x-auto rounded-xl border border-[#E8EAED]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E8EAED] bg-[#FAF9F7] text-[#5F6368]">
                      <tr>
                        <th className="px-3.5 py-2 font-medium">音韵特征</th>
                        <th className="px-3.5 py-2 font-medium">白话字 POJ</th>
                        <th className="px-3.5 py-2 font-medium">台罗 Tâi-lô</th>
                        <th className="px-3.5 py-2 font-medium">IPA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EAED]">
                      {POJ_TAILO_MAP.map((row) => (
                        <tr key={row.feature}>
                          <td className="px-3.5 py-2 text-[#3C4043]">
                            {row.feature}
                          </td>
                          <td className="font-mono-num px-3.5 py-2 font-medium text-[#1A5F9C]">
                            {row.poj}
                          </td>
                          <td className="font-mono-num px-3.5 py-2 font-medium text-[#C83E2B]">
                            {row.tailo}
                          </td>
                          <td className="font-mono-num px-3.5 py-2 text-[#5F6368]">
                            {row.ipa}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium tracking-wider text-[#5F6368]">
                  已核验权威数字档案与录音外链
                </p>
                <div className="divide-y divide-[#E8EAED] rounded-xl border border-[#E8EAED]">
                  {QUICK_LINKS.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[#FAF9F7]"
                    >
                      <div>
                        <div className="text-[13px] font-medium text-[#202124]">
                          {link.name}
                        </div>
                        <div className="text-[11.5px] text-[#70757A]">
                          {link.desc}
                        </div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#1A5F9C]" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EAED] bg-[#F8F9FA] px-6 py-3.5">
              <span className="text-xs text-[#5F6368]">
                闽声 Bân-siann · 公共档案索引
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#202124] transition-colors hover:border-[#C83E2B]/50 hover:text-[#9A2A1B]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1F7A54]" />
                      <span className="text-[#1F7A54]">已复制参考摘要</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>复制研究摘要</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-[#202124] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#3C4043]"
                >
                  关闭手册
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
