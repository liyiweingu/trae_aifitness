Page({
  data: {
    url: ''
  },
  onLoad(options) {
    this.setData({
      url: decodeURIComponent(options.url || '')
    })
  },
  onShareAppMessage() {
    return {
      title: '今天吃这个，一起看看做法吧',
      path: `/pages/recipe/recipe?url=${encodeURIComponent(this.data.url)}`
    }
  }
})
