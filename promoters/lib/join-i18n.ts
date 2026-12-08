import type { Locale } from './i18n';
const en = {
  title: 'Join the programme', lead: 'Open to young women aged 16 to 20 in Rwanda. Learn digital skills, get coached by an AI Chief Sales Officer, and earn rewards for every student family you help register.',
  rewardsTitle: 'Your rewards', rewards: ['First verified student each month: a food basket worth 50,000 RWF', 'Every further verified student: 25,000 RWF cash, up to 250,000 RWF a month in total (basket included)', 'Free training, coaching and a team of five with a supervisor'],
  under18: 'Aged 16 or 17? You need consent from a parent/guardian or the community leader who refers you.',
  name: 'Full name', dob: 'Date of birth', phone: 'Phone number', email: 'Email (optional)', district: 'District', status: 'School or current activity', why: 'Why do you want to join?',
  consentType: 'Who gives consent?', guardian: 'Parent or guardian', leader: 'Community leader who referred me', cName: 'Their full name', cPhone: 'Their phone number', cOk: 'This person agrees that I join the programme.',
  data: 'I agree that GIP RWANDA LTD stores these details to review my application.', send: 'Send my application',
  ok: 'Thank you! Your application was received. The programme team will call you.',
  errAge: 'The programme is for ages 16 to 20.', errFields: 'Please fill in your name, date of birth, phone and district.', errConsent: 'Applicants aged 16 or 17 need the consenting adult\'s name, phone and agreement.', errData: 'Please accept the terms, the safeguarding code and the data agreement.',
  errPhone: 'Enter a Rwandan mobile number, for example 078 123 4567.', errEmail: 'That email address does not look right. Leave it empty if you have none.',
  heard: 'How did you hear about the programme? (optional)', heardOpts: ['A friend or family member', 'A community leader', 'My school', 'Social media', 'A Digital Valley event', 'Other'],
  age: 'Your age', under18Show: 'Because you are 16 or 17, an adult must agree that you join.',
  successTitle: 'Application received', successBody: 'Thank you. The programme team reviews every application and will call you on the number you gave. Keep your reference number.', refLabel: 'Your reference', already: 'You already applied with this phone number. Your application is being reviewed; the team will call you.', appStatus: 'Status', statusNames: { new: 'Received', shortlisted: 'Shortlisted', accepted: 'Accepted', declined: 'Not selected' }, home: 'Back to the start page',
};
const rw: typeof en = {
  title: 'Injira muri gahunda', lead: 'Ifunguriwe abakobwa bafite imyaka 16 kugeza 20 mu Rwanda. Iga ubumenyi mu ikoranabuhanga, utozwe na AI Chief Sales Officer, kandi uhembwe kuri buri muryango ufashije kwandikisha umunyeshuri.',
  rewardsTitle: 'Ibihembo byawe', rewards: ['Umunyeshuri wa mbere wemejwe buri kwezi: igitebo cy’ibiribwa gifite agaciro ka 50,000 RWF', 'Buri munyeshuri wundi wemejwe: 25,000 RWF mu mafaranga, ntibirenze 250,000 RWF ku kwezi byose hamwe (igitebo kirimo)', 'Amahugurwa y’ubuntu, ubujyanama n’itsinda ry’abantu batanu rifite umugenzuzi'],
  under18: 'Ufite imyaka 16 cyangwa 17? Ukeneye uruhushya rw’umubyeyi/umurera cyangwa umuyobozi w’umudugudu wakohereje.',
  name: 'Amazina yombi', dob: 'Itariki y’amavuko', phone: 'Nimero ya telefoni', email: 'Imeri (si ngombwa)', district: 'Akarere', status: 'Ishuri cyangwa icyo ukora ubu', why: 'Kuki ushaka kwinjira?',
  consentType: 'Ni nde utanga uruhushya?', guardian: 'Umubyeyi cyangwa umurera', leader: 'Umuyobozi wanyohereje', cName: 'Amazina ye', cPhone: 'Nimero ye ya telefoni', cOk: 'Uyu muntu yemera ko ninjira muri gahunda.',
  data: 'Nemera ko GIP RWANDA LTD ibika aya makuru kugira ngo isuzume ubusabe bwanjye.', send: 'Ohereza ubusabe',
  ok: 'Murakoze! Ubusabe bwanyu bwakiriwe. Itsinda rya gahunda rizabahamagara.',
  errAge: 'Gahunda ni iy’abafite imyaka 16 kugeza 20.', errFields: 'Uzuza amazina, itariki y’amavuko, telefoni n’akarere.', errConsent: 'Abafite imyaka 16 cyangwa 17 bakeneye amazina, telefoni n’uruhushya by’umuntu mukuru.', errData: 'Emeza amabwiriza, amategeko yo kurinda umutekano n’uburyo amakuru abikwa.',
  errPhone: 'Andika nimero ya telefoni yo mu Rwanda, urugero 078 123 4567.', errEmail: 'Iyi email ntiyanditse neza. Yireke niba nta yo ufite.',
  heard: 'Wamenye gahunda ute? (si ngombwa)', heardOpts: ['Inshuti cyangwa umuryango', 'Umuyobozi w’umudugudu', 'Ishuri ryanjye', 'Imbuga nkoranyambaga', 'Igikorwa cya Digital Valley', 'Ikindi'],
  age: 'Imyaka yawe', under18Show: 'Kubera ko ufite imyaka 16 cyangwa 17, umuntu mukuru agomba kubyemera.',
  successTitle: 'Ubusabe bwakiriwe', successBody: 'Murakoze. Itsinda rya gahunda risuzuma buri busabe kandi rizaguhamagara kuri nimero watanze. Bika nimero y’ubusabe bwawe.', refLabel: 'Nimero y’ubusabe', already: 'Wamaze gusaba ukoresheje iyi nimero. Ubusabe bwawe burimo gusuzumwa; itsinda rizaguhamagara.', appStatus: 'Aho bigeze', statusNames: { new: 'Bwakiriwe', shortlisted: 'Bwatoranyijwe', accepted: 'Bwemewe', declined: 'Ntibwatoranyijwe' }, home: 'Subira ahabanza',
};
const fr: typeof en = {
  title: 'Rejoindre le programme', lead: 'Ouvert aux jeunes femmes de 16 à 20 ans au Rwanda. Apprenez des compétences numériques, soyez accompagnée par un AI Chief Sales Officer et gagnez des récompenses pour chaque famille que vous aidez à inscrire un élève.',
  rewardsTitle: 'Vos récompenses', rewards: ['Premier élève vérifié du mois : un panier alimentaire d’une valeur de 50 000 RWF', 'Chaque élève vérifié en plus : 25 000 RWF en espèces, jusqu’à 250 000 RWF par mois au total (panier compris)', 'Formation gratuite, coaching et une équipe de cinq avec un superviseur'],
  under18: 'Vous avez 16 ou 17 ans ? Il faut le consentement d’un parent/tuteur ou du leader communautaire qui vous recommande.',
  name: 'Nom complet', dob: 'Date de naissance', phone: 'Numéro de téléphone', email: 'E-mail (facultatif)', district: 'District', status: 'École ou activité actuelle', why: 'Pourquoi voulez-vous participer ?',
  consentType: 'Qui donne son consentement ?', guardian: 'Parent ou tuteur', leader: 'Leader communautaire qui me recommande', cName: 'Son nom complet', cPhone: 'Son numéro de téléphone', cOk: 'Cette personne accepte que je rejoigne le programme.',
  data: 'J’accepte que GIP RWANDA LTD conserve ces informations pour étudier ma candidature.', send: 'Envoyer ma candidature',
  ok: 'Merci ! Votre candidature a bien été reçue. L’équipe du programme vous appellera.',
  errAge: 'Le programme est réservé aux 16–20 ans.', errFields: 'Indiquez votre nom, date de naissance, téléphone et district.', errConsent: 'Les candidates de 16 ou 17 ans doivent indiquer le nom, le téléphone et l’accord de l’adulte.', errData: 'Veuillez accepter les conditions, le code de protection et l’accord sur les données.',
  errPhone: 'Indiquez un numéro mobile rwandais, par exemple 078 123 4567.', errEmail: 'Cette adresse e-mail semble incorrecte. Laissez vide si vous n’en avez pas.',
  heard: 'Comment avez-vous connu le programme ? (facultatif)', heardOpts: ['Un ami ou un membre de la famille', 'Un leader communautaire', 'Mon école', 'Les réseaux sociaux', 'Un événement Digital Valley', 'Autre'],
  age: 'Votre âge', under18Show: 'Comme vous avez 16 ou 17 ans, un adulte doit accepter que vous rejoigniez le programme.',
  successTitle: 'Candidature reçue', successBody: 'Merci. L’équipe du programme examine chaque candidature et vous appellera au numéro indiqué. Gardez votre numéro de référence.', refLabel: 'Votre référence', already: 'Vous avez déjà postulé avec ce numéro. Votre candidature est en cours d’examen ; l’équipe vous appellera.', appStatus: 'Statut', statusNames: { new: 'Reçue', shortlisted: 'Présélectionnée', accepted: 'Acceptée', declined: 'Non retenue' }, home: 'Retour à l’accueil',
};
export const joinText: Record<Locale, typeof en> = { en, rw, fr };
