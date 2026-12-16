# 鳴謝與第三方授權聲明（THIRD-PARTY NOTICES）

**專案名稱**：閩聲 Bân-siann — 閩南話聲音檔案、雙向譯讀與音韻研究  
**維護者**：[Your Name / Organization]（2026）  
**倉庫位址**：https://github.com/<your-username>/<your-repo>  
**權利人聯絡與下架回饋信箱**：[your-email@example.com]

本專案得以完成，深切感謝無數閩南語／台語前輩學者、辭書編修者、錄音發音人、文化傳承藝師與開源社群志工數十年來的無私耕耘。謹依各上游授權條款完整署名如下。

> **非官方與免責聲明**：本專案為獨立之開源學習與文化展示網站，與中華民國教育部、中國教育部／國家語委、中央研究院、聯合國教科文組織（UNESCO）、g0v 零時政府、ChhoeTaigi、意傳科技、陽明交通大學 SARC、中央大學、Google、Meta 等機構或企業**無任何隸屬、贊助、合作或官方背書關係**。文中所提及之所有商標、機構名稱與影音作品版權均歸其各自權利人所有。

---

## 一、辭書與語料資料庫（詳見 `DATA-LICENSE.md`）

### 《臺灣台語常用詞辭典》（原名《臺灣閩南語常用詞辭典》）
- **權利人／原著**：中華民國教育部（Ministry of Education, R.O.C.）
- **整理與貢獻者**：教育部國語推行委員會／終身教育司編纂團隊；數位整理經由 ChhoeTaigi 與 g0v/moedict-data-twblg
- **授權條款**：CC BY-ND 3.0 TW（https://creativecommons.org/licenses/by-nd/3.0/tw/）
- **使用範圍**：單字／詞目讀音、詞目對應華語、9,457 句完整例句與線上釋義呈現。
- **官方來源**：https://sutian.moe.edu.tw/
- **備註**：允許非商業與商業使用，但須明確標示中華民國教育部來源且「不得改作」辭典原文釋義或修改原始音檔內容；華語對照表取自 g0v/moedict-data-twblg 公開整理版（格式轉換 CC0）。

### ChhoeTaigi 找台語資料庫（「台文雞絲麵」計畫）
- **權利人／原著**：ChhoeTaigi 找台語計畫與各原始辭書著作權人
- **整理與貢獻者**：HêBí 及 ChhoeTaigi 數位化校對社群
- **授權條款**：分檔維持原授權（Mixed）（https://github.com/ChhoeTaigi/ChhoeTaigiDatabase/blob/master/README.md）
- **使用範圍**：提供 Unicode 白話字／臺羅雙標準化 CSV 資料管線。註：本專案僅提取教育部辭典、台日大辭典、台華線頂典、甘字典與 iTaigi，未打包 Maryknoll 與 Embree 辭典。
- **官方來源**：https://github.com/ChhoeTaigi/ChhoeTaigiDatabase
- **備註**：ChhoeTaigi 為聚合資料庫，各子典授權獨立計算，請逐一核對下方個別條目。

### 1913《廈門音新字典（甘字典）》數位編修版
- **權利人／原著**：原著：甘為霖（William Campbell, 1913）；數位編修：林俊育（Lîm Chùn-io̍k）長老
- **整理與貢獻者**：經由台語信望愛與 ChhoeTaigi 整理為 CSV
- **授權條款**：CC BY-NC-SA 3.0 TW（https://creativecommons.org/licenses/by-nc-sa/3.0/tw/）
- **使用範圍**：補齊教育部常用字以外之古籍、詩詞與生僻傳統漢字廈門音讀音。
- **官方來源**：https://github.com/ChhoeTaigi/ChhoeTaigiDatabase
- **備註**：重要提醒：雖 1913 年原始紙本因年代久遠已進入公有領域，但林俊育長老數位化與臺羅編修版採 CC BY-NC-SA 3.0 TW（非商業性）。若您需要將本專案用於商業營利，請過濾移除 src='k' 資料或另洽權利人授權。

### 1932《台日大辭典（台文譯本）》
- **權利人／原著**：原著：小川尚義（臺灣總督府，1931–1932）；台文翻譯編修：林俊育（Lîm Chùn-io̍k）長老
- **整理與貢獻者**：台語信望愛站（fhl-net）與 ChhoeTaigi 公開整理
- **授權條款**：CC BY-NC-SA 3.0 TW（https://creativecommons.org/licenses/by-nc-sa/3.0/tw/）
- **使用範圍**：用於補充教育部辭典未列單字之閩南語對齊讀音，未轉載其完整詞條解說或例句本文。
- **官方來源**：https://github.com/fhl-net/Lim-Chun-iok_2008_Tai-jip-Tua-su-tian
- **備註**：重要提醒：台文譯本數位版採 CC BY-NC-SA 3.0 TW（非商業性）。商業發行前須移除 src='t' 條目或取得原編修者書面授權。

