# 資料與語料授權說明（DATA-LICENSE）

> 維護者：[Your Name / Organization] ｜ 聯絡／下架回饋信箱：[your-email@example.com] ｜ 更新年份：2026

本專案 **「閩聲 Bân-siann」** 採取 **程式碼與資料分離授權（Code vs. Data Dual Licensing）** 原則：
- **原創程式碼**：依根目錄 `LICENSE`（MIT License）授權。
- **第三方辭書與語料索引資料**：各自完整保留上游原始著作權與創用 CC 授權條款，**不受 MIT 授權覆蓋**。因專案內含 `CC BY-NC-SA 3.0 TW`（非商業性）數位編修資料，**整體打包發行（含完整資料檔）僅限非商業性之教育、學習與學術研究用途**。

## 一、檔案對應授權總表

| 專案檔案路徑 | 包含資料來源 | 授權條款 | 主要義務與限制 |
| --- | --- | --- | --- |
| `public/data/moe-parallel.json` | 中華民國教育部《臺灣台語常用詞辭典》例句（9,457 句，經由 `g0v/moedict-data-twblg/uni/例句.csv`） | **CC BY-ND 3.0 TW**（格式轉換 CC0） | 須標示教育部來源；**禁止改作**原始例句與釋義；非官方服務 |
| `public/data/minnan-compounds.json` | 1. 教育部《臺灣台語常用詞辭典》詞目與 HoaBun 對照<br>2. `andreihar/taibun` 複合詞表（源自《台文華文線頂辭典》與 iTaigi） | **CC BY-ND 3.0 TW**（教育部條目）＋ **CC BY-SA 4.0**（taibun 衍生詞表） | 須標示來源；教育部條目禁止改作；SA 衍生資料須以相同方式分享 |
| `public/data/hanzi-atlas.json` | • `src="m"`（4,500 字）：教育部《臺灣台語常用詞辭典》<br>• `src="t"`（1,671 字）：《台日大辭典（台文譯本）》、《台文華文線頂辭典》、iTaigi<br>• `src="k"`（5,551 字）：1913《甘字典》（林俊育數位編修版）<br>• `src="s"`（40 字）：現代常用／化學元素讀音增補<br>• 普通話拼音索引：由 `pinyin-pro`（MIT）於建置期產生 | 混合（含 **CC BY-ND 3.0 TW**、**CC BY-SA 4.0**、**CC BY-NC-SA 3.0 TW**） | **因 `src="k"` 與 `src="t"` 含林俊育長老數位編修版，此檔整體受非商業性（NC）與相同方式分享（SA）限制** |
| `src/data/hanziMinnanInline.ts` | 1. 同上 11,762 字主讀音精簡索引<br>2. 2,650 組簡繁字對（源自 `opencc-js`） | 簡繁表 **Apache-2.0 / MIT**；單字主讀音沿用上述 **CC BY-NC-SA / BY-ND / BY-SA** | 同上，若需商業使用請剔除 `k`／`t` 來源條目並重新建置 |
| `src/data/minnanDictionary.ts` | 原創整理的日常常用語與短句對照（正字與臺羅遵循教育部公開拼音方案） | 程式碼結構 MIT；推薦漢字／臺羅系統依教育部公告規範 | 僅作雙語對照與教學參考 |
| `src/data/minnanPlaces.ts` | 台閩公開行政區劃、古地名考據與習讀臺羅彙整 | 原創彙編 CC BY-SA 4.0 | 參考維基百科（CC BY-SA 4.0）、地方志與公開語文資料 |
| `public/images/*.jpg` | 三幅 AI 生成之風格化建築與器物意象圖（無真實人物肖像與商標） | 僅作文化意象示意 | 非特定攝影師或古籍原件掃描；商用前請複核生成平台之服務條款 |

## 二、若下游開發者需要進行「商業使用」

在將本專案用於任何營利／商業服務前，您必須自行完成以下三項調整：
1. **移除非商業（NC）資料子集**：自 `hanzi-atlas.json` 與 `hanziMinnanInline.ts` 過濾移除 `src="k"`（甘字典數位編修版）與 `src="t"`（含台日大辭典台文譯本），或直接向林俊育長老／各著作權人取得商業授權。
2. **嚴守教育部 `CC BY-ND 3.0 TW` 條款**：完整保留教育部來源標示與「非官方服務」聲明，且不得改作原始釋義與音檔位元組。
3. **替換公開示範語音端點**：停止呼叫意傳科技免費公開示範網址 `hapsing.ithuan.tw/bangtsam`，改向意傳科技（https://ithuan.tw/）購買正式商用授權，或改串接您擁有商用授權的其他 TTS 引擎。

## 三、各授權條款全文連結
- CC BY-ND 3.0 TW：https://creativecommons.org/licenses/by-nd/3.0/tw/
- CC BY-NC-SA 3.0 TW：https://creativecommons.org/licenses/by-nc-sa/3.0/tw/
- CC BY-SA 4.0：https://creativecommons.org/licenses/by-sa/4.0/deed.zh_TW
- CC0 1.0：https://creativecommons.org/publicdomain/zero/1.0/deed.zh_TW


公益升级版额外参考 WikiHan、Unihan，详见 EXTRA-NOTICES.txt。保留原有非商业使用限制。
