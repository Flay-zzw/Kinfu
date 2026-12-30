// 回答库的查询封装。数据来自 data/build_data.py 生成的 answers.js
const db = require('../data/answers.js')

const STYLE_KEYS = ['eq', 'funny', 'savage', 'dumb', 'crazy']
const HOT_LABEL = { 1: '🌶️', 2: '🌶️🌶️', 3: '🌶️🌶️🌶️' }
const HOT_NAME = { 1: '温和', 2: '有点冲', 3: '很毒' }

// "😇 高情商" -> { icon: '😇', name: '高情商' }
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
  return db.answers.filter(a => a.cat === catId && (!style || a.style === style))
}

function answer(id) {
  return answerMap[id]
}

module.exports = {
  STYLE_KEYS, STYLES, HOT_LABEL, HOT_NAME,
  categories, category, answersOf, answer, pick, shuffle
}
