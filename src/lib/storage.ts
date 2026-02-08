import { Contact } from '@/types/contact';

const STORAGE_KEY = 'mike-crm-contacts';

export function getContacts(): Contact[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveContacts(contacts: Contact[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

export function addContact(contact: Omit<Contact, 'id' | 'createdAt' | 'updatedAt' | 'interactions'>): Contact {
  const contacts = getContacts();
  const newContact: Contact = {
    ...contact,
    id: crypto.randomUUID(),
    interactions: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  contacts.push(newContact);
  saveContacts(contacts);
  return newContact;
}

export function updateContact(id: string, updates: Partial<Contact>): Contact | null {
  const contacts = getContacts();
  const index = contacts.findIndex(c => c.id === id);
  if (index === -1) return null;
  
  contacts[index] = {
    ...contacts[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveContacts(contacts);
  return contacts[index];
}

export function deleteContact(id: string): boolean {
  const contacts = getContacts();
  const filtered = contacts.filter(c => c.id !== id);
  if (filtered.length === contacts.length) return false;
  saveContacts(filtered);
  return true;
}

export function addInteraction(contactId: string, interaction: Omit<Contact['interactions'][0], 'id'>): Contact | null {
  const contacts = getContacts();
  const index = contacts.findIndex(c => c.id === contactId);
  if (index === -1) return null;
  
  contacts[index].interactions.push({
    ...interaction,
    id: crypto.randomUUID(),
  });
  contacts[index].lastContact = interaction.date;
  contacts[index].updatedAt = new Date().toISOString();
  saveContacts(contacts);
  return contacts[index];
}

export function exportContacts(): string {
  const contacts = getContacts();
  return JSON.stringify(contacts, null, 2);
}

export function importContacts(json: string): number {
  try {
    const imported = JSON.parse(json) as Contact[];
    const existing = getContacts();
    const existingIds = new Set(existing.map(c => c.id));
    const newContacts = imported.filter(c => !existingIds.has(c.id));
    saveContacts([...existing, ...newContacts]);
    return newContacts.length;
  } catch {
    return -1;
  }
}

export function getAllTags(): string[] {
  const contacts = getContacts();
  const tags = new Set<string>();
  contacts.forEach(c => c.tags.forEach(t => tags.add(t)));
  return Array.from(tags).sort();
}
