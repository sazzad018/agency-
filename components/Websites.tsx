
import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { WebsiteInfo, Client } from '../types';
import { SearchIcon, GlobeIcon, PencilIcon, TrashIcon, PlusIcon, DownloadIcon } from './icons';
import WebsiteModal from './WebsiteModal';

const DetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div className="grid grid-cols-3 gap-4 py-2">
        <dt className="text-sm font-medium text-slate-500">{label}</dt>
        <dd className="text-sm text-slate-800 col-span-2">{value || <span className="text-slate-400">Not set</span>}</dd>
    </div>
);

const SectionCard: React.FC<{ title: string; children: React.ReactNode; className?: string; }> = ({ title, children, className }) => (
    <div className={`bg-white border border-slate-200 rounded-lg shadow-md ${className}`}>
        <h3 className="text-lg font-bold text-slate-900 p-4 border-b border-slate-200">{title}</h3>
        <div className="p-4">
            {children}
        </div>
    </div>
);

interface WebsitesProps {
    websites: WebsiteInfo[];
    clients: Client[];
    onAddWebsite: (website: Omit<WebsiteInfo, 'id'>) => void;
    onUpdateWebsite: (website: WebsiteInfo) => void;
    onDeleteWebsite: (id: number) => void;
    privacyPolicy: string;
    setActiveView: (view: string) => void;
}

