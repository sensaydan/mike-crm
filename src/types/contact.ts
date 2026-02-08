export interface Contact {
  id: string;
  name: string;
  company?: string;
  role?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  linkedin?: string;
  location?: string;
  country?: string;
  howMet?: string;
  metAt?: string; // Event/location where you met
  metDate?: string;
  tags: string[];
  connectionStrength: 'new' | 'warm' | 'strong' | 'vip';
  notes: string;
  lastContact?: string;
  nextFollowUp?: string;
  interactions: Interaction[];
  createdAt: string;
  updatedAt: string;
}

export interface Interaction {
  id: string;
  date: string;
  type: 'meeting' | 'call' | 'email' | 'whatsapp' | 'event' | 'intro' | 'other';
  notes: string;
}

export type ConnectionStrength = Contact['connectionStrength'];

export const CONNECTION_COLORS: Record<ConnectionStrength, string> = {
  new: 'bg-gray-100 text-gray-800',
  warm: 'bg-yellow-100 text-yellow-800',
  strong: 'bg-green-100 text-green-800',
  vip: 'bg-purple-100 text-purple-800',
};

export const INTERACTION_TYPES = [
  { value: 'meeting', label: '🤝 Meeting', emoji: '🤝' },
  { value: 'call', label: '📞 Call', emoji: '📞' },
  { value: 'email', label: '📧 Email', emoji: '📧' },
  { value: 'whatsapp', label: '💬 WhatsApp', emoji: '💬' },
  { value: 'event', label: '🎉 Event', emoji: '🎉' },
  { value: 'intro', label: '🔗 Intro Made', emoji: '🔗' },
  { value: 'other', label: '📝 Other', emoji: '📝' },
] as const;
