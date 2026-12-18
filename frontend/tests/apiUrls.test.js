import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveApiBaseUrl, courseFileUrl } from '../src/api/urls.js'

test('production requires an explicitly configured backend', () => {
  for (const value of [undefined, '', '  ']) assert.throws(() => resolveApiBaseUrl(value), /VITE_API_BASE_URL/)
})
test('development retains the local backend default', () => {
  assert.equal(resolveApiBaseUrl(undefined, true), 'http://localhost:8080/api')
})
test('public URLs are trimmed and normalized', () => {
  assert.equal(resolveApiBaseUrl(' https://demo-api.up.railway.app/api/// '), 'https://demo-api.up.railway.app/api')
})
test('invalid API configuration is rejected before deployment', () => {
  for (const value of ['/api', 'ftp://host/api', 'https://host', 'https://user:pass@host/api', 'https://host/api?q=1', 'https://host/api#token']) {
    assert.throws(() => resolveApiBaseUrl(value), /VITE_API_BASE_URL/)
  }
})
test('media uses the configured backend and encodes filenames', () => {
  assert.equal(courseFileUrl('https://demo-api.up.railway.app/api/', 'reading/lesson one.pdf'),
    'https://demo-api.up.railway.app/api/course-contents/files/reading/lesson%20one.pdf')
  assert.equal(courseFileUrl('http://localhost:8082/api', 'video/demo.mp4'),
    'http://localhost:8082/api/course-contents/files/video/demo.mp4')
})
test('invalid media paths cannot become navigations outside the file endpoint', () => {
  for (const value of [null, 'file.pdf', '/reading/file.pdf', 'reading/../file.pdf', 'reading\\file.pdf', 'reading//file.pdf']) {
    assert.throws(() => courseFileUrl('https://demo-api.up.railway.app/api', value))
  }
})
