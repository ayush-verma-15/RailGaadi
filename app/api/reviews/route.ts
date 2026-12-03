import { NextRequest, NextResponse } from 'next/server';
import { areValidReviewRatings, reviewRatingKeys } from '@/lib/reviews';
import { hasDatabaseConnection, prisma } from '@/lib/prisma';
import { exceedsJsonSize, sanitizeText } from '@/lib/security';

export interface ReviewItem {
  id: string;
  trainNumber: string;
  trainName: string;
  title: string;
  description: string;
  ratings: {
    cleanliness: number;
    comfort: number;
    food: number;
    safety: number;
    punctuality: number;
  };
  helpfulVotes: number;
  unhelpfulVotes: number;
  isVerified: boolean;
  moderationStatus: 'pending' | 'approved' | 'rejected';
  visibility: 'public' | 'anonymous';
  anonymized: boolean;
  createdAt: string;
}

const reviewStore: ReviewItem[] = [];

async function getAnonymousUserId() {
  const existing = await prisma.user.findFirst({ where: { phone: 'anonymous-passenger' } });
  if (existing) return existing.id;
  const created = await prisma.user.create({
    data: { phone: 'anonymous-passenger', name: 'Anonymous Passenger', role: 'PASSENGER' },
  });
  return created.id;
}

export async function GET(request: NextRequest) {
  const trainNumber = new URL(request.url).searchParams.get('trainNumber');
  if (hasDatabaseConnection()) {
    const records = await prisma.review.findMany({
      where: {
        ...(trainNumber ? { trainNumber } : {}),
        moderationStatus: { in: ['APPROVED', 'PENDING'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    const data = records.map((record) => ({
      id: record.publicId,
      trainNumber: record.trainNumber,
      trainName: record.trainName || `Train ${record.trainNumber}`,
      title: record.title,
      description: record.description,
      ratings: { cleanliness: record.cleanliness, comfort: record.comfort, food: record.food, safety: record.safety, punctuality: record.punctuality },
      helpfulVotes: record.helpfulVotes,
      unhelpfulVotes: record.unhelpfulVotes,
      isVerified: record.isVerified,
      moderationStatus: record.moderationStatus.toLowerCase(),
      visibility: record.visibility,
      anonymized: record.anonymized,
      createdAt: record.createdAt.toISOString(),
    }));
    return NextResponse.json({ success: true, count: data.length, data });
  }

  let data = [...reviewStore].filter((review) => review.moderationStatus === 'approved' || review.moderationStatus === 'pending');
  if (trainNumber) data = data.filter((review) => review.trainNumber === trainNumber);
  return NextResponse.json({ success: true, count: data.length, data });
}

export async function POST(request: NextRequest) {
  try {
    if (exceedsJsonSize(request)) {
      return NextResponse.json({ success: false, error: 'Request payload is too large.', code: 'PAYLOAD_TOO_LARGE' }, { status: 413 });
    }
    const body = await request.json();
    const trainNumber = String(body.trainNumber || '').trim();
    const title = sanitizeText(body.title, 150);
    const description = sanitizeText(body.description, 3000);

    if (!/^\d{5}$/.test(trainNumber)) {
      return NextResponse.json({ success: false, error: 'Train number must contain exactly 5 digits.', code: 'INVALID_INPUT' }, { status: 400 });
    }
    if (!title || description.length < 10) {
      return NextResponse.json({ success: false, error: 'Title is required and description must be at least 10 characters.', code: 'INVALID_INPUT' }, { status: 400 });
    }

    if (!areValidReviewRatings(body.ratings)) {
      return NextResponse.json({ success: false, error: 'All five ratings must be whole numbers from 1 to 5.', code: 'INVALID_INPUT' }, { status: 400 });
    }

    const ratings = Object.fromEntries(reviewRatingKeys.map((key) => [key, Number(body.ratings[key])])) as ReviewItem['ratings'];
    const review: ReviewItem = {
      id: `REV-${Date.now().toString().slice(-8)}`,
      trainNumber,
      trainName: String(body.trainName || `Train ${trainNumber}`),
      title,
      description,
      ratings,
      helpfulVotes: 0,
      unhelpfulVotes: 0,
      isVerified: body.isVerified === true,
      moderationStatus: 'pending',
      visibility: body.visibility === 'public' ? 'public' : 'anonymous',
      anonymized: body.anonymized !== false,
      createdAt: new Date().toISOString(),
    };

    if (hasDatabaseConnection()) {
      const userId = await getAnonymousUserId();
      await prisma.review.create({
        data: {
          publicId: review.id,
          userId,
          trainNumber: review.trainNumber,
          trainName: review.trainName,
          title: review.title,
          description: review.description,
          cleanliness: review.ratings.cleanliness,
          comfort: review.ratings.comfort,
          food: review.ratings.food,
          safety: review.ratings.safety,
          punctuality: review.ratings.punctuality,
          helpfulVotes: 0,
          unhelpfulVotes: 0,
          isVerified: review.isVerified,
          moderationStatus: 'PENDING',
          visibility: review.visibility,
          anonymized: review.anonymized,
        },
      });
    } else {
      reviewStore.unshift(review);
    }
    return NextResponse.json({ success: true, message: 'Review submitted for moderation', data: review }, { status: 201 });
  } catch (error) {
    console.error('Review submission failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to submit review', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
