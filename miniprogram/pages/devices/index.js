Page({
  data: {
    device: {
      name: 'AI问学卡',
      model: 'WXK-A1',
      firmware: 'v1.0.0'
    }
  },

  onAddDevice() {
    if (!wx.scanCode) {
      wx.showToast({ title: '当前基础库不支持扫码', icon: 'none' })
      return
    }

    wx.scanCode({
      onlyFromCamera: true,
      scanType: ['qrCode', 'barCode'],
      success: () => {
        wx.showToast({ title: '扫码成功', icon: 'success' })
      },
      fail: (err) => {
        if (err && /cancel/i.test(err.errMsg || '')) return
        wx.showToast({ title: '扫码失败，请重试', icon: 'none' })
      }
    })
  }
})
