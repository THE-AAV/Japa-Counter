export type Language = 'en' | 'hi';
export type ThemeMode = 'dark' | 'light';
export type ChantMode = '108' | 'unlimited';
export type AppTab = 'counter' | 'passbook' | 'profile';
export type Gender = 'male' | 'female' | 'other';
export type DeityId = 'shiva' | 'krishna' | 'rama' | 'durga' | 'ganesha' | 'hanuman';

export interface DeityOption {
  id: DeityId;
  name: Record<Language, string>;
  title: Record<Language, string>;
  accentColor: string;
}

export interface Mantra {
  id: string;
  name: Record<Language, string>;
  devanagari: string;
  deity: Record<Language, string>;
  meaning: Record<Language, string>;
  isCustom?: boolean;
}

export interface BhaktiQuote {
  id: string;
  text: Record<Language, string>;
  author: Record<Language, string>;
  source: Record<Language, string>;
}

export interface PassbookEntry {
  id: string;
  mantraId: string;
  mantraName: Record<Language, string>;
  mode: ChantMode;
  chants: number;
  malas: number;
  pointsEarned: number;
  startTime: string;
  endTime: string;
}

export interface Preferences {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  ambientDroneEnabled: boolean;
  quotesVisible: boolean;
  quoteAutoRotate: boolean;
  morningReminderEnabled: boolean;
  morningReminderTime: string;
  eveningReminderEnabled: boolean;
  eveningReminderTime: string;
}

export interface SadhakaProfile {
  id: string;
  isLoggedIn: boolean;
  sadhakaId: string;
  name: string;
  contact: string;
  gender: Gender | null;
  deityId: DeityId;
  preferredLanguage: Language;
  streakDays: number;
  punyaPoints: number;
  createdAt: string;
}

export interface DbProfile {
  firebase_uid?: string;
  id?: string;
  sadhaka_id?: string | null;
  full_name?: string | null;
  name?: string | null;
  gender: Gender | 'Male' | 'Female' | 'Other' | null;
  deity_avatar?: DeityId | null;
  deity_id?: DeityId | null;
  avatar_id?: DeityId | null;
  avatar_url?: string | null;
  deity?: DeityId | null;
  avatar?: DeityId | null;
  preferred_language?: Language | null;
  language?: Language | null;
  lang?: Language | null;
  total_punya_points?: number | null;
  current_streak?: number | null;
  created_at?: string | null;
}

export interface DbJapaSession {
  id: string;
  user_id: string;
  mantra_name: string;
  mode: 'mala_108' | 'unlimited';
  chants_count: number;
  malas_completed: number;
  points_earned: number;
  started_at: string;
  ended_at: string;
}

export interface PunyaTransaction {
  id: string;
  transactionType: 'credit' | 'debit';
  points: number;
  description: string;
  sessionId: string | null;
  createdAt: string;
}

export interface DbPunyaTransaction {
  id: string;
  transaction_type: 'credit' | 'debit';
  points: number;
  description: string;
  session_id: string | null;
  created_at: string;
}
