const recipes = require('../../data/recipes')
Page({
  data: {
    list: recipes
  },
  open(e) {
    const url = encodeURIComponent(e.currentTarget.dataset.url)
    wx.navigateTo({ url: `/pages/recipe/recipe?url=${url}` })
  }
})
