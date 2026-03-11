const app = getApp()

Page({
  data: {
    exercise: null,
    loading: true
  },

  onLoad(options) {
    const { id } = options;
    if (id) {
      this.fetchExerciseDetail(id);
    }
  },

  async fetchExerciseDetail(id) {
    const { supabaseUrl, supabaseKey } = app.globalData;

    wx.request({
      url: `${supabaseUrl}/rest/v1/exercises?id=eq.${id}&select=*,muscles(name)`,
      header: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      },
      success: (res) => {
        if (res.data && res.data.length > 0) {
          this.setData({ exercise: res.data[0], loading: false });
          wx.setNavigationBarTitle({ title: res.data[0].name });
        } else {
          wx.showToast({ title: '动作不存在', icon: 'none' });
          setTimeout(() => wx.navigateBack(), 1500);
        }
      },
      fail: (err) => {
        console.error(err);
        this.setData({ loading: false });
      }
    });
  }
})
