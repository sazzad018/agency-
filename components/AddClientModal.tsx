import React, { useState, useEffect } from 'react';
import type { Client, ClientStatus } from '../types';
import { XIcon } from './icons';

interface AddClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddClient: (clientInfo: Partial<Client> & Pick<Client, 'name' | 'email'>) => void;
}

const AddClientModal: React.FC<AddClientModalProps> = ({ isOpen, onClose, onAddClient }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<ClientStatus>('New');
  const [isHighValue, setIsHighValue] = useState(false);
  const [whatsapp, setWhatsapp] = useState('');
  const [messenger, setMessenger] = useState('');
  const [tags, setTags] = useState('');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setName('');
      setEmail('');
      setStatus('New');
      setIsHighValue(false);
      setWhatsapp('');
      setMessenger('');
      setTags('');
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      alert('Client Name and Email are required.');
      return;
    }

    const clientData: Partial<Client> & Pick<Client, 'name' | 'email'> = {
      name: name.trim(),
      email: email.trim(),
      status,
      isHighValue,
      contact: {
        whatsapp: whatsapp.trim() || undefined,
        messenger: messenger.trim() || undefined,
      },
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
    };
    
    // Cleanup empty objects/arrays
    if (!clientData.contact?.whatsapp && !clientData.contact?.messenger) {
        delete clientData.contact;
    }
    if (clientData.tags && clientData.tags.length === 0) {
        delete clientData.tags;
    }

    onAddClient(clientData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity duration-300" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 border border-slate-200 transform transition-all duration-300" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900">Add New Client</h2>
          <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-800 rounded-full hover:bg-slate-200">
            <XIcon className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label htmlFor="client-name" className="block text-sm font-medium text-slate-700 mb-1">Client Name</label>
              <input id="client-name" type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex-1">
              <label htmlFor="client-email" className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input id="client-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          
          <div className="flex gap-4 items-center">
            <div className="flex-1">
                 <label htmlFor="status" className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                 <select id="status" value={status} onChange={e => setStatus(e.target.value as ClientStatus)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="New">New</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                 </select>
            </div>
             <div className="flex items-center pt-6">
                 <input id="isHighValue" type="checkbox" checked={isHighValue} onChange={e => setIsHighValue(e.target.checked)} className="h-4 w-4 rounded bg-slate-100 border-slate-300 text-blue-600 focus:ring-blue-500" />
                 <label htmlFor="isHighValue" className="ml-2 block text-sm text-slate-700">High Value Client</label>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label htmlFor="whatsapp" className="block text-sm font-medium text-slate-700 mb-1">WhatsApp (Optional)</label>
              <input id="whatsapp" type="text" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex-1">
              <label htmlFor="messenger" className="block text-sm font-medium text-slate-700 mb-1">Messenger (Optional)</label>
              <input id="messenger" type="text" value={messenger} onChange={e => setMessenger(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div>
            <label htmlFor="tags" className="block text-sm font-medium text-slate-700 mb-1">Tags (comma-separated)</label>
            <input id="tags" type="text" value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g. SEO, Web Dev" className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">Add Client</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddClientModal;