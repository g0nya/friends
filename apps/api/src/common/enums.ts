// Local copies of the shared enum constants used by API DTOs/validation.
// Kept in-package so the API has no compile/runtime coupling to the web package.
// Mirrors packages/shared-types (single conceptual source; values must match Prisma enums).

export const LANGUAGES = [
  'ENGLISH',
  'RUSSIAN',
  'CHINESE',
  'ARABIC',
  'SPANISH',
  'FRENCH',
  'GERMAN',
  'PORTUGUESE',
  'HINDI',
  'JAPANESE',
  'KOREAN',
  'TURKISH',
  'OTHER',
] as const;
export type Language = (typeof LANGUAGES)[number];

export const EVENT_CATEGORIES = [
  'NETWORKING',
  'LANGUAGE_EXCHANGE',
  'SPORTS',
  'HIKING',
  'FOOD',
  'NIGHTLIFE',
  'BUSINESS',
  'CULTURE',
  'TOURISM',
  'STUDY',
  'OTHER',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_PRIVACY = ['PUBLIC', 'REQUEST_ACCESS', 'PRIVATE'] as const;
export type EventPrivacy = (typeof EVENT_PRIVACY)[number];
