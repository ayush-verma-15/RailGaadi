import { describe, expect, it } from 'vitest';
import { isValidPnr, maskPnr } from './auth';
import { isVerifiedBookingOwnership } from './booking-ownership';
import { isComplaintStatus, isValidSeverity, isValidTrainNumber } from './complaints';
import { isStrictPnrVerificationMatch } from './pnr-verification';
import { areValidReviewRatings, isValidReviewRating } from './reviews';

describe('RailGaadi validation', () => {
  it('accepts only 10-digit PNR numbers', () => {
    expect(isValidPnr('1234567890')).toBe(true);
    expect(isValidPnr('123456')).toBe(false);
    expect(isValidPnr('abcdefghij')).toBe(false);
  });

  it('masks PNR values while preserving first and last digits', () => {
    expect(maskPnr('1234567890')).toBe('12****90');
  });

  it('requires an exact PNR, passenger, train, and date match for login', () => {
    const expected = {
      pnr: '1234567890',
      passengerName: 'Asha Verma',
      trainNumber: '22436',
      journeyDate: '2026-12-18',
    };
    const verified = {
      valid: true,
      pnrNumber: '1234567890',
      passengerName: 'Asha Verma',
      trainNumber: '22436',
      journeyDate: '2026-12-18',
    };

    expect(isStrictPnrVerificationMatch(verified, expected)).toBe(true);
    expect(isStrictPnrVerificationMatch({ ...verified, passengerName: undefined }, expected)).toBe(false);
    expect(isStrictPnrVerificationMatch({ ...verified, trainNumber: undefined }, expected)).toBe(false);
    expect(isStrictPnrVerificationMatch({ ...verified, journeyDate: undefined }, expected)).toBe(false);
    expect(isStrictPnrVerificationMatch({ ...verified, pnrNumber: '0987654321' }, expected)).toBe(false);
    expect(isStrictPnrVerificationMatch({ ...verified, passengerName: 'Different Person' }, expected)).toBe(false);
  });

  it('requires verified booking ownership and a booking-linked mobile number', () => {
    const expected = {
      pnr: '1234567890',
      passengerName: 'Asha Verma',
      trainNumber: '22436',
      journeyDate: '2026-12-18',
    };
    const proof = {
      ownershipVerified: true,
      ...expected,
      registeredMobile: '+919876543210',
    };

    expect(isVerifiedBookingOwnership(proof, expected)).toBe(true);
    expect(isVerifiedBookingOwnership({ ...proof, registeredMobile: undefined }, expected)).toBe(false);
    expect(isVerifiedBookingOwnership({ ...proof, ownershipVerified: false }, expected)).toBe(false);
    expect(isVerifiedBookingOwnership({ ...proof, trainNumber: '22437' }, expected)).toBe(false);
    expect(isVerifiedBookingOwnership({ ...proof, passengerName: 'Different Person' }, expected)).toBe(false);
  });

  it('validates train numbers and complaint severity', () => {
    expect(isValidTrainNumber('22436')).toBe(true);
    expect(isValidTrainNumber('224')).toBe(false);
    expect(isValidSeverity('urgent')).toBe(true);
    expect(isValidSeverity('critical')).toBe(false);
  });

  it('supports every complaint status in the workflow', () => {
    expect(isComplaintStatus('submitted')).toBe(true);
    expect(isComplaintStatus('acknowledged')).toBe(true);
    expect(isComplaintStatus('investigating')).toBe(true);
    expect(isComplaintStatus('resolved')).toBe(true);
    expect(isComplaintStatus('closed')).toBe(true);
    expect(isComplaintStatus('deleted')).toBe(false);
  });

  it('accepts review ratings only from 1 through 5', () => {
    expect(isValidReviewRating(1)).toBe(true);
    expect(isValidReviewRating(5)).toBe(true);
    expect(isValidReviewRating(0)).toBe(false);
    expect(isValidReviewRating(6)).toBe(false);
    expect(isValidReviewRating(3.5)).toBe(false);
  });

  it('requires all five review categories', () => {
    expect(areValidReviewRatings({
      cleanliness: 5,
      comfort: 4,
      food: 3,
      safety: 5,
      punctuality: 4,
    })).toBe(true);

    expect(areValidReviewRatings({ cleanliness: 5 })).toBe(false);
  });
});
