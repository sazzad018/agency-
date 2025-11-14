
import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { Client, Project, Transaction, TransactionType, ClientStatus, CompanyInfo, AudioNote, Conversation } from '../types';
import { SearchIcon, StarIcon, MessengerIcon, WhatsAppIcon, PencilIcon, TagIcon, DollarSignIcon, PlusIcon, XIcon, SaveIcon, CopyIcon, CheckCircleIcon, TrashIcon, DownloadIcon, MicIcon, StopCircleIcon, MessageSquareIcon } from './icons';
import AddClientModal from './AddClientModal';
import AIActions from './AIActions';

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
};

const SectionCard: React.FC<{ title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }> = ({ title, children, className, action }) => (
    <div className={`bg-white border border-slate-200 rounded-lg shadow-md ${className}`}>
        <div className="flex justify-between items-center p-4 border-b border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {action}
        </div>
        <div className="p-4">
            {children}
        </div>
    </div>
);

interface ClientsProps {
    clients: Client[];
    projects: Project[];
    conversations: Conversation[];
    onUpdateClient: (client: Client) => void;
    onSelectConversation: (conversationId: number) => void;
    onAddTransaction: (clientId: number, transaction: Omit<Transaction, 'id'>) => void;
    onUpdateTransaction: (clientId: number, transaction: Transaction) => void;
    onDeleteTransaction: (clientId: number, transactionId: number) => void;
    onAddClient: (clientInfo: Partial<Client> & Pick<Client, 'name' | 'email'>) => void;
    companyInfo: CompanyInfo;
    onAddAudioNote: (clientId: number, audioNote: AudioNote) => void;
    onDeleteAudioNote: (clientId: number, audioNoteId: string) => void;
}

