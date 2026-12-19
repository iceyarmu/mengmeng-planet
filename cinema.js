import * as T from 'three'
import {isStoryStarted} from './world-save.js'
import {makePostcardDataUrl} from './story-core.js'
import bubuSydneyUrl from './bubu-sydney.jpg'
import bubuHomeUrl from './bubu-home.jpg'
import './cinema.css'

const GALLERY_KEY = 'mengmeng.gallery.v1'

export const MEDIA = {
  portraits: [
    './media/img/char-mengmeng.webp',
    './media/img/char-brother.webp',
    './media/img/char-benben.webp',
    './media/img/char-baby.webp',
    bubuHomeUrl,
    './media/img/char-cauliflower.webp',
    './media/img/char-carrot.webp'
  ],
  characters: [
    {
      id: 0,
      name: '萌萌',
      role: '毛绒探险队长',
      portrait: './media/img/char-mengmeng.webp',
      outfit: '宝蓝 LOVE 针织连帽衫 · 象牙白帽绳',
      quote: '“只要拉着大家的手，午夜的客厅也会变成最温柔的游乐场。”',
      unlockHint: '初始伙伴 · 默认收录'
    },
    {
      id: 1,
      name: '熊哥哥',
      role: '稳重守护者',
      portrait: './media/img/char-brother.webp',
      outfit: '红蓝苏格兰格纹衬衫 · 三颗奶油纽扣',
      quote: '“别怕，最高处的晚霞我陪你一起看，重重的机关我来顶。”',
      unlockHint: '在家中切换、拥抱或邀请熊哥哥同行，或开启它的心愿后收录'
    },
    {
      id: 2,
      name: '小笨笨',
      role: '好奇小狗伙伴',
      portrait: './media/img/char-benben.webp',
      outfit: '鹅黄小鸭毛衣 · 软软垂耳',
      quote: '“听见了吗？把彩贝挂在窗边，海浪就会敲门来找我们玩！”',
      unlockHint: '在家中与小笨笨互动，或在第一章《午夜客厅》救出它后收录'
    },
    {
      id: 3,
      name: '宝宝熊',
      role: '团宠小宝贝',
      portrait: './media/img/char-baby.webp',
      outfit: '暖红针织围巾 · 海军蓝条纹毛衣',
      quote: '“留一颗小星星在床边，今晚我就梦见自己睡在月亮上啦。”',
      unlockHint: '在家中与宝宝熊互动，或在第二章《被子下面的王国》救出它后收录'
    },
    {
      id: 4,
      name: '布布',
      role: '九千公里归途旅人',
      portrait: bubuSydneyUrl,
      reunionPortrait: bubuHomeUrl,
      outfit: '暖焦糖卷毛绒 · 深红缎带蝴蝶结 · 爱心耳标',
      quote: '“只要听见 FM 98.6 里的呼唤，哪怕隔着九千公里，我也能找到回家的路。”',
      unlockHint: '踏入《布布回家记》或前传任意篇章后收录，大团圆后更新归家留影'
    },
    {
      id: 5,
      name: '菜花',
      role: '蓬松绿冠小温柔',
      portrait: './media/img/char-cauliflower.webp',
      outfit: '深绿蓬松花球顶冠 · 蓝白格子短裙 · 细长黑手脚',
      quote: '“顶着毛茸茸的大花球慢慢走，晒着太阳心情就像嫩芽一样舒展开啦。”',
      unlockHint: '在家中切换、拥抱或邀请菜花同行后收录'
    },
    {
      id: 6,
      name: '胡萝卜',
      role: '元气橘红小甜心',
      portrait: './media/img/char-carrot.webp',
      outfit: '鲜亮橘红条纹圆锥身 · 绿竖纹短裤 · 细长黑手脚',
      quote: '“阳光能量满格！今天也要穿着绿条纹短裤，和菜花一起蹦蹦跳跳去探险！”',
      unlockHint: '在家中切换、拥抱或邀请胡萝卜同行后收录'
    },
    {
      id: 7,
      name: '阿旧',
      role: '阁楼里的补丁新伙伴',
      portrait: './media/img/ch8-dawn.webp',
      outfit: '温柔补丁毛绒 · 晨曦围巾',
      quote: '“原来天亮以后，我也一样可以牵着大家的手一起回家。”',
      unlockHint: '通关经典番外第八章《凌晨五点的最后冒险》迎接日出后收录'
    }
  ],
  worlds: {
    home: {
      id: 'world-home',
      title: '萌萌的家',
      tag: '温暖枢纽',
      img: './media/img/world-home.webp',
      url: './index.html',
      caption: '午后阳光透过蕾丝窗帘，毛绒伙伴们围着蜂蜜饼干等你回家。',
      unlockHint: '踏入「萌萌的家」即可收录'
    },
    room: {
      id: 'world-room',
      title: '奇妙房间 · 饼干大冒险',
      tag: '40 关经典闯关',
      img: './media/img/world-room.webp',
      url: './challenge.html',
      caption: '跃过积木塔与针织坐墩，收集漂浮在金色光束里的蜂蜜饼干。',
      unlockHint: '在「奇妙房间」通过任意 1 关即可收录'
    },
    park: {
      id: 'world-park',
      title: '萌萌的玩具游乐场',
      tag: '12 处设施探索',
      img: './media/img/world-park.webp',
      url: './park.html',
      caption: '在玫瑰金黄昏下的摩天轮、旋转木马与小火车之间收集印章。',
      unlockHint: '在「玩具游乐场」获得任意 1 枚印章或爪印后收录'
    },
    bay: {
      id: 'world-bay',
      title: '萌萌的海湾',
      tag: '12 位伙伴 · 20 枚金贝壳',
      img: './media/img/world-bay.webp',
      url: './bay.html',
      caption: '踏着清透碧蓝的浪花，在灯塔与红瓦小屋之间拾起会唱歌的彩贝。',
      unlockHint: '在「萌萌的海湾」遇见 1 位伙伴或捡起 1 枚金贝壳后收录'
    }
  },
  wishes: {
    lamp: {
      id: 'wish-lamp',
      title: '留一颗星星陪我',
      tag: '宝宝熊的心愿',
      img: './media/img/wish-lamp.webp',
      url: './index.html#lamp',
      video: 'lamp',
      caption: '一颗暖金色星星夜灯，把温柔星光洒满整个睡前卧室。',
      unlockHint: '在卧室为宝宝熊点亮星星夜灯后收录'
    },
    chime: {
      id: 'wish-chime',
      title: '把海浪带回家',
      tag: '小笨笨的心愿',
      img: './media/img/wish-chime.webp',
      url: './index.html#chime',
      video: 'chime',
      caption: '珊瑚贝、浪花贝与暮光贝随微风轻响，客厅里满是海湾的气息。',
      unlockHint: '和小笨笨找齐 3 枚彩贝并串起风铃后收录'
    },
    wheel: {
      id: 'wish-wheel',
      title: '摩天轮的约定',
      tag: '熊哥哥的心愿',
      img: './media/img/wish-wheel.webp',
      url: './index.html#wheel',
      video: 'wheel',
      caption: '在摩天轮最高处的灯串下，将那片玫瑰色晚霞永久珍藏。',
      unlockHint: '与熊哥哥坐上摩天轮最高处拍下黄昏合照后收录'
    }
  },
  chapters: [
    {
      num: '01',
      title: '午夜客厅',
      sub: '客厅探险 · 扫地机器人',
      url: './adventure.html',
      img: './media/img/ch1-midnight.webp',
      saveKey: 'mengmeng.midnight.v1',
      check: (s) => (s?.step ?? 0) >= 7,
      video: 'ch1',
      caption: '十二点的月光漫过客厅地板，萌萌握紧小手电，准备救出沙发底的小笨笨。',
      unlockHint: '通关第一章《午夜客厅》后收录完整绘本'
    },
    {
      num: '02',
      title: '被子下面的王国',
      sub: '缩球弹跳 · 噩梦泡泡',
      url: './blanket.html',
      img: './media/img/ch2-blanket.webp',
      saveKey: 'mengmeng.blanket.v1',
      check: (s) => !!s?.rescued,
      caption: '钻进拼布棉被撑起的星光洞窟，甩出白色帽绳套索越过枕头山脉。',
      unlockHint: '通关第二章《被子下面的王国》后收录完整绘本'
    },
    {
      num: '03',
      title: '冰箱里的秘密大陆',
      sub: '吐司滑雪 · 牛奶瀑布',
      url: './fridge.html',
      img: './media/img/ch3-fridge.webp',
      saveKey: 'mengmeng.fridge.v1',
      check: (s) => !!s?.bossDefeated,
      caption: '脚踩黄油吐司滑雪板，穿越牛奶瀑布与草莓冰激凌雪山。',
      unlockHint: '通关第三章《冰箱里的秘密大陆》后收录完整绘本'
    },
    {
      num: '04',
      title: '浴室大航海',
      sub: '吸水变重 · 小黄鸭号',
      url: './bath.html',
      img: './media/img/ch4-bath.webp',
      saveKey: 'mengmeng.bath.v1',
      check: (s) => !!s?.plugged,
      caption: '戴上纸船船长帽，驾驶小黄鸭号在彩虹水雾与泡泡海浪间远航。',
      unlockHint: '通关第四章《浴室大航海》后收录完整绘本'
    },
    {
      num: '05',
      title: '书桌上的魔法世界',
      sub: '画桥变立体 · 2D 画本',
      url: './desk.html',
      img: './media/img/ch5-desk.webp',
      saveKey: 'mengmeng.desk.v1',
      check: (s) => !!s?.bossDefeated,
      caption: '黄铜台灯下，速写本里的蜡笔小桥化作发光纸桥，通向铅笔森林。',
      unlockHint: '通关第五章《书桌上的魔法世界》后收录完整绘本'
    },
    {
      num: '06',
      title: '玩具箱大作战',
      sub: '切换伙伴 · 火车纸飞机',
      url: './toybox.html',
      img: './media/img/ch6-toybox.webp',
      saveKey: 'mengmeng.toybox.v1',
      check: (s) => !!s?.bossDefeated,
      caption: '与熊哥哥和小兔子跳跳并肩作战，在积木城堡与纸飞机航线间冲刺。',
      unlockHint: '通关第六章《玩具箱大作战》后收录完整绘本'
    },
    {
      num: '07',
      title: '阳台上的微型森林',
      sub: '蜗牛快递 · 蒲公英滑翔',
      url: './balcony.html',
      img: './media/img/ch7-balcony.webp',
      saveKey: 'mengmeng.balcony.v1',
      check: (s) => !!s?.stormCleared,
      caption: '紧握蒲公英降落伞乘风飞跃花盆雨林，与背着邮包的蜗牛同行。',
      unlockHint: '通关第七章《阳台上的微型森林》后收录完整绘本'
    },
    {
      num: '08',
      title: '凌晨五点的最后冒险',
      sub: '时间暂停 · 终章日出',
      url: './dawn.html',
      img: './media/img/ch8-dawn.webp',
      saveKey: 'mengmeng.dawn.v1',
      check: (s) => !!s?.finaleDone,
      video: 'ch8',
      caption: '天亮前的金色光束洒进储物间，大家向害羞的补丁小熊阿旧伸出手，带它一起回家。',
      unlockHint: '通关第八章终章《凌晨五点的最后冒险》后收录完整绘本'
    }
  ],
  bubuArt: [
    {
      id: 'nightmare1',
      title: '前传 01 · 雨夜地下车库',
      mysteryTitle: '未知梦境 · 01',
      tag: '悉尼长夜梦魇',
      img: './nightmare-cover.jpg',
      url: './nightmare1.html',
      video: 'nm1',
      caption: '悉尼雨夜的巨型地下车库里，红丝带小熊在探照灯阴影间寻找温暖微光。',
      unlockHint: '踏入前传第 1 段梦境后解锁剧照'
    },
    {
      id: 'nightmare2',
      title: '前传 02 · 雾夜月亮公园',
      mysteryTitle: '未知梦境 · 02',
      tag: '悉尼长夜梦魇',
      img: './nightmare2-cover.jpg',
      url: './nightmare2.html',
      video: 'nm2',
      caption: '浓雾笼罩的码头与月亮大门后，手电筒的光束是唯一能让时光定格的勇气。',
      unlockHint: '踏入前传第 2 段梦境后解锁剧照'
    },
    {
      id: 'nightmare3',
      title: '前传 03 · 午夜车厢深渊',
      mysteryTitle: '未知梦境 · 03',
      tag: '悉尼长夜梦魇',
      img: './nightmare3-cover.jpg',
      url: './nightmare3.html',
      video: 'nm3',
      caption: 'FM 98.6 穿透黑夜照亮深渊，孤独巨影在破晓金光里碎作满天萤火虫。',
      unlockHint: '踏入前传第 3 段梦境后解锁剧照'
    },
    {
      id: 'sydney',
      title: '正篇 01 · 悉尼夜车 × 午夜电波',
      mysteryTitle: '未知篇章 · 01',
      tag: '布布回家记',
      img: bubuSydneyUrl,
      url: './sydney.html',
      caption: '悉尼夜车后座与北京客厅之间，一缕 FM 98.6 电波跨越九千公里接通了彼此。',
      unlockHint: '开启主线第 1 章后揭晓记忆明信片'
    },
    {
      id: 'ocean',
      title: '正篇 02 · 悉尼港灯塔大航海',
      mysteryTitle: '未知篇章 · 02',
      tag: '布布回家记',
      postcard: 'harbour-sail',
      url: './harbour.html',
      caption: '霍恩比灯塔 240° 金光照亮航道，红丝带号迎着北京暖风驶过海港大桥。',
      unlockHint: '开启主线第 2 章后揭晓记忆明信片'
    },
    {
      id: 'book',
      title: '正篇 03 · 世界航海图绘本',
      mysteryTitle: '未知篇章 · 03',
      tag: '布布回家记',
      postcard: 'boarding-pass',
      url: './storybook.html',
      caption: '跨过 0° 赤道线、走过亲手画出的彩虹纸桥，星光登机牌带你启程北上。',
      unlockHint: '开启主线第 3 章后揭晓记忆明信片'
    },
    {
      id: 'airport',
      title: '正篇 04 · 北京机场行李塔',
      mysteryTitle: '未知篇章 · 04',
      tag: '布布回家记',
      postcard: 'airport-reunion',
      url: './airport.html',
      caption: '凌晨三点的北京国际机场 T3，接机小队终于在三维世界里第一次拥抱布布！',
      unlockHint: '开启主线第 4 章后揭晓记忆明信片'
    },
    {
      id: 'balcony',
      title: '正篇 05 · 北京清晨阳台森林',
      mysteryTitle: '未知篇章 · 05',
      tag: '布布回家记',
      postcard: 'balcony-rainbow',
      url: './garden.html',
      caption: '乘着慢吞吞蜗牛与蒲公英降落伞，在晨雨后的百米彩虹下推开家门阳台。',
      unlockHint: '开启主线第 5 章后揭晓记忆明信片'
    },
    {
      id: 'reunion',
      title: '终章 06 · 凌晨五点大团圆',
      mysteryTitle: '未知终章 · 06',
      tag: '布布回家记',
      img: bubuHomeUrl,
      requireCleared: true,
      url: './reunion.html',
      caption: '清晨六点，九千公里归途圆满——布布终于安稳靠在熊哥哥身旁回家了 ♥',
      unlockHint: '通关主线终章后揭晓珍贵团圆合影'
    }
  ],
  videos: {
    home: {
      id: 'home',
      badge: '开场迎宾短片',
      title: '回到萌萌的家',
      src: './media/video/v1-home-welcome.mp4',
      poster: './media/img/world-home.webp',
      url: './index.html',
      caption: '午后暖阳与串灯交织，萌萌、熊哥哥、小笨笨与宝宝熊捧着蜂蜜饼干欢迎你回家。',
      unlockHint: '踏入「萌萌的家」即可放映'
    },
    lamp: {
      id: 'lamp',
      badge: '心愿纪念短片 · 01',
      title: '留一颗星星陪我',
      src: './media/video/v2-wish-lamp.mp4',
      poster: './media/img/wish-lamp.webp',
      url: './index.html#lamp',
      caption: '床头的小星星温柔点亮，宝宝熊依偎在萌萌怀里安心进入梦乡。',
      unlockHint: '完成宝宝熊心愿「留一颗星星陪我」后解锁'
    },
    chime: {
      id: 'chime',
      badge: '心愿纪念短片 · 02',
      title: '把海浪带回家',
      src: './media/video/v3-wish-chime.mp4',
      poster: './media/img/wish-chime.webp',
      url: './index.html#chime',
      caption: '海湾拾来的三枚彩贝在窗前轻晃叮当，阳光与浪声一起飘进家里。',
      unlockHint: '完成小笨笨心愿「把海浪带回家」后解锁'
    },
    wheel: {
      id: 'wheel',
      badge: '心愿纪念短片 · 03',
      title: '摩天轮的约定',
      src: './media/video/v4-wish-wheel.mp4',
      poster: './media/img/wish-wheel.webp',
      url: './index.html#wheel',
      caption: '在游乐场摩天轮的最高处，与熊哥哥一起定格玫瑰金色的黄昏。',
      unlockHint: '完成熊哥哥心愿「摩天轮的约定」后解锁'
    },
    ch1: {
      id: 'ch1',
      badge: '番外序幕 · 第一章',
      title: '午夜十二点 · 冒险启程',
      src: './media/video/v5-ch1-midnight.mp4',
      poster: './media/img/ch1-midnight.webp',
      url: './adventure.html',
      caption: '月光洒进安静的午夜客厅，萌萌点亮小手电，勇敢踏上奇妙冒险。',
      unlockHint: '踏入经典番外第一章《午夜客厅》后解锁'
    },
    ch8: {
      id: 'ch8',
      badge: '番外终章 · 第八章',
      title: '天亮之前 · 带阿旧回家',
      mysteryTitle: '番外终章 · 神秘日出短片',
      src: './media/video/v6-ch8-sunrise.mp4',
      poster: './media/img/ch8-dawn.webp',
      url: './dawn.html',
      caption: '清晨六点的第一缕朝阳里，阿旧牵住萌萌的手——每个毛绒伙伴都不会被遗忘。',
      unlockHint: '通关经典番外第八章迎接日出后解锁'
    },
    nm1: {
      id: 'nm1',
      badge: '前传 CG · 01',
      title: '雨夜地下车库 · 序幕',
      mysteryTitle: '未知梦境短片 · 01',
      src: './nightmare-intro.mp4',
      poster: './nightmare-cover.jpg',
      url: './nightmare1.html',
      caption: '悉尼第三夜的冰冷车库中，独自守在黑车后的布布鼓起勇气推开了车门。',
      unlockHint: '踏入梦魇前传第 1 章后解锁放映'
    },
    nm2: {
      id: 'nm2',
      badge: '前传 CG · 02',
      title: '雾夜月亮公园 · 序幕',
      mysteryTitle: '未知梦境短片 · 02',
      src: './nightmare2-intro.mp4',
      poster: './nightmare2-cover.jpg',
      url: './nightmare2.html',
      caption: '穿过海雾弥漫的码头，咧嘴微笑的月亮大门后传来了走音的八音盒声。',
      unlockHint: '踏入梦魇前传第 2 章后解锁放映'
    },
    nm3: {
      id: 'nm3',
      badge: '前传 CG · 03',
      title: '午夜车厢深渊 · 序幕',
      mysteryTitle: '未知梦境短片 · 03',
      src: './nightmare3-intro.mp4',
      poster: './nightmare3-cover.jpg',
      url: './nightmare3.html',
      caption: '三夜的孤独将车厢撕裂成深渊，而一束来自北京的 98.6 金色频率悄然落下。',
      unlockHint: '踏入梦魇前传第 3 章后解锁放映'
    },
    nm3f1: {
      id: 'nm3f1',
      badge: '破晓连映 · 第一幕',
      title: '破晓碎影 · 击碎孤独',
      mysteryTitle: '未知破晓终章短片 · 01',
      src: './nightmare3-finale-1.mp4',
      poster: './nightmare3-cover.jpg',
      url: './nightmare3.html',
      caption: 'FM 98.6 金色冲击穿透黑夜，孤独巨影化作漫天温暖的晨曦萤火虫。',
      unlockHint: '通关梦魇前传终章后解锁放映'
    },
    nm3f2: {
      id: 'nm3f2',
      badge: '破晓连映 · 第二幕',
      title: '缓缓苏醒 · 悉尼晨光',
      mysteryTitle: '未知破晓终章短片 · 02',
      src: './nightmare3-finale-2.mp4',
      poster: './nightmare3-finale-sleep.jpg',
      url: './nightmare3.html',
      caption: '漫天萤火虫散落回安静的后座，清晨阳光照醒了独自熬过三夜的布布。',
      unlockHint: '通关梦魇前传终章后解锁放映'
    },
    nm3f3: {
      id: 'nm3f3',
      badge: '破晓连映 · 第三幕',
      title: '真实电波 · FM 98.6',
      mysteryTitle: '未知破晓终章短片 · 03',
      src: './nightmare3-finale-3.mp4',
      poster: './nightmare3-ending.jpg',
      url: './nightmare3.html',
      caption: '现实中前排收音机亮起暖金色 98.6，北京萌萌的声音跨越九千公里传来！',
      unlockHint: '通关梦魇前传终章后解锁放映'
    }
  }
}

