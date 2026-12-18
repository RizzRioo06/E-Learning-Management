export function paginate(items = [], requestedPage = 1, requestedSize = 10) {
  const pageSize = Math.max(1, Math.floor(Number(requestedSize) || 10));
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pageCount, Math.max(1, Math.floor(Number(requestedPage) || 1)));
  const offset = (page - 1) * pageSize;
  return { items: items.slice(offset, offset + pageSize), page, pageSize, pageCount, total, start: total ? offset + 1 : 0, end: Math.min(offset + pageSize, total) };
}
export function pageNumbers(page, count) {
  const values = [...new Set([1, page - 1, page, page + 1, count])].filter(value => value > 0 && value <= count).sort((a, b) => a - b);
  return values.flatMap((value, index) => index && value > values[index - 1] + 1 ? ['gap-' + value, value] : [value]);
}