const Clients: React.FC<ClientsProps> = ({ clients, projects, conversations, onUpdateClient, onSelectConversation, onAddTransaction, onUpdateTransaction, onDeleteTransaction, onAddClient, companyInfo, onAddAudioNote, onDeleteAudioNote }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<ClientStatus | 'All'>('All');
    const [selectedClientId, setSelectedClientId] = useState<number | null>(clients[0]?.id ?? null);
    
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState<Partial<Client>>({});

    const [editingTransactionId, setEditingTransactionId] = useState<number | null>(null);
    const [editTransactionForm, setEditTransactionForm] = useState<Partial<Transaction>>({});

    const [copySuccess, setCopySuccess] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const prevClientCountRef = useRef(clients.length);
    
    // Voice note state
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const timerIntervalRef = useRef<number | null>(null);


    const selectedClient = useMemo(() => {
        return clients.find(c => c.id === selectedClientId);
    }, [clients, selectedClientId]);

    useEffect(() => {
        if (!selectedClient && clients.length > 0) {
            setSelectedClientId(clients[0].id);
        }
        if (selectedClient && isEditing && editForm.id !== selectedClient.id) {
            setIsEditing(false);
        }
        setEditingTransactionId(null);
    }, [selectedClient, clients, isEditing, editForm.id]);

    useEffect(() => {
        // If a client was just added (and it wasn't a deletion)
        if (clients.length > prevClientCountRef.current) {
            // The new client is prepended in App.tsx, so it's at index 0
            const newClient = clients[0];
            if (newClient) {
              setSelectedClientId(newClient.id);
            }
        }
        // Update the ref for the next render
        prevClientCountRef.current = clients.length;
    }, [clients]);
    
    const handleStartEditing = () => {
        if (!selectedClient) return;
        setEditForm({ ...selectedClient, tags: selectedClient.tags ?? [], notes: selectedClient.notes ?? '' });
        setIsEditing(true);
    };

    const handleCancelEditing = () => {
        setIsEditing(false);
        setEditForm({});
    };

    const handleSaveEditing = () => {
        if (!selectedClient || !editForm.id) return;

        const updatedClientData: Client = {
            ...selectedClient,
            ...editForm,
            tags: Array.isArray(editForm.tags)
                ? editForm.tags
                : (editForm.tags as unknown as string)?.split(',').map(t => t.trim()).filter(Boolean) ?? [],
        };

        if (updatedClientData.tags && updatedClientData.tags.length === 0) {
            delete updatedClientData.tags;
        }

        onUpdateClient(updatedClientData);
        setIsEditing(false);
    };

    const handleEditFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setEditForm(prev => ({...prev, [name]: value}));
    };

    const filteredClients = useMemo(() => {
        return clients
            .filter(client => {
                if (statusFilter === 'All') return true;
                return client.status === statusFilter;
            })
            .filter(client => {
                const search = searchTerm.toLowerCase();
                if (!search) return true;
                return client.name.toLowerCase().includes(search) ||
                    client.email.toLowerCase().includes(search) ||
                    (client.tags && client.tags.some(tag => tag.toLowerCase().includes(search)));
            });
    }, [clients, searchTerm, statusFilter]);

    const clientProjects = useMemo(() => {
        if (!selectedClient) return [];
        return projects.filter(p => p.clientName === selectedClient.name);
    }, [projects, selectedClient]);
    
    const [showAddForm, setShowAddForm] = useState(false);
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [type, setType] = useState<TransactionType>('expense');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

    const handleAddTransactionSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedClient) return;

        const numericAmount = parseFloat(amount);
        if (!description || isNaN(numericAmount) || numericAmount <= 0) {
            alert('Please fill in all fields with valid values.');
            return;
        }

        onAddTransaction(selectedClient.id, { date, description, amount: numericAmount, type });
        setShowAddForm(false);
        setDescription('');
        setAmount('');
    };
    
    const handleStartEditTransaction = (transaction: Transaction) => {
        setEditingTransactionId(transaction.id);
        setEditTransactionForm(transaction);
    };

    const handleCancelEditTransaction = () => {
        setEditingTransactionId(null);
        setEditTransactionForm({});
    };

    const handleSaveTransaction = () => {
        if (!selectedClient || !editTransactionForm.id) return;
        onUpdateTransaction(selectedClient.id, editTransactionForm as Transaction);
        setEditingTransactionId(null);
        setEditTransactionForm({});
    };

    const financialSummary = useMemo(() => {
        if (!selectedClient) return { totalTopUps: 0, totalExpenses: 0, balance: 0 };
        const totalTopUps = selectedClient.transactions
            .filter(t => t.type === 'top-up')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalExpenses = selectedClient.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        return { totalTopUps, totalExpenses, balance: selectedClient.balance };
    }, [selectedClient]);

    const handleCopyPortalLink = () => {
        if (!selectedClient) return;
        const portalUrl = new URL(window.location.href);
        portalUrl.search = '';
        portalUrl.hash = `portal_id=${selectedClient.id}`;

        navigator.clipboard.writeText(portalUrl.href).then(() => {
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        });
    };
    
    const handleAddClientWrapper = (clientData: Partial<Client> & Pick<Client, 'name' | 'email'>) => {
        onAddClient(clientData);
        setIsAddModalOpen(false);
    };

    const handleDownloadPdf = () => {
        if (!selectedClient) return;

        const { balance, totalTopUps, totalExpenses } = financialSummary;
        const currency = companyInfo.currency || 'USD';
        
        const formatCurrencyForPdf = (amount: number) => {
             try {
                return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
            } catch (e) {
                return `$${amount.toFixed(2)}`;
            }
        };

        const transactionRows = selectedClient.transactions.slice(0, 10).map(t => `
            <tr class="border-b">
                <td class="py-2 px-4">${t.date}</td>
                <td class="py-2 px-4">${t.description}</td>
                <td class="py-2 px-4 text-right ${t.type === 'top-up' ? 'text-green-600' : 'text-red-600'}">
                    ${t.type === 'top-up' ? '+' : '-'}${formatCurrencyForPdf(t.amount)}
                </td>
            </tr>
        `).join('');

        const htmlContent = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Financial Report for ${selectedClient.name}</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    body { font-family: sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    @page { size: A4; margin: 1in; }
                    @media print {
                         body { margin: 0; }
                         .report-container { box-shadow: none !important; border: none !important; }
                         footer {
                            position: fixed; bottom: 0; left: 1in; right: 1in;
                            text-align: center; font-size: 0.75rem; color: #6b7280;
                            border-top: 1px solid #e5e7eb; padding-top: 0.5rem;
                        }
                    }
                </style>
            </head>
            <body class="bg-white text-gray-800">
                <div class="report-container p-8">
                    <header class="flex justify-between items-start mb-8 pb-4 border-b">
                        <div>
                            <h1 class="text-3xl font-bold" style="color: ${companyInfo.logoColor};">${companyInfo.name}</h1>
                            <p class="text-gray-500">${companyInfo.address}</p>
                        </div>
                        <div class="text-right">
                            <h2 class="text-2xl font-semibold text-gray-600">Financial Report</h2>
                            <p class="text-gray-500">Date: ${new Date().toISOString().split('T')[0]}</p>
                        </div>
                    </header>

                    <div class="mb-8">
                        <h3 class="text-sm font-semibold text-gray-500 uppercase">Client</h3>
                        <p class="text-xl font-bold">${selectedClient.name}</p>
                        <p class="text-gray-600">${selectedClient.email}</p>
                    </div>

                    <div class="grid grid-cols-3 gap-4 mb-8 text-center">
                        <div class="bg-blue-50 p-4 rounded-lg">
                            <p class="text-sm text-blue-800 font-semibold">Current Balance</p>
                            <p class="text-2xl font-bold text-blue-900">${formatCurrencyForPdf(balance)}</p>
                        </div>
                        <div class="bg-green-50 p-4 rounded-lg">
                            <p class="text-sm text-green-800 font-semibold">Total Top-ups</p>
                            <p class="text-2xl font-bold text-green-900">${formatCurrencyForPdf(totalTopUps)}</p>
                        </div>
                        <div class="bg-red-50 p-4 rounded-lg">
                            <p class="text-sm text-red-800 font-semibold">Total Expenses</p>
                            <p class="text-2xl font-bold text-red-900">${formatCurrencyForPdf(totalExpenses)}</p>
                        </div>
                    </div>

                    <h3 class="text-xl font-semibold mb-4">Recent Transaction History (Last 10)</h3>
                    <table class="w-full">
                        <thead class="bg-gray-100">
                            <tr>
                                <th class="py-2 px-4 text-left font-semibold text-gray-600">Date</th>
                                <th class="py-2 px-4 text-left font-semibold text-gray-600">Description</th>
                                <th class="py-2 px-4 text-right font-semibold text-gray-600">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${transactionRows}
                        </tbody>
                    </table>
                    
                    <footer>
                        <p>${companyInfo.name} | ${companyInfo.phone} | ${companyInfo.web}</p>
                    </footer>
                </div>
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
            }, 500);
        }
    };

    const startRecording = async () => {
        if (!selectedClient) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = event => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.readAsDataURL(audioBlob);
                reader.onloadend = () => {
                    const base64data = reader.result as string;
                    const newAudioNote: AudioNote = {
                        id: Date.now().toString(),
                        dataUrl: base64data,
                        date: new Date().toISOString(),
                        duration: recordingTime,
                    };
                    onAddAudioNote(selectedClient.id, newAudioNote);
                };
                stream.getTracks().forEach(track => track.stop());
                if(timerIntervalRef.current) clearInterval(timerIntervalRef.current);
                setRecordingTime(0);
            };

            mediaRecorder.start();
            setIsRecording(true);
            timerIntervalRef.current = window.setInterval(() => {
                setRecordingTime(prevTime => prevTime + 1);
            }, 1000);

        } catch (err) {
            console.error("Error accessing microphone:", err);
            alert("Could not access microphone. Please check permissions.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if(timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        }
    };
    
    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };
    
    const handleNavigateToInbox = () => {
        if (!selectedClient) return;
        const conversation = conversations.find(c => c.clientId === selectedClient.id);
        if (conversation) {
            onSelectConversation(conversation.id);
        } else {
            alert("No conversation found for this client.");
        }
    };

    return (
        <div className="flex flex-col h-full space-y-6">
            <AddClientModal 
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onAddClient={handleAddClientWrapper}
            />
             <div>
                <h1 className="text-3xl font-bold text-slate-900">👥 Clients Command Center</h1>
                <p className="text-slate-500 mt-1">Manage and view detailed client information all in one place.</p>
            </div>
            <div className="flex-grow flex gap-6 overflow-hidden">
                {/* Left Pane: List */}
                <div className="w-full md:w-1/3 flex flex-col bg-white border border-slate-200 rounded-lg shadow-md">
                    <div className="p-4 border-b border-slate-200 flex-shrink-0 space-y-3">
                        <div className="flex items-center gap-2">
                           <div className="relative flex-grow">
                               <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5" />
                               <input type="text" placeholder="Search clients..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full bg-slate-100 pl-10 pr-4 py-2 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600" />
                           </div>
                           <button onClick={() => setIsAddModalOpen(true)} className="flex-shrink-0 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700" title="Add New Client" aria-label="Add New Client">
                                <PlusIcon className="h-5 w-5" />
                           </button>
                        </div>
                        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg">
                           {(['All', 'Active', 'New', 'Inactive'] as const).map(status => (
                               <button key={status} onClick={() => setStatusFilter(status)}
                                   className={`flex-1 px-2 py-1 text-xs font-bold rounded-md transition-colors duration-200 ${statusFilter === status ? 'bg-blue-600 text-white shadow' : 'text-slate-700 hover:bg-slate-200'}`}>
                                   {status}
                               </button>
                           ))}
                        </div>
                    </div>
                    <div className="overflow-y-auto custom-scrollbar">
                        {filteredClients.map(client => (
                            <div key={client.id} onClick={() => setSelectedClientId(client.id)}
                                className={`flex items-center p-3 border-b border-l-4 border-slate-200 cursor-pointer transition-colors ${selectedClientId === client.id ? 'bg-blue-100 border-blue-500' : 'border-transparent hover:bg-slate-50'}`}>
                                <img src={client.avatarUrl} alt={client.name} className="w-10 h-10 rounded-full" />
                                <div className="ml-3 flex-1 overflow-hidden">
                                    <p className="font-semibold text-sm text-slate-900 truncate">{client.name}</p>
                                    <p className="text-xs text-slate-500 truncate">{client.email}</p>
                                </div>
                                {client.isHighValue && <StarIcon className="h-5 w-5 flex-shrink-0 ml-2" filled />}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Pane: Details */}
                <div className="w-full md:w-2/3 flex flex-col overflow-y-auto custom-scrollbar space-y-6">
                   {selectedClient ? (
                       <>
                         <div className="bg-white border border-slate-200 rounded-lg shadow-md p-6">
                             <div className="flex items-start justify-between">
                                <div className="flex items-center gap-4">
                                    <img src={selectedClient.avatarUrl} alt={selectedClient.name} className="w-16 h-16 rounded-full" />
                                    <div className="space-y-1">
                                        {isEditing ? (
                                            <input type="text" name="name" value={editForm.name ?? ''} onChange={handleEditFormChange} className="bg-slate-100 text-3xl font-bold text-slate-900 p-1 rounded-md -ml-1" />
                                        ) : (
                                            <h2 className="text-3xl font-bold text-slate-900">{selectedClient.name}</h2>
                                        )}
                                        {isEditing ? (
                                             <input type="email" name="email" value={editForm.email ?? ''} onChange={handleEditFormChange} className="bg-slate-100 text-slate-600 p-1 rounded-md -ml-1 w-full" />
                                        ) : (
                                            <p className="text-slate-500">{selectedClient.email}</p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {isEditing ? (
                                        <>
                                            <button onClick={handleCancelEditing} className="px-3 py-1.5 bg-slate-200 text-slate-800 text-sm font-semibold rounded-md hover:bg-slate-300">Cancel</button>
                                            <button onClick={handleSaveEditing} className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700" aria-label="Save client changes"><SaveIcon className="h-4 w-4" /> Save</button>
                                        </>
                                    ) : (
                                       <>
                                        <button onClick={handleNavigateToInbox} className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-800 text-sm font-semibold rounded-md hover:bg-slate-200" aria-label="Message client"><MessageSquareIcon className="h-4 w-4" /> Message</button>
                                        <button onClick={handleStartEditing} className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-800 text-sm font-semibold rounded-md hover:bg-slate-200" aria-label="Edit client details"><PencilIcon className="h-4 w-4" /> Edit</button>
                                       </>
                                    )}
                                </div>
                             </div>
                         </div>
                         
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                           <div className="bg-white border border-slate-200 rounded-lg shadow-md p-4 flex items-center gap-4">
                                <div className="p-3 bg-blue-100 rounded-full"><DollarSignIcon className="h-6 w-6" /></div>
                                <div><p className="text-sm font-medium text-slate-500">Balance</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(financialSummary.balance)}</p></div>
                           </div>
                           <div className="bg-white border border-slate-200 rounded-lg shadow-md p-4 flex items-center gap-4">
                                <div className="p-3 bg-green-100 rounded-full"><PlusIcon className="h-6 w-6 text-green-500" /></div>
                                <div><p className="text-sm font-medium text-slate-500">Total Top-ups</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(financialSummary.totalTopUps)}</p></div>
                           </div>
                           <div className="bg-white border border-slate-200 rounded-lg shadow-md p-4 flex items-center gap-4">
                                <div className="p-3 bg-red-100 rounded-full"><PlusIcon className="h-6 w-6 text-red-500 transform rotate-45" /></div>
                                <div><p className="text-sm font-medium text-slate-500">Total Expenses</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(financialSummary.totalExpenses)}</p></div>
                           </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                             <SectionCard title="Client Details & Contact">
                                <div className="space-y-3">
                                    <div className="text-sm"><span className="text-slate-500 w-24 inline-block">Status</span>{isEditing ? (<select name="status" value={editForm.status ?? 'New'} onChange={handleEditFormChange} className="bg-slate-100 text-slate-800 p-1 rounded-md"><option>New</option><option>Active</option><option>Inactive</option></select>) : (<span className="text-slate-800 font-medium">{selectedClient.status}</span>)}</div>
                                    <div className="text-sm"><span className="text-slate-500 w-24 inline-block">High Value</span>{isEditing ? (<input type="checkbox" name="isHighValue" checked={editForm.isHighValue ?? false} onChange={(e) => setEditForm(p => ({...p, isHighValue: e.target.checked}))} className="form-checkbox bg-slate-100 border-slate-300 rounded text-blue-500 focus:ring-blue-500"/>) : (<span className="text-slate-800 font-medium">{selectedClient.isHighValue ? 'Yes' : 'No'}</span>)}</div>
                                    <div className="text-sm"><span className="text-slate-500 w-24 inline-block align-top">Tags</span>{isEditing ? (<input type="text" name="tags" value={Array.isArray(editForm.tags) ? editForm.tags.join(', ') : ''} onChange={handleEditFormChange} placeholder="SEO, Web Dev" className="bg-slate-100 text-slate-800 p-1 rounded-md w-full" />): (<div className="inline-flex flex-wrap gap-1.5">{(selectedClient.tags ?? []).map(t => <span key={t} className="text-xs font-medium bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{t}</span>)}</div>)}</div>
                                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200"><WhatsAppIcon className="h-5 w-5" />{isEditing ? (<input type="text" name="whatsapp" value={editForm.contact?.whatsapp ?? ''} onChange={(e) => setEditForm(p => ({...p, contact: {...p.contact, whatsapp: e.target.value}}))} className="bg-slate-100 text-slate-800 p-1 rounded-md w-full" />) : (<span className="text-sm text-slate-800">{selectedClient.contact?.whatsapp || 'N/A'}</span>)}</div>
                                    <div className="flex items-center gap-2"><MessengerIcon className="h-5 w-5" />{isEditing ? (<input type="text" name="messenger" value={editForm.contact?.messenger ?? ''} onChange={(e) => setEditForm(p => ({...p, contact: {...p.contact, messenger: e.target.value}}))} className="bg-slate-100 text-slate-800 p-1 rounded-md w-full" />) : (<span className="text-sm text-slate-800">{selectedClient.contact?.messenger || 'N/A'}</span>)}</div>
                                    <div className="pt-2 border-t border-slate-200"><label className="text-xs font-medium text-slate-600">Shareable Portal Link</label><div className="flex items-center gap-2 mt-1"><input type="text" readOnly value={`${window.location.origin}${window.location.pathname}#portal_id=${selectedClient.id}`} className="w-full bg-slate-200 p-1.5 rounded-md text-sm text-slate-500 select-all" /><button onClick={handleCopyPortalLink} className="p-2 bg-blue-600 text-white rounded-md hover:bg-blue-700" aria-label="Copy portal link">{copySuccess ? <CheckCircleIcon className="h-4 w-4"/> : <CopyIcon className="h-4 w-4"/>}</button></div></div>
                                </div>
                             </SectionCard>
                             <SectionCard title="Associated Projects">
                                 <div className="space-y-3">
                                    {clientProjects.length > 0 ? clientProjects.map(p => (
                                       <div key={p.id}>
                                           <div className="flex justify-between items-center text-sm"><span className="font-medium text-slate-800">{p.name}</span><span className="text-slate-500">{p.status}</span></div>
                                           <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1"><div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${p.progress}%` }}></div></div>
                                       </div>
                                   )) : <p className="text-sm text-slate-500">No projects for this client yet.</p>}
                                </div>
                             </SectionCard>
                        </div>
                         
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <SectionCard 
                                title="Client Notes & Action Plan" 
                                action={<AIActions textToAnalyze={selectedClient.notes} promptContext="clientNotes" />}
                            >
                                <div className="min-h-[200px]">{isEditing ? (<textarea name="notes" value={editForm.notes ?? ''} onChange={handleEditFormChange} rows={8} className="w-full bg-slate-100 text-slate-800 p-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" placeholder="Last conversation summary, next steps..."/>) : (selectedClient.notes ? (<div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap">{selectedClient.notes}</div>) : (<p className="text-sm text-slate-500 italic">No notes. Click 'Edit' to add.</p>))}</div>
                            </SectionCard>
                            <SectionCard title="Voice Notes">
                                <div className="h-full flex flex-col space-y-3 min-h-[200px]">
                                    <div className="flex-grow space-y-2 overflow-y-auto pr-2 custom-scrollbar">
                                        {(selectedClient.audioNotes ?? []).length > 0 ? (selectedClient.audioNotes?.map(note => (<div key={note.id} className="flex items-center gap-2 bg-slate-100 p-2 rounded-md group"><audio controls src={note.dataUrl} className="w-full h-8"></audio><div className="flex flex-col items-end text-xs text-slate-500 flex-shrink-0"><span>{new Date(note.date).toLocaleDateString()}</span><span>{formatTime(note.duration)}</span></div><button onClick={() => onDeleteAudioNote(selectedClient.id, note.id)} className="p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><TrashIcon className="h-4 w-4" /></button></div>))) : (<div className="flex items-center justify-center h-full"><p className="text-sm text-slate-500 italic">No voice notes.</p></div>)}
                                    </div>
                                    <div className="flex-shrink-0 pt-3 border-t border-slate-200">{isRecording ? (<button onClick={stopRecording} className="w-full flex items-center justify-center gap-3 px-4 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700 transition-colors animate-pulse"><StopCircleIcon className="h-5 w-5" /> Stop ({formatTime(recordingTime)})</button>) : (<button onClick={startRecording} className="w-full flex items-center justify-center gap-3 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-colors"><MicIcon className="h-5 w-5" /> Record</button>)}</div>
                                </div>
                            </SectionCard>
                        </div>

                         <SectionCard title="Financial History">
                             <div className="flex justify-end items-center gap-2 -mt-4 mb-4">
                                 <button onClick={() => setShowAddForm(!showAddForm)} className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-sm font-bold rounded-md hover:bg-blue-700 transition-colors"><PlusIcon className="h-4 w-4 text-white" />{showAddForm ? 'Cancel' : 'Add Transaction'}</button>
                                 <button onClick={handleDownloadPdf} className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-800 text-sm font-bold rounded-md hover:bg-slate-200 transition-colors" title="Download PDF Report"><DownloadIcon className="h-4 w-4" /> PDF</button>
                             </div>
                             {showAddForm && (
                                <div className="p-4 bg-slate-100 rounded-lg mb-4">
                                    <form onSubmit={handleAddTransactionSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                                        <div className="md:col-span-2"><label htmlFor="description" className="block text-xs font-medium text-slate-700 mb-1">Description</label><input id="description" type="text" value={description} onChange={e => setDescription(e.target.value)} required className="w-full bg-white p-2 rounded-md text-sm" /></div>
                                        <div><label htmlFor="amount" className="block text-xs font-medium text-slate-700 mb-1">Amount</label><input id="amount" type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required className="w-full bg-white p-2 rounded-md text-sm" /></div>
                                        <div><label htmlFor="type" className="block text-xs font-medium text-slate-700 mb-1">Type</label><select id="type" value={type} onChange={e => setType(e.target.value as TransactionType)} required className="w-full bg-white p-2 rounded-md text-sm"><option value="expense">Expense</option><option value="top-up">Top-up</option></select></div>
                                        <div className="md:col-span-4 text-right"><button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700">Save</button></div>
                                    </form>
                                </div>
                            )}
                            <div className="overflow-x-auto">
                               {selectedClient.transactions.length > 0 ? (
                                    <table className="min-w-full divide-y divide-slate-200">
                                       <thead className="bg-slate-50">
                                            <tr><th className="py-2 px-4 text-left text-xs font-semibold text-slate-500 uppercase">Date</th><th className="py-2 px-4 text-left text-xs font-semibold text-slate-500 uppercase">Description</th><th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">Amount</th><th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">Actions</th></tr>
                                       </thead>
                                       <tbody className="divide-y divide-slate-200">
                                           {selectedClient.transactions.map(t => (editingTransactionId === t.id ? (<tr key={t.id} className="bg-slate-100"><td className="p-2"><input type="date" value={editTransactionForm.date} onChange={e => setEditTransactionForm(p => ({...p, date: e.target.value}))} className="w-full bg-white p-1 rounded-md text-sm" /></td><td className="p-2"><input type="text" value={editTransactionForm.description} onChange={e => setEditTransactionForm(p => ({...p, description: e.target.value}))} className="w-full bg-white p-1 rounded-md text-sm" /></td><td className="p-2 flex items-center gap-1"><input type="number" value={editTransactionForm.amount} onChange={e => setEditTransactionForm(p => ({...p, amount: parseFloat(e.target.value) || 0}))} className="w-2/3 bg-white p-1 rounded-md text-sm" /><select value={editTransactionForm.type} onChange={e => setEditTransactionForm(p => ({...p, type: e.target.value as TransactionType}))} className="w-1/3 bg-white p-1 rounded-md text-sm"><option value="expense">Expense</option><option value="top-up">Top-up</option></select></td><td className="p-2 text-right"><div className="flex justify-end items-center gap-2"><button onClick={handleSaveTransaction} className="p-1" aria-label="Save transaction"><SaveIcon className="h-5 w-5"/></button><button onClick={handleCancelEditTransaction} className="p-1" aria-label="Cancel edit transaction"><XIcon className="h-5 w-5"/></button></div></td></tr>) : (<tr key={t.id} className="group hover:bg-slate-50"><td className="py-2 px-4 text-sm text-slate-500">{t.date}</td><td className="py-2 px-4 text-sm text-slate-800">{t.description}</td><td className={`py-2 px-4 text-sm text-right font-semibold ${t.type === 'top-up' ? 'text-green-500' : 'text-red-500'}`}>{t.type === 'top-up' ? '+' : '-'}{formatCurrency(t.amount)}</td><td className="py-2 px-4 text-right"><div className="flex justify-end items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => handleStartEditTransaction(t)} className="p-1" aria-label="Edit transaction"><PencilIcon className="h-4 w-4"/></button><button onClick={() => onDeleteTransaction(selectedClient.id, t.id)} className="p-1" aria-label="Delete transaction"><TrashIcon className="h-4 w-4"/></button></div></td></tr>)))}
                                       </tbody>
                                    </table>
                               ) : <p className="text-sm text-slate-500 text-center p-6">No transactions recorded.</p>}
                            </div>
                         </SectionCard>
                       </>
                   ) : (
                       <div className="flex-1 flex items-center justify-center text-center text-slate-500">
                           <div>
                                <h3 className="text-xl font-bold">Select a Client</h3>
                                <p>Choose a client from the list to see their details.</p>
                           </div>
                       </div>
                   )}
                </div>
            </div>
        </div>
    );
};

export default Clients;
