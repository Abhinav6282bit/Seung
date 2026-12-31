export const ROLES = Object.freeze({ ADMIN: 'admin', INSTRUCTOR: 'instructor', STUDENT: 'student', PARENT: 'parent' });

export const DEFAULT_BELT_LEVELS = [
  { name: 'White Belt', order: 1, colour: '#F8FAFC', stripe: null, requirements: 'Initial entry level. Learn basic courtesy, stance, and fundamental blocks.' },
  { name: 'White-1 Belt', order: 2, colour: '#F8FAFC', stripe: '#FACC15', requirements: 'Basic stances, front kick, middle punch, and academy etiquette.' },
  { name: 'Yellow Belt', order: 3, colour: '#FACC15', stripe: null, requirements: 'Basic forms, low/high blocks, straight punches, and balance control.' },
  { name: 'Yellow-1 Belt', order: 4, colour: '#FACC15', stripe: '#16A34A', requirements: 'Refined yellow belt techniques, roundhouse kick fundamentals, and combinations.' },
  { name: 'Green Belt', order: 5, colour: '#16A34A', stripe: null, requirements: 'Intermediate kicks, blocking sequences, and foundational sparring posture.' },
  { name: 'Green-1 Belt', order: 6, colour: '#16A34A', stripe: '#2563EB', requirements: 'Side kick control, intermediate poomsae, and controlled step sparring.' },
  { name: 'Blue Belt', order: 7, colour: '#2563EB', stripe: null, requirements: 'Advanced kicking combinations, agility, stamina, and tactical sparring.' },
  { name: 'Blue-1 Belt', order: 8, colour: '#2563EB', stripe: '#DC2626', requirements: 'Back kick fundamentals, poomsae precision, and intermediate conditioning.' },
  { name: 'Red Belt', order: 9, colour: '#DC2626', stripe: null, requirements: 'High-level discipline, self-control, sparring strategy, and leadership basics.' },
  { name: 'Red-1 Belt', order: 10, colour: '#DC2626', stripe: '#101010', requirements: 'Pre-black belt readiness: forms mastery, sparring control, and teaching assistance.' },
  { name: 'Black Belt', order: 11, colour: '#101010', stripe: null, requirements: 'Configured by academy examiner according to examination criteria.' },
];

export const PRACTICE_CATEGORIES = [
  'Basic techniques', 'Punching techniques', 'Kicking techniques', 'Blocking techniques',
  'Stances', 'Forms / Poomsae', 'Sparring', 'Flexibility', 'Balance',
  'Strength and conditioning', 'Discipline and performance',
];

export const PERFORMANCE_LEVELS = [
  { level: 'Beginner', score: 1 }, { level: 'Developing', score: 2 },
  { level: 'Intermediate', score: 3 }, { level: 'Advanced', score: 4 }, { level: 'Proficient', score: 5 },
];

export const DEFAULT_REMINDER_TEMPLATES = {
  upcoming: 'Dear Parent,\n\nThis is a friendly reminder from SEUNG Taekwondo Academy regarding the upcoming monthly training fee.\n\nStudent Name: [Student Name]\nFee Month: [Month]\nAmount Due: ₹[Amount]\nDue Date: [Date]\n\nKindly complete the payment at your convenience.\n\nThank you,\nSEUNG Taekwondo Academy.',
  due: 'Dear Parent,\n\nThis is a reminder from SEUNG Taekwondo Academy that the monthly training fee is due today.\n\nStudent Name: [Student Name]\nFee Month: [Month]\nAmount Due: ₹[Amount]\nDue Date: [Date]\n\nKindly complete the payment at your convenience.\n\nThank you,\nSEUNG Taekwondo Academy.',
  overdue: 'Dear Parent,\n\nThis is a gentle overdue fee reminder from SEUNG Taekwondo Academy.\n\nStudent Name: [Student Name]\nFee Month: [Month]\nAmount Due: ₹[Amount]\nDue Date: [Date]\n\nKindly settle the pending fee or contact the academy office for assistance.\n\nThank you,\nSEUNG Taekwondo Academy.',
  confirmation: "Dear Parent,\n\nWe have confirmed receipt of ₹[Amount] toward [Student Name]'s monthly training fee for [Month].\n\nReceipt No: [Receipt No]\n\nThank you,\nSEUNG Taekwondo Academy.",
};

export const DEFAULT_PROGRAMS = [
  { slug: 'beginner', title: 'Beginner Taekwondo', description: 'Foundational stances, basic blocks, punches, kicks, and martial arts etiquette.', ageGroup: 'All ages', active: true },
  { slug: 'intermediate', title: 'Intermediate Taekwondo', description: 'Combination techniques, intermediate forms (Poomsae), balance, and controlled sparring.', ageGroup: 'Active students', active: true },
  { slug: 'advanced', title: 'Advanced Taekwondo', description: 'High-precision techniques, advanced Poomsae, stamina conditioning, and leadership.', ageGroup: 'Senior belts', active: true },
  { slug: 'kids', title: 'Kids Training', description: 'Structured age-appropriate martial arts focusing on discipline, coordination, and confidence.', ageGroup: 'Children', active: true },
  { slug: 'competition', title: 'Competition Training', description: 'Focused athletic preparation, sparring tactics, and event readiness for participants.', ageGroup: 'Selected students', active: true },
  { slug: 'fitness', title: 'Fitness & Self-Defence', description: 'Practical movement drills, flexibility, strength conditioning, and situational awareness.', ageGroup: 'Youth & Adults', active: true },
];
