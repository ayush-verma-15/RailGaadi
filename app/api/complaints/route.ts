import { NextRequest, NextResponse } from 'next/server';
import { complaintStore, ComplaintItem, isValidSeverity, isValidTrainNumber } from '@/lib/complaints';

export type ComplaintStatus = 'submitted' | 'acknowledged' | 'investigating' | 'resolved' | 'closed';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const trainNumber = searchParams.get('trainNumber');

  let data = [...complaintStore];
  if (status) data = data.filter((item) => item.status === status);
  if (trainNumber) data = data.filter((item) => item.trainNumber === trainNumber);

  return NextResponse.json({ success: true, count: data.length, data });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const required = ['trainNumber', 'coach', 'category', 'severity', 'title', 'description'];
    const missing = required.filter((field) => !String(body[field] || '').trim());

    if (missing.length) {
      return NextResponse.json(
        { success: false, error: `Missing required fields: ${missing.join(', ')}`, code: 'INVALID_INPUT' },
        { status: 400 }
      );
    }

    if (!isValidTrainNumber(body.trainNumber)) {
      return NextResponse.json(
        { success: false, error: 'Train number must contain exactly 5 digits.', code: 'INVALID_INPUT' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const complaint: ComplaintItem = {
      id: `CMP-${Date.now().toString().slice(-8)}`,
      trainNumber: String(body.trainNumber),
      trainName: String(body.trainName || `Train ${body.trainNumber}`),
      coach: String(body.coach),
      seat: String(body.seat || ''),
      category: String(body.category).toLowerCase(),
      severity: isValidSeverity(body.severity) ? body.severity : 'medium',
      title: String(body.title).trim(),
      description: String(body.description).trim(),
      location: String(body.location || body.coach),
      visibility: ['private', 'anonymous', 'public'].includes(body.visibility)
        ? body.visibility
        : 'anonymous',
      status: 'submitted',
      emergency: body.emergency === true || body.category === 'washroom' && body.severity === 'urgent',
      notificationSent: body.emergency === true || body.category === 'washroom' && body.severity === 'urgent',
      createdAt: now,
      updatedAt: now,
    };

    complaintStore.unshift(complaint);

    return NextResponse.json(
      {
        success: true,
        message: 'Complaint submitted successfully',
        complaintId: complaint.id,
        estimatedResolutionTime: complaint.severity === 'urgent' ? '30-60 minutes' : '2-4 hours',
        data: complaint,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Complaint submission failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to submit complaint', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
