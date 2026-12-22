/**
 * Draft copy from the club's website brief, used until officers publish their own version in the dashboard
 * (Website → Settings). These are descriptions of what Toastmasters clubs do, not claims about the club's history,
 * people or numbers: those come only from verified records.
 */
export const COPY = {
  home: {
    heading: 'Find Your Voice. Discover Your Potential.',
    text: 'Welcome to Rathinam Toastmasters Club, a community where students develop confidence, strengthen communication and discover their leadership potential through meaningful experiences.',
    introHeading: 'More Than Just Public Speaking.',
    intro:
      'Rathinam Toastmasters is a student-driven community dedicated to developing confident communicators and capable leaders. Through structured meetings, prepared speeches, impromptu speaking and constructive evaluations, members learn by practising in a supportive environment.',
  },
  skills: [
    { title: 'Public speaking', text: 'Learn to organise ideas, communicate clearly and speak confidently before an audience.' },
    { title: 'Leadership development', text: 'Practise leading meetings, coordinating teams and taking responsibility.' },
    { title: 'Constructive feedback', text: 'Learn to evaluate speeches, receive feedback and continuously improve.' },
    { title: 'Personal growth', text: 'Build confidence through consistent practice and meaningful challenges.' },
    // Skills members can develop through practice, feedback and club roles (the club's list; "Public speaking" is above).
    { title: 'Impromptu speaking', text: 'Learn to think quickly and respond with confidence, without extensive preparation.' },
    { title: 'Active listening', text: 'Practise listening attentively, understanding others and responding thoughtfully.' },
    { title: 'Leadership', text: 'Take responsibility, guide teams and grow as a leader through club roles and activities.' },
    { title: 'Constructive evaluation', text: 'Learn to give meaningful feedback that helps others improve their speaking and presentation.' },
    { title: 'Critical thinking', text: 'Practise organising your thoughts, analysing ideas and expressing your opinions effectively.' },
    { title: 'Body language', text: 'Learn to use gestures, posture, facial expression and eye contact to support what you say.' },
    { title: 'Voice modulation', text: 'Develop control over pitch, pace, volume, tone and vocal expression.' },
    { title: 'Storytelling', text: 'Learn to structure and deliver engaging stories that connect with an audience.' },
    { title: 'Confidence building', text: 'Become more comfortable expressing your ideas and speaking in front of others.' },
    { title: 'Time management', text: 'Practise fitting speeches and meeting responsibilities within their allocated time.' },
    { title: 'Teamwork and collaboration', text: 'Work with fellow members, support club activities and contribute to a shared learning environment.' },
    { title: 'Persuasive communication', text: 'Learn to present arguments and ideas in a compelling, convincing way.' },
    { title: 'Meeting management', text: 'Practise planning, organising and facilitating meetings effectively.' },
    { title: 'Emotional intelligence', text: 'Develop awareness of others, empathy and effective interpersonal communication.' },
  ],
  about: {
    heading: 'Where Communication Meets Leadership.',
    text: 'An environment built on learning, collaboration and the belief that every individual has the potential to become a confident communicator and leader.',
    story: [
      'Rathinam Toastmasters Club was established as a platform for students to develop communication, public-speaking and leadership skills beyond the traditional classroom environment.',
      'Through regular meetings, collaborative learning and practical leadership opportunities, the club encourages students to step outside their comfort zones and discover their capabilities.',
      'Our journey is built on participation, consistency, encouragement and continuous improvement.',
    ],
    mission:
      'To create a supportive learning environment where individuals develop the confidence, communication abilities and leadership skills needed to express themselves effectively and make a meaningful impact.',
    vision: 'To nurture a community of confident communicators, responsible leaders and lifelong learners who inspire positive change.',
  },
  activities: [
    { title: 'Prepared speeches', text: 'Members write and deliver speeches built around a project with clear objectives, then hear how it landed.' },
    { title: 'Table Topics', text: 'Impromptu speaking: a member is given a question on the spot and answers it in one to two minutes.' },
    { title: 'Speech evaluations', text: 'An evaluator gives each speaker spoken feedback on what worked and one or two things to try next time.' },
    { title: 'Meeting roles', text: 'Timer, grammarian, Toastmaster of the Day and more: every role is practice in listening, timing and leading.' },
    { title: 'Leadership opportunities', text: 'Members organise meetings, serve on the executive council and lead events for the club.' },
    { title: 'Workshops and special events', text: 'Contests, training sessions and joint meetings with other clubs stretch members beyond the regular meeting.' },
  ],
  why: [
    { title: 'A supportive place to practise', text: 'Everyone in the room is learning too. Mistakes are expected and encouraged.' },
    { title: 'Regular speaking opportunities', text: 'Prepared speeches and Table Topics give you time on your feet at every meeting.' },
    { title: 'Real leadership responsibility', text: 'Roles and council positions let you lead people, not just read about it.' },
    { title: 'Learning from peers', text: 'You learn as much from watching and evaluating others as from your own speeches.' },
    { title: 'Constructive feedback', text: 'Specific, kind feedback after every speech, so you know exactly what to work on.' },
    { title: 'Confidence through experience', text: 'Confidence comes from doing it again and again, in a room that wants you to succeed.' },
  ],
  joinBenefits: [
    'Become a more confident speaker',
    'Develop leadership abilities',
    'Improve how you communicate',
    'Practise thinking on your feet',
    'Receive constructive feedback',
    'Build meaningful connections',
    'Take part in club activities and events',
  ],
  joinSteps: [
    { title: 'Discover', text: 'Explore the club and understand what Toastmasters offers.' },
    { title: 'Attend', text: 'Attend a club meeting as a guest and experience the environment.' },
    { title: 'Connect', text: 'Speak with the club leadership and understand the membership process.' },
    { title: 'Become a member', text: 'Complete the applicable membership formalities.' },
  ],
} as const;