/* ---------- Progressive Collection & Unlock Store ---------- */

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function readGalleryStore() {
  const raw = readJson(GALLERY_KEY)
  return {
    chars: Array.isArray(raw?.chars) ? raw.chars : [0],
    films: Array.isArray(raw?.films) ? raw.films : ['home']
  }
}

function writeGalleryStore(store) {
  try {
    localStorage.setItem(GALLERY_KEY, JSON.stringify(store))
  } catch {
    // ignore quota errors
  }
}

export function showUnlockToast(text) {
  const prev = document.querySelector('.mm-unlock-toast')
  if (prev) prev.remove()
  const el = document.createElement('div')
  el.className = 'mm-unlock-toast'
  el.setAttribute('role', 'status')
  el.textContent = text
  document.body.append(el)
  setTimeout(() => el.remove(), 3000)
}

export function recordCharacterMet(id) {
  const store = readGalleryStore()
  if (!store.chars.includes(id)) {
    store.chars.push(id)
    writeGalleryStore(store)
    const ch = MEDIA.characters.find((c) => c.id === id)
    if (ch) showUnlockToast(`✨ 绘本画廊收录新家人档案：${ch.name}`)
    syncCollectionBadges()
    return true
  }
  return false
}

export function recordFilmUnlocked(id) {
  const store = readGalleryStore()
  if (!store.films.includes(id)) {
    store.films.push(id)
    writeGalleryStore(store)
    const v = MEDIA.videos[id]
    if (v) showUnlockToast(`🎬 影院画廊解锁新短片：《${v.title}》`)
    syncCollectionBadges()
    return true
  }
  return false
}

