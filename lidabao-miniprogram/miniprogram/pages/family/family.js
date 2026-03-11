const storage = require('../../utils/storage')
Page({
  data: {
    portrait: storage.getFamilyPortrait(),
    stoveOptions: ['gas', 'electric', 'induction'],
    stoveIndex: 0,
    utensilOptions: [
      { name: 'knife', label: '菜刀' },
      { name: 'pan', label: '平底锅' },
      { name: 'wok', label: '炒锅' },
      { name: 'pot', label: '汤锅' }
    ]
  },
  onLoad() {
    const idx = this.data.stoveOptions.indexOf(this.data.portrait.stove)
    this.setData({ stoveIndex: idx > -1 ? idx : 0 })
  },
  togglePot(e) {
    const p = this.data.portrait
    p.hasPot = e.detail.value
    this.setData({ portrait: p })
  },
  changeStove(e) {
    const p = this.data.portrait
    const idx = Number(e.detail.value)
    p.stove = this.data.stoveOptions[idx]
    this.setData({ portrait: p, stoveIndex: idx })
  },
  changeUtensils(e) {
    const p = this.data.portrait
    p.utensils = e.detail.value || []
    this.setData({ portrait: p })
  },
  save() {
    storage.setFamilyPortrait(this.data.portrait)
    wx.showToast({ title: '已保存', icon: 'success' })
    wx.navigateBack()
  }
})
