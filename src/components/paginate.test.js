import { describe, expect, it } from 'vitest';
import { paginate } from './paginate.js';

const list = Array.from({ length: 14 }, (_, i) => ({
  _id: `e${i + 1}`,
  tag: i % 2 === 0 ? 'recoil' : 'handcam',
}));

describe('paginate', () => {
  it('slices the requested page and counts total pages', () => {
    const r = paginate(list, { filterTag: '', page: 3, pageSize: 6 });
    expect(r.totalPages).toBe(3);
    expect(r.page).toBe(3);
    expect(r.items.map((e) => e._id)).toEqual(['e13', 'e14']);
  });

  it('filters by tag before slicing', () => {
    const r = paginate(list, { filterTag: 'handcam', page: 1, pageSize: 6 });
    expect(r.items.every((e) => e.tag === 'handcam')).toBe(true);
    expect(r.totalPages).toBe(2);
  });

  it('keeps at least one page for an empty result', () => {
    const r = paginate([], { filterTag: '', page: 1, pageSize: 6 });
    expect(r).toEqual({ items: [], totalPages: 1, page: 1 });
  });

  it('clamps an out-of-range page', () => {
    expect(paginate(list, { filterTag: '', page: 9, pageSize: 6 }).page)
      .toBe(3);
    expect(paginate(list, { filterTag: '', page: 0, pageSize: 6 }).page)
      .toBe(1);
  });

  it('does not mutate the input list', () => {
    const copy = [...list];
    paginate(list, { filterTag: 'recoil', page: 2, pageSize: 3 });
    expect(list).toEqual(copy);
  });
});
