const config = require('../config')
function request(method, path, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${config.baseURL}${path}`,
      method: method || 'GET',
      data: data || {},
      header: { 'Content-Type': 'application/json' },
      success: (res) => resolve(res.data),
      fail: (err) => reject(err)
    })
  })
}
module.exports = {
  request
}
