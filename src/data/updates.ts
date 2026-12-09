import type { Locale } from '../i18n';
export interface Update {
  slug: string;
  published: string;
  visibility: 'public' | 'draft' | 'private';
  content: Record<Locale, { title: string; summary: string; body: string }>;
  products?: string[];
  image?: { src: string; alt: string; width: number; height: number };
}
// Add only intentionally approved public announcements. Dates use YYYY-MM-DD.
export const updates: Update[] = [];
export const publicUpdates = (items: Update[]) =>
  items
    .filter((item) => item.visibility === 'public')
    .sort((a, b) => b.published.localeCompare(a.published));
