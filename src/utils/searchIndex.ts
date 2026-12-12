import { contentRegistry } from '../core/content-registry';
import type { Lang } from '../i18n/ui';
export type { Resource as SearchItem } from '../core/content-registry/model';

export async function getSearchItems(lang:Lang) {
  return [...(await contentRegistry(lang)).nodes.values()];
}
