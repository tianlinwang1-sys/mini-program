const CLOUD_SEED = [
  {
    text: '恐龙',
    weight: 5,
    color: '#F59A23',
    question: '恐龙如果没有灭绝，现在会和人类一起生活吗？',
    reason: '孩子开始把古生物、环境变化和现实生活联系起来，是很适合延展成科学想象力的话题。'
  },
  {
    text: '宇宙',
    weight: 5,
    color: '#6B68FF',
    question: '宇宙外面还会有另一个宇宙吗？',
    reason: '这个问题带着边界感和抽象推理，说明孩子正在尝试理解“无限”和“未知”。'
  },
  {
    text: '黑洞',
    weight: 5,
    color: '#3C44FF',
    question: '黑洞会不会最后消失？如果光都跑不出来，它怎么会被发现？',
    reason: '孩子连续追问黑洞、光和引力，适合用故事化方式继续保护这份科学好奇。'
  },
  {
    text: '化石',
    weight: 5,
    color: '#07C160',
    question: '化石为什么能保存那么久？它会不会慢慢消失？',
    reason: '从“看见遗迹”追问到“时间如何留下证据”，这是一颗考古探索的小火苗。'
  },
  {
    text: '太阳系',
    weight: 4,
    color: '#2F7AFF',
    question: '太阳系里的星球为什么不会乱跑？',
    reason: '孩子正在把天体运动和秩序感联系起来，适合用模型游戏解释轨道与引力。'
  },
  {
    text: '机械',
    weight: 4,
    color: '#10B981',
    question: '机器里面那么多零件，怎么知道谁该先动？',
    reason: '这个问题指向系统协作和因果顺序，适合引导孩子拆解生活里的小机器。'
  },
  {
    text: '重力',
    weight: 4,
    color: '#FF4D8D',
    question: '如果没有重力，我们会不会一直飘到天上？',
    reason: '孩子用假设来理解自然规律，这是把想象力转化成科学思考的好时刻。'
  },
  {
    text: '考古',
    weight: 4,
    color: '#FF5A3C',
    question: '考古学家怎么知道这是以前的人用过的东西？',
    reason: '孩子对证据和推理开始敏感，可以顺势聊“线索如何变成结论”。'
  },
  {
    text: '棉花糖',
    weight: 3,
    color: '#FF4D8D',
    question: '棉花糖为什么会变大？如果一直加热会发生什么？',
    reason: '从日常零食出发理解形态变化，说明孩子正在用生活经验提炼科学问题。'
  }
]

const NEW_INTERESTS = [
  {
    key: 'blackhole',
    name: '黑洞',
    tone: 'purple',
    title: '黑洞 · 相关对话',
    desc: '最近 4 天出现 7 次，常和“宇宙、引力、光”一起被提到。',
    quote: '黑洞会不会最后消失？如果光都跑不出来，它怎么会被发现？'
  },
  {
    key: 'cottoncandy',
    name: '棉花糖',
    tone: 'yellow',
    title: '棉花糖 · 相关对话',
    desc: '第一次从“糖的形态”引发追问，开始关心“为什么会蓬松”。',
    quote: '棉花糖为什么会变大？如果一直加热会发生什么？'
  },
  {
    key: 'archaeology',
    name: '考古',
    tone: 'green',
    title: '考古 · 相关对话',
    desc: '近 7 天首次高频出现，与“化石、时间、历史”关联明显。',
    quote: '考古学家怎么知道这是以前的人用过的东西？'
  }
]

const BEHAVIOR_METRICS = [
  { label: '放学后', value: 92 },
  { label: '周末', value: 78 },
  { label: '早晨', value: 32 },
  { label: '追问率', value: 68 }
]

const QR_CELLS = [0, 1, 2, 4, 5, 6, 7, 9, 10, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 31, 34, 35, 39, 40, 42, 43, 44, 46, 48].map((value) => ({
  key: value,
  left: 10 + (value % 7) * 14,
  top: 10 + Math.floor(value / 7) * 14
}))

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

function rectIntersects(a, b) {
  return !(
    a.left >= b.left + b.width ||
    a.left + a.width <= b.left ||
    a.top >= b.top + b.height ||
    a.top + a.height <= b.top
  )
}

