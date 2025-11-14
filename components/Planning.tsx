
import React, { useState, useMemo } from 'react';
import type { Client, Project, Task, Meeting, CalendarEvent, ProjectStatus } from '../types';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, BriefcaseIcon, CheckCircleIcon, ClockIcon, UsersIcon, MessageSquareIcon, SearchIcon, XIcon } from './icons';
import AddEventModal from './AddEventModal';

type AggregatedEvent = {
  date: string;
  title: string;
  type: 'meeting' | 'project' | 'task' | 'custom';
  data: Meeting | Project | Task | CalendarEvent;
  clientId?: number;
};

const eventConfig = {
    meeting: { color: 'bg-blue-500', colorHex: '#3b82f6', icon: ClockIcon, label: "Meeting" },
    project: { color: 'bg-purple-500', colorHex: '#8b5cf6', icon: BriefcaseIcon, label: "Project Deadline" },
    task: { color: 'bg-orange-500', colorHex: '#f97316', icon: CheckCircleIcon, label: "Task Due" },
    custom: { color: 'bg-green-500', colorHex: '#22c55e', icon: UsersIcon, label: "Event" }
};


const EventDetailModal: React.FC<{
    event: AggregatedEvent | null;
    onClose: () => void;
    client: Client | null | undefined;
    onNavigateToInbox: (clientId: number) => void;
}> = ({ event, onClose, client, onNavigateToInbox }) => {
    if (!event) return null;

    const config = eventConfig[event.type];
    const Icon = config.icon;

    const renderDetails = () => {
        const { data } = event;
        switch (event.type) {
            case 'meeting':
                const meeting = data as Meeting;
                return <p className="text-lg"><strong className="font-semibold">Time:</strong> {meeting.time}</p>;
            case 'project':
                const project = data as Project;
                return (
                    <>
                        <p><strong className="font-semibold">Status:</strong> {(project.status as ProjectStatus)}</p>
                        <p><strong className="font-semibold">Progress:</strong> {project.progress}%</p>
                        {project.description && <div className="mt-2 pt-2 border-t border-slate-200"><p className="text-sm text-slate-600 whitespace-pre-wrap">{project.description}</p></div>}
                    </>
                );
            case 'task':
                const task = data as Task;
                return (
                     <>
                        <p><strong className="font-semibold">Status:</strong> {task.status}</p>
                        <p><strong className="font-semibold">Priority:</strong> {task.priority || 'Medium'}</p>
                    </>
                );
            case 'custom':
                 const customEvent = data as CalendarEvent;
                 return (
                    <>
                        {customEvent.notes && <div className="mt-2 pt-2 border-t border-slate-200"><p className="text-sm text-slate-600 whitespace-pre-wrap">{customEvent.notes}</p></div>}
                    </>
                );
            default:
                return null;
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 border border-slate-200 transform transition-all" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-start">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${config.color}`}>
                                <Icon className="h-6 w-6 text-white" />
                            </div>
                            <div>
                               <h2 className="text-xl font-bold text-slate-900">{event.title}</h2>
                               <p className="text-sm text-slate-500">{config.label} on {new Date(event.date + 'T00:00:00').toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>
                     <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-200">
                        <XIcon className="h-6 w-6" />
                    </button>
                </div>

                <div className="mt-6 space-y-4 text-slate-700">
                    {renderDetails()}
                </div>
                
                {client && (
                    <div className="mt-6 pt-4 border-t border-slate-200 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                             <img src={client.avatarUrl} alt={client.name} className="w-10 h-10 rounded-full" />
                             <div>
                                <p className="text-sm text-slate-500">Client</p>
                                <p className="font-semibold text-slate-800">{client.name}</p>
                             </div>
                        </div>
                         <button onClick={() => onNavigateToInbox(client.id)} className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-800 text-sm font-bold rounded-md hover:bg-slate-200" title="Go to Inbox">
                            <MessageSquareIcon className="h-4 w-4" /> Inbox
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

interface PlanningProps {
    clients: Client[];
    projects: Project[];
    tasks: Task[];
    meetings: Meeting[];
    customEvents: CalendarEvent[];
    onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
    onNavigateToInbox: (clientId: number) => void;
}

const Planning: React.FC<PlanningProps> = ({ clients, projects, tasks, meetings, customEvents, onAddEvent, onNavigateToInbox }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedEventForModal, setSelectedEventForModal] = useState<AggregatedEvent | null>(null);

    const aggregatedEvents = useMemo<AggregatedEvent[]>(() => {
        const meetingEvents: AggregatedEvent[] = meetings.map(m => {
            const client = clients.find(c => c.name === m.clientName);
            return { date: m.date, title: m.title, type: 'meeting', data: m, clientId: client?.id };
        });
        const projectEvents: AggregatedEvent[] = projects.map(p => {
             const client = clients.find(c => c.name === p.clientName);
            return { date: p.deadline, title: p.name, type: 'project', data: p, clientId: client?.id };
        });
        const taskEvents: AggregatedEvent[] = tasks.map(t => ({ date: t.dueDate, title: t.description, type: 'task', data: t, clientId: t.clientId }));
        const customCalEvents: AggregatedEvent[] = customEvents.map(e => ({ date: e.date, title: e.title, type: 'custom', data: e, clientId: e.clientId }));
        return [...meetingEvents, ...projectEvents, ...taskEvents, ...customCalEvents];
    }, [meetings, projects, tasks, customEvents, clients]);

    const filteredEvents = useMemo(() => {
        if (!searchQuery.trim()) {
            return aggregatedEvents;
        }
        const lowercasedQuery = searchQuery.toLowerCase().trim();
        return aggregatedEvents.filter(event => {
            if (event.title.toLowerCase().includes(lowercasedQuery)) {
                return true;
            }
            if (event.clientId) {
                const client = clients.find(c => c.id === event.clientId);
                if (client) {
                    if (client.name.toLowerCase().includes(lowercasedQuery)) {
                        return true;
                    }
                    if (client.contact?.whatsapp?.includes(lowercasedQuery)) {
                        return true;
                    }
                }
            }
            return false;
        });
    }, [aggregatedEvents, searchQuery, clients]);

    const changeMonth = (amount: number) => {
        setCurrentDate(prev => {
            const newDate = new Date(prev);
            newDate.setMonth(newDate.getMonth() + amount);
            return newDate;
        });
    };

    const { month, year, daysInMonth, firstDayOfMonth } = useMemo(() => {
        const month = currentDate.getMonth();
        const year = currentDate.getFullYear();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        return { month, year, daysInMonth, firstDayOfMonth };
    }, [currentDate]);

    const calendarGrid = useMemo(() => {
        const grid = [];
        for (let i = 0; i < firstDayOfMonth; i++) {
            grid.push(<div key={`empty-${i}`} className="border-r border-b border-slate-200"></div>);
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === new Date().toISOString().split('T')[0];
            const isSelected = dateStr === selectedDate;
            
            const dayEvents = filteredEvents.filter(e => e.date === dateStr);

            grid.push(
                <div key={day} onClick={() => setSelectedDate(dateStr)}
                    className={`p-2 border-r border-b border-slate-200 cursor-pointer transition-colors relative ${isSelected ? 'bg-blue-100' : 'hover:bg-slate-100'}`}>
                    <span className={`flex items-center justify-center text-sm w-7 h-7 rounded-full ${isToday ? 'bg-blue-600 text-white font-bold' : ''}`}>
                        {day}
                    </span>
                    <div className="flex flex-col mt-1 space-y-1">
                        {dayEvents.slice(0, 3).map((event, i) => {
                           const Icon = eventConfig[event.type].icon;
                           return (
                               <div key={i} className={`flex items-center gap-1.5 p-1 rounded text-white text-xs ${eventConfig[event.type].color}`}>
                                   <Icon className="h-3 w-3 flex-shrink-0" />
                                   <span className="truncate">{event.title}</span>
                               </div>
                           );
                        })}
                         {dayEvents.length > 3 && (
                            <div className="text-xs text-slate-500 text-center">+ {dayEvents.length - 3} more</div>
                        )}
                    </div>
                </div>
            );
        }
        return grid;
    }, [firstDayOfMonth, daysInMonth, year, month, selectedDate, filteredEvents]);
    
    const selectedDayEvents = useMemo(() => {
        return filteredEvents.filter(e => e.date === selectedDate).sort((a,b) => {
            if (a.type === 'meeting' && b.type !== 'meeting') return -1;
            if (a.type !== 'meeting' && b.type === 'meeting') return 1;
            return 0;
        });
    }, [selectedDate, filteredEvents]);

    return (
        <div className="h-full flex flex-col space-y-6">
             <EventDetailModal
                event={selectedEventForModal}
                onClose={() => setSelectedEventForModal(null)}
                client={selectedEventForModal?.clientId ? clients.find(c => c.id === selectedEventForModal.clientId) : null}
                onNavigateToInbox={onNavigateToInbox}
            />
            <AddEventModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={onAddEvent}
                clients={clients}
                selectedDate={selectedDate}
            />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">🗓️ Planning Hub</h1>
                    <p className="text-slate-500 mt-1">An integrated calendar for all your meetings, deadlines, and tasks.</p>
                </div>
                <div className="relative">
                    <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5" />
                    <input 
                        type="text" 
                        placeholder="Search by client name or number..." 
                        value={searchQuery} 
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full sm:w-64 bg-white border border-slate-200 pl-10 pr-4 py-2 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600" 
                    />
                </div>
            </div>
            <div className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
                {/* Calendar View */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg shadow-md flex flex-col overflow-hidden">
                     <div className="flex items-center justify-between p-4 border-b border-slate-200">
                        <h2 className="text-xl font-bold text-slate-900">
                            {currentDate.toLocaleString('default', { month: 'long' })} {year}
                        </h2>
                        <div className="flex items-center gap-2">
                            <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-slate-100"><ChevronLeftIcon className="h-5 w-5"/></button>
                            <button onClick={() => setCurrentDate(new Date())} className="text-sm px-3 py-1 bg-slate-100 rounded-md hover:bg-slate-200">Today</button>
                            <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-slate-100"><ChevronRightIcon className="h-5 w-5"/></button>
                        </div>
                     </div>
                     <div className="grid grid-cols-7 text-center font-semibold text-slate-500 text-sm border-b border-slate-200">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <div key={day} className="py-2">{day}</div>)}
                     </div>
                     <div className="grid grid-cols-7 flex-grow overflow-y-auto custom-scrollbar">
                        {calendarGrid}
                     </div>
                </div>

                {/* Details Pane */}
                <div className="bg-white border border-slate-200 rounded-lg shadow-md flex flex-col">
                    <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-slate-900">
                            {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                        </h3>
                        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-md hover:bg-blue-700">
                            <PlusIcon className="h-4 w-4 text-white" /> Add Event
                        </button>
                    </div>
                    <div className="p-4 space-y-3 overflow-y-auto custom-scrollbar">
                        {selectedDayEvents.length > 0 ? selectedDayEvents.map((event, i) => {
                             const client = event.clientId ? clients.find(c => c.id === event.clientId) : null;
                             const config = eventConfig[event.type];
                             const Icon = config.icon;
                             
                             let details = null;
                             if(event.type === 'meeting' && 'time' in event.data) details = <p className="text-sm font-semibold">{event.data.time}</p>
                             if(event.type === 'project' && 'status' in event.data) details = <p className="text-xs">{event.data.status}</p>
                             if(event.type === 'task' && 'status' in event.data) details = <p className="text-xs">{event.data.status}</p>

                            return (
                                <div key={i} onClick={() => setSelectedEventForModal(event)} className={`p-3 rounded-lg border-l-4 cursor-pointer hover:bg-slate-100`} style={{borderColor: config.colorHex}}>
                                     <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-semibold text-slate-900">{event.title}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Icon className={`h-4 w-4`} />
                                                <span className="text-xs font-medium text-slate-600">{config.label}</span>
                                            </div>
                                        </div>
                                        {details}
                                     </div>
                                      {client && (
                                        <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-200">
                                            <div className="flex items-center gap-2">
                                                <img src={client.avatarUrl} alt={client.name} className="w-6 h-6 rounded-full" />
                                                <span className="text-sm text-slate-500">{client.name}</span>
                                            </div>
                                            <button onClick={(e) => { e.stopPropagation(); onNavigateToInbox(client.id); }} className="p-1.5 text-slate-500 hover:text-slate-800 bg-slate-100 rounded-md hover:bg-slate-200" title="Go to Inbox">
                                                <MessageSquareIcon className="h-4 w-4" />
                                            </button>
                                        </div>
                                     )}
                                </div>
                            )
                        }) : (
                            <div className="text-center py-10 text-sm text-slate-500">
                                <p>No events scheduled for this day.</p>
                                {searchQuery && <p className="mt-1">Try clearing your search.</p>}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Planning;
