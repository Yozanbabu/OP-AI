/* OPAI model resumes.
   These are OPAI-suggested SAMPLES for a software-engineering student, shaped around what each company is publicly known to value.
   They are NOT official templates of any company, and every name, number and project in them is made up.
   Users must replace all of it with their own real details. */

export const DISCLAIMER =
  'These are OPAI-suggested model resumes, not official templates of any company. Go through them, keep them updated, and use them at your own risk. You are responsible for every claim in the resume you send.';

const BASE = {
  name: 'Your Name',
  title: 'Software Engineering Intern',
  email: 'you@email.com',
  phone: '+91 98765 43210',
  location: 'City, India',
  links: 'github.com/yourname, linkedin.com/in/yourname',
  edu: [{ school: 'Your College', degree: 'B.Tech, Computer Science and Engineering', dates: '2022 - 2026', score: 'CGPA 8.5 / 10' }],
};

const mk = (o) => ({ ...BASE, ...o });

export const MODELS = [
  {
    id: 'google', name: 'Google', mono: 'G', accent: '#2F6FEB', tag: 'MAANG / FAANG',
    tagline: 'Impact at scale, backed by numbers and strong fundamentals.',
    lookFor: ['Impact stated with a measurable result', 'Strong data structures, algorithms and problem solving', 'Projects that deal with scale, reliability or hard design choices'],
    format: ['One page, one column, no photo or graphics', 'Write bullets as: Accomplished X, measured by Y, by doing Z', 'Put contests, ranks and open-source work near the end'],
    keywords: ['algorithms', 'data structures', 'distributed systems', 'c++', 'python', 'java', 'latency', 'scalability', 'system design', 'testing', 'grpc', 'gcp', 'linux'],
    voice: 'Solves hard problems with clean algorithms and measures the impact.',
    resume: mk({
      title: 'Software Engineering Intern',
      summary: 'Final-year CS student focused on algorithms, distributed systems and software that scales. Strong in data structures, with contest-style problem solving and two shipped projects.',
      skills: [
        { l: 'Languages', v: 'C++, Python, Java, JavaScript, SQL' },
        { l: 'Fundamentals', v: 'Data Structures, Algorithms, Operating Systems, Computer Networks, DBMS' },
        { l: 'Tools', v: 'Git, Linux, Docker, GCP, gRPC' },
      ],
      exp: [{
        role: 'Software Engineering Intern', org: 'Startup Name, Hyderabad', dates: 'Jun 2025 - Aug 2025',
        bullets: [
          'Reduced API p95 latency by 38% (410 ms to 255 ms) by adding Redis caching and batching database reads',
          'Cut nightly report runtime from 52 to 14 minutes by parallelizing the pipeline across 8 workers',
          'Shipped search autocomplete for 12K weekly users and measured a 9% click-through gain in an A/B test',
        ].join('\n'),
      }],
      projects: [
        { name: 'Distributed Key-Value Store', tech: 'Go, gRPC, Raft', bullets: [
          'Built a 3-node replicated store with Raft leader election that sustained 8K writes per second in local benchmarks',
          'Wrote a failure test harness that killed nodes at random and confirmed no acknowledged write was lost across 500 runs',
        ].join('\n') },
        { name: 'Campus Search Engine', tech: 'Python, Elasticsearch', bullets: [
          'Indexed 120K course and notice pages and ranked results with BM25, reaching 0.82 MRR on 200 hand-labelled queries',
        ].join('\n') },
      ],
      extras: ['Codeforces Specialist, peak rating 1520', 'Teaching assistant for Data Structures, 90 students'].join('\n'),
    }),
  },
  {
    id: 'amazon', name: 'Amazon', mono: 'A', accent: '#E58A00', tag: 'MAANG / FAANG',
    tagline: 'Ownership and results, written in the language of Leadership Principles.',
    lookFor: ['Ownership from problem to production', 'Deep dives into data and root causes', 'Delivering results, with cost and customer in mind'],
    format: ['Every bullet should end in a number', 'Show Ownership, Dive Deep, Deliver Results and Bias for Action in your examples', 'Keep each story ready for the STAR format in the interview'],
    keywords: ['ownership', 'aws', 'java', 'python', 'sql', 'dynamodb', 'lambda', 's3', 'sqs', 'ci/cd', 'testing', 'customer', 'oop', 'system design'],
    voice: 'Takes ownership, dives deep into the data and delivers measurable results for customers.',
    resume: mk({
      title: 'SDE Intern',
      summary: 'Computer Science student who owns problems end to end, from customer need to deployed service. Comfortable diving deep into data, measuring results and acting fast on well-scoped decisions.',
      skills: [
        { l: 'Languages', v: 'Java, Python, SQL, TypeScript' },
        { l: 'Cloud', v: 'AWS (EC2, S3, Lambda, DynamoDB, SQS), Docker' },
        { l: 'Core', v: 'Data Structures, OOP, System Design basics, Unit and Integration Testing' },
        { l: 'Tools', v: 'Git, Jenkins, Postman' },
      ],
      exp: [{
        role: 'SDE Intern', org: 'Startup Name, Bengaluru', dates: 'May 2025 - Jul 2025',
        bullets: [
          'Owned the order-status service from design to on-call and kept it above 99.9% uptime over 10 weeks',
          'Dived deep into 400 support tickets, found 3 root causes behind 70% of failures and fixed them, cutting repeat tickets by 45%',
          'Delivered the refund workflow 2 weeks early by cutting scope to the 3 cases that covered 90% of customer requests',
        ].join('\n'),
      }],
      projects: [
        { name: 'Serverless Expense Tracker', tech: 'AWS Lambda, DynamoDB, API Gateway, React', bullets: [
          'Built a serverless backend serving 1,200 monthly users at under $3 per month by right-sizing Lambda memory',
          'Added unit and integration tests reaching 88% coverage and a pipeline that deploys on every merge',
        ].join('\n') },
        { name: 'Delivery Route Optimizer', tech: 'Python, OR-Tools', bullets: [
          'Reduced simulated delivery distance by 17% against a nearest-neighbour baseline across 50 test routes',
        ].join('\n') },
      ],
      extras: ['Led a 6-member team to 1st place among 120 teams at a college hackathon, after interviewing 15 users first', 'AWS Cloud Practitioner certified'].join('\n'),
    }),
  },
  {
    id: 'microsoft', name: 'Microsoft', mono: 'M', accent: '#0E9F6E', tag: 'Big Tech',
    tagline: 'Growth mindset, teamwork and software people of every ability can use.',
    lookFor: ['Learning quickly and applying it', 'Working across design, test and product', 'Care for accessibility, quality and customers'],
    format: ['Name the people you worked with: design, QA, product', 'Show something you learned fast and then shipped', 'Open source and community work counts, so list it'],
    keywords: ['c#', '.net', 'typescript', 'azure', 'collaboration', 'accessibility', 'testing', 'github actions', 'cosmos db', 'rest', 'oop', 'sql', 'growth mindset'],
    voice: 'Learns fast, collaborates across teams and builds accessible, reliable software.',
    resume: mk({
      title: 'Software Engineering Intern',
      summary: 'Computer Science student who learns fast, works well across teams and cares about building accessible, reliable software for a wide range of users.',
      skills: [
        { l: 'Languages', v: 'C#, TypeScript, Python, C++' },
        { l: 'Platforms', v: '.NET, Azure (App Service, Functions, Cosmos DB), VS Code extensions' },
        { l: 'Core', v: 'Data Structures, OOP, Operating Systems, SQL, REST APIs' },
        { l: 'Tools', v: 'Git, GitHub Actions, Docker' },
      ],
      exp: [{
        role: 'Software Engineering Intern', org: 'Company Name, Pune', dates: 'Jun 2025 - Aug 2025',
        bullets: [
          'Collaborated with design and QA to ship keyboard and screen-reader support, fixing 24 accessibility issues from an audit',
          'Learned C# and .NET in two weeks and delivered a REST endpoint that now serves 5K requests per day',
          'Wrote 60 unit tests and a GitHub Actions workflow that cut regression bugs found at release by 30%',
        ].join('\n'),
      }],
      projects: [
        { name: 'Study Timer for VS Code', tech: 'TypeScript, VS Code API', bullets: [
          'Published an extension with 1,100 installs and a 4.6 rating, and shipped 9 features requested in GitHub issues',
        ].join('\n') },
        { name: 'Azure Notes Sync', tech: 'C#, Azure Functions, Cosmos DB', bullets: [
          'Built a sync API with conflict resolution that keeps notes consistent across 3 devices, tested with 200 simulated concurrent edits',
        ].join('\n') },
      ],
      extras: ['Open source: 4 merged pull requests to popular developer tools', 'Mentored 15 juniors in the campus coding club'].join('\n'),
    }),
  },
  {
    id: 'meta', name: 'Meta', mono: 'M', accent: '#7C5CFF', tag: 'MAANG / FAANG',
    tagline: 'Move fast, ship, and show the impact on real users.',
    lookFor: ['Products shipped to real users', 'Impact measured with product metrics', 'Speed of execution without breaking quality'],
    format: ['Lead with what you shipped and the metric that moved', 'Use user counts, retention, load time and engagement numbers', 'Keep it to one page with tight bullets'],
    keywords: ['react', 'react native', 'javascript', 'typescript', 'graphql', 'python', 'c++', 'a/b testing', 'redis', 'postgresql', 'websockets', 'performance', 'retention', 'scale'],
    voice: 'Ships quickly, measures impact and builds for large numbers of users.',
    resume: mk({
      title: 'Software Engineer Intern',
      summary: 'Product-minded CS student who ships quickly, measures impact and builds for large numbers of users. Experience with React, backend services and A/B experiments.',
      skills: [
        { l: 'Languages', v: 'JavaScript, TypeScript, Python, C++, SQL' },
        { l: 'Frontend', v: 'React, React Native, GraphQL, CSS' },
        { l: 'Backend', v: 'Node.js, PostgreSQL, Redis, WebSockets' },
        { l: 'Tools', v: 'Git, Jest, Docker, A/B testing' },
      ],
      exp: [{
        role: 'Software Engineer Intern', org: 'Startup Name, Mumbai', dates: 'May 2025 - Jul 2025',
        bullets: [
          'Shipped a redesigned onboarding flow to 30K users and lifted day-7 retention from 31% to 38% in an A/B test',
          'Cut feed load time by 42% by moving to GraphQL pagination and lazy-loading images',
          'Built a real-time notification service on WebSockets and Redis that delivers in under 200 ms to 5K concurrent users',
        ].join('\n'),
      }],
      projects: [
        { name: 'Campus Social App', tech: 'React Native, Node.js, PostgreSQL', bullets: [
          'Launched to 2,500 students in 3 weeks and reached 600 daily active users in the first month',
          'Added a ranked feed using engagement signals, raising average session length by 25%',
        ].join('\n') },
        { name: 'Link Preview Service', tech: 'TypeScript, Redis', bullets: [
          'Handled 300 requests per second with a 94% cache hit rate on a single small server',
        ].join('\n') },
      ],
      extras: ['1st place among 90 teams at a 24-hour hackathon', 'Writes a developer blog with 8K monthly readers'].join('\n'),
    }),
  },
  {
    id: 'apple', name: 'Apple', mono: 'A', accent: '#6B7280', tag: 'MAANG / FAANG',
    tagline: 'Craft, detail, performance and privacy, in a short and polished page.',
    lookFor: ['Care for the small details and polish', 'Performance work: speed, memory and battery', 'Respect for privacy and for how the product feels'],
    format: ['Short, calm and precise: fewer bullets, each one sharp', 'Mention the platform and tools you know deeply', 'Show before and after numbers for performance work'],
    keywords: ['swift', 'swiftui', 'uikit', 'objective-c', 'c', 'c++', 'core data', 'instruments', 'xcode', 'performance', 'memory', 'accessibility', 'privacy', 'operating systems'],
    voice: 'Cares about craft, performance and privacy, and sweats the small details.',
    resume: mk({
      title: 'iOS Software Engineering Intern',
      summary: 'CS student who sweats the small details: performance, polish and privacy. Builds iOS apps in Swift and thinks hard about how every interaction feels.',
      skills: [
        { l: 'Languages', v: 'Swift, C, C++, Python, Objective-C (basic)' },
        { l: 'Apple platforms', v: 'SwiftUI, UIKit, Core Data, Combine, XCTest' },
        { l: 'Core', v: 'Data Structures, Operating Systems, Computer Architecture, Memory Management' },
        { l: 'Tools', v: 'Xcode, Instruments, Git, Figma' },
      ],
      exp: [{
        role: 'iOS Developer Intern', org: 'Company Name, Chennai', dates: 'Jun 2025 - Aug 2025',
        bullets: [
          'Cut app launch time from 2.4 s to 1.3 s by profiling with Instruments and deferring non-critical work',
          'Reduced crashes by 60% by fixing 11 memory-management issues found with Instruments',
          'Implemented Dynamic Type, VoiceOver and dark mode across 14 screens to match the design spec',
        ].join('\n'),
      }],
      projects: [
        { name: 'Offline-First Notes App', tech: 'Swift, SwiftUI, Core Data, CloudKit', bullets: [
          'Designed on-device storage and sync so the app works fully offline, with no third-party analytics collecting user data',
          'Reached 60 fps scrolling on a 5,000-note library by optimizing list rendering',
        ].join('\n') },
        { name: 'Mini Unix Shell', tech: 'C', bullets: [
          'Implemented pipes, redirection and job control, with 40 tests passing and zero leaks under Valgrind',
        ].join('\n') },
      ],
      extras: ['1 app published on the App Store with a 4.8 rating', 'Winner, college app design contest'].join('\n'),
    }),
  },
  {
    id: 'netflix', name: 'Netflix', mono: 'N', accent: '#E5484D', tag: 'MAANG / FAANG',
    tagline: 'Sound judgment, data-driven decisions and high-impact work.',
    lookFor: ['Good decisions made with incomplete information', 'Data and experiments behind your choices', 'Honest, clear communication and ownership'],
    format: ['Fewer, higher-impact bullets rather than a long list', 'Explain a decision you made and why, including one that failed', 'Show data, streaming or experimentation work if you have it'],
    keywords: ['python', 'java', 'sql', 'kafka', 'spark', 'airflow', 'aws', 'a/b testing', 'statistics', 'pandas', 'recommendation', 'streaming', 'data pipeline', 'experimentation'],
    voice: 'Makes sound decisions with data, shares context openly and owns the outcome.',
    resume: mk({
      title: 'Software / Data Engineering Intern',
      summary: 'CS student who makes good decisions with incomplete information, shares context openly and owns outcomes. Experience with data pipelines, experiments and recommendation models.',
      skills: [
        { l: 'Languages', v: 'Python, Java, SQL, JavaScript' },
        { l: 'Data and infra', v: 'Kafka, Spark, Airflow, PostgreSQL, AWS' },
        { l: 'Experimentation', v: 'A/B testing, Statistics, pandas, SciPy' },
        { l: 'Tools', v: 'Git, Docker, Grafana' },
      ],
      exp: [{
        role: 'Data Engineering Intern', org: 'Startup Name, Gurugram', dates: 'May 2025 - Jul 2025',
        bullets: [
          'Designed an event pipeline on Kafka and Spark that processes 2M events per day and cut data delay from 6 hours to 15 minutes',
          'Ran 4 A/B tests on recommendation ranking, shipped the 1 winner (+6% watch time) and documented why the other 3 failed',
          'Wrote a one-page decision memo that led the team to drop a planned rebuild and saved about 3 engineer-weeks',
        ].join('\n'),
      }],
      projects: [
        { name: 'Video Streaming Simulator', tech: 'Python, FFmpeg, HLS', bullets: [
          'Built adaptive bitrate selection that cut simulated rebuffering by 35% on throttled networks',
        ].join('\n') },
        { name: 'Movie Recommender', tech: 'Python, PyTorch', bullets: [
          'Trained a matrix factorization model on 1M ratings that beat a popularity baseline by 14% on NDCG@10',
        ].join('\n') },
      ],
      extras: ['Gave 3 tech talks to 100+ students, including one on lessons from a failed project'].join('\n'),
    }),
  },
];

