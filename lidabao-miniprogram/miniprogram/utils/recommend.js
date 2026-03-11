const recipes = require('../data/recipes')
function fitByUtensils(recipe, portrait) {
  const has = portrait.utensils || []
  return (recipe.utensils || []).every(u => has.indexOf(u) > -1)
}
function fitByStove(recipe, portrait) {
  const stove = portrait.stove
  return (recipe.stove || []).indexOf(stove) > -1
}
function avoidTaboo(recipe, roles) {
  const taboos = roles.map(r => (r.taboo || '').split(/[，,、\s]/).filter(Boolean)).flat()
  const ing = recipe.ingredients || []
  return !ing.some(i => taboos.includes(i))
}
function fitSpice(recipe, roles) {
  const levels = ['不吃辣', '微辣', '中辣', '重辣']
  const want = Math.min(...roles.map(r => Math.max(0, levels.indexOf(r.spiceLevel || '不吃辣'))))
  const dish = Math.max(0, levels.indexOf(recipe.spice || '不吃辣'))
  return dish <= Math.max(0, want)
}
function scoreByRegion(recipe, roles) {
  const regionsPref = roles.map(r => r.origin || '').filter(Boolean)
  const rgns = recipe.regions || []
  return rgns.some(r => regionsPref.some(p => r.indexOf(p) > -1)) ? 1 : 0
}
function recommend(context) {
  const portrait = context.familyPortrait || { stove: 'gas', utensils: [] }
  const roles = context.roles || []
  const filtered = recipes.filter(r =>
    fitByUtensils(r, portrait) &&
    fitByStove(r, portrait) &&
    avoidTaboo(r, roles) &&
    fitSpice(r, roles)
  )
  const scored = filtered.map(r => ({ r, s: scoreByRegion(r, roles) }))
  scored.sort((a, b) => b.s - a.s)
  const pick = (scored[0] || { r: recipes[0] }).r
  return {
    reply: `今天推荐：${pick.name}`,
    recipeLink: pick.link
  }
}
module.exports = {
  recommend
}
