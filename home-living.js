import * as T from 'three'
import {ball,group} from './art.js'
import {rooms,roomOf} from './home-world.js'
import {playPlushVoice,playStep,playBounce} from './home-voice.js'
import {addBond,addDiaryEntry,consumeTrip} from './world-save.js'
import './home-living.css'

const {sin,cos,atan2,hypot,PI}=Math
const clamp=T.MathUtils.clamp
const wrap=a=>atan2(sin(a),cos(a))
const pick=arr=>arr[Math.floor(Math.random()*arr.length)]
const near=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const heading=(a,b)=>atan2(b.x-a.x,b.z-a.z)

const CHAR_COLOR=['#1688e0','#c93a47','#e8a517','#e64c57','#c91f3b','#4e8d44','#f06c24']

const PET_LINES=[
  ['嘿嘿，帽绳都要被你揉歪啦~','再摸两下我就赖着不走咯 ♥','头顶暖暖的，超舒服！','被你摸头就像晒了午后太阳~'],
  ['嗯…这样靠着很安心。','放心吧，今天我也稳稳守着大家。','谢谢你，心情一下松下来了。','轻一点呀，格纹领子要翘起来了~'],
  ['耳朵痒痒的！再来一下！','汪呜~尾巴自己晃起来啦！','好喜欢被顺毛，软乎乎的！','嘿嘿，小鸭毛衣也开心！'],
  ['软乎乎的…还要摸摸！','蹭蹭你的手心 ♥','被摸头就不怕黑啦~','嘿嘿，宝宝熊最乖了对不对？'],
  ['红丝带被你摸得暖暖的 ♥','心形耳标晃呀晃，好开心呀~','回到家里被摸头，真像做梦一样。','嗯~比悉尼的太阳还暖和！'],
  ['嘿嘿，我的大花球蓬蓬的很好摸吧 🥦','轻点揉呀，西兰花小卷都要开心绽开啦~','头顶绿绿的晒过太阳最软和了 ♥','嗯~像微风吹过菜园一样舒服！'],
  ['哎呀！胡萝卜尖尖被你摸得痒痒的 🥕','嘿嘿，橘色能量瞬间满格啦！','摸完头我就能跳得更高咯 ✨','绿条纹短裤都要跟着晃起来啦 ♥']
]

const RUB_LINES=[
  ['呼噜噜…这样揉脑袋超解压 ♥','别停别停，耳朵都暖化啦~'],
  ['嗯…手心好暖，困意都上来了。','这样轻轻揉着，好踏实呀 ♥'],
  ['呜哇~揉得我都快躺平翻肚皮啦！','好舒服好舒服！垂耳都在晃~'],
  ['软绵绵的…再多蹭蹭宝宝熊嘛 ♥','呼噜…手心里像藏着小太阳~'],
  ['这样轻轻揉耳标旁边最舒服啦 ♥','呼噜…完全融化在北京的家了~'],
  ['呼噜…大花球被你揉成云朵状啦 🥦♥','再多揉两下嘛，嫩绿茎干都暖洋洋的~'],
  ['嘿嘿~揉胡萝卜尖尖超治愈的 🥕♥','哇，手心好暖，我都要变成甜滋滋蜜萝卜啦~']
]

const SHY_LINES=[
  ['哎呀，耳朵都摸红啦，不许笑我~','再这样要害羞钻进连帽里咯！'],
  ['咳…大家都在看着呢。','好啦好啦，我也最喜欢你。'],
  ['呜哇！垂耳都要飞起来啦！','太舒服要原地打滚咯~'],
  ['嘻嘻，脸蛋热乎乎的~','那…那换宝宝熊抱抱你！'],
  ['别一直揉耳标啦，会不好意思的 ♥','嘿嘿，这下彻底赖在北京的家啦~'],
  ['哎呀，蓝白格子裙边都害羞翘起来了~','再夸我，花球就要开心得更蓬松咯 ♥'],
  ['呜哇~脸本来就橘红橘红的，现在更红啦！','嘿嘿，别一直盯着我笑嘛 🥕♥']
]

const TICKLE_LINES=[
  ['哇哈哈好痒！肚皮里的棉花在笑啦！','别挠啦别挠啦，我要笑倒在地毯上咯！','哎呀！连帽衫底下最怕痒了！'],
  ['哈哈…别闹，我可要反击抱起你了。','唔！格纹扣子差点笑绷开~','哎哟，被你戳中软肋了。'],
  ['嗷呜！别挠小鸭毛衣啦！','哈哈哈肚皮圆滚滚的不能乱戳！','痒痒痒！小短腿都要蹬起来啦！'],
  ['嘻嘻嘻！要举高高转圈圈吗？','哈哈哈好痒呀，抱抱我嘛！','肚肚里有小蜜蜂在挠痒痒！'],
  ['哎呀！肚子里的悉尼棉花要晃散啦~','哈哈哈好痒！红丝带都在跟着颤！','哇哈哈，这一路都没这么笑过呢！'],
  ['哈哈哈好痒！别挠蓝白格子小裙边呀~','哎哟！小细腿都要笑得踢起来咯 🥦','哇哈哈，再挠花球就要抖成沙锤啦！'],
  ['哇哈哈好痒！绿条纹短裤最怕挠咯 🥕','别戳圆滚滚的橘色肚肚啦哈哈！','哎呀哎呀，我要笑成一蹦三尺高的胡萝卜啦！']
]

const SNACK_META={
  cookie:{name:'蜂蜜小饼干',icon:'🍪',food:18},
  berry:{name:'甜草莓',icon:'🍓',food:15},
  orange:{name:'香甜小橘子',icon:'🍊',food:16}
}

const SNACK_LINES=[
  ['咔哧咔哧~蜂蜜味好香，超满足！','谢谢投喂！幸福感直接拉满 ♥'],
  ['味道刚刚好，你也记得吃一点。','嗯，甜而不腻，真香。'],
  ['嗷呜一口！好吃到耳朵都在抖！','哇！还有吗还有吗？'],
  ['嚼嚼嚼…甜甜的，脸上沾到渣渣了吗？','嘻嘻，最喜欢你喂我吃零食啦 ♥'],
  ['咔哧~比悉尼车里梦到的点心还香！','热乎乎甜甜的，真有家的味道 ♥'],
  ['嚼嚼嚼~清甜又酥脆，营养满分 🥦♥','谢谢投喂！大花球都更有精神啦~'],
  ['咔哧咔哧！哇比阳光还甜呀 🥕✨','好好吃！要不要也分菜花一口？']
]

const BUMP_LINES=[
  ['哎呀！鼻子差点亲到一起啦~','哈哈抱歉抱歉，没看路！'],
  ['唔，撞到软软的棉花啦~','小心点，地板刚擦过滑溜溜的。'],
  ['嗷呜！紧急刹车失败！','嘿嘿借过借过，我没撞疼你吧？'],
  ['哎哟~弹了一下好软呀！','对不起呀，我跑得太急啦~'],
  ['哎呀！红丝带差点勾到你啦~','嘿嘿，撞在一起软乎乎的！'],
  ['哎哟！我的大花球软绵绵的没撞疼你吧 🥦','不好意思呀，花冠太大差点挡住视线啦~'],
  ['咚！橘色小炮弹紧急刹车 🥕','嘿嘿软乎乎的弹了一下，没事吧？']
]

const SLEEP_MURMURS=[
  '呼…暖暖的手…再睡一会儿…',
  '唔…晚安，明天一起吃松饼…',
  '呼噜…梦见海湾的浪花啦…',
  '小星星亮着呢…呼…',
  '呼…已经回到北京的家了…真好…',
  '呼…梦见晒着暖暖晨露的菜园…🥦',
  '呼噜…和菜花一起滚在阳光草地上…🥕'
]

const IDLE_CHECKIN=[
  ['发呆呢？要不要一起去沙发靠会儿？','你在看我呀，嘿嘿~','今天想先听歌，还是抛会儿球？'],
  ['累了就歇一会儿，我陪着你。','慢慢来，家里时间很温柔。','在想什么呢？要不要喝杯热茶？'],
  ['喂喂~别光看我，陪我抛球玩嘛！','你的目光暖呼呼的！','要不要去窗边看看今天的云？'],
  ['在看宝宝熊吗？张手——要抱抱！','陪我玩一会儿好不好呀？','今天也会有小星星陪我们吧~'],
  ['嘿嘿，你一直看着我，耳标都要晃红啦~','能这样安安静静待在家里，真幸福呀。','要不要去听听留声机里的歌？'],
  ['嘿嘿，在看我蓬松的大花球吗 🥦','今天也记得多吃蔬菜、多晒太阳哦~','要不要叫上胡萝卜一起去客厅玩？'],
  ['嗨呀！我在原地做伸展运动呢 🥕','看我的绿条纹短裤精神不精神！','要不要一起去游乐场或者海湾兜风？']
]

const WEATHER_LINES={
  rain:[
    '雨点敲玻璃像在打小鼓呢 🌧️',
    '下雨天在家待着，感觉格外踏实。',
    '嘀嗒嘀嗒…外面的水洼一定很好踩！',
    '听着雨声，好想窝在被子里呀…',
    '雨声很轻，跟悉尼那晚完全不一样，这里好暖。',
    '淅淅沥沥的雨声，最适合舒展绿绿的花球啦 🌧️🥦',
    '下雨啦！刚好给外面的小菜园浇浇水 🌧️🥕'
  ],
  snow:[
    '下雪啦！窗外像撒了糖霜一样 ❄️',
    '飘雪了，大家记得多靠在一起取暖。',
    '哇！雪花飘得慢悠悠的，好想接一片！',
    '雪花像不像软绵绵的小棉花？',
    '北京的雪真好看呀…我第一次在家窗边看雪 ❄️',
    '下雪啦！白雪落在我绿绿的花球上一定像圣诞树 ❄️🥦',
    '哇下雪了！橘红的我站在雪地里肯定超级显眼 ❄️🥕'
  ],
  sun:[
    '阳光晒得毛绒暖烘烘的 ☀️',
    '今天天色真清亮，适合出门也适合晒太阳。',
    '窗外云朵长得好像奶油蛋糕！',
    '太阳公公照进来，地板亮晶晶的~',
    '午后的阳光洒在红丝带上，亮亮的 ✨',
    '光合作用时间到！晒着太阳大花球暖烘烘的 ☀️🥦',
    '大晴天！橘红能量 100% 充能中 ☀️🥕'
  ]
}

