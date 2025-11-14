import React, { useState, useEffect, useRef } from 'react';
import type { Client, CalendarEvent, ReminderOption } from '../types';
import { XIcon } from './icons';

interface AddEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: Omit<CalendarEvent, 'id'>) => void;
  clients: Client[];
  selectedDate: string;
}

const AddEventModal: React.FC<AddEventModalProps> = ({ isOpen, onClose, onSave, clients, selectedDate }) => {
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [reminder, setReminder] = useState<ReminderOption>('none');
  
  const [clientSearch, setClientSearch] = useState('');
  const [isClientListOpen, setIsClientListOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setClientId('');
      setClientSearch('');
      setNotes('');
      setReminder('none');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
            setIsClientListOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Event title is required.');
      return;
    }
    onSave({
      title: title.trim(),
      date: selectedDate,
      clientId: clientId ? parseInt(clientId, 10) : undefined,
      notes: notes.trim() || undefined,
      reminder,
    });
    onClose();
  };
  
  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(clientSearch.toLowerCase()) || 
    c.contact?.whatsapp?.includes(clientSearch)
  );

  const handleClientSelect = (client: Client) => {
    setClientId(client.id.toString());
    setClientSearch(client.name);
    setIsClientListOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 border border-slate-200 transform transition-all" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900">Add Event for {new Date(selectedDate + 'T00:00:00').toLocaleDateString()}</h2>
          <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-800 rounded-full hover:bg-slate-200">
            <XIcon className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="event-title" className="block text-sm font-medium text-slate-700 mb-1">Event Title</label>
            <input id="event-title" type="text" value={title} onChange={e => setTitle(e.target.value)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div ref={searchRef}>
              <label htmlFor="client-link" className="block text-sm font-medium text-slate-700 mb-1">Link Client (Optional)</label>
              <div className="relative">
                <input 
                  id="client-link"
                  type="text"
                  value={clientSearch}
                  onChange={e => { setClientSearch(e.target.value); setClientId(''); setIsClientListOpen(true); }}
                  onFocus={() => setIsClientListOpen(true)}
                  placeholder="Search name or number..."
                  className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {isClientListOpen && (
                    <ul className="absolute z-10 w-full bg-white mt-1 rounded-md shadow-lg max-h-40 overflow-auto border border-slate-200">
                       <li onClick={() => { setClientId(''); setClientSearch('No Client'); setIsClientListOpen(false); }} className="p-2 text-slate-500 hover:bg-slate-100 cursor-pointer text-sm">
                            No Client
                        </li>
                        {filteredClients.length > 0 ? filteredClients.map(client => (
                            <li key={client.id} onClick={() => handleClientSelect(client)} className="p-2 hover:bg-slate-100 cursor-pointer text-slate-800">
                                {client.name} <span className="text-xs text-slate-500">{client.contact?.whatsapp}</span>
                            </li>
                        )) : (
                           <li className="p-2 text-slate-500 text-sm">No clients found.</li>
                        )}
                    </ul>
                )}
              </div>
            </div>
            <div>
              <label htmlFor="reminder" className="block text-sm font-medium text-slate-700 mb-1">Set Reminder</label>
              <select id="reminder" value={reminder} onChange={e => setReminder(e.target.value as ReminderOption)} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="none">None</option>
                <option value="15m">15 minutes before</option>
                <option value="1h">1 hour before</option>
                <option value="1d">1 day before</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-1">Notes (Optional)</label>
            <textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">Save Event</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEventModal;