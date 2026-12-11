import DefaultCard from './DefaultCard.astro';

export const templates = { default: DefaultCard } as const;
export type TemplateName = keyof typeof templates;
export const templateNames = Object.keys(templates);
