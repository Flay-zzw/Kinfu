const store = require('../../utils/store.js')

Page({
  data: {
    best: null
  },

  onShow() {
    this.setData({ best: store.getBest() })
  },

  onShareAppMessage() {
    return { title: '过年回家必备：亲戚问啥都能接住', path: '/pages/index/index' }
  },

  onShareTimeline() {
    return { title: '春节生存指南：亲戚问啥都能接住' }
  }
})
