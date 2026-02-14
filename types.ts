declare global {
  interface Window {
    liff: any;
  }
}

export interface Friend {
  id: string;
  displayName: string;
  avatarUrl: string;
  statusMessage?: string;
  isManual?: boolean; // True if added manually by user
}

export enum Frequency {
  ONCE = '一度のみ',
  DAILY = '毎日',
  WEEKLY = '毎週',
  MONTHLY = '毎月',
}

export interface ScheduledMessage {
  id: string;
  friendId: string;
  message: string;
  frequency: Frequency;
  scheduledTime: string; // HH:mm
  scheduledDate?: string; // YYYY-MM-DD (Required if ONCE)
  createdAt: number;
  active: boolean;
}

export interface DraftRequest {
  recipientName: string;
  topic: string;
  tone: 'polite' | 'casual' | 'business' | 'romantic';
}
