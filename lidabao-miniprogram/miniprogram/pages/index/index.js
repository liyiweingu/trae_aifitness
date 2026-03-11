Page({
  data: {
    dev: false
  },
  goChat() {
    wx.navigateTo({ url: '/pages/chat/chat' })
  },
  toggleDev() {
    this.setData({ dev: !this.data.dev })
  },
  async checkCloud() {
    if (!(wx.cloud && wx.cloud.callFunction)) {
      wx.showToast({ title: '云开发未初始化', icon: 'none' })
      return
    }
    wx.showLoading({ title: '检查中' })
    try {
      const res = await wx.cloud.callFunction({
        name: 'agentRecommend',
        data: { health: true }
      })
      const data = (res && res.result) || {}
      wx.hideLoading()
      if (data.ok) {
        wx.showToast({ title: '云函数就绪', icon: 'success' })
      } else if (data.error === 'missing_api_key') {
        wx.showToast({ title: '缺少密钥，请配置环境变量', icon: 'none' })
      } else {
        const detail = JSON.stringify({ status: data.status, code: data.code, message: data.message, data: data.data }).slice(0, 100)
        wx.showModal({ title: '云函数调用失败', content: detail || '未知错误', showCancel: false })
      }
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: '网络或云函数异常', icon: 'none' })
    }
  }
})
