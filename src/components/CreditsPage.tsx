import { taiwan, useLanguage } from "../siteLanguage";
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  BookMarked,
  Check,
  CheckSquare,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Film,
  GitBranch,
  HeartHandshake,
  Image as ImageIcon,
  Info,
  Mail,
  Package,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Type,
  X,
} from "lucide-react";
import {
  COMPLIANCE_WARNINGS,
  DATASET_ATTRIBUTIONS,
  EXTERNAL_PORTALS,
  FONT_ATTRIBUTIONS,
  LICENSE_TONE_STYLE,
  NPM_PACKAGES,
  NoticeCustomization,
  OPEN_SOURCE_CHECKLIST,
  SERVICE_ATTRIBUTIONS,
  VISUAL_ASSETS,
  generateCodeMitLicense,
  generateDataLicenseMd,
  generateThirdPartyNoticesMd,
} from "../data/creditsData";
import { VIDEO_ARCHIVES } from "../data/minnanData";
import { GITHUB_SEMANTIC_PROJECTS } from "../utils/semanticEngine";
import { EditorialReveal, FourDotMark, OPTICAL_EASE } from "./MotionPrimitives";

interface CreditsPageProps {
  onBackHome: () => void;
}

type DirectoryTab = "datasets" | "services" | "media" | "npm" | "assets";
type ExportDocId = "notices" | "data-license" | "mit";

const CHECKLIST_KEY = "bansiann_oss_checklist_v1";
const NOTICE_CFG_KEY = "bansiann_oss_notice_cfg_v1";

