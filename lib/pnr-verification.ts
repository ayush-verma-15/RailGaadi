export interface PnrVerificationInput {
  pnr: string;
  passengerName: string;
  trainNumber: string;
  journeyDate: string;
}

export function isStrictPnrVerificationMatch(
  result: unknown,
  expected: PnrVerificationInput
): boolean {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    return false;
  }

  const verification = result as Record<string, unknown>;
  const pnrNumber = verification.pnrNumber;
  const passengerName = verification.passengerName;
  const trainNumber = verification.trainNumber;
  const journeyDate = verification.journeyDate;

  return verification.valid === true
    && typeof pnrNumber === 'string'
    && pnrNumber === expected.pnr
    && typeof passengerName === 'string'
    && passengerName.trim().toLowerCase() === expected.passengerName.trim().toLowerCase()
    && typeof trainNumber === 'string'
    && trainNumber.trim() === expected.trainNumber.trim()
    && typeof journeyDate === 'string'
    && journeyDate.trim() === expected.journeyDate.trim();
}
