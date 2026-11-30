import { lessons } from '../data';

export const isUnlocked = (index: number, completed: Record<string, unknown>) => index === 0 || !!completed[lessons[index - 1].id];
