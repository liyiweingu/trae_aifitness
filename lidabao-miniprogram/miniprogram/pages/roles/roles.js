const storage = require('../../utils/storage')
Page({
  data: {
    roles: storage.getRoles(),
    roleTypes: ['做菜角色', '吃角色'],
    roleIndex: 0,
    spiceOptions: ['不吃辣', '微辣', '中辣', '重辣'],
    spiceIndex: 0,
    form: {
      name: '',
      roleType: '做菜角色',
      origin: '',
      age: '',
      taboo: '',
      spiceLevel: '不吃辣'
    }
  },
  bind(field, e) {
    const form = this.data.form
    form[field] = e.detail.value
    this.setData({ form })
  },
  changeRole(e) {
    const idx = Number(e.detail.value)
    const form = this.data.form
    form.roleType = this.data.roleTypes[idx]
    this.setData({ roleIndex: idx, form })
  },
  changeSpice(e) {
    const idx = Number(e.detail.value)
    const form = this.data.form
    form.spiceLevel = this.data.spiceOptions[idx]
    this.setData({ spiceIndex: idx, form })
  },
  add() {
    const list = this.data.roles.slice()
    const idx = list.findIndex(i => i.name === this.data.form.name)
    if (idx > -1) {
      list[idx] = this.data.form
    } else {
      list.push(this.data.form)
    }
    storage.setRoles(list)
    this.setData({ roles: list })
    wx.showToast({ title: '已保存', icon: 'success' })
  }
})
