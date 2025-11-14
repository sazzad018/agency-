import React, { useState, useEffect } from 'react';
import type { Client, WebsiteInfo } from '../types';
import { XIcon } from './icons';

interface WebsiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddWebsite: (website: Omit<WebsiteInfo, 'id'>) => void;
  onUpdateWebsite: (website: WebsiteInfo) => void;
  clients: Client[];
  websiteToEdit?: WebsiteInfo | null;
}

const WebsiteModal: React.FC<WebsiteModalProps> = ({ isOpen, onClose, onAddWebsite, onUpdateWebsite, clients, websiteToEdit }) => {
  const [formData, setFormData] = useState({
      clientId: clients[0]?.id.toString() ?? '',
      url: '',
      hostingProvider: '',
      domainRegistrar: '',
      nameservers: '',
      domainExpiryDate: '',
      hostingRenewalDate: '',
      cms: '',
      notes: '',
  });

  useEffect(() => {
    if (isOpen) {
      if (websiteToEdit) {
        setFormData({
          clientId: websiteToEdit.clientId.toString(),
          url: websiteToEdit.url || '',
          hostingProvider: websiteToEdit.hostingProvider || '',
          domainRegistrar: websiteToEdit.domainRegistrar || '',
          nameservers: websiteToEdit.nameservers?.join(', ') || '',
          domainExpiryDate: websiteToEdit.domainExpiryDate || '',
          hostingRenewalDate: websiteToEdit.hostingRenewalDate || '',
          cms: websiteToEdit.cms || '',
          notes: websiteToEdit.notes || '',
        });
      } else {
        // Reset form for adding new
        setFormData({
          clientId: clients[0]?.id.toString() ?? '',
          url: '',
          hostingProvider: '',
          domainRegistrar: '',
          nameservers: '',
          domainExpiryDate: '',
          hostingRenewalDate: '',
          cms: '',
          notes: '',
        });
      }
    }
  }, [isOpen, websiteToEdit, clients]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find(c => c.id === parseInt(formData.clientId, 10));
    if (!client || !formData.url.trim()) {
      alert('Please select a client and enter a website URL.');
      return;
    }
    
    const websiteData = {
      clientId: parseInt(formData.clientId, 10),
      clientName: client.name,
      url: formData.url.trim(),
      hostingProvider: formData.hostingProvider.trim() || undefined,
      domainRegistrar: formData.domainRegistrar.trim() || undefined,
      nameservers: formData.nameservers.split(',').map(ns => ns.trim()).filter(Boolean),
      domainExpiryDate: formData.domainExpiryDate || undefined,
      hostingRenewalDate: formData.hostingRenewalDate || undefined,
      cms: formData.cms.trim() || undefined,
      notes: formData.notes.trim() || undefined,
    };
    
    if (websiteData.nameservers.length === 0) {
        delete websiteData.nameservers;
    }

    if (websiteToEdit) {
      onUpdateWebsite({ ...websiteData, id: websiteToEdit.id });
    } else {
      onAddWebsite(websiteData);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity duration-300" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-6 border border-slate-200 transform transition-all duration-300" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900">{websiteToEdit ? 'Edit Website' : 'Add New Website'}</h2>
          <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-800 rounded-full hover:bg-slate-200">
            <XIcon className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label htmlFor="clientId" className="block text-sm font-medium text-slate-700 mb-1">Client</label>
                <select id="clientId" name="clientId" value={formData.clientId} onChange={handleChange} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>{client.name}</option>
                  ))}
                </select>
            </div>
             <div>
                <label htmlFor="url" className="block text-sm font-medium text-slate-700 mb-1">Website URL</label>
                <input id="url" name="url" type="text" value={formData.url} onChange={handleChange} required placeholder="example.com" className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
             </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label htmlFor="hostingProvider" className="block text-sm font-medium text-slate-700 mb-1">Hosting Provider</label>
                <input id="hostingProvider" name="hostingProvider" type="text" value={formData.hostingProvider} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
             </div>
             <div>
                <label htmlFor="domainRegistrar" className="block text-sm font-medium text-slate-700 mb-1">Domain Registrar</label>
                <input id="domainRegistrar" name="domainRegistrar" type="text" value={formData.domainRegistrar} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
             </div>
          </div>
          
           <div>
              <label htmlFor="nameservers" className="block text-sm font-medium text-slate-700 mb-1">Nameservers (comma-separated)</label>
              <input id="nameservers" name="nameservers" type="text" value={formData.nameservers} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label htmlFor="domainExpiryDate" className="block text-sm font-medium text-slate-700 mb-1">Domain Expiry Date</label>
                <input id="domainExpiryDate" name="domainExpiryDate" type="date" value={formData.domainExpiryDate} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
             </div>
             <div>
                <label htmlFor="hostingRenewalDate" className="block text-sm font-medium text-slate-700 mb-1">Hosting Renewal Date</label>
                <input id="hostingRenewalDate" name="hostingRenewalDate" type="date" value={formData.hostingRenewalDate} onChange={handleChange} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
             </div>
          </div>
          
          <div>
              <label htmlFor="cms" className="block text-sm font-medium text-slate-700 mb-1">CMS / Framework</label>
              <input id="cms" name="cms" type="text" value={formData.cms} onChange={handleChange} placeholder="e.g., WordPress, Shopify, Next.js" className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
           </div>
           
           <div>
              <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
              <textarea id="notes" name="notes" value={formData.notes} onChange={handleChange} rows={4} placeholder="Add any relevant credentials, staging links, or notes..." className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
           </div>

          <div className="flex justify-end gap-4 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">{websiteToEdit ? 'Save Changes' : 'Add Website'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WebsiteModal;