### 《台文華文線頂辭典》
- **權利人／原著**：基礎資料：鄭良偉（Tēⁿ Liông-úi）教授；增補編修：楊允言（Iûⁿ Ún-giân）教授及志工
- **整理與貢獻者**：經由 ChhoeTaigi 公開釋出
- **授權條款**：CC BY-SA 4.0（https://creativecommons.org/licenses/by-sa/4.0/deed.zh_TW）
- **使用範圍**：用於補齊現代多字複合詞連讀臺羅讀音與少數未收錄單字。
- **官方來源**：https://github.com/ChhoeTaigi/ChhoeTaigiDatabase
- **備註**：允許分享與改作（含商用），但衍生之資料檔須維持相同 CC BY-SA 4.0 授權並保留原作者署名。

### iTaigi 愛台語華台對照典
- **權利人／原著**：g0v 零時政府萌典延伸專案及全體 iTaigi 群眾貢獻者
- **整理與貢獻者**：由意傳科技（ÌTHUÂN）長期維運主機與社群服務
- **授權條款**：CC0 1.0 公眾領域貢獻宣告（https://creativecommons.org/publicdomain/zero/1.0/deed.zh_TW）
- **使用範圍**：補充當代生活詞彙與新詞臺羅對照。
- **官方來源**：https://itaigi.tw/about
- **備註**：辭典內容採 CC0 釋出，雖不強制法律署名，仍誠摯致謝所有參與投票與建詞的母語志工。

### Taibun.js 詞彙表 & OpenCC 簡繁轉換表
- **權利人／原著**：Andrei Harbachov（taibun）；BYVoid / The nk2028 Project（opencc-js）
- **整理與貢獻者**：Samuel Jen 等開源貢獻者
- **授權條款**：CC BY-SA 4.0 / Apache-2.0（https://github.com/andreihar/taibun.js）
- **使用範圍**：提供跨簡繁標準轉換能力與高頻多字詞書面／口語臺羅讀音。
- **官方來源**：https://github.com/nk2028/opencc-js
- **備註**：OpenCC 為 Apache-2.0／MIT；taibun 程式碼為 MIT，其內附詞彙資料為 CC BY-SA 4.0。

---

## 二、執行期呼叫之外部公開 API 與語音服務

- **g0v 萌典（Moedict）公開辭典 JSON API**（g0v 萌典社群（Audrey Tang 唐鳳及維護者））
  - 端點：`https://www.moedict.tw/t/*.json · /api/a/*.json`
  - 條款／授權：程式 CC0 1.0 · 辭典內容 CC BY-ND 3.0 TW
  - 說明：瀏覽器端即時按需查詢（CORS 公開端點），僅快取於單次頁面記憶體中。 請維持原貌呈現教育部釋義與例句，並避免對萌典 Worker 進行高併發爬蟲抓取。
  - 連結：https://github.com/g0v/moedict.tw
- **g0v 萌典 Cloudflare R2 教育部台語音檔 CDN**（託管：g0v 萌典社群 · 錄音著作權：中華民國教育部）
  - 端點：`https://r2-assets.moedict.tw/audio/t/{id}.mp3`
  - 條款／授權：CC BY-ND 3.0 TW
  - 說明：瀏覽器直接串流播放原檔，本專案原始碼與 dist 內未打包、未重製、未散布任何官方 MP3/WAV 檔案。 依 CC BY-ND 3.0 TW 條款，僅供串流原音播放，勿將音檔二次打包剪輯後重新分發。
  - 連結：https://sutian.moe.edu.tw/zh-hant/siongkuantsuguan/
- **意傳科技「台灣媠聲 SuiSiann」公開示範語音合成**（意傳科技股份有限公司（ÌTHUÂN KHOKI）· 語料發音人：王秀容老師）
  - 端點：`https://hapsing.ithuan.tw/bangtsam`
  - 條款／授權：公開示範服務（語料 SuiSiann 0.2.1 採 CC BY-SA 4.0）
  - 說明：由使用者主動點擊朗讀後，瀏覽器端將純標準臺羅 KIP 送往公開端點即時串流播放（本站已內建約每分鐘 3 段之客戶端節流冷卻與重播快取）。 重要提醒：此端點為意傳科技免費公開示範服務，具單 IP 限流且隨時可能調整政策。若您的開源部署面向大量公眾流量或任何商業用途，請務必事先聯繫意傳科技（ithuan.tw）取得正式授權或付費 API！
  - 連結：https://suisiann.ithuan.tw/
