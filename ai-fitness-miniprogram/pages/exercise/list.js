const app = getApp()

Page({
  data: {
    title: '训练动作',
    exercises: [],
    loading: true
  },

  onLoad(options) {
    const { muscleId, goalId, title } = options;
    this.setData({ title: title || '训练动作' });
    wx.setNavigationBarTitle({ title: title || '训练动作' });

    if (muscleId) {
      this.fetchExercisesByMuscle(muscleId);
    } else if (goalId) {
      this.fetchExercisesByGoal(goalId);
    }
  },

  async fetchExercisesByMuscle(muscleId) {
    // Map muscleId (e.g., 'chest') to Chinese name
    const map = {
      'chest': '胸大肌',
      'back': '背阔肌',
      'shoulders': '三角肌', // Generic, might need specific
      'arms': '肱二头肌', // Just an example
      'abs': '腹直肌',
      'legs': '股四头肌',
      'glutes': '臀大肌'
    };
    const muscleName = map[muscleId] || '胸大肌'; // Default fallback

    const { supabaseUrl, supabaseKey } = app.globalData;

    wx.request({
      url: `${supabaseUrl}/rest/v1/exercises?select=*,muscles!inner(name)&muscles.name=eq.${encodeURIComponent(muscleName)}`,
      header: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      },
      success: (res) => {
        this.setData({ exercises: res.data || [], loading: false });
      },
      fail: (err) => {
        console.error(err);
        this.setData({ loading: false });
      }
    });
  },

  async fetchExercisesByGoal(goalId) {
    // Hardcoded goal mapping
    const goalMap = {
      'peach_butt': ['臀大肌', '腘绳肌'],
      'broad_shoulders': ['三角肌前束', '三角肌中束', '三角肌后束'],
      'six_pack': ['腹直肌', '腹外斜肌'],
      'chest_pump': ['胸大肌', '肱三头肌'],
      'strong_legs': ['股四头肌', '腘绳肌']
    };
    
    const muscles = goalMap[goalId] || ['胸大肌'];
    // Construct OR query for muscle names
    const orQuery = muscles.map(m => `muscles.name.eq.${encodeURIComponent(m)}`).join(',');

    const { supabaseUrl, supabaseKey } = app.globalData;

    // Supabase complex filter with join is tricky in simple REST URL.
    // Easier: Fetch exercises for each muscle separately or use a simpler approach.
    // Or: Query exercises where muscle_id in (select id from muscles where name in (...))
    // REST: exercises?select=*,muscles!inner(name)&or=(muscles.name.eq.A,muscles.name.eq.B)
    
    // Constructing the OR string correctly for Supabase PostgREST
    // It should be: muscles.name.in.(A,B)
    const inQuery = `(${muscles.map(m => `"${m}"`).join(',')})`; // "A","B"

    wx.request({
      url: `${supabaseUrl}/rest/v1/exercises?select=*,muscles!inner(name)&muscles.name=in.${encodeURIComponent(inQuery)}`,
      header: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      },
      success: (res) => {
        this.setData({ exercises: res.data || [], loading: false });
      },
      fail: (err) => {
        console.error(err);
        this.setData({ loading: false });
      }
    });
  },

  viewVideo(e) {
    const videoUrl = e.currentTarget.dataset.url;
    // For now, assume videoUrl might be missing or placeholder.
    // Navigate to detail page regardless.
    const exerciseId = e.currentTarget.dataset.id; // Need to add data-id to wxml
    if (exerciseId) {
       wx.navigateTo({
         url: `/pages/exercise/detail?id=${exerciseId}`
       });
    } else {
       wx.showToast({ title: '无法查看详情', icon: 'none' });
    }
  }
})