const HUNGRY_LINES=[
  '肚子咕噜噜了…好想吃蜂蜜松饼 🥞',
  '有点饿了，去厨房看看有什么好吃的。',
  '闻到香味了吗？小肚子在抗议啦！',
  '呜…宝宝熊想吃草莓蛋糕… 🍰',
  '好想尝尝家里热乎乎的番茄面呀 🍜',
  '咕噜噜…好想去厨房喝一杯暖暖的蜂蜜茶 🍯',
  '能量条快见底啦！想吃香喷喷的小饼干 🍪'
]

const SLEEPY_LINES=[
  '哈啊——眼皮有点打架了… 💤',
  '忙了一会儿，去靠着眯一会儿吧。',
  '呼啊…垂耳都快垂到地上咯…',
  '好困呀…想去床上找小星星… 🌙',
  '时差好像还有一点点…哈欠…',
  '哈欠…大花球都有点沉沉的，想靠会儿枕头 💤',
  '蹦跶太久有点困啦，穿绿短裤也要睡午觉 🌙'
]

const MUSIC_REACTIONS=[
  '哇！这首曲子超轻快，忍不住跟着晃啦 🎶',
  '弹得真温柔，客厅一下就暖起来了 ♪',
  '好听好听！耳朵都要跟着打拍子！',
  '叮咚叮咚~像小星星在跳舞 ✨',
  '这旋律好安心，比电波里的歌还要近 ♥',
  '哇好温柔的旋律，我的大花球跟着左右摇摆起来啦 🎶🥦',
  '好欢快呀！小细腿忍不住跟着节拍踩点啦 🎵🥕'
]

const TRIP_GREETINGS={
  park:d=>`听说刚从游乐场回来！${d?d+'是不是超好玩？':'摩天轮亮灯了吗？'} 🎡`,
  bay:d=>`身上还带着海湾的海风味呢~${d?d+'好厉害！':'捡到闪闪发光的贝壳了吗？'} 🐚`,
  room:d=>`闯关回来辛苦啦！${d?d+'真棒！':'快吃块小饼干歇会儿~'} ⭐`,
  nightmare:()=>'刚才的梦有点黑吧？没关系，现在在亮堂堂的家里啦，抱抱你 ♥',
  story:d=>`九千公里归途又向前一步啦！${d?'「'+d+'」好精彩！':''}快坐沙发歇歇 ✨`
}

const AWAY_DIARY=[
  {icon:'☀️',actorId:0,text:'趁你不在家，萌萌把地毯上的阳光斑追了一整圈。'},
  {icon:'🍳',actorId:1,text:'熊哥哥提前把蜂蜜松饼的糖浆温好了，等你回来。'},
  {icon:'🪟',actorId:2,text:'小笨笨趴在窗边数云朵，数着数着垂耳滑进茶杯里差点沾湿。'},
  {icon:'🌙',actorId:3,text:'宝宝熊抱着小鱼抱枕睡了个甜甜的午觉，梦里喊了你的名字。'},
  {icon:'🎀',actorId:4,text:'布布把红丝带重新系得整整齐齐，靠在沙发上等你推门回来。'},
  {icon:'🥦',actorId:5,text:'菜花把蓝白格子小裙子整理得平平整整，站在窗边做了一会儿光合作用。'},
  {icon:'🥕',actorId:6,text:'胡萝卜穿着绿条纹短裤在客厅做早操，还拉着菜花一起数云朵。'}
]

const PAIR_CHATS={
  '0-1':[
    ['熊哥哥，今天松饼多放一点蜂蜜好不好？','好啊，刚烤好最香，别烫着爪子。'],
    ['客厅晒满太阳的时候最舒服啦！','嗯，大家都在身边就是最好的午后。'],
    ['待会儿要不要去游乐场坐摩天轮？','随时可以，我帮你看着路。']
  ],
  '0-2':[
    ['小笨笨，你刚才是不是又在追太阳光斑？','才没有！我是在帮大家巡逻地板！'],
    ['等会儿去海湾捡贝壳，你带路好不好？','包在我身上！我鼻子闻得出海风味！'],
    ['你的小鸭毛衣今天看起来特别精神~','嘿嘿，刚晒过太阳蓬蓬的！']
  ],
  '0-3':[
    ['宝宝熊，围巾有没有系暖和呀？','暖暖的！萌萌抱我一下就更暖啦！'],
    ['昨晚又梦见月亮了吗？','嗯！月亮软软的，像大块奶酪！'],
    ['待会儿一起玩皮球好不好？','好耶！我来接球！']
  ],
  '0-4':[
    ['布布，现在习惯北京家里的地板了吗？','超习惯！软绵绵的，每一步都踏实 ♥'],
    ['你的红丝带蝴蝶结一直系得好整齐呀~','因为想一直漂漂亮亮地待在大家身边嘛！'],
    ['以后半夜再也不用隔着电波喊你啦！','嗯，现在一转身就能碰到你了 ✨']
  ],
  '1-2':[
    ['小笨笨，跑慢一点，别撞到茶几角。','知道啦熊哥哥！我刹车可灵啦！'],
    ['风铃一响，我就想起海湾的午后。','那下次晴天，我们再去听听真海浪。']
  ],
  '1-3':[
    ['宝宝熊，困不困？要不要我抱你去午睡？','还不困呢，再玩五分钟嘛~'],
    ['过来，围巾歪了一点，哥哥帮你理好。','嘿嘿，熊哥哥手最暖了 ♥']
  ],
  '1-4':[
    ['布布，暖气够不够暖？靠在我旁边就不冷了。','好暖呀，靠着熊哥哥最有安全感了 ♥'],
    ['走了九千公里，终于能安安静静喝杯茶了。','以后哪儿也不走散，一直在家里。'],
    ['那张靠在一起的合照，挂墙上真好看。','我每次路过客厅都要偷偷看一眼呢~']
  ],
  '2-3':[
    ['宝宝熊！看我甩耳朵给你变魔术！','哇！像两片会飞的小叶子！'],
    ['我们比赛谁先滚到地毯中间好不好？','好呀好呀，不许抢跑哦！']
  ],
  '2-4':[
    ['布布！悉尼的海鸥真的会抢东西吗？','会呀，可机灵了，不过还是家里的小笨笨更可爱！'],
    ['你的心形耳标好特别，会叮当响吗？','轻轻晃的时候有一点点沙沙声呢~']
  ],
  '3-4':[
    ['布布哥哥，你的红丝带借我摸一下好不好？','当然可以呀，软软的滑滑的~'],
    ['晚上我们一起看星星夜灯好不好？','好呀，有星星灯再也不怕黑夜了 ♥']
  ],
  '5-6':[
    ['胡萝卜，你今天绿条纹短裤穿得真精神呀 🥦','嘿嘿，菜花的蓝白格子裙也超配今天的阳光 🥕'],
    ['我们俩靠在一起晒太阳，像不像刚采回来的开心蔬菜组合？','是呀！蔬菜双宝能量满格，待会儿一起去客厅跳舞吧 ✨'],
    ['你别蹦太快啦，我头顶大花球都要晃晕咯~','哈哈我牵着你的小细手慢慢走嘛 ♥']
  ],
  '0-5':[
    ['菜花，你的蓬松大花球摸起来好像小森林呀！','嘿嘿，萌萌累了也可以把下巴靠在我花球上歇歇 🥦'],
    ['待会儿带蔬菜双宝一起去游乐场坐摩天轮好不好？','好耶！高处的风吹在花球上肯定超舒服 ✨']
  ],
  '0-6':[
    ['胡萝卜！你橘红橘红的在客厅里好显眼呀~','嘿嘿，我是大家的小太阳充电宝 🥕✨'],
    ['要不要一起去奇妙房间跳积木收集饼干？','出发！我穿绿条纹短裤跑得可快啦！']
  ],
  '1-5':[
    ['菜花，今天厨房不做清炒西兰花，放心来喝热茶吧。','吓我一跳哈哈！那我要喝暖暖的蜂蜜茶 🥦♥']
  ],
  '1-6':[
    ['胡萝卜，别在厨房案板旁边乱蹦，熊哥哥可不会切你的。','嘿嘿知道啦！我是来帮熊哥哥给蜂蜜松饼加油的 🥕']
  ],
  '2-5':[
    ['菜花！你的花球软绵绵的像不像绿色大云朵？','嗯~小笨笨的垂耳也软乎乎的超可爱！']
  ],
  '2-6':[
    ['胡萝卜！我们比赛从客厅跑到书房谁先到！','来呀小笨笨！我的细长腿已经热身完毕咯 🥕']
  ],
  '3-5':[
    ['菜花姐姐，你的蓝白格子裙好好看呀~','谢谢宝宝熊，你戴红围巾也像小团子一样暖 ♥']
  ],
  '3-6':[
    ['胡萝卜哥哥，你头顶尖尖的可以当小火箭吗？','咻——准备发射！带宝宝熊一起飞去月亮玩 🥕🚀']
  ],
  '4-5':[
    ['菜花，家里多了绿绿的你好有生机呀 ♥','布布欢迎回家！以后我们一起把客厅晒得暖暖的 🥦']
  ],
  '4-6':[
    ['胡萝卜，你总是笑得那么亮堂堂的真治愈！','因为大家都在家里团聚了嘛，布布也一起笑呀 🥕♥']
  ]
}

const FURNITURE_LINES={
  piano:['叮咚~彩虹琴键好好看 🎹','谁来再弹一段小曲呀？'],
  record:['留声机转起来好有氛围 📻','好喜欢屋里飘着音乐的感觉~'],
  easel:['画架上的照片真温馨 🎨','下次我们再拍一张全家福挂上来吧！'],
  globe:['🌍 悉尼到北京，九千公里都在这颗球上呢…','转动地球仪，感觉世界好近 ✨'],
  tent:['星星帐篷里亮晶晶的，好想钻进去窝着 ⛺','帐篷角是家里最秘密的小基地！'],
  fountain:['蜂蜜小饼干看起来好酥脆 🍪','下午茶时间到了吗？'],
  plant:['小橘子黄澄澄的，闻着清香 🍊','橘子树长得真精神呀~'],
  flowers:['向日葵一直朝着阳光呢 🌻','花瓶摆在屋里心情都亮啦！'],
  pouf:['草莓坐墩弹弹的，像云朵一样 🍓','好想一屁股陷进去！'],
  clock:['小熊挂钟滴答滴答走得好温柔 🕰️','不知不觉又过了一小时呀~']
}

