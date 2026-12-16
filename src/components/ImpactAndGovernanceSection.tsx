import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Anchor, ExternalLink, Music2, Landmark } from "lucide-react";
import {
  ACCENT_HEX,
  DICTIONARY_ENTRIES_CHHOETAIGI,
  POPULATION_BY_REGION,
  SCHOLARS,
  SE_ASIA_HIGHLIGHTS,
} from "../data/minnanData";
import { EditorialReveal, ParallaxFrame } from "./MotionPrimitives";

type ChartMode = "population" | "dictionaries";

interface CustomTooltipProps {
  active?: boolean;
  payload?: {
    value: number;
    payload: {
      region?: string;
      note?: string;
      name?: string;
      exact?: string;
    };
  }[];
  mode: ChartMode;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  mode,
}) => {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="max-w-[240px] rounded-xl border border-[#DADCE0] bg-white px-3.5 py-2.5 text-xs shadow-lg shadow-[#202124]/8">
      <div className="font-semibold text-[#202124]">
        {mode === "population" ? row.region : row.name}
      </div>
      <div className="mt-1 flex items-center gap-2 text-[#5F6368]">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{
            backgroundColor: mode === "population" ? "#1A5F9C" : "#1F7A54",
          }}
        />
        <span className="font-mono-num font-semibold text-[#202124]">
          {mode === "population"
            ? `约 ${payload[0].value.toFixed(1)} 百万人`
            : row.exact}
        </span>
      </div>
      {mode === "population" && row.note && (
        <p className="mt-1 text-[11px] text-[#70757A]">{row.note}</p>
      )}
    </div>
  );
};

