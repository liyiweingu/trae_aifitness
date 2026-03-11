const { recommend } = require('./recommend')
const { buildSystemPrompt } = require('./prompt')
function postAgentMessage(text, context, opts) {
  const ctx = context || {}
  const options = opts || {}
  if (wx.cloud && wx.cloud.callFunction) {
    const timeoutMs = 8000
    const cloudCall = buildSystemPrompt().then(system => {
      return wx.cloud.callFunction({
        name: 'agentRecommend',
        data: { text, system, model: 'qwen-turbo', mode: options.mode || 'chat' }
      })
    })
    const timeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('timeout')), timeoutMs)
    })
    return Promise.race([cloudCall, timeout]).then(res => {
      const data = (res && res.result) || {}
      if (data.ok && (data.reply || (data.json && data.json.reply))) {
        const reply = data.reply || (data.json && data.json.reply) || ''
        const link = (data.json && data.json.recipeLink) || ''
        return {
          reply,
          recipeLink: link || '',
          meta: { source: 'cloud', timedOut: false }
        }
      }
      const r = recommend(ctx)
      return { ...r, meta: { source: 'local', timedOut: false, reason: 'cloud_error' } }
    }).catch(err => {
      const isTimeout = (err && err.message) === 'timeout'
      const r = recommend(ctx)
      return { ...r, meta: { source: 'local', timedOut: isTimeout, reason: isTimeout ? 'timeout' : 'network_error' } }
    })
  }
  return Promise.resolve(recommend(ctx))
}
module.exports = {
  postAgentMessage
}
