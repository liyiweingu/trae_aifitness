const axios = require('axios')
exports.main = async (event, context) => {
  const key = process.env.DASHSCOPE_API_KEY || process.env.ALI_API_KEY || ''
  if (event && event.health === true) {
    return { ok: true, ping: true }
  }
  if (!key) {
    return {
      ok: false,
      error: 'missing_api_key'
    }
  }
  const text = (event && event.text) || ''
  const system = (event && event.system) || '你是一个美食推荐与教程助手'
  const model = (event && event.model) || 'qwen-turbo'
  const endpointCompat = 'https://dashscope.aliyuncs.com/compatible/v1/chat/completions'
  const endpointNative = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation'
  const mode = (event && event.mode) || 'chat'
  const userText = mode === 'opening' ? '请生成符合系统提示的开场白，用上述JSON格式返回。' : text
  try {
    const resp = await axios.post(endpointCompat, {
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userText }
      ]
    }, {
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    })
    const choice = ((resp.data || {}).choices || [])[0] || {}
    const content = ((choice.message || {}).content) || ''
    try {
      const json = JSON.parse(content)
      return { ok: true, json }
    } catch (e) {
      return { ok: true, reply: content }
    }
  } catch (e) {
    const status1 = (e && e.response && e.response.status) || 0
    const data1 = (e && e.response && e.response.data) || null
    const code1 = e && e.code
    const message1 = e && e.message
    try {
      const resp2 = await axios.post(endpointNative, {
        model,
        input: { messages: [
          { role: 'system', content: system },
          { role: 'user', content: userText }
        ]},
        parameters: { result_format: 'json', temperature: 0.3, top_p: 0.9 }
      }, {
        headers: {
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      })
      const d = resp2.data || {}
      let content = ''
      if (d && d.output && d.output.choices && d.output.choices[0] && d.output.choices[0].message) {
        content = d.output.choices[0].message.content || ''
      } else if (typeof d.output_text === 'string') {
        content = d.output_text
      }
      try {
        const json = JSON.parse(content)
        return { ok: true, json, meta: { endpoint: 'native' } }
      } catch (_) {
        return { ok: true, reply: content, meta: { endpoint: 'native' } }
      }
    } catch (e2) {
      const status2 = (e2 && e2.response && e2.response.status) || 0
      const data2 = (e2 && e2.response && e2.response.data) || null
      const code2 = e2 && e2.code
      const message2 = e2 && e2.message
      return { ok: false, error: 'request_failed', status: status2 || status1, data: data2 || data1, code: code2 || code1, message: message2 || message1 }
    }
  }
}
