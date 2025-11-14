
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { MessengerIcon, WhatsAppIcon, PaperclipIcon, SendIcon, MicIcon, ClockIcon, XIcon, SparklesIcon, SearchIcon, UserCheckIcon, UserPlusIcon, BellIcon, SaveIcon } from './icons';
import type { Conversation, Message, MessageSource, Client, Lead, Meeting, CalendarEvent, ReminderOption } from '../types';
import ScheduleMeetingModal from './ScheduleMeetingModal';
import { generateSmartReplies } from '../services/geminiService';
import AIActions from './AIActions';
import QuickMessageWidget from './QuickMessageWidget';

const sourceIcons: Record<MessageSource, React.ReactElement> = {
    Messenger: <MessengerIcon className="h-5 w-5" />,
    WhatsApp: <WhatsAppIcon className="h-5 w-5" />,
};

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface InboxProps {
    clients: Client[];
    leads: Lead[];
    conversations: Conversation[];
    onUpdateConversations: (conversations: Conversation[]) => void;
    onAddClient: (clientInfo: Partial<Client> & Pick<Client, 'name' | 'email'>) => void;
    onUpdateClient: (client: Client) => void;
    onAddLead: (lead: Omit<Lead, 'id'>) => void;
    onScheduleMeeting: (meeting: Omit<Meeting, 'id'>) => void;
    onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
    selectedConversationId: number | null;
    onClearSelection: () => void;
    isWhatsAppConnected: boolean;
    isMessengerConnected: boolean;
    setActiveView: (view: string) => void;
}

