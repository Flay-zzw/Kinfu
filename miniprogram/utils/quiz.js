// 防御等级测试：从 18 类题库里随机抽 10 题，每题 4 种风格选项，算称号与分布
const data = require('./data.js')

const RELATIVES = [
  '二姑', '大伯', '三姨', '表舅', '四婶',
  '姑父', '大舅妈', '二姨夫', '远房表叔', '邻桌阿姨'
]

const REACTIONS = {
  eq: [
    '对方满意地点点头，顺手往你碗里夹了块肉。',
    '长辈笑得合不拢嘴，夸你今年说话越来越懂事。',
    '这波太极打得漂亮，对面没找到继续追问的口子。'
  ],
  funny: [
    '一桌人哈哈大笑，这关在欢声笑语里混过去了。',
    '对方愣了一下跟着笑出声，顺势聊起了别的。',
    '气氛瞬间轻松下来，你成功把拷问变成了脱口秀。'
  ],
  savage: [
    '对方端茶杯的手停在半空，默默换了个话题。',
    '空气安静了两秒，亲戚决定先去问下一位倒霉蛋。',
    '反将一军！对面已经开始盘算怎么圆自己刚才的话。'
  ],
  dumb: [
    '对方愣了三秒，怀疑自己刚才确实提到了别的事。',
    '问了半天没问出个所以然，亲戚放弃了追击。',
    '已读乱回大成功，对方陷入了短暂的自我怀疑。'
  ],
  crazy: [
    '全桌鸦雀无声，亲戚觉得你压力太大没敢再问。',
    '精神状态遥遥领先！方圆两桌的长辈都安静了下来。',
    '只要我先发疯，内耗的就是对面，完美清场。'
  ]
}

const TITLES = {
  eq: {
    title: '太极宗师',
    rank: 'SSR · 体面天花板',
    seal: '太极',
    summary: '四两拨千斤，句句顺着长辈说，却半句私事没透露。吃完这顿年夜饭，长辈还得夸你懂事。'
  },
  savage: {
    title: '嘴硬王者',
    rank: 'SSR · 反杀大魔王',
    seal: '反杀',
    summary: '你不主动惹事，但也绝不忍气吞声。三句话之内必把话题抛回对面，亲戚今年记你一笔。'
  },
  funny: {
    title: '段子手护体',
    rank: 'SR · 气氛组长',
    seal: '哈哈',
    summary: '什么尴尬都能用一句玩笑化掉。亲戚刚想追问，已经被你逗笑了，根本抓不住破绽。'
  },
  crazy: {
    title: '发疯艺术家',
    rank: 'SSR · 精神防御MAX',
    seal: '别惹',
    summary: '只要我先发疯，内耗的就是别人。你用饱满的精神状态成功震慑全场，方圆三桌不敢发问。'
  },
  dumb: {
    title: '装傻大师',
    rank: 'SR · 糊涂仙人',
    seal: '装傻',
    summary: '听见了但没完全听见，答了但没答到点子上。亲戚聊了十分钟，发现只讨论了饺子馅。'
  },
  hybrid_fierce: {
    title: '过年特种兵',
    rank: 'SSR · 攻防拉满',
    seal: '硬刚',
    summary: '能讲道理也敢掀桌子，看人下菜碟炉火纯青。今年回家，谁也别想从你这讨到便宜。'
  },
  hybrid_peace: {
    title: '和平大使',
    rank: 'SR · 滴水不漏',
    seal: '稳住',
    summary: '高情商兜底、幽默打圆场、实在不行就装傻。过年三天零冲突，你是家族群里最体面的崽。'
  },
  hybrid_all: {
    title: '全能生存王',
    rank: 'SSR · 六边形战士',
    seal: '全能',
    summary: '五种招式信手拈来，见人说人话、见杠精发疯。亲戚根本摸不清你的套路，今年稳赢。'
  }
}

const TOTAL = 10
const LETTERS = ['A', 'B', 'C', 'D']

function buildQuestions(unlocked) {
  const cats = data.shuffle(data.categories()).slice(0, TOTAL)
  const roles = data.shuffle(RELATIVES)
  return cats.map((cat, idx) => {
    const pool = data.answersOf(cat.id).filter(a => unlocked || a.hot < 3)
    const availStyles = data.STYLE_KEYS.filter(st => pool.some(a => a.style === st))
    const styles = data.shuffle(availStyles).slice(0, 4)
    const options = styles.map((st, oi) => {
      const candidates = pool.filter(a => a.style === st)
      const picked = data.pick(candidates)
      return {
        letter: LETTERS[oi],
        id: picked.id,
        style: picked.style,
        styleLabel: data.STYLES[picked.style].label,
        hot: picked.hot,
        text: picked.text
      }
    })
    return {
      index: idx,
      catId: cat.id,
      catIcon: cat.icon,
      catName: cat.name,
      relative: roles[idx % roles.length],
      ask: data.pick(cat.ask),
      options
    }
  })
}

function getReaction(style) {
  return data.pick(REACTIONS[style] || REACTIONS.eq)
}

function evaluate(choices) {
  const counts = { eq: 0, funny: 0, savage: 0, dumb: 0, crazy: 0 }
  let hotSum = 0
  choices.forEach(c => {
    counts[c.style] = (counts[c.style] || 0) + 1
    hotSum += c.hot || 1
  })

  // 排序找主导风格
  const ranked = data.STYLE_KEYS.slice().sort((a, b) => counts[b] - counts[a])
  const topStyle = ranked[0]
  const topCount = counts[topStyle]

  let profile
  if (topCount >= 4) {
    profile = TITLES[topStyle]
  } else if (counts.savage + counts.crazy >= 5) {
    profile = TITLES.hybrid_fierce
  } else if (counts.eq + counts.funny + counts.dumb >= 7) {
    profile = TITLES.hybrid_peace
  } else {
    profile = TITLES.hybrid_all
  }

  // 防御力分数 78 ~ 99（风格越坚定或辣度越高略高）
  const usedStyles = data.STYLE_KEYS.filter(k => counts[k] > 0).length
  const rawScore = 76 + topCount * 3 + Math.round(hotSum * 0.6) + (usedStyles >= 4 ? 3 : 0)
  const score = Math.min(99, Math.max(78, rawScore))

  const bars = data.STYLE_KEYS.map(k => ({
    key: k,
    label: data.STYLES[k].label,
    count: counts[k],
    pct: Math.round((counts[k] / Math.max(1, choices.length)) * 100)
  }))

  return {
    ...profile,
    score,
    counts,
    bars
  }
}

module.exports = { TOTAL, buildQuestions, getReaction, evaluate }
