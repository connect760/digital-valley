// Course catalogue shared with the Digital Valley Academy page (generated from the page's catalogue).
/* ---------- school catalogue: 11 subjects × grades 1–11 × 4 units (typical US scope and sequence) ---------- */
const GRADES = 11;
const SUBJ = [
 {id:'ela', name:'English Language Arts', teacher:'Teacher Ella', short:'ELLA', look:'f', voice:'airy', color:'#ffa58a', frame:'Common Core ELA', units:
 `Phonics and word families|Reading stories: characters and setting|Writing complete sentences|Nouns, verbs and capital letters;
  Reading fluency and long vowels|Fables and their lessons|Writing a personal narrative|Plurals, adjectives and adverbs;
  Main idea and key details|Poetry and figurative language|Opinion writing|Prefixes, suffixes and verb tenses;
  Theme in stories and myths|Text structure in nonfiction|Writing an informative report|Commas, quotations and complex sentences;
  Comparing characters and texts|Summarizing nonfiction|Research writing with sources|Figurative language and idioms;
  Point of view and the narrator|Central idea and evidence|Argument writing basics|Pronouns and sentence variety;
  Literary elements and conflict|Analyzing arguments|Writing a literary analysis|Phrases, clauses and word choice;
  Theme and character development|Evaluating claims and evidence|Narrative techniques|Active and passive voice;
  English 9: short stories and the novel|English 9: rhetoric and persuasion|English 9: the argumentative essay|English 9: grammar for clarity and style;
  English 10: world literature|English 10: Shakespeare and drama|English 10: the research paper|English 10: analyzing seminal speeches;
  English 11: American literature, colonial to modern|English 11: rhetorical analysis|English 11: the college application essay|English 11: synthesis and research`},
 {id:'math', name:'Mathematics', teacher:'Teacher Jeremy', short:'JEREMY', look:'m', voice:'rounded', color:'#6fb6ff', frame:'Common Core Mathematics', units:
 `Addition and subtraction within 20|Place value to 120|Measuring length and telling time|Shapes and halves;
  Adding and subtracting within 1000|Place value to 1000|Money and time|Arrays and the idea of multiplication;
  Multiplication and division|Fractions on a number line|Area and perimeter|Rounding and measurement;
  Multi-digit multiplication|Long division|Equivalent fractions and decimals|Angles and lines;
  Adding and subtracting fractions|Multiplying and dividing decimals|Volume|The coordinate plane;
  Ratios and rates|Dividing fractions|Expressions and equations|Statistics and data;
  Proportional relationships|Operations with integers|Equations and inequalities|Probability;
  Linear equations and functions|Systems of equations|The Pythagorean theorem|Transformations and exponents;
  Algebra I: linear functions|Algebra I: systems and inequalities|Algebra I: polynomials and factoring|Algebra I: quadratic functions;
  Geometry: proofs and congruence|Geometry: similarity and trigonometry|Geometry: circles|Geometry: area and volume;
  Algebra II: polynomial functions|Algebra II: exponential and logarithmic functions|Algebra II: trigonometric functions|Algebra II: probability and statistics`},
 {id:'sci', name:'Science', teacher:'Teacher Ella', short:'ELLA', look:'f', voice:'glassy', color:'#5be3a4', frame:'Next Generation Science Standards (NGSS)', units:
 `Light and sound|Plant and animal parts|Patterns in the sky|Parents and offspring;
  Properties of matter|Habitats and biodiversity|Earth's landforms and water|Seeds and pollination;
  Forces and motion|Life cycles and traits|Weather and climate|Fossils and past environments;
  Energy and waves|Plant and animal structures|Erosion and Earth's surface|Natural resources;
  Matter and its interactions|Ecosystems and food webs|Earth's systems|Stars and the solar system;
  Cells and living things|Weather and the water cycle|Plate tectonics|Thermal energy;
  Chemical reactions|Energy flow in ecosystems|Earth's resources and human impact|Human body systems;
  Forces, motion and Newton's laws|Waves and electromagnetic radiation|Genetics and evolution|Space and the universe;
  Biology: cells and biochemistry|Biology: genetics and DNA|Biology: evolution|Biology: ecology;
  Chemistry: atoms and the periodic table|Chemistry: chemical bonding|Chemistry: reactions and stoichiometry|Chemistry: acids, bases and solutions;
  Physics: motion and forces|Physics: energy and momentum|Physics: electricity and magnetism|Physics: waves and light`},
 {id:'soc', name:'Social Studies and History', teacher:'Teacher Jeremy', short:'JEREMY', look:'m', voice:'buttery', color:'#f3c66e', frame:'C3 Framework for Social Studies', units:
 `Me, my family and my school|Rules and good citizens|Maps and globes|Holidays and traditions;
  Communities: urban, suburban and rural|Producers and consumers|Map skills|Heroes and changemakers;
  Our local community and government|Native peoples of America|Goods and services|Regions of the United States;
  Our state's history and geography|Native American nations|Explorers and early settlement|How state government works;
  Colonial America|The American Revolution|The Constitution|The young nation and westward expansion;
  Ancient Mesopotamia and Egypt|Ancient India and China|Ancient Greece|Ancient Rome;
  The medieval world and Islamic civilizations|African kingdoms|The Renaissance and Reformation|The age of exploration;
  Founding the United States|The Constitution and Bill of Rights|Expansion and reform|Civil War and Reconstruction;
  World geography and cultures|Civics: how government works|Rights and responsibilities of citizens|Economics basics;
  World history: the age of revolutions|Industrialization and imperialism|The world wars|The Cold War and globalization;
  US history: Reconstruction to 1900|The Progressive Era and the 1920s|The Great Depression and World War II|Civil rights to the present`},
 {id:'cs', name:'Computer Science and AI', teacher:'Teacher Jeremy', short:'JEREMY', look:'m', voice:'rounded', color:'#47d7ff', frame:'CSTA K–12 Computer Science Standards', units:
 `Using a computer safely|Sequences and algorithms|Patterns and loops|Being kind online;
  Unplugged coding|Finding and fixing bugs|Data and pictographs|Digital citizenship;
  Block coding with loops|Events and conditions|How the internet works|Passwords and privacy;
  Variables in block code|Designing a simple game|Collecting data|What is AI?;
  Functions and procedures|Animations and interactive stories|Binary: how computers store data|AI in everyday life;
  Introduction to text-based coding|Building web pages with HTML|Networks and cybersecurity|How machines learn;
  Python basics|Data and visualization|App design|The ethics of AI;
  Python: lists and loops|Algorithms and efficiency|Cybersecurity threats|Building a simple chatbot;
  Introduction to Artificial Intelligence|Programming fundamentals|Data science basics|Digital privacy;
  Object-oriented programming|Web development|Networks and the internet|AI agents;
  Computer science principles|Algorithms and data structures|Machine learning projects|Careers in computing`},
 {id:'spa', name:'Spanish', teacher:'Teacher Ella', short:'ELLA', look:'f', voice:'airy', color:'#ff8fb1', frame:'ACTFL World-Readiness Standards', note:'Teach mainly in English, introducing Spanish words and phrases with their pronunciation and English meaning.', units:
 `Greetings and colors|Numbers 1 to 20|My family|Classroom words;
  Animals and food|Days and months|Parts of the body|Simple songs and stories;
  My home|Weather and seasons|Numbers to 100|Clothing;
  Daily routines|School subjects|Hobbies|Hispanic cultures: Mexico;
  My town|Telling time|Likes and dislikes|Hispanic cultures: Spain;
  Introducing and describing people|Present tense regular verbs|Food and restaurants|Hispanic cultures: the Caribbean;
  Ser and estar|Shopping and prices|Sports and free time|Hispanic cultures: Central America;
  Stem-changing verbs|Travel and directions|Reflexive verbs|Hispanic cultures: South America;
  Spanish I: the present tense|Spanish I: the preterite|Spanish I: describing people and places|Spanish I: culture project;
  Spanish II: preterite and imperfect|Spanish II: commands|Spanish II: health and the body|Spanish II: Hispanic literature;
  Spanish III: the subjunctive mood|Spanish III: future and conditional|Spanish III: current events|Spanish III: film and art`},
 {id:'health', name:'Health and Wellness', teacher:'Teacher Ella', short:'ELLA', look:'f', voice:'glassy', color:'#7ee0c8', frame:'National Health Education Standards', units:
 `Healthy habits and handwashing|Feelings and friends|Safety at home and school|Food groups;
  Caring for teeth and hygiene|Exercise and play|Personal safety|Why sleep matters;
  Reading food labels|Managing emotions|Being a good friend|Germs and staying well;
  Body systems basics|Stress and coping|Preventing bullying|Water and hydration;
  Growing and changing|Making healthy decisions|Media and screen time|First aid basics;
  Nutrition and energy|Mental health awareness|Handling peer pressure|Physical fitness;
  Healthy relationships|Substance awareness|Setting goals|Staying safe online;
  Managing stress|Nutrition choices|Communication and conflict|Planning your fitness;
  Mental and emotional health|Nutrition and wellness|Preventing substance use|First aid and CPR basics;
  Healthy relationships and respect|Disease prevention|Health and the media|A personal fitness plan;
  Health careers|Community and public health|Navigating health care|Lifelong wellness`},
 {id:'art', name:'Visual Arts', teacher:'Teacher Ella', short:'ELLA', look:'f', voice:'airy', color:'#c9a8ff', frame:'National Core Arts Standards', units:
 `Lines and shapes|Primary colors|Collage|Art from around the world;
  Patterns|Mixing colors|Clay and sculpture|Self-portraits;
  Texture|Warm and cool colors|Printmaking|Famous painters;
  Perspective basics|Value and shading|Weaving and fiber art|Art and culture;
  Proportion|Landscape drawing|Mixed media|Art history: the Renaissance;
  Elements of art|Principles of design|Graphic design|Art history: ancient art;
  Drawing from observation|Digital art|Pop art and modern art|How to critique art;
  Portrait drawing|Painting techniques|Architecture and design|Art and identity;
  Art I: drawing foundations|Art I: color theory|Art I: 3D design|Art I: building a portfolio;
  Art II: painting|Art II: digital illustration|Art II: art history survey|Art II: portfolio development;
  Art III: finding your style|Art III: photography|Art III: planning an exhibition|Art III: the college portfolio`},
 {id:'music', name:'Music', teacher:'Teacher Jeremy', short:'JEREMY', look:'m', voice:'buttery', color:'#ffc2e0', frame:'National Core Arts Standards (Music)', units:
 `Beat and rhythm|High and low sounds|Singing together|Instruments of the orchestra;
  Quarter and eighth notes|Melody|Dynamics: loud and soft|Music from many cultures;
  Reading the staff|Recorder basics|Tempo|American folk songs;
  Rhythm patterns|Harmony basics|Composers from Bach to Mozart|The beginnings of jazz;
  Reading notes fluently|Chords|American music history|Composing a short song;
  Scales|Playing in an ensemble|Music and technology|World music;
  Intervals and chords|Songwriting|Film and game music|Blues and rock history;
  Music production basics|Musical theater|Hip hop and pop history|Performance skills;
  Music theory I|Music history: Baroque and Classical|Music technology|Ensemble performance;
  Music theory II|Music history: Romantic to modern|Composition|Careers in music;
  Advanced music theory|Arranging music|American music traditions|Senior recital project`},
 {id:'fin', name:'Financial Literacy and Economics', teacher:'Teacher Jeremy', short:'JEREMY', look:'m', voice:'rounded', color:'#b6e36b', frame:'National Standards for Personal Financial Education', units:
 `Needs and wants|Coins and bills|Saving money|Jobs in my community;
  Earning money|Spending choices|Saving for a goal|What banks do;
  Budgeting basics|Making change|Goods and services|Giving and sharing;
  Earning income|Budgets and trade-offs|Interest made simple|Entrepreneurs;
  Bank accounts|Smart shopping|Credit basics|Starting a small business;
  Supply and demand|Budgeting for a goal|Saving and investing basics|Consumer rights;
  Income and taxes|Banking and digital payments|Credit and debt|Entrepreneurship;
  Investing basics|Insurance|Avoiding scams|Careers and the cost of education;
  Personal finance: budgeting|Paychecks and taxes|Banking and credit scores|Saving and investing;
  Economics: how markets work|Economics: money and banking|Economics: government and the economy|Global trade;
  Paying for college|Loans and interest|Investing and retirement|Business plan project`},
 {id:'eng', name:'Engineering and Technology', teacher:'Teacher Ella', short:'ELLA', look:'f', voice:'glassy', color:'#ffb35c', frame:'NGSS Engineering Design and ITEEA Standards', units:
 `What engineers do|Building with simple materials|Pushes and pulls|Designing a paper bridge;
  Simple machines|The design process|Building a shelter|Measuring and testing;
  Levers and pulleys|Circuits with batteries|Designing a boat|Famous inventions;
  Electricity and circuits|Renewable energy|Coding robots|Building a prototype;
  Structures and forces|Designing a water filter|Robotics basics|Product design;
  The engineering design process|3D design and modeling|Energy transfer|Robotics challenge;
  Mechanical engineering|Electrical engineering|Environmental engineering|Designing for people;
  Aerospace basics|Coding microcontrollers|Sustainable design|Team engineering project;
  Introduction to engineering design|CAD and 3D printing|Electronics|Engineering ethics;
  Principles of engineering|Robotics and automation|Materials science|Capstone prototype;
  Civil and architectural engineering|Biomedical engineering|Data and the Internet of Things|Senior design challenge`}];
SUBJ.forEach(s=>{ s.g = s.units.split(';').map(x=>x.split('|').map(y=>y.trim())); });

module.exports = { SUBJ, GRADES };
