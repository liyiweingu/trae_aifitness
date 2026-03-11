const storage = require('../../utils/storage')
Page({
  data: {
    list: [],
    currentId: '',
    name: ''
  },
  onShow() {
    const list = storage.getGroups()
    const curr = storage.getCurrentGroupId()
    this.setData({ list, currentId: curr })
  },
  select(e) {
    const id = e.currentTarget.dataset.id
    storage.setCurrentGroupId(id)
    this.setData({ currentId: id })
  },
  onName(e) {
    this.setData({ name: e.detail.value })
  },
  create() {
    const name = this.data.name.trim()
    if (!name) return
    const id = String(Date.now())
    const list = storage.getGroups()
    list.push({
      id,
      name,
      members: [],
      portrait: { hasPot: true, stove: 'gas', utensils: ['knife', 'pan'] },
      roles: []
    })
    storage.setGroups(list)
    storage.setCurrentGroupId(id)
    this.setData({ list, currentId: id, name: '' })
    wx.showToast({ title: '已创建', icon: 'success' })
  },
  editMembers(e) {
    const id = e.currentTarget.dataset.id
    storage.setCurrentGroupId(id)
    wx.navigateTo({ url: '/pages/roles/roles' })
  },
  editPortrait(e) {
    const id = e.currentTarget.dataset.id
    storage.setCurrentGroupId(id)
    wx.navigateTo({ url: '/pages/family/family' })
  },
  editRoles(e) {
    const id = e.currentTarget.dataset.id
    storage.setCurrentGroupId(id)
    wx.navigateTo({ url: '/pages/roles/roles' })
  },
  goChat() {
    if (!storage.getCurrentGroupId()) {
      wx.showToast({ title: '请先选择群组', icon: 'none' })
      return
    }
    wx.navigateTo({ url: '/pages/chat/chat' })
  }
})