export function getUnlockState() {
  const world = readJson('mengmeng.world.v1') || {}
  const store = readGalleryStore()
  const chSaves = MEDIA.chapters.map((c) => readJson(c.saveKey))
  const wishes = world.wishes || {}

  const chaptersCleared = MEDIA.chapters.map((c, i) => !!c.check(chSaves[i]))
  const ch1Started =
    store.films.includes('ch1') ||
    (chSaves[0]?.step ?? 0) > 0 ||
    !!chSaves[0]?.photo ||
    (typeof chSaves[0]?.box === 'number' && chSaves[0].box !== -8)

  const nm3Done = !!readJson('mengmeng.nightmare.abyss.v1')?.completed || (world.story?.nightmares || []).includes('nightmare3')
  const bubuAnyStarted = ['nightmare1', 'nightmare2', 'nightmare3', 'sydney', 'ocean', 'book', 'airport', 'balcony', 'reunion'].some((id) => isStoryStarted(id))
  const bubuHome = world.story?.bubuHome === true || !!readJson('mengmeng.story.reunion.v1')?.completed

  const videos = {
    home: true,
    lamp: wishes.lamp === 'done' || store.films.includes('lamp'),
    chime: wishes.chime === 'done' || store.films.includes('chime'),
    wheel: wishes.wheel === 'done' || store.films.includes('wheel'),
    ch1: ch1Started || chaptersCleared[0],
    ch8: chaptersCleared[7] || store.films.includes('ch8'),
    nm1: isStoryStarted('nightmare1') || store.films.includes('nm1'),
    nm2: isStoryStarted('nightmare2') || store.films.includes('nm2'),
    nm3: isStoryStarted('nightmare3') || store.films.includes('nm3'),
    nm3f1: nm3Done || store.films.includes('nm3f1'),
    nm3f2: nm3Done || store.films.includes('nm3f2'),
    nm3f3: nm3Done || store.films.includes('nm3f3')
  }

  const bubuArtUnlocked = MEDIA.bubuArt.map((item) => {
    if (item.requireCleared) return bubuHome
    return isStoryStarted(item.id)
  })

  const worlds = {
    home: true,
    room: Array.isArray(world.stars) && world.stars.some((n) => n > 0),
    park: Array.isArray(world.park) && world.park.length > 0,
    bay:
      (Array.isArray(world.met) && world.met.length > 0) ||
      (Array.isArray(world.shells) && world.shells.length > 0)
  }

  const wishArt = {
    lamp: wishes.lamp === 'sleep' || wishes.lamp === 'done',
    chime: wishes.chime === 'crafted' || wishes.chime === 'done',
    wheel: wishes.wheel === 'photo' || wishes.wheel === 'done'
  }

  const chars = [
    true,
    store.chars.includes(1) ||
      world.player === 1 ||
      (Array.isArray(world.guests) && world.guests.includes(1)) ||
      (wishes.wheel && wishes.wheel !== 'new'),
    store.chars.includes(2) ||
      world.player === 2 ||
      (Array.isArray(world.guests) && world.guests.includes(2)) ||
      (wishes.chime && wishes.chime !== 'new') ||
      (chSaves[0]?.step ?? 0) >= 5,
    store.chars.includes(3) ||
      world.player === 3 ||
      (Array.isArray(world.guests) && world.guests.includes(3)) ||
      (wishes.lamp && wishes.lamp !== 'new') ||
      chaptersCleared[1],
    store.chars.includes(4) || bubuAnyStarted || bubuHome,
    store.chars.includes(5) ||
      world.player === 5 ||
      (Array.isArray(world.guests) && world.guests.includes(5)),
    store.chars.includes(6) ||
      world.player === 6 ||
      (Array.isArray(world.guests) && world.guests.includes(6)),
    store.chars.includes(7) || chaptersCleared[7]
  ]

  const videoCount = Object.values(videos).filter(Boolean).length
  const videosTotal = Object.keys(MEDIA.videos).length
  const artCount =
    Object.values(worlds).filter(Boolean).length +
    Object.values(wishArt).filter(Boolean).length +
    chaptersCleared.filter(Boolean).length +
    bubuArtUnlocked.filter(Boolean).length
  const artTotal =
    Object.keys(MEDIA.worlds).length +
    Object.keys(MEDIA.wishes).length +
    MEDIA.chapters.length +
    MEDIA.bubuArt.length
  const charCount = chars.filter(Boolean).length
  const charsTotal = MEDIA.characters.length

  return {
    videos,
    worlds,
    wishArt,
    chaptersCleared,
    bubuArtUnlocked,
    bubuHome,
    chars,
    counts: {
      videos: videoCount,
      videosTotal,
      art: artCount,
      artTotal,
      chars: charCount,
      charsTotal,
      unlocked: videoCount + artCount + charCount,
      total: videosTotal + artTotal + charsTotal
    }
  }
}

