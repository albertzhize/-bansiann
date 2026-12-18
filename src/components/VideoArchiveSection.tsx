import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Film, Play, Radio } from "lucide-react";
import {
  ACCENT_HEX,
  ACCENT_SOFT_BG,
  VIDEO_ARCHIVES,
  VIDEO_CATEGORIES,
  VideoCategory,
} from "../data/minnanData";
import { EditorialReveal, OPTICAL_EASE } from "./MotionPrimitives";

export const VideoArchiveSection: React.FC = () => {
  const [category, setCategory] = useState<VideoCategory>("all");
  const [activeId, setActiveId] = useState<string>(VIDEO_ARCHIVES[0].id);
  const [embedActive, setEmbedActive] = useState<boolean>(false);

  const visibleVideos = VIDEO_ARCHIVES.filter(
    (v) => category === "all" || v.category === category
  );
  const current =
    visibleVideos.find((v) => v.id === activeId) ?? visibleVideos[0];

  const handleSelectVideo = (id: string) => {
    setActiveId(id);
    setEmbedActive(false);
  };

  return (
    <section
      id="videos"
      className="scroll-mt-16 border-b border-[#E8EAED] bg-[#F8F9FA] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <EditorialReveal>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#C83E2B] uppercase">
                05 · AUDIOVISUAL ARCHIVE
              </p>
              <h2 className="mt-2.5 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[38px]">
                精选闽南话影像、课堂与非遗视频库
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.78] text-[#5F6368]">
                精选收录经联网核验的 8
                支公开纪实与学术视频，涵盖{" "}
                <span className="font-medium text-[#202124]">
                  UNESCO 泉州南音官方申遗影像
                </span>
                、北京大学语言学博士曾南逸教授{" "}
                <span className="font-medium text-[#202124]">
                  「易起学闽南语」系统语音课
                </span>
                、连读变调可视化教程及台湾、新加坡南音文化访谈。
              </p>
            </div>

            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="按主题筛选视频"
            >
              {VIDEO_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setEmbedActive(false);
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? "bg-[#202124] text-white"
                        : "border border-[#DADCE0] bg-white text-[#5F6368] hover:border-[#202124]/30 hover:text-[#202124]"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </EditorialReveal>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 主放映区 */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: OPTICAL_EASE }}
                className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-[#FAF9F7]"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#18191B]">
                  {embedActive ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}?rel=0&autoplay=1`}
                      title={current.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEmbedActive(true)}
                      className="group relative block h-full w-full text-left focus:outline-none"
                      aria-label={`播放视频：${current.title}`}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${current.youtubeId}/hqdefault.jpg`}
                        alt={current.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = "./images/nanyin-maritime.jpg";
                        }}
                        className="h-full w-full object-cover opacity-88 transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#202124]/80 via-[#202124]/25 to-[#202124]/15" />

                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="flex h-15 w-15 items-center justify-center rounded-full bg-white/95 text-[#C83E2B] shadow-xl transition-transform duration-300 group-hover:scale-110">
                          <Play className="ml-0.5 h-6 w-6 fill-current" />
                        </span>
                        <span className="mt-3 rounded-full bg-[#202124]/70 px-3.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                          点击加载 YouTube 播放器
                        </span>
                      </div>

                      <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs text-white/90">
                        <span className="font-medium">{current.creator}</span>
                        <span className="font-mono-num rounded bg-black/45 px-2 py-0.5 text-[11px]">
                          {current.year}
                        </span>
                      </div>
                    </button>
                  )}
                </div>

                <div className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${ACCENT_SOFT_BG[current.accent]}`}
                    >
                      {current.languageTag}
                    </span>
                    <a
                      href={current.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A5F9C] underline-offset-4 hover:underline"
                    >
                      <span>在 YouTube 新窗口观看</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <h3 className="mt-3 font-serif-editorial text-xl font-semibold leading-snug text-[#202124]">
                    <span translate="no">{current.title}</span>
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.8] text-[#5F6368]">
                    {current.summary}
                  </p>

                  <ul className="mt-4 space-y-1.5 border-t border-[#E8EAED] pt-4 text-[13px] text-[#3C4043]">
                    {current.keyTakeaways.map((tip) => (
                      <li key={tip} className="flex items-start gap-2">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: ACCENT_HEX[current.accent] }}
                        />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8EAED] bg-[#F8F9FA] px-4 py-2.5 text-xs text-[#5F6368]">
              <span className="inline-flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-[#C83E2B]" />
                若当前网络无法加载 YouTube 嵌入源，可前往国家语保工程平台观看无障碍方言真人采录视频：
              </span>
              <a
                href="https://zhongguoyuyan.cn/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#202124] underline-offset-4 hover:text-[#C83E2B] hover:underline"
              >
                <span>zhongguoyuyan.cn</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* 右侧片单列表 */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between px-1 pb-2.5 text-xs text-[#5F6368]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#202124]">
                <Film className="h-3.5 w-3.5 text-[#C83E2B]" />
                档案片单目录
              </span>
              <span className="font-mono-num">
                显示 {visibleVideos.length} / {VIDEO_ARCHIVES.length}
              </span>
            </div>

            <div className="max-h-[545px] space-y-2.5 overflow-y-auto pr-1">
              {visibleVideos.map((video) => {
                const isSelected = video.id === current.id;
                return (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => handleSelectVideo(video.id)}
                    className={`group flex w-full gap-3 rounded-xl border p-2.5 text-left transition-all ${
                      isSelected
                        ? "border-[#C83E2B]/50 bg-[#FFFBF9] shadow-xs"
                        : "border-[#E8EAED] bg-white hover:border-[#DADCE0] hover:bg-[#FAF9F7]"
                    }`}
                  >
                    <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-[#202124]">
                      <img
                        src={`https://i.ytimg.com/vi/${video.youtubeId}/mqdefault.jpg`}
                        alt={video.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = "./images/phonology-archive.jpg";
                        }}
                        className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
                      />
                      <span
                        className={`absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full ${
                          isSelected
                            ? "bg-[#C83E2B] text-white"
                            : "bg-black/65 text-white"
                        }`}
                      >
                        <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 py-0.5">
                      <div className="flex items-center gap-1.5 text-[10.5px] text-[#70757A]">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: ACCENT_HEX[video.accent] }}
                        />
                        <span className="truncate">{video.languageTag}</span>
                        <span className="ml-auto font-mono-num">{video.year}</span>
                      </div>
                      <h4 className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-[#202124]">
                        <span translate="no">{video.title}</span>
                      </h4>
                      <p className="mt-1 truncate text-[11px] text-[#5F6368]">
                        {video.creator}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
