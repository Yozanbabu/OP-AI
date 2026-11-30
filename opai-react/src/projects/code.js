/* Prompt builder for the Projects page. Pure functions, no UI. */
/*https://chatgpt.com/


export const TOOLS = {
  Perplexity AI: { name: `Perplexity AI`, url: (q) => `https://www.perplexity.ai/?q=${encodeURIComponent(q)}` },


  claude: { name: 'Claude', url: (q) => `https://claude.ai/new?q=${encodeURIComponent(q)}` },
  chatgpt: { name: 'ChatGPT', url: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}` },
  gemini: { name: 'Gemini', url: () => 'https://gemini.google.com/app' },
};

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const GOALS = ['Learn', 'Resume project', 'Hackathon', 'Startup MVP', 'College submission'];
export const TIMES = ['A weekend', '1 week', '2 weeks', '1 month'];

/* Order = the order you should do them in. */
export const STEPS = [
  { id: 'plan', label: 'Plan', blurb: 'Scope, features and architecture', always: true },
  { id: 'db', label: 'Database', blurb: 'Schema, relations, seed data', opts: ['PostgreSQL', 'MySQL', 'MongoDB', 'Firebase Firestore', 'SQLite', 'Supabase', 'Redis'] },
  { id: 'backend', label: 'Backend', blurb: 'API, auth, validation, tests', opts: ['Node.js + Express', 'FastAPI (Python)', 'Django', 'Flask', 'Spring Boot', 'NestJS', 'Firebase Functions'] },
  { id: 'rag', label: 'AI / RAG', blurb: 'Ingest, embed, retrieve, answer', opts: ['LangChain', 'LlamaIndex', 'Chroma', 'pgvector', 'Pinecone', 'Qdrant', 'Claude API', 'OpenAI API', 'Gemini API', 'Ollama (local)'] },
  { id: 'frontend', label: 'Frontend', blurb: 'Pages, components, API client', opts: ['React + Vite', 'Next.js', 'Vue', 'React Native', 'Flutter', 'Plain HTML/CSS/JS', 'Tailwind CSS', 'shadcn/ui'] },
  { id: 'deploy', label: 'Deploy', blurb: 'Env, Docker, CI, hosting', opts: ['Vercel', 'Render', 'Railway', 'Docker', 'GitHub Actions', 'Firebase Hosting', 'AWS'] },
];

/* Which finished steps feed into which prompt. */
const FEEDS = { db: ['plan'], backend: ['plan', 'db'], rag: ['plan', 'db', 'backend'], frontend: ['plan', 'backend', 'rag'], deploy: ['plan', 'backend'] };

export const STARTERS = [
  { name: 'Campus Lost and Found', idea: 'A web app where students post lost or found items with photos, and get matched by category, place and date.', on: { db: ['PostgreSQL'], backend: ['FastAPI (Python)'], frontend: ['React + Vite', 'Tailwind CSS'], deploy: ['Vercel', 'Render'] } },
  { name: 'Study Buddy over my notes', idea: 'Upload lecture PDFs and ask questions. The answers come only from my notes, with page citations.', on: { db: ['pgvector'], backend: ['FastAPI (Python)'], rag: ['LangChain', 'Claude API'], frontend: ['Next.js'], deploy: ['Vercel', 'Railway'] } },
  { name: 'Hostel Expense Splitter', idea: 'Roommates add shared expenses and the app shows who owes whom, with simple settle-up.', on: { db: ['Firebase Firestore'], backend: ['Firebase Functions'], frontend: ['React Native'], deploy: ['Firebase Hosting'] } },
  { name: 'Placement Tracker', idea: 'Track company applications, rounds, deadlines and notes in one dashboard with reminders.', on: { db: ['MongoDB'], backend: ['Node.js + Express'], frontend: ['React + Vite'], deploy: ['Vercel', 'Render'] } },
  { name: 'Resume and JD Matcher', idea: 'Paste a resume and a job description. Get a match score, missing skills and rewrite suggestions.', on: { db: ['PostgreSQL'], backend: ['FastAPI (Python)'], rag: ['OpenAI API'], frontend: ['Next.js'], deploy: ['Vercel'] } },
];