function estimateWordRectPx(text, fontPx) {
  const width = Array.from(String(text || '')).reduce((sum, char) => {
    return sum + fontPx * (/[\u4e00-\u9fff]/.test(char) ? 1.1 : 0.64)
  }, fontPx * 0.14)
  const height = fontPx * 1.2
  return { width, height }
}

function buildWordCloud(words, widthPx, heightPx, pxPerRpx) {
  const fontByWeightRpx = { 5: 50, 4: 38, 3: 32, 2: 30, 1: 28 }
  const driftClasses = ['drift-a', 'drift-b', 'drift-c', 'drift-d']
  const anchors = [
    { x: 0.46, y: 0.42 },
    { x: 0.70, y: 0.28 },
    { x: 0.22, y: 0.36 },
    { x: 0.40, y: 0.72 },
    { x: 0.70, y: 0.66 },
    { x: 0.53, y: 0.20 },
    { x: 0.82, y: 0.45 },
    { x: 0.20, y: 0.68 },
    { x: 0.50, y: 0.55 },
    { x: 0.34, y: 0.22 },
    { x: 0.62, y: 0.80 },
    { x: 0.30, y: 0.52 }
  ]
  const sorted = [...words].sort((a, b) => (b.weight || 0) - (a.weight || 0))
  const placed = []
  const edgePaddingPx = 12 * pxPerRpx
  const motionSafePx = 8 * pxPerRpx
  const marginPx = 8 * pxPerRpx

  const centerX = widthPx / 2
  const centerY = heightPx / 2

  const hasHit = (candidate) => placed.some((p) => rectIntersects(candidate, p.__rect))

  const tryPlace = (rectW, rectH, wordIndex) => {
    const minLeft = edgePaddingPx
    const minTop = edgePaddingPx
    const maxLeft = Math.max(minLeft, widthPx - rectW - edgePaddingPx)
    const maxTop = Math.max(minTop, heightPx - rectH - edgePaddingPx)
    const preferredAnchors = anchors.slice(wordIndex).concat(anchors.slice(0, wordIndex))
    const nudges = [
      [0, 0],
      [18, -12],
      [-18, 12],
      [26, 18],
      [-26, -18],
      [0, 28],
      [0, -28],
      [34, 0],
      [-34, 0]
    ]

    for (const anchor of preferredAnchors) {
      for (const [nudgeXRpx, nudgeYRpx] of nudges) {
        const left = clamp(anchor.x * widthPx - rectW / 2 + nudgeXRpx * pxPerRpx, minLeft, maxLeft)
        const top = clamp(anchor.y * heightPx - rectH / 2 + nudgeYRpx * pxPerRpx, minTop, maxTop)
        const candidate = { left, top, width: rectW, height: rectH }
        if (!hasHit(candidate)) return candidate
      }
    }

    const maxAttempts = 900
    for (let i = 0; i < maxAttempts; i++) {
      const t = i / maxAttempts
      const angle = i * 0.55
      const radiusX = (t * t) * (widthPx * 0.46)
      const radiusY = (t * t) * (heightPx * 0.38)
      const x = centerX + Math.cos(angle) * radiusX
      const y = centerY + Math.sin(angle) * radiusY

      const left = clamp(x - rectW / 2, minLeft, maxLeft)
      const top = clamp(y - rectH / 2, minTop, maxTop)
      const candidate = { left, top, width: rectW, height: rectH }
      if (!hasHit(candidate)) return candidate
    }

    const grid = []
    const stepPx = 12 * pxPerRpx
    for (let top = minTop; top <= maxTop; top += stepPx) {
      for (let left = minLeft; left <= maxLeft; left += stepPx) {
        grid.push({
          left,
          top,
          width: rectW,
          height: rectH,
          distance: Math.abs(left + rectW / 2 - centerX) + Math.abs(top + rectH / 2 - centerY)
        })
      }
    }

    grid.sort((a, b) => a.distance - b.distance)
    return grid.find((candidate) => !hasHit(candidate))
  }

  for (const [wordIndex, word] of sorted.entries()) {
    let fontSizeRpx = fontByWeightRpx[word.weight] || 34
    let rectW = 0
    let rectH = 0
    let found = null

    while (!found && fontSizeRpx >= 24) {
      const fontPx = fontSizeRpx * pxPerRpx
      const est = estimateWordRectPx(word.text, fontPx)
      rectW = est.width + (marginPx + motionSafePx) * 2
      rectH = est.height + (marginPx + motionSafePx) * 2
      found = tryPlace(rectW, rectH, wordIndex)
      if (!found) fontSizeRpx -= 3
    }

    if (!found) continue

    const contentLeft = found.left + marginPx + motionSafePx
    const contentTop = found.top + marginPx + motionSafePx

    placed.push({
      text: word.text,
      color: word.color,
      question: word.question,
      reason: word.reason,
      fontSizeRpx,
      leftRpx: +(contentLeft / pxPerRpx).toFixed(2),
      topRpx: +(contentTop / pxPerRpx).toFixed(2),
      driftClass: driftClasses[wordIndex % driftClasses.length],
      animationDuration: 6200 + (wordIndex % 4) * 700,
      animationDelay: -((wordIndex % 5) * 520),
      __rect: found
    })
  }

  return placed.map(({ __rect, ...w }) => w)
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const chars = String(text || '').split('')
  const lines = []
  let line = ''

  for (const char of chars) {
    const testLine = line + char
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line)
      line = char
      if (lines.length === maxLines) break
    } else {
      line = testLine
    }
  }

  if (lines.length < maxLines && line) lines.push(line)

  lines.forEach((item, index) => {
    const output = index === maxLines - 1 && lines.length === maxLines && line
      ? item.replace(/[，。？?、；;：:]?$/, '…')
      : item
    ctx.fillText(output, x, y + index * lineHeight)
  })

  return lines.length * lineHeight
}

function drawRoundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

function drawQrPattern(ctx, x, y, size) {
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(x, y, size, size)
  ctx.fillStyle = '#5D62FF'

  const cell = size / 7
  const points = [
    [0, 0], [1, 0], [2, 0], [4, 0], [5, 0], [6, 0],
    [0, 1], [2, 1], [3, 1], [6, 1],
    [0, 2], [1, 2], [2, 2], [4, 2], [6, 2],
    [1, 3], [3, 3], [5, 3],
    [0, 4], [2, 4], [3, 4], [6, 4],
    [0, 5], [4, 5], [5, 5],
    [0, 6], [1, 6], [2, 6], [4, 6], [6, 6]
  ]

  points.forEach(([col, row]) => {
    ctx.fillRect(x + col * cell + cell * 0.12, y + row * cell + cell * 0.12, cell * 0.72, cell * 0.72)
  })
}

Page({
  data: {
    statusBarHeight: 0,
    navBarHeight: 44,
    navTotalHeight: 44,
    cloudWords: [],
    newInterests: NEW_INTERESTS,
    activeNewKey: NEW_INTERESTS[0].key,
    activeNew: NEW_INTERESTS[0],
    activeNewMotion: 'motion-a',
    showShareCard: false,
    activeShareCard: null,
    shareCardImage: '',
    brandName: '智途',
    qrCells: QR_CELLS,
    behaviorSummary:
      '本周学习高峰出现在 19:00-20:30，周三和周六有明显集中学习。孩子在科学问题上追问更深，适合推送专题阅读和周末实践任务。',
    behaviorMetrics: BEHAVIOR_METRICS
  },

  onLoad() {
    const info = wx.getSystemInfoSync()
    const statusBarHeight = info.statusBarHeight || 0
    let navBarHeight = 44

    if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
      const menu = wx.getMenuButtonBoundingClientRect()
      const topGap = Math.max(0, menu.top - statusBarHeight)
      navBarHeight = menu.height + topGap * 2
    }

    this.setData({
      statusBarHeight,
      navBarHeight,
      navTotalHeight: statusBarHeight + navBarHeight
    })
  },

  onReady() {
    this.renderCloud()
  },

  renderCloud() {
    const info = wx.getSystemInfoSync()
    const pxPerRpx = info.windowWidth / 750

    const query = wx.createSelectorQuery().in(this)
    query.select('#wordCloud').boundingClientRect()
    query.exec((res) => {
      const rect = res && res[0]
      if (!rect || !rect.width || !rect.height) return
      const cloudWords = buildWordCloud(CLOUD_SEED, rect.width, rect.height, pxPerRpx)
      this.setData({ cloudWords })
    })
  },

  onSelectNewInterest(e) {
    const key = e.currentTarget?.dataset?.key
    const next = NEW_INTERESTS.find((x) => x.key === key)
    if (!next) return
    const activeNewMotion = this.data.activeNewMotion === 'motion-a' ? 'motion-b' : 'motion-a'
    this.setData({ activeNewKey: key, activeNew: next, activeNewMotion })
  },

  onTapCloudWord(e) {
    const index = Number(e.currentTarget?.dataset?.index)
    const selected = this.data.cloudWords[index]
    if (!selected) return

    const activeShareCard = {
      word: selected.text,
      color: selected.color,
      question: selected.question,
      reason: selected.reason,
      qrImage: selected.qrImage
    }

    this.setData({
      showShareCard: true,
      activeShareCard,
      shareCardImage: ''
    }, () => {
      this.generateShareCardImage(activeShareCard)
    })
  },

  closeShareCard() {
    this.setData({ showShareCard: false })
  },

  noop() {},

  generateShareCardImage(card) {
    const query = wx.createSelectorQuery().in(this)
    query.select('#shareCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res && res[0] && res[0].node
        const size = res && res[0]
        if (!canvas || !size) return

        const info = wx.getSystemInfoSync()
        const dpr = info.pixelRatio || 2
        const width = size.width
        const height = size.height
        canvas.width = width * dpr
        canvas.height = height * dpr

        const ctx = canvas.getContext('2d')
        ctx.scale(dpr, dpr)
        ctx.clearRect(0, 0, width, height)

        drawRoundRect(ctx, 0, 0, width, height, 28)
        ctx.fillStyle = '#6264FF'
        ctx.fill()

        ctx.fillStyle = 'rgba(255,255,255,0.22)'
        ctx.font = '900 48px sans-serif'
        ctx.fillText('“', 48, 148)

        ctx.fillStyle = 'rgba(255,255,255,0.66)'
        ctx.font = '700 20px sans-serif'
        ctx.fillText(`${card.word} 兴趣卡片`, 48, 82)

        ctx.fillStyle = '#FFFFFF'
        ctx.font = '900 36px sans-serif'
        wrapText(ctx, card.question, 48, 238, width - 96, 48, 3)

        ctx.fillStyle = 'rgba(255,255,255,0.88)'
        ctx.font = '700 18px sans-serif'
        ctx.fillText('分享理由', 48, 424)

        ctx.fillStyle = 'rgba(255,255,255,0.94)'
        ctx.font = '700 22px sans-serif'
        wrapText(ctx, card.reason, 48, 462, width - 96, 32, 3)

        const finish = () => {
          ctx.fillStyle = '#FFFFFF'
          ctx.font = '900 22px sans-serif'
          ctx.fillText(`${this.data.brandName} AI 问学卡`, 168, height - 110)
          ctx.fillStyle = 'rgba(255,255,255,0.72)'
          ctx.font = '700 18px sans-serif'
          ctx.fillText('扫码了解孩子的好奇心 ✦', 168, height - 70)

          wx.canvasToTempFilePath({
            canvas,
            destWidth: width * dpr,
            destHeight: height * dpr,
            success: ({ tempFilePath }) => {
              this.setData({ shareCardImage: tempFilePath })
            }
          }, this)
        }

        if (card.qrImage) {
          const qr = canvas.createImage()
          qr.onload = () => {
            ctx.drawImage(qr, 48, height - 142, 94, 94)
            finish()
          }
          qr.onerror = () => {
            drawQrPattern(ctx, 48, height - 142, 94)
            finish()
          }
          qr.src = card.qrImage
          return
        }

        drawQrPattern(ctx, 48, height - 142, 94)
        finish()
      })
  },

  saveShareCard() {
    if (!this.data.shareCardImage) {
      wx.showToast({ title: '卡片生成中', icon: 'none' })
      return
    }

    wx.saveImageToPhotosAlbum({
      filePath: this.data.shareCardImage,
      success: () => wx.showToast({ title: '已保存' }),
      fail: () => wx.showToast({ title: '保存失败', icon: 'none' })
    })
  },

  onShareAppMessage() {
    const card = this.data.activeShareCard
    return {
      title: card ? `${card.word}：${card.question}` : '智途 AI 问学卡',
      path: '/pages/report/index',
      imageUrl: this.data.shareCardImage || undefined
    }
  }
})