const MEMORY_LINES=[
  {test:s=>s.wishes?.lamp==='done',actor:3,text:'床边的星星夜灯还在暖暖亮着呢 ✨'},
  {test:s=>s.wishes?.chime==='done',actor:2,text:'风一吹过客厅，窗边彩贝就像在唱歌 🐚'},
  {test:s=>s.wishes?.wheel==='done',actor:1,text:'门边那张摩天轮黄昏合照，越看越暖。'},
  {test:s=>s.story?.bubuHome===true,actor:4,text:'不用再数九千公里了，我现在就在家里 ♥'},
  {test:s=>s.shells?.length>=3,actor:2,text:'墙上架子上的金贝壳亮闪闪的！'},
  {test:s=>s.park?.length>=2,actor:0,text:'游乐场的小纪念品摆满架子真有成就感！'}
]

// Guaranteed clear window-gazing spots outside furniture colliders!
const WINDOW_SPOTS=[
  {pos:new T.Vector3(2.45,0,-2.05),yaw:PI+.35},   // Living room right of sofa looking at north window
  {pos:new T.Vector3(-2.45,0,-1.85),yaw:PI-.3},   // Living room left of sofa
  {pos:new T.Vector3(13.8,0,-2.1),yaw:PI},        // Bedroom near window
  {pos:new T.Vector3(-4.2,0,10.2),yaw:-PI/2},     // Kitchen west window
  {pos:new T.Vector3(16.2,0,10.2),yaw:PI/2}       // Study east window
]