export const ROLES = [
  { id: 'sde', label: 'Software Engineer (SDE)', kw: ['data structures', 'algorithms', 'system design', 'git', 'testing', 'rest', 'sql', 'oop'] },
  { id: 'frontend', label: 'Frontend Engineer', kw: ['javascript', 'typescript', 'react', 'html', 'css', 'accessibility', 'performance', 'testing'] },
  { id: 'backend', label: 'Backend Engineer', kw: ['rest', 'sql', 'postgresql', 'redis', 'docker', 'microservices', 'api', 'system design'] },
  { id: 'fullstack', label: 'Full-stack Engineer', kw: ['react', 'node.js', 'rest', 'sql', 'docker', 'git', 'typescript', 'testing'] },
  { id: 'data', label: 'Data / ML Engineer', kw: ['python', 'sql', 'pandas', 'machine learning', 'pytorch', 'spark', 'statistics', 'a/b testing'] },
  { id: 'mobile', label: 'Mobile Engineer', kw: ['swift', 'kotlin', 'react native', 'android', 'ios', 'performance', 'ui', 'testing'] },
];

/* Skills and phrases the analyser looks for in a job description. */
export const TECH = [
  'python', 'java', 'javascript', 'typescript', 'c++', 'c#', 'c', 'go', 'golang', 'rust', 'kotlin', 'swift', 'objective-c', 'scala', 'ruby', 'php', 'sql', 'nosql', 'bash',
  'react', 'react native', 'angular', 'vue', 'next.js', 'node.js', 'express', 'django', 'flask', 'spring', 'spring boot', '.net', 'graphql', 'rest', 'grpc', 'html', 'css', 'swiftui', 'uikit', 'android', 'ios',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'ci/cd', 'github actions', 'linux', 'git', 'lambda', 's3', 'dynamodb', 'sqs', 'cosmos db', 'microservices',
  'postgresql', 'mysql', 'mongodb', 'redis', 'kafka', 'spark', 'airflow', 'elasticsearch', 'hadoop', 'snowflake',
  'machine learning', 'deep learning', 'pytorch', 'tensorflow', 'pandas', 'numpy', 'scikit-learn', 'nlp', 'computer vision', 'statistics', 'a/b testing', 'llm',
  'data structures', 'algorithms', 'system design', 'distributed systems', 'operating systems', 'computer networks', 'dbms', 'oop', 'design patterns', 'multithreading', 'concurrency',
  'testing', 'unit testing', 'debugging', 'performance', 'scalability', 'latency', 'accessibility', 'security', 'api', 'agile', 'scrum', 'figma', 'xcode', 'websockets',
];

