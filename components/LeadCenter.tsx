
import React, { useState, useMemo } from 'react';
import type { Lead, Client } from '../types';
import { WhatsAppIcon, MessengerIcon, SearchIcon, DownloadIcon } from './icons';

const sourceIcons: Record<Lead['source'], React.ReactElement> = {
    Messenger: <MessengerIcon className="h-5 w-5" />,
    WhatsApp: <WhatsAppIcon className="h-5 w-5" />,
};

interface LeadCenterProps {
  leads: Lead[];
  clients: Client[];
}

const LeadCenter: React.FC<LeadCenterProps> = ({ leads, clients }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sourceFilter, setSourceFilter] = useState<'All' | 'WhatsApp' | 'Messenger'>('All');
  const [hasPhoneFilter, setHasPhoneFilter] = useState<'any' | 'yes' | 'no'>('any');
  const [hasWebsiteFilter, setHasWebsiteFilter] = useState<'any' | 'yes' | 'no'>('any');

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    clients.forEach(client => {
      client.tags?.forEach(tag => tags.add(tag));
    });
    return Array.from(tags).sort();
  }, [clients]);
  
  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const filteredLeads = useMemo(() => {
    return leads
      .filter(lead => { // Search Term
        const search = searchTerm.toLowerCase();
        if (!search) return true;
        return lead.clientName.toLowerCase().includes(search) ||
               lead.phoneNumber?.includes(search) ||
               lead.websiteUrl?.toLowerCase().includes(search);
      })
      .filter(lead => { // Source filter
          if (sourceFilter === 'All') return true;
          return lead.source === sourceFilter;
      })
      .filter(lead => { // Has Phone
        if (hasPhoneFilter === 'yes') return !!lead.phoneNumber;
        if (hasPhoneFilter === 'no') return !lead.phoneNumber;
        return true;
      })
      .filter(lead => { // Has Website
        if (hasWebsiteFilter === 'yes') return !!lead.websiteUrl;
        if (hasWebsiteFilter === 'no') return !lead.websiteUrl;
        return true;
      })
      .filter(lead => { // Tags
        if (selectedTags.length === 0) return true;
        const client = clients.find(c => c.name === lead.clientName);
        if (!client || !client.tags) return false;
        // Lead must have all selected tags
        return selectedTags.every(tag => client.tags?.includes(tag));
      });
  }, [leads, clients, searchTerm, selectedTags, hasPhoneFilter, hasWebsiteFilter, sourceFilter]);
  
  const downloadFile = (filename: string, content: string, mimeType: string) => {
    const dataUri = `data:${mimeType};charset=utf-8,${encodeURIComponent(content)}`;
    const link = document.createElement('a');
    link.href = dataUri;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportCsv = () => {
    if (filteredLeads.length === 0) {
        alert("No leads to export in the current view.");
        return;
    }

    const headers = ['Client Name', 'Phone Number', 'Website URL', 'Source', 'Captured At', 'Client Tags'];
    
    const escapeCsv = (val: string | undefined | null) => {
        if (val === undefined || val === null) return '';
        const str = String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const csvRows = [headers.join(',')];

    filteredLeads.forEach(lead => {
        const client = clients.find(c => c.name === lead.clientName);
        const tags = client?.tags?.join('; ') ?? '';

        const row = [
            escapeCsv(lead.clientName),
            escapeCsv(lead.phoneNumber),
            escapeCsv(lead.websiteUrl),
            escapeCsv(lead.source),
            escapeCsv(lead.capturedAt),
            escapeCsv(tags)
        ];
        csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    downloadFile('leads_export.csv', csvContent, 'text/csv');
  };
  
  const handleExportPhones = () => {
    const leadsWithPhones = filteredLeads.filter(lead => lead.phoneNumber);

    if (leadsWithPhones.length === 0) {
      alert("No leads with phone numbers in the current view to export.");
      return;
    }

    const phoneNumbers = leadsWithPhones.map(lead => lead.phoneNumber).join('\n');
    downloadFile('phone_numbers.txt', phoneNumbers, 'text/plain');
  };


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">🎯 Lead Center</h1>
        <p className="text-slate-500 mt-1">Filter, manage, and export automatically captured contact info.</p>
      </div>

      {/* Filter Controls */}
      <div className="space-y-4 bg-white p-4 rounded-lg border border-slate-200 shadow-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {/* Search */}
            <div className="relative">
                 <label htmlFor="search" className="block text-sm font-medium text-slate-700 mb-1">Search</label>
                <SearchIcon className="absolute left-3 top-9 -translate-y-1/2 h-5 w-5" />
                <input type="text" id="search" placeholder="By name, phone, website..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-100 pl-10 pr-4 py-2 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600" />
            </div>
            {/* Source Filter */}
            <div>
                 <label htmlFor="source-filter" className="block text-sm font-medium text-slate-700 mb-1">Source</label>
                 <select id="source-filter" value={sourceFilter} onChange={e => setSourceFilter(e.target.value as any)} className="w-full bg-slate-100 px-3 py-2 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600">
                    <option value="All">All Sources</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Messenger">Messenger</option>
                 </select>
            </div>
            {/* Has Phone Filter */}
            <div>
                 <label htmlFor="phone-filter" className="block text-sm font-medium text-slate-700 mb-1">Has Phone Number</label>
                 <select id="phone-filter" value={hasPhoneFilter} onChange={e => setHasPhoneFilter(e.target.value as any)} className="w-full bg-slate-100 px-3 py-2 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600">
                    <option value="any">Any</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                 </select>
            </div>
             {/* Has Website Filter */}
            <div>
                 <label htmlFor="website-filter" className="block text-sm font-medium text-slate-700 mb-1">Has Website</label>
                 <select id="website-filter" value={hasWebsiteFilter} onChange={e => setHasWebsiteFilter(e.target.value as any)} className="w-full bg-slate-100 px-3 py-2 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600">
                    <option value="any">Any</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                 </select>
            </div>
             {/* Export Buttons */}
             <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Export Data</label>
                 <div className="flex gap-2">
                    <button onClick={handleExportCsv} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-200 text-sm text-slate-800 font-semibold rounded-md hover:bg-slate-300 transition-colors" title="Export all filtered data to CSV">
                        <DownloadIcon className="h-4 w-4" /> CSV
                    </button>
                    <button onClick={handleExportPhones} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-200 text-sm text-slate-800 font-semibold rounded-md hover:bg-slate-300 transition-colors" title="Export phone numbers from filtered leads">
                        <DownloadIcon className="h-4 w-4" /> Phones
                    </button>
                 </div>
             </div>
        </div>
        {allTags.length > 0 && (
            <div>
                 <label className="block text-sm font-medium text-slate-700 mb-2">Filter by Tags</label>
                 <div className="flex flex-wrap gap-2">
                    {allTags.map(tag => (
                        <button key={tag} onClick={() => handleTagToggle(tag)}
                            className={`px-3 py-1 text-xs font-semibold rounded-full border transition-colors duration-200
                                ${selectedTags.includes(tag) ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200 hover:border-slate-300'}`}>
                            {tag}
                        </button>
                    ))}
                    {selectedTags.length > 0 && (
                        <button onClick={() => setSelectedTags([])} className="text-xs text-slate-500 hover:text-slate-800 underline">Clear</button>
                    )}
                 </div>
            </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          {filteredLeads.length > 0 ? (
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th scope="col" className="py-3.5 px-4 text-left text-sm font-semibold text-slate-800 sm:pl-6">Client</th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-slate-800">Contact Info</th>
                   <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-slate-800">Tags</th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-slate-800">Source</th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-slate-800">Captured At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredLeads.map((lead) => {
                  const client = clients.find(c => c.name === lead.clientName);
                  return (
                      <tr key={lead.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                          <div className="flex items-center">
                            <div className="h-10 w-10 flex-shrink-0">
                              <img className="h-10 w-10 rounded-full" src={lead.clientAvatarUrl} alt={lead.clientName} />
                            </div>
                            <div className="ml-4">
                              <div className="font-medium text-slate-900">{lead.clientName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-600">
                          {lead.phoneNumber && <div className="mb-1">{lead.phoneNumber}</div>}
                          {lead.websiteUrl && (
                            <a href={!lead.websiteUrl.startsWith('http') ? `//${lead.websiteUrl}` : lead.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline break-all">
                              {lead.websiteUrl}
                            </a>
                          )}
                        </td>
                        <td className="px-3 py-4 text-sm text-slate-600">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                                {client?.tags?.map(tag => (
                                    <span key={tag} className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{tag}</span>
                                ))}
                            </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-600">
                            <div className="flex items-center gap-2">
                               {sourceIcons[lead.source]}
                               <span>{lead.source}</span>
                            </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-500">{lead.capturedAt}</td>
                      </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-16 px-6">
                <h3 className="text-lg font-semibold text-slate-800">No leads match your criteria</h3>
                <p className="mt-2 text-sm text-slate-500">
                    Try adjusting your filters or search term. New leads from your Inbox will appear here automatically.
                </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadCenter;
