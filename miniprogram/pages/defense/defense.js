const data = require('../../utils/data.js')

Page({
  data: {
    query: '',
    cat: null,
    replies: []
  },

  onInput(e) {
    const query = e.detail.value || ''
    const trimmed = query.trim()
    if (!trimmed) {
      this.setData({ query: '', cat: null, replies: [] })
      return
    }
    const res = data.matchQuestion(trimmed)
    const replies = data.STYLE_KEYS.map(k => {
      const list = data.answersOf(res.cat.id, k)
      const picked = list[0]
      return {
        id: picked.id,
        style: k,
        styleName: data.STYLES[k].name,
        text: picked.text
      }
    })
    this.setData({ query, cat: res.cat, replies })
  },

  onClear() {
    this.setData({ query: '', cat: null, replies: [] })
  },

  onMakeCard(e) {
    const item = this.data.replies[Number(e.currentTarget.dataset.index)]
    if (!item) return
    const app = getApp()
    app.globalData.cardPayload = {
      kind: 'answer',
      categoryName: this.data.cat ? this.data.cat.name : '回复',
      question: this.data.query.trim(),
      answer: item.text,
      styleLabel: item.styleName,
      hotIcon: '',
      hotName: '',
      answerId: item.id
    }
    wx.navigateTo({ url: '/pages/card/card' })
  },

  onShareAppMessage() {
    return {
      title: '春节生存指南：亲戚问啥都能接住',
      path: '/pages/defense/defense'
    }
  }
})
