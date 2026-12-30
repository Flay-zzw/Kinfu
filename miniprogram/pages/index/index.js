const store = require('../../utils/store.js')

Page({
  data: {
    left: '问工资问对象'.split(''),
    right: '答得体答得妙'.split(''),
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
