import { MONUMENTS_CORE } from './monumentsCore.js';
import { MONUMENTS_MORE } from './monumentsMore.js';

export const MONUMENTS = [...MONUMENTS_CORE, ...MONUMENTS_MORE];

export const CATEGORY_FILTERS = [
  { id: 'all', label: '全部古建', count: MONUMENTS.length },
  { id: 'tang', label: '唐构三殿', count: MONUMENTS.filter((m) => m.categories.includes('tang')).length },
  { id: 'topS', label: 'S级必拍', count: MONUMENTS.filter((m) => m.categories.includes('topS')).length },
  { id: 'pagoda', label: '塔楼奇观', count: MONUMENTS.filter((m) => m.categories.includes('pagoda')).length },
  { id: 'sculpture', label: '彩塑壁画', count: MONUMENTS.filter((m) => m.categories.includes('sculpture')).length },
  { id: 'hall', label: '辽金元明殿', count: MONUMENTS.filter((m) => m.categories.includes('hall')).length },
  { id: 'citadel', label: '城垣府邸', count: MONUMENTS.filter((m) => m.categories.includes('citadel')).length },
];

export function getMonumentById(id) {
  return MONUMENTS.find((m) => m.id === id) || MONUMENTS[0];
}
