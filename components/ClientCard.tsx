import React from 'react';
import type { Client } from '../types';
import { MessengerIcon, WhatsAppIcon } from './icons';

interface ClientCardProps {
  client: {
      id: number;
      name: string;
      avatarUrl: string;
      projectCount: number;
      status: 'Active' | 'Inactive';
      tags?: string[];
      contact?: {
        whatsapp?: string;
        messenger?: string;
      };
  };
}

const ClientCard: React.FC<ClientCardProps> = ({ client }) => {
  return (
    <div className="bg-white p-4 rounded-lg flex flex-col items-start space-y-3 border border-slate-200 hover:bg-slate-50 hover:border-blue-500/50 transition-all duration-200">
      <div className="flex justify-between items-start w-full">
        <div className="flex items-center space-x-4">
          <img src={client.avatarUrl} alt={client.name} className="w-12 h-12 rounded-full" />
          <div>
            <p className="font-semibold text-slate-900">{client.name}</p>
            <p className="text-xs text-slate-500">{client.projectCount} active projects</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
            {client.contact?.whatsapp && (
                <a href={`https://wa.me/${client.contact.whatsapp}`} target="_blank" rel="noopener noreferrer" title="Chat on WhatsApp" className="p-1 text-slate-400 hover:text-green-500">
                    <WhatsAppIcon className="h-5 w-5" />
                </a>
            )}
            {client.contact?.messenger && (
                <a href={`https://m.me/${client.contact.messenger}`} target="_blank" rel="noopener noreferrer" title="Chat on Messenger" className="p-1 text-slate-400 hover:text-blue-500">
                    <MessengerIcon className="h-5 w-5" />
                </a>
            )}
        </div>
      </div>
      {client.tags && client.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {client.tags.map(tag => (
            <span key={tag} className="text-xs font-medium bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClientCard;