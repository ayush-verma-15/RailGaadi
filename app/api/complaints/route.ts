import { NextRequest, NextResponse } from 'next/server';
import { complaintStore, ComplaintItem, isValidSeverity, isValidTrainNumber } from '@/lib/complaints';
import { hasDatabaseConnection, prisma } from '@/lib/prisma';
import { exceedsJsonSize, sanitizeText } from '@/lib/security';

export type ComplaintStatus = 'submitted' | 'acknowledged' | 'investigating' | 'resolved' | 'closed';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const trainNumber = searchParams.get('trainNumber');

  if (hasDatabaseConnection()) {
    const data = await prisma.complaint.findMany({
      where: {
        ...(status ? { status: status.toUpperCase() as 'SUBMITTED' | 'ACKNOWLEDGED' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED' } : {}),
        ...(trainNumber ? { trainNumber } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    const mapped = data.map((item) => ({
      id: item.publicId,
      trainNumber: item.trainNumber,
      trainName: item.trainName || `Train ${item.trainNumber}`,
      coach: item.coach || '',
      seat: item.seat || '',
      category: item.category,
      severity: item.severity.toLowerCase(),
      title: item.title,
      description: item.description,
      location: typeof item.location === 'string' ? item.location : item.coach || '',
      visibility: item.visibility,
      status: item.status.toLowerCase(),
      emergency: item.emergency,
      notificationSent: item.notificationSent,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }));

    return NextResponse.json({ success: true, count: mapped.length, data: mapped });
  }

  let data = [...complaintStore];
  if (status) data = data.filter((item) => item.status === status);
  if (trainNumber) data = data.filter((item) => item.trainNumber === trainNumber);

  return NextResponse.json({ success: true, count: data.length, data });
}

export async function POST(request: NextRequest) {
  try {
    if (exceedsJsonSize(request)) {
      return NextResponse.json({ success: false, error: 'Request payload is too large.', code: 'PAYLOAD_TOO_LARGE' }, { status: 413 });
    }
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
      title: sanitizeText(body.title, 120),
      description: sanitizeText(body.description, 2000),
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

    if (hasDatabaseConnection()) {
      const record = await prisma.complaint.create({
        data: {
          publicId: complaint.id,
          trainNumber: complaint.trainNumber,
          trainName: complaint.trainName,
          coach: complaint.coach,
          seat: complaint.seat,
          category: complaint.category,
          severity: complaint.severity.toUpperCase() as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
          title: complaint.title,
          description: complaint.description,
          location: complaint.location,
          photos: [],
          status: 'SUBMITTED',
          visibility: complaint.visibility,
          emergency: complaint.emergency,
          notificationSent: complaint.notificationSent,
        },
      });

      return NextResponse.json(
        {
          success: true,
          message: 'Complaint submitted successfully',
          complaintId: record.publicId,
          estimatedResolutionTime: complaint.severity === 'urgent' ? '30-60 minutes' : '2-4 hours',
          data: complaint,
        },
        { status: 201 }
      );
    }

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
