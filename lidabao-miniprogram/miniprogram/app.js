const config = require('./config')
App({
  globalData: {
    baseURL: config.baseURL,
    family: []
  }
  ,
  onLaunch() {
    if (!wx.cloud) return
    wx.cloud.init({
      env: 'cloud1-9gc3hcek7347628c'
    })
  }
})
