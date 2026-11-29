/* Compiled 30 Nov 2026 from live listings (Unstop, Devpost, Internshala, Hack4Hack, insiderOne, techsnap)
   and the official ICPC India sites. Deadlines can be extended: always confirm on the organiser's page.
   t: hackathon | icpc | contest   s/e: event start/end   d: registration (or submission) deadline
   tba: finale date not announced   rec: recurring, no fixed date */
const UN = ['Unstop', 'https://unstop.com/hackathons'];
const DP = ['Devpost', 'https://devpost.com/hackathons'];
const IS = ['Internshala', 'https://internshala.com/competitions/'];
const H4 = ['Hack4Hack', 'https://hack4hack.com/hackathons-december-2026'];
const IO = ['insiderOne', 'https://www.insiderone.in/hackathons'];
const TS = ['techsnap', 'https://techsnap.in/hackathons/december-2026'];
const EN = ['eventnews.in', 'https://eventnews.in/upcoming-hackathons-in-india-2026/'];
const ev = (src, o) => ({ v: src[0], u: src[1], m: 'Online', f: 'Free', ...o });

export const EVENTS = [
  ev(TS, { id: 'national-online', t: 'hackathon', n: 'National Online Hackathon 2026', o: 'Listed on techsnap', d: '2026-12-01', i: 'Free national-level online hackathon. Closes first, so register today.' }),
  ev(DP, { id: 'buildhybridai', t: 'hackathon', n: '#BuildHybridAI 2026', o: 'Google', d: '2026-12-01', i: 'Google-hosted build challenge on Devpost for hybrid AI apps.' }),
  ev(IS, { id: 'kiroween', t: 'hackathon', n: 'Kiroween 2026: Kiro Hackathon', o: 'Kiro (via Internshala)', d: '2026-12-01', i: 'Build with the Kiro AI coding tool in this themed hackathon.' }),
  ev(IS, { id: 'jiocoder', t: 'hackathon', n: 'JioCoder Hackathon 2026', o: 'Listed on Internshala', d: '2026-12-01', i: 'Open hackathon listed on Internshala. Check the page for the problem tracks.' }),
  ev(UN, { id: 'hackera', t: 'hackathon', n: 'Hack Era 2.0', o: 'Erazone (via Unstop)', d: '2026-12-01', i: 'Second edition of Erazone’s open hackathon.' }),
  ev(TS, { id: 'codecrafters', t: 'hackathon', n: 'CodeCrafters India 2026', o: 'HackWithPune (via Unstop)', d: '2026-12-02', s: '2026-12-03', e: '2026-12-14', i: 'National online hackathon. Registration closes 2 Dec at 6:30 PM IST; teams of 1 to 6.' }),
  ev(UN, { id: 'codeastra', t: 'hackathon', n: 'CodeAstra India 2026', o: 'WeCodeCoders (via Unstop)', d: '2026-12-02', i: 'National hackathon. One source lists 3 Dec as the date, so confirm on Unstop.' }),
  ev(H4, { id: 'ml-challenge', t: 'contest', n: 'ML Challenge (Datathon)', o: 'Hack4Hack', d: '2026-12-02', pr: '₹1 lakh', i: 'Two 24-hour machine-learning rounds. Solo or teams of up to 4; students and professionals, any country.' }),
  ev(H4, { id: 'pixelcraft', t: 'contest', n: 'Pixelcraft 2026: UI/UX Design Challenge', o: 'Hack4Hack', d: '2026-12-02', s: '2026-12-06', pr: '₹50,000 + Figma Pro', i: 'Redesign everyday Indian apps in Figma, React or HTML. Live finale on Sun 6 Dec.' }),
  ev(TS, { id: 'clash', t: 'hackathon', n: 'Clash of Commits', o: 'VIT Chennai', m: 'On-site', p: 'Kelambakkam, Chennai', s: '2026-12-04', pr: '₹1 lakh', i: 'In-person college hackathon at VIT Chennai.' }),
  ev(TS, { id: 'udaya', t: 'hackathon', n: 'UDAYA 2.0', o: 'Dayananda Sagar College of Engineering', m: 'On-site', p: 'Kumaraswamy Layout, Bengaluru', s: '2026-12-04', i: 'In-person hackathon in Bengaluru. Free entry.' }),
  ev(EN, { id: 'mnitj', t: 'hackathon', n: 'MNIT Jaipur Student Hackathon 2026', o: 'MNIT Jaipur (MIIC)', m: 'On-site', p: 'Jaipur', d: '2026-12-05', i: 'Only for MNIT Jaipur students; registration needs an institute email. Deadline was extended to 5 Dec.' }),
  ev(IO, { id: 'buildathon', t: 'hackathon', n: 'Buildathon 1.0', o: 'Buildathon 1.0', d: '2026-12-06', s: '2026-12-12', e: '2026-12-13', pr: '₹50,000 + $100 Claude Code credits (top 3)', i: 'Round 1 is a free PPT in any sector. Shortlisted teams build for 8 hours on 12 Dec and present on 13 Dec.' }),
  ev(IO, { id: 'novastark', t: 'hackathon', n: 'NovaStark Hacks 2026', o: 'NovaStark Hacks', d: '2026-12-07', pr: '₹2.7 lakh+', i: '100% online, free, with a round-1 screening.' }),
  ev(IO, { id: 'apex-ctf', t: 'contest', n: 'Apex CTF', o: 'SVPCET, Nagpur', d: '2026-12-07', pr: '₹5 lakh', i: 'Capture-the-flag security contest. Free to enter.' }),
  ev(IO, { id: 'parallax', t: 'hackathon', n: 'Parallax Hackathon 2026', o: 'Invoqe', d: '2026-12-07', i: 'Open online hackathon, free to enter.' }),
  ev(IO, { id: 'hackday-dec', t: 'hackathon', n: 'Hackday Dec', o: 'TrishulX', d: '2026-12-11', i: 'Online hackday with an AI/ML focus.' }),
  ev(IO, { id: 'opencode', t: 'hackathon', n: 'OpenCode 2026', o: 'IIIT Allahabad', d: '2026-12-13', pr: '₹80,000', i: 'Open to JavaScript, TypeScript, Python and Java builders.' }),
  ev(DP, { id: 'innovateher', t: 'hackathon', n: 'InnovateHER Hackathon', o: 'Girls Who Code', d: '2026-12-13', i: 'Women-focused hackathon on Devpost.' }),
  ev(H4, { id: 'pitch-2026', t: 'hackathon', n: 'Pitch 2026', o: 'Pitch 2026', d: '2026-12-13', pr: '₹3.5 lakh + funding chance', i: 'Pitching competition for student innovators and early-stage startups. ₹1.75 lakh per track and a ₹20 lakh funding opportunity.' }),
  ev(IO, { id: 'buildfest', t: 'hackathon', n: 'BUILDFEST 2026', o: 'Learnix Labs', d: '2026-12-14', i: 'National student hackathon, free online.' }),
  ev(IO, { id: 'hirevein', t: 'hackathon', n: 'HireveinAI Ideathon 2026', o: 'HireveinAI Innovations', d: '2026-12-15', pr: '₹10,000', i: 'Ideathon for AI/ML and UI/UX ideas.' }),
  ev(IO, { id: 'atlas', t: 'hackathon', n: 'ATLAS Hackathon 2026: Prompt to Product', o: 'ATLAS SkillTech University', d: '2026-12-15', pr: '₹56.8 lakh', i: 'AI/ML and UI/UX build challenge with a very large listed prize pool.' }),
  ev(IO, { id: 'nurn', t: 'hackathon', n: 'Nurn 2026', o: 'PSIT, Kanpur', d: '2026-12-15', i: 'National innovation and technology challenge.' }),
  ev(TS, { id: 'codewarriors', t: 'hackathon', n: 'CodeWarriors India 2026', o: 'National hackathon', d: '2026-12-17', i: 'Students only, teams of up to 6.' }),
  ev(DP, { id: 'ryze', t: 'hackathon', n: 'Ryze Hacks 2026', o: 'Ryze', d: '2026-12-18', pr: '₹2.7 lakh', i: 'Online hackathon on Devpost.' }),
  ev(EN, { id: 'chainshift', t: 'hackathon', n: 'ChainShift 2026: Web3 Hackathon', o: 'ChainShift', d: '2026-12-16', s: '2026-12-18', e: '2026-12-27', f: 'Free (₹999/team for Round 2)', i: 'Build 18 to 26 Dec, pitch 27 Dec, results 30 Dec. Sponsor-track prizes announced 2 to 5 Dec.' }),
  ev(EN, { id: 'hackpulse', t: 'hackathon', n: 'HackPulse', o: 'HackPulse', m: 'Hybrid', d: '2026-12-20', i: 'Team registration closes 20 Dec; idea submission closes 25 Dec.' }),
  ev(DP, { id: '305codefest', t: 'hackathon', n: '305 CodeFest: December 2026', o: 'ColorStack at FIU', d: '2026-12-31', i: 'Open online CodeFest on Devpost.' }),
  { id: 'sih-2026', t: 'hackathon', n: 'Smart India Hackathon 2026: Grand Finale', o: 'Ministry of Education Innovation Cell + AICTE', v: 'sih.gov.in', u: 'https://sih.gov.in/', m: 'On-site', p: 'Nodal centres across India', tba: true, d: '2026-10-09', f: 'Free', pr: 'Government-backed awards', i: '36-hour non-stop finale in December 2026. Idea submission closed on 9 Oct, and exact finale dates are not published yet.' },
  { id: 'icpc-kanpur', t: 'icpc', n: 'ICPC Kanpur Regional 2026 (onsite)', o: 'ICPC Asia West · Kanpur', v: 'kanpur.indiaicpc.in', u: 'https://kanpur.indiaicpc.in/', m: 'On-site', p: 'Kanpur, Gandhinagar, Pune', d: '2026-09-25', s: '2026-12-22', e: '2026-12-23', f: '₹4,500 per team (onsite)', i: 'Teams of 3 plus a coach. Registration closed; the online preliminary ran on 3 Oct.' },
  { id: 'icpc-amritapuri', t: 'icpc', n: 'ICPC Amritapuri Regional 2026 (onsite)', o: 'ICPC Asia West · Amrita', v: 'amritaicpc.in', u: 'https://amritaicpc.in/', m: 'On-site', p: 'Kollam, Bengaluru, Coimbatore, Mysuru', d: '2026-09-25', s: '2027-01-01', e: '2027-01-02', f: '₹1,500 per team (preliminary)', pr: '₹3 lakh pool · 350+ onsite slots', i: 'Registration closed. Onsite shortlist was due by 15 Oct; 20 slots are reserved for women teams.' },
  { id: 'icpc-westcont', t: 'icpc', n: 'ICPC Asia West Continent Championship', o: 'ICPC Asia West', v: 'wc.indiaicpc.in', u: 'https://wc.indiaicpc.in/', m: 'On-site', p: 'By invitation', s: '2027-03-20', e: '2027-03-21', f: 'Invite only', i: 'Top teams from the regional sites (Amritapuri, Chennai, Kanpur, Mathura and others) qualify for the World Finals path.' },
  { id: 'lc-weekly', t: 'contest', rec: true, n: 'LeetCode Weekly and Biweekly Contests', o: 'LeetCode', v: 'LeetCode', u: 'https://leetcode.com/contest/', m: 'Online', f: 'Free', i: 'Standing contests every week. Good practice before ICPC rounds.' },
  { id: 'cf-rounds', t: 'contest', rec: true, n: 'Codeforces Rounds', o: 'Codeforces', v: 'Codeforces', u: 'https://codeforces.com/contests', m: 'Online', f: 'Free', i: 'Rated rounds several times a month. Check the contest page for the next start time.' },
  { id: 'cc-starters', t: 'contest', rec: true, n: 'CodeChef Starters', o: 'CodeChef', v: 'CodeChef', u: 'https://www.codechef.com/contests', m: 'Online', f: 'Free', i: 'Weekly rated contests for all levels.' },
];
