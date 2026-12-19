// Single source of truth for the Mega Theme Park spatial layout, coordinates, teleports, and stamps.

export const ISLAND_RADIUS = 108
export const WALK_RADIUS = 101
export const SPAWN_POS = { x: 0, y: 0.08, z: 9.8 }

export const ZONES = {
  plaza: { id: 'plaza', name: '星光庆典广场', x: 0, z: 0, r: 16 },
  coaster: { id: 'coaster', name: '星际云霄过山车', x: -68, z: -24, r: 34 },
  rafting: { id: 'rafting', name: '翡翠峡谷漂流', x: 58, z: -62, r: 36 },
  aquarium: { id: 'aquarium', name: '蔚蓝奇幻海洋馆', x: 67, z: 16, r: 23 },
  beach: { id: 'beach', name: '黄金日光海滩', x: 0, z: 92, r: 34 }
}

// All 14 park attractions: 0..8 classic (legacy-compatible) + 12..16 mega zones & water sports.
export const ATTRACTIONS = [
  {
    id: 0, key: 'wheel', name: '巨型摩天轮', short: '摩天轮', icon: '🎡',
    x: -24, z: -10, boardX: -24, boardZ: -6.2, boardR: 4.8,
    tpX: -20, tpZ: -3.5, tpYaw: 0.7,
    hint: '搭乘观景座舱升到 20 米最高处，俯瞰整座巨型乐园。',
    cheer: '哇！从 20 米摩天轮上看下去，过山车和海洋馆都好壮观呀 🎡'
  },
  {
    id: 1, key: 'carousel', name: '双层旋转木马', short: '旋转木马', icon: '🎠',
    x: 24, z: -10, boardX: 24, boardZ: -10, boardR: 6.8,
    tpX: 18, tpZ: -3.5, tpYaw: -0.7,
    hint: '骑上皇家旋转木马，伴着圆舞曲转过半圈。',
    cheer: '双层旋转木马转起来啦，彩灯亮晶晶的~ 🎠'
  },
  {
    id: 2, key: 'train', name: '环园观光火车', short: '小火车', icon: '🚂',
    x: -11.5, z: 27.5, boardX: -11.5, boardZ: 27.5, boardR: 4.5,
    tpX: -11.5, tpZ: 24.5, tpYaw: Math.PI,
    hint: '在环园铁轨或五座站台旁等车/一键召车，搭乘穿梭小火车环游园区！',
    cheer: '呜呜——环园蒸汽小火车出发啦！下一站云霄过山车站 🚂'
  },
  {
    id: 3, key: 'kart', name: '大奖赛卡丁车', short: '赛车道', icon: '🏎️',
    x: 0, z: 37, boardX: 0, boardZ: 37, boardR: 3.4,
    tpX: -4.5, tpZ: 36.5, tpYaw: -1.4,
    hint: '驾驶卡丁车在南环赛道疾驰，依次穿过 5 个金色星标！',
    cheer: '冲呀！风吹得耳朵呼呼响，按 F 涡轮加速 🏎️'
  },
  {
    id: 4, key: 'slide', name: '螺旋彩虹滑梯', short: '滑梯', icon: '🌈',
    x: -22, z: 16, boardX: -22, boardZ: 16, boardR: 4.6,
    tpX: -16.5, tpZ: 18.5, tpYaw: 1.1,
    hint: '靠近高塔螺旋彩虹滑梯，咻地一下旋转滑到底！',
    cheer: '咻——螺旋彩虹滑梯转圈圈好刺激呀 🌈'
  },
  {
    id: 5, key: 'trampoline', name: '星星蹦床公园', short: '蹦床', icon: '⭐',
    x: 22, z: 16, boardX: 22, boardZ: 16, boardR: 3.6,
    tpX: 16.5, tpZ: 18.5, tpYaw: -1.1,
    hint: '跳上霓虹星星大蹦床，连续弹跳翻跟头三次！',
    cheer: '弹得好高！差点摸到云朵啦 ☁️'
  },
  {
    id: 6, key: 'balloon', name: '云端热气球', short: '热气球', icon: '🎈',
    x: -31, z: 4, boardX: -31, boardZ: 4, boardR: 4.2,
    tpX: -25.5, tpZ: 6.5, tpYaw: 1.2,
    hint: '乘热气球升至 28 米云端，在最高处跳下撑开降落伞滑翔！',
    cheer: '越升越高啦！可以俯瞰整座梦幻乐园 🎈'
  },
  {
    id: 7, key: 'castle', name: '糖果梦幻城堡', short: '城堡', icon: '🏰',
    x: 0, z: -26, boardX: 0, boardZ: -26, boardR: 6,
    tpX: 0, tpZ: -12.5, tpYaw: 0,
    hint: '踏着会奏乐的彩色琴键台阶登上糖果城堡顶层露台！',
    cheer: '登上糖果城堡最高露台咯，快去放礼花大炮 ✨'
  },
  {
    id: 8, key: 'duck', name: '莲花小黄鸭湖', short: '小黄鸭', icon: '🦆',
    x: 0, z: -47, boardX: 0, boardZ: -36.5, boardR: 4.8,
    tpX: 0, tpZ: -34.2, tpYaw: 0,
    hint: '在莲花湖木栈桥边坐上大黄鸭船，自由划船戏水！',
    cheer: '小黄鸭船在荷叶中间晃呀晃，按 F 喷水花 🦆'
  },
  {
    id: 12, key: 'coaster', name: '高空惊险过山车', short: '过山车', icon: '🎢',
    x: -68, z: -24, boardX: -48, boardZ: -14, boardR: 5.5,
    tpX: -42.5, tpZ: -10.5, tpYaw: 1.15,
    hint: '登上星际云霄站台，体验 32 米大俯冲、360° 垂直大回环与星光隧道！（按 V 切换第一/三人称）',
    cheer: '抓紧扶手！！32 米云霄俯冲与 360° 大回环来啦 🎢⚡'
  },
  {
    id: 13, key: 'rafting', name: '大型水上漂流', short: '水上漂流', icon: '🌊',
    x: 58, z: -62, boardX: 28.2, boardZ: -35.8, boardR: 6.2,
    tpX: 24.5, tpZ: -33.2, tpYaw: -0.75,
    hint: '在翡翠峡谷木码头乘上 6 座彩虹皮筏，冲过急流险滩、水晶溶洞与 10 米瀑布大落差！',
    cheer: '冲鸭！抓紧漂流皮筏，前面有大瀑布水花 🌊💦'
  },
  {
    id: 14, key: 'aquarium', name: '奇幻海洋馆', short: '海洋馆', icon: '🐋',
    x: 67, z: 16, boardX: 45.8, boardZ: 16, boardR: 5.6,
    tpX: 41.2, tpZ: 16, tpYaw: -Math.PI / 2,
    hint: '点击或靠近正门进入独立室内奇幻海洋馆，漫步 180° 海底隧道、水母圣殿、海豚剧场与企鹅礁！',
    cheer: '哇！快进海洋馆看大鲸鲨、发光水母和海豚跃水表演呀 🐋✨'
  },
  {
    id: 15, key: 'yacht', name: '蓝湾水上游艇', short: '水上游艇', icon: '🚤',
    x: 55.0, z: 106.5, boardX: 55.0, boardZ: 106.5, boardR: 5.5,
    tpX: 49.0, tpZ: 94.0, tpYaw: -0.45,
    hint: '从黄金沙滩东南木码头乘上豪华游艇，乘风破浪穿越 6 个金色星环浮标环海一周！',
    cheer: '拉响游艇汽笛出发！海风和白浪花太爽啦 🚤🌊'
  },
  {
    id: 16, key: 'parasail', name: '云海冲浪滑翔伞', short: '水上滑翔伞', icon: '🪂',
    x: -55.0, z: 106.5, boardX: -55.0, boardZ: 106.5, boardR: 5.5,
    tpX: -49.0, tpZ: 94.0, tpYaw: 0.45,
    hint: '在西南海上浮台由快艇牵引起飞，升至 32 米海景高空俯瞰整座沙滩与乐园！',
    cheer: '飞上 32 米海上云端啦！下面整个黄金海滩和城堡都一览无余 🪂✨'
  }
]

