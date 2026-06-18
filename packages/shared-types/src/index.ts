// Shared contracts between web and api. Single source of truth for enums/DTO shapes.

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

export const EVENT_STATUS = ['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED'] as const;
export type EventStatus = (typeof EVENT_STATUS)[number];

export const PARTICIPANT_STATUS = [
  'INVITED',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
  'REMOVED',
] as const;
export type ParticipantStatus = (typeof PARTICIPANT_STATUS)[number];

export type Role = 'USER' | 'MODERATOR' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  displayName: string;
  emailVerified: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PublicUser {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  countryCode: string | null;
  bio: string | null;
  spokenLanguages: Language[];
  createdAt: string;
}

export interface EventListItem {
  id: string;
  title: string;
  category: EventCategory;
  privacy: EventPrivacy;
  startsAt: string;
  cityName: string;
  locationName: string | null;
  spokenLanguages: Language[];
  coverUrl: string | null;
  participantCount: number;
  maxParticipants: number | null;
  organizer: Pick<PublicUser, 'id' | 'displayName' | 'avatarUrl'>;
}

// Address is only present when the viewer is an APPROVED participant or organizer.
export interface EventDetail extends EventListItem {
  description: string;
  endsAt: string | null;
  lat: number | null;
  lng: number | null;
  addressExact: string | null; // null unless caller is allowed to see it
  viewerStatus: ParticipantStatus | 'ORGANIZER' | null;
  photos: { id: string; url: string }[];
}