export function isVideoUnlocked(key) {
  return !!getUnlockState().videos[key]
}

export function syncCollectionBadges() {
  const { counts } = getUnlockState()
  document.querySelectorAll('[data-mm-collection-count]').forEach((el) => {
    el.textContent = `${counts.unlocked}/${counts.total}`
  })
}

/* ---------- 3D Rendering Upgrade (Rich Saturated Pixar Contrast, Zero Washed-Out Haze) ---------- */

const upgradedRenderers = new WeakSet()

/**
 * Build a soft, warm dark-floored studio environment map instead of blinding white RoomEnvironment.
 * Gives glossy eyes, wood, ceramics, brass, and water subtle warm specular highlights without washing out diffuse colors!
 */
function buildWarmStudioEnv(renderer) {
  const envScene = new T.Scene()
  envScene.background = new T.Color(0x2a201c)

  const addPanel = (color, intensity, pos, scale) => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity), side: T.DoubleSide })
    )
    mesh.position.set(...pos)
    mesh.scale.set(...scale)
    mesh.lookAt(0, 0, 0)
    envScene.add(mesh)
  }

  // Warm golden key softbox + gentle sky-cream top fill + deep warm shadow floor for sculptural contrast
  addPanel(0xffe1b0, 2.4, [-6, 7, 5], [7, 5, 1])
  addPanel(0xdbe8ff, 1.1, [7, 6, -4], [6, 4, 1])
  addPanel(0xfff1d6, 0.9, [0, 9, 0], [8, 8, 1])
  addPanel(0x6b4630, 0.55, [0, -6, 0], [12, 12, 1])

  const pmrem = new T.PMREMGenerator(renderer)
  const rt = pmrem.fromScene(envScene, 0.04)
  pmrem.dispose()
  envScene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose()
    if (obj.material) obj.material.dispose()
  })
  return rt.texture
}

