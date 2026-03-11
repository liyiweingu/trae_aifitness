const storage = require('../../utils/storage')
Page({
  data: {
    user: null
  },
  getProfile() {
    wx.getUserProfile({
      desc: '用于完善家庭画像',
      success: (res) => {
        this.setData({ user: res.userInfo })
        storage.setUser(res.userInfo)
      }
    })
  },
  doLogin() {
    wx.login({
      success: () => {
        wx.showToast({ title: '登录成功', icon: 'success' })
        wx.navigateBack()
      }
    })
  }
})
