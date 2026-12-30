const rel = require('../../utils/relation.js')

const MAX_CHAIN = 10

Page({
  data: {
    tab: 'calc',
    sex: 1,
    region: 'default',
    regions: rel.REGIONS,
    reverse: false,
    chain: [],
    expression: '',
    primaryText: '',
    otherText: '',
    regionDiffs: [],
    keypad: [],
    presets: rel.PRESETS,

    lookupWord: '',
    lookupQueried: '',
    lookupChains: [],
    lookupReverseText: '',
    lookupExamples: rel.LOOKUP_EXAMPLES
  },

  onLoad() {
    this._recompute()
  },

  _recompute() {
    const { chain, sex, region, reverse } = this.data
    const endGender = rel.currentGender(chain, sex)
    const keypad = rel.KEYS.map(k => ({
      ...k,
      disabled: k.needGender !== undefined && k.needGender !== endGender
    }))
    const res = rel.calc(chain, sex, region, reverse)
    this.setData({
      keypad,
      expression: res.expression,
      primaryText: res.primary.join(' / '),
      otherText: res.other.join(' / '),
      regionDiffs: res.regionDiffs
    })
  },

  onSwitchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab })
  },

  onSetSex(e) {
    const sex = Number(e.currentTarget.dataset.sex)
    if (sex === this.data.sex) return
    // 若首步是「老公/老婆」且与新性别冲突，自动清空关系链
    let chain = this.data.chain
    if (chain.length && ((sex === 1 && chain[0] === '老公') || (sex === 0 && chain[0] === '老婆'))) {
      chain = []
    }
    this.setData({ sex, chain }, () => {
      this._recompute()
      if (this.data.lookupQueried) this._runLookup(this.data.lookupQueried)
    })
  },

  onSetRegion(e) {
    const region = e.currentTarget.dataset.region
    if (region === this.data.region) return
    this.setData({ region }, () => this._recompute())
  },

  onToggleReverse() {
    this.setData({ reverse: !this.data.reverse }, () => this._recompute())
  },

  onPressKey(e) {
    const { text, disabled } = e.currentTarget.dataset
    if (disabled) {
      wx.showToast({ title: '按当前性别，下一步不能接这个关系哦', icon: 'none' })
      return
    }
    if (this.data.chain.length >= MAX_CHAIN) {
      wx.showToast({ title: '最多拼 10 层关系啦', icon: 'none' })
      return
    }
    const chain = this.data.chain.concat(text)
    this.setData({ chain }, () => this._recompute())
  },

  onBackspace() {
    if (!this.data.chain.length) return
    const chain = this.data.chain.slice(0, -1)
    this.setData({ chain }, () => this._recompute())
  },

  onClear() {
    if (!this.data.chain.length) return
    this.setData({ chain: [] }, () => this._recompute())
  },

  onPreset(e) {
    const item = rel.PRESETS[Number(e.currentTarget.dataset.index)]
    const sex = item.sex !== undefined ? item.sex : this.data.sex
    this.setData({ chain: item.chain.slice(), sex, reverse: false }, () => this._recompute())
  },

  onCopyResult() {
    const { expression, primaryText, otherText, reverse } = this.data
    if (!primaryText) return
    const dir = reverse ? '对方叫我' : '我叫对方'
    const lines = [`${expression}（${dir}）：${primaryText}`]
    if (otherText) lines.push(`${reverse ? '我叫对方' : '对方叫我'}：${otherText}`)
    wx.setClipboardData({
      data: lines.join('\n'),
      success() {
        wx.showToast({ title: '称呼结果已复制', icon: 'none' })
      }
    })
  },

  onMakeCard() {
    const { expression, primaryText, otherText, reverse, regionDiffs } = this.data
    if (!primaryText) return
    const app = getApp()
    app.globalData.cardPayload = {
      kind: 'relation',
      expression,
      direction: reverse ? '对方该叫我' : '我该叫对方',
      result: primaryText,
      otherLine: otherText ? `${reverse ? '我该叫对方' : '对方该叫我'}：${otherText}` : '',
      regionLine: regionDiffs.map(d => `${d.region}：${d.text}`).join('  ')
    }
    wx.navigateTo({ url: '/pages/card/card' })
  },

  onLookupInput(e) {
    this.setData({ lookupWord: e.detail.value })
  },

  onDoLookup() {
    const word = (this.data.lookupWord || '').trim()
    if (!word) {
      wx.showToast({ title: '先输入一个亲戚称呼吧', icon: 'none' })
      return
    }
    this._runLookup(word)
  },

  onTapLookupExample(e) {
    const word = e.currentTarget.dataset.word
    this.setData({ lookupWord: word })
    this._runLookup(word)
  },

  _runLookup(word) {
    const res = rel.lookupTitle(word, this.data.sex)
    this.setData({
      lookupQueried: word,
      lookupChains: res.chains,
      lookupReverseText: res.reverseCall.join(' / ')
    })
  },

  onShareAppMessage() {
    const title = this.data.primaryText
      ? `${this.data.expression} 原来要叫「${this.data.primaryText}」！`
      : '过年见亲戚怕叫错？亲戚称呼计算器点几下就出答案'
    return { title, path: '/pages/relation/relation' }
  },

  onShareTimeline() {
    return { title: '亲戚称呼计算器：过年认亲不尴尬' }
  }
})
