const KEY_GROUPS = 'groups'
const KEY_CURRENT_GROUP = 'current_group_id'
const KEY_USER = 'user_profile'
const KEY_TODAY_PLAN = 'today_plan'
function getGroups() {
  return wx.getStorageSync(KEY_GROUPS) || []
}
function setGroups(list) {
  wx.setStorageSync(KEY_GROUPS, list || [])
}
function getCurrentGroupId() {
  return wx.getStorageSync(KEY_CURRENT_GROUP) || ''
}
function setCurrentGroupId(id) {
  wx.setStorageSync(KEY_CURRENT_GROUP, id || '')
}
function getCurrentGroup() {
  const id = getCurrentGroupId()
  const groups = getGroups()
  return groups.find(g => g.id === id) || null
}
function getFamily() {
  const g = getCurrentGroup()
  return (g && g.members) || []
}
function setFamily(list) {
  const id = getCurrentGroupId()
  if (!id) return
  const groups = getGroups()
  const idx = groups.findIndex(g => g.id === id)
  if (idx > -1) {
    groups[idx].members = list || []
    setGroups(groups)
  }
}
function getUser() {
  return wx.getStorageSync(KEY_USER) || null
}
function setUser(user) {
  wx.setStorageSync(KEY_USER, user || null)
}
function getFamilyPortrait() {
  const g = getCurrentGroup()
  return (g && g.portrait) || {
    hasPot: true,
    stove: 'gas',
    utensils: ['knife', 'pan']
  }
}
function setFamilyPortrait(p) {
  const id = getCurrentGroupId()
  if (!id) return
  const groups = getGroups()
  const idx = groups.findIndex(g => g.id === id)
  if (idx > -1) {
    groups[idx].portrait = p || {}
    setGroups(groups)
  }
}
function getRoles() {
  const g = getCurrentGroup()
  return (g && g.roles) || []
}
function setRoles(list) {
  const id = getCurrentGroupId()
  if (!id) return
  const groups = getGroups()
  const idx = groups.findIndex(g => g.id === id)
  if (idx > -1) {
    groups[idx].roles = list || []
    setGroups(groups)
  }
}
function getTodayPlan() {
  return wx.getStorageSync(KEY_TODAY_PLAN) || null
}
function setTodayPlan(plan) {
  wx.setStorageSync(KEY_TODAY_PLAN, plan || null)
}
module.exports = {
  getGroups,
  setGroups,
  getCurrentGroupId,
  setCurrentGroupId,
  getCurrentGroup,
  getFamily,
  setFamily,
  getUser,
  setUser,
  getFamilyPortrait,
  setFamilyPortrait,
  getRoles,
  setRoles,
  getTodayPlan,
  setTodayPlan
}
