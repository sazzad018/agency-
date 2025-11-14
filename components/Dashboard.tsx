

import React, { useState, useMemo } from 'react';
import VoiceNoteSection from './VoiceNoteSection';
import ProjectStatusChart from './ProjectStatusChart';
import { CheckCircleIcon, MessengerIcon, WhatsAppIcon, VideoIcon, CalendarIcon, ArrowUpIcon, ArrowDownIcon, UsersIcon, BriefcaseIcon, DollarSignIcon, PlusIcon, StarIcon, TrashIcon, ChevronDownIcon, ChevronUpIcon, MoreVerticalIcon, FlagIcon, MegaphoneIcon, BrainCircuitIcon, LoaderIcon, CopyIcon, MicIcon, PodcastIcon } from './icons';
import type { Task, TaskStatus, MessageSource, Meeting, AgencyTransaction, Client, Project, NewTaskPayload, TaskPriority, CalendarEvent, Conversation, AIOffer } from '../types';
import AgencyLedger from './AgencyLedger';
import BengaliAdHeadlineGenerator from './BengaliAdHeadlineGenerator';

interface DashboardProps {
    setActiveView: (view: string) => void;
    tasks: Task[];
    onAddTask: (payload: NewTaskPayload) => void;
    onUpdateTask: (task: Task) => void;
    onDeleteTask: (id: number) => void;
    meetings: Meeting[];
    agencyTransactions: AgencyTransaction[];
    agencyBalance: number;
    onAddAgencyTransaction: (description: string, amount: number, type: any) => void;
    clients: Client[];
    projects: Project[];
    conversations: Conversation[];
    onSelectConversation: (conversationId: number) => void;
    customEvents: CalendarEvent[];
    theme: 'light' | 'dark';
    aiOffers: AIOffer[];
    isGeneratingOffers: boolean;
    onGenerateOffers: () => void;
}

const getTodayString = () => new Date().toISOString().split('T')[0];

const sourceIcons: Record<MessageSource, React.ReactElement> = {
    Messenger: <MessengerIcon className="h-5 w-5" />,
    WhatsApp: <WhatsAppIcon className="h-5 w-5" />,
};

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactNode; iconBgColor: string; }> = ({ title, value, icon, iconBgColor }) => (
    <div className="bg-slate-50 p-4 rounded-lg flex items-center gap-4 hover:bg-slate-100 transition-colors">
        <div className={`p-3 rounded-lg ${iconBgColor}`}>
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
        </div>
    </div>
);

const Card: React.FC<{ title: string; children: React.ReactNode; className?: string; action?: React.ReactNode; }> = ({ title, children, className, action }) => (
    <div className={`bg-white p-5 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow ${className}`}>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            {action}
        </div>
        {children}
    </div>
);

type AgendaEvent = {
  date: string;
  title: string;
  type: 'meeting' | 'project' | 'task' | 'custom';
  clientName: string;
};

const agendaEventConfig = {
    meeting: { icon: CalendarIcon, color: 'text-blue-500' },
    project: { icon: BriefcaseIcon, color: 'text-purple-500' },
    task: { icon: CheckCircleIcon, color: 'text-orange-500' },
    custom: { icon: StarIcon, color: 'text-green-500' },
};

const getRelativeDateString = (dateString: string): string => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventDate = new Date(dateString + 'T00:00:00');
    
    const diffTime = eventDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
        return 'Today';
    } else if (diffDays === 1) {
        return 'Tomorrow';
    } else if (diffDays > 1 && diffDays <= 7) {
        return `In ${diffDays} days`;
    } else {
        return eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
};

const getRelativeDueDate = (dueDate: string): { text: string, color: string } => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate + 'T00:00:00');
    
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return { text: `Overdue`, color: 'bg-red-100 text-red-700' };
    }
    if (diffDays === 0) {
        return { text: 'Today', color: 'bg-orange-100 text-orange-700' };
    }
    if (diffDays === 1) {
        return { text: 'Tomorrow', color: 'bg-yellow-100 text-yellow-800' };
    }
    return { text: due.toLocaleDateString('en-GB', {day: '2-digit', month: 'short'}), color: 'bg-slate-200 text-slate-600' };
};