- **英語 → 簡體中文線上橋接端點（Google Translate gtx / MyMemory）**（Google LLC（非商業公開客戶端端點）／ Translated S.r.l.（MyMemory 公開翻譯記憶庫））
  - 端點：`translate.googleapis.com/translate_a/single · api.mymemory.translated.net/get`
  - 條款／授權：各自第三方服務條款（僅於選擇 English 模式時按需呼叫）
  - 說明：僅在使用者切換「English → 中文 → 閩南話」或輸入英文單字查詞、且未命中本地精選句與快取時，由瀏覽器端直連取得簡體中文橋接譯文（斷網自動改用本地詞表，亦可隨時手動修改中文）。 上述端點皆屬免費公開服務，具流量配額限制；若用於高併發或商業部署，請改接官方付費 Google Cloud Translation API、DeepL API 或您自架之開源模型。
  - 連結：https://mymemory.translated.net/doc/spec.php
- **可選第三方／本機語義大模型端點（BYOK）**（使用者自行選擇（如本機 Ollama、DeepSeek、SiliconFlow、OpenAI））
  - 端點：`預設未啟用；僅在使用者主動點擊「AI 精譯」時發起請求`
  - 條款／授權：依使用者所選模型與服務商條款（如 Gemma Terms / Llama 2 / 各 API ToS）
  - 說明：純瀏覽器端直連，本專案無後端伺服器，亦不收集、轉發或留存任何 API 金鑰與輸入文本。 請使用者自行遵守所連接之模型權重授權（例如 SARC-Taigi-LLM 受 Gemma Terms of Use 約束）。
  - 連結：https://github.com/taigikeyboard/SARC-Taigi-LLM
- **瀏覽器原生 Web Audio API & Web Speech Recognition**（W3C 標準介面（本機端執行））
  - 端點：`離線本機執行（語音辨識依瀏覽器供應商實作）`
  - 條款／授權：W3C 標準 · 本站合成程式碼原創
  - 說明：Web Audio API 負責五度標調共振峰合成與防破音限幅增益；SpeechRecognition 僅在使用者按下「語音輸入」時呼叫。 全站零呼叫普通話 window.speechSynthesis 語音輸出。
  - 連結：https://www.w3.org/TR/webaudio/

---

## 三、嵌入播放之公開 YouTube 影像（未下載／未鏡像）

以下影片僅於使用者主動點擊後，透過 YouTube 隱私增強模式（`youtube-nocookie.com`）嵌入播放，完整著作權歸屬各原創頻道：

- **UNESCO 官方申遗影像：泉州南音（Nanyin）** — UNESCO · 泉州市文化局 (2008/2009)（2009）｜https://www.youtube.com/watch?v=x0EXIrADaIU
- **易起学闽南语｜声调第一课（系统语音课）** — 说咱闽南话团队 · 曾南逸 博士（2019）｜https://www.youtube.com/watch?v=LuW80dyVbWM
- **Tones and Tone Sandhi 變調 Piàn-tiàu 声调与变调基础** — Spoken Taiwanese & Hokkien Linguistics（2015）｜https://www.youtube.com/watch?v=5tHIxszmpiI
- **易起学闽南语｜声调第五课：古入声（阴入与阳入）** — 说咱闽南话团队 · 曾南逸 博士（2019）｜https://www.youtube.com/watch?v=xrcxZNAQ6MM
- **易起学闽南语｜声母第一课（十五音声母入门）** — 说咱闽南话团队 · 曾南逸 博士（2020）｜https://www.youtube.com/watch?v=YQtpdFgzWHE
- **世界遗产泉州：红砖古厝、南音与活态声景（Heritage So Young）** — UNESCO × 中国传媒大学青年田野团队（2023）｜https://www.youtube.com/watch?v=GdKRVcNGFWg
- **臺灣閩南話：四大腔調與語言文化巡禮** — 侨务文化纪实短片（2016）｜https://www.youtube.com/watch?v=fpBTIMaY-dI
- **南洋清音：新加坡湘灵音乐社谈南音与《九歌·意象》** — Esplanade 新加坡滨海艺术中心（2015）｜https://www.youtube.com/watch?v=OHI5LJQGJ_8

