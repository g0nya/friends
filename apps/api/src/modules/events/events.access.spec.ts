import { EventAccess } from './events.access';

describe('EventAccess (privacy policy)', () => {
  describe('canSeeExactAddress', () => {
    it('reveals address to organizer and approved participants only', () => {
      expect(EventAccess.canSeeExactAddress('ORGANIZER')).toBe(true);
      expect(EventAccess.canSeeExactAddress('APPROVED')).toBe(true);
      expect(EventAccess.canSeeExactAddress('PENDING')).toBe(false);
      expect(EventAccess.canSeeExactAddress('REJECTED')).toBe(false);
      expect(EventAccess.canSeeExactAddress(null)).toBe(false);
    });
  });

  describe('joinResultStatus', () => {
    it('public events grant instant approval', () => {
      expect(EventAccess.joinResultStatus('PUBLIC')).toBe('APPROVED');
    });
    it('request-access and private events require approval', () => {
      expect(EventAccess.joinResultStatus('REQUEST_ACCESS')).toBe('PENDING');
      expect(EventAccess.joinResultStatus('PRIVATE')).toBe('PENDING');
    });
  });

  describe('isDiscoverable', () => {
    it('hides private events from public search', () => {
      expect(EventAccess.isDiscoverable('PUBLIC')).toBe(true);
      expect(EventAccess.isDiscoverable('REQUEST_ACCESS')).toBe(true);
      expect(EventAccess.isDiscoverable('PRIVATE')).toBe(false);
    });
  });

  describe('canAccessChat', () => {
    it('restricts chat to organizer and approved participants', () => {
      expect(EventAccess.canAccessChat('ORGANIZER')).toBe(true);
      expect(EventAccess.canAccessChat('APPROVED')).toBe(true);
      expect(EventAccess.canAccessChat('PENDING')).toBe(false);
      expect(EventAccess.canAccessChat(null)).toBe(false);
    });
  });
});