export function createLiving({
  scene,actors,world,view,decor,life,
  getPlayer,isWatching,getSave,refresh,
  go,stop,use,face,freeSide,getPaths,isBusy,isPaused
}){
  const layer=document.createElement('div')
  layer.id='livingLayer'
  document.body.append(layer)

  // Shared 3D bouncing plush yarn-ball for the carpet ball-toss mini-game!
  const tossBall=group(scene,0,-10,0)
  ball(tossBall,0xffb738,0,0,0,.22)
  ball(tossBall,0xff685c,0,0,0,.226,.075,.226)
  ball(tossBall,0xfff6dc,0,0,0,.075,.226,.226)
  tossBall.visible=false

  const bubbles=actors.map(a=>{
    const el=document.createElement('div')
    el.className='mm-bubble'
    const head=document.createElement('span')
    head.className='mm-bubble-head'
    const dot=document.createElement('i')
    dot.className='mm-bubble-dot'
    dot.style.background=CHAR_COLOR[a.id]??'#d97b43'
    const nameEl=document.createElement('span')
    nameEl.textContent=a.name
    head.append(dot,nameEl)
    const body=document.createElement('span')
    body.className='mm-bubble-text'
    el.append(head,body)
    layer.append(el)
    return {el,head,body,until:0,kind:'speech',visible:false}
  })

  const fxList=[]
  const projVec=new T.Vector3()

  function roomVisible(pos){
    const r=roomOf(pos)
    const idx=rooms.indexOf(r)
    return idx<0||world.interiors[idx]?.visible!==false
  }

  function spawnFx(actor,symbol,count=1){
    if(isPaused()||!actor||actor.locked||!roomVisible(actor.pos))return
    for(let i=0;i<count;i++){
      if(fxList.length>22){
        const old=fxList.shift()
        old.el.remove()
      }
      const el=document.createElement('span')
      const cls=symbol==='♪'?' music':symbol==='✨'||symbol==='🍪'||symbol==='🍊'?' spark':symbol==='💤'?' sleep':''
      el.className='mm-fx'+cls
      el.textContent=symbol
      layer.append(el)
      fxList.push({
        el,
        pos:actor.pos.clone().add(new T.Vector3((Math.random()-.5)*.45,actor.height+.12+i*.14,(Math.random()-.5)*.3)),
        age:-i*.12,
        life:1.35+Math.random()*.35,
        drift:(Math.random()-.5)*.38
      })
    }
  }

  function showBubble(actor,text,{duration=3.6,kind='speech',voice=null,fx=null}={}){
    if(!actor||actor.locked)return
    const b=bubbles[actor.id]
    b.kind=kind
    b.el.classList.toggle('thought',kind==='thought')
    b.head.style.display=kind==='thought'?'none':'inline-flex'
    b.body.textContent=text
    b.until=clock+duration
    b.visible=true
    b.el.classList.add('show')
    const p=getPlayer()
    if(voice&&near(actor.pos,p.pos)<11){
      playPlushVoice(actor.id,voice)
    }
    if(fx)spawnFx(actor,fx,1)
    if(kind==='speech'){
      brains[actor.id].talkUntil=clock+Math.min(1.7,duration*.55)
    }
  }

  function rewardBond(actor,delta,diaryNote=null){
    if(!actor||actor.locked)return
    const res=addBond(actor.id,delta)
    if(res.leveledUp){
      spawnFx(actor,'♥',3)
      showBubble(actor,`和你的默契升级成「${res.title}」啦 ♥`,{duration:4.0,kind:'speech',voice:'happy'})
      addDiaryEntry({icon:'💞',actorId:actor.id,text:`和${actor.name}越来越亲密，成为了「${res.title}」！`})
    }else if(diaryNote){
      addDiaryEntry({icon:diaryNote.icon??'♥',actorId:actor.id,text:diaryNote.text})
    }
  }

  const brains=actors.map(a=>({
    actor:a,
    reaction:null,      // {pose, mood, wag, lookCamera, lookTarget, targetYaw, snack, until}
    social:null,        // {partner, shared}
    talkUntil:0,
    tapCount:0,
    lastTap:-10,
    lastGreet:-20,
    lastBump:-10,
    musicUntil:0,
    fxCooldown:0,
    sleepFxAt:1.2+a.id*.7,
    tailUntil:0,        // Little-tail following mode!
    rubX:0,
    rubY:0
  }))

  let clock=0
  let hoveredId=null
  let lastUserAction=0
  let nextIdleCheckIn=16
  let nextSocialAt=9
  let soundEvent=null   // {pos, kind, until}
  let welcomed=false
  let rubState=null     // {actorId, lastPurr, lastHeart, gainedBond, moved}
  let ballGame=null     // {a, b, turn, maxTurns, progress, fromPos, toPos, phase}
  let snackIdx=0

  // Check away diary notes + recent trip on load
  const initialReturn=consumeTrip()
  if(initialReturn.awayMs>15*60*1000){
    const unlockedIds=actors.filter(a=>!a.locked).map(a=>a.id)
    const note=pick(AWAY_DIARY.filter(n=>unlockedIds.includes(n.actorId)))
    if(note)addDiaryEntry(note)
  }

  function noteUserActivity(){
    lastUserAction=clock
  }

  function setHover(actorId){
    hoveredId=actorId
    view.canvas.style.cursor=actorId!==null?'pointer':''
  }

  function clearSocial(id){
    const br=brains[id]
    if(!br?.social)return
    const partner=br.social.partner
    br.social=null
    if(partner&&brains[partner.id]?.social?.partner===br.actor){
      brains[partner.id].social=null
    }
  }

  function cancelBallGame(){
    if(!ballGame)return
    const {a,b}=ballGame
    ballGame=null
    tossBall.visible=false
    if(a.pose==='toss')a.pose='idle'
    if(b.pose==='toss')b.pose='idle'
  }

  // ===== Continuous Hold & Rub Head Petting! =====
  function startRub(actorId){
    const actor=actors[actorId]
    if(!actor||actor.locked||actor.pose==='sleep'||actor.pose==='held'||actor.pose==='hug')return false
    noteUserActivity()
    cancelBallGame()
    clearSocial(actorId)
    if(actor.route.length)stop(actor)
    const camYaw=heading(actor.pos,view.camera.position)
    rubState={actorId,lastPurr:clock-.2,lastHeart:clock-.2,gainedBond:0,moved:0}
    const br=brains[actorId]
    br.reaction={
      pose:actor.seat?actor.pose:'pet',
      mood:'happy',
      wag:1,
      lookCamera:true,
      targetYaw:actor.seat?null:camYaw,
      until:clock+1.5
    }
    if(!actor.seat)actor.pose='pet'
    actor.poke?.(.1)
    return true
  }

  function moveRub(dx,dy){
    if(!rubState)return
    const actor=actors[rubState.actorId]
    const br=brains[rubState.actorId]
    if(!actor||!br)return
    rubState.moved+=hypot(dx,dy)
    br.rubX=clamp(br.rubX+dx*.018,-1,1)
    br.rubY=clamp(br.rubY+dy*.014,-1,1)
    if(br.reaction)br.reaction.until=clock+1.6
    if(rubState.moved>14){
      if(clock-rubState.lastHeart>.42){
        rubState.lastHeart=clock
        spawnFx(actor,'♥',1)
        actor.poke?.(.07)
      }
      if(clock-rubState.lastPurr>.62){
        rubState.lastPurr=clock
        playPlushVoice(actor.id,'purr')
        if(rubState.gainedBond<3){
          rubState.gainedBond++
          rewardBond(actor,1)
        }
        if(rubState.gainedBond===1){
          showBubble(actor,pick(RUB_LINES[actor.id]),{duration:3.0,kind:'speech'})
        }
      }
    }
  }

  function endRub(){
    if(!rubState)return false
    const {actorId,moved,gainedBond}=rubState
    rubState=null
    const actor=actors[actorId]
    const br=brains[actorId]
    if(br){br.rubX=0;br.rubY=0}
    if(moved>18&&actor){
      actor.poke?.(.12)
      if(gainedBond>=2){
        addDiaryEntry({icon:'♥',actorId:actor.id,text:`被温柔地揉了好一会儿小脑袋，${actor.name}舒服得直呼噜。`})
        // High-affection plush may become your happy "little tail"!
        if(actor!==getPlayer()&&(getSave().social?.bonds?.[actor.id]??0)>=35&&Math.random()<.55){
          br.tailUntil=clock+16
        }
      }
      return true
    }
    return false
  }

  function interactActor(actorId,part='head'){
    const actor=actors[actorId]
    if(!actor||actor.locked)return
    noteUserActivity()
    cancelBallGame()
    const br=brains[actorId]
    if(clock-br.lastTap<3.2)br.tapCount++
    else br.tapCount=1
    br.lastTap=clock

    if(actor.pose==='sleep'||(actor.pose==='lounge'&&actor.sofaNap)){
      actor.poke?.(.09)
      if(actor.seat===world.places.sofa)world.interiors[0]?.userData?.tuckSofaBlanket?.()
      else world.interiors[1]?.userData?.tuckBlanket?.(actor.seatSlot??0)
      showBubble(actor,SLEEP_MURMURS[actorId]??SLEEP_MURMURS[0],{
        duration:3.2,kind:'thought',voice:'yawn',fx:'♥'
      })
      rewardBond(actor,2,{icon:'🛏️',text:`悄悄帮熟睡的${actor.name}掖好了暖暖小被角。`})
      return
    }
    if(actor.pose==='held'||actor.pose==='hug'){
      actor.poke?.(.14)
      showBubble(actor,pick(PET_LINES[actorId]),{duration:2.6,kind:'speech',voice:'pet',fx:'♥'})
      return
    }

    clearSocial(actorId)
    if(actor.route.length)stop(actor)
    const camYaw=heading(actor.pos,view.camera.position)

    if(part==='head'){
      actor.poke?.(.2)
      const isShy=br.tapCount>=3
      const pose=actor.seat?actor.pose:(isShy?'shy':'pet')
      br.reaction={
        pose,
        mood:isShy?'shy':'happy',
        wag:1,
        lookCamera:true,
        targetYaw:actor.seat?null:camYaw,
        until:clock+2.7
      }
      if(!actor.seat)actor.pose=pose
      actor.next=Math.max(actor.next,clock+4.5)
      showBubble(actor,pick(isShy?SHY_LINES[actorId]:PET_LINES[actorId]),{
        duration:3.2,kind:'speech',voice:isShy?'shy':'pet'
      })
      spawnFx(actor,'♥',isShy?3:2)
      if(actor===getPlayer())life.boost(0,2)
      rewardBond(actor,2)
      if(actor!==getPlayer()&&(getSave().social?.bonds?.[actor.id]??0)>=55&&Math.random()<.35){
        br.tailUntil=clock+15
      }
    }else{
      actor.poke?.(.24)
      const isCheer=br.tapCount>=3&&Math.random()<.45
      const pose=actor.seat?actor.pose:(isCheer?'cheer':'tickle')
      br.reaction={
        pose,
        mood:'happy',
        wag:1,
        lookCamera:true,
        targetYaw:actor.seat?null:camYaw,
        until:clock+2.4
      }
      if(!actor.seat)actor.pose=pose
      actor.next=Math.max(actor.next,clock+4.2)
      showBubble(actor,pick(TICKLE_LINES[actorId]),{
        duration:3.0,kind:'speech',voice:'tickle'
      })
      spawnFx(actor,isCheer?'✨':'♪',2)
      rewardBond(actor,1)
    }
  }

  // ===== Hand-Feeding 3D Snacks! =====
  function feedSnack(targetActor,kind=null){
    const actor=targetActor??getPlayer()
    if(!actor||actor.locked)return
    noteUserActivity()
    cancelBallGame()
    clearSocial(actor.id)
    const keys=['cookie','berry','orange']
    const snackKey=kind&&SNACK_META[kind]?kind:keys[snackIdx++%keys.length]
    const meta=SNACK_META[snackKey]
    if(actor.route.length)stop(actor)
    const p=getPlayer()
    const faceTarget=actor===p?view.camera.position:p.pos
    const br=brains[actor.id]
    br.reaction={
      pose:'eat',
      mood:'happy',
      wag:1,
      snack:snackKey,
      lookCamera:actor===p,
      lookTarget:actor===p?null:p.pos.clone().add(new T.Vector3(0,p.height*.75,0)),
      targetYaw:actor.seat?null:heading(actor.pos,faceTarget),
      until:clock+3.4
    }
    if(!actor.seat)actor.pose='eat'
    actor.poke?.(.14)
    actor.next=Math.max(actor.next,clock+5.2)
    life.boost(meta.food,4,false)
    showBubble(actor,`${meta.icon} ${pick(SNACK_LINES[actor.id])}`,{
      duration:3.5,kind:'speech',voice:'munch',fx:meta.icon
    })
    spawnFx(actor,'♥',1)
    rewardBond(actor,4,{icon:meta.icon,text:`亲手喂给${actor.name}一份${meta.name}，它开心得眯起了笑眼。`})
    refresh?.()
  }

  // ===== Living-Room Carpet Ball-Toss Mini-Game! =====
  function startBallToss(friend){
    const p=getPlayer()
    if(!friend||friend===p||friend.locked||friend.pose==='sleep'||isBusy())return false
    noteUserActivity()
    cancelBallGame()
    clearSocial(p.id)
    clearSocial(friend.id)
    stop(p)
    stop(friend)
    const d=near(p.pos,friend.pos)
    if(d<2.1||d>4.2){
      const spot=freeSide(p,heading(p.pos,friend.pos),2.65)
      if(world.clear(spot.x,spot.z))friend.pos.copy(spot)
    }
    p.root.rotation.y=heading(p.pos,friend.pos)
    friend.root.rotation.y=heading(friend.pos,p.pos)
    p.pose='toss'
    friend.pose='toss'
    p.next=friend.next=clock+10
    ballGame={
      a:p,b:friend,
      turn:0,maxTurns:5,
      progress:0,
      from:p,to:friend
    }
    tossBall.visible=true
    playBounce()
    showBubble(p,'接好咯，看我的软绵绵高抛球！ ⚽',{duration:2.6,kind:'speech',voice:'toss'})
    return true
  }

  function updateBallGame(dt){
    if(!ballGame)return
    const {a,b}=ballGame
    if(a.locked||b.locked||a.seat||b.seat||a.route.length||b.route.length){
      cancelBallGame()
      return
    }
    face(a,heading(a.pos,b.pos),dt)
    face(b,heading(b.pos,a.pos),dt)
    ballGame.progress+=dt*1.05
    const t=clamp(ballGame.progress,0,1)
    const fromP=ballGame.from.pos
    const toP=ballGame.to.pos
    const x=T.MathUtils.lerp(fromP.x,toP.x,t)
    const z=T.MathUtils.lerp(fromP.z,toP.z,t)
    const arcY=1.05+sin(t*PI)*1.55
    tossBall.position.set(x,arcY,z)
    tossBall.rotation.x+=dt*7
    tossBall.rotation.z+=dt*5
    if(ballGame.progress>=1){
      ballGame.progress=0
      ballGame.turn++
      const catcher=ballGame.to
      catcher.poke?.(.15)
      playBounce()
      spawnFx(catcher,'✨',1)
      if(ballGame.turn===1){
        showBubble(catcher,pick(['接住啦！还给你~','哇差一点没抱住，哈哈！','软软的球球接稳咯！']),{duration:2.2,kind:'speech',voice:'toss'})
      }else if(ballGame.turn===3){
        showBubble(catcher,pick(['哈哈好准呀，再来一球！','接球大成功 ✨']),{duration:2.2,kind:'speech',voice:'giggle'})
      }
      if(ballGame.turn>=ballGame.maxTurns){
        const partner=b
        cancelBallGame()
        a.pose='cheer';partner.pose='cheer'
        brains[a.id].reaction={pose:'cheer',mood:'happy',wag:1,until:clock+2.2}
        brains[partner.id].reaction={pose:'cheer',mood:'happy',wag:1,until:clock+2.2}
        showBubble(partner,'抛球太好玩啦！下次还要一起玩 ♥',{duration:3.2,kind:'speech',voice:'happy',fx:'♥'})
        rewardBond(partner,5,{icon:'⚽',text:`和${partner.name}在地毯上玩了抛球游戏，两个小毛绒笑得前仰后合！`})
        return
      }
      const prevFrom=ballGame.from
      ballGame.from=ballGame.to
      ballGame.to=prevFrom
    }
  }

  // ===== Beckon Family (招手集合 / 叫伙伴来沙发一起坐!) =====
  function beckonFamily(){
    const p=getPlayer()
    if(isBusy())return
    noteUserActivity()
    cancelBallGame()
    if(!p.seat){
      p.pose='wave'
      brains[p.id].reaction={pose:'wave',mood:'happy',wag:1,until:clock+2.0}
    }
    playPlushVoice(p.id,'greet')
    const onSofa=p.seat===world.places.sofa
    showBubble(p,onSofa?'快来沙发一起窝着呀~ 🛋️':'大家过来一起玩吧~ 👋',{duration:2.8,kind:'speech'})
    let invited=0
    for(const a of actors){
      if(a===p||a.locked||a.pose==='sleep'||a.pose==='hug'||a.pose==='held')continue
      if(invited>=3)break
      clearSocial(a.id)
      stop(a)
      spawnFx(a,'！',1)
      invited++
      if(onSofa&&world.places.sofa.slots){
        const taken=new Set(actors.filter(o=>o.seat===world.places.sofa).map(o=>o.seatSlot))
        const freeIdx=world.places.sofa.slots.findIndex((_,idx)=>!taken.has(idx))
        if(freeIdx!==-1){
          const slot=world.places.sofa.slots[freeIdx]
          go(a,slot.approach,()=>{
            use(a,world.places.sofa)
            showBubble(a,pick(['来啦来啦，挤一挤更暖和 ♥','一起窝沙发最棒了！']),{duration:3.0,kind:'speech',voice:'happy',fx:'♥'})
          })
          continue
        }
      }
      const ang=heading(p.pos,a.pos)+(invited-1.5)*.65
      const spot=freeSide(p,ang,1.65+invited*.22)
      go(a,spot,()=>{
        a.root.rotation.y=heading(a.pos,p.pos)
        a.pose='cheer'
        brains[a.id].reaction={pose:'cheer',mood:'happy',wag:1,lookTarget:p.pos,until:clock+2.4}
        a.next=clock+5.5
        if(invited===1){
          showBubble(a,pick(['来啦来啦！','怎么啦，要一起玩吗 ✨','小跑过来集合！']),{duration:2.8,kind:'speech',voice:'greet'})
        }
      })
    }
  }

  // ===== Cute Dynamic Collision Bump! =====
  function onBump(a,b){
    if(clock-brains[a.id].lastBump<8||clock-brains[b.id].lastBump<8)return
    if(a.seat||b.seat||a.pose==='hug'||b.pose==='hug'||a.pose==='held'||b.pose==='held'||ballGame)return
    brains[a.id].lastBump=clock
    brains[b.id].lastBump=clock
    const ang=heading(a.pos,b.pos)
    // Gentle soft bounce apart
    const backA=new T.Vector3(a.pos.x-sin(ang)*.32,0,a.pos.z-cos(ang)*.32)
    const backB=new T.Vector3(b.pos.x+sin(ang)*.32,0,b.pos.z+cos(ang)*.32)
    if(world.clear(backA.x,backA.z))a.pos.copy(backA)
    if(world.clear(backB.x,backB.z))b.pos.copy(backB)
    a.poke?.(.18);b.poke?.(.18)
    for(const [one,other] of [[a,b],[b,a]]){
      if(one.route.length)stop(one)
      one.pose='bump'
      brains[one.id].reaction={
        pose:'bump',mood:'surprised',wag:0,
        lookTarget:other.pos.clone().add(new T.Vector3(0,other.height*.75,0)),
        targetYaw:heading(one.pos,other.pos),
        until:clock+1.5
      }
      one.next=clock+2.8
    }
    spawnFx(a,'！',1)
    if(near(a.pos,getPlayer().pos)<11)playPlushVoice(a.id,'bump')
    showBubble(a,pick(BUMP_LINES[a.id]),{duration:2.5,kind:'speech'})
  }

  // ===== Expressive Reaction Hook (for Interactive Chat & AI!) =====
  function applyEmotion(actor,emotion='happy',text=null){
    if(!actor||actor.locked)return
    const map={
      happy:{pose:'cheer',mood:'happy',voice:'happy',fx:'♥',wag:1},
      shy:{pose:'shy',mood:'shy',voice:'shy',fx:'♥',wag:.7},
      sleepy:{pose:'yawn',mood:'sleepy',voice:'yawn',fx:'💤',wag:0},
      curious:{pose:'chat',mood:'curious',voice:'notice',fx:'✨',wag:.5},
      surprised:{pose:'bump',mood:'surprised',voice:'bump',fx:'！',wag:.4},
      cheer:{pose:'cheer',mood:'happy',voice:'giggle',fx:'✨',wag:1},
      hug:{pose:'pet',mood:'happy',voice:'hug',fx:'♥',wag:1},
      cozy:{pose:'pet',mood:'happy',voice:'pet',fx:'♥',wag:.8},
      dance:{pose:'dance',mood:'happy',voice:'happy',fx:'♪',wag:1}
    }
    const cfg=map[emotion]??map.happy
    const p=getPlayer()
    const br=brains[actor.id]
    br.reaction={
      pose:actor.seat?actor.pose:cfg.pose,
      mood:cfg.mood,
      wag:cfg.wag,
      lookCamera:actor===p,
      lookTarget:actor===p?null:p.pos.clone().add(new T.Vector3(0,p.height*.75,0)),
      targetYaw:actor.seat?null:heading(actor.pos,actor===p?view.camera.position:p.pos),
      until:clock+3.4
    }
    if(!actor.seat&&!actor.route.length)actor.pose=cfg.pose
    actor.poke?.(.14)
    if(text){
      showBubble(actor,text,{duration:4.0,kind:'speech',voice:cfg.voice,fx:cfg.fx})
    }else{
      playPlushVoice(actor.id,cfg.voice)
      spawnFx(actor,cfg.fx,1)
    }
  }

  function pairLines(aId,bId){
    const key=aId<bId?`${aId}-${bId}`:`${bId}-${aId}`
    const pool=PAIR_CHATS[key]
    if(!pool?.length)return [['今天家里真暖和呀~','是呀，大家都在一起最开心！']]
    const chosen=pick(pool)
    return aId<bId?chosen:[chosen[1],chosen[0]]
  }

  function startChat(a,b,spontaneous=true){
    if(!a||!b||a===b||a.locked||b.locked)return false
    if(a.seat||b.seat||a.pose==='hug'||b.pose==='hug'||a.pose==='held'||b.pose==='held')return false
    clearSocial(a.id)
    clearSocial(b.id)
    stop(a)
    stop(b)
    const lines=pairLines(a.id,b.id)
    const wantHug=spontaneous&&Math.random()<.3&&(a.id===3||b.id===3||a.id===4||b.id===4)
    const shared={
      a,b,
      turns:[
        {speaker:a,listener:b,text:lines[0],pose:'chat',voice:'chat'},
        {speaker:b,listener:a,text:lines[1],pose:'happy',voice:'pet'}
      ],
      idx:0,
      nextTurn:clock,
      endHug:wantHug,
      hugUntil:0
    }
    brains[a.id].social={partner:b,shared}
    brains[b.id].social={partner:a,shared}
    a.next=b.next=clock+9.5
    return true
  }

  function onEvent(kind,pos=null,extra=''){
    const p=getPlayer()
    const origin=pos??p.pos.clone()
    const isMusic=kind==='piano'||kind==='record'||kind==='chime'
    soundEvent={pos:origin.clone(),kind,until:clock+(isMusic?8.5:4.5)}

    if(kind==='hug'){
      const partner=extra
      if(partner&&typeof partner==='object'){
        spawnFx(p,'♥',2)
        spawnFx(partner,'♥',2)
        playPlushVoice(p.id,'hug')
        playPlushVoice(partner.id,'hug')
        showBubble(partner,pick(['抱抱最暖和啦 ♥','贴贴~充到满格电啦！','软绵绵的好舒服 ♥']),{duration:2.8,kind:'speech'})
        rewardBond(partner,3,{icon:'🤗',text:`${p.name}和${partner.name}紧紧抱在一起充了满满的电 ♥`})
      }
      return
    }

    if(kind==='sit'||kind==='lounge'){
      // When player sits or lies down on multi-seat sofa, invite an idle sibling to cozy up on a free end!
      if(extra===world.places.sofa&&world.places.sofa.slots){
        const taken=new Set(actors.filter(o=>o.seat===world.places.sofa).flatMap(o=>o.pose==='lounge'?[0,2]:[o.seatSlot]))
        const freeIdx=world.places.sofa.slots.findIndex((_,idx)=>!taken.has(idx))
        if(freeIdx!==-1){
          const buddy=actors.find(a=>a!==p&&!a.locked&&!a.seat&&!a.route.length&&!brains[a.id].social&&a.pose!=='sleep'&&near(a.pos,p.pos)<9)
          if(buddy&&Math.random()<.68){
            const slot=world.places.sofa.slots[freeIdx]
            go(buddy,slot.approach,()=>{
              if(p.seat===world.places.sofa){
                use(buddy,world.places.sofa)
                showBubble(buddy,kind==='lounge'?pick(['躺沙发好惬意呀，我也坐旁边陪你 ♥','给你盖好小毯子，一起看电视~']):pick(['往旁边挪一点点，我也来靠着你 ♥','一起窝沙发看电视最舒服啦~','沙发软绵绵的，挨着你真暖和！']),{
                  duration:3.4,kind:'speech',voice:'happy',fx:'♥'
                })
                rewardBond(buddy,2)
              }
            })
          }
        }
      }
      return
    }

    if(kind==='meal'||kind==='wake'){
      const speaker=actors.find(a=>a!==p&&!a.locked)??p
      showBubble(speaker,kind==='meal'?'吃饱饱啦，肚子圆滚滚的真幸福 🥞':'早安呀！新的一天精力满满 ☀️',{
        duration:3.4,kind:'speech',voice:'happy',fx:'✨'
      })
      addDiaryEntry({icon:kind==='meal'?'🥞':'🌅',actorId:speaker.id,text:kind==='meal'?'全家围在餐桌前吃了一顿热乎乎的美餐。':'睡到清晨醒来，大家都元气满满！'})
      return
    }

    if(kind==='select'){
      const picked=extra
      if(picked&&typeof picked==='object'&&!picked.locked){
        picked.poke?.(.13)
        if(picked.pose!=='sleep'){
          brains[picked.id].reaction={
            pose:picked.seat?picked.pose:'wave',
            mood:'happy',
            wag:.9,
            lookCamera:true,
            targetYaw:picked.seat?null:heading(picked.pos,view.camera.position),
            until:clock+1.8
          }
          if(!picked.seat&&!picked.route.length)picked.pose='wave'
          playPlushVoice(picked.id,'greet')
          spawnFx(picked,'✨',1)
        }
      }
      return
    }

    if(kind==='weather'){
      const sky=extra
      const watcher=actors.find(a=>!a.locked&&a.pose!=='sleep'&&roomOf(a.pos)===roomOf(p.pos))
      if(watcher&&WEATHER_LINES[sky]){
        const win=new T.Vector3(roomOf(watcher.pos).x,2.6,roomOf(watcher.pos).z-4.5)
        brains[watcher.id].reaction={
          pose:watcher.seat?watcher.pose:'lookOut',
          mood:sky==='sun'?'happy':'curious',
          wag:.6,
          lookTarget:win,
          until:clock+3.6
        }
        if(!watcher.seat&&!watcher.route.length)watcher.pose='lookOut'
        showBubble(watcher,WEATHER_LINES[sky][watcher.id],{
          duration:3.6,kind:'speech',voice:'notice',fx:sky==='snow'?'❄️':sky==='rain'?'🌧️':'☀️'
        })
        if(sky==='snow'||sky==='rain'){
          addDiaryEntry({icon:sky==='snow'?'❄️':'🌧️',actorId:watcher.id,text:`窗外飘起了${sky==='snow'?'雪花':'细雨'}，${watcher.name}凑在窗边看了好久。`})
        }
      }
      return
    }

    if(kind==='time'){
      const h=Number(extra)
      const watcher=actors.find(a=>!a.locked&&a.pose!=='sleep'&&roomOf(a.pos)===roomOf(p.pos))
      if(watcher){
        const line=h>=20?'天黑啦，屋里暖灯亮起来好温柔 🌙'
          :h>=17?'窗外染成晚霞的颜色啦 🌅'
          :h<=9?'清晨的阳光照进客厅啦 ☀️'
          :'午后暖洋洋的，真惬意呀~'
        showBubble(watcher,line,{duration:3.2,kind:'thought',voice:h>=20?'yawn':'notice'})
      }
      return
    }

    if(kind==='fixture'){
      const fid=extra?.id,label=extra?.label??''
      const watcher=actors.find(a=>a!==p&&!a.locked&&a.pose!=='sleep'&&roomOf(a.pos)===roomOf(origin))
      if(watcher){
        const br=brains[watcher.id]
        br.reaction={
          pose:watcher.seat?watcher.pose:'cheer',
          mood:'happy',wag:.9,
          lookTarget:origin.clone().add(new T.Vector3(0,1.1,0)),
          until:clock+2.8
        }
        const line=fid==='tvdial'
          ?(label.includes('98.6')&&watcher.id===4?'📡 是 FM 98.6 电台！好怀念的声音 ♥':`📺 换台啦！我也爱看《${label}》~`)
          :fid==='pot'?'🍲 咕嘟咕嘟冒热气啦，闻起来像蜂蜜炖菜！'
          :fid==='skillet'?'🍳 煎锅擦得亮晶晶的，快去摊蜂蜜松饼吧！'
          :fid==='fridge'?'🧊 冰箱门一开冷气凉丝丝的，分我一口小布丁嘛~'
          :fid==='fruitbowl'?'🍎 新鲜水果真甜呀！'
          :fid==='alarm'?'⏰ 叮铃铃~精神一下就清醒啦！'
          :fid==='clownfish'?'🐠 小丑鱼抱枕翻跟头啦，软乎乎超解压！'
          :fid==='cushion'?'🛋️ 拍松的抱枕弹得好高，靠起来更软乎啦~'
          :fid==='houseplant'?'🌱 浇过水的小盆栽开出新花苞啦！'
          :fid==='dresser'?'🧦 抽屉里叠得整整齐齐的都是大家的小饰品~'
          :fid==='deskbook'?'📖 哗啦翻开新的一页，里面藏着冒险彩蛋呢！'
          :fid==='painting'?`🖼️ 换上了《${label||'新风景画'}》，书房更有气氛啦~`
          :fid==='window'?(label==='drawn'?'🪟 拉上半掩窗帘，屋里更温馨私密啦~':'🪟 拉开窗帘晒晒阳光，真亮堂！')
          :null
        if(line)showBubble(watcher,line,{duration:3.2,kind:'speech',voice:'notice',fx:'✨'})
      }
      return
    }

    if(kind==='design'){
      const nearby=actors.find(a=>a!==p&&!a.locked&&!a.seat&&near(a.pos,p.pos)<9)
      if(nearby){
        showBubble(nearby,pick(['哇，家里焕然一新啦 ✨','这样布置看起来好温馨！','我好喜欢这个新搭配~']),{
          duration:3.6,kind:'speech',voice:'happy',fx:'✨'
        })
      }
      return
    }

    let gathered=0
    for(const a of actors){
      if(a.locked||a.pose==='sleep'||a.pose==='hug'||a.pose==='held')continue
      if(a===p&&!isWatching())continue
      const dist=near(a.pos,origin)
      const sameRoom=roomOf(a.pos)===roomOf(origin)
      if(!sameRoom&&dist>9.5)continue

      const br=brains[a.id]
      if(isMusic){
        spawnFx(a,'♪',1)
        if(!a.seat&&gathered<2&&!br.social){
          gathered++
          clearSocial(a.id)
          const danceFn=()=>{
            a.pose='dance'
            a.next=clock+7.5
            br.musicUntil=clock+7.5
            br.reaction={pose:'dance',mood:'happy',wag:1,lookTarget:origin.clone(),until:clock+7.5}
            if(gathered===1){
              const line=kind==='chime'&&a.id===2?'🐚 听！海浪从窗户跑进来啦！':MUSIC_REACTIONS[a.id]
              showBubble(a,line,{duration:3.6,kind:'speech',voice:'happy',fx:'♪'})
            }
          }
          if(dist>2.5){
            const spot=freeSide({pos:origin},heading(origin,a.pos)+gathered*.65,1.85)
            go(a,spot,danceFn)
          }else{
            stop(a)
            danceFn()
          }
        }else{
          br.musicUntil=clock+6.5
          if(gathered===0&&kind==='chime'&&a.id===2){
            showBubble(a,'🐚 听！是海湾的风铃声~',{duration:3.2,kind:'speech',voice:'happy',fx:'♪'})
          }
        }
      }else if(kind==='fountain'||kind==='plant'){
        if(sameRoom&&gathered<1&&!br.social){
          gathered++
          showBubble(a,kind==='fountain'?'🍪 蜂蜜下午茶！闻着好香呀~':'🍊 小橘子看起来酸甜多汁！',{
            duration:3.2,kind:'speech',voice:'notice',fx:'✨'
          })
          br.reaction={pose:a.seat?a.pose:'cheer',mood:'happy',wag:.9,lookTarget:origin.clone(),until:clock+2.6}
          if(!a.seat)a.pose='cheer'
        }
      }else if(kind==='globe'&&a.id===4&&sameRoom){
        showBubble(a,'🌍 悉尼到北京刚好九千公里，现在我到家啦 ♥',{
          duration:3.8,kind:'speech',voice:'pet',fx:'♥'
        })
      }
    }
  }

  function takenSlotsOf(place){
    const s=new Set()
    for(const o of actors){
      if(o.locked||o.seat!==place)continue
      if(place===world.places.sofa&&o.pose==='lounge'){s.add(0);s.add(2)}
      else s.add(o.seatSlot??0)
    }
    return s
  }

  function hasFreeSeat(place){
    if(!place)return false
    if(place.slots){
      return takenSlotsOf(place).size<place.slots.length
    }
    return !actors.some(o=>!o.locked&&o.seat===place)
  }

  function nextFreeApproach(place){
    if(place.slots){
      const taken=takenSlotsOf(place)
      const slot=place.slots.find((_,i)=>!taken.has(i))
      if(slot)return slot.approach
    }
    return place.approach
  }

  function walkToSpot(actor,targetPos,yaw,endPose,endMood='normal',bubbleText=null,bubbleKind='thought',voice=null){
    const paths=getPaths()
    if(!paths)return false
    let dest=targetPos
    if(!world.clear(dest.x,dest.z)){
      dest=freeSide({pos:targetPos},0,1.15)
    }
    if(!world.clear(dest.x,dest.z))return false
    go(actor,dest,()=>{
      actor.root.rotation.y=yaw
      actor.pose=endPose
      actor.next=clock+6.5+Math.random()*5.5
      if(endMood!=='normal'){
        brains[actor.id].reaction={pose:endPose,mood:endMood,wag:endMood==='happy'?.8:0,until:clock+5.2}
      }
      if(bubbleText){
        showBubble(actor,bubbleText,{duration:3.6,kind:bubbleKind,voice})
      }
    })
    return true
  }

  // Living Utility AI: needs, weather, time, bonds ("little tail"), multi-seat sofa/bed, & sibling social chats!
  function chooseNext(actor){
    if(actor.locked)return
    const br=brains[actor.id]
    if(br.social||(br.reaction&&clock<br.reaction.until)||ballGame)return
    stop(actor)

    const p=getPlayer()
    const {food,energy,hour,sky}=life.stats(actor.id)
    const {places}=world
    const save=getSave()
    const isNight=hour>=21.2||hour<6.2
    const bond=save.social?.bonds?.[actor.id]??12

    // 0. High-bond "Little Tail" mode: happily follows player around!
    if(actor!==p&&!isWatching()&&!p.seat&&(clock<br.tailUntil||(bond>=48&&Math.random()<.24))){
      if(clock>=br.tailUntil)br.tailUntil=clock+14
      const dist=near(actor.pos,p.pos)
      if(dist>2.3&&dist<16){
        const spot=freeSide(p,p.root.rotation.y+PI+(actor.id-2)*.45,1.65)
        if(world.clear(spot.x,spot.z)){
          go(actor,spot,()=>{
            actor.root.rotation.y=heading(actor.pos,p.pos)
            actor.pose='idle'
            actor.next=clock+3.2
            if(Math.random()<.35){
              showBubble(actor,pick(['跟着你走好安心呀 ♥','去哪儿呢？带我一起嘛~','当你的小尾巴！']),{duration:2.8,kind:'thought'})
            }
          })
          return
        }
      }
    }

    // 1. Sleepy / late night -> yawn & head to multi-seat bed
    if((energy<38||(isNight&&Math.random()<.55))&&hasFreeSeat(places.bed)){
      if(Math.random()<.42){
        actor.pose='yawn'
        br.reaction={pose:'yawn',mood:'sleepy',until:clock+2.4}
        actor.next=clock+2.6
        showBubble(actor,SLEEPY_LINES[actor.id],{duration:3.0,kind:'thought',voice:'yawn',fx:'💤'})
        return
      }
      go(actor,nextFreeApproach(places.bed),()=>{
        use(actor,places.bed)
        showBubble(actor,'晚安…盖好小被子 🌙',{duration:2.8,kind:'thought',fx:'💤'})
      })
      return
    }

    // 1.5 Brother Bear (id 1) affectionate bedside caretaking when Baby Bear or Bubu is sleeping!
    if(actor.id===1&&Math.random()<.55){
      const sleeper=actors.find(o=>(o.id===3||o.id===4)&&!o.locked&&o.pose==='sleep'&&o.seat===places.bed)
      if(sleeper){
        const slot=places.bed.slots?.[sleeper.seatSlot??0]??places.bed
        go(actor,slot.approach,()=>{
          actor.root.rotation.y=heading(actor.pos,sleeper.pos)
          actor.pose='chat'
          world.interiors[1]?.userData?.tuckBlanket?.(sleeper.seatSlot??0)
          brains[actor.id].reaction={pose:'chat',mood:'happy',wag:.6,lookTarget:sleeper.pos,until:clock+3.6}
          actor.next=clock+4.2
          showBubble(actor,`嘘…帮${sleeper.name}把星星被角掖好啦，做个好梦 🌙`,{duration:3.6,kind:'thought',fx:'♥'})
          addDiaryEntry({icon:'🛏️',actorId:1,text:`熊哥哥悄悄走进卧室，帮睡着的${sleeper.name}掖好了星星小被角。`})
        })
        return
      }
    }

    // 1.6 Puppy Benben (id 2) joyful little twirl spin!
    if(actor.id===2&&Math.random()<.22){
      actor.pose='spin'
      br.reaction={pose:'spin',mood:'happy',wag:1,until:clock+2.4}
      actor.next=clock+3.2
      showBubble(actor,pick(['汪呜~开心得转圈圈！','垂耳飞起来咯 ✨']),{duration:2.8,kind:'speech',voice:'giggle',fx:'✨'})
      return
    }

    // 2. Hungry -> kitchen stove or tea stand
    if(food<38){
      const teaPos=decor.positionOf('fountain')
      if(teaPos&&Math.random()<.55){
        const spot=freeSide({pos:teaPos},0,1.5)
        if(walkToSpot(actor,spot,heading(spot,teaPos),'cheer','happy',HUNGRY_LINES[actor.id],'thought','notice'))return
      }
      if(hasFreeSeat(places.stove)){
        go(actor,places.stove.approach,()=>{
          use(actor,places.stove)
          showBubble(actor,HUNGRY_LINES[actor.id],{duration:3.2,kind:'thought',voice:'notice'})
        })
        return
      }
    }

    // 3. Spontaneous sibling social visit!
    if(clock>=nextSocialAt&&Math.random()<.36){
      const candidates=actors.filter(o=>
        o!==actor&&!o.locked&&!o.seat&&!o.route.length
        &&(o!==p||isWatching())
        &&!brains[o.id].social
        &&o.pose!=='hug'&&o.pose!=='held'&&o.pose!=='sleep'
        &&near(o.pos,actor.pos)<14
      )
      if(candidates.length){
        // Bubu loves visiting Brother Bear; Baby Bear loves visiting big siblings; Veggie duo love visiting each other!
        let target=pick(candidates)
        if(actor.id===4&&candidates.some(c=>c.id===1)&&Math.random()<.55){
          target=candidates.find(c=>c.id===1)
        }else if(actor.id===5&&candidates.some(c=>c.id===6)&&Math.random()<.55){
          target=candidates.find(c=>c.id===6)
        }else if(actor.id===6&&candidates.some(c=>c.id===5)&&Math.random()<.55){
          target=candidates.find(c=>c.id===5)
        }else if(actor.id===3&&candidates.some(c=>c.id<2)&&Math.random()<.55){
          target=pick(candidates.filter(c=>c.id<2))
        }
        const spot=freeSide(target,heading(target.pos,actor.pos),1.48)
        if(world.clear(spot.x,spot.z)){
          nextSocialAt=clock+14+Math.random()*10
          go(actor,spot,()=>{
            if(!target.seat&&!target.route.length&&near(actor.pos,target.pos)<2.6){
              startChat(actor,target,true)
            }else{
              actor.pose='idle'
              actor.next=clock+3
            }
          })
          return
        }
      }
    }

    // 4. Rain/Snow window gazing (using guaranteed clear window spots!)
    if((sky==='rain'||sky==='snow')&&Math.random()<.35){
      const win=pick(WINDOW_SPOTS)
      if(walkToSpot(actor,win.pos,win.yaw,'lookOut','curious',WEATHER_LINES[sky][actor.id],'thought')){
        return
      }
    }

    // 5. Visit a placed special furniture piece!
    const favoriteFurniture=[
      ['piano','record','pouf','fountain'],
      ['globe','easel','clock','fountain'],
      ['flowers','pouf','plant','piano'],
      ['tent','pouf','fountain','piano'],
      ['globe','record','tent','clock'],
      ['flowers','plant','pouf','record'],
      ['plant','flowers','piano','tent']
    ][actor.id]??['piano','pouf']
    const placed=favoriteFurniture.filter(id=>decor.positionOf(id))
    if(placed.length&&Math.random()<.32){
      const fid=pick(placed)
      const fpos=decor.positionOf(fid)
      if(fpos){
        const spot=freeSide({pos:fpos},Math.random()*PI*2,1.55)
        const lines=FURNITURE_LINES[fid]
        const pose=fid==='record'||fid==='piano'?'dance':'lookOut'
        const mood=fid==='record'||fid==='piano'?'happy':'curious'
        if(walkToSpot(actor,spot,heading(spot,fpos),pose,mood,lines?pick(lines):null,'thought',pose==='dance'?'happy':null)){
          return
        }
      }
    }

    // 6. Personality-weighted home places (supports multi-seat sofa, dining stools & cozy reading nook!)
    const prefs=[
      ['sofa','nook','desk','play','stove','dining'],
      ['stove','dining','desk','sofa','bed'],
      ['play','sofa','nook','dining','stove'],
      ['play','bed','sofa','nook','dining'],
      ['sofa','nook','desk','dining','bed'],
      ['nook','sofa','dining','desk','play'],
      ['play','sofa','dining','nook','bed']
    ][actor.id]??['sofa','desk']
    const choice=pick(prefs)
    if(choice!=='play'&&places[choice]&&hasFreeSeat(places[choice])){
      const pl=places[choice]
      go(actor,nextFreeApproach(pl),()=>{
        use(actor,pl)
        if(Math.random()<.48){
          const pool=choice==='sofa'?[WEATHER_LINES[sky][actor.id],'沙发软软的，靠着看会儿电视真舒服~']
            :choice==='nook'?['窝在阅读角大抱枕里最惬意啦 📖','软垫暖洋洋的，差点要眯着咯~']
            :choice==='dining'?['在早餐桌喝杯热可可真香 ☕','坐这儿等香喷喷的新鲜料理~']
            :choice==='desk'?['翻翻绘本，里面有好多故事 📖','书房静悄悄的真好。']
            :choice==='stove'?['锅里咕嘟咕嘟响，今天做点什么拿手菜呢 🍳','厨房暖洋洋的~']
            :['盖好被子眯一会儿… 💤']
          showBubble(actor,pick(pool),{duration:3.4,kind:'thought'})
        }
      })
      return
    }

    // 7. Cozy stroll + natural idle fidget
    const room=roomOf(actor.pos)
    for(let i=0;i<14;i++){
      const end=new T.Vector3(room.x+Math.random()*7-3.5,0,room.z+Math.random()*5-2)
      if(!world.clear(end.x,end.z)||near(end,actor.pos)<1.5||actors.some(a=>!a.locked&&near(a.pos,end)<1.25))continue
      go(actor,end,()=>{
        const fidgets=actor.id===3?['play','rub','yawn','idle']
          :actor.id===2?['play','lookOut','cheer','idle']
          :['idle','yawn','rub','lookOut']
        const f=pick(fidgets)
        actor.pose=f
        actor.next=clock+4.5+Math.random()*4.5
        if(f==='yawn'||f==='rub'){
          brains[actor.id].reaction={pose:f,mood:'sleepy',until:clock+2.8}
          spawnFx(actor,'💤',1)
        }else if(Math.random()<.42){
          const mems=MEMORY_LINES.filter(m=>m.actor===actor.id&&m.test(save))
          const line=mems.length&&Math.random()<.55?pick(mems).text:WEATHER_LINES[sky][actor.id]
          showBubble(actor,line,{duration:3.4,kind:'thought'})
        }
      })
      return
    }
    actor.pose='idle'
    actor.next=clock+4
  }

  function updateSocials(dt){
    const seen=new Set()
    for(const br of brains){
      const sc=br.social
      if(!sc||seen.has(sc.shared))continue
      seen.add(sc.shared)
      const s=sc.shared
      const {a,b}=s
      if(a.locked||b.locked||a.seat||b.seat||a.route.length||b.route.length){
        clearSocial(a.id)
        continue
      }
      face(a,heading(a.pos,b.pos),dt)
      face(b,heading(b.pos,a.pos),dt)

      if(s.hugUntil>0){
        if(clock>=s.hugUntil){
          // Gently step apart slightly so they aren't nose-to-nose after hugging
          const ang=heading(a.pos,b.pos)
          const sepA=new T.Vector3(a.pos.x-sin(ang)*.22,0,a.pos.z-cos(ang)*.22)
          const sepB=new T.Vector3(b.pos.x+sin(ang)*.22,0,b.pos.z+cos(ang)*.22)
          if(world.clear(sepA.x,sepA.z))a.pos.copy(sepA)
          if(world.clear(sepB.x,sepB.z))b.pos.copy(sepB)
          a.pose='idle';b.pose='idle'
          a.next=clock+4+Math.random()*4
          b.next=clock+4+Math.random()*4
          clearSocial(a.id)
        }
        continue
      }

      if(clock>=s.nextTurn){
        if(s.idx<s.turns.length){
          const turn=s.turns[s.idx++]
          turn.speaker.pose=turn.pose==='happy'?'chat':turn.pose
          turn.listener.pose='idle'
          brains[turn.speaker.id].reaction={pose:'chat',mood:'happy',wag:.7,lookTarget:turn.listener.pos,until:clock+3.2}
          brains[turn.listener.id].reaction={pose:'idle',mood:'curious',wag:.4,lookTarget:turn.speaker.pos,until:clock+3.2}
          showBubble(turn.speaker,turn.text,{duration:3.3,kind:'speech',voice:turn.voice})
          s.nextTurn=clock+3.5
        }else if(s.endHug){
          s.endHug=false
          const gap=.86*(a.height+b.height)/3.76
          const mid=a.pos.clone().add(b.pos).multiplyScalar(.5)
          const ang=heading(a.pos,b.pos)
          const pa=new T.Vector3(mid.x-sin(ang)*gap*.5,0,mid.z-cos(ang)*gap*.5)
          const pb=new T.Vector3(mid.x+sin(ang)*gap*.5,0,mid.z+cos(ang)*gap*.5)
          if(world.clear(pa.x,pa.z)&&world.clear(pb.x,pb.z)){
            a.pos.copy(pa);b.pos.copy(pb)
            a.pose='hug';b.pose='hug'
            s.hugUntil=clock+2.1
            spawnFx(a,'♥',2);spawnFx(b,'♥',1)
            if(near(a.pos,getPlayer().pos)<10)playPlushVoice(a.id,'hug')
            addDiaryEntry({icon:'🤗',actorId:a.id,text:`${a.name}和${b.name}聊着聊着突然互相抱了一会儿，好暖呀。`})
          }else{
            clearSocial(a.id)
          }
        }else{
          a.pose='idle';b.pose='idle'
          a.next=clock+4+Math.random()*4
          b.next=clock+4+Math.random()*4
          clearSocial(a.id)
        }
      }
    }
  }

  function computeGaze(actor,targetPos){
    const dx=targetPos.x-actor.pos.x
    const dz=targetPos.z-actor.pos.z
    const hd=hypot(dx,dz)
    if(hd<.08)return {yaw:0,pitch:0,inFront:false}
    const relYaw=wrap(atan2(dx,dz)-actor.root.rotation.y)
    if(Math.abs(relYaw)>1.42)return {yaw:0,pitch:0,inFront:false}
    const eyeY=actor.pos.y+actor.height*.78
    const dy=targetPos.y-eyeY
    const pitch=clamp(-atan2(dy,hd),-.26,.28)
    return {yaw:clamp(relYaw,-.66,.66),pitch,inFront:true}
  }

  function step(nowTime,dt,playerMoving){
    clock=nowTime
    if(playerMoving){
      noteUserActivity()
      cancelBallGame()
    }
    if(soundEvent&&clock>=soundEvent.until)soundEvent=null

    const p=getPlayer()
    const watching=isWatching()

    // Warm welcome greeting (remembers where you JUST returned from!)
    if(!welcomed&&clock>2.2&&!isPaused()){
      welcomed=true
      const save=getSave()
      const bonds=save.social?.bonds??[]
      const candidates=actors.filter(a=>a!==p&&!a.locked&&roomOf(a.pos)===roomOf(p.pos))
        .sort((a,b)=>(bonds[b.id]??0)-(bonds[a.id]??0))
      const greeter=candidates[0]
      if(greeter){
        const {hour,sky}=life.stats(greeter.id)
        const trip=initialReturn.trip
        const tripFn=trip?TRIP_GREETINGS[trip.place]:null
        const greet=tripFn?tripFn(trip.detail)
          :sky==='rain'?'外面下雨啦，在家一起暖暖待着吧 🌧️'
          :sky==='snow'?'窗外飘雪啦，快来看看 ❄️'
          :hour<11?'早安呀！今天也一起开心玩吧 ☀️'
          :hour>=19?'晚上好呀，屋里灯光暖暖的 🌙'
          :(bonds[greeter.id]??0)>=60?'你回来啦！我一直盯着门口等你呢 ♥'
          :'你回来啦！今天想一起做什么呢 ♥'
        brains[greeter.id].reaction={
          pose:'wave',mood:'happy',wag:1,
          lookTarget:p.pos.clone().add(new T.Vector3(0,p.height*.75,0)),
          targetYaw:greeter.seat?null:heading(greeter.pos,p.pos),
          until:clock+3.4
        }
        if(!greeter.seat&&!greeter.route.length)greeter.pose='wave'
        showBubble(greeter,greet,{duration:4.2,kind:'speech',voice:'greet',fx:'♥'})
        if(trip)addDiaryEntry({icon:'🏠',actorId:greeter.id,text:`欢迎从外面回家！${greeter.name}第一时间冲过来打了招呼。`})
      }
    }

    // Player idle check-in
    if(!watching&&!isBusy()&&!ballGame&&!p.seat&&!p.route.length&&clock-lastUserAction>13&&clock>=nextIdleCheckIn){
      nextIdleCheckIn=clock+24+Math.random()*14
      const br=brains[p.id]
      if(!br.reaction&&!br.social){
        br.reaction={pose:'idle',mood:'curious',wag:.5,lookCamera:true,until:clock+4.2}
        showBubble(p,pick(IDLE_CHECKIN[p.id]),{duration:3.8,kind:'speech',voice:'notice'})
      }
    }

    updateSocials(dt)
    updateBallGame(dt)

    for(const a of actors){
      if(a.locked)continue
      const br=brains[a.id]
      // Smoothly decay rub offset when not rubbing
      if(!rubState||rubState.actorId!==a.id){
        br.rubX*=Math.exp(-8*dt)
        br.rubY*=Math.exp(-8*dt)
      }
      // Smoothly turn body toward targetYaw if a reaction requests it
      if(br.reaction?.targetYaw!=null&&!a.seat&&!a.route.length){
        face(a,br.reaction.targetYaw,dt*.65)
      }
      if(br.reaction&&clock>=br.reaction.until){
        const expiredPose=br.reaction.pose
        br.reaction=null
        if(!a.seat&&!a.route.length&&!br.social&&!ballGame&&a.pose===expiredPose){
          a.pose='idle'
        }
      }
      // Periodic gentle Zzz while sleeping or napping on sofa!
      if(a.pose==='sleep'||(a.pose==='lounge'&&a.sofaNap)){
        br.sleepFxAt-=dt
        if(br.sleepFxAt<=0){
          br.sleepFxAt=2.6+Math.random()*1.4
          spawnFx(a,'💤',1)
        }
      }
      // Periodic sparkles while jumping on bed!
      if(a.pose==='bedJump'){
        br.fxCooldown-=dt
        if(br.fxCooldown<=0){
          br.fxCooldown=1.15+Math.random()*.6
          spawnFx(a,'✨',1)
        }
      }
      // Periodic music notes while dancing
      if(a.pose==='dance'){
        br.fxCooldown-=dt
        if(br.fxCooldown<=0){
          br.fxCooldown=1.35+Math.random()*.7
          spawnFx(a,'♪',1)
        }
      }
      // Nearby NPC notices player passing by and occasionally gives a warm mini-greeting!
      if(a!==p&&!watching&&!a.seat&&!a.route.length&&!br.social&&!br.reaction&&!ballGame&&a.pose!=='sleep'){
        const dist=near(a.pos,p.pos)
        if(dist<2.45&&clock-br.lastGreet>28&&Math.random()<.02){
          br.lastGreet=clock
          br.reaction={
            pose:'wave',mood:'happy',wag:.9,
            lookTarget:p.pos.clone().add(new T.Vector3(0,p.height*.75,0)),
            targetYaw:heading(a.pos,p.pos),
            until:clock+2.3
          }
          a.pose='wave'
          showBubble(a,pick(['嗨呀~','陪我待一会儿嘛！','走路哒哒响，好可爱~','贴贴一下再走嘛 ♥']),{
            duration:2.6,kind:'speech',voice:'greet'
          })
        }
      }
    }
  }

  function liveStateFor(actor){
    const br=brains[actor.id]
    const p=getPlayer()
    const stats=life.stats(actor.id)
    let mood='normal'
    let gazeYaw=0,gazePitch=0,tilt=0,wag=0
    const talk=clock<br.talkUntil?1:0
    const onStep=()=>{
      if(actor===p||near(actor.pos,p.pos)<6.8)playStep(actor.id)
    }

    if(actor.pose==='sleep'||(actor.pose==='lounge'&&actor.sofaNap)){
      return {gazeYaw:0,gazePitch:0,tilt:0,mood:'sleepy',talk:0,wag:0,rubX:0,rubY:0,onStep}
    }

    if(stats.energy<32||actor.pose==='yawn'||actor.pose==='rub')mood='sleepy'
    if(actor.pose==='dance'||actor.pose==='cheer'||actor.pose==='hug'||actor.pose==='eat'||actor.pose==='toss'||actor.pose==='bedJump'||actor.pose==='lounge'){mood='happy';wag=.85}
    if(actor.pose==='bump')mood='surprised'
    if(br.reaction){
      mood=br.reaction.mood??mood
      wag=Math.max(wag,br.reaction.wag??0)
    }

    // Priority gaze target selection (including tracking the airborne toss ball!)
    let target=null
    let curiousTilt=0
    if(ballGame&&(actor===ballGame.a||actor===ballGame.b)){
      target=tossBall.position
      curiousTilt=.05
    }else if(br.reaction?.lookCamera){
      target=view.camera.position
      curiousTilt=br.reaction.mood==='shy'?-0.14:0.1
    }else if(br.social){
      const partner=br.social.partner
      target=new T.Vector3(partner.pos.x,partner.pos.y+partner.height*.78,partner.pos.z)
    }else if(br.reaction?.lookTarget){
      target=br.reaction.lookTarget
      curiousTilt=.08
    }else if(hoveredId===actor.id){
      target=view.camera.position
      curiousTilt=.14
      if(mood==='normal')mood='curious'
      wag=Math.max(wag,.45)
    }else if(soundEvent&&clock<soundEvent.until&&near(actor.pos,soundEvent.pos)<10){
      target=new T.Vector3(soundEvent.pos.x,soundEvent.pos.y+1.1,soundEvent.pos.z)
      curiousTilt=.07
    }else if(actor!==p&&near(actor.pos,p.pos)<3.6&&roomOf(actor.pos)===roomOf(p.pos)){
      target=new T.Vector3(p.pos.x,p.pos.y+p.height*.78,p.pos.z)
      curiousTilt=.06
    }else if(actor===p&&!isWatching()&&!actor.route.length&&(view.orbit.zoom<5.7||clock-lastUserAction>9)){
      target=view.camera.position
      curiousTilt=.11
    }else if(!actor.route.length){
      let best=null,bestD=2.9
      for(const o of actors){
        if(o===actor||o.locked||o.pose==='sleep')continue
        const d=near(actor.pos,o.pos)
        if(d<bestD){bestD=d;best=o}
      }
      if(best){
        target=new T.Vector3(best.pos.x,best.pos.y+best.height*.78,best.pos.z)
      }
    }

    if(target){
      const g=computeGaze(actor,target)
      if(g.inFront){
        gazeYaw=g.yaw
        gazePitch=g.pitch
        tilt=curiousTilt
      }
    }
    return {
      gazeYaw,gazePitch,tilt,mood,talk,wag,
      rubX:br.rubX,rubY:br.rubY,
      snack:br.reaction?.snack??'cookie',
      onStep
    }
  }

  function renderOverlay(dt){
    const hide=isPaused()
    const placed=[]
    const topSafe=innerWidth<=760?168:176
    const botSafe=innerHeight-118
    const wishPins=[...document.querySelectorAll('#thoughts button:not([hidden])')].map(el=>({
      x:parseFloat(el.style.left)||0,
      y:parseFloat(el.style.top)||0
    }))

    for(const a of actors){
      const b=bubbles[a.id]
      if(hide||a.locked||!a.root.visible||!roomVisible(a.pos)||clock>=b.until){
        if(b.visible){
          b.visible=false
          b.el.classList.remove('show')
        }
        continue
      }
      const p=view.project(a)
      if(!p||p.x<36||p.x>innerWidth-36||p.y<40||p.y>innerHeight-50){
        if(b.visible){
          b.visible=false
          b.el.classList.remove('show')
        }
        continue
      }
      let x=clamp(p.x,110,innerWidth-110)
      let y=clamp(p.y-12,topSafe,botSafe)
      for(const pin of wishPins){
        if(Math.abs(x-pin.x)<56&&Math.abs(y-pin.y)<36){
          y=Math.max(topSafe,pin.y-24)
        }
      }
      for(const other of placed){
        if(Math.abs(x-other.x)<185&&Math.abs(y-other.y)<52){
          y=Math.max(topSafe,other.y-56)
        }
      }
      placed.push({x,y})
      b.el.style.left=Math.round(x)+'px'
      b.el.style.top=Math.round(y)+'px'
      if(!b.visible){
        b.visible=true
        b.el.classList.add('show')
      }
    }

    for(let i=fxList.length-1;i>=0;i--){
      const f=fxList[i]
      f.age+=dt
      if(f.age>=f.life||hide){
        f.el.remove()
        fxList.splice(i,1)
        continue
      }
      if(f.age<0){
        f.el.style.opacity='0'
        continue
      }
      const k=f.age/f.life
      projVec.copy(f.pos)
      projVec.y+=k*.92
      projVec.x+=sin(k*5.5)*f.drift*.25
      projVec.project(view.camera)
      if(projVec.z>1||projVec.z<-1){
        f.el.style.opacity='0'
        continue
      }
      const sx=(1+projVec.x)*innerWidth/2
      const sy=(1-projVec.y)*innerHeight/2
      f.el.style.left=Math.round(sx)+'px'
      f.el.style.top=Math.round(sy)+'px'
      f.el.style.opacity=String(k<.2?k/.2:1-(k-.2)/.8)
      f.el.style.transform=`translate(-50%,-50%) scale(${.75+.45*sin(k*PI)})`
    }
  }

  return {
    step,
    liveStateFor,
    chooseNext,
    interactActor,
    startRub,
    moveRub,
    endRub,
    feedSnack,
    startBallToss,
    cancelBallGame,
    beckonFamily,
    onBump,
    applyEmotion,
    onEvent,
    setHover,
    noteUserActivity,
    renderOverlay,
    showBubble,
    clearSocial,
    rewardBond,
    get rubbing(){return !!rubState}
  }
}
