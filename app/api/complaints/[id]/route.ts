import { NextRequest, NextResponse } from 'next/server';
import { complaintStore, isComplaintStatus } from '@/lib/complaints';
import { hasDatabaseConnection, prisma } from '@/lib/prisma';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (hasDatabaseConnection()) {
    const complaint = await prisma.complaint.findUnique({ where: { publicId: params.id } });
    if (!complaint) {
      return NextResponse.json({ success: false, error: 'Complaint not found', code: 'NOT_FOUND' }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      data: {
        id: complaint.publicId,
        trainNumber: complaint.trainNumber,
        title: complaint.title,
        description: complaint.description,
        status: complaint.status.toLowerCase(),
        severity: complaint.severity.toLowerCase(),
        emergency: complaint.emergency,
        createdAt: complaint.createdAt.toISOString(),
      },
    });
  }

  const complaint = complaintStore.find((item) => item.id === params.id);
  if (!complaint) {
    return NextResponse.json({ success: false, error: 'Complaint not found', code: 'NOT_FOUND' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: complaint });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const role = request.headers.get('x-user-role');
  if (role !== 'staff' && role !== 'admin') {
    return NextResponse.json(
      { success: false, error: 'Staff or admin role required', code: 'FORBIDDEN' },
      { status: 403 }
    );
  }

  const body = await request.json();
  if (!isComplaintStatus(body.status)) {
    return NextResponse.json(
      { success: false, error: 'Invalid complaint status', code: 'INVALID_INPUT' },
      { status: 400 }
    );
  }

  if (hasDatabaseConnection()) {
    const updated = await prisma.complaint.update({
      where: { publicId: params.id },
      data: { status: body.status.toUpperCase() as 'SUBMITTED' | 'ACKNOWLEDGED' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED' },
    });
    return NextResponse.json({ success: true, data: { id: updated.publicId, status: updated.status.toLowerCase() } });
  }

  const complaint = complaintStore.find((item) => item.id === params.id);
  if (!complaint) {
    return NextResponse.json({ success: false, error: 'Complaint not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  complaint.status = body.status;
  complaint.updatedAt = new Date().toISOString();

  return NextResponse.json({ success: true, data: complaint });
}
