export type Copy = { zh: string; en: string };
export type DeckMetadata = Copy & {
  order: number;
  slug: string;
  project: string;
  lab: string;
  topics: string[];
  summary: Copy;
  prompt: Copy;
  answer: Copy;
  pages: { title: Copy; text: Copy }[];
};

export const pair = (zh: string, en: string): Copy => ({ zh, en });
export const page = (title: Copy, text: Copy) => ({ title, text });
