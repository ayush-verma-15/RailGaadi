import { NextRequest, NextResponse } from 'next/server';
import { complaintStore, isComplaintStatus } from '@/lib/complaints';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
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
  const body = await request.json();
  if (!isComplaintStatus(body.status)) {
    return NextResponse.json(
      { success: false, error: 'Invalid complaint status', code: 'INVALID_INPUT' },
      { status: 400 }
    );
  }

  const complaint = complaintStore.find((item) => item.id === params.id);
  if (!complaint) {
    return NextResponse.json({ success: false, error: 'Complaint not found', code: 'NOT_FOUND' }, { status: 404 });
  }

  complaint.status = body.status;
  complaint.updatedAt = new Date().toISOString();

  return NextResponse.json({ success: true, data: complaint });
}