const Dashboard: React.FC<DashboardProps> = ({
    setActiveView,
    tasks,
    onAddTask,
    onUpdateTask,
    onDeleteTask,
    meetings,
    agencyTransactions,
    agencyBalance,
    onAddAgencyTransaction,
    clients,
    projects,
    conversations,
    onSelectConversation,
    customEvents,
    theme,
    aiOffers,
    isGeneratingOffers,
    onGenerateOffers
}) => {
    const [isAddingTask, setIsAddingTask] = useState(false);
    const [newTaskDesc, setNewTaskDesc] = useState('');
    const [newTaskId, setNewTaskId] = useState<string>(''); // Can be client or project
    const [newTaskFor, setNewTaskFor] = useState<'client' | 'project'>('project');
    const [newTaskDueDate, setNewTaskDueDate] = useState(getTodayString());
    const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('Medium');
    const [openSections, setOpenSections] = useState<string[]>(['Overdue', 'Today']);
    const [copiedOfferIndex, setCopiedOfferIndex] = useState<number | null>(null);

    const handleCopyOffer = (offer: AIOffer, index: number) => {
        const textToCopy = `${offer.offerTitle}\n\n${offer.offerDescription}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedOfferIndex(index);
        setTimeout(() => setCopiedOfferIndex(null), 2000);
    };


    const toggleSection = (section: string) => {
        setOpenSections(prev => 
            prev.includes(section) 
                ? prev.filter(s => s !== section) 
                : [...prev, section]
        );
    };
    
    const { overdueTasks, dueTodayTasks, upcomingTasks } = useMemo(() => {
        const todayString = getTodayString();
        const pendingTasks = tasks.filter(task => task.status !== 'Completed');
        const priorityOrder: Record<TaskPriority, number> = { 'High': 1, 'Medium': 2, 'Low': 3 };
        
        const overdue = pendingTasks
            .filter(t => t.dueDate < todayString)
            .sort((a, b) => priorityOrder[a.priority ?? 'Medium'] - priorityOrder[b.priority ?? 'Medium']);
            
        const today = pendingTasks
            .filter(t => t.dueDate === todayString)
            .sort((a, b) => priorityOrder[a.priority ?? 'Medium'] - priorityOrder[b.priority ?? 'Medium']);
            
        const upcoming = pendingTasks
            .filter(t => t.dueDate > todayString)
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (priorityOrder[a.priority ?? 'Medium'] - priorityOrder[b.priority ?? 'Medium']));

        return { overdueTasks: overdue, dueTodayTasks: today, upcomingTasks: upcoming };
    }, [tasks]);
    
    const recentConversations = useMemo(() => {
        return [...conversations]
            .sort((a, b) => new Date(b.lastMessageTimestamp).getTime() - new Date(a.lastMessageTimestamp).getTime())
            .slice(0, 3);
    }, [conversations]);

    const activeProjectsCount = useMemo(() => projects.filter(p => p.status === 'In Progress').length, [projects]);
    const pendingTasksCount = useMemo(() => tasks.filter(t => t.status !== 'Completed').length, [tasks]);

    const upcomingAgenda = useMemo(() => {
        const today = new Date();
        const sevenDaysFromNow = new Date();
        sevenDaysFromNow.setDate(today.getDate() + 7);

        const todayStr = today.toISOString().split('T')[0];
        const sevenDaysFromNowStr = sevenDaysFromNow.toISOString().split('T')[0];

        const allEvents: AgendaEvent[] = [];

        meetings.forEach(m => {
            if (m.date >= todayStr && m.date <= sevenDaysFromNowStr) {
                allEvents.push({ date: m.date, title: m.title, type: 'meeting', clientName: m.clientName });
            }
        });

        projects.forEach(p => {
            if (p.status !== 'Completed' && p.deadline >= todayStr && p.deadline <= sevenDaysFromNowStr) {
                allEvents.push({ date: p.deadline, title: `${p.name} Deadline`, type: 'project', clientName: p.clientName });
            }
        });

        tasks.forEach(t => {
            if (t.status !== 'Completed' && t.dueDate >= todayStr && t.dueDate <= sevenDaysFromNowStr) {
                const client = clients.find(c => c.id === t.clientId);
                allEvents.push({ date: t.dueDate, title: t.description, type: 'task', clientName: client?.name || 'N/A' });
            }
        });

        customEvents.forEach(e => {
            if (e.date >= todayStr && e.date <= sevenDaysFromNowStr) {
                const client = clients.find(c => c.id === e.clientId);
                allEvents.push({ date: e.date, title: e.title, type: 'custom', clientName: client?.name || 'General Event' });
            }
        });

        return allEvents
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(0, 4);
    }, [meetings, projects, tasks, customEvents, clients]);

    const handleAddTaskSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTaskDesc.trim() || !newTaskId) {
            alert('Please provide a description and select a client/project.');
            return;
        }

        let payload: NewTaskPayload;

        if(newTaskFor === 'project') {
             const project = projects.find(p => p.id === parseInt(newTaskId, 10));
             if(!project) return;
             const client = clients.find(c => c.name === project.clientName);
             if(!client) return;
             payload = {
                description: newTaskDesc.trim(),
                clientId: client.id,
                projectId: project.id,
                dueDate: newTaskDueDate,
                priority: newTaskPriority,
             }
        } else { // client
            const client = clients.find(c => c.id === parseInt(newTaskId, 10));
            if(!client) return;
            payload = {
                description: newTaskDesc.trim(),
                clientId: client.id,
                dueDate: newTaskDueDate,
                priority: newTaskPriority,
            }
        }

        onAddTask(payload);

        // Reset form
        setNewTaskDesc('');
        setNewTaskId('');
        setNewTaskDueDate(getTodayString());
        setNewTaskPriority('Medium');
        setIsAddingTask(false);
    };

    const cycleTaskPriority = (task: Task) => {
        const priorities: TaskPriority[] = ['Low', 'Medium', 'High'];
        const currentPriority = task.priority ?? 'Medium';
        const currentIndex = priorities.indexOf(currentPriority);
        const nextIndex = (currentIndex + 1) % priorities.length;
        const newPriority = priorities[nextIndex];
        onUpdateTask({ ...task, priority: newPriority });
    };

    const TaskItem: React.FC<{ task: Task }> = ({ task }) => {
        const client = clients.find(c => c.id === task.clientId);
        const dueDateInfo = getRelativeDueDate(task.dueDate);
        const priority = task.priority ?? 'Medium';

        const priorityConfig: Record<TaskPriority, { iconColor: string; bgColor: string; title: string; dotColor: string; }> = {
            'High': { iconColor: 'text-red-500', bgColor: 'hover:bg-red-100', title: 'High Priority', dotColor: 'bg-red-500' },
            'Medium': { iconColor: 'text-yellow-500', bgColor: 'hover:bg-yellow-100', title: 'Medium Priority', dotColor: 'bg-yellow-500' },
            'Low': { iconColor: 'text-slate-400', bgColor: 'hover:bg-slate-100', title: 'Low Priority', dotColor: 'bg-slate-400' },
        };

        const [isMenuOpen, setIsMenuOpen] = useState(false);

        return (
            <div className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-all group relative">
                {/* Main task row */}
                <div className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${priorityConfig[priority].dotColor}`} title={`Priority: ${priority}`}></span>
                    <input
                        type="checkbox"
                        checked={task.status === 'Completed'}
                        onChange={() => onUpdateTask({ ...task, status: task.status === 'Completed' ? 'Pending' : 'Completed' })}
                        id={`task-${task.id}`}
                        className="form-checkbox h-5 w-5 bg-slate-200 border-slate-300 rounded text-blue-500 focus:ring-blue-500 cursor-pointer flex-shrink-0"
                    />
                    <label htmlFor={`task-${task.id}`} className={`flex-1 text-sm font-medium text-slate-800 truncate cursor-pointer ${task.status === 'Completed' ? 'line-through text-slate-400' : ''}`}>
                        {task.description}
                    </label>
                    <div className={`text-xs font-bold px-2 py-1 rounded-md ${dueDateInfo.color} flex-shrink-0`}>
                        {dueDateInfo.text}
                    </div>
                </div>
                
                {/* Metadata row */}
                <div className="flex items-center justify-between mt-2 pl-[54px]">
                    {client ? (
                        <div className="flex items-center gap-2" title={client.name}>
                            <img src={client.avatarUrl} alt={client.name} className="w-5 h-5 rounded-full" />
                            <span className="text-xs text-slate-500 truncate max-w-[150px]">{client.name}</span>
                        </div>
                    ) : <div />} {/* Spacer */}

                    <div className="flex items-center gap-1">
                        <button 
                            onClick={() => cycleTaskPriority(task)} 
                            title={`Priority: ${priority}. Click to change.`}
                            className={`p-1 rounded-md ${priorityConfig[priority].bgColor}`}
                        >
                            <FlagIcon className={`h-4 w-4 ${priorityConfig[priority].iconColor}`} />
                        </button>

                        <div className="relative">
                            <button 
                                onClick={() => setIsMenuOpen(prev => !prev)}
                                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-200 transition-opacity"
                                aria-label="More actions"
                            >
                                <MoreVerticalIcon className="h-4 w-4" />
                            </button>
                            {isMenuOpen && (
                                <div 
                                    className="absolute right-0 top-full mt-1 w-28 bg-white border border-slate-200 rounded-md shadow-lg z-10"
                                    onMouseLeave={() => setIsMenuOpen(false)}
                                >
                                    <button
                                        onClick={() => {
                                            onDeleteTask(task.id);
                                            setIsMenuOpen(false);
                                        }}
                                        className="w-full flex items-center gap-2 text-left px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                                    >
                                        <TrashIcon className="h-4 w-4" />
                                        Delete
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };


    const TaskGroup: React.FC<{ title: string; tasks: Task[]; colorClass: string }> = ({ title, tasks, colorClass }) => {
        const isOpen = openSections.includes(title);
        if (tasks.length === 0 && !['Overdue', 'Today', 'Upcoming'].includes(title)) return null;

        return (
            <div>
                <div onClick={() => toggleSection(title)} className="flex justify-between items-center cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                    <h4 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${colorClass}`}>
                        {title} 
                        <span className="text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full text-xs font-semibold">{tasks.length}</span>
                    </h4>
                    {isOpen ? <ChevronUpIcon className="h-5 w-5 text-slate-500" /> : <ChevronDownIcon className="h-5 w-5 text-slate-500" />}
                </div>
                {isOpen && (
                    <div className="space-y-2 pt-2">
                        {tasks.length > 0 ? (
                            tasks.map(task => <TaskItem key={task.id} task={task} />)
                        ) : (
                            <p className="text-xs text-slate-500 italic px-2 py-4 text-center">No {title.toLowerCase()} tasks.</p>
                        )}
                    </div>
                )}
            </div>
        );
    };
    
    return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">👋 Welcome Back!</h1>
        <p className="text-slate-500 mt-1">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        
        {/* Left Column */}
        <div className="xl:col-span-1 space-y-6">
          <Card title="Planning Hub" action={<button onClick={() => setActiveView('Planning')} className="text-sm font-semibold text-blue-600 hover:underline">Full Calendar</button>}>
            <div className="space-y-3">
                {upcomingAgenda.length > 0 ? (
                    upcomingAgenda.map((event, index) => {
                        const config = agendaEventConfig[event.type];
                        const Icon = config.icon;
                        return (
                            <div key={index} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg">
                                <div className={`p-2 rounded-full bg-slate-100 ${config.color}`}>
                                    <Icon className="h-5 w-5" />
                                </div>
                                <div className="flex-1 overflow-hidden">
                                    <p className="text-sm font-semibold text-slate-800 truncate">{event.title}</p>
                                    <p className="text-xs text-slate-500 truncate">{event.clientName}</p>
                                </div>
                                <span className="text-xs font-medium text-slate-500 flex-shrink-0">
                                    {getRelativeDateString(event.date)}
                                </span>
                            </div>
                        );
                    })
                ) : (
                    <p className="text-sm text-center text-slate-500 py-4">No upcoming events this week.</p>
                )}
            </div>
          </Card>

          <Card title="Recent Messages" action={<button onClick={() => setActiveView('Inbox')} className="text-sm font-semibold text-blue-600 hover:underline">View All</button>}>
            <div className="space-y-3">
                {recentConversations.map(msg => (
                    <div key={msg.id} className="flex items-center gap-4 p-2 hover:bg-slate-50 rounded-lg cursor-pointer" onClick={() => onSelectConversation(msg.id)}>
                       <img src={msg.clientAvatarUrl} alt={msg.clientName} className="w-10 h-10 rounded-full" />
                       <div className="flex-1 overflow-hidden">
                           <div className="flex justify-between items-start">
                               <p className="font-semibold text-slate-900 truncate text-sm">{msg.clientName}</p>
                               {sourceIcons[msg.source]}
                           </div>
                           <p className="text-sm text-slate-500 truncate">{msg.lastMessage}</p>
                       </div>
                    </div>
                ))}
            </div>
          </Card>
          
          <Card title="Project Snapshot">
            <div className="h-64 -mx-2">
                <ProjectStatusChart projects={projects} />
            </div>
          </Card>

          <BengaliAdHeadlineGenerator />
        </div>

        {/* Center Column */}
        <div className="xl:col-span-2 space-y-6">
          <Card title="Today's Focus" className="h-full flex flex-col">
            <div className="flex-grow flex flex-col space-y-4">
                {isAddingTask ? (
                    <form onSubmit={handleAddTaskSubmit} className="p-3 bg-slate-100 rounded-lg space-y-3 mb-4 border border-slate-200">
                        <input type="text" value={newTaskDesc} onChange={e => setNewTaskDesc(e.target.value)} placeholder="Task Title..." className="w-full bg-white p-2 rounded-md text-sm text-slate-800" required />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div className='col-span-1 sm:col-span-2 grid grid-cols-2 gap-2'>
                                <select value={newTaskFor} onChange={e => { setNewTaskFor(e.target.value as 'client'|'project'); setNewTaskId(''); }} className="w-full bg-white p-2 rounded-md text-sm text-slate-800">
                                    <option value="project">For Project</option>
                                    <option value="client">For Client</option>
                                </select>
                                <select value={newTaskId} onChange={e => setNewTaskId(e.target.value)} className="w-full bg-white p-2 rounded-md text-sm text-slate-800" required>
                                    <option value="">{newTaskFor === 'project' ? 'Select Project' : 'Select Client'}</option>
                                    {newTaskFor === 'project' 
                                        ? projects.filter(p => p.status !== 'Completed').map(p => <option key={p.id} value={p.id}>{p.clientName} - {p.name}</option>)
                                        : clients.filter(c => c.status === 'Active').map(c => <option key={c.id} value={c.id}>{c.name}</option>)
                                    }
                                </select>
                            </div>
                            <input type="date" value={newTaskDueDate} onChange={e => setNewTaskDueDate(e.target.value)} className="w-full bg-white p-2 rounded-md text-sm text-slate-800" required />
                        </div>
                        <div className="flex justify-between items-center">
                            <div>
                                <label className="text-sm text-slate-500 mr-2">Priority:</label>
                                {(['Low', 'Medium', 'High'] as TaskPriority[]).map(p => (
                                    <button type="button" key={p} onClick={() => setNewTaskPriority(p)} className={`px-2 py-0.5 text-xs rounded-md mr-1 ${newTaskPriority === p ? 'bg-blue-600 text-white' : 'bg-slate-300'}`}>{p}</button>
                                ))}
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsAddingTask(false)} className="px-3 py-1 bg-slate-200 text-slate-800 text-xs font-bold rounded-md">Cancel</button>
                                <button type="submit" className="px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-md">Add Task</button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <button onClick={() => setIsAddingTask(true)} className="w-full text-left p-3 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-500 text-sm flex items-center gap-2 transition-colors border border-dashed border-slate-300">
                        <PlusIcon className="h-4 w-4 text-slate-500" /> Add a task to your focus list
                    </button>
                )}
                
                <div className="space-y-1 flex-grow overflow-y-auto custom-scrollbar pr-2 -mr-2">
                    <TaskGroup title="Overdue" tasks={overdueTasks} colorClass="text-red-500" />
                    <TaskGroup title="Today" tasks={dueTodayTasks} colorClass="text-orange-500" />
                    <TaskGroup title="Upcoming" tasks={upcomingTasks} colorClass="text-blue-500" />
                    {overdueTasks.length === 0 && dueTodayTasks.length === 0 && upcomingTasks.length === 0 && !isAddingTask && (
                        <div className="text-center py-8 text-slate-500">
                            <CheckCircleIcon className="h-8 w-8 mx-auto mb-2" />
                            <p className="font-semibold">All clear!</p>
                            <p className="text-sm">No pending tasks on your focus list.</p>
                        </div>
                    )}
                </div>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-1 space-y-6">
          <Card title="Quick Stats">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              <StatCard title="Total Clients" value={clients.length.toString()} icon={<UsersIcon className="h-6 w-6" />} iconBgColor="bg-blue-100" />
              <StatCard title="Active Projects" value={activeProjectsCount.toString()} icon={<BriefcaseIcon className="h-6 w-6" />} iconBgColor="bg-purple-100" />
              <StatCard title="Pending Tasks" value={pendingTasksCount.toString()} icon={<CheckCircleIcon className="h-6 w-6" />} iconBgColor="bg-orange-100" />
              <StatCard title="Agency Balance" value={`$${agencyBalance.toLocaleString()}`} icon={<DollarSignIcon className="h-6 w-6" />} iconBgColor="bg-green-100" />
            </div>
          </Card>
           <Card title="Weekly AI-Powered Offers">
                {isGeneratingOffers ? (
                    <div className="flex flex-col items-center justify-center h-48 text-center">
                        <LoaderIcon className="h-8 w-8 animate-spin" />
                        <p className="mt-4 text-slate-500 font-semibold">আপনার ক্লায়েন্টদের কথোপকথন বিশ্লেষণ করা হচ্ছে...</p>
                        <p className="text-xs text-slate-400">সাধারণ চাহিদা খুঁজে বের করে অফার তৈরি করা হচ্ছে।</p>
                    </div>
                ) : aiOffers.length > 0 ? (
                    <div className="space-y-4 max-h-96 overflow-y-auto custom-scrollbar -mr-2 pr-2">
                        {aiOffers.map((offer, index) => {
                             const isCopied = copiedOfferIndex === index;
                             return (
                                <div key={index} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                                    <div className="flex justify-between items-start">
                                       <h4 className="font-bold text-blue-700 text-base mb-1 pr-2">{offer.offerTitle}</h4>
                                       <button onClick={() => handleCopyOffer(offer, index)} className="p-1.5 text-slate-500 hover:text-slate-800 bg-slate-200 rounded-md hover:bg-slate-300 flex-shrink-0" title="Copy Offer Text">
                                         {isCopied ? <CheckCircleIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
                                       </button>
                                    </div>
                                    <p className="text-sm text-slate-700 mb-2">{offer.offerDescription}</p>
                                    <p className="text-xs text-slate-500 italic bg-slate-100 p-2 rounded-md">
                                       <span className="font-semibold">কেন এই অফারটি দরকারি:</span> {offer.reasoning}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center p-4">
                        <BrainCircuitIcon className="h-12 w-12 mx-auto mb-3" />
                        <h4 className="font-semibold text-slate-800">Unlock Growth Opportunities</h4>
                        <p className="text-sm text-slate-500 mt-1 mb-4">সবগুলো কথোপকথন বিশ্লেষণ করে সাধারণ চাহিদার উপর ভিত্তি করে ৫-৬টি নতুন মার্কেটিং অফার তৈরি করুন।</p>
                        <button 
                            onClick={onGenerateOffers}
                            className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Generate 5-6 General Offers
                        </button>
                    </div>
                )}
            </Card>
           <Card title="মিটিং সামারাইজার">
                <div className="flex flex-col items-center justify-center text-center p-4 bg-slate-50 rounded-lg">
                    <PodcastIcon className="h-12 w-12 mb-3" />
                    <h4 className="font-semibold text-slate-800">লাইভ মিটিং সামারি</h4>
                    <p className="text-xs text-slate-500 mt-1 mb-4">যেকোনো মিটিং লাইভ ট্রান্সক্রাইব ও সামারাইজ করুন।</p>
                    <button 
                        onClick={() => setActiveView('Meeting Summarizer')}
                        className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        সামারাইজার খুলুন
                    </button>
                </div>
            </Card>

          <Card title="Agency Finance">
              <AgencyLedger 
                transactions={agencyTransactions} 
                balance={agencyBalance}
                onAddTransaction={onAddAgencyTransaction}
              />
          </Card>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;