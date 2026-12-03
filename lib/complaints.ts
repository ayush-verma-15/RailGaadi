export type ComplaintStatus = 'submitted' | 'acknowledged' | 'investigating' | 'resolved' | 'closed';

export interface ComplaintItem {
  id: string;
  trainNumber: string;
  trainName: string;
  coach: string;
  seat: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  location: string;
  visibility: 'private' | 'anonymous' | 'public';
  status: ComplaintStatus;
  emergency: boolean;
  notificationSent: boolean;
  createdAt: string;
  updatedAt: string;
}

export const complaintStore: ComplaintItem[] = [];

export function isComplaintStatus(value: unknown): value is ComplaintStatus {
  return ['submitted', 'acknowledged', 'investigating', 'resolved', 'closed'].includes(String(value));
}

export function isValidTrainNumber(value: unknown): boolean {
  return /^\d{5}$/.test(String(value || '').trim());
}

export function isValidSeverity(value: unknown): value is ComplaintItem['severity'] {
  return ['low', 'medium', 'high', 'urgent'].includes(String(value));
}