export const ATTRACTION_BY_ID = new Map(ATTRACTIONS.map(a => [a.id, a]))

// Three friend pawprint spots (preserving legacy save IDs 9, 10, 11!)
export const FRIEND_SPOTS = [
  { id: 9, x: -6.5, z: -32.5, place: '城堡玫瑰园' },
  { id: 10, x: 11.8, z: -45, place: '莲花湖东岸' },
  { id: 11, x: 42.5, z: 6.5, place: '海洋馆珊瑚林' }
]

// Grand scenic train loop control points (smooth closed CatmullRom around central park & 3 mega zones)
export const TRAIN_WAYPOINTS = [
  [0, 27],
  [-24, 27],
  [-38, 17],
  [-40, -2],
  [-37, -26],
  [-24, -48],
  [0, -61],
  [18, -51],
  [25, -31],
  [35, -14],
  [36, 12],
  [30, 26]
]

export const TRAIN_STATIONS = [
  { name: '星光广场美食站', short: '广场站', x: -11.5, z: 27.5, sideSign: -1 },
  { name: '云霄过山车站', short: '过山车站', x: -38.5, z: -18, sideSign: -1 },
  { name: '莲花城堡北站', short: '城堡北站', x: -6, z: -60.5, sideSign: -1 },
  { name: '翡翠漂流峡谷站', short: '漂流站', x: 21.5, z: -44, sideSign: -1 },
  { name: '奇幻海洋馆站', short: '海洋馆站', x: 35.8, z: 6.5, sideSign: -1 }
]