const Websites: React.FC<WebsitesProps> = ({ websites, clients, onAddWebsite, onUpdateWebsite, onDeleteWebsite, privacyPolicy, setActiveView }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedWebsiteId, setSelectedWebsiteId] = useState<number | null>(websites[0]?.id ?? null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [websiteToEdit, setWebsiteToEdit] = useState<WebsiteInfo | null>(null);

    const prevWebsiteCountRef = useRef(websites.length);

    const selectedWebsite = useMemo(() => {
        return websites.find(w => w.id === selectedWebsiteId);
    }, [websites, selectedWebsiteId]);

    useEffect(() => {
        if (!selectedWebsite && websites.length > 0) {
            setSelectedWebsiteId(websites[0].id);
        }
    }, [selectedWebsite, websites]);
    
    useEffect(() => {
        if (websites.length > prevWebsiteCountRef.current) {
            const newWebsite = websites[0];
            if (newWebsite) {
              setSelectedWebsiteId(newWebsite.id);
            }
        }
        prevWebsiteCountRef.current = websites.length;
    }, [websites]);

    const filteredWebsites = useMemo(() => {
        return websites.filter(website => {
            const search = searchTerm.toLowerCase();
            if (!search) return true;
            return website.url.toLowerCase().includes(search) ||
                   website.clientName.toLowerCase().includes(search) ||
                   website.hostingProvider?.toLowerCase().includes(search) ||
                   website.domainRegistrar?.toLowerCase().includes(search) ||
                   website.cms?.toLowerCase().includes(search);
        });
    }, [websites, searchTerm]);

    const handleAddNew = () => {
        setWebsiteToEdit(null);
        setIsModalOpen(true);
    };

    const handleEdit = (website: WebsiteInfo) => {
        setWebsiteToEdit(website);
        setIsModalOpen(true);
    };
    
    const handleDownloadPdf = () => {
        if (!selectedWebsite) return;

        const companyInfo = {
            name: 'Social Ads Expert',
            phone: '01798205143',
            web: 'www.socialads.expert',
        };

        const htmlContent = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Website Report - ${selectedWebsite.url}</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    body { font-family: sans-serif; margin: 2rem; color: #111827; }
                    @media print {
                        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                        footer {
                            position: fixed; bottom: 0; left: 0; right: 0;
                            text-align: center; font-size: 0.75rem; color: #6b7280;
                            border-top: 1px solid #e5e7eb; padding-top: 0.5rem; margin: 0 2rem;
                        }
                    }
                    table { width: 100%; border-collapse: collapse; }
                    td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #e5e7eb; }
                    .notes { white-space: pre-wrap; background-color: #f9fafb; padding: 1rem; border-radius: 0.5rem; border: 1px solid #e5e7eb; }
                </style>
            </head>
            <body class="bg-white">
                <header class="mb-8 pb-4 border-b">
                    <h1 class="text-3xl font-bold">${companyInfo.name}</h1>
                    <h2 class="text-xl text-gray-600">Website Technical Report</h2>
                </header>
                
                <main>
                    <div class="mb-6 text-base">
                        <p><strong class="font-semibold text-gray-700">Client:</strong> ${selectedWebsite.clientName}</p>
                        <p><strong class="font-semibold text-gray-700">Website:</strong> <a href="https://${selectedWebsite.url}" class="text-blue-600">${selectedWebsite.url}</a></p>
                    </div>

                    <h3 class="text-2xl font-semibold mb-4 text-gray-800">Technical Details</h3>
                    <table>
                        <tbody>
                            <tr><td class="font-semibold bg-gray-50 w-1/3">Hosting Provider</td><td>${selectedWebsite.hostingProvider || 'N/A'}</td></tr>
                            <tr><td class="font-semibold bg-gray-50 w-1/3">Domain Registrar</td><td>${selectedWebsite.domainRegistrar || 'N/A'}</td></tr>
                            <tr><td class="font-semibold bg-gray-50 w-1/3">CMS / Framework</td><td>${selectedWebsite.cms || 'N/A'}</td></tr>
                            <tr><td class="font-semibold bg-gray-50 w-1/3">Nameservers</td><td>${selectedWebsite.nameservers?.join('<br>') || 'N/A'}</td></tr>
                        </tbody>
                    </table>

                    <h3 class="text-2xl font-semibold mt-8 mb-4 text-gray-800">Renewal Dates</h3>
                     <table>
                        <tbody>
                            <tr><td class="font-semibold bg-gray-50 w-1/3">Domain Expiry</td><td>${selectedWebsite.domainExpiryDate || 'N/A'}</td></tr>
                            <tr><td class="font-semibold bg-gray-50 w-1/3">Hosting Renewal</td><td>${selectedWebsite.hostingRenewalDate || 'N/A'}</td></tr>
                        </tbody>
                    </table>

                    <h3 class="text-2xl font-semibold mt-8 mb-4 text-gray-800">Notes</h3>
                    <div class="notes text-gray-800">
                        ${selectedWebsite.notes ? selectedWebsite.notes.replace(/\n/g, '<br>') : 'No notes available.'}
                    </div>
                </main>

                <footer class="mt-12">
                    <p>Report generated by ${companyInfo.name}</p>
                    <p>Contact: ${companyInfo.phone} | Website: ${companyInfo.web}</p>
                </footer>
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            setTimeout(() => {
                printWindow.focus();
                printWindow.print();
                printWindow.close();
            }, 500);
        }
    };

    return (
        <div className="flex flex-col h-full space-y-6">
            <WebsiteModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                clients={clients}
                onAddWebsite={onAddWebsite}
                onUpdateWebsite={onUpdateWebsite}
                websiteToEdit={websiteToEdit}
            />
             <div>
                <h1 className="text-3xl font-bold text-slate-900">🌐 Website Management</h1>
                <p className="text-slate-500 mt-1">Keep track of all client website details, hosting, and domains.</p>
            </div>
            <div className="flex-grow flex gap-6 overflow-hidden">
                {/* Left Pane: List */}
                <div className="w-full md:w-1/3 flex flex-col bg-white border border-slate-200 rounded-lg shadow-md">
                    <div className="p-4 border-b border-slate-200 flex-shrink-0 space-y-3">
                        <div className="flex items-center gap-2">
                           <div className="relative flex-grow">
                               <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5" />
                               <input type="text" placeholder="Search websites..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full bg-slate-100 pl-10 pr-4 py-2 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600" />
                           </div>
                           <button onClick={handleAddNew} className="flex-shrink-0 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700" title="Add New Website">
                                <PlusIcon className="h-5 w-5 text-white" />
                           </button>
                        </div>
                    </div>
                    <div className="overflow-y-auto custom-scrollbar">
                        {filteredWebsites.map(website => (
                            <div key={website.id} onClick={() => setSelectedWebsiteId(website.id)}
                                className={`flex items-center p-3 border-b border-slate-200 cursor-pointer transition-colors ${selectedWebsiteId === website.id ? 'bg-blue-100' : 'hover:bg-slate-50'}`}>
                                <GlobeIcon className="h-10 w-10" />
                                <div className="ml-3 flex-1 overflow-hidden">
                                    <p className="font-semibold text-sm text-slate-800 truncate">{website.url}</p>
                                    <p className="text-xs text-slate-500 truncate">{website.clientName}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Pane: Details */}
                <div className="w-full md:w-2/3 flex flex-col overflow-y-auto custom-scrollbar space-y-6">
                   {selectedWebsite ? (
                       <>
                         <div className="bg-white border border-slate-200 rounded-lg shadow-md p-6">
                            <div className="flex items-start justify-between">
                                <div className="space-y-1">
                                    <a href={`https://${selectedWebsite.url}`} target="_blank" rel="noopener noreferrer" className="text-3xl font-bold text-slate-900 hover:text-blue-500 hover:underline">{selectedWebsite.url}</a>
                                    <p className="text-slate-500">Managed for: <span className="font-semibold text-slate-600">{selectedWebsite.clientName}</span></p>
                                </div>
                                <div className="flex items-center gap-2">
                                   <button onClick={() => handleEdit(selectedWebsite)} className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-800 text-sm font-semibold rounded-md hover:bg-slate-200"><PencilIcon className="h-4 w-4" /> Edit</button>
                                   <button onClick={handleDownloadPdf} className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-800 text-sm font-semibold rounded-md hover:bg-slate-200"><DownloadIcon className="h-4 w-4" /> PDF</button>
                                   <button onClick={() => onDeleteWebsite(selectedWebsite.id)} className="p-2 text-slate-500 bg-slate-100 rounded-md hover:bg-slate-200"><TrashIcon className="h-4 w-4" /></button>
                                </div>
                            </div>
                         </div>
                         
                         <div className="space-y-6">
                             <SectionCard title="Technical Details">
                               <dl className="divide-y divide-slate-200">
                                   <DetailRow label="Hosting Provider" value={selectedWebsite.hostingProvider} />
                                   <DetailRow label="Domain Registrar" value={selectedWebsite.domainRegistrar} />
                                   <DetailRow label="CMS" value={selectedWebsite.cms} />
                                   <DetailRow label="Nameservers" value={
                                       selectedWebsite.nameservers && selectedWebsite.nameservers.length > 0
                                           ? <ul className="list-disc list-inside">{selectedWebsite.nameservers.map(ns => <li key={ns}>{ns}</li>)}</ul>
                                           : null
                                   } />
                               </dl>
                            </SectionCard>

                            <SectionCard title="Renewal Dates">
                               <dl className="divide-y divide-slate-200">
                                   <DetailRow label="Domain Expiry" value={selectedWebsite.domainExpiryDate} />
                                   <DetailRow label="Hosting Renewal" value={selectedWebsite.hostingRenewalDate} />
                               </dl>
                            </SectionCard>

                             <SectionCard title="Notes">
                                <p className="text-sm text-slate-700 whitespace-pre-wrap">
                                    {selectedWebsite.notes || <span className="text-slate-500">No notes for this website.</span>}
                                </p>
                            </SectionCard>

                             <SectionCard title="Global Privacy Policy">
                                <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap">
                                    <p>{privacyPolicy}</p>
                                </div>
                                <div className="mt-4 pt-4 border-t border-slate-200 flex justify-end">
                                    <button 
                                        onClick={() => setActiveView('Settings')}
                                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-800 text-sm font-semibold rounded-md hover:bg-slate-200"
                                    >
                                        <PencilIcon className="h-4 w-4" />
                                        Edit Policy in Settings
                                    </button>
                                </div>
                            </SectionCard>
                         </div>
                       </>
                   ) : (
                       <div className="flex-1 flex items-center justify-center text-center text-slate-500">
                           <div className="bg-white border border-slate-200 rounded-lg shadow-md p-12">
                                <h3 className="text-xl font-bold">Select a Website</h3>
                                <p>Choose a website from the list to see its details.</p>
                           </div>
                       </div>
                   )}
                </div>
            </div>
        </div>
    );
};

export default Websites;
