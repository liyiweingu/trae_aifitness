const api = require('../../utils/api')
const storage = require('../../utils/storage')
Page({
  data: {
    messages: [],
    input: '',
    recipeLink: '',
    cookType: 'self',
    cookCandidates: [],
    cookIndex: 0
  },
  async onLoad() {
    const family = storage.getFamily()
    if (!family.length) {
      storage.setFamily([{ name: '爸爸' }, { name: '妈妈' }])
    }
    const roles = storage.getRoles().filter(r => r.roleType === '做菜角色').map(r => r.name)
    const candidates = ['我来做'].concat(roles.length ? roles : family.map(f => f.name))
    this.setData({ cookCandidates: candidates, cookIndex: 0 })
    const ctx = {
      family: storage.getFamily(),
      familyPortrait: storage.getFamilyPortrait(),
      roles: storage.getRoles()
    }
    try {
      const res = await api.postAgentMessage('开场白', ctx, { mode: 'opening' })
      let opening = res.reply || '嘿，怎么说，不知道吃啥啦？大宝给你提提建议？'
      if (res.meta && res.meta.source === 'local') {
        opening = '嘿，怎么说，不知道吃啥啦？大宝给你提提建议？'
      }
      if (res.meta && res.meta.timedOut) {
        wx.showToast({ title: '网络偏慢，已用本地开场', icon: 'none' })
      } else if (res.meta && res.meta.source === 'local' && res.meta.reason === 'cloud_error') {
        wx.showToast({ title: '云端不可用，已用本地开场', icon: 'none' })
      }
      this.setData({ messages: [{ role: 'bot', text: opening }] })
    } catch (e) {
      this.setData({ messages: [{ role: 'bot', text: '嘿，怎么说，不知道吃啥啦？大宝给你提提建议？' }] })
    }
  },
  onInput(e) {
    this.setData({ input: e.detail.value })
  },
  async send() {
    const text = this.data.input.trim()
    if (!text) return
    const next = this.data.messages.concat([{ role: 'user', text }])
    this.setData({ messages: next, input: '' })
    const ctx = {
      family: storage.getFamily(),
      familyPortrait: storage.getFamilyPortrait(),
      roles: storage.getRoles()
    }
    const res = await api.postAgentMessage(text, ctx)
    const reply = res.reply || '好的'
    const msgs = this.data.messages.concat([{ role: 'bot', text: reply }])
    if (res.meta && res.meta.timedOut) {
      wx.showToast({ title: '网络偏慢，已用本地推荐', icon: 'none' })
    } else if (res.meta && res.meta.source === 'local' && res.meta.reason === 'cloud_error') {
      wx.showToast({ title: '云端不可用，已用本地推荐', icon: 'none' })
    }
    this.setData({ messages: msgs, recipeLink: res.recipeLink || '' })
  },
  changeCook(e) {
    const idx = Number(e.detail.value)
    this.setData({ cookIndex: idx })
  },
  confirmPlan() {
    if (!this.data.recipeLink) return
    const cookName = this.data.cookCandidates[this.data.cookIndex] || '我来做'
    storage.setTodayPlan({
      reply: (this.data.messages[this.data.messages.length - 1] || {}).text || '',
      link: this.data.recipeLink,
      cook: cookName
    })
    wx.showToast({ title: '已确定今日菜单', icon: 'success' })
  },
  viewRecipe() {
    const url = encodeURIComponent(this.data.recipeLink)
    if (!url) return
    wx.navigateTo({
      url: `/pages/recipe/recipe?url=${url}`
    })
  }
})