export const ImpactAndGovernanceSection: React.FC = () => {
  const [chartMode, setChartMode] = useState<ChartMode>("population");

  return (
    <section
      id="data"
      className="scroll-mt-16 border-b border-[#E8EAED] bg-[#FAF9F7] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <EditorialReveal>
          <div className="max-w-2xl">
            <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#1F7A54] uppercase">
              07 · DEMOGRAPHICS, SCHOLARS & LIVING HERITAGE
            </p>
            <h2 className="mt-2.5 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[38px]">
              全球分布数据、辞书规模与非遗活态
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.78] text-[#5F6368]">
              从环太平洋数千万使用者的地理版图，到开源辞书数据库中数十万笔数字化词条，再到入选联合国人类非遗的泉州南音清曲，闽南语始终是一门兼具学术厚度与海洋生命力的世界级语言。
            </p>
          </div>
        </EditorialReveal>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialReveal className="lg:col-span-7" delay={0.05}>
            <div className="flex h-full flex-col rounded-2xl border border-[#DADCE0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#202124]">
                    {chartMode === "population"
                      ? "主要国家与地区闽南语使用人口参考"
                      : "ChhoeTaigi 开源聚合经典辞书词条量"}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5F6368]">
                    {chartMode === "population"
                      ? "单位：百万人（约数估算，含泉漳片及东南亚潮汕社群）"
                      : "单位：千条词目（总计聚合 353,511 笔跨时代辞条）"}
                  </p>
                </div>

                <div className="inline-flex rounded-full border border-[#E8EAED] bg-[#F8F9FA] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setChartMode("population")}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      chartMode === "population"
                        ? "bg-white text-[#1A5F9C] shadow-2xs"
                        : "text-[#5F6368] hover:text-[#202124]"
                    }`}
                  >
                    使用人口
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode("dictionaries")}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      chartMode === "dictionaries"
                        ? "bg-white text-[#1F7A54] shadow-2xs"
                        : "text-[#5F6368] hover:text-[#202124]"
                    }`}
                  >
                    辞书词条量
                  </button>
                </div>
              </div>

              <div className="mt-6 h-[265px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartMode === "population" ? (
                    <BarChart
                      data={POPULATION_BY_REGION}
                      margin={{ top: 8, right: 8, left: -14, bottom: 4 }}
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke="#E8EAED"
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        dataKey="region"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#5F6368", fontSize: 11.5 }}
                        dy={6}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#70757A", fontSize: 11 }}
                        tickFormatter={(v) => `${v}M`}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(241, 243, 244, 0.7)" }}
                        content={<ChartTooltip mode="population" />}
                      />
                      <Bar
                        dataKey="millions"
                        fill="#1A5F9C"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={38}
                      />
                    </BarChart>
                  ) : (
                    <BarChart
                      data={DICTIONARY_ENTRIES_CHHOETAIGI}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                    >
                      <CartesianGrid
                        horizontal={false}
                        stroke="#E8EAED"
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#70757A", fontSize: 11 }}
                        tickFormatter={(v) => `${v}k`}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={118}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#3C4043", fontSize: 11 }}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(241, 243, 244, 0.7)" }}
                        content={<ChartTooltip mode="dictionaries" />}
                      />
                      <Bar
                        dataKey="entries"
                        fill="#1F7A54"
                        radius={[0, 6, 6, 0]}
                        maxBarSize={22}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>

              <p className="mt-4 text-[11.5px] text-[#70757A]">
                {chartMode === "population"
                  ? "资料口径参考：维基百科《闽南语》《东南亚福建话》及《联合早报》2022 公开报道（广义计入海南/雷州等全球约 7,000–8,000 万）。"
                  : "资料来源：ChhoeTaigi 官方开源数据库文档（github.com/ChhoeTaigi/ChhoeTaigiDatabase）。"}
              </p>
            </div>
          </EditorialReveal>

          <EditorialReveal className="lg:col-span-5" delay={0.1}>
            <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DADCE0] bg-[#FAF9F7] p-6">
              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="text-base font-semibold text-[#202124]">
                    东南亚华社闽南语通行度参考
                  </h3>
                  <span className="font-mono-num text-xs font-medium text-[#C83E2B]">
                    南洋福建话
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#5F6368]">
                  百年下南洋在马六甲海峡与吕宋岛留下高密度泉漳方言群落
                </p>

                <ul className="mt-6 space-y-4">
                  {SE_ASIA_HIGHLIGHTS.map((item) => (
                    <li key={item.name}>
                      <div className="flex items-baseline justify-between text-[13px]">
                        <span className="font-medium text-[#202124]">
                          {item.name}
                        </span>
                        <span className="font-mono-num font-semibold text-[#202124]">
                          {item.share.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8EAED]">
                        <div
                          style={{
                            width: `${item.share}%`,
                            backgroundColor: item.color,
                          }}
                          className="h-full rounded-full"
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-[#70757A]">
                        {item.note}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-6 border-t border-[#E8EAED] pt-3.5 text-[11.5px] leading-relaxed text-[#70757A]">
                注：上述为各地域历史人口普查或学术调查中之华族/福建籍口径比例；年轻世代多通晓双语至四语（华/英/马来/闽）。
              </p>
            </div>
          </EditorialReveal>
        </div>

        {/* 历代守护者与代表学者 */}
        <EditorialReveal delay={0.08}>
          <div className="mt-16 border-t border-[#E8EAED] pt-14">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h3 className="font-serif-editorial text-xl font-semibold tracking-tight text-[#202124] sm:text-2xl">
                  两百年音韵守护者与代表学者谱系
                </h3>
                <p className="mt-1 text-sm text-[#5F6368]">
                  从清代塾师刻版、近代田野辞书家到当代语言学教授与开源工程师
                </p>
              </div>
              <span className="font-mono-num text-xs text-[#70757A]">
                SCHOLARS & COMMUNITIES
              </span>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {SCHOLARS.map((person) => (
                <div
                  key={person.enName}
                  className="rounded-xl border border-[#E8EAED] bg-white p-5 transition-colors hover:border-[#DADCE0] hover:bg-[#FAF9F7]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: ACCENT_HEX[person.accent] }}
                    />
                    <h4 className="font-serif-editorial text-[16px] font-semibold text-[#202124]">
                      {person.name}
                    </h4>
                  </div>
                  <p className="mt-0.5 font-mono-num text-[11px] text-[#70757A]">
                    {person.enName}
                  </p>
                  <p
                    className="mt-2.5 text-xs font-medium"
                    style={{ color: ACCENT_HEX[person.accent] }}
                  >
                    {person.role}
                  </p>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#5F6368]">
                    {person.bio}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </EditorialReveal>

        {/* UNESCO 世界遗产与活态南音专题 */}
        <EditorialReveal delay={0.1}>
          <div className="mt-16 overflow-hidden rounded-2xl border border-[#DADCE0] bg-[#FAF9F7]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FCEBE8] px-3 py-1 text-xs font-medium text-[#9A2A1B]">
                  <Music2 className="h-3.5 w-3.5" />
                  UNESCO 人类非物质文化遗产 · 编号 00199
                </span>
                <h3 className="mt-4 font-serif-editorial text-2xl font-semibold tracking-tight text-[#202124] sm:text-[26px]">
                  丝竹更相和，执节者歌：泉州南音与海洋世遗
                </h3>
                <p className="mt-3 text-[14.5px] leading-[1.82] text-[#5F6368]">
                  2009 年联合国教科文组织将发源于泉州的南音列入人类非遗名录，称其为“中国东南沿海与东南亚闽南人的母国之声”。横抱曲项琵琶与竹制洞箫之间，跃动着千年不绝的泉州古韵。
                </p>

                <div className="mt-6 space-y-4 border-t border-[#E8EAED] pt-5">
                  <div className="flex items-start gap-3">
                    <Landmark className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#C83E2B]" />
                    <div>
                      <div className="text-sm font-semibold text-[#202124]">
                        六项 UNESCO 非遗共生生态
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#5F6368]">
                        泉州同城汇聚南音、闽南传统民居营造技艺、送王船、安溪铁观音、水密隔舱福船制造与福建木偶戏后继人才培养六大国际非遗项目。
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Anchor className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1A5F9C]" />
                    <div>
                      <div className="text-sm font-semibold text-[#202124]">
                        宋元中国 · 世界海洋商贸中心（2021）
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#5F6368]">
                        22 处世遗古迹串起古代刺桐港多宗教、多语种交融画卷，记录闽南话扬帆出海的历史原点。
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <a
                    href="https://ich.unesco.org/en/RL/nanyin-00199"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#202124] px-4.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#3C4043]"
                  >
                    <span>查阅 UNESCO 南音官方档案页</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <ParallaxFrame
                  src="./images/nanyin-maritime.jpg"
                  alt="临海木质清音亭内静置传统南音曲项琵琶与洞箫、远眺海港古塔的明亮摄影"
                  className="aspect-[16/10] w-full lg:aspect-auto lg:h-full"
                />
              </div>
            </div>
          </div>
        </EditorialReveal>
      </div>
    </section>
  );
};
