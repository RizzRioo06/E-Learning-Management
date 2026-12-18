export function normalizeCategoryName(value = '') {
  return String(value).trim().replace(/\s+/g, ' ');
}
export function findCategoryByName(categories, name) {
  const normalized = normalizeCategoryName(name).toLocaleLowerCase();
  return categories.find(category => normalizeCategoryName(category.name).toLocaleLowerCase() === normalized);
}
