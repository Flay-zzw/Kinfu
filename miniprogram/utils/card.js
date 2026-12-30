// Canvas 2D 分享卡片绘制（逻辑尺寸 600 × 840，按 2x 输出 1200 × 1680 高清图）
const W = 600
const H = 840

const THEMES = {
  paper: {
    name: '宣纸金边',
    outerBg: '#9E1B1B',
    cardBg: '#FFF6E6',
    border: '#E9B949',
    borderInner: 'rgba(158, 27, 27, 0.22)',
    bannerBg: '#C8322B',
    bannerText: '#F6DC9B',
    quoteBg: 'rgba(200, 50, 43, 0.08)',
    quoteBorder: '#C8322B',
    accent: '#9E1B1B',
    ink: '#2B1A14',
    muted: '#7A5A48',
    tagBg: 'rgba(158, 27, 27, 0.1)',
    barBg: 'rgba(158, 27, 27, 0.12)',
    barFill: '#C8322B',
    sealBg: '#C8322B',
    sealText: '#FFF6E6'
  },
  red: {
    name: '红金春联',
    outerBg: '#7C1111',
    cardBg: '#B32420',
    border: '#E9B949',
    borderInner: 'rgba(233, 185, 73, 0.4)',
    bannerBg: '#8D1515',
    bannerText: '#E9B949',
    quoteBg: 'rgba(0, 0, 0, 0.18)',
    quoteBorder: '#E9B949',
    accent: '#E9B949',
    ink: '#FFF9EC',
    muted: '#F6DC9B',
    tagBg: 'rgba(233, 185, 73, 0.2)',
    barBg: 'rgba(255, 246, 230, 0.18)',
    barFill: '#E9B949',
    sealBg: '#E9B949',
    sealText: '#8D1515'
  }
}

const FONT_SERIF = '"Songti SC", "STSong", "Noto Serif CJK SC", serif'
const FONT_SANS = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif'

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapText(ctx, text, maxWidth, maxLines) {
  const lines = []
  let line = ''
  const chars = Array.from(text || '')
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (ch === '\n') {
      lines.push(line)
      line = ''
      continue
    }
    const test = line + ch
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = ch
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  if (maxLines && lines.length > maxLines) {
    const sliced = lines.slice(0, maxLines)
    const last = sliced[maxLines - 1]
    sliced[maxLines - 1] = last.slice(0, Math.max(1, last.length - 1)) + '…'
    return sliced
  }
  return lines
}

function drawFrame(ctx, t, bannerTitle) {
  // 外底
  ctx.fillStyle = t.outerBg
  ctx.fillRect(0, 0, W, H)

  // 主卡面
  roundRect(ctx, 28, 28, W - 56, H - 56, 16)
  ctx.fillStyle = t.cardBg
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = t.border
  ctx.stroke()

  // 内描金细框
  roundRect(ctx, 42, 42, W - 84, H - 84, 10)
  ctx.lineWidth = 1.5
  ctx.strokeStyle = t.borderInner
  ctx.stroke()

  // 顶部横批条
  roundRect(ctx, 130, 62, W - 260, 48, 24)
  ctx.fillStyle = t.bannerBg
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = t.border
  ctx.stroke()

  ctx.fillStyle = t.bannerText
  ctx.font = `bold 22px ${FONT_SANS}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(bannerTitle, W / 2, 87)

  // 底部落款线
  ctx.strokeStyle = t.borderInner
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(72, H - 108)
  ctx.lineTo(W - 72, H - 108)
  ctx.stroke()

  ctx.fillStyle = t.muted
  ctx.font = `20px ${FONT_SANS}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('春节生存指南', 72, H - 76)

  ctx.textAlign = 'right'
  ctx.fillText('过年回家 · 问啥都接住', W - 72, H - 76)
}

