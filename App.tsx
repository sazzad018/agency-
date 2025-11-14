
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Inbox from './components/Inbox';
import Clients from './components/Clients';
import Projects from './components/Projects';
import Websites from './components/Websites';
import LeadCenter from './components/LeadCenter';
import Settings from './components/Settings';
import ClientPortal from './components/ClientPortal';
import InvoiceGenerator from './components/InvoiceGenerator';
import Planning from './components/Planning';
import FacebookCampaignGenerator from './components/FacebookCampaignGenerator';
import LiveAssistant from './components/LiveAssistant';
import ContentStudio from './components/ContentStudio';
import type { Client, Project, Lead, Task, AdminTask, Transaction, Meeting, AgencyTransaction, TransactionType, WebsiteInfo, CompanyInfo, AudioNote, NewTaskPayload, CalendarEvent, Conversation, AIOffer, MeetingSummary } from './types';
import { generateWeeklyOffers } from './services/geminiService';
import { LoaderIcon } from './components/icons';

// FIX: Changed component definition to a standard function to resolve complex parsing issues.
function App() {
  const [activeView, setActiveView] = useState('Dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State initialization with empty arrays, to be filled from API
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [adminTasks, setAdminTasks] = useState<AdminTask[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [agencyTransactions, setAgencyTransactions] = useState<AgencyTransaction[]>([]);
  const [websites, setWebsites] = useState<WebsiteInfo[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [meetingSummaries, setMeetingSummaries] = useState<MeetingSummary[]>([]);
  
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [aiOffers, setAiOffers] = useState<AIOffer[]>([]);
  const [isGeneratingOffers, setIsGeneratingOffers] = useState(false);
  
  const [isWhatsAppConnected, setIsWhatsAppConnected] = useState(false);
  const [isMessengerConnected, setIsMessengerConnected] = useState(false);

  const theme: 'light' = 'light';

  const fetchData = useCallback(async () => {
    try {
      const response = await fetch('/api/index.php?resource=all_data');
      if (!response.ok) {
        throw new Error(`API request failed. Status: ${response.status} ${response.statusText}`);
      }
      const data = await response.json();
      
      setClients(data.clients || []);
      setProjects(data.projects || []);
      setLeads(data.leads || []);
      setTasks(data.tasks || []);
      setAdminTasks(data.admin_tasks || []);
      setMeetings(data.meetings || []);
      setAgencyTransactions(data.agency_transactions || []);
      setWebsites(data.websites || []);
      // For now, conversations are kept local as they are complex to sync
      setConversations(data.conversations || []);
      setCalendarEvents(data.calendar_events || []);
      setMeetingSummaries(data.meeting_summaries || []);
      setError(null);
    } catch (e: any) {
      console.error("Fetch error:", e);
      const errorMessage = `Could not connect to the backend. This is a common local setup issue.\n\nPlease ensure:\n1. Your local server (like XAMPP) is running with Apache and MySQL.\n2. The 'api' folder is inside the 'htdocs' directory.\n3. You are viewing the app via a http://localhost/... URL, not by opening the index.html file directly in your browser.\n\nOriginal error: ${e.message}`;
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('dark');
    root.classList.add('light');
    localStorage.setItem('theme', 'light');
  }, []);
  
  // API Helper
  const apiCall = useCallback(async (action: string, payload: any) => {
    try {
      const response = await fetch('/api/index.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      if (!response.ok) {
        throw new Error(`API call failed for action: ${action}`);
      }
      const result = await response.json();
      if (result.success) {
        await fetchData(); // Re-fetch all data to ensure UI is in sync
      } else {
        throw new Error(result.message || `Action ${action} was not successful.`);
      }
    } catch (e) {
      console.error(`API Error on ${action}:`, e);
      // Optionally set an error state to show in the UI
      setError(`Operation failed: ${action}. Please try again.`);
    }
  }, [fetchData]);


  const [companyInfo, setCompanyInfo] = useState<CompanyInfo>(() => {
    try {
        const saved = localStorage.getItem('companyInfo');
        return saved ? JSON.parse(saved) : { name: 'Social Ads Expert', phone: '01798205143', web: 'www.socialads.expert', address: '123 Marketing Lane, Dhaka, Bangladesh', logoColor: '#A07EEA', currency: 'USD' };
    } catch (e) {
        return { name: 'Social Ads Expert', phone: '01798205143', web: 'www.socialads.expert', address: '123 Marketing Lane, Dhaka, Bangladesh', logoColor: '#A07EEA', currency: 'USD' };
    }
  });

  const [privacyPolicy, setPrivacyPolicy] = useState<string>(() => {
    try {
        const saved = localStorage.getItem('privacyPolicy');
        return saved || `This is a sample privacy policy. Please update it in the Settings page.`;
    } catch (e) { return ''; }
  });

  useEffect(() => { localStorage.setItem('companyInfo', JSON.stringify(companyInfo)); }, [companyInfo]);
  useEffect(() => { localStorage.setItem('privacyPolicy', privacyPolicy); }, [privacyPolicy]);

  const handleCompanyInfoChange = (newInfo: CompanyInfo) => setCompanyInfo(newInfo);
  const handlePrivacyPolicyChange = (newPolicy: string) => setPrivacyPolicy(newPolicy);

  const portalClient = useMemo(() => {
    const hash = window.location.hash.substring(1);
    const urlParams = new URLSearchParams(hash);
    const portalId = urlParams.get('portal_id');
    return portalId ? clients.find(c => c.id === parseInt(portalId, 10)) || null : null;
  }, [clients]);
  
  const agencyBalance = useMemo(() => agencyTransactions.reduce((bal, t) => bal + (t.type === 'top-up' ? t.amount : -t.amount), 0), [agencyTransactions]);
  const navCounts = useMemo(() => ({
    inbox: conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    clients: clients.length, projects: projects.length, websites: websites.length, leadcenter: leads.length,
    planning: tasks.filter(t => t.status !== 'Completed').length + meetings.length + calendarEvents.length,
    campaigngenerator: 0, contentstudio: 0, meetingsummarizer: meetingSummaries.length,
  }), [conversations, clients, projects, websites, leads, tasks, meetings, calendarEvents, meetingSummaries]);

  // CRUD Handlers - Now wired to the API
  const handleAddClient = useCallback((clientInfo: Partial<Client> & Pick<Client, 'name' | 'email'>) => {
    apiCall('add_client', clientInfo);
  }, [apiCall]);

  const handleUpdateClient = useCallback((updatedClient: Client) => {
    apiCall('update_client', updatedClient);
  }, [apiCall]);
  
  const handleAddProject = useCallback((project: Omit<Project, 'id'>) => {
    apiCall('add_project', project);
  }, [apiCall]);

  const handleUpdateProject = useCallback((updatedProject: Project) => {
    apiCall('update_project', updatedProject);
  }, [apiCall]);

  const handleDeleteProject = useCallback((projectId: number) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
        apiCall('delete_project', { id: projectId });
    }
  }, [apiCall]);

  const handleAddWebsite = useCallback((website: Omit<WebsiteInfo, 'id'>) => {
    apiCall('add_website', website);
  }, [apiCall]);

  const handleUpdateWebsite = useCallback((updatedWebsite: WebsiteInfo) => {
    apiCall('update_website', updatedWebsite);
  }, [apiCall]);

  const handleDeleteWebsite = useCallback((websiteId: number) => {
    if (window.confirm('Are you sure you want to delete this website record?')) {
        apiCall('delete_website', { id: websiteId });
    }
  }, [apiCall]);

  const handleAddTask = useCallback((payload: NewTaskPayload) => {
    apiCall('add_task', payload);
  }, [apiCall]);

  const handleUpdateTask = useCallback((updatedTask: Task) => {
    apiCall('update_task', updatedTask);
  }, [apiCall]);

  const handleDeleteTask = useCallback((taskId: number) => {
    apiCall('delete_task', { id: taskId });
  }, [apiCall]);
  
  const handleAddTransaction = useCallback((clientId: number, transaction: Omit<Transaction, 'id'>) => {
    apiCall('add_transaction', { client_id: clientId, ...transaction });
  }, [apiCall]);

  const handleUpdateTransaction = useCallback((clientId: number, updatedTransaction: Transaction) => {
    apiCall('update_transaction', { client_id: clientId, ...updatedTransaction });
  }, [apiCall]);

  const handleDeleteTransaction = useCallback((clientId: number, transactionId: number) => {
    if (window.confirm('Are you sure?')) {
        apiCall('delete_transaction', { id: transactionId });
    }
  }, [apiCall]);
  
  const handleAddAdminTask = useCallback((description: string) => {
     apiCall('add_admin_task', { description });
  }, [apiCall]);

  const handleUpdateAdminTask = useCallback((task: AdminTask) => {
     apiCall('update_admin_task', task);
  }, [apiCall]);

  const handleDeleteAdminTask = useCallback((taskId: number) => {
     apiCall('delete_admin_task', { id: taskId });
  }, [apiCall]);

  const handleAddLead = useCallback((leadInfo: Omit<Lead, 'id'>) => {
    // Leads are derived from conversations, typically managed client-side or with a more complex backend
    setLeads(prev => {
        const existing = prev.find(l => l.conversationId === leadInfo.conversationId);
        if (existing) {
            return prev.map(l => l.conversationId === leadInfo.conversationId ? { ...existing, ...leadInfo } : l);
        }
        return [{...leadInfo, id: Date.now()}, ...prev];
    });
  }, []);

  const handleScheduleMeeting = useCallback((meetingInfo: Omit<Meeting, 'id'>) => {
    apiCall('add_meeting', meetingInfo);
  }, [apiCall]);

  const handleAddAgencyTransaction = useCallback((description: string, amount: number, type: TransactionType) => {
    apiCall('add_agency_transaction', { description, amount, type });
  }, [apiCall]);

  const handleAddAudioNote = useCallback((clientId: number, audioNote: AudioNote) => {
     apiCall('add_audio_note', { client_id: clientId, ...audioNote });
  }, [apiCall]);

  const handleDeleteAudioNote = useCallback((clientId: number, audioNoteId: string) => {
     apiCall('delete_audio_note', { client_id: clientId, id: audioNoteId });
  }, [apiCall]);

  const handleAddMeetingSummary = useCallback((summary: Omit<MeetingSummary, 'id'>) => {
    apiCall('add_meeting_summary', summary);
  }, [apiCall]);

  const handleUpdateMeetingSummary = useCallback((summary: MeetingSummary) => {
    apiCall('update_meeting_summary', summary);
  }, [apiCall]);

  const handleDeleteMeetingSummary = useCallback((summaryId: string) => {
    if (window.confirm('আপনি কি এই মিটিং সামারিটি মুছে ফেলতে চান?')) {
        apiCall('delete_meeting_summary', { id: summaryId });
    }
  }, [apiCall]);
  
  const handleAddCalendarEvent = (event: Omit<CalendarEvent, 'id'>) => apiCall('add_calendar_event', event);
  
  // These are kept local as they are not part of the core DB schema
  const handleUpdateConversations = (updated: Conversation[]) => setConversations(updated);
  const handleSelectConversation = (id: number) => { setSelectedConversationId(id); setActiveView('Inbox'); };

  const handleGenerateOffers = useCallback(async () => {
        setIsGeneratingOffers(true); setAiOffers([]);
        const conversationSnippets = conversations.map(c => ({ clientName: c.clientName, messages: c.messages.slice(-10).map(m => `${m.sender === 'user' ? 'Client' : 'Agent'}: ${m.text}`).join('\n')}));
        if (conversationSnippets.length === 0) { setIsGeneratingOffers(false); return; }
        try {
            const generated = await generateWeeklyOffers(JSON.stringify(conversationSnippets, null, 2));
            setAiOffers(generated);
        } catch (error) { console.error("Failed to generate offers:", error); } 
        finally { setIsGeneratingOffers(false); }
    }, [conversations]);

  const renderContent = () => {
    switch (activeView) {
      case 'Inbox': return <Inbox clients={clients} leads={leads} conversations={conversations} onUpdateConversations={handleUpdateConversations} onAddClient={handleAddClient} onAddLead={handleAddLead} onScheduleMeeting={handleScheduleMeeting} selectedConversationId={selectedConversationId} onClearSelection={() => setSelectedConversationId(null)} isWhatsAppConnected={isWhatsAppConnected} isMessengerConnected={isMessengerConnected} onUpdateClient={handleUpdateClient} setActiveView={setActiveView} onAddEvent={handleAddCalendarEvent} />;
      case 'Clients': return <Clients clients={clients} projects={projects} conversations={conversations} onUpdateClient={handleUpdateClient} onSelectConversation={handleSelectConversation} onAddTransaction={handleAddTransaction} onUpdateTransaction={handleUpdateTransaction} onDeleteTransaction={handleDeleteTransaction} onAddClient={handleAddClient} companyInfo={companyInfo} onAddAudioNote={handleAddAudioNote} onDeleteAudioNote={handleDeleteAudioNote} />;
      case 'Projects': return <Projects projects={projects} clients={clients} onAddProject={handleAddProject} onUpdateProject={handleUpdateProject} onDeleteProject={handleDeleteProject} tasks={tasks} onAddTask={handleAddTask} onUpdateTask={handleUpdateTask} onDeleteTask={handleDeleteTask} />;
      case 'Planning': return <Planning clients={clients} projects={projects} tasks={tasks} meetings={meetings} customEvents={calendarEvents} onAddEvent={handleAddCalendarEvent} onNavigateToInbox={handleSelectConversation} />;
      case 'Invoices': return <InvoiceGenerator clients={clients} companyInfo={companyInfo} onCompanyInfoChange={handleCompanyInfoChange} />;
      case 'Websites': return <Websites websites={websites} clients={clients} onAddWebsite={handleAddWebsite} onUpdateWebsite={handleUpdateWebsite} onDeleteWebsite={handleDeleteWebsite} privacyPolicy={privacyPolicy} setActiveView={setActiveView} />;
      case 'Lead Center': return <LeadCenter leads={leads} clients={clients} />;
      case 'Campaign Generator': return <FacebookCampaignGenerator clients={clients} companyInfo={companyInfo} />;
      case 'Content Studio': return <ContentStudio clients={clients} />;
      case 'Meeting Summarizer': return <LiveAssistant clients={clients} summaries={meetingSummaries} onAddSummary={handleAddMeetingSummary} onUpdateSummary={handleUpdateMeetingSummary} onDeleteSummary={handleDeleteMeetingSummary} onAddClient={handleAddClient} />;
      case 'Settings': return <Settings isWhatsAppConnected={isWhatsAppConnected} onWhatsAppConnect={() => setIsWhatsAppConnected(true)} onWhatsAppDisconnect={() => setIsWhatsAppConnected(false)} isMessengerConnected={isMessengerConnected} onMessengerConnect={() => setIsMessengerConnected(true)} onMessengerDisconnect={() => setIsMessengerConnected(false)} companyInfo={companyInfo} onCompanyInfoChange={handleCompanyInfoChange} privacyPolicy={privacyPolicy} onPrivacyPolicyChange={handlePrivacyPolicyChange} />;
      case 'Dashboard':
      default:
        return <Dashboard setActiveView={setActiveView} tasks={tasks} onAddTask={handleAddTask} onUpdateTask={handleUpdateTask} onDeleteTask={handleDeleteTask} meetings={meetings} agencyTransactions={agencyTransactions} agencyBalance={agencyBalance} onAddAgencyTransaction={handleAddAgencyTransaction} clients={clients} projects={projects} conversations={conversations} onSelectConversation={handleSelectConversation} customEvents={calendarEvents} theme={theme} aiOffers={aiOffers} isGeneratingOffers={isGeneratingOffers} onGenerateOffers={handleGenerateOffers} />;
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-100 text-slate-600">
        <LoaderIcon className="h-10 w-10 animate-spin" />
        <span className="ml-4 text-lg font-semibold">Loading Dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-red-50 text-red-700 p-8">
        <div className="text-center max-w-2xl">
          <h2 className="text-2xl font-bold mb-4">Connection Error</h2>
          <p className="mb-4">Could not connect to the application's backend. This usually happens when the frontend can't reach the local PHP server.</p>
          <div className="bg-red-100 p-4 rounded-md font-mono text-sm text-left whitespace-pre-wrap">{error}</div>
        </div>
      </div>
    );
  }


  if (portalClient) {
      const clientProjects = projects.filter(p => p.clientName === portalClient.name);
      const clientTasks = tasks.filter(t => t.clientId === portalClient.id);
      return <ClientPortal client={portalClient} projects={clientProjects} tasks={clientTasks} companyInfo={companyInfo} />;
  }

  return (
    <div className="flex h-screen bg-slate-100 text-slate-800 font-sans overflow-hidden">
      <Sidebar activeItem={activeView} setActiveItem={setActiveView} navCounts={navCounts} />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div key={activeView} className="animate-fade-in">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

export default App;
