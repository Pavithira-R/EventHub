import { isUpcomingDate, parseEventDate } from '../src/utils/dates';

describe('parseEventDate', () => {
  it.each(['Oct 5, 2027', 'Oct 05, 2027', 'October 5 2027', ' oct 5, 2027 '])(
    'reads %j',
    (text) => {
      expect(parseEventDate(text)).toEqual(new Date(2027, 9, 5));
    }
  );

  it.each(['', 'Next Friday', '2027', 'Foo 5, 2027'])('does not guess for %j', (text) => {
    expect(parseEventDate(text)).toBeNull();
  });
});

describe('isUpcomingDate', () => {
  const now = new Date(2027, 9, 25, 18, 30);

  it('counts an event until the end of its day', () => {
    expect(isUpcomingDate('Oct 25, 2027', now)).toBe(true);
    expect(isUpcomingDate('Oct 26, 2027', now)).toBe(true);
    expect(isUpcomingDate('Oct 24, 2027', now)).toBe(false);
  });

  it('keeps events whose date cannot be read', () => {
    expect(isUpcomingDate('Next Friday', now)).toBe(true);
  });
});
