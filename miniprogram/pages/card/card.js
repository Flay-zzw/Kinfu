const card = require('../../utils/card.js')

const SCALE = 2

Page({
  data: {
    theme: 'paper',
    imgUrl: '',
    payload: null
  },

  _canvas: null,
  _ctx: null,

  onLoad() {
    const app = getApp()
    const payload = app.globalData.cardPayload || {
      kind: 'answer',
      categoryName: '工资',
      question: '一个月挣多少啊？',
      answer: '够花，还能给您包个红包，您就放心吧！',
      styleLabel: '😇 高情商',
      hotIcon: '🌶️',
      hotName: '温和'
    }
    this.setData({ payload })
  },

  onReady() {
    this._initCanvas()
  },

  _initCanvas() {
    wx.createSelectorQuery()
      .select('#cardCanvas')
      .fields({ node: true, size: true })
      .exec(res => {
        if (!res || !res[0] || !res[0].node) {
          wx.showToast({ title: '卡片画布初始化失败，请重试', icon: 'none' })
          return
        }
        const canvas = res[0].node
        canvas.width = card.W * SCALE
        canvas.height = card.H * SCALE
        const ctx = canvas.getContext('2d')
        ctx.scale(SCALE, SCALE)
        this._canvas = canvas
        this._ctx = ctx
        this._render()
      })
  },

  _render() {
    if (!this._canvas || !this._ctx || !this.data.payload) return
    card.drawCard(this._ctx, this.data.payload, this.data.theme)
    wx.canvasToTempFilePath({
      canvas: this._canvas,
      destWidth: card.W * SCALE,
      destHeight: card.H * SCALE,
      fileType: 'png',
      success: res => {
        this.setData({ imgUrl: res.tempFilePath })
      },
      fail: () => {
        wx.showToast({ title: '生成图片失败，请重试', icon: 'none' })
      }
    })
  },

  onSwitchTheme(e) {
    const theme = e.currentTarget.dataset.theme
    if (theme === this.data.theme) return
    this.setData({ theme }, () => this._render())
  },

  onPreview() {
    if (!this.data.imgUrl) return
    wx.previewImage({ urls: [this.data.imgUrl] })
  },

  onSave() {
    if (!this.data.imgUrl) {
      wx.showToast({ title: '卡片还在生成中', icon: 'none' })
      return
    }
    wx.saveImageToPhotosAlbum({
      filePath: this.data.imgUrl,
      success: () => {
        wx.showToast({ title: '已保存到相册，快去发群', icon: 'success' })
      },
      fail: err => {
        const msg = (err && err.errMsg) || ''
        if (msg.includes('auth deny') || msg.includes('authorize')) {
          wx.showModal({
            title: '需要相册权限',
            content: '保存分享图需要开启「添加到相册」权限，去设置开启吗？',
            confirmText: '去开启',
            success: m => {
              if (m.confirm) wx.openSetting()
            }
          })
        } else if (!msg.includes('cancel')) {
          wx.showToast({ title: '保存失败，可长按图片保存', icon: 'none' })
        }
      }
    })
  },

  onShareAppMessage() {
    const p = this.data.payload || {}
    let title = '春节生存指南：过年回家必备神器'
    let path = '/pages/index/index'
    if (p.kind === 'answer') {
      title = `亲戚问「${p.question}」？看我这句神回复`
      if (p.answerId) path = `/pages/answer/answer?id=${p.answerId}`
    } else if (p.kind === 'relation') {
      title = `${p.expression} 原来要叫「${p.result}」`
      path = '/pages/relation/relation'
    } else if (p.kind === 'quiz') {
      title = `我在过年防御测试拿下「${p.title}」，敢来测测你吗？`
      path = '/pages/quiz/quiz'
    }
    return {
      title,
      path,
      imageUrl: this.data.imgUrl || ''
    }
  }
})
