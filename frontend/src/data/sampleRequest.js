// A realistic, deliberately vague client message used by "Try Sample Request".
export const SAMPLE_REQUEST = `Hi! We run a small bakery and we need a website. Something modern and clean, like our Instagram page. People should be able to order cakes online. We'd also like a blog maybe, and we want it to work well on phones. Need it before Diwali if possible. Budget is flexible. Let me know what you need from us!`;

// The landing page demo marks up the same message. Each segment is plain text or
// one of: confirmed, unclear. (Missing information is not in the message, so it is
// listed beside it.)
export const SAMPLE_SEGMENTS = [
  { text: 'Hi! We run a small bakery and we ' },
  { text: 'need a website', kind: 'confirmed' },
  { text: '. ' },
  { text: 'Something modern and clean, like our Instagram page', kind: 'unclear' },
  { text: '. People should be able to ' },
  { text: 'order cakes online', kind: 'confirmed' },
  { text: '. We’d also like ' },
  { text: 'a blog maybe', kind: 'unclear' },
  { text: ', and we want it to ' },
  { text: 'work well on phones', kind: 'confirmed' },
  { text: '. ' },
  { text: 'Need it before Diwali if possible', kind: 'unclear' },
  { text: '. ' },
  { text: 'Budget is flexible', kind: 'unclear' },
  { text: '. Let me know what you need from us!' },
];

export const SAMPLE_MISSING = [
  'How cake orders are paid for',
  'Who writes the text and takes the photos',
  'Whether there is a domain and hosting',
];
