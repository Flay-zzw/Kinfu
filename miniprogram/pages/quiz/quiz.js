const quiz = require('../../utils/quiz.js')
const store = require('../../utils/store.js')

Page({
  data: {
    phase: 'intro',
    total: quiz.TOTAL,
    best: null,
    questions: [],
    step: 0,
    progressPct: 10,
    current: null,
    pickedIndex: -1,
    reactionText: '',
    choices: [],
    result: null
  },

  onShow() {
    this.setData({ best: store.getBest() })
  },

  onStart() {
    const questions = quiz.buildQuestions(store.isUnlocked())
    this.setData({
      phase: 'playing',
      questions,
      step: 0,
      progressPct: Math.round((1 / questions.length) * 100),
      current: questions[0],
      pickedIndex: -1,
      reactionText: '',
      choices: [],
      result: null
    })
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },

  onPick(e) {
    if (this.data.pickedIndex >= 0) return
    const idx = Number(e.currentTarget.dataset.index)
    const opt = this.data.current.options[idx]
    const choices = this.data.choices.concat({
      catId: this.data.current.catId,
      style: opt.style,
      hot: opt.hot
    })
    this.setData({
      pickedIndex: idx,
      reactionText: quiz.getReaction(opt.style),
      choices
    })
  },

  onNext() {
    const nextStep = this.data.step + 1
    if (nextStep < this.data.questions.length) {
      this.setData({
        step: nextStep,
        progressPct: Math.round(((nextStep + 1) / this.data.questions.length) * 100),
        current: this.data.questions[nextStep],
        pickedIndex: -1,
        reactionText: ''
      })
      wx.pageScrollTo({ scrollTop: 0, duration: 150 })
      return
    }

    const result = quiz.evaluate(this.data.choices)
    store.setBest({ title: result.title, rank: result.rank, score: result.score })
    this.setData({
      phase: 'result',
      result,
      best: store.getBest()
    })
    wx.pageScrollTo({ scrollTop: 0, duration: 150 })
  },

  onMakeCard() {
    const r = this.data.result
    if (!r) return
    const app = getApp()
    app.globalData.cardPayload = {
      kind: 'quiz',
      title: r.title,
      rank: r.rank,
      score: r.score,
      seal: r.seal,
      summary: r.summary,
      bars: r.bars
    }
    wx.navigateTo({ url: '/pages/card/card' })
  },

  onShareAppMessage() {
    const r = this.data.result
    const title = r
      ? `我在春节防御测试拿了「${r.title}」（${r.score}分），测测你能扛几轮？`
      : '亲戚连环问 10 题，测测你是太极宗师还是嘴硬王者！'
    return { title, path: '/pages/quiz/quiz' }
  },

  onShareTimeline() {
    return { title: '过年防御等级测试：测测你能扛住亲戚几轮拷问' }
  }
})