---

## 四、致謝參考之 GitHub 語義研究專案（僅理念借鏡與連結導覽）

- **taigikeyboard/SARC-Taigi-LLM**（阳明交通大学 SARC 语音 AI 中心，Gemma Terms）— 已内置本机 Ollama 一键直连预设，支持直接调用语义精译。｜https://github.com/taigikeyboard/SARC-Taigi-LLM
- **lbh0830/TW-Hokkien-LLM**（台湾中央大学研究团队（arXiv:2403.12024），MIT / Llama-2）— 采用「AI 先做语义译成台语汉字 → 本站 5.3 万词确定性转臺羅／POJ」两段管线。｜https://github.com/lbh0830/TW-Hokkien-LLM
- **heisenberg7299/taigi-mt-project**（低资源华台机器翻译开源研究，Open Source）— 在 AI 精译阶段自动以占位符锁定 161 处台闽地名，译后原样还原并留原音。｜https://github.com/heisenberg7299/taigi-mt-project
- **AlanCh29/language-confussion**（基于 MOE 16,879 平行例句研究，Research）— 在本站译文底部内置轻量「台语地道度检测」，实时标出残留华语词并附替换建议。｜https://github.com/AlanCh29/language-confussion
- **tddschn/mandarin-to-hokkien-translation-prompt-builder**（tddschn，MIT）— 内置「一键复制 RAG 精译提示词」，零 API Key 即可注入词典与例句贴给任意 AI。｜https://github.com/tddschn/mandarin-to-hokkien-translation-prompt-builder
- **whiai/translate-hokkien**（whiai，Open Source）— 已直接纳入 9,457 句台湾教育部官方完整平行例句，毫秒检索 Top-K Few-Shot。｜https://github.com/whiai/translate-hokkien
- **taigikeyboard/taigi-corpus**（taigikeyboard 开源社群，多源开放授权）— 本站已同步整合其中教育部辞典、甘字典、台日大辞典与官方例句库。｜https://github.com/taigikeyboard/taigi-corpus

---

## 五、外部公共檔案與導覽連結（未抓取／未鏡像）

- **中國語言資源保護工程採錄展示平台**（中國教育部 · 國家語言文字工作委員會）— 純外部導覽連結，未抓取或鏡像音視頻｜https://zhongguoyuyan.cn/
- **教育部臺灣台語常用詞辭典官網**（中華民國教育部）— 查詞跳轉與 CC BY-ND 3.0 TW 資料來源｜https://sutian.moe.edu.tw/
- **UNESCO 非物質文化遺產：泉州南音（00199）**（聯合國教科文組織（UNESCO））— 官方檔案索引連結與公開事實摘要｜https://ich.unesco.org/en/RL/nanyin-00199
- **Meta AI — Universal Speech Translator (Hokkien)**（Meta AI（ACL 2023））— 學術論文公開成果簡介與外鏈｜https://ai.meta.com/blog/ai-translation-hokkien/
- **ChhoeTaigi 找台語線上辭典**（ChhoeTaigi 找台語計畫）— 跨辭書查詞外鏈與 CSV 資料彙整源｜https://chhoe.taigi.info/
- **iTaigi 愛台語群眾辭典**（g0v / 意傳科技維運）— 新詞外鏈與 CC0 詞彙貢獻源｜https://itaigi.tw/
- **Forvo 閩南語母語發音詞典**（Forvo Media SL）— 純外部發音參考連結｜https://forvo.com/languages/nan/
- **古音小鏡 · 漢語字音地理分布**（古音小鏡專案）— 純外部學術工具導覽連結｜http://www.kaom.net/si_word.php
- **潮州音字典 & 台語信望愛史料文庫**（潮州音字典 / 信望愛資訊文化藝術基金會）— 純外部史料與姊妹方言連結｜https://taigi.fhl.net/loa/loa18.html

---

## 六、開源軟體相依套件（19 項）

