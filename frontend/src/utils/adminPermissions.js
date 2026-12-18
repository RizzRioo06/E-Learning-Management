export const ADMIN_ACCESS_LEVELS = [
  { value: 'ALL', label: 'Full administrator', description: 'Manage all accounts, courses, enrollments, and administrator access.' },
  { value: 'CONTENT_MANAGER', label: 'Content manager', description: 'Manage courses, categories, modules, lessons, and quizzes. View other records.' },
  { value: 'USER_MANAGER', label: 'User manager', description: 'Manage students, instructors, and enrollments. View course records.' },
  { value: 'READ_ONLY', label: 'Read-only', description: 'View the overview and records. Cannot create, edit, delete, or manage administrators.' },
];
export function normalizeAdminPermission(value) {
  if (!value?.trim()) return 'ALL';
  const normalized = value.trim().toUpperCase();
  return ADMIN_ACCESS_LEVELS.some(option => option.value === normalized) ? normalized : 'READ_ONLY';
}
export function adminCapabilities(value) {
  const permission = normalizeAdminPermission(value);
  return { permission, manageAdmins: permission === 'ALL', manageContent: ['ALL', 'CONTENT_MANAGER'].includes(permission), manageUsers: ['ALL', 'USER_MANAGER'].includes(permission) };
}
