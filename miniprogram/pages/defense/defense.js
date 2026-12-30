const data = require('../../utils/data.js')
const store = require('../../utils/store.js')

Page({
  data: {
    all: [],
    list: [],
    keyword: '',
    unlocked: false
  },

  onLoad() {
    const all = data.categories()
    this.setData({ all, list: all })
  },

  onShow() {
    this.setData({ unlocked: store.isUnlocked() })
  },

  onSearch(e) {
    const keyword = (e.detail.value || '').trim()
    if (!keyword) {
      this.setData({ keyword: '', list: this.data.all })
      return
    }
    const list = this.data.all.filter(c =>
      c.name.includes(keyword) || c.ask.some(q => q.includes(keyword))
    )
    this.setData({ keyword, list })
  },

  onClearSearch() {
    this.setData({ keyword: '', list: this.data.all })
  },

  onSelect(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/answer/answer?cat=${id}` })
  },

  onRandom() {
    const c = data.pick(this.data.all)
    wx.navigateTo({ url: `/pages/answer/answer?cat=${c.id}` })
  },

  onShareAppMessage() {
    return {
      title: '18 类过年亲戚高频拷问，180 句回法直接抄作业',
      path: '/pages/defense/defense'
    }
  },

  onShareTimeline() {
    return { title: '亲戚问题防御手册：18 类问题 180 句回法' }
  }
})
