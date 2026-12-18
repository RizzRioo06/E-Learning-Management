import test from 'node:test';
import assert from 'node:assert/strict';
import { findCategoryByName, normalizeCategoryName } from '../src/utils/categories.js';
import { thumbnailError, MAX_THUMBNAIL_BYTES } from '../src/utils/courseFiles.js';

test('typed categories reuse names regardless of case or extra spaces', () => {
  const existing = { categoryId: 3, name: 'Web Development' };
  assert.equal(findCategoryByName([existing], ' web   DEVELOPMENT '), existing);
  assert.equal(findCategoryByName([existing], 'Data Science'), undefined);
  assert.equal(normalizeCategoryName('  Data   Science  '), 'Data Science');
});
test('thumbnail validation accepts the limit and rejects oversized or non-image files', () => {
  assert.equal(thumbnailError({ type: 'image/png', size: MAX_THUMBNAIL_BYTES }), '');
  assert.match(thumbnailError({ type: 'image/png', size: MAX_THUMBNAIL_BYTES + 1 }), /2 MB/);
  assert.match(thumbnailError({ type: 'application/pdf', size: 10 }), /image/);
});
