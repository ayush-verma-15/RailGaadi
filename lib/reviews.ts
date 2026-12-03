export const reviewRatingKeys = ['cleanliness', 'comfort', 'food', 'safety', 'punctuality'] as const;

export function isValidReviewRating(value: unknown): boolean {
  const rating = Number(value);
  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
}

export function areValidReviewRatings(ratings: unknown): boolean {
  if (!ratings || typeof ratings !== 'object') return false;
  const record = ratings as Record<string, unknown>;
  return reviewRatingKeys.every((key) => isValidReviewRating(record[key]));
}
