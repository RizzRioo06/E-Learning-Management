export const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;
export function thumbnailError(file) {
  if (!file) return '';
  if (!file.type.startsWith('image/')) return 'Choose an image file.';
  if (file.size > MAX_THUMBNAIL_BYTES) return 'Choose an image smaller than 2 MB.';
  return '';
}
export function formatFileSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