// Go-Kart Grand Prix track center & radii (south half of park, clear of all attractions)
export const KART_TRACK = {
  cx: 0,
  cz: 53,
  rx: 31,
  rz: 15.5,
  halfWidth: 4.2,
  stars: [
    [31, 53],
    [16, 68],
    [-16, 68],
    [-31, 53],
    [0, 37.5]
  ]
}

// Interactive central plaza gourmet street & fun stalls (surrounding plaza without blocking main sightlines)
export const PLAZA_SPOTS = {
  snackPavilion: { x: -12.2, z: 8.8, favId: 1, name: '熊哥哥小吃亭' },
  iceCreamCart: { x: 12.2, z: 8.8, favId: 0, name: '萌萌冰淇淋车' },
  cottonCandyCart: { x: 12.2, z: -8.8, favId: 2, name: '小笨笨棉花糖车' },
  balloonCart: { x: -12.2, z: -8.8, favId: 3, name: '宝宝熊气球车' },
  flowerBench: { x: 7.4, z: 14.0 },
  musicBox: { x: 7.2, z: -13.5 },
  cannon: { x: 0, z: -25.2, y: 5.65 },
  soccerGoal: { x: 14.2, z: 0.5, yaw: -Math.PI / 2 },
  soccerBall: { x: 8.8, z: 3.2 },
  guideKiosk: { x: -7.2, z: -13.5 }
}

// Glowing Vending Machines placed at 3 high-traffic park hubs
export const VENDING_MACHINES = [
  { id: 'vending-plaza', x: -5.4, z: 14.6, ry: 0.25, color: 0xff688c, name: '星光广场售卖机' },
  { id: 'vending-coaster', x: -34.5, z: -22.5, ry: 1.2, color: 0x3b9eff, name: '云霄过山车售卖机' },
  { id: 'vending-aquarium', x: 39.5, z: 23.2, ry: -1.15, color: 0x16b8b0, name: '海洋馆海盐售卖机' }
]

// Outdoor Oceanarium Landmark & Seamless Portal Transition to the indoor scene
export const AQUARIUM_PORTAL = {
  x: 45.8,
  z: 16.0,
  r: 5.6,
  domeCenterX: 67,
  domeCenterZ: 16,
  domeOuterR: 21.5,
  fountainX: 43.0,
  fountainZ: 4.5,
  fountainR: 3.6
}

export const AQUARIUM_RETURN_SPAWN = {
  x: 41.2,
  y: 0.08,
  z: 16.0,
  yaw: -Math.PI / 2
}

// 5 Electric Sightseeing Buggy Rental Hubs (beside 4 train stations + Golden Beach main entrance)
export const BUGGY_STATIONS = [
  { id: 'buggy-plaza', name: '星光广场代步车点', nearStation: '广场站', x: -11.8, z: 18.2, rotY: 0.15 },
  { id: 'buggy-coaster', name: '过山车站代步车点', nearStation: '过山车站', x: -30.5, z: -26.5, rotY: 0.85 },
  { id: 'buggy-rafting', name: '漂流站代步车点', nearStation: '漂流站', x: 16.2, z: -35.8, rotY: -2.45 },
  { id: 'buggy-aquarium', name: '海洋馆站代步车点', nearStation: '海洋馆站', x: 31.5, z: 29.5, rotY: 2.35 },
  { id: 'buggy-beach', name: '黄金沙滩代步车点', nearStation: '沙滩拱门', x: 15.5, z: 78.5, rotY: -0.35 }
]

// Golden Beach Southern Coastal Sector (theta = atan2(z, x) in [38deg, 142deg])
export const BEACH_ZONE = {
  thetaMin: (38 * Math.PI) / 180,
  thetaMax: (142 * Math.PI) / 180,
  rIn: 76.5,
  rOut: 114.5
}

// Kept for backward compatibility; outdoor park no longer renders walk-in interior dome
export const AQUARIUM_BOUNDS = {
  entranceX: 45.8,
  centerZ: 16,
  domeCenterX: 67,
  domeCenterZ: 16,
  domeOuterR: 21.5
}

export function isInsideAquarium() {
  return false
}
