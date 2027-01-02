export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num);
}

export function formatDate(dateInput, opts = {}) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', ...opts });
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function currentMonthKey() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function maskAadhaar(num) {
  const digits = String(num || '').replace(/\D/g, '');
  if (digits.length !== 12) return digits || '—';
  return `XXXX-XXXX-${digits.slice(8)}`;
}

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const DOBOK_SIZES = ['100', '110', '120', '130', '140', '150', '160', '170', '180', '190', '200'];

export function roleDashboardPath(role) {
  switch (role) {
    case 'admin': return '/admin';
    case 'instructor': return '/instructor';
    case 'student': return '/student';
    case 'parent': return '/parent';
    default: return '/login';
  }
}

export const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const PRACTICE_CATEGORIES = [
  'Basic techniques',
  'Punching techniques',
  'Kicking techniques',
  'Blocking techniques',
  'Stances',
  'Forms / Poomsae',
  'Sparring',
  'Flexibility',
  'Balance',
  'Strength and conditioning',
  'Discipline and performance',
];

export const PERFORMANCE_LEVELS = [
  { level: 'Beginner', score: 1 },
  { level: 'Developing', score: 2 },
  { level: 'Intermediate', score: 3 },
  { level: 'Advanced', score: 4 },
  { level: 'Proficient', score: 5 },
];

export const STATUS_COLORS = {
  active: 'bg-emerald-100 text-emerald-800',
  inactive: 'bg-neutral-200 text-neutral-700',
  blocked: 'bg-red-100 text-red-800',
  suspended: 'bg-red-100 text-red-800',
  graduated: 'bg-amber-100 text-amber-800',
  present: 'bg-emerald-100 text-emerald-800',
  absent: 'bg-red-100 text-red-800',
  late: 'bg-amber-100 text-amber-800',
  leave: 'bg-blue-100 text-blue-800',
  paid: 'bg-emerald-100 text-emerald-800',
  confirmed: 'bg-emerald-100 text-emerald-800',
  partial: 'bg-amber-100 text-amber-800',
  pending: 'bg-neutral-100 text-neutral-700',
  overdue: 'bg-red-100 text-red-800',
  unpaid: 'bg-red-100 text-red-800',
  waived: 'bg-blue-100 text-blue-800',
  passed: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-red-100 text-red-800',
  scheduled: 'bg-blue-100 text-blue-800',
  completed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-neutral-200 text-neutral-600',
  sent: 'bg-emerald-100 text-emerald-800',
  queued: 'bg-amber-100 text-amber-800',
  not_configured: 'bg-neutral-200 text-neutral-700',
  upcoming: 'bg-blue-100 text-blue-800',
  ongoing: 'bg-amber-100 text-amber-800',
};

export const AGE_CATEGORIES = ['Kiddies', 'Subjunior', 'Cadet', 'Junior', 'Senior'];

export function getAgeCategory(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  const dayDiff = now.getDate() - dob.getDate();
  const hasPassedBirthday = monthDiff > 0 || (monthDiff === 0 && dayDiff >= 0);
  if (!hasPassedBirthday) age -= 1;
  // Exact fractional flag for "7+", "12+", "14+", "17+" (any day past exact birthday)
  const isJustPastBirthday = monthDiff > 0 || (monthDiff === 0 && dayDiff > 0);
  const exactAge = age + (isJustPastBirthday ? 0.01 : 0);

  if (age < 5) return { label: 'Below 5', age, color: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300' };
  if (exactAge <= 7) return { label: 'Kiddies', age, color: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300' };
  if (exactAge <= 12) return { label: 'Subjunior', age, color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300' };
  if (exactAge <= 14) return { label: 'Cadet', age, color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' };
  if (exactAge <= 17) return { label: 'Junior', age, color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' };
  return { label: 'Senior', age, color: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' };
}