function drawSeal(ctx, t, text, cx, cy) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.14)
  roundRect(ctx, -39, -39, 78, 78, 8)
  ctx.fillStyle = t.sealBg
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = t.border
  ctx.stroke()

  ctx.fillStyle = t.sealText
  ctx.font = `900 26px ${FONT_SERIF}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (text.length === 2) {
    ctx.fillText(text[0], 0, -14)
    ctx.fillText(text[1], 0, 16)
  } else {
    ctx.font = `900 22px ${FONT_SERIF}`
    ctx.fillText(text, 0, 2)
  }
  ctx.restore()
}

function drawAnswerCard(ctx, t, p) {
  drawFrame(ctx, t, '春节生存指南 · 防身话术卡')

  // 亲戚发问区
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.font = `600 22px ${FONT_SANS}`
  const qLines = wrapText(ctx, `「${p.question}」`, W - 180, 2)
  const qBoxH = 68 + qLines.length * 36

  roundRect(ctx, 72, 140, W - 144, qBoxH, 12)
  ctx.fillStyle = t.quoteBg
  ctx.fill()
  ctx.fillStyle = t.quoteBorder
  ctx.fillRect(72, 140, 8, qBoxH)

  ctx.fillStyle = t.muted
  ctx.font = `600 21px ${FONT_SANS}`
  ctx.fillText(`亲戚问 · ${p.categoryName}`, 98, 158)

  ctx.fillStyle = t.accent
  ctx.font = `900 28px ${FONT_SERIF}`
  qLines.forEach((l, i) => {
    ctx.fillText(l, 96, 194 + i * 38)
  })

  // 风格与辣度胶囊
  const metaY = 140 + qBoxH + 34
  const badgeText = `${p.styleLabel}   ${p.hotIcon} ${p.hotName}`
  ctx.font = `600 22px ${FONT_SANS}`
  const bw = Math.min(W - 144, ctx.measureText(badgeText).width + 44)
  roundRect(ctx, 72, metaY, bw, 44, 22)
  ctx.fillStyle = t.tagBg
  ctx.fill()
  ctx.fillStyle = t.accent
  ctx.textBaseline = 'middle'
  ctx.fillText(badgeText, 94, metaY + 23)

  // 正文回答（按字数自适应字号）
  const len = (p.answer || '').length
  const fontSize = len > 42 ? 32 : len > 24 ? 36 : 42
  const lineH = Math.round(fontSize * 1.55)
  ctx.font = `700 ${fontSize}px ${FONT_SANS}`
  ctx.fillStyle = t.ink
  ctx.textBaseline = 'top'
  const aLines = wrapText(ctx, p.answer, W - 148, 6)
  const bodyTop = metaY + 76
  aLines.forEach((l, i) => {
    ctx.fillText(l, 74, bodyTop + i * lineH)
  })

  // 右下角印章
  drawSeal(ctx, t, p.hotName === '很毒' ? '绝杀' : '稳住', W - 128, H - 178)
}

function drawRelationCard(ctx, t, p) {
  drawFrame(ctx, t, '春节生存指南 · 亲戚称呼卡')

  // 关系链
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = t.muted
  ctx.font = `600 24px ${FONT_SANS}`
  const chainLines = wrapText(ctx, p.expression, W - 150, 3)
  chainLines.forEach((l, i) => {
    ctx.fillText(l, W / 2, 160 + i * 36)
  })

  // 方向标签
  const dirY = 178 + chainLines.length * 36
  roundRect(ctx, W / 2 - 96, dirY, 192, 44, 22)
  ctx.fillStyle = t.tagBg
  ctx.fill()
  ctx.fillStyle = t.accent
  ctx.font = `600 22px ${FONT_SANS}`
  ctx.textBaseline = 'middle'
  ctx.fillText(p.direction, W / 2, dirY + 23)

  // 超大称呼结果
  const resText = p.result || ''
  const resFont = resText.length > 8 ? 52 : resText.length > 4 ? 68 : 88
  ctx.fillStyle = t.accent
  ctx.font = `900 ${resFont}px ${FONT_SERIF}`
  const resLines = wrapText(ctx, resText, W - 130, 2)
  const resStartY = dirY + 110
  resLines.forEach((l, i) => {
    ctx.fillText(l, W / 2, resStartY + i * (resFont + 16))
  })

  // 反向与地区说明
  let infoY = resStartY + resLines.length * (resFont + 16) + 44
  if (p.otherLine) {
    ctx.fillStyle = t.ink
    ctx.font = `600 26px ${FONT_SANS}`
    ctx.fillText(p.otherLine, W / 2, infoY)
    infoY += 48
  }
  if (p.regionLine) {
    ctx.fillStyle = t.muted
    ctx.font = `23px ${FONT_SANS}`
    const rLines = wrapText(ctx, p.regionLine, W - 140, 2)
    rLines.forEach((l, i) => {
      ctx.fillText(l, W / 2, infoY + i * 34)
    })
  }

  drawSeal(ctx, t, '不错', W - 128, H - 178)
}

function drawQuizCard(ctx, t, p) {
  drawFrame(ctx, t, '春节生存指南 · 防御战绩卡')

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  ctx.fillStyle = t.muted
  ctx.font = `600 23px ${FONT_SANS}`
  ctx.fillText('过年亲戚连环拷问 10 题 · 荣获称号', W / 2, 134)

  // 称号大字
  ctx.fillStyle = t.accent
  ctx.font = `900 60px ${FONT_SERIF}`
  ctx.fillText(p.title, W / 2, 174)

  // 印章落在称号右上侧，不遮挡下方流派分布
  drawSeal(ctx, t, p.seal || '稳赢', W - 104, 200)

  // 防御等级胶囊
  const subBadge = `${p.rank}  ·  防御力 ${p.score} 分`
  ctx.font = `700 23px ${FONT_SANS}`
  const sw = Math.min(W - 140, ctx.measureText(subBadge).width + 48)
  roundRect(ctx, W / 2 - sw / 2, 254, sw, 44, 22)
  ctx.fillStyle = t.tagBg
  ctx.fill()
  ctx.fillStyle = t.accent
  ctx.textBaseline = 'middle'
  ctx.fillText(subBadge, W / 2, 277)

  // 评语框
  ctx.textBaseline = 'top'
  ctx.font = `600 24px ${FONT_SANS}`
  const descLines = wrapText(ctx, p.summary, W - 176, 3)
  const descH = 28 + descLines.length * 34
  roundRect(ctx, 72, 322, W - 144, descH, 12)
  ctx.fillStyle = t.quoteBg
  ctx.fill()
  ctx.fillStyle = t.ink
  ctx.textAlign = 'left'
  descLines.forEach((l, i) => {
    ctx.fillText(l, 94, 338 + i * 34)
  })

  // 5 维风格分布条（精确控制在 y <= 700，位于底部横线 y=732 之上）
  const bars = p.bars || []
  let by = 322 + descH + 24
  ctx.font = `600 21px ${FONT_SANS}`
  ctx.fillStyle = t.muted
  ctx.fillText('你的应对流派分布', 74, by)
  by += 34

  const barMaxW = W - 270
  bars.forEach(b => {
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = t.ink
    ctx.font = `600 22px ${FONT_SANS}`
    ctx.fillText(b.label, 74, by + 11)

    roundRect(ctx, 200, by + 2, barMaxW, 18, 9)
    ctx.fillStyle = t.barBg
    ctx.fill()

    const fw = Math.max(b.count > 0 ? 20 : 0, Math.round((b.pct / 100) * barMaxW))
    if (fw > 0) {
      roundRect(ctx, 200, by + 2, fw, 18, 9)
      ctx.fillStyle = t.barFill
      ctx.fill()
    }

    ctx.textAlign = 'right'
    ctx.fillStyle = t.muted
    ctx.font = `600 21px ${FONT_SANS}`
    ctx.fillText(`${b.count} 题`, W - 74, by + 11)
    by += 37
  })
}

function drawCard(ctx, payload, themeKey) {
  const theme = THEMES[themeKey] || THEMES.paper
  ctx.clearRect(0, 0, W, H)
  if (payload.kind === 'relation') {
    drawRelationCard(ctx, theme, payload)
  } else if (payload.kind === 'quiz') {
    drawQuizCard(ctx, theme, payload)
  } else {
    drawAnswerCard(ctx, theme, payload)
  }
}

module.exports = { W, H, THEMES, drawCard }
