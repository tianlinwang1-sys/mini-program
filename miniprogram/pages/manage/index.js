Page({
  data: {
    navTotalHeight: 88,
    user: {
      avatarUrl: '/assets/brand-logo.png',
      nickName: '未登录',
      subtitle: '点击右侧获取微信头像昵称',
      isAuthed: false
    }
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

  onGetProfile() {
    if (!wx.getUserProfile) {
      wx.showToast({ title: '当前基础库不支持', icon: 'none' })
      return
    }

    wx.getUserProfile({
      desc: '用于展示头像和昵称',
      success: (res) => {
        const info = res.userInfo || {}
        this.setData({
          user: {
            avatarUrl: info.avatarUrl || this.data.user.avatarUrl,
            nickName: info.nickName || '微信用户',
            subtitle: '已登录 · 个人中心',
            isAuthed: true
          }
        })
      },
      fail: () => {
        wx.showToast({ title: '已取消授权', icon: 'none' })
      }
    })
  },

  onEditProfile() {
    wx.showToast({ title: '编辑资料（待接入）', icon: 'none' })
  }
})
