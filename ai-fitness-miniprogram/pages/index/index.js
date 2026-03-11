const app = getApp()

Page({
  data: {
    goals: [
      { id: 'peach_butt', name: '蜜桃臀', icon: '🍑', muscles: ['glutes', 'hamstrings'] },
      { id: 'broad_shoulders', name: '直角肩', icon: '🏆', muscles: ['shoulders_front', 'shoulders_rear'] },
      { id: 'six_pack', name: '马甲线', icon: '💪', muscles: ['abs', 'obliques'] },
      { id: 'chest_pump', name: '大胸肌', icon: '🏋️', muscles: ['chest', 'triceps'] },
      { id: 'strong_legs', name: '麒麟臂', icon: '⚡', muscles: ['biceps', 'triceps'] }
    ],
    selectedGoal: null,
    // Simplified muscle list for grid view (Map is hard to replicate perfectly without SVG component support)
    muscles: [
      { id: 'chest', name: '胸大肌' },
      { id: 'back', name: '背阔肌' }, // lats -> back for simplicity in grid
      { id: 'shoulders', name: '三角肌' },
      { id: 'arms', name: '手臂' },
      { id: 'abs', name: '腹肌' },
      { id: 'legs', name: '腿部' },
      { id: 'glutes', name: '臀部' }
    ]
  },

  onLoad() {
    // Fetch muscles from Supabase? Or just use static list mapped to DB names
  },

  selectGoal(e) {
    const goalId = e.currentTarget.dataset.id;
    const goal = this.data.goals.find(g => g.id === goalId);
    this.setData({ selectedGoal: goal });
    // Navigate to exercise list with goal context
    wx.navigateTo({
      url: `/pages/exercise/list?goalId=${goalId}&title=${goal.name}`
    });
  },

  selectMuscle(e) {
    const muscleId = e.currentTarget.dataset.id;
    const muscleName = e.currentTarget.dataset.name;
    wx.navigateTo({
      url: `/pages/exercise/list?muscleId=${muscleId}&title=${muscleName}`
    });
  }
})
