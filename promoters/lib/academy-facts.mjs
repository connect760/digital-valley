// The ONLY facts the AI-CSO and campaign generator may state about the Academy.
// Add to this list only after management has verified a fact. Never add accreditation,
// recognition, outcome or guarantee claims unless they are documented and approved.
export const ACADEMY = {
  name: 'Digital Valley Academy',
  offer: 'American online education from Grade 1 to Grade 11',
  // The ONLY product promoters may sell (management rule, Dec 2026).
  product: 'Digital Valley Academy membership (online school)',
  founder: 'Global Institute of People (GIP), USA',
  operator: 'GIP RWANDA LTD',
  website: 'https://www.digitalvalley.space',
  registrationUrl: 'https://www.digitalvalley.space',
  forbiddenClaims: ['accreditation', 'government recognition', 'guaranteed results', 'guaranteed university admission', 'scholarships (unless announced by management)'],
};

export const TRAINING_MODULES = [
  { code: 'orientation', title: 'Digital Valley Academy orientation', title_rw: 'Kumenya Digital Valley Academy', summary: 'Who we are, what the Academy offers and how the promoter programme works.',
    lesson: 'Digital Valley Academy offers American online education from Grade 1 to Grade 11. It was founded by the Global Institute of People (GIP) in the USA and is operated in Rwanda by GIP RWANDA LTD. Your role is to help families learn about the Academy honestly, answer their questions, and guide interested parents to the official registration at www.digitalvalley.space. A student only counts when the Academy has verified the registration.',
    quiz: [ { q: 'Which grades does the Academy offer?', options: ['Grade 1 to Grade 11', 'Grade 7 to Grade 9 only', 'University courses'], answer: 0 },
            { q: 'When does a student count towards your target?', options: ['When a parent says yes', 'When the Academy verifies the registration', 'When you send a message'], answer: 1 },
            { q: 'Who operates the Academy in Rwanda?', options: ['GIP RWANDA LTD', 'The Ministry of Education', 'A bank'], answer: 0 } ] },
  { code: 'k12', title: 'Understanding American K–12 education', title_rw: 'Gusobanukirwa uburezi bwa K–12 bw\'Abanyamerika', summary: 'How the American grade system works and how to explain it to parents.',
    lesson: 'K–12 means kindergarten through Grade 12. The Academy covers Grade 1 to Grade 11. Grades follow age bands, and learning is organised by subjects such as English, mathematics, science and social studies. When a parent asks which grade fits their child, do not guess: share the child\'s age and current class, and let the Academy admissions team confirm placement.',
    quiz: [ { q: 'What does K–12 mean?', options: ['Kindergarten to Grade 12', 'Twelve subjects', 'A test score'], answer: 0 },
            { q: 'Who confirms a child\'s grade placement?', options: ['You decide', 'The Academy admissions team', 'The parent alone'], answer: 1 },
            { q: 'Highest grade the Academy offers today?', options: ['Grade 11', 'Grade 12', 'Grade 9'], answer: 0 } ] },
  { code: 'ai-literacy', title: 'AI literacy', title_rw: 'Ubumenyi ku bwenge bw\'ubukorano (AI)', summary: 'What AI can and cannot do, and how to check its work.',
    lesson: 'AI tools like the AI Chief Sales Officer can draft messages, plan your week and teach you. AI can be wrong. Always read a draft before you use it, and never share something you cannot confirm. The AI-CSO never contacts parents for you and never invents leads.',
    quiz: [ { q: 'Can AI make mistakes?', options: ['Yes, always check its work', 'No, never'], answer: 0 },
            { q: 'Does the AI-CSO message parents for you?', options: ['Yes', 'No, it only prepares drafts'], answer: 1 },
            { q: 'What do you do with an AI draft?', options: ['Send it without reading', 'Read, adjust and check facts first'], answer: 1 } ] },
  { code: 'prompting', title: 'Prompt engineering', title_rw: 'Uko wandika amabwiriza meza kuri AI', summary: 'Ask the AI clearly to get useful help.',
    lesson: 'A good prompt says who it is for, what you need, and the format. Example: "Write a short, friendly WhatsApp message in Kinyarwanda for a parent in Musanze whose child is in Grade 4." Add details about your situation, and ask the AI to explain its reasoning when learning.',
    quiz: [ { q: 'Which prompt is better?', options: ['"Write message"', '"Write a short WhatsApp message for a parent of a Grade 4 child in Musanze"'], answer: 1 },
            { q: 'A good prompt includes…', options: ['Audience, goal and format', 'Only one word'], answer: 0 },
            { q: 'Can you ask the AI to explain its answer?', options: ['Yes', 'No'], answer: 0 } ] },
  { code: 'digital-marketing', title: 'Digital marketing', title_rw: 'Kwamamaza hifashishijwe ikoranabuhanga', summary: 'Posts, stories and community groups that respect people.',
    lesson: 'Good digital marketing is helpful and honest. Share useful information about learning, show what the Academy offers using approved materials, and invite questions. Post consistently, reply quickly and politely, and never spam groups or message people who did not agree to be contacted.',
    quiz: [ { q: 'Which is good practice?', options: ['Posting helpful, honest information', 'Messaging strangers repeatedly'], answer: 0 },
            { q: 'Which materials should you use?', options: ['Approved Academy materials', 'Any picture from the internet'], answer: 0 },
            { q: 'Paid ads need…', options: ['Management approval', 'Nothing'], answer: 0 } ] },
  { code: 'lead-generation', title: 'Lead generation', title_rw: 'Gushaka ababyeyi bashishikajwe', summary: 'Finding families who are genuinely interested.',
    lesson: 'A lead is a parent or guardian who has shown interest and agreed to be contacted. Good sources are your personal network, school events, community groups and referrals from happy families. Record each lead in the CRM with consent. Never buy contact lists or add people who did not agree.',
    quiz: [ { q: 'A lead must have…', options: ['Agreed to be contacted', 'A big family'], answer: 0 },
            { q: 'Can you buy phone lists?', options: ['Yes', 'No'], answer: 1 },
            { q: 'Where do you record leads?', options: ['In the CRM', 'On paper only'], answer: 0 } ] },
  { code: 'parent-communication', title: 'Parent communication', title_rw: 'Kuvugana n\'ababyeyi', summary: 'Respectful, clear conversations with parents.',
    lesson: 'Greet warmly, introduce yourself and the Academy, ask about the child\'s needs, listen more than you talk, and answer only with facts you know. If you do not know, say you will check. Follow up at most a few times, at reasonable hours, and stop if the parent says no.',
    quiz: [ { q: 'If you don\'t know an answer you…', options: ['Guess', 'Say you will check and follow up'], answer: 1 },
            { q: 'If a parent says no you…', options: ['Keep messaging', 'Thank them and stop'], answer: 1 },
            { q: 'In a conversation you should mostly…', options: ['Listen', 'Talk'], answer: 0 } ] },
  { code: 'crm', title: 'CRM usage', title_rw: 'Gukoresha CRM', summary: 'Keeping your parent leads organised.',
    lesson: 'Every lead has a stage: prospect, new enquiry, contacted, interested, qualified, application started, documents verified, enrolled, follow-up required or not interested. Update the stage after each conversation and set a follow-up date. The system warns you about duplicates.',
    quiz: [ { q: 'When do you update a lead?', options: ['After each conversation', 'Once a year'], answer: 0 },
            { q: 'Who marks a lead enrolled?', options: ['The verification system', 'You, by typing it'], answer: 0 },
            { q: 'Why set a follow-up date?', options: ['So you remember to check in', 'No reason'], answer: 0 } ] },
  { code: 'registration', title: 'Student registration', title_rw: 'Kwandikisha umunyeshuri', summary: 'Guiding families through official registration.',
    lesson: 'Interested families register on the official Academy platform at www.digitalvalley.space. Share your promoter code so the registration is linked to you. The Academy checks documents and confirms the registration. Only then does it count as a verified enrolment.',
    quiz: [ { q: 'Where do families register?', options: ['Official Academy platform', 'By sending you money'], answer: 0 },
            { q: 'Why share your promoter code?', options: ['To link the registration to you', 'It is a password'], answer: 0 },
            { q: 'Should parents ever pay you directly?', options: ['Yes', 'No, never'], answer: 1 } ] },
  { code: 'ethics', title: 'Professional ethics', title_rw: 'Imyitwarire myiza mu kazi', summary: 'Honesty, respect and no pressure selling.',
    lesson: 'Be honest about what the Academy offers. Never promise results, scholarships or recognition that management has not approved. Do not pressure families, and never accept personal payments. Your reputation is built on trust.',
    quiz: [ { q: 'Can you promise guaranteed results?', options: ['Yes', 'No'], answer: 1 },
            { q: 'Pressure selling is…', options: ['Not allowed', 'Encouraged'], answer: 0 },
            { q: 'Personal payments from parents are…', options: ['Never accepted', 'Fine'], answer: 0 } ] },
  { code: 'data-protection', title: 'Data protection', title_rw: 'Kurinda amakuru bwite', summary: 'Keeping family information safe under your country’s data protection law.',
    lesson: 'Rwanda\'s data protection law (Law No. 058/2021) protects personal information. Collect only what you need, get consent, keep it in the CRM, never share screenshots of family data, and never use the data for anything except Academy enquiries.',
    quiz: [ { q: 'Can you share screenshots of parent data?', options: ['No', 'Yes, with friends'], answer: 0 },
            { q: 'Before contacting a parent you need…', options: ['Their consent', 'Nothing'], answer: 0 },
            { q: 'Where is lead data stored?', options: ['In the CRM only', 'In personal notes'], answer: 0 } ] },
  { code: 'safeguarding', title: 'Safeguarding', title_rw: 'Kurinda umutekano', summary: 'Staying safe and reporting concerns.',
    lesson: 'Your safety matters more than any target. Meet families only in public places or with a supervisor, never go alone to private homes, and never share your home address. If anything makes you uncomfortable, or someone pressures or harasses you, use "Report a concern" in your profile. Only safeguarding staff can see reports.',
    quiz: [ { q: 'If someone makes you uncomfortable you…', options: ['Report a concern', 'Keep quiet'], answer: 0 },
            { q: 'Who can see safeguarding reports?', options: ['Only safeguarding staff', 'All promoters'], answer: 0 },
            { q: 'Visiting a private home alone is…', options: ['Not allowed', 'Fine'], answer: 0 } ] },
];

// Training Academy v2: merge the interactive content (lesson cards, scenario, phrases, practice, quiz with explanations).
import { TRAINING_CONTENT } from './training-content.mjs';
export const MODULES_V2 = TRAINING_MODULES.map((m) => {
  const c = TRAINING_CONTENT[m.code];
  if (!c) return { ...m, content: {} };
  const lesson = c.sections.map((x) => `${x.title}. ${x.body.join(' ')}`).join('\n\n');
  return { ...m, lesson, quiz: c.quiz, content: { minutes: c.minutes, objectives: c.objectives, sections: c.sections, scenario: c.scenario, phrases: c.phrases, practice: c.practice, roleplay: c.roleplay, takeaways: c.takeaways } };
});
