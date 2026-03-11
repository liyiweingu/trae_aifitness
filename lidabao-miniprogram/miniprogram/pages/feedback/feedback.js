Page({
  data: {
    content: ''
  },
  onInput(e) {
    this.setData({ content: e.detail.value })
  },
  submit() {
    if (!this.data.content.trim()) return
    wx.showToast({ title: '已提交', icon: 'success' })
    this.setData({ content: '' })
    wx.navigateBack()
  }
})
