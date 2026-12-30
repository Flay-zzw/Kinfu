// 回答库的查询与本地问题匹配。数据来自 data/build_data.py 生成的 answers.js
const db = require('../data/answers.js')

const STYLE_KEYS = ['eq', 'funny', 'savage', 'dumb', 'crazy']
const HOT_LABEL = { 1: '🌶️', 2: '🌶️🌶️', 3: '🌶️🌶️🌶️' }
const HOT_NAME = { 1: '温和', 2: '有点冲', 3: '很毒' }

// "😇 高情商" -> { icon: '😇', name: '高情商', label: '😇 高情商' }
const STYLES = {}
STYLE_KEYS.forEach(k => {
  const raw = db.styles[k]
  const i = raw.indexOf(' ')
  STYLES[k] = { key: k, icon: raw.slice(0, i), name: raw.slice(i + 1), label: raw }
})

const catMap = {}
db.categories.forEach(c => { catMap[c.id] = c })

const answerMap = {}
db.answers.forEach(a => { answerMap[a.id] = a })

// 18 类日常口语关键词表（纯本地匹配，免后端免 AI）
const KEYWORDS = {
  salary: ['工资', '月薪', '年薪', '收入', '挣多少', '赚多少', '薪资', '薪水', '待遇', '拿多少', '发多少', '挣钱', '赚钱', '到手', '多少钱'],
  partner: ['对象', '男朋友', '女朋友', '男友', '女友', '谈恋爱', '恋爱', '单身', '脱单', '处对象', '另一半', '伴侣', '谈朋友'],
  marriage: ['结婚', '领证', '办事', '婚事', '催婚', '嫁人', '娶媳妇', '婚礼', '成家', '彩礼', '什么时候结'],
  baby: ['生娃', '孩子', '小孩', '宝宝', '二胎', '三胎', '备孕', '要娃', '抱孙子', '生子', '生一个', '怀孕', '育儿'],
  house: ['买房', '房子', '首付', '房贷', '房产', '安家', '租房', '楼盘', '几室'],
  car: ['买车', '开车', '车子', '轿车', '汽车', '驾照', '摇号', '代步', '新能源'],
  civil: ['考公', '公务员', '考编', '编制', '事业编', '体制内', '铁饭碗', '国企', '上岸'],
  grades: ['成绩', '分数', '第几名', '期末', '挂科', '排名', '考试', '多少分', '学习', '考得'],
  future: ['毕业', '考研', '读研', '留学', '保研', '实习', '前途', '出路', '考博', '毕业去向'],
  weight: ['身材', '胖', '瘦', '减肥', '体重', '长肉', '发福', '肚子', '吃太少', '圆润', '几斤'],
  age: ['年龄', '多大', '几岁', '不小了', '大一岁', '虚岁', '年纪', '老大不小', '还不着急', '三十', '二十多'],
  compare: ['别人家', '人家孩子', '你看人家', '表哥', '表姐', '表弟', '表妹', '隔壁', '同学', '发小', '你看谁', '比不上'],
  bonus: ['年终奖', '奖金', '十三薪', '分红', '年底发', '绩效', '发奖'],
  hometown: ['老家', '回老家', '回来发展', '大城市', '漂着', '北漂', '沪漂', '深漂', '县城', '留外面', '回家发展'],
  blinddate: ['相亲', '介绍对象', '介绍一个', '给你介绍', '见见', '媒人', '小伙', '姑娘', '加微信', '撮合'],
  job: ['工作', '上班', '职业', '累不累', '加班', '公司', '单位', '跳槽', '离职', '行业', '干什么工作'],
  savings: ['存款', '攒钱', '积蓄', '存了多少', '月光', '理财', '存钱', '手里有钱', '余额'],
  phone: ['手机', '玩手机', '看手机', '低头', '打游戏', '刷视频', '抖音', '放下手机']
}