/**
 * Upgrade any Three.js WebGLRenderer + Scene with Khronos PBR Neutral tone mapping
 * (preserves rich vibrant hues without ACES milky highlight washout) and low-intensity warm studio IBL.
 */
export function upgradeScene(renderer, scene, opts = {}) {
  if (!renderer || !scene) return
  if (!upgradedRenderers.has(renderer)) {
    upgradedRenderers.add(renderer)
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.NeutralToneMapping ?? T.ACESFilmicToneMapping
    // Calibrated <= 0.94 so bright stylized scenes stay deep, velvety, and never washed-out white
    const baseExposure = opts.exposure ?? 0.92
    renderer.toneMappingExposure = Math.min(baseExposure, 0.96)
  }
  try {
    if (!scene.environment) {
      scene.environment = buildWarmStudioEnv(renderer)
      if ('environmentIntensity' in scene) {
        scene.environmentIntensity = Math.min(opts.envIntensity ?? 0.14, 0.18)
      }
    }
  } catch {
    // Graceful fallback on constrained WebGL contexts
  }
  if (opts.fogColor != null && !scene.fog) {
    scene.fog = new T.FogExp2(opts.fogColor, opts.fogDensity ?? 0.01)
  }
}

/* ---------- Fullscreen Storybook Cinema Player ---------- */

let activeCinema = null
const activeOverlays = new Set()

export function isCinemaOverlayOpen() {
  return !!(activeCinema || activeOverlays.size > 0)
}

function closeAllGalleryOverlays() {
  for (const fn of [...activeOverlays]) fn(false)
}

function normalizePagePath(p) {
  return p.replace(/\/(index|home)\.html$/i, '/')
}

function bindOverlayLink(anchor, url) {
  anchor.onclick = (e) => {
    try {
      const target = new URL(url, location.href)
      if (target.origin === location.origin && normalizePagePath(target.pathname) === normalizePagePath(location.pathname) && target.hash) {
        e.preventDefault()
        closeAllGalleryOverlays()
        if (location.hash === target.hash) {
          window.dispatchEvent(new Event('hashchange'))
        } else {
          location.hash = target.hash
        }
      }
    } catch {
      // let browser handle navigation
    }
  }
}

export function playCinema(videoOrKey, onDone) {
  const item = typeof videoOrKey === 'string' ? MEDIA.videos[videoOrKey] : videoOrKey
  if (!item) {
    onDone?.()
    return
  }
  if (item.id) recordFilmUnlocked(item.id)
  if (activeCinema) activeCinema.close(false)

  const backdrop = document.createElement('dialog')
  backdrop.className = 'mm-cinema-backdrop'
  backdrop.setAttribute('aria-label', item.title)

  const shell = document.createElement('div')
  shell.className = 'mm-cinema-shell'

  const head = document.createElement('div')
  head.className = 'mm-cinema-head'

  const titleWrap = document.createElement('div')
  titleWrap.className = 'mm-cinema-title-wrap'
  const badge = document.createElement('span')
  badge.className = 'mm-cinema-badge'
  badge.textContent = item.badge || '毛绒小剧场'
  const h = document.createElement('h2')
  h.className = 'mm-cinema-title'
  h.textContent = item.title
  titleWrap.append(badge, h)

  const actions = document.createElement('div')
  actions.className = 'mm-cinema-actions'
  const muteBtn = document.createElement('button')
  muteBtn.type = 'button'
  muteBtn.className = 'mm-cinema-btn'
  muteBtn.textContent = '🔊 原声开'
  const skipBtn = document.createElement('button')
  skipBtn.type = 'button'
  skipBtn.className = 'mm-cinema-btn primary'
  skipBtn.textContent = '跳过 / 继续 ✕'
  actions.append(muteBtn, skipBtn)
  head.append(titleWrap, actions)

  const stage = document.createElement('div')
  stage.className = 'mm-cinema-stage'

  const video = document.createElement('video')
  video.src = item.src
  if (item.poster) video.poster = item.poster
  video.playsInline = true
  video.preload = 'auto'
  video.controls = false

  const unmuteHint = document.createElement('button')
  unmuteHint.type = 'button'
  unmuteHint.className = 'mm-unmute-hint'
  unmuteHint.textContent = '🔊 点击开启电影原声'
  unmuteHint.hidden = true

  const prog = document.createElement('div')
  prog.className = 'mm-cinema-progress'
  const bar = document.createElement('i')
  prog.append(bar)

  stage.append(video, unmuteHint, prog)

  const foot = document.createElement('div')
  foot.className = 'mm-cinema-foot'
  const cap = document.createElement('p')
  cap.className = 'mm-cinema-caption'
  cap.textContent = item.caption || ''

  const footBtns = document.createElement('div')
  footBtns.className = 'mm-cinema-actions'
  const replayBtn = document.createElement('button')
  replayBtn.type = 'button'
  replayBtn.className = 'mm-cinema-btn'
  replayBtn.textContent = '↻ 重播'
  replayBtn.hidden = true
  footBtns.append(replayBtn)
  foot.append(cap, footBtns)

  shell.append(head, stage, foot)
  backdrop.append(shell)
  document.body.append(backdrop)
  if (typeof backdrop.showModal === 'function') backdrop.showModal()

  const syncMuteLabel = () => {
    muteBtn.textContent = video.muted ? '🔇 已静音' : '🔊 原声开'
  }

  muteBtn.onclick = () => {
    video.muted = !video.muted
    unmuteHint.hidden = true
    syncMuteLabel()
  }
  unmuteHint.onclick = () => {
    video.muted = false
    unmuteHint.hidden = true
    video.play().catch(() => {})
    syncMuteLabel()
  }
  video.onclick = () => {
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }
  prog.onclick = (e) => {
    if (!video.duration) return
    const rect = prog.getBoundingClientRect()
    video.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * video.duration
  }
  video.ontimeupdate = () => {
    if (video.duration) bar.style.width = `${(video.currentTime / video.duration) * 100}%`
  }
  video.onended = () => {
    bar.style.width = '100%'
    replayBtn.hidden = false
    skipBtn.textContent = '继续冒险 ✓'
  }
  video.onerror = () => {
    unmuteHint.hidden = true
    cap.textContent = (item.caption ? item.caption + ' · ' : '') + '（视频加载受限，可点击右上角继续）'
    replayBtn.hidden = false
    skipBtn.textContent = '继续冒险 ✓'
  }
  replayBtn.onclick = () => {
    replayBtn.hidden = true
    video.currentTime = 0
    video.play().catch(() => {})
  }

  let closed = false
  function close(invokeDone = true) {
    if (closed) return
    closed = true
    if (activeCinema?.backdrop === backdrop) activeCinema = null
    video.pause()
    video.removeAttribute('src')
    video.load()
    if (backdrop.open) backdrop.close()
    backdrop.remove()
    if (invokeDone) onDone?.()
  }

  backdrop.addEventListener('cancel', (e) => {
    e.preventDefault()
    close(true)
  })

  skipBtn.onclick = () => close(true)
  backdrop.onclick = (e) => {
    if (e.target === backdrop) close(true)
  }

  activeCinema = { backdrop, close }

  video.muted = false
  syncMuteLabel()
  const p = video.play()
  if (p && typeof p.catch === 'function') {
    p.catch(() => {
      video.muted = true
      syncMuteLabel()
      unmuteHint.hidden = false
      video.play().catch(() => {})
    })
  }
}

