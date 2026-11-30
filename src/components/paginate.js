// Pure derivation used during render: filter -> clamp page -> slice.
export function paginate(list, { filterTag, page, pageSize }) {
  const filtered = filterTag ? list.filter((e) => e.tag === filterTag) : list;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    totalPages,
    page: safePage,
  };
}
