/** Executable examples for the portfolio only. v1 and v2 are fictional FAQ revisions. */
export const replayProjects = ['agentic-rag', 'teams-agent', 'teams-backoffice'] as const;
export type ReplayProject = typeof replayProjects[number];
export const hasReplay = (slug: string): slug is ReplayProject => replayProjects.some(id => id === slug);

export type RequestKind = 'where' | 'form' | 'vague' | 'unknown';
export type Fault = 'none' | 'job' | 'index' | 'history';
export type Consent = 'pending' | 'yes' | 'no';
export interface Fixture {
  request: RequestKind;
  fault: Fault;
  consent: Consent;
}

export const start: Fixture = { request: 'where', fault: 'none', consent: 'pending' };

export function replay({ request, fault, consent }: Fixture) {
  const published = fault === 'job' ? 'v1' : 'v2';
  // Simulate a stale match for the old phrasing only, or an old answer kept in the thread.
  const oldMatch = request === 'where' && fault === 'index';
  const route = request === 'vague' ? 'clarify' : request === 'form' ? 'faq' : 'hybrid';
  const citation = request === 'unknown' || route === 'clarify' ? null : oldMatch ? 'v1' : published;
  const answer = citation && (citation === 'v1' || fault === 'history' ? 'email' : 'online');
  const tickets = request === 'unknown' && consent === 'yes' ? 1 : 0;
  const outcome = route === 'clarify' ? 'clarify'
    : !citation ? (tickets ? 'created' : consent === 'no' ? 'cancelled' : 'confirm')
    : published !== 'v2' ? 'job'
    : citation !== published ? 'index'
    : answer !== 'online' ? 'history'
    : 'verified';
  return { published, route, citation, answer, tickets, outcome } as const;
}

export type Outcome = ReturnType<typeof replay>['outcome'];

type Check = { input: Fixture; expected: Outcome };
const checks: Record<ReplayProject, Check[]> = {
  'agentic-rag': [
    { input: start, expected: 'verified' },
    { input: { ...start, request: 'vague' }, expected: 'clarify' },
    { input: { ...start, fault: 'index' }, expected: 'index' },
  ],
  'teams-agent': [
    { input: start, expected: 'verified' },
    { input: { ...start, fault: 'job' }, expected: 'job' },
    { input: { ...start, fault: 'index' }, expected: 'index' },
    { input: { ...start, request: 'form', fault: 'index' }, expected: 'verified' },
    { input: { ...start, request: 'unknown' }, expected: 'confirm' },
    { input: { ...start, request: 'unknown', consent: 'no' }, expected: 'cancelled' },
    { input: { ...start, request: 'unknown', consent: 'yes' }, expected: 'created' },
    { input: { ...start, fault: 'history' }, expected: 'history' },
  ],
  'teams-backoffice': [
    { input: start, expected: 'verified' },
    { input: { ...start, fault: 'job' }, expected: 'job' },
    { input: { ...start, fault: 'index' }, expected: 'index' },
    { input: { ...start, request: 'form', fault: 'index' }, expected: 'verified' },
    { input: { ...start, fault: 'history' }, expected: 'history' },
  ],
};

export function runChecks(project: ReplayProject) {
  return checks[project].map(({ input, expected }) => {
    const actual = replay(input);
    if (actual.outcome !== expected) throw new Error(project + ': expected ' + expected + ', got ' + actual.outcome);
    return { input, expected, actual };
  });
}
