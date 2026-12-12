/* DEMO network: fictional citizens used only when the live network is not available (signed out, or the
   database tables are not switched on yet). Every card is marked demo and introductions to them go nowhere. */
const R = (name, region, offers, needs, interests, bio, open_to = ['introductions', 'mentoring'], languages = ['english']) =>
  ({ name, region, offers, needs, interests, bio, open_to, languages });
const PEOPLE = [
  R('Marlene Ostby', 'Kentucky', ['beekeeping', 'honey processing'], ['website help'], ['farming', 'pollinators'], 'Keeps 40 hives near Bowling Green and teaches first-year beekeepers.'),
  R('Darnell Price', 'Kentucky', ['welding', 'trailer repair'], ['bookkeeping'], ['farming', 'machinery'], 'Farm welder. Fixes gates, trailers and anything steel.', ['introductions', 'neighbour_help']),
  R('Rosa Delgado', 'Texas', ['spanish tutoring', 'translation'], ['childcare'], ['languages', 'cooking'], 'Bilingual teacher who runs a Saturday conversation club.', ['introductions', 'learning', 'mentoring'], ['english', 'spanish']),
  R('Owen Fairchild', 'Ohio', ['tax help', 'bookkeeping'], ['carpentry'], ['small business', 'chess'], 'Retired accountant. Happy to help neighbours with simple tax questions.', ['introductions', 'volunteering', 'mentoring']),
  R('Keisha Walton', 'Georgia', ['coding', 'website help'], ['mentoring', 'public speaking'], ['tech', 'music'], 'Self-taught web developer building sites for local shops.', ['introductions', 'collaborate']),
  R('Hank Lundquist', 'Iowa', ['seed saving', 'gardening'], ['website help'], ['farming', 'gardening'], 'Third-generation grower with a seed library in the barn.'),
  R('Priya Raman', 'New Jersey', ['math tutoring', 'coding'], ['gardening'], ['education', 'tech'], 'Engineer who tutors high-school maths on weekends.', ['introductions', 'learning', 'mentoring'], ['english', 'tamil']),
  R('Luis Ortega', 'Arizona', ['solar installation', 'electrical'], ['spanish tutoring', 'marketing'], ['solar', 'off-grid living'], 'Licensed electrician moving into rooftop solar.', ['introductions', 'collaborate'], ['english', 'spanish']),
  R('Grace Whitfield', 'Tennessee', ['childcare', 'cooking'], ['tax help'], ['community events', 'cooking'], 'Runs a home daycare and a monthly potluck.', ['introductions', 'events', 'neighbour_help']),
  R('Tom Begay', 'New Mexico', ['silversmithing', 'jewellery repair'], ['marketing', 'photography'], ['art', 'heritage'], 'Silversmith selling at regional markets.', ['introductions', 'collaborate']),
  R('Ellen Marsh', 'Vermont', ['knitting', 'sewing'], ['coding'], ['crafts', 'community events'], 'Leads a Tuesday craft circle at the library.', ['introductions', 'events', 'learning']),
  R('Jamal Reid', 'Illinois', ['public speaking', 'mentoring'], ['solar installation'], ['leadership', 'youth sport'], 'Youth basketball coach and speech mentor.', ['introductions', 'mentoring', 'volunteering']),
  R('Sun-Hee Park', 'California', ['photography', 'marketing'], ['bookkeeping'], ['art', 'small business'], 'Product photographer for small makers.', ['introductions', 'collaborate'], ['english', 'korean']),
  R('Bill Harlan', 'Kentucky', ['carpentry', 'barn repair'], ['website help', 'tax help'], ['farming', 'woodworking'], 'Builds sheds and fixes old barns across the county.', ['introductions', 'neighbour_help']),
  R('Fatima Noor', 'Michigan', ['arabic tutoring', 'cooking'], ['childcare', 'english tutoring'], ['languages', 'cooking'], 'Teaches Arabic and runs a small catering kitchen.', ['introductions', 'learning'], ['english', 'arabic']),
  R('Carl Jensen', 'Minnesota', ['plumbing', 'heating repair'], ['photography'], ['fishing', 'machinery'], 'Plumber who mentors apprentices.', ['introductions', 'mentoring', 'neighbour_help']),
  R('Aisha Coleman', 'North Carolina', ['nursing', 'first aid training'], ['carpentry'], ['health', 'community events'], 'Registered nurse who teaches community first aid.', ['introductions', 'volunteering', 'events']),
  R('Nate Simmons', 'Kansas', ['grain marketing', 'farming'], ['coding', 'website help'], ['farming', 'markets'], 'Wheat farmer learning to sell direct.', ['introductions', 'collaborate']),
  R('Mei Chen', 'Washington', ['english tutoring', 'translation'], ['marketing'], ['languages', 'education'], 'Helps new arrivals practise English.', ['introductions', 'learning', 'volunteering'], ['english', 'mandarin']),
  R('Ruth Abernathy', 'Kentucky', ['quilting', 'sewing'], ['photography'], ['crafts', 'heritage'], 'Quilter documenting county patterns.', ['introductions', 'events']),
  R('Diego Morales', 'Florida', ['boat repair', 'fishing'], ['bookkeeping', 'tax help'], ['fishing', 'small business'], 'Runs a two-person boat repair shop.', ['introductions', 'neighbour_help'], ['english', 'spanish']),
  R('Hannah Weiss', 'Pennsylvania', ['cheese making', 'dairy'], ['marketing', 'website help'], ['farming', 'food'], 'Small dairy making farmhouse cheese.', ['introductions', 'collaborate']),
  R('Andre Thomas', 'Louisiana', ['music lessons', 'sound engineering'], ['website help'], ['music', 'community events'], 'Brass player who teaches kids on Saturdays.', ['introductions', 'learning', 'events']),
  R('Patty O’Neill', 'Massachusetts', ['grant writing', 'nonprofit admin'], ['coding'], ['community events', 'education'], 'Writes grants for volunteer groups.', ['introductions', 'volunteering', 'mentoring']),
  R('Yusuf Ali', 'Minnesota', ['truck driving', 'logistics'], ['english tutoring'], ['travel', 'machinery'], 'Long-haul driver planning a small freight business.', ['introductions', 'collaborate'], ['english', 'somali']),
  R('Laura Benton', 'Colorado', ['hiking guide', 'first aid training'], ['photography'], ['outdoors', 'health'], 'Mountain guide and wilderness first-aid instructor.', ['introductions', 'events']),
  R('Sam Okafor', 'Texas', ['coding', 'data analysis'], ['grain marketing'], ['tech', 'farming'], 'Data analyst building tools for farmers.', ['introductions', 'collaborate', 'mentoring']),
  R('Beth Calloway', 'Kentucky', ['canning', 'cooking'], ['solar installation'], ['food', 'gardening'], 'Teaches canning at the county extension office.', ['introductions', 'learning', 'events']),
  R('Victor Nguyen', 'Oregon', ['bike repair', 'electrical'], ['spanish tutoring'], ['cycling', 'off-grid living'], 'Repairs bikes and e-bikes from his garage.', ['introductions', 'neighbour_help'], ['english', 'vietnamese']),
  R('Irene Kowalski', 'Wisconsin', ['bookkeeping', 'payroll'], ['gardening', 'carpentry'], ['small business', 'crafts'], 'Bookkeeper for family businesses.', ['introductions', 'mentoring']),
  R('Joel Whitaker', 'Montana', ['ranching', 'fencing'], ['website help', 'coding'], ['farming', 'outdoors'], 'Cattle rancher, builds fence for neighbours.', ['introductions', 'neighbour_help']),
  R('Nora Flanagan', 'New York', ['public speaking', 'writing'], ['math tutoring'], ['education', 'leadership'], 'Debate coach and freelance writer.', ['introductions', 'mentoring', 'learning']),
];
export const DEMO_CARDS = PEOPLE.map((p, i) => ({
  sio_id: 'demo-' + (i + 1), handle: 'sio:demo' + String(i + 1).padStart(2, '0'), demo: true, visible: true,
  display_name: p.name, region: p.region, bio: p.bio, offers: p.offers, needs: p.needs, interests: p.interests,
  languages: p.languages, open_to: p.open_to,
}));
