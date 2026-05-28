Page({
  data: {
    navTotalHeight: 88,
    showTaskDetail: false,
    activeTopicIndex: 0,
    taskConversationHistory: [
      {
        time: '18:51',
        title: '恐龙灭绝是不是因为陨石？',
        desc: '科学 · 关联“火山喷发”概念'
      },
      {
        time: '19:15',
        title: 'dinosaur 怎么读？',
        desc: '英语 · 跟读 4 次 · 发音完成度 86%'
      },
      {
        time: '19:23',
        title: '通分怎么算？',
        desc: '数学 · 已追问 2 轮 · AI 回答已收藏'
      }
    ],
    topics: [
      {
        title: '恐龙为什么会灭绝',
        tone: 'green',
        questions: [
          '如果恐龙没有灭绝，地球今天会变成什么样？',
          '陨石撞到地球时，恐龙为什么很难躲开？',
          '化石为什么能告诉我们几千万年前的事情？'
        ]
      },
      {
        title: '黑洞为什么看不见',
        tone: 'blue',
        questions: [
          '黑洞为什么看不见，科学家又怎么知道它存在？',
          '如果光都逃不出来，黑洞旁边会发生什么？',
          '黑洞会一直变大，还是有一天也会消失？'
        ]
      },
      {
        title: '通分像分披萨',
        tone: 'yellow',
        questions: [
          '通分像不像把不同大小的披萨切成一样多份？',
          '为什么 1/2 和 2/4 看起来不一样，却表示同样多？',
          '遇到两个分母不同的分数，第一步应该先看什么？'
        ]
      }
    ]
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
      navTotalHeight: statusBarHeight + navBarHeight
    })
  },
  onRefreshTopics() {
    const pools = [
      [
        {
          title: '流星为什么会发光',
          tone: 'blue',
          questions: [
            '陨石飞进大气层时为什么会发光？',
            '流星和真正落到地上的陨石有什么区别？',
            '如果捡到一块奇怪的石头，怎么判断它是不是陨石？'
          ]
        },
        {
          title: '骨头怎么变成化石',
          tone: 'green',
          questions: [
            '动物死后，为什么有些能变成化石，有些不会？',
            '科学家怎么知道一块化石大概有多少岁？',
            '如果你是考古学家，会先观察化石的哪些地方？'
          ]
        },
        {
          title: '时间能不能倒流',
          tone: 'lilac',
          questions: [
            '时间为什么一直往前走，不会倒着走？',
            '如果真的能回到昨天，你最想改变哪件事？',
            '一件事情发生后，为什么后面的事情也会跟着改变？'
          ]
        }
      ],
      [
        {
          title: '火山为什么会喷发',
          tone: 'coral',
          questions: [
            '火山为什么会喷发，是地下太热还是压力太大？',
            '岩浆和普通石头有什么关系？',
            '科学家能提前知道火山什么时候可能喷发吗？'
          ]
        },
        {
          title: '海水为什么是咸的',
          tone: 'mint',
          questions: [
            '海水为什么是咸的，盐从哪里来？',
            '雨水不咸，为什么流到海里以后海越来越咸？',
            '如果把海水晒干，最后会剩下什么？'
          ]
        },
        {
          title: '小数点怎么移动',
          tone: 'yellow',
          questions: [
            '小数点向右移动一位，为什么数字会变大 10 倍？',
            '0.5 元和 0.50 元为什么钱数一样？',
            '看见一个小数，怎样判断它大概接近 0、1 还是 10？'
          ]
        }
      ]
    ]
    const pick = pools[Math.floor(Math.random() * pools.length)]
    this.setData({ topics: pick, activeTopicIndex: 0 })
  },
  onTopicSlide(e) {
    this.setData({ activeTopicIndex: e.detail.current })
  },
  onLike(e) {
    const { index } = e.currentTarget.dataset
    wx.showToast({ title: `已反馈：喜欢「${this.data.topics[index].title}」`, icon: 'none' })
  },
  onDislike(e) {
    const { index } = e.currentTarget.dataset
    wx.showToast({ title: `已反馈：不喜欢「${this.data.topics[index].title}」`, icon: 'none' })
  },
  onOpenTaskDetail() {
    this.setData({ showTaskDetail: true })
  },
  onCloseTaskDetail() {
    this.setData({ showTaskDetail: false })
  },
  noop() {
  }
})