export const STRONG_VERBS = [
  'Accelerated', 'Analyzed', 'Architected', 'Automated', 'Boosted', 'Built', 'Collaborated', 'Created', 'Cut', 'Debugged', 'Delivered', 'Deployed', 'Designed', 'Developed', 'Drove',
  'Engineered', 'Established', 'Examined', 'Implemented', 'Improved', 'Increased', 'Integrated', 'Launched', 'Led', 'Mentored', 'Migrated', 'Optimized', 'Organized', 'Owned', 'Parallelized',
  'Published', 'Reduced', 'Refactored', 'Researched', 'Resolved', 'Scaled', 'Shipped', 'Simplified', 'Streamlined', 'Tested', 'Trained', 'Wrote', 'Won', 'Coordinated', 'Dived', 'Learned',
  'Ran', 'Saved', 'Added', 'Reached', 'Handled', 'Indexed', 'Applied', 'Contributed', 'Gave', 'Fixed', 'Stabilized', 'Hardened', 'Replaced', 'Raised', 'Lifted', 'Documented', 'Presented',
  'Experimented', 'Maintained', 'Measured', 'Modeled', 'Prototyped', 'Rebuilt', 'Rewrote', 'Secured', 'Taught', 'Validated', 'Verified', 'Visualized',
];

