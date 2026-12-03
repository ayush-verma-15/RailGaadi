import { NextRequest, NextResponse } from 'next/server';
import { complaintStore, ComplaintItem } from '@/lib/complaints';
import { hasDatabaseConnection, prisma } from '@/lib/prisma';
import { consumeRateLimit, exceedsJsonSize, readClientIp, sanitizeText } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    if (exceedsJsonSize(request)) {
      return NextResponse.json({ success: false, error: 'Request payload is too large.', code: 'PAYLOAD_TOO_LARGE' }, { status: 413 });
    }

    const rateLimit = consumeRateLimit(`emergency:${readClientIp(request)}`, 3, 5 * 60 * 1000);
    if (!rateLimit.allowed) {
      const response = NextResponse.json({ success: false, error: 'Too many emergency reports. Please wait before submitting again.', code: 'RATE_LIMITED' }, { status: 429 });
      response.headers.set('Retry-After', String(rateLimit.retryAfterSeconds));
      return response;
    }
    const body = await request.json();
    const trainNumber = String(body.trainNumber || '').trim();
    const coach = String(body.coach || '').trim();
    const area = String(body.area || 'washroom').trim();

    if (!/^\d{5}$/.test(trainNumber) || !coach) {
      return NextResponse.json(
        { success: false, error: 'Train number and coach are required.', code: 'INVALID_INPUT' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const complaint: ComplaintItem = {
      id: `EMG-${Date.now().toString().slice(-8)}`,
      trainNumber,
      trainName: String(body.trainName || `Train ${trainNumber}`),
      coach,
      seat: String(body.seat || ''),
      category: 'washroom',
      severity: 'urgent',
      title: 'Emergency hygiene issue',
      description: sanitizeText(body.description || `Urgent hygiene issue reported in ${coach}, ${area}.`, 2000),
      location: area,
      visibility: 'anonymous',
      status: 'submitted',
      emergency: true,
      notificationSent: true,
      createdAt: now,
      updatedAt: now,
    };

    if (hasDatabaseConnection()) {
      await prisma.complaint.create({
        data: {
          publicId: complaint.id,
          trainNumber: complaint.trainNumber,
          trainName: complaint.trainName,
          coach: complaint.coach,
          seat: complaint.seat,
          category: 'washroom',
          severity: 'URGENT',
          title: complaint.title,
          description: complaint.description,
          location: complaint.location,
          photos: [],
          status: 'SUBMITTED',
          visibility: 'anonymous',
          emergency: true,
          notificationSent: true,
        },
      });
    } else {
      complaintStore.unshift(complaint);
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Emergency hygiene report sent to staff immediately.',
        complaintId: complaint.id,
        notification: {
          sent: true,
          channel: 'staff-dashboard',
          priority: 'urgent',
        },
        data: complaint,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Emergency hygiene report failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send emergency report', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
