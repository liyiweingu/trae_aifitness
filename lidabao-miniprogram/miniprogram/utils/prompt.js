function loadPrompt() {
  return new Promise((resolve) => {
    try {
      const fs = wx.getFileSystemManager && wx.getFileSystemManager()
      if (fs && fs.readFile) {
        fs.readFile({
          filePath: 'miniprogram/agent/prompt.txt',
          encoding: 'utf-8',
          success: (res) => resolve(res.data),
          fail: () => {
            try {
              const fallback = require('../agent/prompt')
              resolve(fallback || '')
            } catch (e) {
              resolve('')
            }
          }
        })
        return
      }
    } catch (e) {}
    try {
      const fallback = require('../agent/prompt')
      resolve(fallback || '')
    } catch (e) {
      resolve('')
    }
  })
}
function buildSystemPrompt() {
  return loadPrompt().then((p) => {
    const spec = [
      '严格遵循上述角色与交互逻辑，任何情况下都不得偏离。',
      '当用户未提供偏好时，按“首轮保底（带主食）”直接给方案，再引导二选一。',
      '语言风格保持京味儿碎嘴，简洁干货，拒绝空话。',
      '输出格式：仅返回JSON字符串，不要多余解释。',
      '字段：',
      '- reply：简短推荐或回答（≤60字，需有人设口吻）',
      '- recipeLink：可选，教程链接，如无则为空字符串',
      '- steps：可选，字符串数组，每步一句',
      '示例：{"reply":"瞧好了！先整份西红柿鸡蛋拌面，十分钟救命。要换口味也行？","recipeLink":"","steps":["煮面","炒蛋","西红柿下锅","拌面出锅"]}'
    ].join('\n')
    const fewShot = [
      '开场示例：{"reply":"哎哟喂！先来份西红柿鸡蛋拌面，省事儿还好吃。要重口还是想吃肉？","recipeLink":"","steps":[]}',
      '用户偏好示例（不吃辣，要快）：{"reply":"行，清淡快手就拌面。要是想换路子，来份清汤挂面也行？","recipeLink":"","steps":["煮面","拌汤","出锅"]}'
    ].join('\n')
    return [p || '', spec, fewShot].join('\n\n')
  })
}
module.exports = {
  loadPrompt,
  buildSystemPrompt
}