/* ---------- Lightbox Viewer (Only Unlocked Art) ---------- */

export function openLightbox(items, startIndex = 0) {
  if (!items.length) return
  let idx = Math.max(0, Math.min(startIndex, items.length - 1))
  const box = document.createElement('dialog')
  box.className = 'mm-lightbox'
  box.setAttribute('aria-label', '绘本大图预览')

  const inner = document.createElement('div')
  inner.className = 'mm-lightbox-inner'
  const img = document.createElement('img')
  img.className = 'mm-lightbox-img'

  const bar = document.createElement('div')
  bar.className = 'mm-lightbox-bar'
  const textBox = document.createElement('div')
  const title = document.createElement('h3')
  const desc = document.createElement('p')
  textBox.append(title, desc)

  const nav = document.createElement('div')
  nav.className = 'mm-cinema-actions'
  const prev = document.createElement('button')
  prev.className = 'mm-cinema-btn'
  prev.textContent = '‹ 上一幅'
  const next = document.createElement('button')
  next.className = 'mm-cinema-btn'
  next.textContent = '下一幅 ›'
  const goLink = document.createElement('a')
  goLink.className = 'mm-cinema-btn primary'
  goLink.style.textDecoration = 'none'
  const playBtn = document.createElement('button')
  playBtn.className = 'mm-cinema-btn primary'
  playBtn.textContent = '▶ 观看短片'
  const closeBtn = document.createElement('button')
  closeBtn.className = 'mm-cinema-btn'
  closeBtn.textContent = '关闭 ✕'

  nav.append(prev, next, playBtn, goLink, closeBtn)
  bar.append(textBox, nav)
  inner.append(img, bar)
  box.append(inner)
  document.body.append(box)
  if (typeof box.showModal === 'function') box.showModal()

  function render() {
    const cur = items[idx]
    img.src = cur.img
    img.alt = cur.title
    title.textContent = `${cur.tag ? cur.tag + ' · ' : ''}${cur.title}`
    desc.textContent = cur.caption || ''
    prev.hidden = items.length <= 1
    next.hidden = items.length <= 1
    if (cur.video && MEDIA.videos[cur.video] && isVideoUnlocked(cur.video)) {
      playBtn.hidden = false
      playBtn.onclick = () => playCinema(cur.video)
    } else {
      playBtn.hidden = true
    }
    if (cur.url) {
      goLink.hidden = false
      goLink.href = cur.url
      goLink.textContent = '前往体验 ↗'
      bindOverlayLink(goLink, cur.url)
    } else {
      goLink.hidden = true
    }
  }

  prev.onclick = () => {
    idx = (idx - 1 + items.length) % items.length
    render()
  }
  next.onclick = () => {
    idx = (idx + 1) % items.length
    render()
  }
  const onKey = (e) => {
    if (activeCinema) return
    if (e.key === 'ArrowLeft') prev.onclick()
    else if (e.key === 'ArrowRight') next.onclick()
  }
  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    activeOverlays.delete(cleanup)
    window.removeEventListener('keydown', onKey)
    if (box.open) box.close()
    box.remove()
  }
  activeOverlays.add(cleanup)
  box.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (!activeCinema) cleanup()
  })
  window.addEventListener('keydown', onKey)
  closeBtn.onclick = cleanup
  box.onclick = (e) => {
    if (e.target === box) cleanup()
  }
  render()
}

/* ---------- Progressive Collectible Gallery Modal ---------- */

