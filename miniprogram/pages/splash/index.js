Page({
  onLoad() {
    this.timer = setTimeout(() => {
      wx.switchTab({
        url: '/pages/home/index'
      })
    }, 1800)
  },
  onUnload() {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }
})
