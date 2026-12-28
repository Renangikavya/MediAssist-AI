import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectReportMime,
  IMAGE_MIME_TYPES,
  MAX_PROFILE_PHOTO_SIZE,
  MAX_REPORT_FILE_SIZE,
  REPORT_MIME_TYPES,
} from '../src/services/privateFiles.js';

test('report uploads recognize only supported image signatures and PDF headers', () => {
  assert.equal(detectReportMime(Buffer.from('%PDF-1.7\n')), 'application/pdf');
  assert.equal(detectReportMime(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'image/png');
  assert.equal(detectReportMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(detectReportMime(Buffer.from('<html>fake pdf</html>')), null);
  assert.deepEqual([...REPORT_MIME_TYPES].sort(), ['application/pdf', 'image/jpeg', 'image/png']);
});

test('profile photo upload types and upload size bounds are explicit', () => {
  assert.deepEqual([...IMAGE_MIME_TYPES].sort(), ['image/jpeg', 'image/png', 'image/webp']);
  assert.equal(MAX_REPORT_FILE_SIZE, 10 * 1024 * 1024);
  assert.equal(MAX_PROFILE_PHOTO_SIZE, 5 * 1024 * 1024);
});