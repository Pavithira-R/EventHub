import { randomInt } from 'node:crypto';

const MAX_ATTEMPTS = 10;

/**
 * Returns a booking reference that is not in use yet, such as "EH-BK-482913".
 *
 * @param isTaken Tells whether a reference already belongs to a booking
 */
export async function createBookingReference(
  isTaken: (reference: string) => Promise<boolean>
): Promise<string> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const reference = `EH-BK-${randomInt(100_000, 1_000_000)}`;
    if (!(await isTaken(reference))) return reference;
  }

  throw new Error('Could not create a unique booking reference.');
}
