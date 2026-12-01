/* Email styles, subject ideas and wording options for the IIT Mail page.
   Fields in {{double braces}} are filled per professor when the email is built. */

export const GREETINGS = ['Dear', 'Respected', 'Hello'];
export const CLOSINGS = ['Warm regards', 'Sincerely', 'Best regards', 'Thank you'];

export const DEF_SUBJECT = 'Research internship enquiry — {{sender}}';
export const DEF_BODY = `{{greeting}} {{short}},

I am {{sender}}, a {{year}} student at {{college}}. {{line}}

I would be grateful for a chance to work with your group as a research intern. I have attached my CV and can share my projects and code on request.

{{links}}

Thank you for your time and consideration.

{{closing}},
{{sender}}
{{college}}`;

export const PRESETS = [
  {
    id: 'balanced', label: 'Balanced', note: 'Friendly and complete',
    subject: DEF_SUBJECT, body: DEF_BODY,
  },
  {
    id: 'direct', label: 'Short & direct', note: 'Four lines, easy to read',
    subject: 'Research internship enquiry — {{sender}}',
    body: `{{greeting}} {{short}},

I am {{sender}}, a {{year}} student at {{college}}. {{line}}

Could I join your group as a research intern? My CV is attached.

{{links}}

{{closing}},
{{sender}}`,
  },
  {
    id: 'research', label: 'Research-focused', note: 'Leads with their area',
    subject: 'Interested in your {{area}} research — {{sender}}',
    body: `{{greeting}} {{short}},

I am {{sender}}, a {{year}} student at {{college}}, writing about your work in {{area}}. {{line}}

I am looking for a research internship where I can contribute to a real problem and learn how a research group works. I have attached my CV and can share my code and project reports on request.

{{links}}

Thank you for your time and consideration.

{{closing}},
{{sender}}
{{college}}`,
  },
  {
    id: 'project', label: 'Project-first', note: 'Shows what you built',
    subject: 'Internship enquiry: {{year}} student, {{college}}',
    body: `{{greeting}} {{short}},

My name is {{sender}} and I am a {{year}} student at {{college}}. {{line}}

I have been building projects in this area and would like to put that experience to work in your lab. {{links}}

My CV is attached. If there is an opening, even a small task or a reading project to begin with, I would be glad to start.

{{closing}},
{{sender}}`,
  },
  {
    id: 'formal', label: 'Formal', note: 'Traditional and polite',
    subject: 'Enquiry about a research internship — {{sender}}, {{college}}',
    body: `{{greeting}} {{short}},

I hope this message finds you well. I am {{sender}}, a {{year}} student at {{college}}. {{line}}

I am writing to ask whether your group has an opening for a research intern. I have attached my curriculum vitae for your consideration.

{{links}}

I would be grateful for any guidance you can offer.

{{closing}},
{{sender}}
{{college}}`,
  },
  {
    id: 'followup', label: 'Follow-up', note: 'For a reminder after a week',
    subject: 'Following up: research internship — {{sender}}',
    body: `{{greeting}} {{short}},

I wrote to you earlier about a research internship and wanted to follow up in case my email was missed. {{line}}

I remain very interested in working with your group. My CV is attached again for convenience.

{{links}}

Thank you for your time.

{{closing}},
{{sender}}
{{college}}`,
  },
];

export const SUBJECTS = [
  'Research internship enquiry — {{sender}}',
  'Summer research internship: {{sender}}, {{college}}',
  'Interested in your {{area}} research',
  'Internship application — {{year}}, {{college}}',
];

export const TOKENS = [
  ['short', 'Prof. surname'], ['name', 'Full name'], ['area', 'Research area'], ['line', 'Personal line'],
  ['sender', 'My name'], ['college', 'College'], ['year', 'Year'], ['links', 'Links'],
  ['greeting', 'Greeting'], ['closing', 'Closing'],
];

/* "Prof. Harsh Kasyap" -> "Prof. Kasyap". Without a title the full name is kept. */
export function shortName(name) {
  const m = name.match(/^(Prof|Dr)\.?\s+(.+)$/i);
  if (!m) return name;
  const last = m[2].trim().split(/\s+/).pop();
  return `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()}. ${last}`;
}

export const countWords = (t) => (t.trim().match(/\S+/g) || []).length;