export const newProject = (o = {}) => ({
  id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
  name: '', idea: '', level: 'Intermediate', goal: 'Resume project', time: '2 weeks', tool: 'claude', repo: '', extra: '',
  layers: { db: { on: true, picks: [], custom: '' }, backend: { on: true, picks: [], custom: '' }, rag: { on: false, picks: [], custom: '' }, frontend: { on: true, picks: [], custom: '' }, deploy: { on: true, picks: [], custom: '' } },
  out: {}, done: {},
  ...o,
});

export const stackOf = (p, id) => {
  const l = p.layers[id];
  if (!l || !l.on) return [];
  return [...l.picks, ...l.custom.split(',').map((s) => s.trim()).filter(Boolean)];
};

const stackLine = (p) => STEPS.filter((s) => !s.always && p.layers[s.id]?.on).map((s) => {
  const st = stackOf(p, s.id);
  return `- ${s.label}: ${st.length ? st.join(', ') : 'suggest the best fit for my level and goal, and say why'}`;
}).join('\n');

const TASK = {
  plan: [
    'Before anything else, ask me up to 5 short questions if the idea is vague. If it is clear, skip the questions.',
    'Then produce:',
    '1. The MVP feature list, split into Must have, Should have and Later.',
    '2. The main user flows, step by step.',
    '3. A simple architecture: how the layers talk to each other, in a short diagram made of text.',
    '4. A repo folder structure.',
    '5. A build order with a time estimate for each step that fits my timeline.',
    '6. The top 3 risks and how to avoid them.',
  ],
  db: [
    'Design the database for the MVP.',
    '1. Tables or collections, with every field, type and constraint.',
    '2. Relationships and indexes, and why each index exists.',
    '3. A runnable schema or migration script for the chosen database.',
    '4. Seed data of 5 to 10 realistic rows so I can test.',
    '5. The 5 most important queries the app will run.',
    'End with a section called SCHEMA SUMMARY: a compact list of tables and fields that I can paste into later prompts.',
  ],
  backend: [
    'Build the backend API for the MVP.',
    '1. Project structure and setup commands.',
    '2. Every endpoint with method, path, auth need, request body, response body and error cases.',
    '3. Input validation, one consistent error format, and auth if the plan needs it.',
    '4. Config through environment variables, with a .env.example file.',
    '5. Working code for the core endpoints, then tests for the 3 most important ones.',
    '6. How to run it locally.',
    'End with a section called API CONTRACT: all endpoints with example JSON requests and responses. I will paste this into the frontend prompt, so keep it exact.',
  ],
  rag: [
    'Build the AI retrieval (RAG) part of the project.',
    '1. Ingestion: how documents are loaded, cleaned, chunked (explain chunk size and overlap) and embedded, and where vectors are stored.',
    '2. Retrieval: top-k search, optional reranking, and how filters work.',
    '3. The answer prompt template. It must use only retrieved context, cite the source for each claim, and say "I do not know" when the context has no answer.',
    '4. Two endpoints, /ingest and /ask, with request and response JSON.',
    '5. Working code, then a small test set of 10 questions with expected sources so I can measure quality.',
    '6. Cost and speed notes, and the common failure cases.',
    'End with a section called RAG CONTRACT: the endpoint shapes for the frontend.',
  ],
  frontend: [
    'Build the frontend for the MVP.',
    '1. Pages, routes and components, with a short note on what each one does.',
    '2. State management and the data flow.',
    '3. A small API client that matches the contract below exactly.',
    '4. Loading, empty and error states for every screen.',
    '5. Responsive layout for mobile and desktop, and basic accessibility (labels, focus, contrast).',
    '6. Working code for the main screens, file by file.',
    'Ask me before you change anything in the API contract.',
  ],
  deploy: [
    'Help me ship the project.',
    '1. Environment variables for each service and where to set them.',
    '2. A Dockerfile and docker-compose for local runs, if Docker is in my stack.',
    '3. A CI workflow that installs, tests and builds on every push.',
    '4. Step-by-step deploy instructions for the hosts in my stack, using free tiers where possible.',
    '5. A production checklist: CORS, secrets, rate limits, logging, backups.',
    '6. A README with setup steps, screenshots to add, and a short architecture section that I can use in interviews.',
  ],
};

