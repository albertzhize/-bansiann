import {everyday} from "./everyday";
// Each row is source, grammatical role, standard and optional conversational form.
// Candidate fields are Han | Tâi-lô | Chinese usage | English usage.
export const rules = `
请提前准备;短语;請提前準備|tshiánn thê-tsîng tsún-pī;請代先準備|tshiánn tāi-sing tsún-pī
这趟;数量;這逝|tsit tsuā|指这一次出行|This trip
那趟;数量;彼逝|hit tsuā|指那一次出行|That trip
一趟;数量;一逝|tsi̍t tsuā|一次往返或出行|One trip
趟;量词;逝|tsuā|计算出行次数|Counter for journeys
行程;名词;行程|hîng-tîng|出行安排|Itinerary
提前;副词;提前|thê-tsîng;代先|tāi-sing
请问;短语;請問|tshiánn-mn̄g
不要下车;短语;莫落車|mài lo̍h-tshia|提醒别人别下车|A warning to stay on board;毋愛落車|m̄ ài lo̍h-tshia|本人不想下车|Do not wish to get off
不可以;短语;袂使|bē-sái
还没;副词;猶未|iáu-buē
两张;数量;兩張|nn̄g tiunn
网站;名词;網站|bāng-tsām
想法;名词;想法|siūnn-huat
人工智能;名词;人工智慧|jîn-kang tì-huī
新闻报道;名词;新聞報導|sin-bûn pò-tō
网络;名词;網路|bāng-lōo
打电话;动词;拍電話|phah tiān-uē
结账;动词;結數|kiat-siàu
点菜;动词;點菜|tiám-tshài
一举两得;成语;一舉兩得|it-kí lióng-tik
一心一意;成语;一心一意|it-sim it-ì
一言为定;成语;一言為定|it-giân uî-tīng
厦门大学;地名;廈門大學|Ē-mn̂g Tāi-ha̍k
台北车站;地名;臺北車站|Tâi-pak tshia-tsām;臺北車頭|Tâi-pak tshia-thâu
各位;称呼;各位|kok-uī|正式称呼|Formal address;逐家|ta̍k-ke|面向大家|Everyone
旅客;名词;旅客|lí-kheh|交通、出行通用|Travellers in public announcements;出門人|tshut-mn̂g-lâng|泛指在外旅行的人|Someone away from home;乘客|sîng-kheh|特指搭乘交通工具的人|Passenger on board
下一站;短语;下一站|ē tsi̍t tsām|按车站顺序报站|Next stop in a sequence;後一站|āu tsi̍t tsām|口语中的后一站|Conversational next stop
上一站;短语;上一站|siōng tsi̍t tsām|前一站|Previous stop;頂一站|tíng tsi̍t tsām|口语|Conversational
下一班;短语;下一班|ē tsi̍t pan
终点站;名词;終點站|tsiong-tiám-tsām
火车站;名词;火車站|hué-tshia-tsām;火車頭|hué-tshia-thâu
车站;名词;車站|tshia-tsām|交通设施|Station;車頭|tshia-thâu|日常说的车站|Everyday station name;驛頭|ia̍h-thâu|较传统的说法|Traditional usage
站;名词;站|tsām|停靠点或站名后缀|Stop or station suffix;徛|khiā|站立动作|Stand upright
站立;动词;徛|khiā
站起来;动词;徛起來|khiā khí-lâi
站着;动词;徛咧|khiā--leh
站住;动词;徛咧|khiā--leh
站在;动词;徛佇|khiā tī
站好;动词;徛好|khiā hó
进站;动词;入站|ji̍p-tsām
到站;动词;到站|kàu-tsām
转乘;动词;轉乘|tsuán-sîng;換車|uānn-tshia
换乘;动词;轉乘|tsuán-sîng;換車|uānn-tshia
上车;动词;上車|tsiūnn-tshia
下车;动词;落車|lo̍h-tshia
乘客;名词;乘客|sîng-kheh;搭客|tah-kheh
旅人;名词;旅客|lí-kheh;出外人|tshut-guā-lâng
游客;名词;遊客|iû-kheh;遊覽客|iû-lám-kheh
客人;名词;人客|lâng-kheh
请注意;短语;請注意|tshiánn tsù-ì;請斟酌|tshiánn tsim-tsiok
注意;动词;注意|tsù-ì;斟酌|tsim-tsiok
请准备;短语;請準備|tshiánn tsún-pī
列车;名词;列車|lia̍t-tshia;火車|hué-tshia
抵达;动词;抵達|tí-ta̍t;到|kàu
即将;副词;即將|tsik-tsiong;咧欲|teh beh
厦门;地名;廈門|Ē-mn̂g
厦门北;地名;廈門北|Ē-mn̂g Pak
泉州;地名;泉州|Tsuân-tsiu
漳州;地名;漳州|Tsiang-tsiu
台北;地名;臺北|Tâi-pak
台南;地名;臺南|Tâi-lâm
高雄;地名;高雄|Ko-hiông
金门;地名;金門|Kim-mn̂g
机场;名词;機場|ki-tiûnn;飛機場|hui-ki-tiûnn
酒店;名词;飯店|pn̄g-tiàm|住宿场所|Hotel accommodation;旅館|lí-kuán|旅宿场所|Lodging
今天;时间;今仔日|kin-á-ji̍t
明天;时间;明仔載|bîn-á-tsài
昨天;时间;昨昏|tsa-hng
上午;时间;頂晡|tíng-poo
下午;时间;下晡|ē-poo;下晡時|ē-poo-sî
下个月;时间;後個月|āu-kòo-gue̍h;後月日|āu-gue̍h-ji̍t
下星期;时间;後禮拜|āu lé-pài
下周;时间;後禮拜|āu lé-pài
下一次;时间;後一擺|āu tsi̍t pái
下雨;动词;落雨|lo̍h-hōo
楼下;方位;樓腳|lâu-kha
楼上;方位;樓頂|lâu-tíng
放下;动词;放落|pàng-lo̍h|放低物件|Put something down;放下|pàng-hē|放下心事|Let go of a worry
下班;动词;下班|hā-pan;落班|lo̍h-pan
现在;时间;現在|hiān-tsāi;這陣|tsit-tsūn
早安;问候;早安|tsá-an
你好;问候;你好|lí hó
谢谢;问候;多謝|to-siā;感謝|kám-siā
再见;问候;再會|tsài-huē
没关系;短语;無要緊|bô iàu-kín
吃饱了吗;短语;食飽未|tsia̍h-pá--buē
吃饭;动词;食飯|tsia̍h-pn̄g
喝茶;动词;啉茶|lim tê
喝水;动词;啉水|lim tsuí
朋友;名词;朋友|pîng-iú;朋友仔|pîng-iú-á
我爱你;短语;我愛你|guá ài lí
我想你;短语;我想你|guá siūnn lí
不知道;短语;毋知|m̄ tsai
不想;短语;毋想|m̄ siūnn;無想欲|bô siūnn-beh
不要;动词;莫|mài|劝阻对方|Telling someone not to;毋愛|m̄ ài|不想要|Do not want
在哪里;短语;佇佗位|tī tó-uī
怎么走;短语;按怎行|án-tsuánn kiânn
有没有;短语;有無|ū-bô
可以吗;短语;敢會使|kám ē-sái
多少钱;短语;偌濟錢|guā tsē tsînn
商店;名词;商店|siong-tiàm;店仔|tiàm-á
购买;动词;購買|kòo-bé;買|bé
手机;名词;手機|tshiú-ki
电脑;名词;電腦|tiān-náu
小说;名词;小說|siáu-suat|文学作品|A work of fiction
新颖;形容词;新穎|sin-íng|构想或方法新鲜|An original idea;新奇|sin-kî|不寻常|Novel or unusual
新闻;名词;新聞|sin-bûn;新聞|sin-ûn
广播;名词;廣播|kóng-pò;放送|hòng-sàng
门口;名词;門口|mn̂g-kháu;門跤口|mn̂g-kha-kháu
接下来;短语;接落來|tsiap--lo̍h-lâi;續落來|suà--lo̍h-lâi
两个人;数量;兩个人|nn̄g ê lâng
四张票;数量;四張票|sì tiunn phiò
三点;时间;三點|sann tiám
六点半;时间;六點半|la̍k tiám puànn
八点;时间;八點|peh tiám
`.trim()
export const bilingual=[
 ...everyday.filter(word=>word.en).map(({en,zh,han})=>[en,zh,han]),
 ["Where is the restroom","洗手间在哪里","便所佇佗位"],
 ["Where is the subway station","地铁站在哪里","地鐵站佇佗位"],
 ["How much is the ticket","车票多少钱","車票偌濟錢"],
 ["Where is the bus stop","公交车站在哪里","公車站佇佗位"],
 ["Hello","你好","你好"],["Thank you","谢谢","多謝"],["Have you eaten yet","吃饱了吗","食飽未"],["Good morning","早安","早安"],["I love you","我爱你","我愛你"],["Goodbye","再见","再會"],["Next stop","下一站","下一站"],["Passenger","乘客","乘客"],["Train station","火车站","火車站"],["Drink tea","喝茶","啉茶"],
 ["Next station","下一站","後一站"],["Traveller","旅客","旅客"],["The next stop is Xiamen Station","下一站是厦门站","下一站是廈門站"],["The next station is Xiamen Station","下一站是厦门站","後一站是廈門站"],["Passengers, the next stop is Xiamen Station","各位旅客，下一站是厦门站","各位旅客，下一站是廈門站"],["Novel","小说","小說"],["A novel idea","新颖的想法","新穎的想法"],["I'm drinking tea","我在喝茶","我咧啉茶"]
]

