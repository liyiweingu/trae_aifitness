const app = getApp()

Page({
  data: {
    messages: [
      {
        id: '1',
        role: 'assistant',
        content: '嗨！我是李大宝，你的专属AI健身教练。叫我大宝就行！\n\n不管是练不动了、没感觉、还是关节疼，随时告诉我，我会陪你一起调整。今天想练点什么？💪'
      }
    ],
    inputValue: '',
    isLoading: false,
    scrollTop: 0
  },

  onLoad() {
    this.scrollToBottom();
  },

  scrollToBottom() {
    this.setData({
      scrollTop: 99999
    });
  },

  handleInput(e) {
    this.setData({
      inputValue: e.detail.value
    });
  },

  async handleSend() {
    const content = this.data.inputValue.trim();
    if (!content) return;

    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content
    };

    this.setData({
      messages: [...this.data.messages, userMsg],
      inputValue: '',
      isLoading: true
    });
    // Wait for view update
    setTimeout(() => this.scrollToBottom(), 100);

    try {
      // 1. RAG Search
      const kbContext = await this.searchKnowledgeBase(content);
      
      // 2. Call Qwen API
      const reply = await this.callQwenAPI(content, kbContext);

      const aiMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: reply
      };

      this.setData({
        messages: [...this.data.messages, aiMsg],
        isLoading: false
      });
      setTimeout(() => this.scrollToBottom(), 100);

    } catch (err) {
      console.error(err);
      this.setData({
        messages: [...this.data.messages, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: '大宝有点累了，网络不太好，稍后再试吧。'
        }],
        isLoading: false
      });
      setTimeout(() => this.scrollToBottom(), 100);
    }
  },

  async searchKnowledgeBase(query) {
    const { supabaseUrl, supabaseKey } = app.globalData;

    // Try RPC first (exact/fuzzy match via database function)
    return new Promise((resolve) => {
      wx.request({
        url: `${supabaseUrl}/rest/v1/rpc/match_exercises`,
        method: 'POST',
        header: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json'
        },
        data: {
          query_text: query
        },
        success: (res) => {
          if (res.statusCode === 200 && res.data && res.data.length > 0) {
            const context = JSON.stringify(res.data.map(e => ({
              name: e.name,
              muscle: e.muscle_name,
              difficulty: e.difficulty,
              equipment: e.equipment_type,
              instructions: e.instructions,
              safety_tips: e.safety_tips
            })));
            resolve(context);
          } else {
            // Fallback to keyword search if RPC fails or returns empty
            this.keywordFallbackSearch(query).then(resolve);
          }
        },
        fail: () => {
          this.keywordFallbackSearch(query).then(resolve);
        }
      });
    });
  },

  async keywordFallbackSearch(query) {
      const keywords = ['胸', '背', '肩', '臂', '腿', '腹', '臀', '二头', '三头', '四头', '斜方', '腘绳', '小腿', '推举', '卧推', '划船', '硬拉', '深蹲', '弯举'];
      const matched = keywords.filter(k => query.includes(k));
      
      if (matched.length === 0) return '';
  
      const { supabaseUrl, supabaseKey } = app.globalData;
      const orQuery = matched.map(k => `name.ilike.%${k}%`).join(',');
      
      return new Promise((resolve) => {
        wx.request({
          url: `${supabaseUrl}/rest/v1/exercises?select=name,difficulty,equipment_type,instructions,safety_tips&or=(${orQuery})&limit=5`,
          header: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`
          },
          success: (res) => {
            if (res.statusCode === 200 && res.data.length > 0) {
              resolve(JSON.stringify(res.data));
            } else {
              resolve('');
            }
          },
          fail: () => resolve('')
        });
      });
  },

  async callQwenAPI(message, kbContext) {
    const apiKey = 'sk-ad915ab3ab0a4d3ba38f4f13ed111982'; 
    
    const systemPrompt = `你叫“李大宝”，AI健身教练。
    
    【知识库信息】
    ${kbContext}
    
    【强制要求】
    当回答与健身动作相关且有知识库信息时，必须在结尾加“(📚 来源：李大宝专业动作库)”。
    `;

    return new Promise((resolve, reject) => {
      wx.request({
        url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        method: 'POST',
        header: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        data: {
          model: 'qwen-plus',
          messages: [
            { role: 'system', content: systemPrompt },
            ...this.data.messages.map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: message }
          ]
        },
        success: (res) => {
          if (res.statusCode === 200 && res.data.choices) {
            resolve(res.data.choices[0].message.content);
          } else {
            reject(new Error('API Error'));
          }
        },
        fail: (err) => reject(err)
      });
    });
  }
})
