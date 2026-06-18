import { EventPrivacy, ParticipantStatus } from '@prisma/client';

export type ViewerStatus = ParticipantStatus | 'ORGANIZER' | null;

// Single source of truth for "what can this viewer see / do" on an event.
export const EventAccess = {
  isOrganizer(event: { organizerId: string }, userId?: string): boolean {
    return !!userId && event.organizerId === userId;
  },

  // The exact address is sensitive: only the organizer and APPROVED participants
  // ever receive it. Everyone else sees only the public locationName.
  canSeeExactAddress(viewer: ViewerStatus): boolean {
    return viewer === 'ORGANIZER' || viewer === 'APPROVED';
  },

  // Whether the event is listable / visible in public search.
  isDiscoverable(privacy: EventPrivacy): boolean {
    return privacy === 'PUBLIC' || privacy === 'REQUEST_ACCESS';
  },

  // Who can read the in-event chat: organizer + approved participants.
  canAccessChat(viewer: ViewerStatus): boolean {
    return viewer === 'ORGANIZER' || viewer === 'APPROVED';
  },

  // How a join attempt resolves based on privacy.
  joinResultStatus(privacy: EventPrivacy): ParticipantStatus {
    switch (privacy) {
      case 'PUBLIC':
        return 'APPROVED'; // instant join
      case 'REQUEST_ACCESS':
        return 'PENDING'; // needs organizer approval
      case 'PRIVATE':
        return 'PENDING'; // only reachable via invite link, then approved
    }
  },
};
