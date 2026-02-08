'use client';

import { useState, useEffect, useMemo } from 'react';
import { Contact, CONNECTION_COLORS, INTERACTION_TYPES, ConnectionStrength } from '@/types/contact';
import { getContacts, saveContacts, addContact, updateContact, deleteContact, addInteraction, exportContacts, getAllTags } from '@/lib/storage';

function formatDate(date: string | undefined): string {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysUntil(date: string | undefined): number | null {
  if (!date) return null;
  const diff = new Date(date).getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function CRM() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [filterTag, setFilterTag] = useState<string>('');
  const [filterStrength, setFilterStrength] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setContacts(getContacts());
  }, []);

  const allTags = useMemo(() => getAllTags(), [contacts]);

  const filteredContacts = useMemo(() => {
    return contacts.filter(c => {
      const matchesSearch = !search || 
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.company?.toLowerCase().includes(search.toLowerCase()) ||
        c.notes.toLowerCase().includes(search.toLowerCase()) ||
        c.location?.toLowerCase().includes(search.toLowerCase());
      const matchesTag = !filterTag || c.tags.includes(filterTag);
      const matchesStrength = !filterStrength || c.connectionStrength === filterStrength;
      return matchesSearch && matchesTag && matchesStrength;
    }).sort((a, b) => {
      // Sort by next follow-up date, then by last contact
      if (a.nextFollowUp && b.nextFollowUp) {
        return new Date(a.nextFollowUp).getTime() - new Date(b.nextFollowUp).getTime();
      }
      if (a.nextFollowUp) return -1;
      if (b.nextFollowUp) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [contacts, search, filterTag, filterStrength]);

  const stats = useMemo(() => ({
    total: contacts.length,
    vip: contacts.filter(c => c.connectionStrength === 'vip').length,
    needFollowUp: contacts.filter(c => {
      const days = daysUntil(c.nextFollowUp);
      return days !== null && days <= 7;
    }).length,
    thisWeek: contacts.filter(c => {
      const days = daysUntil(c.lastContact);
      return days !== null && days >= -7;
    }).length,
  }), [contacts]);

  const handleExport = () => {
    const data = exportContacts();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mike-network-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center text-white font-bold text-lg">
                M
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Mike&apos;s Network</h1>
                <p className="text-sm text-slate-500">Singapore 🇸🇬 ↔ Mexico 🇲🇽 Ambassador</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExport}
                className="px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
              >
                Export
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition flex items-center gap-2"
              >
                <span>+</span> Add Contact
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex gap-6 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Total:</span>
              <span className="font-semibold text-slate-900">{stats.total}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">VIPs:</span>
              <span className="font-semibold text-purple-600">{stats.vip}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Follow-ups due:</span>
              <span className="font-semibold text-orange-600">{stats.needFollowUp}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Contacted this week:</span>
              <span className="font-semibold text-green-600">{stats.thisWeek}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search contacts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          />
          <select
            value={filterTag}
            onChange={(e) => setFilterTag(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          >
            <option value="">All Tags</option>
            {allTags.map(tag => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
          <select
            value={filterStrength}
            onChange={(e) => setFilterStrength(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          >
            <option value="">All Connections</option>
            <option value="vip">⭐ VIP</option>
            <option value="strong">💪 Strong</option>
            <option value="warm">🤝 Warm</option>
            <option value="new">🆕 New</option>
          </select>
        </div>
      </div>

      {/* Contact List */}
      <div className="max-w-7xl mx-auto px-4 pb-8">
        <div className="grid gap-3">
          {filteredContacts.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              {contacts.length === 0 ? (
                <div>
                  <p className="text-lg mb-2">No contacts yet</p>
                  <p className="text-sm">Click &quot;Add Contact&quot; to start building your network</p>
                </div>
              ) : (
                <p>No contacts match your filters</p>
              )}
            </div>
          ) : (
            filteredContacts.map(contact => {
              const followUpDays = daysUntil(contact.nextFollowUp);
              const isOverdue = followUpDays !== null && followUpDays < 0;
              const isDueSoon = followUpDays !== null && followUpDays >= 0 && followUpDays <= 7;
              
              return (
                <div
                  key={contact.id}
                  onClick={() => {
                    setSelectedContact(contact);
                    setShowDetailModal(true);
                  }}
                  className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md hover:border-slate-300 cursor-pointer transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-600 font-semibold text-lg flex-shrink-0">
                        {contact.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-slate-900">{contact.name}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CONNECTION_COLORS[contact.connectionStrength]}`}>
                            {contact.connectionStrength.toUpperCase()}
                          </span>
                        </div>
                        {(contact.role || contact.company) && (
                          <p className="text-sm text-slate-600 mt-0.5">
                            {contact.role}{contact.role && contact.company && ' @ '}{contact.company}
                          </p>
                        )}
                        {contact.location && (
                          <p className="text-sm text-slate-500 mt-0.5">📍 {contact.location}</p>
                        )}
                        {contact.tags.length > 0 && (
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {contact.tags.slice(0, 4).map(tag => (
                              <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs">
                                {tag}
                              </span>
                            ))}
                            {contact.tags.length > 4 && (
                              <span className="px-2 py-0.5 text-slate-400 text-xs">+{contact.tags.length - 4}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right text-sm flex-shrink-0">
                      {contact.nextFollowUp && (
                        <div className={`${isOverdue ? 'text-red-600' : isDueSoon ? 'text-orange-600' : 'text-slate-500'}`}>
                          {isOverdue ? '⚠️ Overdue' : isDueSoon ? '📅 Follow-up soon' : ''}
                          <div className="text-xs">{formatDate(contact.nextFollowUp)}</div>
                        </div>
                      )}
                      {contact.lastContact && (
                        <div className="text-slate-400 text-xs mt-1">
                          Last: {formatDate(contact.lastContact)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add Contact Modal */}
      {showAddModal && (
        <ContactModal
          onClose={() => setShowAddModal(false)}
          onSave={(data) => {
            addContact(data);
            setContacts(getContacts());
            setShowAddModal(false);
          }}
        />
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedContact && (
        <DetailModal
          contact={selectedContact}
          isEditing={isEditing}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedContact(null);
            setIsEditing(false);
          }}
          onEdit={() => setIsEditing(true)}
          onSave={(data) => {
            updateContact(selectedContact.id, data);
            setContacts(getContacts());
            setIsEditing(false);
            setSelectedContact({ ...selectedContact, ...data });
          }}
          onDelete={() => {
            if (confirm('Delete this contact?')) {
              deleteContact(selectedContact.id);
              setContacts(getContacts());
              setShowDetailModal(false);
              setSelectedContact(null);
            }
          }}
          onAddInteraction={(interaction) => {
            const updated = addInteraction(selectedContact.id, interaction);
            if (updated) {
              setContacts(getContacts());
              setSelectedContact(updated);
            }
          }}
        />
      )}
    </div>
  );
}

interface ContactModalProps {
  contact?: Contact;
  onClose: () => void;
  onSave: (data: Omit<Contact, 'id' | 'createdAt' | 'updatedAt' | 'interactions'>) => void;
}

function ContactModal({ contact, onClose, onSave }: ContactModalProps) {
  const [form, setForm] = useState({
    name: contact?.name || '',
    company: contact?.company || '',
    role: contact?.role || '',
    email: contact?.email || '',
    phone: contact?.phone || '',
    whatsapp: contact?.whatsapp || '',
    linkedin: contact?.linkedin || '',
    location: contact?.location || '',
    country: contact?.country || '',
    howMet: contact?.howMet || '',
    metAt: contact?.metAt || '',
    metDate: contact?.metDate || '',
    tags: contact?.tags.join(', ') || '',
    connectionStrength: contact?.connectionStrength || 'new' as ConnectionStrength,
    notes: contact?.notes || '',
    nextFollowUp: contact?.nextFollowUp?.split('T')[0] || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      nextFollowUp: form.nextFollowUp || undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">{contact ? 'Edit Contact' : 'Add New Contact'}</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Connection Strength</label>
              <select
                value={form.connectionStrength}
                onChange={e => setForm({ ...form, connectionStrength: e.target.value as ConnectionStrength })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="new">🆕 New</option>
                <option value="warm">🤝 Warm</option>
                <option value="strong">💪 Strong</option>
                <option value="vip">⭐ VIP</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
              <input
                type="text"
                value={form.company}
                onChange={e => setForm({ ...form, company: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
              <input
                type="text"
                value={form.role}
                onChange={e => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">WhatsApp</label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={e => setForm({ ...form, whatsapp: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="+52 55 1234 5678"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">LinkedIn</label>
              <input
                type="url"
                value={form.linkedin}
                onChange={e => setForm({ ...form, linkedin: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="https://linkedin.com/in/..."
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Mexico City"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={form.country}
                onChange={e => setForm({ ...form, country: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="🇲🇽 Mexico"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">How did you meet?</label>
              <input
                type="text"
                value={form.howMet}
                onChange={e => setForm({ ...form, howMet: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Intro from Dan, conference, etc."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Where?</label>
              <input
                type="text"
                value={form.metAt}
                onChange={e => setForm({ ...form, metAt: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Singapore FinTech Summit"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">When did you meet?</label>
              <input
                type="date"
                value={form.metDate}
                onChange={e => setForm({ ...form, metDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Next Follow-up</label>
              <input
                type="date"
                value={form.nextFollowUp}
                onChange={e => setForm({ ...form, nextFollowUp: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tags (comma separated)</label>
            <input
              type="text"
              value={form.tags}
              onChange={e => setForm({ ...form, tags: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="investor, tech, singapore, fintech"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Key info, talking points, mutual connections..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-900 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition"
            >
              {contact ? 'Save Changes' : 'Add Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DetailModalProps {
  contact: Contact;
  isEditing: boolean;
  onClose: () => void;
  onEdit: () => void;
  onSave: (data: Partial<Contact>) => void;
  onDelete: () => void;
  onAddInteraction: (interaction: Omit<Contact['interactions'][0], 'id'>) => void;
}

function DetailModal({ contact, isEditing, onClose, onEdit, onSave, onDelete, onAddInteraction }: DetailModalProps) {
  const [showAddInteraction, setShowAddInteraction] = useState(false);
  const [interactionForm, setInteractionForm] = useState({
    type: 'meeting' as Contact['interactions'][0]['type'],
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  if (isEditing) {
    return (
      <ContactModal
        contact={contact}
        onClose={onClose}
        onSave={onSave}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-600 font-bold text-2xl">
                {contact.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-slate-900">{contact.name}</h2>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CONNECTION_COLORS[contact.connectionStrength]}`}>
                    {contact.connectionStrength.toUpperCase()}
                  </span>
                </div>
                {(contact.role || contact.company) && (
                  <p className="text-slate-600">{contact.role}{contact.role && contact.company && ' @ '}{contact.company}</p>
                )}
                {contact.location && <p className="text-slate-500 text-sm">📍 {contact.location}</p>}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={onEdit} className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition">
                ✏️
              </button>
              <button onClick={onDelete} className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition">
                🗑️
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Contact Info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-slate-600 hover:text-red-500">
                📧 {contact.email}
              </a>
            )}
            {contact.phone && (
              <a href={`tel:${contact.phone}`} className="flex items-center gap-2 text-slate-600 hover:text-red-500">
                📞 {contact.phone}
              </a>
            )}
            {contact.whatsapp && (
              <a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener" className="flex items-center gap-2 text-slate-600 hover:text-green-500">
                💬 WhatsApp
              </a>
            )}
            {contact.linkedin && (
              <a href={contact.linkedin} target="_blank" rel="noopener" className="flex items-center gap-2 text-slate-600 hover:text-blue-500">
                💼 LinkedIn
              </a>
            )}
          </div>

          {/* Tags */}
          {contact.tags.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {contact.tags.map(tag => (
                <span key={tag} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* How Met */}
          {(contact.howMet || contact.metAt || contact.metDate) && (
            <div className="bg-slate-50 rounded-lg p-4">
              <h4 className="font-medium text-slate-900 mb-2">How you met</h4>
              <p className="text-slate-600 text-sm">
                {contact.howMet}
                {contact.metAt && <span> at {contact.metAt}</span>}
                {contact.metDate && <span> ({formatDate(contact.metDate)})</span>}
              </p>
            </div>
          )}

          {/* Notes */}
          {contact.notes && (
            <div>
              <h4 className="font-medium text-slate-900 mb-2">Notes</h4>
              <p className="text-slate-600 text-sm whitespace-pre-wrap">{contact.notes}</p>
            </div>
          )}

          {/* Follow-up */}
          {contact.nextFollowUp && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <h4 className="font-medium text-orange-900">📅 Next Follow-up</h4>
              <p className="text-orange-700">{formatDate(contact.nextFollowUp)}</p>
            </div>
          )}

          {/* Interactions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-slate-900">Interaction History</h4>
              <button
                onClick={() => setShowAddInteraction(true)}
                className="text-sm text-red-500 hover:text-red-600 font-medium"
              >
                + Log Interaction
              </button>
            </div>
            
            {showAddInteraction && (
              <div className="bg-slate-50 rounded-lg p-4 mb-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={interactionForm.type}
                    onChange={e => setInteractionForm({ ...interactionForm, type: e.target.value as typeof interactionForm.type })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    {INTERACTION_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={interactionForm.date}
                    onChange={e => setInteractionForm({ ...interactionForm, date: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <textarea
                  placeholder="Notes about this interaction..."
                  value={interactionForm.notes}
                  onChange={e => setInteractionForm({ ...interactionForm, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setShowAddInteraction(false)}
                    className="px-3 py-1.5 text-sm text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      onAddInteraction(interactionForm);
                      setShowAddInteraction(false);
                      setInteractionForm({ type: 'meeting', date: new Date().toISOString().split('T')[0], notes: '' });
                    }}
                    className="px-3 py-1.5 text-sm bg-red-500 text-white rounded-lg"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            {contact.interactions.length === 0 ? (
              <p className="text-slate-500 text-sm">No interactions logged yet</p>
            ) : (
              <div className="space-y-2">
                {contact.interactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(int => {
                  const typeInfo = INTERACTION_TYPES.find(t => t.value === int.type);
                  return (
                    <div key={int.id} className="flex items-start gap-3 text-sm border-l-2 border-slate-200 pl-3 py-1">
                      <span>{typeInfo?.emoji || '📝'}</span>
                      <div>
                        <div className="text-slate-500">{formatDate(int.date)}</div>
                        {int.notes && <p className="text-slate-700">{int.notes}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