// 没命中 18 类时的万能回复（同样覆盖 5 种风格）
const GENERIC_ANSWERS = [
  { id: 'gen-eq-1', cat: '_generic', style: 'eq', hot: 1, text: '这事我心里有数呢，您别替我操心，来，先吃菜！' },
  { id: 'gen-eq-2', cat: '_generic', style: 'eq', hot: 1, text: '一步一步来嘛，今年先保重身体，顺顺利利最重要，祝您新年好！' },
  { id: 'gen-funny-1', cat: '_generic', style: 'funny', hot: 1, text: '这题属于付费内容，得先发个红包才能解锁完整回答。' },
  { id: 'gen-funny-2', cat: '_generic', style: 'funny', hot: 1, text: '嘘，这是商业机密，说出来咱这桌菜都得涨价。' },
  { id: 'gen-savage-1', cat: '_generic', style: 'savage', hot: 2, text: '您这么爱打听，不去居委会当主任真是屈才了。' },
  { id: 'gen-savage-2', cat: '_generic', style: 'savage', hot: 2, text: '先不说我了，您今年计划完成得怎么样？咱互相汇报一下。' },
  { id: 'gen-dumb-1', cat: '_generic', style: 'dumb', hot: 1, text: '啊？您刚说啥？这排骨炖得太香了我光顾着嚼了。' },
  { id: 'gen-dumb-2', cat: '_generic', style: 'dumb', hot: 1, text: '嗯嗯对对对，您说得太有道理了——来，给您倒杯茶！' },
  { id: 'gen-crazy-1', cat: '_generic', style: 'crazy', hot: 2, text: '别问了！再问我就要表演一个当场原地升天了！过年好过年好！' },
  { id: 'gen-crazy-2', cat: '_generic', style: 'crazy', hot: 2, text: '我脑子已经过年放假了！所有问题请年后发邮件预约答复！！' }
]

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function shuffle(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function categories() {
  return db.categories
}

function category(id) {
  return catMap[id]
}

function answersOf(catId, style) {
  if (catId === '_generic') {
    return GENERIC_ANSWERS.filter(a => !style || a.style === style)
  }
  return db.answers.filter(a => a.cat === catId && (!style || a.style === style))
}

function answer(id) {
  return answerMap[id] || GENERIC_ANSWERS.find(a => a.id === id)
}

// 常见口语虚词，避免靠「打算/什么时候/多少」误匹配无关分类
const STOP_BIGRAMS = {
  什么: 1, 么时: 1, 时候: 1, 打算: 1, 算啥: 1, 啥时: 1,
  多少: 1, 怎么: 1, 还没: 1, 了吗: 1, 了没: 1, 今年: 1,
  一个: 1, 是不: 1, 不是: 1, 有没: 1, 没有: 1, 一直: 1,
  在这: 1, 在哪: 1, 干啥: 1, 知道: 1
}

// 根据亲戚原话输入匹配最相关分类；未命中则返回万能回复
function matchQuestion(input) {
  const q = (input || '').trim()
  if (!q) return { cat: db.categories[0], matched: true, isGeneric: false }

  let bestCat = null
  let bestScore = 0

  db.categories.forEach(c => {
    let score = 0
    if (q.includes(c.name)) score += 14
    const kws = KEYWORDS[c.id] || []
    kws.forEach(kw => {
      if (q.includes(kw)) score += 8 + kw.length * 2
    })
    // 亲戚原话有效 2 字片段重合（仅作辅助加分）
    c.ask.forEach(askText => {
      const clean = askText.replace(/[？?！!，,。…、\s]/g, '')
      for (let i = 0; i < clean.length - 1; i++) {
        const bi = clean.slice(i, i + 2)
        if (!STOP_BIGRAMS[bi] && q.includes(bi)) score += 2
      }
    })
    if (score > bestScore) {
      bestScore = score
      bestCat = c
    }
  })

  if (bestCat && bestScore >= 8) {
    return { cat: bestCat, matched: true, isGeneric: false }
  }
  return {
    cat: { id: '_generic', icon: '💬', name: '万能回复', ask: [q] },
    matched: false,
    isGeneric: true
  }
}

module.exports = {
  STYLE_KEYS, STYLES, HOT_LABEL, HOT_NAME,
  categories, category, answersOf, answer, matchQuestion, pick, shuffle
}