/**
 * Official club information, supplied by the club (December 2026). Officers can still override the contact and
 * schedule details from the member platform (Website → Settings); these are the defaults.
 */
export const OFFICIAL = {
  name: 'Rathinam Toastmasters Club',
  charterDate: '2026-03-27',
  clubNumber: '28679922',
  institution: 'Rathinam Technical Campus',
  schedule: { frequency: 'Every Thursday', time: '10:00 AM to 12:00 PM', duration: '2 hours', location: 'Rathinam Technical Campus, Coimbatore' },
} as const;

/** The About section, in the club's own words. */
export const ABOUT = {
  paragraphs: [
    'Rathinam Toastmasters Club is a vibrant community where individuals come together to develop their communication, public speaking, and leadership skills.',
    'Through interactive meetings, prepared speeches, impromptu speaking, and constructive feedback, we create an environment where every member gets the opportunity to learn, grow, and lead.',
    'We believe that every voice has a story worth sharing. Our mission is to help people discover that voice, communicate with confidence, and become leaders who inspire others.',
  ],
  motto: 'One community. Countless voices. Endless possibilities.',
} as const;

/** The leadership team as supplied by the club. Photographs and biographies will be added later (no placeholders invented). */
export const LEADERSHIP = [
  { position: 'PRESIDENT', title: 'President', name: 'Pravin Lenin Naidu' },
  { position: 'VP_EDUCATION', title: 'Vice President Education', name: 'Dharsini R' },
  { position: 'VP_MEMBERSHIP', title: 'Vice President Membership', name: 'Benita Biju' },
  { position: 'VP_PUBLIC_RELATIONS', title: 'Vice President Public Relations', name: 'Swaathy Sahaana' },
  { position: 'SECRETARY', title: 'Secretary', name: 'Ashleenin Shamma' },
  { position: 'TREASURER', title: 'Treasurer', name: 'Boomika' },
  { position: 'SERGEANT_AT_ARMS', title: 'Sergeant at Arms', name: 'Kalvin Paul' },
] as const;

/**
 * What each club officer does, keyed by position. Standard Toastmasters club officer duties, not claims about what any
 * one person has done. Based on the Club Constitution for Clubs of Toastmasters International, Article VII "Duties of
 * Officers" (toastmasters.org/Membership/Leadership/governing-documents), checked 2026-12-22, and the club's brief.
 * Only the positions the club actually has are shown; a role missing here simply shows without a description.
 */
export const OFFICER_ROLES: Record<string, { summary: string; points: string[] }> = {
  PRESIDENT: {
    summary: 'The club’s chief executive officer, responsible for fulfilling the club’s mission and for the general supervision of how the club runs.',
    points: ['Chairs club meetings and Club Executive Committee meetings', 'Appoints committees and gives direction to the officer team', 'Represents the club on the Area and District Councils'],
  },
  VP_EDUCATION: {
    summary: 'The second-ranking officer, responsible for planning, organising and directing a club programme that meets the educational needs of every member.',
    points: ['Plans meeting schedules and speaking opportunities', 'Helps members progress towards their communication and leadership goals', 'Chairs the Club Education Committee'],
  },
  VP_MEMBERSHIP: {
    summary: 'The third-ranking officer, responsible for a programme that keeps members with the club and grows its membership.',
    points: ['Welcomes guests and encourages them to join', 'Works to retain and engage existing members', 'Chairs the Club Membership Committee'],
  },
  VP_PUBLIC_RELATIONS: {
    summary: 'Develops and directs the club’s publicity, keeping members and the wider public informed about the club and Toastmasters International.',
    points: ['Promotes the club to the wider community', 'Looks after the club’s online presence and social media', 'Chairs the Club Public Relations Committee'],
  },
  SECRETARY: {
    summary: 'Responsible for the club’s records and correspondence, and the custodian of its charter, constitution and official documents.',
    points: ['Keeps the record of club and executive committee meetings', 'Maintains the membership roster and reports changes to Toastmasters International', 'Sends the notices of club meetings'],
  },
  TREASURER: {
    summary: 'Responsible for the club’s financial policies, procedures and controls.',
    points: ['Receives and pays out club funds with the club’s approval', 'Pays the club’s dues to Toastmasters International when they fall due', 'Keeps accurate accounts and reports to the club every quarter'],
  },
  SERGEANT_AT_ARMS: {
    summary: 'Responsible for the club’s property, for preparing the meeting room and for hospitality at every meeting.',
    points: ['Prepares the venue, equipment and materials', 'Welcomes members and guests', 'Chairs the Club Social and Reception Committee'],
  },
  IMMEDIATE_PAST_PRESIDENT: {
    summary: 'Gives advice and counsel to the President, bringing experience and continuity to the officer team.',
    points: ['Supports the President and officers when asked', 'Chairs the Club Leadership Committee'],
  },
};

/** The club's address as supplied by the club. */
export const CAMPUS = {
  lines: ['Rathinam Toastmasters Club', 'Rathinam Techzone Campus', 'Pollachi Road, Eachanari', 'Coimbatore, Tamil Nadu 641021, India'],
};
