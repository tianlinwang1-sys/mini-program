Page({
  data: {
    days: [
      { id: 1, label: 'D1' },
      { id: 2, label: 'D2' },
      { id: 3, label: 'D3' },
      { id: 4, label: 'D4' },
      { id: 5, label: 'D5' },
      { id: 6, label: 'D6' },
      { id: 7, label: 'D7🎁' }
    ]
  },
  onCheckin() {
    wx.showToast({ title: '已打卡，token +20（静态）', icon: 'none' })
  }
})
