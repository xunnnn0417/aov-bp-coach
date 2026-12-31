/* 語音模式：Voice.parse 是純函式（可在 node 測試），Voice.create 才會碰瀏覽器的語音辨識。 */
(function (root) {
  'use strict';

  // 拼音小表（不含聲調；簡體字形）：「拼音+同音字」用 | 分開。先把字轉成簡體再查。
  const PY_TABLE = 'a啊阿|ai哀哎唉嗳埃挨捱暧欸爱瑷癌皑矮碍艾蔼隘霭|an俺安岸庵按暗案氨胺菴谙铵鞍鹌黯|ang昂盎肮|ao傲凹嗷奥媪懊拗敖澳熬翱聱袄遨鏖鳌|ba八叭吧坝巴扒把拔捌灞爸疤笆罢耙芭跋霸靶|bai䙓佰拜摆擘柏白百稗败|ban伴办半坂姅扮扳拌搬斑板版班瓣瘢绊舨般钣颁|bang傍帮梆棒榜磅绑膀蚌谤邦镑|bao保包堡宝报抱暴爆胞苞葆薄褒褓豹鑤铇雹饱鲍|bei倍北卑备孛悖悲惫揹杯焙狈碑背蓓被贝辈邶钡陂|ben奔本畚笨苯贲|beng崩泵甭绷蹦迸|bi俾匕哔壁妣婢币庇弊弼彼必愎敝比毕毖毙沘璧痹痺碧笔箄篦臂荸蓖蔽薜裨襞诐跸逼避鄙铋闭陛鼻|bian便匾卞变弁扁汴砭编蝙褊贬辨辩辫边遍釆鞭|biao婊彪杓标膘表镖镳骠鳔|bie别憋瘪鳖|bin傧宾彬摈斌槟殡滨濒缤膑豳鬓|bing丙兵冰并摒柄炳病禀秉鉼饼|bo亳伯剥勃博卜帛拨搏播檗波渤玻箔簸脖膊舶菠蘗跛钵钹铂驳|bu不哺埔埠布怖捕步簿补誧部钸|ca擦|cai彩才材猜睬菜蔡裁财踩采|can参孱惨惭掺残灿璨蚕餐|cang仓伧沧舱苍藏|cao嘈操曹槽漕糙草|ce侧册厕恻测策|cen岑涔|ceng层曾蹭|cha叉察岔差插搽查碴茬茶诧|chai侪拆柴豺钗|chan产儳婵巉忏搀毚潺澶禅缠羼蝉蟾谄谗铲阐颤馋|chang伥倡偿厂唱场娼嫦尝常徜怅敞昌氅猖畅肠苌鲳|chao勦吵嘲巢抄晁朝潮炒超钞|che坼彻扯掣撤澈车|chen宸尘忱晨榇沉琛疢瞋臣衬谌谶趁辰郴陈|cheng丞乘呈城惩成承撑橙澄瞠秤称程诚逞骋|chi侈叱吃呎啻嗤墀尺弛持敕斥池炽痴笞翅耻蚩褫赤踟迟饬驰魑齿|chong充冲宠崇憧舂虫重|chou丑仇俦惆愁抽畴瞅稠筹绸臭裯踌酬|chu储出刍初厨处怵搐杵楚楮橱歜滁畜矗础绌褚触躇锄除雏黜|chuai啜揣踹|chuan串传喘川椽穿舛船钏|chuang创幢床怆疮窗闯|chui吹垂捶椎槌炊箠锤陲|chun唇春椿淳纯蠢醇鹑|chuo戳绰辍龊|ci伺刺慈次此瓷疵磁祠茨词赐辞雌|cong丛从匆囱枞淙聪葱|cou凑辏|cu促簇粗蹙蹴醋|cuan爨窜篡蹿|cui催崔悴摧淬璀瘁粹翠脆萃|cun吋存寸忖村皴|cuo厝嵯挫措搓撮磋蹉锉错|da大怛打搭瘩答褡跶达靼鞑|dai代傣呆岱带待怠戴歹殆玳袋贷迨逮黛|dan丹但单啖啗弹惮担掸旦氮淡澹疸箪耽胆蛋诞郸|dang儅党当挡档荡裆谠铛|dao倒刀到叨导岛悼捣焘盗祷稻蹈道|de地得德的|deng凳嶝灯登瞪磴等蹬邓|di低嘀堤娣嫡帝底弟抵敌柢棣氐涤滴牴狄砥笛第缔翟荻蒂诋谛迪递邸镝|dian佃典垫奠巅店惦掂殿淀滇点玷电甸癫碘钿靛颠|diao凋刁叼吊彫掉碉调貂钓雕鲷|die叠喋爹牒碟绖耋蝶谍跌迭|ding丁仃叮定盯订酊钉锭顶鼎|diu丢|dong东侗冬冻动咚峒恫懂栋洞湩胴董|dou兜抖斗枓痘窦脰蚪豆逗都陡|du嘟堵妒度杜椟毒渎渡牍犊独督睹笃肚蠹读赌镀髑黩|duan断段短端缎耑锻|dui兑堆对碓队|dun吨囤墩惇敦沌炖盹盾趸蹲遁钝顿|duo剁咄哆垛堕多夺惰掇朵缍舵跺踱躲铎|e俄厄呃噩垩娥婀峨恶愕扼萼蛾詻讹轭遏鄂锷颚额饿鳄鹅|en恩|er二儿尔洱而耳贰迩饵|fa乏伐发法珐砝筏罚阀|fan凡反墦帆幡梵樊泛烦犯番矾繁繙翻范蕃藩贩返钒饭|fang仿坊妨彷房放方枋纺肪舫芳访防|fei匪吠啡妃屝废扉斐沸痱绯翡肥肺腓芾菲诽费霏非飞|fen份分吩坟奋忿愤棻氛汾焚粉粪纷芬酚|feng丰俸冯凤奉封峰枫烽疯缝蜂讽逢锋风|fou否缶|fu付伏伕佛俘俯傅副匐咐复夫妇孚孵富幅府弗怫扶抚拂敷斧服氟浮涪父甫福符绂绋缚肤腐腑腹芙芣菔蝠袱覆讣负赋赙赴趺辅辐釜鈇阜附頫馥驸麸|ga呷嘎噶尬|gai丐垓改概溉盖该赅钙|gan坩尴干感敢杆柑榦橄淦甘疳秆竿肝赣赶|gang冈刚岗杠港纲缸肛釭钢|gao告搞杲槁皋睾稿篙糕缟羔膏诰镐高|ge个割各咯哥戈搁格歌疙纥胳膈葛铬镉閤阁隔革骼鬲鸽|gei给|gen亘根艮跟|geng哽埂庚更梗羹耕耿赓|gong供公共功宫工巩廾弓恭拱攻汞肱蚣贡躬龚|gou佝勾垢够媾构枸沟狗苟诟购遘钩雊|gu估古呱咕固姑孤故毂沽牯瞽箍罟股菇菰蛄蛊诂谷辜钴锢雇顾骨鸪鹄鼓|gua刮剐卦寡挂瓜聒褂|guai乖怪拐掴枴|guan倌关冠官惯棺灌琯盥管罐莞观贯馆鳏鹳|guang光广洸犷胱逛|gui傀刽圭归晷柜桂桧炔珪瑰癸皈硅规诡贵跪轨闺鬼鲑鳜龟|gun棍滚衮辊鲧|guo国埚帼果椁猓蝈裹过郭锅|ha哈蛤|hai亥咳嗨孩害氦海还骇骸|han函含喊寒悍憨憾捍撼旱汉汗涵瀚焊罕翰蚶邯酣韩颔鼾|hang夯杭沆航|hao号嗥嚎壕好昊毫浩濠皓耗蒿蚝豪貉郝鄗颢|he何劾合呵和喝壑曷核河涸盍盒禾翮荷菏蚵褐诃贺赫郃阂阖颌鹤|hei嘿黑|hen很恨狠痕|heng亨哼恒桁横衡|hong哄宏弘泓洪烘红薨虹讧轰闳鸿黉|hou侯候厚后吼喉堠猴篌逅鲎齁|hu乎互冱呼唬囫壶弧忽惚户扈护斛楛沪湖狐琥瑚瓠糊胡葫虎蝴|hua划化华哗桦滑猾画花话|huai坏徊怀槐淮踝|huan唤奂宦寰幻患换桓欢洹涣澴焕环痪缓豢锾|huang凰幌徨恍惶慌晃湟煌璜皇磺篁簧肓荒蝗谎遑隍韹黄|hui会卉喙回彗徽恢悔惠慧挥晖晦毁汇灰烩珲秽绘茴蕙虺蛔讳诙诲贿辉麾|hun婚昏梡浑混荤馄魂|huo伙惑或活濩火祸获豁货霍|ji乩亟伋伎冀几击剂勣即及叽吉唧圾基妓姬嫉季寂寄屐岌嵇己忌急悸戟戢技挤既暨机极棘楫汲洎济激犄玑畸畿疾瘠矶祭积稷稽箕籍级纪继绩缉羁肌脊芰荠蓟觊计讥记诘跻辑迹际集霁饥骥髻鲫鸡麂|jia价伽佳假加嘉夹嫁家戛架枷浃甲痂稼胛茄荚葭袈豭贾迦钾颊驾|jian件俭健僭兼减剑剪囝坚奸尖建拣捡柬检歼毽涧渐湔溅煎监睑硷碱笕笺简箭缄缣肩腱舰艰茧荐菅见谏贱践鉴键间鞯饯|jiang僵匠奖姜将彊桨江浆疆绛缰蒋讲酱降|jiao交侥剿叫姣娇搅教椒浇焦狡皎矫礁窖绞缴胶脚蕉蛟角轿较郊酵醮铰饺骄鲛|jie介借劫嗟姐孑届戒截拮捷接揭杰桀洁界疥皆睫碣秸竭结羯节芥街解讦诫阶颉|jin仅今劲噤堇尽巾斤晋津浸烬瑾矜禁筋紧缙襟觐觔谨近进金锦靳馑|jing井京兢净境径惊憬敬旌景晶泾璟痉睛竞竟粳精经茎荆菁警迳镜阱靖静颈鲸|jiong炯窘迥|jiu久九厩咎啾就揪救旧柩灸玖疚究纠臼舅赳酒韭鸠|ju举倨具剧句咀局居屦巨惧拒拘据掬桔橘沮炬狙疽矩砠聚苣莒菊距踞遽钜锯鞠飓驹龃|juan倦卷娟捐涓狷眷绢镌隽鹃|jue倔决劂厥噱嚼孓崛抉掘撅攫爵獗玨绝蕨觉觼诀谲蹶鴃|jun俊军君均峻浚竣菌郡钧骏|ka卡咖喀|kai凯剀开忾恺愒慨揩楷|kan侃刊勘坎堪崁戡槛看瞰砍|kang亢伉康慷扛抗炕糠|kao拷烤犒考铐靠|ke克刻可嗑坷壳客恪柯棵渴溘瞌磕科稞窠缂苛蝌课轲颗髁|ken啃垦恳肯龈|keng吭坑铿阬|kong倥孔崆恐控硿空|kou口叩寇扣抠|ku哭库枯窟苦裤酷骷|kua垮夸挎胯跨|kuai侩块快筷脍|kuan宽款髋|kuang况劻匡圹旷框狂眶矿筐诳|kui亏匮喟夔奎岿愧揆溃盔睽窥篑葵逵馈魁|kun困坤捆昆梱焜琨锟髡|kuo廓扩括蛞阔|la剌啦喇垃拉腊菈蜡辣邋|lai徕来濑癞睐籁莱赖|lan兰婪岚懒拦揽斓栏榄滥澜烂篮籣缆蓝褴览谰阑|lang廊朗榔浪狼琅螂郎|lao佬劳唠姥捞涝潦烙牢痨老酪|le乐了叻肋|lei儡勒垒嫘擂泪磊类累缧羸耒蕾镭雷|leng冷愣棱楞|li丽例俐俚俪傈利力励历厉厘吏哩唳喱坜娌戾李栗梨欐沥浬溧漓澧犁狸理琍璃疠痢砺砾礼离立笠篱粒罹荔莅莉蛎蜊蠡逦郦醴里锂隶雳骊鲤黎|lia俩|lian奁帘廉怜恋敛楝殓涟潋濂炼练联脸莲连链镰鲢|liang两亮凉晾梁粮粱良谅辆量魉|liao僚嘹寥寮廖撂撩料暸燎疗缭聊辽镣|lie冽列劣咧捩洌烈猎裂鬣|lin临凛吝懔拎林淋琳璘痳磷蔺赁躏辚遴邻霖鳞麟|ling令伶凌另岭昤棂泠灵玲绫羚翎聆苓菱蔆蛉铃陵零领鸰龄|liu六刘柳榴流浏溜琉留瘤硫遛霤馏|long咙垄拢珑眬窿笼聋胧陇隆龙|lou喽娄搂楼漏瘘篓蝼镂陋髅|lu卢卤噜庐录戮掳橹泸潞炉碌禄穋胪芦虏赂路鑪陆露颅鲁鲈鹭鹿麓|luan乱卵孪峦挛滦銮鸾|lun仑伦抡沦纶论轮|luo㑩啰洛漯猡珞箩络罗荦萝落螺裸逻锣镙雒骆骡|lv侣吕屡履律旅榈氯滤率绿缕膂虑褛铝闾驴|lve掠略|ma吗嘛妈嬷玛痲码蚂蟆马骂麻|mai买卖埋脉迈霾麦|man屘幔慢曼满漫瞒缦蔓蛮谩蹒镘馒鳗|mang忙杗氓盲芒茫莽蟒|mao冒卯帽懋毛泖犛猫瑁矛耄茂茅茆貌贸铆锚髦|me么|mei妹媒媚寐昧枚梅楣每没沬湄煤玫眉美莓袂酶镁霉魅|men们懑扪焖门闷|meng孟懵朦梦檬濛猛甍盟矇艋萌蒙虻蜢锰|mi咪密幂弥弭敉汨泌眯秘米糜糸芈蜜觅谜谧迷醚靡麋|mian偭免冕勉娩棉沔渑湎眠绵缅腼面|miao喵妙庙描杪渺眇瞄秒缈苗藐邈|mie咩灭篾蔑|min岷悯愍抿敏民泯湣皿闵闽|ming冥名命明暝瞑茗螟酩铭鸣|miu谬|mo墨寞抹摩摸摹末模殁沫漠磨秣糢膜茉莫蓦蘑谟貊陌魔默|mou某牟眸缪谋|mu亩募墓姆幕慕拇暮木母沐牡牧目睦穆苜|n嗯|na呐哪娜拿捺纳那钠|nai乃奈奶妳氖耐迺|nan南喃楠男赧难|nang囊曩|nao呶恼挠淖瑙脑蛲铙闹|ne呢讷|nei内馁|nen嫩|neng能|ni你倪匿妮尼怩拟旎昵泥溺睨腻逆霓|nian年廿念拈捻撵涊碾蔫辇辗黏|niang娘酿|niao尿袅鸟|nie啮嗫孽捏涅聂臬蹑镊镍|nin您|ning佞凝咛宁拧柠泞狞|niu妞忸扭牛纽钮|nong侬农哝弄浓秾脓|nou耨|nu努奴弩怒驽|nuan暖煖|nuo懦挪糯诺|nv女|nve疟虐|o哦喔噢|ou偶呕欧殴沤瓯耦藕鸥|pa啪帕怕杷爬琶葩趴|pai俳徘拍排派湃牌|pan判叛拚攀槃潘畔盘盼磐蟠|pang乓庞旁滂耪胖螃|pao刨匏咆庖抛泡炮疱袍跑|pei佩呸培沛珮胚裴赔辔配陪|pen喷盆|peng彭抨捧朋棚澎烹砰硼碰篷膨蓬踫鹏|pi丕仳僻劈匹啤坯埤媲屁批披枇毗琵疋疲痞癖皮睥砒纰脾譬辟铍陴霹鼙|pian偏片篇翩胼骈骗|piao剽嫖漂瓢瞟票缥飘|pie撇瞥|pin品姘嫔拼牝聘贫频颦|ping乒凭坪娉屏平枰瓶苹萍评|po叵坡婆泊泼珀破粕迫鄱酦钋颇魄|pou剖裒|pu仆匍噗圃扑普曝朴浦溥濮瀑璞脯莆菩葡蒲谱蹼铺|qi七乞企俟其凄启器圻奇契妻岂岐崎弃憩戚旗期杞柒栖棋槭欺歧气汽沏泣淇漆琦琪畦砌碛祁祇祈祺绮耆脐萋讫起蹊迄锜骑鳍麒齐|qia恰掐洽|qian仟倩前千堑嵌愆扦搴欠歉浅潜牵签虔谦谴迁遣钎钤钱钳铅阡韆骞黔|qiang呛墙强戕抢枪樯繈羌腔蔷锵|qiao乔侨俏峭巧悄愀憔撬敲桥樵橇瞧窍翘诮谯跷锹鞘|qie且切妾怯惬挈窃锲|qin亲侵勤噙寝嵚揿擒沁琴禽秦芹钦|qing倾卿庆情擎晴檠氢氰清磬罄蜻请轻青顷鲭|qiong琼穷穹|qiu丘囚梂求泅球秋蚯裘邱酋鞦鳅|qu劬区去取娶屈岖曲渠璩瞿蛆蛐衢趋趣躯驱麴龋|quan佺全券劝圈拳权泉犬畎痊荃蜷诠醛铨颧|que却榷瘸确缺阕阙雀鹊|qun群裙|ran冉染然燃苒髯|rang嚷壤攘瓤禳让|rao娆扰桡绕饶|re惹热|ren人仁仞任刃壬妊忍稔纫荏衽认轫韧饪|reng仍扔|ri日|rong冗容嵘戎榕溶熔绒茸荣蓉融镕|rou揉柔肉蹂鞣|ru乳儒入嚅如孺汝濡燸茹蠕褥辱|ruan软阮|rui瑞睿蕊锐|run润闰|ruo偌弱篛若鶸|sa卅撒洒萨飒|sai塞腮赛鳃|san三伞叁散糁|sang丧嗓桑|sao嫂扫搔缫骚|se啬涩瑟穑色|sen森|seng僧|sha傻刹厦啥杀沙煞砂纱莎裟霎鲨|shai晒筛|shan删善姗山扇擅杉汕潸煽珊疝縿缮膳膻舢芟苫衫讪赡跚闪陕鳝|shang上伤商墒尚晌殇裳觞赏|shao勺哨少捎梢烧稍绍芍邵韶|she奢射慑摄歙涉社舌舍蛇设赊赦麝|shei谁|shen什伸呻哂娠婶审慎沈深渗甚申砷神绅肾脤莘蜃身|sheng剩升圣声牲生甥盛省笙绳胜|shi世事仕似使侍势匙十史嗜噬埘士失奭始实室尸屎市师式弑恃拭拾施时是柿氏湿狮矢石示筮舐虱蚀螫视誓识试诗豉豕轼适逝释食饰驶|shou兽受售守寿手授收狩瘦绶首|shu书倏叔塾墅孰属庶恕戍抒数暑曙朮术束枢树梳橾殊淑漱熟疏竖署舒菽蔬薯蜀赎输述黍鼠|shua刷耍|shuai帅摔甩蟀衰|shuan拴栓涮闩|shuang双塽孀爽霜|shui水睡税|shun吮瞬舜顺|shuo妁朔烁硕说铄|si丝兕厮司嗣嘶四姒寺巳思撕斯死泗祀私耜肆饲驷鸶|song宋崧嵩忪怂悚松淞耸讼诵送颂|sou叟嗽嗾搜擞艘薮飕馊|su俗僳嗉囌塑夙宿溯甦稣簌粟素肃苏诉速酥|suan算蒜酸|sui岁燧睢碎祟穗绥虽谇遂邃隋随隧髓|sun孙损榫笋荪飧|suo唆嗦娑所梭琐簑索缩蓑锁|ta他塌塔她它挞榻牠獭踏蹋遝遢|tai台太态抬汰泰胎苔薹跆酞|tan叹坍坛坦探摊昙檀毯滩潭炭痰瘫碳袒覃谈谭贪|tang倘傥唐堂塘帑搪棠汤淌烫瑭糖膛螳趟躺醣镗|tao啕套掏桃梼洮涛淘滔绦萄讨逃陶韬饕|te慝特|teng滕疼腾藤誊|ti体剃剔啼嚏屉悌惕提替梯涕缇踢蹄逖锑题|tian填天忝恬添甜田畋腆舔阗|tiao佻挑条眺窕蜩覜跳迢鯈|tie帖贴铁餮|ting亭停厅听婷庭廷挺梃汀烃艇蜓霆|tong僮同彤恸捅桐桶潼痛瞳童筒统通酮铜|tou偷头投透骰|tu兔凸吐图土屠徒涂秃突荼菟途酴|tuan团湍|tui推腿蜕褪退颓|tun吞屯臀豚饨|tuo佗唾妥托拓拖柝椭沱脱跎陀驮驼鸵|wa哇娃娲挖洼瓦蛙袜|wai外崴歪|wan万丸剜婉完宛弯惋挽晚汍湾烷玩皖碗绾腕蜿豌顽|wang亡妄往忘惘旺望枉汪王网罔辋魍|wei为伟伪位偎卫危味唯喂围圩委威娓尉尾巍帏帷微惟慰未桅洧渭潍煨猥畏痿纬维胃苇萎蔚薇褽诿谓违逶闱韦魏鲔|wen刎吻塭抆文汶温玟瘟稳紊纹蚊问闻雯|weng嗡瓮翁蓊|wo倭卧我挝握擭斡沃涡渥窝莴蜗龌|wu乌五伍侮兀务勿午吴吾呜唔圬坞妩寤屋巫怃悟戊捂无晤梧武毋污物舞芜蜈诬误钨雾骛鹉鼯|xi习僖兮吸唏喜嘻夕奚媳嬉希席徙息悉惜戏昔晞晰曦析檄汐洗淅溪潟烯熄熙熹牺犀玺矽硒禧稀系细羲翕膝蜥蟋袭西譆谿铣锡隙|xia下侠匣吓夏峡暇柙煆狎狭瑕瞎虾辖遐霞黠|xian仙僩先县咸啣娴嫌宪岘弦掀显暹涎献现祆籼纤线羡腺舷苋藓蚬衔贤锨闲限险陷霰馅鲜|xiang乡享像厢向响巷庠想橡湘瓖相祥箱翔襄详象镶项飨饷香|xiao傚哮啸嘐嚣孝宵小崤效晓枭校消淆潇硝笑筱箫篠肖萧詨逍销霄骁|xie些亵偕写勰协卸屑懈挟携撷斜械楔榭歇泄泻燮绁胁蝎蟹谐谢邂邪鞋|xin䜣信心忻新昕欣芯薪衅辛锌馨|xing兴刑型姓幸形性悻惺星杏猩硎腥行邢醒陉|xiong兄凶匈汹熊胸雄|xiu休修咻嗅岫朽溴秀绣羞脩袖锈|xu勖叙吁嘘墟婿序徐恤戌旭栩洫煦絮绪续胥蓄蓿虚訏许酗需须顼|xuan喧宣悬旋晅暄渲漩炫玄璿癣眩绚萱谖轩选铉|xue削学穴薛血雪靴|xun勋埙寻巡巽徇循旬殉汛洵浔潠熏荀蕈薰训讯询迅逊醺驯|ya丫亚压呀哑崖押氩涯牙犽琊芽蚜衙讶轧雅鸦鸭|yan严俨偃兖厌咽唁堰奄妍嫣宴岩延彦掩晏檐沿淹湮演炎烟焉焰燕盐眼研砚筵縯胭腌艳蜒衍言谚赝郾酽阉阎雁颜餍验魇鼹|yang仰佯养央徉怏恙扬旸杨样殃氧泱洋漾炀烊疡痒秧羊钖阳鞅飏鸯|yao吆咬夭妖姚尧摇曜杳榣爻瑶窈窑耀肴腰舀药要谣遥邀钥鹞|ye业也冶叶噎夜掖晔暍曳椰液爷耶腋谒邺野靥页|yi一义乙亦亿以仪伊佚佾依倚偯刈劓医呓咦咿噫圯壹夷奕姨宜屹已帟异弈弋彝役忆怡意懿抑揖旖易栘椅毅沂浥溢漪疑疫痍益矣移绎缢羿翌翳翼肄胰臆艺蚁蜴衣裔訑议译诣谊贻轶迆迤逸遗邑铱镒颐饴驿|yin印吟因垠夤姻寅尹引殷氤淫瘾胤茵荫蚓鄞银阴隐霪音饮|ying嘤婴嬴应影映楹樱瀛瑛璎盈硬缨罂膺英茔荧莹莺萤营萦蝇赢迎郢颖鹦鹰|yo哟唷|yong佣俑勇咏壅庸恿慵拥永泳涌用甬痈臃蛹踊邕鄘雍|you优佑侑又友右囿宥尢尤幼幽忧悠攸有柚油游牖犹猷由疣祐莠诱邮酉釉铀鱿黝鼬|yu与予于余俞喻圄圉域堉妤妪娱宇寓屿峪庾御愈愉愚敔昱榆欤欲毓浴淤渔渝滪煜燠狱玉瑜瘀瘉盂禹禺竽纡羽聿育腴臾舆芋萸虞蝓裕褕觎誉语谀谕豫迂逾遇郁隅雨雩预驭鱼龉|yuan元冤原员园圆垣媛怨愿援沅渊湲源爰猿缘苑袁辕远院騵鸢鸳|yue刖岳嶽悦曰月玥籥粤约越跃軏阅|yun云允匀孕愠昀晕氲熨筠纭耘芸蕴运郧酝陨韵|za偺匝咋杂砸臜|zai再哉在宰栽灾载|zan咱攒暂瓒簪赞錾|zang奘脏臧葬赃|zao凿噪早枣澡灶燥皂糟藻蚤躁造遭|ze仄则啧择泽笮责|zei贼|zen怎|zeng增憎缯赠|zha乍咤喳扎札柞栅榨渣炸眨砟蚱诈铡闸|zhai债宅寨摘斋窄|zhan占展崭战斩栈毡沾湛盏瞻站粘绽蘸詹谵|zhang丈仗帐幛张彰掌杖樟涨漳獐璋瘴章胀蟑账长障|zhao兆召啁找招昭棹櫂沼炤照爪罩肇诏赵钊|zhe哲折浙着者蔗蛰蜇褶谪赭辄辙这遮锗鹧|zhen侦圳振斟朕枕桢榛珍甄甽疹真砧祯箴缜臻诊贞赈针镇阵震鸩|zheng争峥帧征怔拯挣政整正狰症睁筝蒸证诤郑铮|zhi之侄值制卮只吱咫址峙帜志执指挚掷摭支旨智枝栀栉植止殖汁治泜滞炙痔痣直知祉祗秩稚窒纸织置职肢胝脂至致芝芷蛭蜘衹质趾踬踯轾雉|zhong中仲众冢忠盅种终肿衷踵钟|zhou冑周咒妯宙州帚昼洲皱籀粥纣绉肘胄舟诌轴骤|zhu主伫住侏助嘱拄朱杼柱株注渚烛煮猪珠瞩硃祝竹竺筑箸苎茱蛀蛛诛诸贮跦躅逐铢铸驻|zhua抓|zhuai拽|zhuan专僎啭撰砖篆赚转颛|zhuang壮妆庄撞桩状装|zhui坠惴缀赘追锥隹|zhun准肫谆|zhuo卓啄拙捉擢斫桌浊涿濯灼茁酌镯|zi仔兹咨姿子字孜孳恣梓淄渍滋滓玆籽紫缁自訾谘赀资辎锱髭龇|zong偬宗总棕粽纵综踪鬃|zou奏揍走邹鄹陬|zu俎卒族祖租组诅足镞阻|zuan纂钻|zui嘴最罪蕞醉|zun尊撙樽遵|zuo佐作做坐左座昨琢祚';
  // 繁→簡（兩字一組），只用來比對，不會顯示給使用者
  const FOLD_TABLE = '丟丢並并乾干亂乱亙亘亞亚佇伫佈布佔占併并來来侖仑侶侣侷局係系俠侠俱具倀伥倆俩倉仓個个們们倖幸倣仿倫伦偉伟側侧偵侦偽伪傑杰傖伧傘伞備备傢家傭佣傯偬傳传債债傷伤傾倾僅仅僇戮僑侨僕仆僥侥僱雇價价儀仪儂侬億亿儈侩儉俭儐傧儔俦儕侪儘尽償偿優优儲储儷俪儸㑩儻傥儼俨兇凶兌兑兒儿兗兖內内兩两冊册冪幂凍冻凜凛凱凯別别刪删則则剋克剎刹剛刚剝剥剴剀創创剷铲劃划劇剧劉刘劊刽劍剑劑剂勁劲動动勗勖務务勛勋勝胜勞劳勢势勳勋勵励勸劝勻匀匯汇匱匮區区協协卹恤卻却厭厌厲厉參参叢丛吒咤吳吴吶呐呂吕員员唸念問问啞哑啟启喚唤喪丧喫吃喬乔單单喲哟嗆呛嗇啬嗎吗嗚呜嗶哔嘆叹嘍喽嘔呕嘖啧嘗尝嘩哗嘮唠嘯啸嘰叽噓嘘噥哝噯嗳噴喷噸吨噹当嚀咛嚇吓嚐尝嚕噜嚥咽嚨咙嚮向嚴严嚶嘤囀啭囁嗫囂嚣囈呓囉啰囑嘱囪囱國国圍围園园圓圆圖图團团執执堅坚堊垩堝埚堯尧報报場场塊块塋茔塒埘塗涂塚冢塢坞塵尘塹堑墊垫墜坠墮堕墳坟墾垦壇坛壎埙壓压壘垒壙圹壞坏壟垄壢坜壩坝壯壮壺壶壽寿夠够夢梦夥伙夾夹奐奂奧奥奩奁奪夺奮奋妝妆姊姐姍姗姦奸姪侄娛娱婁娄婦妇媧娲媼媪媽妈嫗妪嫵妩嫻娴嬈娆嬋婵嬌娇嬝袅嬤嬷嬪嫔嬰婴嬸婶孃娘孫孙學学孿孪宮宫寢寝實实寧宁審审寫写寬宽寵宠寶宝將将專专尋寻對对導导尷尴屆届屍尸屜屉屢屡層层屨屦屬属岡冈峴岘島岛峽峡崑昆崗岗崙仑崢峥嵐岚嶄崭嶇岖嶔嵚嶸嵘嶺岭嶼屿巒峦巔巅巖岩帥帅師师帳帐帶带幀帧幃帏幗帼幟帜幣币幫帮幹干幾几庫库廁厕廂厢廄厩廈厦廚厨廝厮廟庙廠厂廢废廣广廬庐廳厅弒弑弔吊張张強强彆别彈弹彌弥彎弯彙汇彥彦彿佛後后徑径從从徠徕復复徬彷徵征徹彻恆恒恥耻悅悦悵怅悶闷悽凄惡恶惱恼惻恻愛爱愜惬愴怆愷恺愾忾慄栗慇殷態态慍愠慘惨慚惭慟恸慣惯慫怂慮虑慶庆慼戚慾欲憂忧憊惫憐怜憑凭憚惮憤愤憫悯憮怃憲宪憶忆懇恳應应懍懔懣懑懲惩懶懒懷怀懸悬懺忏懼惧懾慑戀恋戰战戲戏戶户拋抛挾挟捨舍捫扪捲卷掃扫掄抡掙挣掛挂採采揀拣揚扬換换揮挥搆构損损搖摇搗捣搶抢搾榨摑掴摟搂摯挚摺折摻掺撈捞撐撑撓挠撚捻撢掸撥拨撫抚撲扑撳揿撻挞撾挝撿捡擁拥擄掳擇择擊击擋挡擔担據据擠挤擬拟擰拧擱搁擲掷擴扩擷撷擺摆擻擞擾扰攆撵攏拢攔拦攙搀攜携攝摄攣挛攤摊攪搅攬揽敗败敘叙敵敌數数斂敛斃毙斕斓斬斩斷断於于昇升時时晉晋晝昼暈晕暉晖暘旸暢畅暫暂暱昵曄晔曆历曇昙曉晓曖暧曠旷曬晒書书會会朧胧東东柵栅桿杆梔栀條条梟枭棄弃棗枣棟栋棧栈棲栖楊杨楓枫楨桢業业極极榮荣構构槍枪槓杠槨椁槳桨樁桩樂乐樅枞樑梁樓楼標标樞枢樣样樸朴樹树樺桦橈桡橋桥機机橢椭橫横檔档檜桧檢检檣樯檮梼檯台檳槟檸柠檻槛櫃柜櫓橹櫚榈櫛栉櫝椟櫥橱櫬榇櫺棂櫻樱欄栏權权欖榄欽钦歎叹歐欧歟欤歡欢歲岁歷历歸归歿殁殘残殤殇殮殓殯殡殲歼殺杀殼壳毀毁毆殴毬球氈毡氣气氫氢氬氩氳氲氾泛汎泛汙污決决沍冱沒没沖冲況况洩泄洶汹浹浃涇泾涼凉淒凄淚泪淨净淪沦淵渊淺浅渙涣減减渦涡測测渾浑湊凑湧涌湯汤準准溝沟溫温溼湿滄沧滅灭滌涤滬沪滯滞滲渗滷卤滾滚滿满漁渔漢汉漣涟漬渍漲涨漸渐漿浆潑泼潔洁潛潜潤润潯浔潰溃澀涩澆浇澗涧澠渑澤泽澦滪澱淀濁浊濃浓濕湿濘泞濟济濤涛濫滥濬浚濰潍濱滨濺溅濾滤瀆渎瀉泻瀋沈瀏浏瀕濒瀘泸瀝沥瀟潇瀨濑瀰弥瀲潋瀾澜灑洒灘滩灣湾灤滦災灾為为烏乌無无煉炼煙烟煥焕煩烦煬炀熒荧熱热熾炽燄焰燈灯燉炖燐磷燒烧燙烫燜焖營营燦灿燬毁燭烛燴烩燻熏燼烬燾焘爍烁爐炉爛烂爭争爺爷爾尔牆墙牘牍牽牵犖荦犢犊犧牺狀状狹狭狽狈猙狰猶犹獄狱獅狮獎奖獨独獰狞獲获獵猎獷犷獸兽獺獭獻献玀猡現现琺珐琿珲瑣琐瑤瑶瑩莹瑪玛瑯琅璣玑璦瑷環环璽玺瓊琼瓏珑瓔璎瓚瓒甌瓯甕瓮產产畝亩畢毕畫画異异當当疇畴疊叠痙痉痠酸瘋疯瘍疡瘓痪瘡疮瘧疟瘺瘘療疗癆痨癒愈癘疠癟瘪癡痴癢痒癥症癩癞癬癣癮瘾癱瘫癲癫發发皚皑皰疱皺皱盃杯盜盗盞盏盡尽監监盤盘盧卢盪荡眾众睏困睜睁睞睐睪睾瞇眯瞞瞒瞭了瞼睑矓眬矚瞩矯矫砲炮硯砚碩硕確确碼码磚砖磧碛磯矶礎础礙碍礦矿礪砺礫砾礬矾祕秘祿禄禍祸禎祯禦御禪禅禮礼禱祷禿秃秈籼稅税稈秆稜棱稟禀種种稱称穀谷穌稣積积穎颖穠秾穡穑穢秽穩稳穫获窩窝窪洼窮穷窯窑窺窥竄窜竅窍竇窦竊窃競竞筆笔筍笋筧笕箇个箋笺箏筝箝钳節节範范築筑篤笃篩筛簍篓簞箪簡简簣篑簫箫簷檐簽签簾帘籃篮籌筹籐藤籟籁籠笼籤签籬篱籮箩籲吁粵粤糝糁糞粪糧粮糰团糾纠紀纪紂纣約约紅红紆纡紇纥紉纫紋纹納纳紐纽純纯紕纰紗纱紙纸級级紛纷紜纭紡纺紮扎細细紱绂紲绁紳绅紹绍紼绋絀绌終终絃弦組组絆绊結结絕绝絛绦絞绞絡络絢绚給给絨绒絰绖統统絲丝絳绛絹绢綁绑綏绥綑捆經经綜综綞缍綠绿綢绸綬绶維维綰绾綱纲網网綴缀綵彩綸纶綺绮綻绽綽绰綾绫綿绵緇缁緊紧緋绯緒绪緘缄緙缂線线緝缉緞缎締缔緣缘編编緩缓緬缅緯纬緲缈練练緹缇緻致縈萦縉缙縊缢縐绉縑缣縛缚縝缜縞缟縣县縫缝縮缩縱纵縲缧縴纤縵缦縷缕縹缥總总績绩繃绷繅缫繆缪繒缯織织繕缮繚缭繞绕繡绣繩绳繪绘繫系繭茧繳缴繹绎繼继繽缤續续纏缠纓缨纔才纖纤纜缆缽钵罈坛罌罂罰罚罵骂罷罢羅罗羈羁羋芈羨羡義义羶膻習习翹翘聖圣聞闻聯联聰聪聲声聳耸聶聂職职聽听聾聋肅肃脅胁脈脉脣唇脫脱脹胀腎肾腦脑腫肿腳脚腸肠膚肤膠胶膩腻膽胆膾脍膿脓臉脸臍脐臏膑臘腊臚胪臟脏臢臜臥卧臨临臺台與与興兴舉举舊旧艙舱艦舰艱艰艷艳芻刍苧苎茲兹荊荆莊庄莖茎莢荚莧苋華华菸烟萇苌萊莱萬万萵莴葉叶著着葦苇葷荤蒐搜蒞莅蒼苍蓀荪蓆席蓋盖蓮莲蔔卜蔣蒋蔥葱蔭荫蕩荡蕪芜蕭萧薊蓟薑姜薔蔷薦荐薩萨薺荠藉借藍蓝藝艺藥药藪薮藷薯藹蔼藺蔺蘆芦蘇苏蘊蕴蘋苹蘚藓蘭兰蘿萝處处虛虚虜虏號号虧亏蛻蜕蜆蚬蝕蚀蝦虾蝨虱蝸蜗螞蚂螢萤螻蝼蟈蝈蟬蝉蟯蛲蟲虫蟻蚁蠅蝇蠍蝎蠔蚝蠟蜡蠣蛎蠱蛊蠶蚕蠻蛮術术衛卫衝冲袞衮裊袅補补裝装裡里製制複复褲裤褸褛褻亵襖袄襠裆襤褴襪袜襬䙓襯衬襲袭見见規规覓觅視视覦觎親亲覬觊覲觐覺觉覽览觀观觴觞觸触訂订訃讣計计訊讯訌讧討讨訐讦訓训訕讪訖讫託托記记訛讹訝讶訟讼訢䜣訣诀訥讷訪访設设許许訴诉訶诃診诊註注証证詁诂詆诋詐诈詔诏評评詖诐詛诅詞词詠咏詢询詣诣試试詩诗詫诧詬诟詭诡詮诠詰诘話话該该詳详詼诙誅诛誇夸誌志認认誑诳誕诞誘诱誚诮語语誠诚誡诫誣诬誤误誥诰誦诵誨诲說说誰谁課课誶谇誹诽誼谊調调諂谄諄谆談谈諉诿請请諍诤諒谅論论諛谀諜谍諦谛諧谐諫谏諭谕諮谘諱讳諳谙諶谌諷讽諸诸諺谚諼谖諾诺謀谋謁谒謂谓謄誊謊谎謎谜謐谧謗谤謙谦講讲謝谢謠谣謨谟謫谪謬谬謹谨譁哗證证譎谲譏讥識识譙谯譚谭譜谱譟噪譫谵譯译議议譴谴護护譽誉讀读變变讒谗讓让讖谶讚赞讜谠豈岂豎竖豐丰豔艳豬猪貍狸貓猫貝贝貞贞負负財财貢贡貧贫貨货販贩貪贪貫贯責责貯贮貲赀貳贰貴贵貶贬買买貸贷費费貼贴貽贻貿贸賀贺賁贲賂赂賃赁賄贿賅赅資资賈贾賊贼賑赈賒赊賓宾賜赐賞赏賠赔賡赓賢贤賣卖賤贱賦赋質质賬账賭赌賴赖賸剩賺赚賻赙購购賽赛贅赘贈赠贊赞贍赡贏赢贓赃贖赎贗赝贛赣趕赶趙赵趨趋跡迹跤交跼局踐践踡蜷踴踊蹕跸蹟迹蹣蹒蹤踪蹺跷躂跶躉趸躊踌躋跻躍跃躑踯躓踬躡蹑躪躏軀躯車车軋轧軌轨軍军軒轩軔轫軛轭軟软軸轴軻轲軼轶軾轼較较載载輊轾輒辄輓挽輔辅輕轻輛辆輜辎輝辉輞辋輟辍輥辊輦辇輩辈輪轮輯辑輳辏輸输輻辐輾辗輿舆轂毂轄辖轅辕轉转轍辙轎轿轔辚轟轰轡辔辦办辭辞辮辫辯辩農农迴回逕迳這这連连週周進进遊游運运過过達达違违遙遥遜逊遞递遠远適适遲迟遷迁選选遺遗遼辽邁迈還还邇迩邊边邏逻邐逦郵邮鄉乡鄒邹鄧邓鄭郑鄰邻鄴邺酈郦醃腌醜丑醞酝醫医醬酱醱酦釀酿釁衅釅酽釋释釐厘釗钊釘钉釙钋針针釣钓釦扣釧钏釩钒釵钗鈉钠鈍钝鈐钤鈑钣鈔钞鈕钮鈞钧鈣钙鈴铃鈷钴鈸钹鈹铍鈽钸鈾铀鈿钿鉀钾鉅钜鉉铉鉋铇鉍铋鉑铂鉗钳鉚铆鉛铅鉤钩鉸铰鉻铬銀银銅铜銑铣銓铨銖铢銘铭銜衔銨铵銬铐銲焊銳锐銷销銻锑銼锉鋁铝鋅锌鋇钡鋒锋鋤锄鋪铺鋰锂鋸锯鋼钢錄录錐锥錕锟錘锤錙锱錚铮錠锭錡锜錢钱錦锦錨锚錫锡錮锢錯错錳锰錶表鍊炼鍋锅鍍镀鍔锷鍚钖鍛锻鍥锲鍬锹鍰锾鍵键鍾钟鎂镁鎊镑鎔镕鎖锁鎗枪鎘镉鎚锤鎢钨鎬镐鎮镇鎰镒鎳镍鏃镞鏈链鏍镙鏑镝鏗铿鏘锵鏜镗鏝镘鏟铲鏡镜鏢镖鏤镂鏨錾鏽锈鐃铙鐘钟鐫镌鐮镰鐲镯鐳镭鐵铁鐸铎鐺铛鑄铸鑑鉴鑒鉴鑠铄鑣镳鑰钥鑲镶鑷镊鑼锣鑽钻鑾銮鑿凿長长門门閂闩閃闪閉闭開开閎闳閏闰閑闲閒闲間间閔闵閘闸閡阂閣阁閥阀閨闺閩闽閭闾閱阅閻阎闆板闈闱闊阔闋阕闌阑闐阗闔阖闕阙闖闯關关闡阐闢辟阪坂陘陉陝陕陞升陣阵陰阴陳陈陸陆陽阳隄堤隊队階阶隕陨際际隨随險险隱隐隴陇隸隶隻只雋隽雖虽雙双雛雏雜杂雞鸡離离難难雲云電电霑沾霧雾霽霁靂雳靄霭靈灵靜静靦腼靨靥鞏巩韁缰韃鞑韉鞯韋韦韌韧韓韩韜韬韻韵響响頁页頂顶頃顷項项順顺須须頊顼頌颂預预頑顽頒颁頓顿頗颇領领頜颌頡颉頤颐頭头頰颊頷颔頸颈頹颓頻频顆颗題题額额顎颚顏颜顓颛願愿顛颠類类顥颢顧顾顫颤顯显顰颦顱颅風风颯飒颱台颳刮颶飓颺飏颼飕飄飘飛飞飢饥飩饨飪饪飭饬飯饭飲饮飴饴飼饲飽饱飾饰餃饺餅饼餉饷養养餌饵餒馁餓饿餘余餚肴餛馄餞饯餡馅館馆餵喂餽馈餾馏餿馊饅馒饉馑饑饥饒饶饗飨饜餍饞馋馬马馭驭馮冯馱驮馳驰馴驯駁驳駐驻駑驽駒驹駕驾駙驸駛驶駝驼駟驷駢骈駭骇駱骆駿骏騁骋騎骑騖骛騙骗騫骞騰腾騷骚騾骡驀蓦驃骠驅驱驍骁驕骄驗验驚惊驛驿驟骤驢驴驥骥驪骊骯肮髏髅髒脏體体髖髋髮发鬆松鬍胡鬚须鬢鬓鬥斗鬧闹鬨哄鬱郁魎魉魘魇魚鱼魯鲁魷鱿鮑鲍鮪鲔鮫鲛鮭鲑鮮鲜鯀鲧鯉鲤鯊鲨鯖鲭鯛鲷鯧鲳鯨鲸鯽鲫鰍鳅鰓鳃鰥鳏鰭鳍鰱鲢鰻鳗鰾鳔鱉鳖鱔鳝鱖鳜鱗鳞鱟鲎鱷鳄鱸鲈鳥鸟鳩鸠鳳凤鳴鸣鳶鸢鴆鸩鴉鸦鴒鸰鴕鸵鴛鸳鴣鸪鴦鸯鴨鸭鴻鸿鴿鸽鵑鹃鵝鹅鵠鹄鵡鹉鵪鹌鵬鹏鵲鹊鶉鹑鶯莺鶴鹤鷂鹞鷓鹧鷗鸥鷥鸶鷹鹰鷺鹭鸚鹦鸛鹳鸞鸾鹵卤鹹咸鹼碱鹽盐麗丽麥麦麩麸麵面麼么黃黄黌黉點点黨党黴霉黷黩鼇鳌鼕冬鼴鼹齊齐齋斋齒齿齜龇齟龃齡龄齣出齦龈齧啮齪龊齬龉齲龋齷龌龍龙龐庞龔龚龜龟';

  const PY = new Map(), FOLD = new Map();
  for (const g of PY_TABLE.split('|')) {
    const p = g.match(/^[a-z]+/)[0];
    for (const c of g.slice(p.length)) PY.set(c, p);
  }
  { const a = [...FOLD_TABLE]; for (let i = 0; i < a.length; i += 2) FOLD.set(a[i], a[i + 1]); }
  const fold = s => [...String(s)].map(c => FOLD.get(c) || c).join('');

  /* ---------- 音的相似度 ---------- */
  const INITIALS = ['zh', 'ch', 'sh', ...'bpmfdtnlgkhjqxrzcsyw'];
  const splitPy = p => { const i = INITIALS.find(x => p.startsWith(x)) || ''; return [i, p.slice(i.length)]; };
  const pairs = (list, cost, m) => { for (const x of list.split(' ')) { const [a, b] = x.split('/'); m.set(a + '/' + b, cost); m.set(b + '/' + a, cost); } };
  const NEAR_I = new Map(), NEAR_F = new Map();
  pairs('zh/z ch/c sh/s l/n f/h', 0.15, NEAR_I);
  pairs('l/r n/r b/p d/t g/k j/q q/x j/x zh/j ch/q sh/x k/h', 0.35, NEAR_I);
  pairs('an/ang en/eng in/ing ian/iang uan/uang', 0.15, NEAR_F);
  pairs('un/ong uo/o uo/e o/e o/u uo/u ou/o ei/ui ai/ei ie/ei e/er eng/ong a/ia i/v u/v ou/u ao/ou en/un in/en ing/eng an/ian uan/an ue/ie', 0.35, NEAR_F);
  const sylMemo = new Map();
  function sylDist(a, b) {
    if (a === b) return 0;
    if (!a || !b) return 1;
    const k = a + '/' + b;
    let d = sylMemo.get(k);
    if (d === undefined) {
      const [ai, af] = splitPy(a), [bi, bf] = splitPy(b);
      d = Math.min(1, (ai === bi ? 0 : NEAR_I.get(ai + '/' + bi) ?? 0.7) + (af === bf ? 0 : NEAR_F.get(af + '/' + bf) ?? 0.7));
      sylMemo.set(k, d);
    }
    return d;
  }
  const unitDist = (a, b) => a.c === b.c ? 0 : a.p && a.p === b.p ? 0.02 : sylDist(a.p, b.p);

  /* 一段字對一個名字：1＝字完全一樣，0.98 左右＝同音 */
  function similarity(span, name) {
    const n = span.length, m = name.length;
    if (Math.abs(n - m) > 1) return 0;
    let prev = Array.from({ length: m + 1 }, (_, j) => j * 0.9);
    for (let i = 1; i <= n; i++) {
      const cur = [i * 0.9];
      for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j - 1] + unitDist(span[i - 1], name[j - 1]), prev[j] + 0.9, cur[j - 1] + 0.9);
      prev = cur;
    }
    return Math.max(0, 1 - prev[m] / Math.max(n, m));
  }

  /* ---------- 斷字 ---------- */
  const isHan = c => c >= '\u4e00' && c <= '\u9fff';
  function toUnits(text) {
    const s = fold(String(text).normalize('NFKC').toLowerCase()).replace(/\bb[\s.]*a[\s.]*n\b/g, 'ban').replace(/[()（）「」『』]/g, '').replace(/1(?=[个只下])/g, '一');
    const out = [];
    for (const m of s.matchAll(/[a-z][a-z'’-]*|[\u4e00-\u9fff]|[0-9]+|[^\s]/g)) {
      const w = m[0];
      if (isHan(w)) out.push({ c: w, p: PY.get(w) || '' });
      else if (/^[a-z]/.test(w)) out.push({ c: w.replace(/[^a-z]/g, ''), p: '', latin: true });
      else if (/^[0-9]/.test(w)) out.push({ c: w, p: '' });
      else out.push({ c: '，', p: '' });
    }
    return out.slice(0, 120);
  }

  /* ---------- 角色名索引 ---------- */
  const indexCache = new WeakMap();
  function heroIndex(heroes) {
    let ix = indexCache.get(heroes);
    if (ix) return ix;
    ix = [];
    for (const h of heroes) {
      const names = new Set();
      for (const raw of [h.zh, ...(h.aliases || [])]) {
        if (!raw) continue;
        const m = String(raw).normalize('NFKC').match(/^(.+?)\((.+)\)$/);
        if (!m) { names.add(raw); continue; }
        // 「元流之子（法師）」：沒講職業時兩隻同分，就會變成跳候選
        const bases = [m[1]];
        if (m[1].endsWith('之子') && m[1].length > 2) bases.push(m[1].slice(0, -2));
        for (const b of bases) { names.add(b); names.add(b + m[2]); names.add(m[2] + b); }
      }
      for (const n of names) {
        const u = toUnits(n);
        if (u.length) ix.push({ nick: n !== h.zh && (h.aliases || []).includes(n), id: h.id, u, latin: u.every(x => x.latin), single: u.length === 1 && !u[0].latin });
      }
      const en = String(h.en || '').toLowerCase().replace(/[^a-z]/g, '');
      if (en) ix.push({ id: h.id, latin: true, en });
    }
    /* 簡稱：三個字以上的名字，講前面或後面幾個字也通（弗洛倫→洛倫）。跟別隻同音（洛爾／蘿兒）或兩隻都有的，會變成跳出來問 */
    const sound = u => u.map(x => x.p || x.c).join(' '), full = new Set(ix.filter(e => e.u).map(e => e.u.map(x => x.c).join(''))), have = new Set();
    for (const h of heroes) {
      const u = toUnits(h.zh.replace(/[（(].*/, '')); if (u.length < 3 || u.some(x => !x.p) || h.zh.startsWith('元流')) continue;
      for (let n = 2; n < u.length; n++) for (const v of [u.slice(0, n), u.slice(-n)]) {
        const k = sound(v); if (full.has(v.map(x => x.c).join('')) || have.has(h.id + k)) continue;
        have.add(h.id + k); ix.push({ id: h.id, u: v, latin: false, single: false, short: true });
      }
    }
    indexCache.set(heroes, ix);
    return ix;
  }

  /* 這一段字最像哪些角色（分數高到低） */
  function rank(span, ix, floor) {
    const best = new Map();
    const latin = span.every(x => x.latin) ? span.map(x => x.c).join('') : '';
    for (const e of ix) {
      let s = 0;
      if (e.latin) s = latin && (e.en || e.u.map(x => x.c).join('')) === latin ? 1 : 0;
      else if (latin) s = 0;
      else if (e.single) s = span.length === 1 && span[0].p === e.u[0].p ? similarity(span, e.u) : 0;
      else if (e.nick) { s = span.length === e.u.length ? similarity(span, e.u) : 0; if (s < 0.97) s = 0; } // 綽號多半是平常用的詞：要字對或完全同音
      else if (e.short) { s = span.length === e.u.length ? similarity(span, e.u) : 0; s = s === 1 ? 0.99 : s >= 0.97 ? 0.9 : 0; } // 簡稱要字對或完全同音
      else if (span.length > 1) s = similarity(span, e.u);
      if (s >= floor && s > (best.get(e.id) || 0)) best.set(e.id, s);
    }
    return [...best].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
  }

  /* ---------- 關鍵字（一律簡體） ---------- */
  const words = s => s.split(' ');
  const KEY = new Map(); // 詞 → {kind, ...}
  const add = (list, v) => { for (const w of words(list)) KEY.set(w, v); };
  add('蓝方 蓝队 蓝色方 蓝色 蓝边 蓝军', { kind: 'side', side: 'blue' });
  add('红方 红队 红色方 红色 红边 红军', { kind: 'side', side: 'red' });
  add('我们 我方 己方 咱们 我队 我 队友 我们家 我家', { kind: 'side', side: 'mine' });
  add('对面 对方 敌方 敌人 敌队 对手 他们 另一边', { kind: 'side', side: 'other' });
  add('禁 禁用 禁掉 禁止 封 封掉 封锁 禁了 按掉 首ban 必ban 帮ban b掉 首b ban bans banned', { kind: 'type', type: 'ban' });
  add('选 选用 选择 选了 选走 选到 选好 拿 拿了 拿下 拿走 拿到 挑 锁 锁定 锁了 锁掉 抢 抢走 抢了 抢下 秒 秒选 秒锁 秒拿 先选 先抢 先拿 首选 首抢 首拿 尾选 锁下 掏出来 拿出来 选出来 亮出 亮出来 补上 pick picks picked', { kind: 'type', type: 'pick' });
  add('跟 根 和 还有 与 及 以及 加 加上 ，', { kind: 'conn' });
  add('了 的 啊 喔 哦 噢 呃 嗯 欸 诶 哎 唉 啦 吧 呀 耶 那 那个 这 这个 这边 那边 这手 就 就是 先 再 又 也 都 把 给 掉 一个 一只 一位 一下 现在 是 来 好 好的 要 角色 然后 接着 接下来 喂 刚刚 刚才 已经 直接 帮 帮我 请 最后 最后一个 只 位 轮到 没错 对 第一 第二 第三 第四 第五 第一个 第二个 第三个 第四个 第五个 第一手 第二手 第三手 第四手 第五手 选角 ok okay', { kind: 'fill' });
  add('放 放掉 放出来 放给他 放给对面 留 留给 让他拿 让他选 让 送', { kind: 'let' }); // 「放洛倫」＝不禁、讓它出來：後面那隻不能填
  add('不 别 没 没有 不要 不能 不用 不会 不想 不可以', { kind: 'neg' });
  add('吗 呢 谁 什么 怎么 为什么 为何 要不要 会不会 能不能 可不可以 是不是 好不好 哪 哪个 哪只 几', { kind: 'ask' });
  add('觉得 可以 应该 如果 可能 还是 想 想要 会 或 或者 或是 昨天 上次 上场 上一场 上把 之前 以前 朋友 假如 好像 考虑 建议 推荐 最好 不然 要是 万一 怕 不对 不是 错了 等等 等一下 上一步 重来 打 玩 用 出 克制 克 康特 counter 比较 常常 每次 都会', { kind: 'hedge' });
  add('这版 版本 这个版本 改版 下一个 上一个 来一个 又来一个 同一个 每一个 这一个 那一个 哪一个', { kind: 'other' });
  const KEY_MAX = 5;
  // 辨識常把「禁／ban／選／pick」聽成這些；只有在開頭、講完哪一方、或上一隻角色後面才認
  const TYPE_LIKE = new Map();
  for (const c of '进近金紧尽今劲浸班搬办半扳般斑版板伴拌绊颁变棒') TYPE_LIKE.set(c, 'ban');
  for (const w of words('ben bang band bun bam van bon been')) TYPE_LIKE.set(w, 'ban');
  for (const c of '宣旋悬玄轩') TYPE_LIKE.set(c, 'pick');
  for (const w of words('pic pig big pk peak peek pik')) TYPE_LIKE.set(w, 'pick');
  const SIDE_LIKE = new Map([['lan fang', 'blue'], ['nan fang', 'blue'], ['lan dui', 'blue'], ['hong fang', 'red'], ['hong dui', 'red'], ['hong huang', 'red']]);
  // 平常講話就會出現的同音詞：不能當成角色自動填
  const DAILY = new Set(words('宝贝 神力 刀锋 魔王 麦克 娜丝 丽丝 莉安 安娜 爷爷 老爷爷 老头 小青 石头 虫子 牛牛 朵朵 人鱼')); // 平常也會講的：要有「選／禁」或講哪一方才算
  const ANIMAL = new Set(words('闪电 牛魔 猴子 兔子 狐狸 小狐狸 蝴蝶 蝙蝠 大象 青蛙 熊猫 猫熊 甲虫 鳗鱼 章鱼 鲨鱼 石头人 花剑 酪梨 鸟人')); // 只講這兩個字：先問再填
  const COMMON = new Set(words('一个 一格 一下 以下 业绩 野鸡 夜景 他啦 没啦 古墓 爱你 爱理 用 紧 最近 输 书 蓝 烂 今 进 近 永 素 速 兰'));

  /* ---------- 斷詞：找總分最高的切法 ---------- */
  function segment(units, ix) {
    const n = units.length, memo = new Map();
    const heroAt = new Map();
    const ranked = (i, j) => {
      const k = i * 1000 + j;
      if (!heroAt.has(k)) heroAt.set(k, rank(units.slice(i, j), ix, 0.6));
      return heroAt.get(k);
    };
    function go(i, prev) {
      if (i >= n) return { g: 0, segs: null };
      const mk = i + '|' + prev;
      if (memo.has(mk)) return memo.get(mk);
      let best = null;
      const take = (len, gain, seg) => {
        const rest = go(i + len, seg.kind);
        const g = gain + rest.g;
        if (!best || g > best.g + 1e-9) best = { g, segs: { seg, next: rest.segs } };
      };
      const text = len => units.slice(i, i + len).map(u => u.c).join('');
      for (let len = 1; len <= KEY_MAX && i + len <= n; len++) {
        const k = KEY.get(text(len));
        if (!k) continue;
        const strong = k.kind === 'side' || k.kind === 'type';
        take(len, strong && text(len) !== '我' ? len * 1.2 + 0.3 : k.kind === 'fill' || k.kind === 'conn' ? len * 0.3 : len * 0.9, { ...k, text: text(len) });
      }
      const u = units[i], v = units[i + 1];
      if (v && u.p && v.p && SIDE_LIKE.has(u.p + ' ' + v.p)) take(2, 1.4, { kind: 'side', side: SIDE_LIKE.get(u.p + ' ' + v.p), text: text(2) });
      if ((u.c === '蓝' || u.c === '红') && v && KEY.get(v.c)?.kind === 'type') take(1, 1.1, { kind: 'side', side: u.c === '蓝' ? 'blue' : 'red', text: u.c });
      if (TYPE_LIKE.has(u.c) && ['start', 'side', 'hero', 'conn', 'fill'].includes(prev) && !(!/^(start|side)$/.test(prev) && /^[伴拌绊颁变棒]$/.test(u.c))) take(1, 0.6, { kind: 'type', type: TYPE_LIKE.get(u.c), like: true, text: u.c });
      for (let len = 1; len <= 8 && i + len <= n; len++) {
        const span = units.slice(i, i + len);
        const lone = len === 1 && !span[0].latin;
        if (lone && prev !== 'type' && prev !== 'conn') continue; // 單字名只在動詞（或「跟」）後面才看
        if (span.some(x => x.c === '，')) break;
        const c = ranked(i, i + len);
        if (!c.length) continue;
        const top = c[0].score, t = text(len);
        if ((lone && prev === 'conn' && top < 1) || KEY.get(t)?.kind === 'fill') continue;
        const common = COMMON.has(t) && top < 1;
        const gain = lone ? (top === 1 ? 1.05 : 0.95) : common ? 0.55 * len : len * (top === 1 ? 1.05 : 0.9 * top) - 0.2;
        take(len, gain, { kind: 'hero', cands: c, top, len, lone, common, afterConn: prev === 'conn', text: t });
      }
      take(1, 0, { kind: 'other', text: u.c });
      memo.set(mk, best);
      return best;
    }
    const segs = [];
    for (let p = go(0, 'start').segs; p; p = p.next) segs.push(p.seg);
    return segs;
  }

  /* ---------- 指令：整句就是指令才算 ---------- */
  const LEAD = /^(不对|不是|错了|错|等一下|等等|那个|啊|欸|诶|呃|嗯|喔|哦|帮我|请|先|，|我要|要|回到|返回|回|退回)+/;
  const TAIL = /(好了|啊|喔|哦|吧|啦|了|一下|，)+$/;
  function command(units, segs, ctx) {
    const han = units.map(u => u.c).join('');
    let core = han;
    for (let p; p !== core;) { p = core; core = core.replace(LEAD, '').replace(TAIL, ''); }
    if (/^(复原|还原|撤销|退一步|倒退|倒退一步)$/.test(core)) return { cmd: 'undo' };
    const py = [...core].map(c => PY.get(c) || '').join(' ');
    if (/^(shang yi bu ?){1,3}$/.test(py)) return { cmd: 'undo' };
    if (/^(全部|整个|从头)?(重来|重新来|重新来过|重新开始|重置|清空|全部清掉|全部清空)$/.test(core)) return { cmd: 'reset' };

    if (/^(都|全部)?(禁完|禁好|开始选角|开始选|开始选人)$/.test(core)) return { cmd: 'bansdone' };

    // 「我是藍方」「對面是紅方」
    const s = segs.filter(x => x.kind !== 'fill' || /是/.test(x.text));
    const linked = segs.some(x => /^(是|当|换|打|在|选)$/.test(x.text));
    const sides = s.filter(x => x.kind === 'side');
    const others = s.filter(x => x.kind !== 'side' && !/^(是|当|换|打|在|选|这场|这把|这局|场|局)$/.test(x.text));
    if (sides.length === 2 && !others.length && /^(mine|other)$/.test(sides[0].side) && /^(blue|red)$/.test(sides[1].side) && (linked || !ctx.mySide)) {
      const c = sides[1].side;
      return { cmd: 'side', side: sides[0].side === 'mine' ? c : c === 'blue' ? 'red' : 'blue' };
    }
    return null;
  }

  const SURE = 0.85, MARGIN = 0.1, ASK = 0.66;

  function parse(text, ctx) {
    ctx = ctx || {};
    const heroes = ctx.heroes || [];
    const units = toUnits(text || '');
    if (!units.length) return [];
    const ix = heroIndex(heroes);
    const segs = segment(units, ix);
    const cmd = command(units, segs, ctx);
    if (cmd) return cmd;

    if (segs.some(s => s.kind === 'neg' || s.kind === 'ask')) return []; // 「不要選…」「要選誰」是在討論
    /* 「我玩提米」「對面用洛倫」：講完哪一方、後面直接接角色、而且這句就講到這裡，才當成選 */
    segs.forEach((s, i) => { if (s.kind === 'hedge' && /^(玩|用|出)$/.test(s.text) && segs.slice(0, i).some(x => x.kind === 'side') && segs.slice(0, i).every(x => x.kind === 'side' || x.kind === 'fill') && segs[i + 1]?.kind === 'hero' && segs.slice(i + 2).every(x => x.kind === 'fill')) segs[i] = { kind: 'type', type: 'pick', text: s.text }; });
    const hedged = segs.some(s => s.kind === 'hedge');
    const residual = segs.filter(s => s.kind === 'other').length;
    const real = s => s === 'mine' ? ctx.mySide || null : s === 'other' ? (ctx.mySide ? (ctx.mySide === 'blue' ? 'red' : 'blue') : null) : s;

    const out = [];
    let side = null, type = null, chain = false, verb = false, literalVerb = false, sideNear = false, gap = 0, heroesSinceType = 0;
    let letGo = false;
    segs.forEach((s, i) => {
      if (s.kind === 'let') { letGo = true; return; }
      if (letGo && s.kind === 'hero') return;
      if (s.kind === 'type' || s.kind === 'side') letGo = false;
      if (s.kind === 'other' || s.kind === 'hedge') {
        gap += s.text.length;
        if (gap > 1) chain = verb = sideNear = false;
        return;
      }
      if (s.kind === 'side') {
        side = real(s.side); sideNear = true; gap = 0; chain = true;
        if (heroesSinceType) { type = null; verb = false; heroesSinceType = 0; }
        return;
      }
      if (s.kind === 'type') {
        const last = out[out.length - 1];
        const next = segs.slice(i + 1).find(x => x.kind !== 'fill');
        const before = segs.slice(0, i).reverse().find(x => x.kind !== 'fill');
        if (last && !last.type && before?.kind === 'hero' && next?.kind !== 'hero') { last.type = s.type; last.verb = true; return; } // 「若伊禁掉」
        type = s.type; verb = chain = true; literalVerb = !s.like; gap = 0; heroesSinceType = 0;
        // 「禁勇」常被聽成「禁用」：後面沒有角色就問一下
        if (/^(禁用|选用)$/.test(s.text) && next?.kind !== 'hero') {
          const c = rank([{ c: '用', p: 'yong' }], ix, 0.6);
          if (c.length) out.push({ side, type, cands: c, top: c[0].score, lone: true, verb: true });
        }
        return;
      }
      if (s.kind === 'fill' && /^(一个|一下)$/.test(s.text) && verb && literalVerb) {
        // 「伊格／依夏」常被聽成「一個／一下」：後面沒接角色才問，不自動填
        const next = segs[i + 1], prev = segs[i - 1];
        if ((!next || next.kind === 'conn' || next.kind === 'side') && /^(type|conn)$/.test(prev?.kind)) {
          const c = rank(toUnits(s.text), ix, 0.6);
          if (c.length) { out.push({ side, type, cands: c, top: c[0].score, common: true, verb: true }); heroesSinceType++; }
        }
        return;
      }
      if (s.kind === 'hero') {
        out.push({ side, type, cands: s.cands, top: s.top, lone: s.lone, common: s.common, text: s.text, len: s.len, afterConn: s.afterConn, verb: verb && chain, sideNear: sideNear && chain });
        heroesSinceType++; gap = 0;
      }
    });

    const res = [];
    for (const h of out) {
      const literal = h.top === 1;
      const bare = !h.verb && !h.sideNear;
      if (h.top < ASK) continue;
      if (!h.verb && residual > 0) continue;                    // 只是聊到角色
      if (h.lone && !h.verb) continue;
      if (h.common && !h.verb) continue;
      if (bare && (DAILY.has(h.text) || (ANIMAL.has(h.text) && segs.some(s => s.kind !== 'hero' && s.kind !== 'fill' && s.kind !== 'conn')))) continue;
      if (bare && !literal && h.len <= 2 && h.top < 0.97) continue; // 兩個字又不完全同音，太容易誤中
      const second = h.cands[1] ? h.cands[1].score : 0;
      const tie = second >= h.top - 1e-9;
      let sure = literal ? !tie : h.top >= SURE && h.top - second >= MARGIN;
      if (hedged || h.common || (bare && ANIMAL.has(h.text))) sure = false;
      if (h.lone && (!literal || h.afterConn)) sure = false;
      if (residual > (literal ? 3 : 2)) sure = false;
      if (!sure && !literal && residual > 4) continue;
      const keep = h.cands.filter(c => c.score >= Math.max(0.6, h.top - 0.35)).slice(0, 3);
      const prev = res[res.length - 1];
      if (prev && prev.candidates[0].id === keep[0].id && prev.sure && sure) continue; // 同一隻講兩次
      res.push({ side: h.side, type: h.type, candidates: keep.map(c => ({ id: c.id, score: Math.round(c.score * 1000) / 1000 })), sure });
    }
    return res;
  }

  /* 瀏覽器會給好幾種聽法：字完全對得上的優先；聽法互相打架就改成讓使用者點 */
  function parseAlternatives(texts, ctx) {
    const rs = texts.map(t => parse(t, ctx));
    const first = rs[0] || [];
    if (first.cmd) return first;
    const exact = r => Array.isArray(r) && r.length > 0 && r.every(x => x.sure && x.candidates[0].score === 1);
    if (exact(first)) return first;
    const sign = r => r.map(x => x.candidates[0].id).join('+');
    const good = rs.slice(1).filter(exact);
    if (!first.length) {
      const u = rs.find(r => r.cmd === 'undo');
      if (u) return u;
      return good.length ? good[0].map(x => ({ ...x, sure: false })) : [];
    }
    const pool = first.every(x => x.sure) ? [first, ...good] : good;
    if (!pool.length) return first;
    if (new Set(pool.map(sign)).size === 1) {
      const g = pool[pool.length - 1];
      return g.map((x, i) => { // 第一種聽法想的是別隻：兩邊都列出來問，不直接填
        const f = first[i], clash = f && !f.sure && !f.candidates.some(c => c.id === x.candidates[0].id);
        return { ...x, side: x.side || f?.side || null, type: x.type || f?.type || null, sure: x.sure && !clash, candidates: clash ? [x.candidates[0], ...f.candidates].slice(0, 3) : x.candidates };
      });
    }
    const same = pool.filter(r => r.length === first.length);
    return first.map((x, i) => {
      const m = new Map();
      for (const r of same) for (const c of r[i].candidates.slice(0, 1)) if (!m.has(c.id)) m.set(c.id, c);
      for (const c of x.candidates) if (!m.has(c.id)) m.set(c.id, c);
      return { ...x, candidates: [...m.values()].slice(0, 3), sure: x.sure && new Set(same.map(r => r[i].candidates[0].id)).size === 1 };
    });
  }

  /* 打字搜尋用：中文（含同音）、別名、英文、拼音 */
  function search(q, heroes) {
    const s = fold(String(q).normalize('NFKC').toLowerCase()).replace(/[\s()]/g, '');
    if (!s) return heroes.map(h => h.id);
    const names = h => [h.zh, ...(h.aliases || [])].map(x => fold(String(x).normalize('NFKC').toLowerCase()).replace(/[\s()]/g, ''));
    const py = t => [...t].map(c => PY.get(c) || c).join('');
    const scored = [];
    for (const h of heroes) {
      const ns = names(h), en = String(h.en || '').toLowerCase().replace(/[^a-z]/g, '');
      let r = 0;
      if (ns.some(n => n.startsWith(s))) r = 4;
      else if (ns.some(n => n.includes(s))) r = 3;
      else if (/^[a-z]+$/.test(s) ? en.startsWith(s) || ns.some(n => py(n).startsWith(s)) : [...s].every(isHan) && ns.some(n => ` ${[...n].map(c => PY.get(c)).join(' ')} `.includes(` ${[...s].map(c => PY.get(c)).join(' ')} `))) r = 2;
      if (r) scored.push([r, h.id]);
    }
    return scored.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }

  /* ---------- 瀏覽器語音辨識 ---------- */
  const Rec = root.SpeechRecognition || root.webkitSpeechRecognition;
  function create(on) {
    if (!Rec) return null;
    let rec = null, want = false, quick = 0, startedAt = 0, lastText = '', lastAt = 0, timer = 0;
    let worked = false, pending = ''; // worked：這次按下後有成功聽到過；pending：聽到一半、還沒定案的字
    const state = (s, msg) => on.state && on.state(s, msg);
    const fail = msg => { want = false; clearTimeout(timer); state('error', msg); };
    /* 瀏覽器每隔一陣子會自己斷線，這裡默默接回去；want 沒變之前畫面一律維持「正在聽」 */
    function begin() {
      const me = rec = new Rec();
      rec.lang = 'zh-TW'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 5;
      startedAt = Date.now();
      let done = -1; // 有些手機瀏覽器會把同一段結果重送
      rec.onresult = e => {
        if (rec !== me) return;
        worked = true;
        let live = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (!r.isFinal) { live += r[0].transcript; continue; }
          if (i <= done) continue;
          done = i;
          const alts = Array.from(r, a => a.transcript.trim()).filter(Boolean);
          if (!alts.length) continue;
          const now = Date.now();
          if (alts[0] === lastText && now - lastAt < 1500) continue;
          lastText = alts[0]; lastAt = now;
          on.final(alts, false);
        }
        pending = live.trim();
        if (pending) on.interim(pending);
      };
      rec.onerror = e => {
        if (rec !== me || !want || e.error === 'no-speech' || e.error === 'aborted') return;
        if (e.error === 'network' && worked) return; // 剛剛還好好的，多半是網路抖一下，接回去就好
        fail({
          'not-allowed': '沒有麥克風權限：按網址列旁邊的圖示，允許麥克風，再按一次語音',
          'service-not-allowed': '這個視窗不給用語音，請用 Chrome 或 Edge 開這一頁',
          'audio-capture': '找不到麥克風，請確認有接上',
          network: '這個視窗連不到語音辨識，請用 Chrome 或 Edge 開這一頁；已經是的話檢查網路',
          'language-not-supported': '這個瀏覽器不支援中文語音，請用 Chrome 或 Edge 開',
        }[e.error] || `語音用不了（${e.error}），再按一次試試`);
      };
      rec.onend = () => {
        if (rec !== me || !want) return; // 是自己按停止，或已經顯示錯誤原因了
        if (pending) { const t = pending; pending = ''; on.final([t], true); } // 斷線時講到一半的字別弄丟
        quick = Date.now() - startedAt < 1500 ? quick + 1 : 0; // 一直秒斷就別無限重開
        if (quick > 5) return fail('語音一直斷線，請用 Chrome 或 Edge 開，或檢查網路後再按一次');
        timer = setTimeout(() => { if (want) begin(); }, quick ? 300 * quick : 80);
      };
      try { rec.start(); } catch (err) { fail('語音打不開，再按一次試試'); }
    }
    return {
      get on() { return want; },
      start() { if (want) return; want = true; quick = 0; worked = false; pending = ''; clearTimeout(timer); state('on'); begin(); },
      stop() { if (!want) return; want = false; clearTimeout(timer); try { rec && rec.stop(); } catch (e) { /* 已經停了 */ } state('off'); },
    };
  }

  root.Voice = { fold, parse, parseAlternatives, search, create, supported: !!Rec };
})(typeof window !== 'undefined' ? window : globalThis);