export function openGallery(initialTab = 'cinema', onClose = null) {
  closeAllGalleryOverlays()
  const existing = document.querySelector('.mm-gallery-backdrop')
  if (existing) existing.remove()

  const state = getUnlockState()
  const { counts } = state

  const backdrop = document.createElement('dialog')
  backdrop.className = 'mm-gallery-backdrop'
  backdrop.setAttribute('aria-label', '毛绒影院与绘本画廊')

  const card = document.createElement('div')
  card.className = 'mm-gallery-card'

  const header = document.createElement('div')
  header.className = 'mm-gallery-header'
  const titleBox = document.createElement('div')
  const h2 = document.createElement('h2')
  h2.textContent = '🎬 毛绒影院 · 绘本典藏'
  const sub = document.createElement('span')
  sub.className = 'mm-gallery-sub'
  sub.textContent = `随着冒险、心愿与互动逐步点亮收藏（已收集 ${counts.unlocked} / ${counts.total}）`
  titleBox.append(h2, sub)

  const tabs = document.createElement('div')
  tabs.className = 'mm-gallery-tabs'
  const tabDefs = [
    ['cinema', `🎬 动画短片 (${counts.videos}/${counts.videosTotal})`],
    ['art', `📖 绘本插画 (${counts.art}/${counts.artTotal})`],
    ['family', `🧸 毛绒家人 (${counts.chars}/${counts.charsTotal})`]
  ]
  const tabBtns = new Map()
  for (const [key, label] of tabDefs) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'mm-gallery-tab'
    b.textContent = label
    b.onclick = () => showTab(key)
    tabs.append(b)
    tabBtns.set(key, b)
  }

  const closeBtn = document.createElement('button')
  closeBtn.type = 'button'
  closeBtn.className = 'mm-gallery-close'
  closeBtn.textContent = '×'
  closeBtn.setAttribute('aria-label', '关闭画廊')

  header.append(titleBox, tabs, closeBtn)

  const progressRow = document.createElement('div')
  progressRow.className = 'mm-gallery-progress'
  const pLabel = document.createElement('span')
  pLabel.textContent = `典藏收集进度 ${Math.round((counts.unlocked / counts.total) * 100)}%`
  const pTrack = document.createElement('div')
  pTrack.className = 'mm-gallery-progress-track'
  const pFill = document.createElement('div')
  pFill.className = 'mm-gallery-progress-fill'
  pFill.style.width = `${Math.round((counts.unlocked / counts.total) * 100)}%`
  pTrack.append(pFill)
  const pNum = document.createElement('span')
  pNum.textContent = `${counts.unlocked} / ${counts.total}`
  progressRow.append(pLabel, pTrack, pNum)

  const body = document.createElement('div')
  body.className = 'mm-gallery-body'

  card.append(header, progressRow, body)
  backdrop.append(card)
  document.body.append(backdrop)
  if (typeof backdrop.showModal === 'function') backdrop.showModal()

  const worldsArr = Object.entries(MEDIA.worlds).map(([k, w]) => ({ ...w, unlocked: !!state.worlds[k] }))
  const wishesArr = Object.entries(MEDIA.wishes).map(([k, w]) => ({ ...w, unlocked: !!state.wishArt[k] }))
  const bubuArr = MEDIA.bubuArt.map((item, i) => ({
    ...item,
    img: item.postcard ? makePostcardDataUrl(item.postcard) : item.img,
    unlocked: !!state.bubuArtUnlocked[i]
  }))
  const chArr = MEDIA.chapters.map((c, i) => ({
    title: `第 ${c.num} 章 · ${c.title}`,
    tag: c.sub,
    img: c.img,
    url: c.url,
    video: c.video,
    caption: c.caption,
    unlockHint: c.unlockHint,
    unlocked: !!state.chaptersCleared[i]
  }))
  const unlockedArtPool = [...worldsArr, ...wishesArr, ...bubuArr, ...chArr].filter((item) => item.unlocked)

  function makeLockVeil(label = '未解锁') {
    const veil = document.createElement('div')
    veil.className = 'mm-lock-veil'
    const icon = document.createElement('span')
    icon.className = 'mm-lock-icon'
    icon.textContent = '🔒'
    const txt = document.createElement('span')
    txt.textContent = label
    veil.append(icon, txt)
    return veil
  }

  function renderArtSection(sectionTitle, items) {
    const got = items.filter((i) => i.unlocked).length
    const label = document.createElement('div')
    label.className = 'mm-section-label'
    label.textContent = `${sectionTitle}（${got} / ${items.length}）`
    const grid = document.createElement('div')
    grid.className = 'mm-art-grid'

    items.forEach((item) => {
      const cardEl = document.createElement(item.unlocked ? 'button' : 'div')
      if (item.unlocked) cardEl.type = 'button'
      cardEl.className = 'mm-art-card' + (item.unlocked ? '' : ' mm-card-locked')

      const thumb = document.createElement('div')
      thumb.className = 'mm-thumb-wrap'
      const img = document.createElement('img')
      img.src = item.img
      img.alt = item.unlocked ? item.title : '未解锁绘本'
      img.loading = 'lazy'
      thumb.append(img)

      if (item.unlocked) {
        if (item.tag) {
          const tag = document.createElement('span')
          tag.className = 'mm-card-tag'
          tag.textContent = item.tag
          thumb.append(tag)
        }
      } else {
        thumb.append(makeLockVeil('待探索解锁'))
      }

      const info = document.createElement('div')
      info.className = 'mm-card-info'
      const st = document.createElement('strong')
      st.textContent = item.unlocked ? item.title : `🔒 ${item.mysteryTitle || item.title}`
      const p = document.createElement('p')
      p.textContent = item.unlocked ? item.caption : item.unlockHint
      info.append(st, p)

      if (!item.unlocked && item.url) {
        const go = document.createElement('a')
        go.className = 'mm-unlock-link'
        go.href = item.url
        go.textContent = '前往探索解锁 ↗'
        bindOverlayLink(go, item.url)
        info.append(go)
      }

      cardEl.append(thumb, info)
      if (item.unlocked) {
        const poolIdx = unlockedArtPool.indexOf(item)
        cardEl.onclick = () => openLightbox(unlockedArtPool, poolIdx)
      }
      grid.append(cardEl)
    })
    body.append(label, grid)
  }

  function showTab(key) {
    for (const [k, b] of tabBtns) b.classList.toggle('active', k === key)
    body.replaceChildren()
    body.scrollTop = 0

    if (key === 'cinema') {
      const label = document.createElement('div')
      label.className = 'mm-section-label'
      label.textContent = `毛绒定格动画短片（已收集 ${counts.videos} / ${counts.videosTotal}）· 完成心愿与冒险逐步解锁`
      const grid = document.createElement('div')
      grid.className = 'mm-video-grid'
      for (const vid of Object.values(MEDIA.videos)) {
        const unlocked = !!state.videos[vid.id]
        const cardEl = document.createElement(unlocked ? 'button' : 'div')
        if (unlocked) cardEl.type = 'button'
        cardEl.className = 'mm-video-card' + (unlocked ? '' : ' mm-card-locked')

        const thumb = document.createElement('div')
        thumb.className = 'mm-thumb-wrap'
        const img = document.createElement('img')
        img.src = vid.poster
        img.alt = unlocked ? vid.title : '未解锁短片'
        img.loading = 'lazy'
        thumb.append(img)

        if (unlocked) {
          const tag = document.createElement('span')
          tag.className = 'mm-card-tag'
          tag.textContent = vid.badge
          const orb = document.createElement('span')
          orb.className = 'mm-play-orb'
          orb.textContent = '▶'
          thumb.append(tag, orb)
        } else {
          thumb.append(makeLockVeil('完成故事后放映'))
        }

        const info = document.createElement('div')
        info.className = 'mm-card-info'
        const st = document.createElement('strong')
        st.textContent = unlocked ? vid.title : `🔒 ${vid.mysteryTitle || vid.title}`
        const p = document.createElement('p')
        p.textContent = unlocked ? vid.caption : vid.unlockHint
        info.append(st, p)

        if (!unlocked && vid.url) {
          const go = document.createElement('a')
          go.className = 'mm-unlock-link'
          go.href = vid.url
          go.textContent = '前往解锁短片 ↗'
          bindOverlayLink(go, vid.url)
          info.append(go)
        }

        cardEl.append(thumb, info)
        if (unlocked) cardEl.onclick = () => playCinema(vid)
        grid.append(cardEl)
      }
      body.append(label, grid)
    } else if (key === 'art') {
      renderArtSection('温暖世界 · 主视觉绘本', worldsArr)
      renderArtSection('萌萌的家 · 心愿故事 CG', wishesArr)
      renderArtSection('布布九千公里归途 · 主线与前传剧照', bubuArr)
      renderArtSection('经典回忆录 · 午夜主题房 8 章绘本', chArr)
    } else if (key === 'family') {
      const label = document.createElement('div')
      label.className = 'mm-section-label'
      label.textContent = `毛绒大家庭档案（已收录 ${counts.chars} / ${counts.charsTotal}）· 随着互动与冒险逐步解锁`
      const grid = document.createElement('div')
      grid.className = 'mm-char-grid'
      MEDIA.characters.forEach((ch, idx) => {
        const unlocked = !!state.chars[idx]
        const el = document.createElement('div')
        el.className = 'mm-char-card' + (unlocked ? '' : ' mm-card-locked')
        const wrap = document.createElement('div')
        wrap.className = 'mm-char-avatar-wrap'
        const img = document.createElement('img')
        img.className = 'mm-char-avatar'
        img.src = (ch.reunionPortrait && state.bubuHome) ? ch.reunionPortrait : ch.portrait
        img.alt = unlocked ? ch.name : '未解锁伙伴'
        wrap.append(img)
        if (!unlocked) wrap.append(makeLockVeil('待结识'))

        const role = document.createElement('span')
        role.className = 'mm-char-role'
        role.textContent = unlocked ? ch.role : '神秘家人'
        const name = document.createElement('h3')
        name.textContent = unlocked ? ch.name : (idx >= 4 ? '🔒 ？？？' : `🔒 ${ch.name}`)
        const q = document.createElement('p')
        q.className = 'mm-char-quote'
        q.textContent = unlocked ? ch.quote : ch.unlockHint
        const meta = document.createElement('div')
        meta.className = 'mm-char-meta'
        meta.textContent = unlocked ? ch.outfit : '与它互动后点亮完整档案'
        el.append(wrap, role, name, q, meta)
        grid.append(el)
      })
      body.append(label, grid)
    }
  }

  let cleaned = false
  const cleanup = (invokeClose = true) => {
    if (cleaned) return
    cleaned = true
    activeOverlays.delete(cleanup)
    if (backdrop.open) backdrop.close()
    backdrop.remove()
    if (invokeClose) onClose?.()
  }
  activeOverlays.add(cleanup)
  backdrop.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (!activeCinema && !document.querySelector('.mm-lightbox')) cleanup(true)
  })
  closeBtn.onclick = () => cleanup(true)
  backdrop.onclick = (e) => {
    if (e.target === backdrop) cleanup(true)
  }

  showTab(initialTab)
}

