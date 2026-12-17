export interface BookingOwnershipRequest {
  pnr: string;
  passengerName: string;
  trainNumber: string;
  journeyDate: string;
}

export interface VerifiedBookingOwnership extends BookingOwnershipRequest {
  ownershipVerified: true;
  registeredMobile: string;
}

export interface BookingOwnershipVerifier {
  verifyBooking(request: BookingOwnershipRequest): Promise<unknown>;
}

export function isVerifiedBookingOwnership(
  result: unknown,
  expected: BookingOwnershipRequest
): result is VerifiedBookingOwnership {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    return false;
  }

  const proof = result as Record<string, unknown>;
  const registeredMobile = proof.registeredMobile;

  return proof.ownershipVerified === true
    && proof.pnr === expected.pnr
    && typeof proof.passengerName === 'string'
    && proof.passengerName.trim().toLowerCase() === expected.passengerName.trim().toLowerCase()
    && proof.trainNumber === expected.trainNumber
    && proof.journeyDate === expected.journeyDate
    && typeof registeredMobile === 'string'
    && /^\+[1-9]\d{7,14}$/.test(registeredMobile);
}