const ROLE = {
  plan: 'senior software architect and mentor',
  db: 'senior database engineer',
  backend: 'senior backend engineer',
  rag: 'AI engineer who builds retrieval systems',
  frontend: 'senior frontend engineer with a strong eye for UX',
  deploy: 'DevOps engineer',
};

export function buildPrompt(step, p, tool) {
  const s = STEPS.find((x) => x.id === step);
  const ctx = [
    `Project: ${p.name || '(not named yet)'}`,
    `Idea: ${p.idea || '(not written yet. Help me shape it.)'}`,
    `My level: ${p.level}. Goal: ${p.goal}. Time I have: ${p.time}.`,
    p.repo ? `Existing repo: ${p.repo} (ask me to paste the files you need)` : '',
    'Chosen stack:',
    stackLine(p),
    p.extra ? `Extra notes: ${p.extra}` : '',
  ].filter(Boolean).join('\n');
  const prev = (FEEDS[step] || []).filter((k) => (p.out[k] || '').trim()).map((k) => [STEPS.find((x) => x.id === k).label, p.out[k].trim()]);
  const mine = stackOf(p, step);
  const task = TASK[step];
  const rules = [
    `Teach me as you go: explain each decision in one or two lines, because I am at ${p.level.toLowerCase()} level.`,
    'Give complete, working code. No placeholders like "add logic here".',
    'Keep it MVP-sized. Say what you left out and why.',
    'If something is unclear, ask first instead of guessing.',
  ];
  const focus = s.always ? '' : mine.length ? `Use for this part: ${mine.join(', ')}.` : 'No tool chosen for this part: pick the best fit and explain why.';
  const format = 'Use clear headings and numbered steps. Put code in fenced code blocks, with the file path above each block.';

  if (tool === 'claude') {
    return [
      `<role>You are a ${ROLE[step]}.</role>`,
      `<project>\n${ctx}\n</project>`,
      ...prev.map(([l, t]) => `<${l.toLowerCase().replace(/[^a-z]+/g, '_')}_output>\n${t}\n</${l.toLowerCase().replace(/[^a-z]+/g, '_')}_output>`),
      `<task>\n${[focus, ...task].filter(Boolean).join('\n')}\n</task>`,
      `<rules>\n${rules.map((r) => `- ${r}`).join('\n')}\n</rules>`,
      `<output_format>\n${format}\n</output_format>`,
    ].join('\n\n');
  }
  if (tool === 'chatgpt') {
    return [
      `# Role\nYou are a ${ROLE[step]}.`,
      `## Project context\n${ctx}`,
      ...prev.map(([l, t]) => `## Output from the ${l} step\n${t}`),
      `## Task\n${[focus, ...task].filter(Boolean).join('\n')}`,
      `## Rules\n${rules.map((r) => `- ${r}`).join('\n')}`,
      `## Output format\n${format}`,
    ].join('\n\n');
  }
  return [
    `Persona: You are a ${ROLE[step]}.`,
    `Context:\n${ctx}`,
    ...prev.map(([l, t]) => `Earlier output (${l} step):\n${t}`),
    `Task:\n${[focus, ...task].filter(Boolean).join('\n')}`,
    `Constraints:\n${rules.map((r) => `* ${r}`).join('\n')}`,
    `Format:\n${format}`,
  ].join('\n\n');
}