function loadChecklist(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CHECKLIST_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function loadNoticeCfg(): NoticeCustomization {
  const def: NoticeCustomization = {
    owner: "",
    email: "",
    repoUrl: "",
    year: String(new Date().getFullYear()),
  };
  if (typeof window === "undefined") return def;
  try {
    const raw = window.localStorage.getItem(NOTICE_CFG_KEY);
    return raw ? { ...def, ...(JSON.parse(raw) as Partial<NoticeCustomization>) } : def;
  } catch {
    return def;
  }
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const SEPARATION_LAYERS = [
  {
    label: "原创源代码",
    badge: "MIT License",
    color: "#1F7A54",
    desc: "React/TS 界面、排版样式、Web Audio 声调与响度母线、语境消歧逻辑。",
  },
  {
    label: "内置辞书与语料",
    badge: "沿用原 CC 授权",
    color: "#C83E2B",
    desc: "含 CC BY-ND 3.0 TW（教典）、CC BY-SA 4.0（台华/taibun）、CC BY-NC-SA 3.0 TW（甘典/台日）、CC0。",
  },
  {
    label: "外部语音与 API",
    badge: "按需串流 · 遵循 ToS",
    color: "#1A5F9C",
    desc: "萌典 API 与 R2 音档、意传台湾媠声公开示范 TTS、可选自备 LLM，均未重散布音档。",
  },
  {
    label: "开源依赖与字体",
    badge: "MIT / ISC / Apache / OFL",
    color: "#C98A00",
    desc: "19 个 npm 依赖套件与 4 款 Google Fonts 开源字体，全部允许开源分发与署名复用。",
  },
];

export const CreditsPage: React.FC<CreditsPageProps> = ({ onBackHome }) => {
  const [dirTab, setDirTab] = useState<DirectoryTab>("datasets");
  const [searchQuery, setSearchQuery] = useState("");
  const [npmScope, setNpmScope] = useState<"all" | "runtime" | "build">("all");
  const [showWarnings, setShowWarnings] = useState(true);

  const [noticeCfg, setNoticeCfg] = useState<NoticeCustomization>(() =>
    loadNoticeCfg()
  );
  const [exportDoc, setExportDoc] = useState<ExportDocId>("notices");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() =>
    loadChecklist()
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const updateCfg = (patch: Partial<NoticeCustomization>) => {
    setNoticeCfg((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(NOTICE_CFG_KEY, JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
  };

  const toggleCheck = (id: string) => {
    setChecklist((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
  };

  const doneCount = OPEN_SOURCE_CHECKLIST.filter((c) => checklist[c.id]).length;

  const language = useLanguage();
  const q = searchQuery.trim().toLowerCase();
  const matches = (value: string) => value.toLowerCase().includes(q) ||
    (language === "zh-TW" && taiwan(value).toLowerCase().includes(q));

  const filteredDatasets = useMemo(() => {
    if (!q) return DATASET_ATTRIBUTIONS;
    return DATASET_ATTRIBUTIONS.filter((d) =>
      matches(`${d.name} ${d.rightsHolder} ${d.contributors} ${d.license} ${d.scope} ${d.usedInFiles.join(" ")}`)
    );
  }, [q, language]);

  const filteredServices = useMemo(() => {
    if (!q) return SERVICE_ATTRIBUTIONS;
    return SERVICE_ATTRIBUTIONS.filter((s) =>
      matches(`${s.name} ${s.operator} ${s.endpoint} ${s.licenseOrTerms} ${s.usageMode}`)
    );
  }, [q, language]);

  const filteredVideos = useMemo(() => {
    if (!q) return VIDEO_ARCHIVES;
    return VIDEO_ARCHIVES.filter((v) =>
      matches(`${v.title} ${v.creator} ${v.languageTag} ${v.youtubeId}`)
    );
  }, [q, language]);

  const filteredRepos = useMemo(() => {
    if (!q) return GITHUB_SEMANTIC_PROJECTS;
    return GITHUB_SEMANTIC_PROJECTS.filter((g) =>
      matches(`${g.name} ${g.author} ${g.category} ${g.license} ${g.summary}`)
    );
  }, [q, language]);

  const filteredPortals = useMemo(() => {
    if (!q) return EXTERNAL_PORTALS;
    return EXTERNAL_PORTALS.filter((p) =>
      matches(`${p.name} ${p.holder} ${p.url} ${p.relation}`)
    );
  }, [q, language]);

  const filteredNpm = useMemo(() => {
    return NPM_PACKAGES.filter((p) => {
      if (npmScope !== "all" && p.scope !== npmScope) return false;
      if (!q) return true;
      return matches(`${p.name} ${p.license} ${p.author} ${p.purpose}`);
    });
  }, [npmScope, q, language]);

  const exportPreview = useMemo(() => {
    if (exportDoc === "notices") {
      return {
        filename: "THIRD_PARTY_NOTICES.md",
        content: generateThirdPartyNoticesMd(noticeCfg),
      };
    }
    if (exportDoc === "data-license") {
      return {
        filename: "DATA-LICENSE.md",
        content: generateDataLicenseMd(noticeCfg),
      };
    }
    return {
      filename: "LICENSE",
      content: generateCodeMitLicense(noticeCfg),
    };
  }, [exportDoc, noticeCfg]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const mediaTotalCount =
    VIDEO_ARCHIVES.length +
    GITHUB_SEMANTIC_PROJECTS.length +
    EXTERNAL_PORTALS.length;

  const displayEmail =
    noticeCfg.email.trim() || "[your-email@example.com（请在下方填入）]";

  return (
    <div className="min-h-screen bg-white text-[#202124]">
      {/* 首屏抬头区 */}
      <section className="relative overflow-x-clip border-b border-[#E8EAED] bg-[#FAF9F7]">
        <div
          aria-hidden="true"
          className="editorial-grid-bg pointer-events-none absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,white_40%,transparent_100%)]"
        />

        <div className="relative mx-auto max-w-6xl px-5 pb-12 pt-9 sm:px-8 sm:pt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 py-1.5 text-xs font-medium text-[#202124] transition-all hover:border-[#C83E2B]/50 hover:text-[#9A2A1B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返回「闽声 Bân-siann」主站</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  "page-url",
                  `${window.location.origin}${window.location.pathname}${window.location.search}#/credits`
                )
              }
              className="font-mono-num inline-flex items-center gap-1.5 rounded-full border border-[#E8EAED] bg-white px-3.5 py-1.5 text-[11.5px] text-[#5F6368] transition-colors hover:border-[#1A5F9C]/50 hover:text-[#1A5F9C]"
              title="复制本页直达链接，便于写入 GitHub README.md"
            >
              {copiedKey === "page-url" ? (
                <>
                  <Check className="h-3 w-3 text-[#1F7A54]" />
                  <span className="text-[#1F7A54]">已复制 #/credits 链接</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>#/credits · 复制直达链接</span>
                </>
              )}
            </button>
          </div>

          <EditorialReveal immediate delay={0.04} y={14}>
            <div className="mt-8 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E8EAED] bg-white px-3.5 py-1 text-xs font-medium text-[#5F6368]">
                <HeartHandshake className="h-3.5 w-3.5 text-[#C83E2B]" />
                <span>ACKNOWLEDGMENTS · LICENSES · OPEN-SOURCE COMPLIANCE</span>
              </div>
              <h1 className="mt-4 font-serif-editorial text-3xl font-semibold leading-[1.24] tracking-tight text-[#202124] sm:text-[42px]">
                鸣谢、授权与开源合规中心
              </h1>
              <p className="mt-4 text-[15.5px] leading-[1.84] text-[#5F6368]">
                「闽声 Bân-siann」站在一代代闽南语／台语学者、辞书编修长老、发音人老师、文化传承人与开源社群志工的肩膀之上。本页逐一核实并完整列明项目中涉及的{" "}
                <strong className="font-medium text-[#202124]">
                  {DATASET_ATTRIBUTIONS.length} 项辞书语料、{SERVICE_ATTRIBUTIONS.length}{" "}
                  项在线服务、{mediaTotalCount} 条影像文献与 GitHub 研究索引、
                  {NPM_PACKAGES.length} 个开源软件包及字体视觉素材
                </strong>
                ，并支持一键导出可直接提交至 GitHub 根目录的合规声明文件。
              </p>
            </div>
          </EditorialReveal>

          {/* 核心授权原则：代码与资料分离授权 */}
          <EditorialReveal immediate delay={0.12} y={14}>
            <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {SEPARATION_LAYERS.map((layer) => (
                <div
                  key={layer.label}
                  className="rounded-xl border border-[#DADCE0] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#202124]">
                      {layer.label}
                    </span>
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: layer.color }}
                    />
                  </div>
                  <div
                    className="font-mono-num mt-1.5 text-[11.5px] font-semibold"
                    style={{ color: layer.color }}
                  >
                    {layer.badge}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5F6368]">
                    {layer.desc}
                  </p>
                </div>
              ))}
            </div>
          </EditorialReveal>

          {/* 诚实合规提示条 */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#DCE8F5] bg-[#F4F8FD] px-4 py-3 text-xs leading-relaxed text-[#134978]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1A5F9C]" />
            <span>
              <strong>重要透明声明：</strong>
              已实查各上游官方 README 与 <code>node_modules</code> 授权字段并按国际开源规范（代码与资料分离授权）编写本页。规范署名可显著降低侵权与违约风险，但
              <strong>任何声明页面均无法替代执业律师的正式法律意见</strong>
              ；请特别留意下方标红的 <code>CC BY-NC-SA 3.0 TW</code>（非商业限制）与{" "}
              <code>CC BY-ND 3.0 TW</code>（禁止改作）条款。
            </span>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16 space-y-16">
        {/* 第一部分：开源前 5 条关键法律风险与规避方案 */}
        <section aria-labelledby="risk-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#C83E2B] uppercase">
                01 · KEY COMPLIANCE NOTES
              </p>
              <h2
                id="risk-heading"
                className="mt-1.5 font-serif-editorial text-2xl font-semibold text-[#202124] sm:text-[28px]"
              >
                开源前必须留意的 5 项授权边界
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowWarnings((v) => !v)}
              className="rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5F6368] hover:text-[#202124]"
            >
              {showWarnings ? "收起提醒" : "展开提醒"}
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showWarnings && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: OPTICAL_EASE }}
                className="overflow-hidden"
              >
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {COMPLIANCE_WARNINGS.map((w, idx) => {
                    const isHigh = w.level === "high";
                    const isMed = w.level === "medium";
                    return (
                      <div
                        key={w.title}
                        className={`rounded-2xl border p-5 ${
                          idx === COMPLIANCE_WARNINGS.length - 1
                            ? "md:col-span-2"
                            : ""
                        } ${
                          isHigh
                            ? "border-[#F5CEC7] bg-[#FFF9F8]"
                            : isMed
                              ? "border-[#F6E2AE] bg-[#FFFDF6]"
                              : "border-[#E8EAED] bg-[#FAF9F7]"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          {isHigh ? (
                            <ShieldAlert className="h-4 w-4 text-[#C83E2B]" />
                          ) : isMed ? (
                            <AlertTriangle className="h-4 w-4 text-[#C98A00]" />
                          ) : (
                            <Scale className="h-4 w-4 text-[#1A5F9C]" />
                          )}
                          <span
                            className={
                              isHigh
                                ? "text-[#9A2A1B]"
                                : isMed
                                  ? "text-[#8F6100]"
                                  : "text-[#134978]"
                            }
                          >
                            {w.tag}
                          </span>
                        </div>
                        <h3 className="mt-2 text-[15px] font-semibold text-[#202124]">
                          {w.title}
                        </h3>
                        <p className="mt-1.5 text-[13px] leading-[1.78] text-[#5F6368]">
                          {w.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* 第二部分：完整第三方鸣谢与授权总览（分类可搜） */}
        <section aria-labelledby="directory-heading">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#1A5F9C] uppercase">
                02 · COMPLETE ATTRIBUTION DIRECTORY
              </p>
              <h2
                id="directory-heading"
                className="mt-1.5 font-serif-editorial text-2xl font-semibold text-[#202124] sm:text-[28px]"
              >
                完整第三方鸣谢与授权目录
              </h2>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#70757A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="筛选辞书、作者、授权或套件名…"
                className="w-full rounded-full border border-[#DADCE0] bg-white py-2 pl-9.5 pr-8 text-xs text-[#202124] focus:border-[#1A5F9C] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#70757A] hover:bg-[#F1F3F4]"
                  aria-label="清空筛选"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="鸣谢资源分类"
            className="mt-6 flex flex-wrap gap-2 border-b border-[#E8EAED] pb-3.5"
          >
            {(
              [
                {
                  id: "datasets",
                  label: `辞书与语料 (${DATASET_ATTRIBUTIONS.length})`,
                  icon: Database,
                },
                {
                  id: "services",
                  label: `在线 API 与语音 (${SERVICE_ATTRIBUTIONS.length})`,
                  icon: Cloud,
                },
                {
                  id: "media",
                  label: `视频、文献与 GitHub (${mediaTotalCount})`,
                  icon: Film,
                },
                {
                  id: "npm",
                  label: `开源软件包 (${NPM_PACKAGES.length})`,
                  icon: Package,
                },
                {
                  id: "assets",
                  label: "字体、视觉与免责声明",
                  icon: ImageIcon,
                },
              ] as const
            ).map((tab) => {
              const active = dirTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setDirTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all ${
                    active
                      ? "bg-[#202124] text-white"
                      : "border border-[#DADCE0] bg-white text-[#5F6368] hover:border-[#202124]/35 hover:text-[#202124]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            {/* TAB: 辞书与语料 */}
            {dirTab === "datasets" && (
              <div className="space-y-4">
                {filteredDatasets.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#E8EAED] bg-white p-5 transition-colors hover:border-[#DADCE0] sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={item.licenseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`font-mono-num inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold hover:opacity-85 ${LICENSE_TONE_STYLE[item.licenseTone]}`}
                          >
                            <span>{item.license}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                          {item.flags.map((flag) => (
                            <span
                              key={flag}
                              className="rounded-full bg-[#F4F5F6] px-2.5 py-0.5 text-[10.5px] text-[#5F6368]"
                            >
                              {flag}
                            </span>
                          ))}
                        </div>
                        <h3 className="mt-3 font-serif-editorial text-lg font-semibold text-[#202124]">
                          {item.name}
                        </h3>
                      </div>
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DADCE0] px-3 py-1.5 text-xs font-medium text-[#1A5F9C] hover:border-[#1A5F9C] hover:bg-[#F5F9FD]"
                      >
                        <span>官方来源</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 border-t border-[#F1F3F4] pt-4 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-[#70757A]">权利人／原著</dt>
                        <dd className="mt-0.5 font-medium text-[#202124]">
                          {item.rightsHolder}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#70757A]">整理与数字化贡献</dt>
                        <dd className="mt-0.5 text-[#3C4043]">
                          {item.contributors}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#70757A]">使用范围</dt>
                        <dd className="mt-0.5 text-[#3C4043]">{item.scope}</dd>
                      </div>
                      <div>
                        <dt className="text-[#70757A]">对应本站文件</dt>
                        <dd className="mt-0.5 space-y-0.5 font-mono-num text-[11px] text-[#3C4043]">
                          {item.usedInFiles.map((f) => (
                            <div key={f}>{f}</div>
                          ))}
                        </dd>
                      </div>
                    </dl>

                    <p
                      className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        item.licenseTone === "noncommercial"
                          ? "bg-[#FCEBE8]/60 text-[#8E2517]"
                          : item.licenseTone === "noderiv"
                            ? "bg-[#FDF5E2]/80 text-[#7A5608]"
                            : "bg-[#FAF9F7] text-[#5F6368]"
                      }`}
                    >
                      <strong>授权合规要点：</strong>
                      {item.commercialNote}
                    </p>
                  </article>
                ))}
                {filteredDatasets.length === 0 && (
                  <p className="py-10 text-center text-sm text-[#70757A]">
                    无匹配的辞书或语料记录。
                  </p>
                )}
              </div>
            )}

            {/* TAB: 在线 API 与语音 */}
            {dirTab === "services" && (
              <div className="space-y-4">
                {filteredServices.map((srv) => (
                  <article
                    key={srv.id}
                    className="rounded-2xl border border-[#E8EAED] bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${LICENSE_TONE_STYLE[srv.tone]}`}
                        >
                          {srv.licenseOrTerms}
                        </span>
                        <h3 className="mt-2.5 font-serif-editorial text-lg font-semibold text-[#202124]">
                          {srv.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#5F6368]">
                          运营／维护：{srv.operator}
                        </p>
                      </div>
                      <a
                        href={srv.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] px-3 py-1.5 text-xs font-medium text-[#1A5F9C] hover:border-[#1A5F9C]"
                      >
                        <span>查看说明</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <div className="mt-3 rounded-lg bg-[#F8F9FA] px-3 py-2 font-mono-num text-[11.5px] text-[#3C4043]">
                      端点：{srv.endpoint}
                    </div>
                    <p className="mt-3 text-[13px] leading-relaxed text-[#3C4043]">
                      <strong>调用方式：</strong>
                      {srv.usageMode}
                    </p>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5F6368]">
                      <strong>配额与商用说明：</strong>
                      {srv.rateOrCommercialNote}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {/* TAB: 视频、文献与 GitHub 研究 */}
            {dirTab === "media" && (
              <div className="space-y-10">
                <div>
                  <h3 className="flex items-center gap-2 font-serif-editorial text-lg font-semibold text-[#202124]">
                    <Film className="h-4.5 w-4.5 text-[#C83E2B]" />
                    嵌入播放的公开 YouTube 影像（{filteredVideos.length} 支 · 未下载／未镜像）
                  </h3>
                  <p className="mt-1 text-xs text-[#5F6368]">
                    全部采用 YouTube 官方隐私增强嵌入模式（<code>youtube-nocookie.com</code>），仅在用户点击播放后加载，完整版权归各原频道所有。
                  </p>
                  <div className="mt-3.5 divide-y divide-[#E8EAED] rounded-2xl border border-[#E8EAED] bg-white">
                    {filteredVideos.map((v) => (
                      <div
                        key={v.id}
                        className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#202124]">
                            <span translate="no">{v.title}</span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#5F6368]">
                            {v.creator} · {v.year} · {v.languageTag}
                          </div>
                        </div>
                        <a
                          href={v.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono-num inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#1A5F9C] hover:underline"
                        >
                          <span>{v.youtubeId}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 font-serif-editorial text-lg font-semibold text-[#202124]">
                    <GitBranch className="h-4.5 w-4.5 text-[#1A5F9C]" />
                    致谢借鉴的 GitHub 语义研究项目（{filteredRepos.length} 项 · 仅架构启发与外链）
                  </h3>
                  <p className="mt-1 text-xs text-[#5F6368]">
                    未复制任何上游模型权重或专有代码，仅学习论文与公开 README 的工程设计思想并提供官方跳转。
                  </p>
                  <div className="mt-3.5 divide-y divide-[#E8EAED] rounded-2xl border border-[#E8EAED] bg-white">
                    {filteredRepos.map((g) => (
                      <div
                        key={g.id}
                        className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-num text-[13px] font-semibold text-[#202124]">
                              {g.name}
                            </span>
                            <span className="rounded bg-[#F1F3F4] px-2 py-0.5 font-mono-num text-[10.5px] text-[#5F6368]">
                              {g.license}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#5F6368]">
                            {g.author} — {g.adoptedInSite}
                          </div>
                        </div>
                        <a
                          href={g.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#1A5F9C] hover:underline"
                        >
                          <span>GitHub</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 font-serif-editorial text-lg font-semibold text-[#202124]">
                    <BookMarked className="h-4.5 w-4.5 text-[#1F7A54]" />
                    外部公共档案与导览门户（{filteredPortals.length} 处）
                  </h3>
                  <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredPortals.map((p) => (
                      <a
                        key={p.url}
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group rounded-xl border border-[#E8EAED] bg-white p-4 transition-colors hover:border-[#1A5F9C]/50 hover:bg-[#FAFBFD]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[#202124] group-hover:text-[#1A5F9C]">
                            {p.name}
                          </span>
                          <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9AA0A6] group-hover:text-[#1A5F9C]" />
                        </div>
                        <p className="mt-1 text-[11.5px] text-[#5F6368]">
                          {p.holder}
                        </p>
                        <p className="mt-1.5 text-[11px] text-[#70757A]">
                          {p.relation}
                        </p>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: 开源软件包 */}
            {dirTab === "npm" && (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-full border border-[#DADCE0] bg-[#FAF9F7] p-0.5 text-xs">
                    {(
                      [
                        { id: "all", label: `全部 (${NPM_PACKAGES.length})` },
                        {
                          id: "runtime",
                          label: `运行期 (${NPM_PACKAGES.filter((p) => p.scope === "runtime").length})`,
                        },
                        {
                          id: "build",
                          label: `开发／构建期 (${NPM_PACKAGES.filter((p) => p.scope === "build").length})`,
                        },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setNpmScope(s.id)}
                        className={`rounded-full px-3 py-1 font-medium transition-colors ${
                          npmScope === s.id
                            ? "bg-white text-[#202124] shadow-2xs"
                            : "text-[#5F6368]"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-[#70757A]">
                    全部版本号与 SPDX 授权均核对自 <code>node_modules/*/package.json</code>
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#DADCE0] bg-white">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="border-b border-[#E8EAED] bg-[#FAF9F7] text-[#5F6368]">
                      <tr>
                        <th className="px-4 py-3 font-medium">软件包名</th>
                        <th className="px-4 py-3 font-medium">版本</th>
                        <th className="px-4 py-3 font-medium">阶段</th>
                        <th className="px-4 py-3 font-medium">SPDX 授权</th>
                        <th className="px-4 py-3 font-medium">作者／组织</th>
                        <th className="px-4 py-3 font-medium">用途说明</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EAED]">
                      {filteredNpm.map((pkg) => (
                        <tr key={pkg.name} className="hover:bg-[#FCFCFD]">
                          <td className="px-4 py-2.5 font-mono-num font-semibold">
                            <a
                              href={pkg.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#1A5F9C] hover:underline"
                            >
                              <span>{pkg.name}</span>
                              <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                            </a>
                          </td>
                          <td className="font-mono-num px-4 py-2.5 text-[#5F6368]">
                            {pkg.version}
                          </td>
                          <td className="px-4 py-2.5 text-[#5F6368]">
                            {pkg.scope === "runtime" ? "运行期" : "构建期"}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="font-mono-num rounded-full border border-[#C6E4D4] bg-[#E8F4EE] px-2 py-0.5 text-[10.5px] font-medium text-[#155C3E]">
                              {pkg.license}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-[#3C4043]">
                            {pkg.author}
                          </td>
                          <td className="px-4 py-2.5 text-[#5F6368]">
                            {pkg.purpose}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: 字体、视觉与免责声明 */}
            {dirTab === "assets" && (
              <div className="space-y-8">
                <div>
                  <h3 className="flex items-center gap-2 font-serif-editorial text-lg font-semibold text-[#202124]">
                    <Type className="h-4.5 w-4.5 text-[#1A5F9C]" />
                    网页字体（Google Fonts · SIL OFL-1.1）
                  </h3>
                  <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {FONT_ATTRIBUTIONS.map((f) => (
                      <a
                        key={f.family}
                        href={f.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EAED] bg-white p-4 hover:border-[#1A5F9C]/50"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#202124]">
                            {f.family}
                          </div>
                          <div className="mt-0.5 text-xs text-[#5F6368]">
                            设计：{f.designer} ·{" "}
                            <span className="font-mono-num text-[#155C3E]">
                              {f.license}
                            </span>
                          </div>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#1A5F9C]" />
                      </a>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 font-serif-editorial text-lg font-semibold text-[#202124]">
                    <ImageIcon className="h-4.5 w-4.5 text-[#C83E2B]" />
                    AI 生成意象配图（3 幅）
                  </h3>
                  <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-3">
                    {VISUAL_ASSETS.map((img) => (
                      <div
                        key={img.file}
                        className="overflow-hidden rounded-xl border border-[#E8EAED] bg-white"
                      >
                        <img
                          src={`./${img.file.replace(/^public\//, "")}`}
                          alt={img.title}
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <div className="p-4 text-xs">
                          <div className="font-semibold text-[#202124]">
                            {img.title}
                          </div>
                          <div className="font-mono-num mt-1 text-[10.5px] text-[#70757A]">
                            {img.file}
                          </div>
                          <p className="mt-2 leading-relaxed text-[#5F6368]">
                            {img.origin}
                          </p>
                          <p className="mt-1.5 leading-relaxed text-[#70757A]">
                            {img.usageNote}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 非官方、隐私与快速下架机制 */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-[#E8EAED] bg-[#FAF9F7] p-5 text-xs leading-[1.8] text-[#5F6368]">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#202124]">
                      <Scale className="h-4 w-4 text-[#C83E2B]" />
                      <span>非官方与商标归属声明</span>
                    </div>
                    <p className="mt-2">
                      本项目为独立开源学习与文化保存站点，与中華民國教育部、中國教育部／國家語委、中央研究院、UNESCO、g0v、ChhoeTaigi、意傳科技、陽明交大 SARC、中央大學、Google、Meta 等均无隶属、赞助或背书关系。所有提及之名称与商标均属原权利人所有。
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E8EAED] bg-[#FAF9F7] p-5 text-xs leading-[1.8] text-[#5F6368]">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#202124]">
                      <ShieldCheck className="h-4 w-4 text-[#1F7A54]" />
                      <span>本地隐私与零收集承诺</span>
                    </div>
                    <p className="mt-2">
                      本站为纯静态前端，无自有后端追踪或广告 SDK。翻译历史、音量偏好、自查清单均仅保存在您的浏览器{" "}
                      <code>localStorage</code>；英文翻译、在线查词、语音合成和视频会向相应的第三方发送请求。
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E8EAED] bg-[#FAF9F7] p-5 text-xs leading-[1.8] text-[#5F6368]">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#202124]">
                      <Mail className="h-4 w-4 text-[#1A5F9C]" />
                      <span>权利人快速下架机制</span>
                    </div>
                    <p className="mt-2">
                      如您认为本站收录的任何词条、读音、地名注记或嵌入视频影响您的合法权益，请联系：
                      <strong className="break-all text-[#202124]">
                        {displayEmail}
                      </strong>
                      ，核实后将于 <strong>48–72 小时内</strong> 完成署名补正、替换或移除。
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 第三部分：一键定制并下载 GitHub 合规文件 */}
        <section
          id="export-notices"
          aria-labelledby="export-heading"
          className="rounded-2xl border border-[#DADCE0] bg-[#FAF9F7] p-5 sm:p-8"
        >
          <div className="max-w-2xl">
            <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#1F7A54] uppercase">
              03 · EXPORT READY-TO-COMMIT FILES
            </p>
            <h2
              id="export-heading"
              className="mt-1.5 font-serif-editorial text-2xl font-semibold text-[#202124] sm:text-[28px]"
            >
              一键生成 GitHub 根目录开源声明文件
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#5F6368] sm:text-[13.5px]">
              填入你的姓名／组织与权利人联系邮箱，即可实时生成并下载{" "}
              <code>THIRD_PARTY_NOTICES.md</code>、<code>DATA-LICENSE.md</code>{" "}
              与 <code>LICENSE</code>（原仓根目录已同时预置标准版本）。
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#3C4043]">
                作者／开源组织名
              </label>
              <input
                type="text"
                value={noticeCfg.owner}
                onChange={(e) => updateCfg({ owner: e.target.value })}
                placeholder="例如：Zhang San"
                className="w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 py-2 text-xs text-[#202124] focus:border-[#1A5F9C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#3C4043]">
                联系／下架反馈邮箱
              </label>
              <input
                type="email"
                value={noticeCfg.email}
                onChange={(e) => updateCfg({ email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 py-2 text-xs text-[#202124] focus:border-[#1A5F9C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#3C4043]">
                GitHub 仓库链接
              </label>
              <input
                type="url"
                value={noticeCfg.repoUrl}
                onChange={(e) => updateCfg({ repoUrl: e.target.value })}
                placeholder="https://github.com/user/ban-siann"
                className="font-mono-num w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 py-2 text-xs text-[#202124] focus:border-[#1A5F9C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-[#3C4043]">
                版权年份
              </label>
              <input
                type="text"
                value={noticeCfg.year}
                onChange={(e) => updateCfg({ year: e.target.value })}
                placeholder="2026"
                className="font-mono-num w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 py-2 text-xs text-[#202124] focus:border-[#1A5F9C] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  { id: "notices", label: "THIRD_PARTY_NOTICES.md", icon: FileText },
                  { id: "data-license", label: "DATA-LICENSE.md", icon: Database },
                  { id: "mit", label: "LICENSE (MIT 源码)", icon: FileCode2 },
                ] as const
              ).map((doc) => {
                const active = exportDoc === doc.id;
                const Icon = doc.icon;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setExportDoc(doc.id)}
                    className={`font-mono-num inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                      active
                        ? "bg-[#1A5F9C] text-white"
                        : "border border-[#DADCE0] bg-white text-[#3C4043] hover:border-[#1A5F9C]/50"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{doc.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleCopy(exportDoc, exportPreview.content)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 font-medium text-[#202124] hover:border-[#202124]/40"
              >
                {copiedKey === exportDoc ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#1F7A54]" />
                    <span className="text-[#1F7A54]">已复制内容</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#5F6368]" />
                    <span>复制文本</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(exportPreview.filename, exportPreview.content)
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#202124] px-4 py-1.5 font-medium text-white hover:bg-[#3C4043]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>下载 {exportPreview.filename}</span>
              </button>
            </div>
          </div>

          <pre className="mt-4 max-h-[340px] overflow-auto whitespace-pre-wrap rounded-xl border border-[#DADCE0] bg-white p-4 font-mono-num text-[11.5px] leading-[1.75] text-[#202124]">
            {exportPreview.content}
          </pre>
        </section>

        {/* 第四部分：开源发布前 8 步合规自查清单 */}
        <section aria-labelledby="checklist-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#C98A00] uppercase">
                04 · PRE-RELEASE CHECKLIST
              </p>
              <h2
                id="checklist-heading"
                className="mt-1.5 font-serif-editorial text-2xl font-semibold text-[#202124] sm:text-[28px]"
              >
                开源推送（git push）前 8 步自查清单
              </h2>
            </div>
            <span
              className={`font-mono-num rounded-full border px-3.5 py-1 text-xs font-semibold ${
                doneCount === OPEN_SOURCE_CHECKLIST.length
                  ? "border-[#C6E4D4] bg-[#E8F4EE] text-[#155C3E]"
                  : "border-[#E8EAED] bg-[#FAF9F7] text-[#3C4043]"
              }`}
            >
              已完成 {doneCount} / {OPEN_SOURCE_CHECKLIST.length}
            </span>
          </div>

          <div className="mt-5 divide-y divide-[#E8EAED] rounded-2xl border border-[#DADCE0] bg-white">
            {OPEN_SOURCE_CHECKLIST.map((item) => {
              const checked = Boolean(checklist[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleCheck(item.id)}
                  className="flex w-full items-start gap-3.5 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F7]"
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1F7A54]" />
                  ) : (
                    <Square className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#9AA0A6]" />
                  )}
                  <div>
                    <div
                      className={`text-sm font-medium ${
                        checked
                          ? "text-[#70757A] line-through"
                          : "text-[#202124]"
                      }`}
                    >
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5F6368]">
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* 页脚 */}
      <footer className="border-t border-[#E8EAED] bg-[#FAF9F7]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#202124]">
            <FourDotMark size={5} />
            <span className="font-serif-editorial">
              闽声 Bân-siann · 致敬每一位守护母语与开放知识的人
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#202124] px-4 py-2 text-xs font-medium text-white hover:bg-[#3C4043]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返回主站</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-2 text-xs font-medium text-[#202124] hover:bg-[#F1F3F4]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>顶部</span>
            </button>
          </div>
        </div>
        <div className="spectrum-line h-[3px] w-full" aria-hidden="true" />
      </footer>
    </div>
  );
};