| 套件名稱 | 版本 | 類型 | 授權條款（SPDX） | 作者／維護組織 | 專案網址 |
| --- | --- | --- | --- | --- | --- |
| react | 19.2.6 | runtime | MIT | Meta Platforms, Inc. | https://react.dev/ |
| react-dom | 19.2.6 | runtime | MIT | Meta Platforms, Inc. | https://react.dev/ |
| framer-motion | 15.0.2 | runtime | MIT | Matt Perry / Framer | https://www.framer.com/motion/ |
| lucide-react | 1.90.0 | runtime | ISC | Eric Fennis & Lucide Contributors | https://lucide.dev/ |
| recharts | 3.11.3 | runtime | MIT | Recharts Group | https://recharts.org/ |
| clsx | 2.1.1 | runtime | MIT | Luke Edwards | https://github.com/lukeed/clsx |
| tailwind-merge | 3.4.0 | runtime | MIT | Dany Castillo | https://github.com/dcastil/tailwind-merge |
| opencc-js | 1.4.2 | runtime | MIT AND Apache-2.0 | The nk2028 Project / BYVoid | https://github.com/nk2028/opencc-js |
| taibun | 1.1.3 | runtime | MIT（詞庫 CC BY-SA 4.0） | Andrei Harbachov | https://github.com/andreihar/taibun.js |
| vite | 7.3.7 | build | MIT | Evan You & Vite Contributors | https://vite.dev/ |
| @vitejs/plugin-react | 5.1.1 | build | MIT | Evan You & Contributors | https://github.com/vitejs/vite-plugin-react |
| vite-plugin-singlefile | 2.3.0 | build | MIT | Richard Tallent | https://github.com/richardtallent/vite-plugin-singlefile |
| tailwindcss | 4.1.17 | build | MIT | Tailwind Labs, Inc. | https://tailwindcss.com/ |
| @tailwindcss/vite | 4.1.17 | build | MIT | Tailwind Labs, Inc. | https://tailwindcss.com/ |
| typescript | 5.9.3 | build | Apache-2.0 | Microsoft Corporation | https://www.typescriptlang.org/ |
| pinyin-pro | 3.29.5 | build | MIT | zh-lx | https://github.com/zh-lx/pinyin-pro |
| @types/node | 22.19.17 | build | MIT | DefinitelyTyped Contributors | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @types/react | 19.2.7 | build | MIT | DefinitelyTyped Contributors | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @types/react-dom | 19.2.3 | build | MIT | DefinitelyTyped Contributors | https://github.com/DefinitelyTyped/DefinitelyTyped |

---

## 七、字型與視覺意象素材

### 網頁字型（經由 Google Fonts 載入）
- **Plus Jakarta Sans**（Tokotype Foundry）— SIL Open Font License 1.1 (OFL-1.1)｜https://fonts.google.com/specimen/Plus+Jakarta+Sans
- **Noto Sans SC（思源黑體簡體）**（Google & Adobe）— SIL Open Font License 1.1 (OFL-1.1)｜https://fonts.google.com/noto/specimen/Noto+Sans+SC
- **Noto Serif SC（思源宋體簡體）**（Google & Adobe）— SIL Open Font License 1.1 (OFL-1.1)｜https://fonts.google.com/noto/specimen/Noto+Serif+SC
- **JetBrains Mono**（JetBrains s.r.o.）— SIL Open Font License 1.1 (OFL-1.1)｜https://fonts.google.com/specimen/JetBrains+Mono

### AI 生成風格化意象配圖
- `public/images/minnan-courtyard.jpg` — 閩南紅磚古厝與現代展館意象圖
- `public/images/phonology-archive.jpg` — 朱墨線裝韻書、音叉與光學三稜鏡意象圖
- `public/images/nanyin-maritime.jpg` — 臨海清音亭南音曲項琵琶與洞簫意象圖

以上圖片為 AI 生成之風格化文化示意圖，不含真實人物肖像、第三方商標或古籍原件掃描。

---

## 八、隱私聲明與權利人快速下架機制（Notice & Takedown）

1. **隱私保護**：本網站為純前端應用，無自有後端追蹤伺服器。您的翻譯歷史、語音量偏好、合規自查勾選狀態以及可選的自備 AI 模型 API 金鑰，**僅儲存於您本機瀏覽器的 `localStorage` 中**。
2. **侵權回饋與下架承諾**：若您為上述任何詞條、音檔、影片、資料或連結之著作權人，認為本站之引用、標示或嵌入方式有欠妥適或侵犯您的合法權益，請致信 **[your-email@example.com]** 或於專案 GitHub 開立 Issue，並註明相關項目與證明資訊。我們將於收到通知後儘速核實，於 **48–72 小時內** 補正署名、更換連結或移除該項內容。
3. **本文件非正式法律意見**：本聲明係依各上游公開授權文件盡力彙整編寫；若涉及商業部署或跨境合規需求，請另行諮詢專業智慧財產權律師。
