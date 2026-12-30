const data = require('../../utils/data.js')
const store = require('../../utils/store.js')

function buildStyleTabs() {
  return [{ key: '', label: '✨ 全部' }].concat(
    data.STYLE_KEYS.map(k => ({ key: k, label: data.STYLES[k].label }))
  )
}

Page({
  data: {
    cat: null,
    askIndex: 0,
    currentAsk: '',
    styleTabs: buildStyleTabs(),
    activeStyle: '',
    unlocked: false,
    list: [],
    currentIndex: 0,
    current: null
  },

  _pendingUnlock: false,
  _unlockTimer: null,

  onLoad(options) {
    let catId = options.cat || 'salary'
    let targetId = options.id || ''
    if (targetId && !options.cat) {
      const target = data.answer(targetId)
      if (target) catId = target.cat
    }
    const cat = data.category(catId) || data.categories()[0]
    wx.setNavigationBarTitle({ title: `${cat.icon} ${cat.name}怎么回` })

    const unlocked = store.isUnlocked()
    this.setData({
      cat,
      askIndex: 0,
      currentAsk: cat.ask[0],
      unlocked
    })
    this._refreshList('', targetId)
  },

  onShow() {
    if (this._pendingUnlock) {
      this._finishUnlock()
      return
    }
    const unlocked = store.isUnlocked()
    if (unlocked !== this.data.unlocked) {
      this.setData({ unlocked })
      this._refreshList(this.data.activeStyle, this.data.current ? this.data.current.id : '')
    }
  },

  onHide() {
    // 真机拉起转发弹窗会触发 onHide，此时清除模拟器兜底定时器，等用户返回 onShow 时解锁
    if (this._unlockTimer) {
      clearTimeout(this._unlockTimer)
      this._unlockTimer = null
    }
  },

  onUnload() {
    if (this._unlockTimer) {
      clearTimeout(this._unlockTimer)
      this._unlockTimer = null
    }
  },

  _decorate(rawList, unlocked) {
    return rawList.map(a => ({
      ...a,
      styleLabel: data.STYLES[a.style].label,
      hotIcon: data.HOT_LABEL[a.hot],
      hotName: data.HOT_NAME[a.hot],
      locked: a.hot >= 3 && !unlocked
    }))
  },

  _refreshList(style, preferId) {
    const raw = data.answersOf(this.data.cat.id, style)
    const list = this._decorate(raw, this.data.unlocked)
    let currentIndex = 0
    if (preferId) {
      const idx = list.findIndex(a => a.id === preferId)
      if (idx >= 0) currentIndex = idx
    }
    this.setData({
      activeStyle: style,
      list,
      currentIndex,
      current: list[currentIndex] || null
    })
  },

  onNextAsk() {
    const asks = this.data.cat.ask
    if (asks.length <= 1) return
    const askIndex = (this.data.askIndex + 1) % asks.length
    this.setData({ askIndex, currentAsk: asks[askIndex] })
  },

  onSelectStyle(e) {
    const key = e.currentTarget.dataset.key
    if (key === this.data.activeStyle) return
    this._refreshList(key, '')
  },

  onNext() {
    const len = this.data.list.length
    if (len <= 1) {
      wx.showToast({ title: '这个风格本类只有 1 句，切「全部」看看', icon: 'none' })
      return
    }
    const currentIndex = (this.data.currentIndex + 1) % len
    this.setData({ currentIndex, current: this.data.list[currentIndex] })
  },

  onPickItem(e) {
    const index = Number(e.currentTarget.dataset.index)
    this.setData({ currentIndex: index, current: this.data.list[index] })
    wx.pageScrollTo({ scrollTop: 0, duration: 220 })
  },

  onCopy() {
    const cur = this.data.current
    if (!cur || cur.locked) return
    wx.setClipboardData({
      data: cur.text,
      success() {
        wx.showToast({ title: '已复制，直接发群或默背', icon: 'none' })
      }
    })
  },

  onMakeCard() {
    const cur = this.data.current
    if (!cur || cur.locked) return
    const app = getApp()
    app.globalData.cardPayload = {
      kind: 'answer',
      categoryName: this.data.cat.name,
      categoryIcon: this.data.cat.icon,
      question: this.data.currentAsk,
      answer: cur.text,
      styleLabel: cur.styleLabel,
      hotIcon: cur.hotIcon,
      hotName: cur.hotName,
      answerId: cur.id
    }
    wx.navigateTo({ url: '/pages/card/card' })
  },

  onBackList() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.redirectTo({ url: '/pages/defense/defense' })
    }
  },

  _finishUnlock() {
    this._pendingUnlock = false
    if (this._unlockTimer) {
      clearTimeout(this._unlockTimer)
      this._unlockTimer = null
    }
    store.unlock()
    const keepId = this.data.current ? this.data.current.id : ''
    this.setData({ unlocked: true }, () => {
      this._refreshList(this.data.activeStyle, keepId)
      wx.showToast({ title: '已解锁全套 18 条三辣狠话', icon: 'none', duration: 2400 })
    })
  },

  onShareAppMessage(res) {
    const isUnlockBtn = res.from === 'button' && res.target && res.target.dataset.action === 'unlock'
    if (isUnlockBtn && !this.data.unlocked) {
      this._pendingUnlock = true
      // 开发者工具里不会触发 onHide/onShow，兜底 1.2s 解锁；真机会在 onHide 清掉此定时器
      this._unlockTimer = setTimeout(() => {
        if (this._pendingUnlock) this._finishUnlock()
      }, 1200)
    }

    const cat = this.data.cat
    const cur = this.data.current
    const title = cur && !cur.locked
      ? `亲戚问「${this.data.currentAsk}」这样回太绝了`
      : `亲戚问「${this.data.currentAsk}」？快看春节生存指南`
    const path = cur
      ? `/pages/answer/answer?cat=${cat.id}&id=${cur.id}`
      : `/pages/answer/answer?cat=${cat.id}`
    return { title, path }
  },

  onShareTimeline() {
    return {
      title: `亲戚问「${this.data.currentAsk}」怎么回？春节生存指南`
    }
  }
})
