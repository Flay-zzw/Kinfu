// 亲戚称呼计算封装（基于开源 relationship.js，MIT 协议）
const relationship = require('../libs/relationship.min.js')
const regionModes = require('../libs/relationship-mode.min.js')

Object.keys(regionModes).forEach(key => {
  relationship.setMode(key, regionModes[key].data)
})

const REGIONS = [
  { key: 'default', name: '通用' },
  { key: 'north', name: '北方' },
  { key: 'guangdong', name: '广东' }
]

const KEYS = [
  { short: '父', text: '爸爸', gender: 1 },
  { short: '母', text: '妈妈', gender: 0 },
  { short: '夫', text: '老公', gender: 1, needGender: 0 },
  { short: '妻', text: '老婆', gender: 0, needGender: 1 },
  { short: '兄', text: '哥哥', gender: 1 },
  { short: '弟', text: '弟弟', gender: 1 },
  { short: '姐', text: '姐姐', gender: 0 },
  { short: '妹', text: '妹妹', gender: 0 },
  { short: '子', text: '儿子', gender: 1 },
  { short: '女', text: '女儿', gender: 0 }
]

const MALE_TOKENS = { 爸爸: true, 老公: true, 哥哥: true, 弟弟: true, 儿子: true }

const PRESETS = [
  { label: '爸的哥的老婆', chain: ['爸爸', '哥哥', '老婆'] },
  { label: '妈的妈妈', chain: ['妈妈', '妈妈'] },
  { label: '爸的姐的儿子', chain: ['爸爸', '姐姐', '儿子'] },
  { label: '妈的弟的老婆', chain: ['妈妈', '弟弟', '老婆'] },
  { label: '妈的妈的兄弟', chain: ['妈妈', '妈妈', '哥哥'] },
  { label: '老婆的姐的老公', chain: ['老婆', '姐姐', '老公'], sex: 1 },
  { label: '老公的哥的老婆', chain: ['老公', '哥哥', '老婆'], sex: 0 }
]

const LOOKUP_EXAMPLES = ['舅公', '连襟', '表叔', '姑奶奶', '堂嫂', '襟兄']

function currentGender(chain, sex) {
  if (!chain.length) return sex
  const last = chain[chain.length - 1]
  return MALE_TOKENS[last] ? 1 : 0
}

function calc(chain, sex, mode, reverse) {
  if (!chain.length) {
    return {
      expression: '',
      primary: [],
      other: [],
      regionDiffs: []
    }
  }
  const text = chain.join('的')
  const primary = relationship({ text, sex, mode, reverse }) || []
  const other = relationship({ text, sex, mode, reverse: !reverse }) || []

  // 收集其他地区不同叫法（仅在「我叫对方」时展示最清晰）
  const regionDiffs = []
  if (!reverse && primary.length) {
    const primaryKey = primary.join('/')
    REGIONS.forEach(r => {
      if (r.key === mode) return
      const res = relationship({ text, sex, mode: r.key, reverse: false }) || []
      if (res.length && res.join('/') !== primaryKey) {
        regionDiffs.push({ region: r.name, text: res.join(' / ') })
      }
    })
  }

  return {
    expression: '我 → ' + chain.join(' → '),
    primary,
    other,
    regionDiffs
  }
}

function lookupTitle(title, sex) {
  const clean = (title || '').trim()
  if (!clean) return { chains: [], reverseCall: [] }
  const chains = relationship({ text: clean, type: 'chain' }) || []
  const reverseCall = relationship({ text: clean, sex, reverse: true }) || []
  return { chains, reverseCall }
}

module.exports = {
  REGIONS,
  KEYS,
  PRESETS,
  LOOKUP_EXAMPLES,
  currentGender,
  calc,
  lookupTitle
}