const formatTimestamp = (isoString: string): string => {
    const messageDate = new Date(isoString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate >= today) {
        return messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    }
    if (messageDate >= yesterday) {
        return 'Yesterday';
    }
    return messageDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

const Inbox: React.FC<InboxProps> = ({ clients, leads, conversations, onUpdateConversations, onAddClient, onUpdateClient, onAddLead, onScheduleMeeting, onAddEvent, selectedConversationId, onClearSelection }) => {
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [newMessage, setNewMessage] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
    const [smartReplies, setSmartReplies] = useState<string[]>([]);
    const [isGeneratingReplies, setIsGeneratingReplies] = useState(false);
    const [activeTab, setActiveTab] = useState<'all' | 'whatsapp' | 'messenger'>('all');

    const [conversionCandidate, setConversionCandidate] = useState<Conversation | null>(null);
    const [conversionTags, setConversionTags] = useState('');

    const [activeInfoTab, setActiveInfoTab] = useState<'profile' | 'notes' | 'reminders'>('profile');
    const [clientNotes, setClientNotes] = useState('');
    const [isNoteDirty, setIsNoteDirty] = useState(false);
    const [reminderTitle, setReminderTitle] = useState('');
    const [reminderDate, setReminderDate] = useState(new Date().toISOString().split('T')[0]);
    
    const messageEndRef = useRef<HTMLDivElement | null>(null);
    const recognitionRef = useRef<any | null>(null);
    const messageBeforeListening = useRef('');

    const sortedConversations = useMemo(() => {
       return [...conversations].sort((a, b) => new Date(b.lastMessageTimestamp).getTime() - new Date(a.lastMessageTimestamp).getTime());
    }, [conversations]);

    useEffect(() => {
        if (selectedConversationId) {
            const conversationToSelect = sortedConversations.find(c => c.id === selectedConversationId);
            setSelectedConversation(conversationToSelect || null);
            onClearSelection();
        } else if (!selectedConversation) {
            setSelectedConversation(sortedConversations[0] || null);
        }
    }, [selectedConversationId, sortedConversations, onClearSelection, selectedConversation]);

    const extractAndAddLead = useCallback((conversation: Conversation) => {
        let phoneNumber: string | null = null;
        let websiteUrl: string | null = null;
        const phoneRegex = /(?:\+88)?01[3-9]\d{8}|\b\d{10,14}\b/g;
        const urlRegex = /(https?:\/\/[^\s"']+|www\.[^\s"']+\.[a-zA-Z]{2,})/g;
        for (const message of conversation.messages) {
            if (message.sender === 'user') {
                const phoneMatch = message.text.match(phoneRegex);
                if (phoneMatch && !phoneNumber) phoneNumber = phoneMatch[0];
                const urlMatch = message.text.match(urlRegex);
                if (urlMatch && !websiteUrl) websiteUrl = urlMatch[0];
            }
            if (phoneNumber && websiteUrl) break;
        }
        if (phoneNumber || websiteUrl) {
            const existingLead = leads.find(l => l.conversationId === conversation.id);
            if (!existingLead || (phoneNumber && !existingLead.phoneNumber) || (websiteUrl && !existingLead.websiteUrl)) {
                onAddLead({
                    conversationId: conversation.id,
                    clientName: conversation.clientName,
                    clientAvatarUrl: conversation.clientAvatarUrl,
                    phoneNumber: phoneNumber ?? undefined,
                    websiteUrl: websiteUrl ?? undefined,
                    source: conversation.source,
                    capturedAt: new Date().toISOString().split('T')[0],
                });
            }
        }
    }, [leads, onAddLead]);

    useEffect(() => {
        if (selectedConversation) {
            extractAndAddLead(selectedConversation);
        }
    }, [selectedConversation, extractAndAddLead]);

    useEffect(() => {
        messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [selectedConversation?.messages]);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'bn-BD';
            recognition.onstart = () => { messageBeforeListening.current = newMessage; setIsListening(true); };
            recognition.onend = () => setIsListening(false);
            recognition.onerror = (event: any) => { console.error('Speech recognition error:', event.error); setIsListening(false); };
            recognition.onresult = (event: any) => {
                let interimTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    interimTranscript += event.results[i][0].transcript;
                }
                setNewMessage(messageBeforeListening.current + interimTranscript);
            };
            recognitionRef.current = recognition;
        }
        return () => recognitionRef.current?.stop();
    }, [newMessage]);

     useEffect(() => {
        const fetchSmartReplies = async () => {
            if (!selectedConversation) { setSmartReplies([]); return; }
            const lastMessage = selectedConversation.messages[selectedConversation.messages.length - 1];
            if (lastMessage && lastMessage.sender === 'user') {
                setIsGeneratingReplies(true);
                setSmartReplies([]);
                try {
                    const replies = await generateSmartReplies(selectedConversation.messages.slice(-5), []);
                    setSmartReplies(replies);
                } catch (error) { console.error("Failed to generate smart replies:", error); } 
                finally { setIsGeneratingReplies(false); }
            } else { setSmartReplies([]); }
        };
        const timer = setTimeout(fetchSmartReplies, 500);
        return () => clearTimeout(timer);
    }, [selectedConversation]);

    const handleSendMessage = () => {
        if (!newMessage.trim() || !selectedConversation) return;
        const message: Message = { id: Date.now(), text: newMessage.trim(), sender: 'agent', timestamp: new Date().toISOString() };
        const updatedConversations = conversations.map(convo => {
            if (convo.id === selectedConversation.id) {
                const newConvo = { ...convo, messages: [...convo.messages, message], lastMessage: newMessage.trim(), lastMessageTimestamp: message.timestamp };
                setSelectedConversation(newConvo);
                return newConvo;
            }
            return convo;
        });
        onUpdateConversations(updatedConversations);
        setNewMessage('');
    };

    const toggleListening = () => {
        if (!recognitionRef.current) return;
        isListening ? recognitionRef.current.stop() : recognitionRef.current.start();
    };
    
    const handleConfirmScheduleMeeting = (details: { title: string; date: string; time: string }) => {
        if (!selectedConversation) return;
        onScheduleMeeting({ title: details.title, clientName: selectedConversation.clientName, clientAvatarUrl: selectedConversation.clientAvatarUrl, date: details.date, time: details.time });
        const confirmationMessage = `Meeting confirmed: "${details.title}" on ${details.date} at ${details.time}.`;
        const message: Message = { id: Date.now(), text: confirmationMessage, sender: 'agent', timestamp: new Date().toISOString() };
        const updatedConversations = conversations.map(convo => {
            if (convo.id === selectedConversation.id) {
                const newConvo = { ...convo, messages: [...convo.messages, message], lastMessage: confirmationMessage, lastMessageTimestamp: message.timestamp };
                setSelectedConversation(newConvo);
                return newConvo;
            }
            return convo;
        });
        onUpdateConversations(updatedConversations);
        setIsMeetingModalOpen(false);
    };

    const filteredConversations = sortedConversations.filter(convo => {
        const inTab = activeTab === 'all' || convo.source.toLowerCase() === activeTab;
        if (!inTab) return false;
        if (!searchQuery) return true;
        return convo.clientName.toLowerCase().includes(searchQuery.toLowerCase());
    });

    const currentClient = useMemo(() => {
        if (!selectedConversation) return null;
        return clients.find(c => c.id === selectedConversation.clientId || c.name.toLowerCase() === selectedConversation.clientName.toLowerCase());
    }, [clients, selectedConversation]);

    const currentLead = useMemo(() => {
        if (!selectedConversation) return null;
        return leads.find(l => l.conversationId === selectedConversation.id);
    }, [leads, selectedConversation]);

    useEffect(() => {
        setClientNotes(currentClient?.notes || '');
        setIsNoteDirty(false);
    }, [currentClient]);

    const handleConfirmConversion = () => {
        if (!conversionCandidate) return;
        const leadInfo = leads.find(l => l.conversationId === conversionCandidate.id);
        const clientName = conversionCandidate.clientName;
        const clientNameHandle = clientName.toLowerCase().replace(/[\s.]/g, '');
        const contactInfo: Client['contact'] = {};
        if (leadInfo?.phoneNumber) contactInfo.whatsapp = leadInfo.phoneNumber;
        if (conversionCandidate.source === 'Messenger') contactInfo.messenger = clientNameHandle;
        onAddClient({ name: clientName, email: `contact@${clientNameHandle}.com`, status: 'New', avatarUrl: conversionCandidate.clientAvatarUrl, lastContacted: new Date().toISOString().split('T')[0], contact: (contactInfo.whatsapp || contactInfo.messenger) ? contactInfo : undefined, tags: conversionTags.split(',').map(tag => tag.trim()).filter(Boolean) });
        setConversionCandidate(null);
        setConversionTags('');
    };

    const handleSaveNote = () => {
        if (currentClient && isNoteDirty) {
            onUpdateClient({ ...currentClient, notes: clientNotes });
            setIsNoteDirty(false);
        }
    };

    const handleSetReminder = () => {
        if (!reminderTitle.trim() || !currentClient) {
            alert("Please enter a reminder title.");
            return;
        }
        onAddEvent({
            title: reminderTitle,
            date: reminderDate,
            clientId: currentClient.id,
            reminder: '15m' as ReminderOption
        });
        setReminderTitle('');
    };
    
    const conversationForAnalysis = useMemo(() => {
        if (!selectedConversation) return '';
        return selectedConversation.messages.map(msg => `${msg.sender === 'user' ? selectedConversation.clientName : 'Me'}: ${msg.text}`).join('\n');
    }, [selectedConversation]);
    
    const handleTemplateSelect = (template: string) => {
        setNewMessage(template);
    };
    
    const status = currentClient ? currentClient.status : 'New Lead';
    const statusConfig: Record<string, { bg: string, text: string, icon?: React.ReactNode }> = {
        'Active': { bg: 'bg-green-100', text: 'text-green-800', icon: <UserCheckIcon className="h-4 w-4" /> },
        'Inactive': { bg: 'bg-slate-200', text: 'text-slate-600', icon: <UserCheckIcon className="h-4 w-4" /> },
        'New': { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: <UserCheckIcon className="h-4 w-4" /> },
        'New Lead': { bg: 'bg-blue-100', text: 'text-blue-800', icon: <UserPlusIcon className="h-4 w-4" /> },
    };

    return (
        <div className="h-[calc(100vh-4rem)] flex flex-col">
            {conversionCandidate && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity duration-300" onClick={() => setConversionCandidate(null)}>
                  <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
                    <h2 className="text-xl font-bold text-slate-900">Convert to Client</h2>
                    <p className="text-slate-600 mt-2">Adding <span className="font-bold">{conversionCandidate.clientName}</span> as a new client.</p>
                    <div className="mt-4">
                        <label htmlFor="client-tags" className="block text-sm font-medium text-slate-700 mb-1">Assign Tags</label>
                        <input type="text" id="client-tags" value={conversionTags} onChange={e => setConversionTags(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md" placeholder="e.g., SEO, Web Dev" />
                    </div>
                    <div className="flex justify-end gap-4 pt-4 mt-4">
                        <button onClick={() => setConversionCandidate(null)} className="px-4 py-2 bg-slate-200 rounded-md">Cancel</button>
                        <button onClick={handleConfirmConversion} className="px-4 py-2 bg-blue-600 text-white rounded-md">Confirm</button>
                    </div>
                  </div>
                </div>
            )}
            {selectedConversation && (<ScheduleMeetingModal isOpen={isMeetingModalOpen} onClose={() => setIsMeetingModalOpen(false)} onSchedule={handleConfirmScheduleMeeting} clientName={selectedConversation.clientName} />)}
            
            <QuickMessageWidget onTemplateSelect={handleTemplateSelect} />

            <div className="flex-shrink-0">
                <h1 className="text-3xl font-bold text-slate-900">📥 Unified Inbox</h1>
                <p className="text-slate-500 mt-1">Manage all client communications in one place.</p>
            </div>

            <div className="flex-grow mt-6 bg-white border border-slate-200 rounded-lg shadow-md grid grid-cols-1 md:grid-cols-12 overflow-hidden">
                {/* Left Panel: Conversations List */}
                <div className="md:col-span-3 xl:col-span-3 border-r border-slate-200 flex flex-col">
                    <div className="p-3 border-b border-slate-200 space-y-2">
                        <div className="relative">
                           <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5" />
                           <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-100 pl-10 pr-4 py-2 rounded-lg" />
                       </div>
                       <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg">
                           <button onClick={() => setActiveTab('all')} className={`flex-1 px-2 py-1 text-xs font-bold rounded-md ${activeTab === 'all' ? 'bg-blue-600 text-white shadow' : 'hover:bg-slate-200'}`}>All</button>
                           <button onClick={() => setActiveTab('whatsapp')} className={`flex-1 px-2 py-1 text-xs font-bold rounded-md ${activeTab === 'whatsapp' ? 'bg-blue-600 text-white shadow' : 'hover:bg-slate-200'}`}>WhatsApp</button>
                           <button onClick={() => setActiveTab('messenger')} className={`flex-1 px-2 py-1 text-xs font-bold rounded-md ${activeTab === 'messenger' ? 'bg-blue-600 text-white shadow' : 'hover:bg-slate-200'}`}>Messenger</button>
                       </div>
                    </div>
                    <div className="overflow-y-auto flex-grow custom-scrollbar">
                        {filteredConversations.map(convo => (
                            <div key={convo.id} onClick={() => setSelectedConversation(convo)} className={`flex p-3 border-b border-slate-200 cursor-pointer ${selectedConversation?.id === convo.id ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
                                <img src={convo.clientAvatarUrl} alt={convo.clientName} className="w-12 h-12 rounded-full mr-3" />
                                <div className="flex-1 overflow-hidden">
                                    <div className="flex justify-between items-center">
                                        <p className="font-semibold text-sm truncate">{convo.clientName}</p>
                                        <p className="text-xs text-slate-500 flex-shrink-0">{formatTimestamp(convo.lastMessageTimestamp)}</p>
                                    </div>
                                    <p className={`text-sm mt-1 truncate ${convo.unreadCount > 0 ? 'font-semibold' : ''}`}>{convo.lastMessage}</p>
                                    <div className="flex justify-between items-center mt-1">
                                        <div>{sourceIcons[convo.source]}</div>
                                        {convo.unreadCount > 0 && <span className="text-xs bg-blue-600 text-white rounded-full px-1.5 py-0.5 font-bold">{convo.unreadCount}</span>}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Center Panel: Message View */}
                <div className="md:col-span-5 xl:col-span-5 flex flex-col bg-slate-50">
                    {selectedConversation ? (
                        <>
                            <div className="flex items-center justify-between p-3 border-b border-slate-200 flex-shrink-0 bg-white">
                                <p className="font-semibold text-slate-900">{selectedConversation.clientName}</p>
                                <button onClick={() => setIsMeetingModalOpen(true)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-md" title="Schedule Meeting"><ClockIcon className="h-5 w-5"/></button>
                            </div>
                            <div className="flex-grow p-4 overflow-y-auto space-y-4 custom-scrollbar">
                                {selectedConversation.messages.map(msg => (
                                    <div key={msg.id} className={`flex items-end gap-2 ${msg.sender === 'agent' ? 'justify-end' : 'justify-start'}`}>
                                        {msg.sender === 'user' && <img src={selectedConversation.clientAvatarUrl} className="w-6 h-6 rounded-full" />}
                                        <div className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg shadow-sm ${msg.sender === 'agent' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-slate-800 rounded-bl-none border'}`}>
                                            <p className="text-sm">{msg.text}</p>
                                            <p className={`text-xs mt-1 text-right ${msg.sender === 'agent' ? 'text-blue-200' : 'text-slate-400'}`}>{formatTimestamp(msg.timestamp)}</p>
                                        </div>
                                    </div>
                                ))}
                                <div ref={messageEndRef} />
                            </div>
                            <div className="p-3 border-t border-slate-200 space-y-2 bg-white">
                                <div className="min-h-[28px] flex items-center">
                                    {isGeneratingReplies ? <div className="flex items-center gap-2 text-sm text-slate-500 animate-pulse"><SparklesIcon className="h-4 w-4" /><span>Generating...</span></div>
                                    : smartReplies.length > 0 && <div className="flex items-center gap-2">{smartReplies.map(reply => (<button key={reply} onClick={() => setNewMessage(reply)} className="px-2.5 py-1.5 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full hover:bg-blue-200">{reply}</button>))}</div>}
                                </div>
                                <div className="flex items-center bg-slate-100 rounded-lg">
                                    <input type="text" placeholder="Type a message..." className="flex-1 bg-transparent px-4 py-2 text-sm" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} />
                                    <button className="p-2 text-slate-500 hover:text-slate-800"><PaperclipIcon className="h-5 w-5" /></button>
                                    <button onClick={toggleListening} className={`p-2 transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-slate-500 hover:text-slate-800'}`}><MicIcon className="h-5 w-5" /></button>
                                    <button onClick={handleSendMessage} className="p-2 mr-1 disabled:opacity-50" disabled={!newMessage.trim()}><SendIcon className="h-5 w-5" /></button>
                                </div>
                            </div>
                        </>
                    ) : <div className="flex-1 flex items-center justify-center text-center text-slate-500 p-4"><p>Select a conversation to start messaging.</p></div>}
                </div>

                {/* Right Panel: Details */}
                <div className="md:col-span-4 xl:col-span-4 flex flex-col bg-white border-l border-slate-200">
                    {selectedConversation ? (
                        <>
                            <div className="p-4 flex-shrink-0 border-b border-slate-200">
                                <div className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-full w-fit ${statusConfig[status].bg} ${statusConfig[status].text}`}>
                                    {statusConfig[status].icon} {status}
                                </div>
                            </div>
                            <div className="flex-grow overflow-y-auto custom-scrollbar">
                                <div className="border-b border-slate-200">
                                    <div className="flex">
                                        {['profile', 'notes', 'reminders'].map(tab => (
                                            <button key={tab} onClick={() => setActiveInfoTab(tab as any)} className={`flex-1 p-2 text-sm font-semibold capitalize ${activeInfoTab === tab ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-100'}`}>
                                                {tab}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="p-4 space-y-4">
                                    {activeInfoTab === 'profile' && (
                                        <div className="space-y-3 text-sm">
                                            <p><strong>Phone:</strong> {currentLead?.phoneNumber || 'Not found'}</p>
                                            <p><strong>Website:</strong> {currentLead?.websiteUrl ? <a href={currentLead.websiteUrl} className="text-blue-500 hover:underline" target="_blank" rel="noopener noreferrer">{currentLead.websiteUrl}</a> : 'Not found'}</p>
                                            <p><strong>Tags:</strong> {currentClient?.tags?.join(', ') || 'None'}</p>
                                            {!currentClient && <button onClick={() => setConversionCandidate(selectedConversation)} className="mt-2 w-full px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-md hover:bg-blue-700">Convert to Client</button>}
                                        </div>
                                    )}
                                    {activeInfoTab === 'notes' && (
                                        <div>
                                            <textarea value={clientNotes} onChange={(e) => { setClientNotes(e.target.value); setIsNoteDirty(true); }} rows={6} className="w-full bg-slate-100 p-2 rounded-md text-sm" placeholder="Add notes about this client..."></textarea>
                                            {isNoteDirty && <button onClick={handleSaveNote} className="mt-2 flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-700 text-xs font-bold rounded-md hover:bg-green-200"><SaveIcon className="h-4 w-4" /> Save Note</button>}
                                        </div>
                                    )}
                                    {activeInfoTab === 'reminders' && (
                                        <div className="space-y-2">
                                            <input type="text" value={reminderTitle} onChange={e => setReminderTitle(e.target.value)} placeholder="Reminder about..." className="w-full bg-slate-100 p-2 rounded-md text-sm"/>
                                            <input type="date" value={reminderDate} onChange={e => setReminderDate(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md text-sm"/>
                                            <button onClick={handleSetReminder} disabled={!reminderTitle.trim()} className="w-full flex items-center justify-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-md hover:bg-blue-200 disabled:opacity-50"><BellIcon className="h-4 w-4" /> Set Reminder</button>
                                        </div>
                                    )}
                                </div>
                                <div className="p-4 border-t border-slate-200">
                                    <AIActions textToAnalyze={conversationForAnalysis} promptContext="conversation" />
                                </div>
                            </div>
                        </>
                    ) : <div className="flex-1 flex items-center justify-center text-center text-slate-500 p-4"><p>Client details will appear here.</p></div>}
                </div>
            </div>
        </div>
    );
};

export default Inbox;
