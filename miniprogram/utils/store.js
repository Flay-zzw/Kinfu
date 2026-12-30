// 本地状态：🌶️🌶️🌶️ 分享解锁、测试最好成绩
const UNLOCK_KEY = 'hot3_unlocked'
const BEST_KEY = 'quiz_best'

function isUnlocked() {
  return wx.getStorageSync(UNLOCK_KEY) === true
}

function unlock() {
  wx.setStorageSync(UNLOCK_KEY, true)
}

function getBest() {
  return wx.getStorageSync(BEST_KEY) || null
}

function setBest(result) {
  wx.setStorageSync(BEST_KEY, result)
}

module.exports = { isUnlocked, unlock, getBest, setBest }
