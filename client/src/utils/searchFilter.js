export function matchesQuery(text, query) {
  if (!query.trim()) return true;
  return String(text ?? '').toLowerCase().includes(query.trim().toLowerCase());
}

export function filterByQuery(items, query, getSearchableText) {
  if (!query.trim()) return items;
  return items.filter((item) => matchesQuery(getSearchableText(item), query));
}