export const VERB_BY_THEME = [
  [/faster|latency|reduc|cut|improv|optimi|speed|slow|cost|time|load/i, ['Reduced', 'Optimized', 'Accelerated', 'Streamlined', 'Cut']],
  [/team|led|manage|mentor|organi|club|coordinat|member/i, ['Led', 'Coordinated', 'Mentored', 'Organized', 'Drove']],
  [/test|bug|fix|crash|issue|debug|error/i, ['Resolved', 'Debugged', 'Fixed', 'Stabilized', 'Hardened']],
  [/model|data|analy|predict|train|dataset|accuracy/i, ['Analyzed', 'Trained', 'Modeled', 'Validated', 'Measured']],
  [/app|service|api|website|platform|tool|system|feature|backend|frontend|pipeline/i, ['Built', 'Developed', 'Designed', 'Engineered', 'Implemented']],
];
export const DEFAULT_VERBS = ['Built', 'Delivered', 'Designed', 'Led', 'Improved'];

/* weak opening -> replacement verb */
export const WEAK_START = [
  [/^responsible for\s+/i, 'Managed '], [/^worked on\s+/i, 'Built '], [/^worked with\s+/i, 'Collaborated with '], [/^helped (?:to |with |in )?/i, 'Supported '],
  [/^assisted (?:with |in )?/i, 'Supported '], [/^was involved in\s+/i, 'Contributed to '], [/^involved in\s+/i, 'Contributed to '], [/^participated in\s+/i, 'Contributed to '],
  [/^tasked with\s+/i, 'Delivered '], [/^duties included\s+/i, 'Delivered '], [/^in charge of\s+/i, 'Led '], [/^handled\s+/i, 'Managed '], [/^was part of\s+/i, 'Contributed to '],
  [/^part of\s+/i, 'Contributed to '], [/^made\s+/i, 'Built '], [/^did\s+/i, 'Delivered '],
];

export const BUZZ = ['team player', 'hard-working', 'hardworking', 'passionate', 'self-motivated', 'detail oriented', 'detail-oriented', 'go-getter', 'synergy', 'results-driven', 'fast learner', 'quick learner', 'excellent communication'];
