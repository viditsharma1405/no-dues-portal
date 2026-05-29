export const STATUS_LABELS = {
  pending: 'Pending',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  resubmit: 'Resubmit Required',
};

export const STATUS_BADGE_CLASS = {
  pending: 'badge-pending',
  under_review: 'badge-review',
  approved: 'badge-approved',
  rejected: 'badge-rejected',
  resubmit: 'badge-resubmit',
};

export const ROLE_LABELS = {
  student:           'Student',
  admin:             'Admin',
  // Level 1 — Independent
  medical:           'Medical Officer',
  sports_officer:    'Sports Officer',
  administration:    'Administration',
  placement:         'Placement Cell / TPC',
  lucs:              'LUCS',
  library_staff:     'Library Staff',
  hostel:            'Hostel Warden',
  hod:               'Head of Department',
  // Level 2 — First-tier dependencies
  library_librarian: 'Library Librarian',
  nad_cell:          'NAD Cell',
  store:             'Store',
  // Level 3 — Final clearance
  accounts:          'Accounts / Finance',
};

export const ROLES = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

export const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getDashboardPath = (role) => {
  if (role === 'student') return '/student';
  if (role === 'admin') return '/admin';
  return '/department';
};
