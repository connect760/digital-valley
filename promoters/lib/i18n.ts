// UI strings. Kinyarwanda translations are a first draft and must be reviewed by a native speaker before launch.
const en = {
  dashboard: 'Home', assistant: 'AI-CSO', leads: 'Leads', tasks: 'Tasks', learning: 'Learn', campaigns: 'Campaigns', progress: 'Progress', team: 'Team', profile: 'Profile',
  myMission: 'My monthly mission', verifiedOf: 'verified enrolments', nextStep: 'Your next step', askCso: 'Ask your AI Chief Sales Officer',
  followUps: 'Follow-ups due', openTasks: 'Open tasks', training: 'Training', logout: 'Sign out', demo: 'Demonstration data, not real results',
  learningMission: 'My learning mission', modulesDone: 'modules completed', juniorNote: 'As a Junior Digital Trainee, your focus is learning and supervised activities, not sales targets.',
};
const rw: typeof en = {
  dashboard: 'Ahabanza', assistant: 'AI-CSO', leads: 'Ababyeyi', tasks: 'Imirimo', learning: 'Kwiga', campaigns: 'Ubukangurambaga', progress: 'Iterambere', team: 'Itsinda', profile: 'Umwirondoro',
  myMission: 'Intego yanjye y\'ukwezi', verifiedOf: 'abanyeshuri banditswe byemejwe', nextStep: 'Igikurikira', askCso: 'Baza AI Chief Sales Officer wawe',
  followUps: 'Abo ugomba gukurikirana', openTasks: 'Imirimo isigaye', training: 'Amahugurwa', logout: 'Sohoka', demo: 'Amakuru y\'igerageza, si ibisubizo nyakuri',
  learningMission: 'Intego yanjye yo kwiga', modulesDone: 'amasomo yarangiye', juniorNote: 'Nk\'umunyeshuri ukiri muto (Junior Digital Trainee), intego yawe ni ukwiga no gukora ibikorwa bigenzurwa, si ukugurisha.',
};
const fr: typeof en = {
  dashboard: 'Accueil', assistant: 'AI-CSO', leads: 'Parents', tasks: 'Tâches', learning: 'Apprendre', campaigns: 'Campagnes', progress: 'Progrès', team: 'Équipe', profile: 'Profil',
  myMission: 'Ma mission du mois', verifiedOf: 'inscriptions vérifiées', nextStep: 'Votre prochaine étape', askCso: 'Demandez à votre AI Chief Sales Officer',
  followUps: 'Relances à faire', openTasks: 'Tâches ouvertes', training: 'Formation', logout: 'Se déconnecter', demo: 'Données de démonstration, pas de vrais résultats',
  learningMission: "Ma mission d'apprentissage", modulesDone: 'modules terminés', juniorNote: "En tant que Junior Digital Trainee, votre priorité est d'apprendre et de mener des activités encadrées, pas les objectifs de vente.",
};
export type Locale = 'en' | 'rw' | 'fr';
export const LOCALES: Locale[] = ['en', 'rw', 'fr'];
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', rw: 'Kinyarwanda', fr: 'Français' };
export const dict = { en, rw, fr };
export const t = (locale: Locale) => dict[locale] ?? en;
export const STAGES: Record<string, string> = {
  prospect: 'Prospect', new_enquiry: 'New enquiry', contacted: 'Contacted', interested: 'Interested', qualified: 'Qualified',
  application_started: 'Application started', documents_verified: 'Documents verified', enrolled: 'Enrolled', follow_up_required: 'Follow-up required', not_interested: 'Not interested',
};