/* ---------- Adventure Chapter Intro Cover (Spoiler-Aware) ---------- */

export function enhanceChapterIntro(chapterIndex) {
  const ch = MEDIA.chapters[chapterIndex]
  const intro = document.getElementById('intro')
  if (!ch || !intro) return null

  const state = getUnlockState()
  const cleared = !!state.chaptersCleared[chapterIndex]
  const videoUnlocked = ch.video && !!state.videos[ch.video]

  const bg = document.createElement('div')
  // Chapter 8 hides its sunrise finale reveal behind a soft mysterious veil until cleared!
  bg.className = 'mm-chapter-bg' + (chapterIndex === 7 && !cleared ? ' mystery' : '')
  const img = document.createElement('img')
  img.src = ch.img
  img.alt = ch.title
  bg.append(img)
  document.body.insertBefore(bg, intro)
  intro.classList.add('mm-intro-upgraded')

  const mediaRow = document.createElement('div')
  mediaRow.className = 'mm-intro-media-row'
  if (videoUnlocked) {
    const vidBtn = document.createElement('button')
    vidBtn.type = 'button'
    vidBtn.className = 'mm-cinema-pill'
    vidBtn.textContent = '🎬 重播本章剧情短片'
    vidBtn.onclick = () => playCinema(ch.video)
    mediaRow.append(vidBtn)
  }
  const galBtn = document.createElement('button')
  galBtn.type = 'button'
  galBtn.className = 'mm-cinema-pill dark'
  galBtn.innerHTML = `📖 绘本典藏 <span data-mm-collection-count>${state.counts.unlocked}/${state.counts.total}</span>`
  galBtn.onclick = () => openGallery('art')
  mediaRow.append(galBtn)
  intro.append(mediaRow)

  const syncBg = () => {
    const gone = intro.hidden || getComputedStyle(intro).display === 'none'
    bg.classList.toggle('hidden-bg', gone)
    if (gone) setTimeout(() => { if (intro.hidden) bg.style.display = 'none' }, 580)
    else bg.style.display = ''
  }
  const mo = new MutationObserver(syncBg)
  mo.observe(intro, { attributes: true, attributeFilter: ['hidden', 'style', 'class'] })
  syncBg()

  return {
    chapter: ch,
    hideCover: () => {
      bg.classList.add('hidden-bg')
      setTimeout(() => { bg.style.display = 'none' }, 580)
    }
  }
}

/* ---------- Inline Storybook CG Polaroid Frame ---------- */

export function createStoryCard({ img, caption, video, dark = false }) {
  const wrap = document.createElement('div')
  wrap.className = 'mm-story-cg' + (dark ? ' dark' : '')
  const image = document.createElement('img')
  image.src = img
  image.alt = caption || ''
  wrap.append(image)

  const canPlay = video && MEDIA.videos[video] && isVideoUnlocked(video)
  if (caption || canPlay) {
    const bar = document.createElement('div')
    bar.className = 'mm-story-cg-caption'
    const text = document.createElement('span')
    text.textContent = caption || ''
    bar.append(text)
    if (canPlay) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'mm-cg-play-btn'
      btn.textContent = '▶ 重播动画短片'
      btn.onclick = (e) => {
        e.stopPropagation()
        playCinema(video)
      }
      bar.append(btn)
    }
    wrap.append(bar)
  }
  return wrap
}

/* ---------- Floating Cinema & Collection Bar (Respects Unlock State!) ---------- */

export function mountFloatingCinemaBar({ videoKey, videoLabel = '🎬 观看短片', galleryTab = 'cinema', position = 'bottom-left' } = {}) {
  if (document.querySelector('.mm-floating-bar')) return
  const state = getUnlockState()
  const bar = document.createElement('div')
  bar.className = 'mm-floating-bar' + (position === 'top-left' ? ' top-left' : '')
  if (videoKey && MEDIA.videos[videoKey] && state.videos[videoKey]) {
    const vBtn = document.createElement('button')
    vBtn.type = 'button'
    vBtn.className = 'mm-cinema-pill'
    vBtn.textContent = videoLabel
    vBtn.onclick = () => playCinema(videoKey)
    bar.append(vBtn)
  }
  const gBtn = document.createElement('button')
  gBtn.type = 'button'
  gBtn.className = 'mm-cinema-pill dark'
  gBtn.innerHTML = `📖 绘本典藏 <span data-mm-collection-count>${state.counts.unlocked}/${state.counts.total}</span>`
  gBtn.onclick = () => openGallery(galleryTab)
  bar.append(gBtn)
  document.body.append(bar)
}
