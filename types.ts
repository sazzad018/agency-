
export type ClientStatus = 'Active' | 'New' | 'Inactive';

export interface AudioNote {
  id: string; // A unique identifier, e.g., timestamp
  dataUrl: string; // Base64 encoded audio data
  date: string; // ISO string date
  duration: number; // in seconds
}

export interface Client {
  id: number;
  name: string;
  avatarUrl: string;
  email: string;
  status: ClientStatus;
  isHighValue: boolean;
  totalBilled: number;
  lastContacted: string; // YYYY-MM-DD
  balance: number;
  transactions: Transaction[];
  contact?: {
    whatsapp?: string; // phone number
    messenger?: string; // user ID/page ID
  };
  tags?: string[];
  notes?: string;
  audioNotes?: AudioNote[];
}

export type ProjectStatus = 'New' | 'In Progress' | 'On Hold' | 'Completed';
export type ProjectCategory = 'Facebook Marketing' | 'Website Development';

export interface Project {
  id: number;
  name: string;
  clientName: string;
  status: ProjectStatus;
  deadline: string; // YYYY-MM-DD
  progress: number; // 0-100
  description: string;
  tags?: string[];
  category: ProjectCategory;
}

export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';
export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface Task {
  id: number;
  description: string;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD
  projectId?: number;
  clientId: number;
  progress?: number;
  priority?: TaskPriority;
}

export interface NewTaskPayload {
  description: string;
  clientId: number;
  projectId?: number;
  dueDate?: string;
  priority?: TaskPriority;
}

export interface AdminTask {
  id: number;
  description: string;
  status: 'Pending' | 'Completed';
}

export type TransactionType = 'top-up' | 'expense';

export interface Transaction {
  id: number;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  type: TransactionType;
}

export interface AgencyTransaction {
  id: number;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  type: TransactionType;
}

export interface WebsiteInfo {
  id: number;
  clientId: number;
  clientName: string;
  url: string;
  hostingProvider?: string;
  domainRegistrar?: string;
  nameservers?: string[];
  domainExpiryDate?: string; // YYYY-MM-DD
  hostingRenewalDate?: string; // YYYY-MM-DD
  cms?: string;
  notes?: string;
}


// Types for Unified Inbox
export type MessageSource = 'Messenger' | 'WhatsApp';

export interface Message {
  id: number;
  text: string;
  timestamp: string; // ISO String
  sender: 'user' | 'agent';
}

export interface Conversation {
  id: number;
  clientId?: number;
  clientName: string;
  clientAvatarUrl: string;
  lastMessage: string;
  lastMessageTimestamp: string; // ISO String
  source: MessageSource;
  unreadCount: number;
  messages: Message[];
}

export interface ClientGroup {
    id: number;
    name: string;
    memberIds: number[]; // Array of conversation IDs
}

export interface Lead {
  id: number;
  conversationId: number;
  clientName: string;
  clientAvatarUrl: string;
  phoneNumber?: string;
  websiteUrl?: string;
  source: MessageSource;
  capturedAt: string; // YYYY-MM-DD
}

export interface Meeting {
  id: number;
  title: string;
  clientName: string;
  clientAvatarUrl: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
}

export interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
  web: string;
  logoColor: string;
  currency: string;
}

export type ReminderOption = 'none' | '15m' | '1h' | '1d';

export interface CalendarEvent {
  id: number;
  title: string;
  date: string; // YYYY-MM-DD
  clientId?: number;
  notes?: string;
  reminder: ReminderOption;
}

export interface AIOffer {
  offerTitle: string;
  offerDescription: string;
  reasoning: string;
}

export interface MeetingSummary {
  id: string;
  clientId: number;
  clientName: string;
  clientAvatarUrl: string;
  title: string;
  date: string;
  audioDataUrl: string;
  duration: number; // in seconds
  transcript: string;
  summary: string;
}