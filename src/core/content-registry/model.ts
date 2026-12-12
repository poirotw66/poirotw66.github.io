export type ContentType =
  | 'blog'
  | 'paperReading'
  | 'projects'
  | 'paths'
  | 'decisions'
  | 'glossary'
  | 'pages'
  | 'experiments'
  | 'slides'
  | 'notes';
export interface Resource {
  type: ContentType;
  title: string;
  description: string;
  url: string;
  date: string;
  tags: string[];
  category: string;
}
export type Relation =
  | 'article'
  | 'paper'
  | 'project'
  | 'experiment'
  | 'term'
  | 'neighbor'
  | 'step'
  | 'topic'
  | 'slide'
  | 'note'
  | 'milestone'
  | 'citation'
  | 'peer';
export interface Edge {
  target: string;
  kind: Relation;
  reverse: boolean;
}
export const resourceId = (url: string) => url.replace(/^\/en\//, '/');
export function createRegistry(items: Resource[]) {
  const nodes = new Map<string, Resource>();
  const edges = new Map<string, Edge[]>();
  for (const item of items) {
    const id = resourceId(item.url);
    if (!item.title.trim() || !/^\/(?!\/)/.test(id) || nodes.has(id))
      throw Error('Invalid or duplicate content ID: ' + id);
    nodes.set(id, item);
    edges.set(id, []);
  }
  function requireNode(id: string) {
    const node = nodes.get(id);
    if (!node) throw Error('Unknown content ID: ' + id);
    return node;
  }
  function connect(from: string, to: string, kind: Relation) {
    if (from === to || !nodes.has(from) || !nodes.has(to))
      throw Error('Invalid ' + kind + ' relation: ' + from + ' → ' + to);
    function add(id: string, target: string, reverse: boolean) {
      const links = edges.get(id)!;
      if (!links.some((link) => link.target === target && link.kind === kind && link.reverse === reverse))
        links.push({ target, kind, reverse });
    }
    add(from, to, false);
    add(to, from, true);
  }
  function related(id: string, kind?: Relation) {
    requireNode(id);
    const ids = new Set(
      edges
        .get(id)!
        .filter((e) => !kind || (!e.reverse && e.kind === kind))
        .map((e) => e.target),
    );
    return [...ids].map(requireNode);
  }
  // For readings without editorial links, prefer rare shared tags over broad labels.
  function tagMatch(id: string) {
    const source = requireNode(id);
    if (!source.tags.length || !['paperReading', 'blog', 'decisions'].includes(source.type)) return;
    const peers = items.filter((r) => r !== source && ['paperReading', 'blog', 'decisions'].includes(r.type));
    const weights = new Map(
      source.tags.map((tag) => [tag, 1 / (1 + peers.filter((r) => r.tags.includes(tag)).length)]),
    );
    const score = (item: Resource) => item.tags.reduce((n, tag) => n + (weights.get(tag) ?? 0), 0);
    const best = peers.map((item) => ({ item, score: score(item) })).sort((a, b) => b.score - a.score)[0];
    return best?.score ? best.item : undefined;
  }
  // Keep direct links first. Allow one curated hop through a case, term or milestone.
  function next(id: string) {
    const direct = related(id);
    const extra = direct
      .filter((r) => ['projects', 'glossary', 'slides'].includes(r.type) || r.url.includes('/journey/#'))
      .flatMap((r) => related(resourceId(r.url)));
    const choices = [...direct, ...extra].filter((r) => resourceId(r.url) !== id);
    const order: ContentType[] = [
      'slides',
      'experiments',
      'projects',
      'paperReading',
      'paths',
      'notes',
      'glossary',
      'decisions',
      'blog',
    ];
    const results = order
      .flatMap((type) => choices.filter((item) => item.type === type).slice(0, 1))
      .slice(0, 5);
    if (results.length) return results;
    const match = tagMatch(id);
    return match ? [match] : [];
  }
  return { nodes, edges, connect, related, next, requireNode };
}
