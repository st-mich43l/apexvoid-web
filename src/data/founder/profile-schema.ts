/**
 * What this site accepts from the portfolio's public profile. It is checked at
 * sync and again at build: an unknown field, version or host stops both. Keep
 * in step with the producer's schema; see docs/founder-portfolio.md.
 */
import { z } from 'astro/zod';

export const supportedProfileVersion = '2.0.0';

const personal = 'https://mich43l.pro/';
const hosts = new Set([
  'mich43l.pro',
  'apexvoid.net',
  'trading.apexvoid.net',
  'github.com',
  'www.linkedin.com',
]);

/** Plain text that carries no markup, email address or telephone number. */
const plain = z
  .string()
  .min(1)
  .max(600)
  .refine(
    (value) =>
      value === value.trim() &&
      !/\*\*|[<>]/.test(value) &&
      !/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(value) &&
      !/(?<![\d./])(?:\+84|0)\d{9}(?!\d)/.test(value),
    { message: 'must be plain public text' },
  );

const https = z.url({ protocol: /^https$/ }).refine(
  (value) => {
    const url = new URL(value);
    return !url.username && !url.password && hosts.has(url.hostname);
  },
  { message: 'must be an approved public address' },
);
const portfolioUrl = https.refine((value) => value.startsWith(personal), {
  message: `must be on ${personal}`,
});

const localized = <T extends z.ZodType>(value: T) =>
  z.strictObject({ en: value, vi: value });

const text = localized(plain);
const id = z.string().regex(/^[A-Za-z][A-Za-z0-9-]*$/);
const technologies = z.array(plain).min(1).max(7);

const metric = z.strictObject({
  id,
  value: z.number().positive(),
  unit: z.enum(['percent', 'years', 'users', 'workloads']),
  approximate: z.boolean(),
  reference: id,
  display: text,
  label: text,
  context: text,
});

const project = z.strictObject({
  id,
  name: text,
  category: text,
  role: text,
  summary: text,
  technologies,
  outcome: z.strictObject({ id, display: text, label: text }).optional(),
  url: localized(portfolioUrl),
  links: z
    .array(z.strictObject({ kind: z.enum(['source', 'website']), url: https }))
    .max(2),
});

const entry = z.strictObject({
  headline: plain,
  founderTitle: plain,
  introduction: plain,
  profileUrl: portfolioUrl,
});

export const founderProfileSchema = z.strictObject({
  schemaVersion: z.literal(supportedProfileVersion),
  identity: z.strictObject({
    handle: plain,
    displayName: plain,
    vietnameseName: plain,
    canonicalUrl: z.literal('https://mich43l.pro'),
  }),
  localized: localized(entry),
  disciplines: z.array(text).min(1).max(4),
  metricsAsOf: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  metrics: z.array(metric).length(4),
  capabilities: z
    .array(z.strictObject({ id, name: text, technologies }))
    .length(4),
  featuredProjects: z.array(project).length(4),
  professionalLinks: z
    .array(
      z.strictObject({
        id: z.enum(['github', 'linkedin']),
        label: plain,
        url: https,
      }),
    )
    .min(1),
  ecosystem: z.strictObject({
    name: z.literal('ApexVoid'),
    url: z.literal('https://apexvoid.net'),
    relationship: z.literal('founder'),
  }),
});

export type FounderProfile = z.infer<typeof founderProfileSchema>;
