
import React, { useState, useMemo } from 'react';
import type { Client, Project, CompanyInfo, ProjectStatus, Task, TaskStatus } from '../types';
import { DollarSignIcon, PlusIcon, BriefcaseIcon, CheckCircleIcon, CircleIcon, LoaderIcon, ChevronDownIcon, ChevronUpIcon } from './icons';

// Status styling config for Projects
const projectStatusConfig: Record<ProjectStatus, { color: string; bg: string; }> = {
    'New': { color: 'text-purple-600', bg: 'bg-purple-100' },
    'In Progress': { color: 'text-blue-600', bg: 'bg-blue-100' },
    'On Hold': { color: 'text-orange-600', bg: 'bg-orange-100' },
    'Completed': { color: 'text-green-600', bg: 'bg-green-100' }
};

// Status styling for Tasks
const taskStatusIcons: Record<TaskStatus, React.ReactNode> = {
  'Pending': <CircleIcon className="h-5 w-5 text-slate-400" />,
  'In Progress': <LoaderIcon className="h-5 w-5 text-yellow-500 animate-spin" />,
  'Completed': <CheckCircleIcon className="h-5 w-5 text-green-500" />,
};

const taskStatusColors: Record<TaskStatus, string> = {
    'Pending': 'text-slate-700',
    'In Progress': 'text-yellow-700',
    'Completed': 'text-slate-400 line-through',
};

const formatCurrency = (amount: number, currency: string) => {
    try {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
    } catch (e) {
        return `$${amount.toFixed(2)}`; // Fallback
    }
};

interface StatCardProps {
    title: string;
    value: string;
    icon: React.ReactNode;
    colorClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, colorClass }) => (
    <div className="bg-white p-6 rounded-lg border border-slate-200 flex items-center gap-4">
        <div className={`p-3 bg-slate-100 rounded-full ${colorClass}`}>
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-3xl font-bold text-slate-900">{value}</p>
        </div>
    </div>
);

interface ClientPortalProps {
    client: Client;
    projects: Project[];
    tasks: Task[];
    companyInfo: CompanyInfo;
}

const ClientPortal: React.FC<ClientPortalProps> = ({ client, projects, tasks, companyInfo }) => {

    const [expandedProjectId, setExpandedProjectId] = useState<number | null>(projects.length > 0 ? projects[0].id : null);

    const generalTasks = useMemo(() => {
        return tasks.filter(t => !t.projectId);
    }, [tasks]);

    const financialSummary = React.useMemo(() => {
        const totalTopUps = client.transactions
            .filter(t => t.type === 'top-up')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalExpenses = client.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        return { totalTopUps, totalExpenses };
    }, [client.transactions]);

    const currency = companyInfo.currency || 'USD';
    
    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
            <header className="bg-white border-b border-slate-200">
                 <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                         <div style={{ backgroundColor: companyInfo.logoColor }} className="w-8 h-8 rounded-lg"></div>
                         <h1 className="text-xl font-bold text-slate-900">{companyInfo.name}</h1>
                    </div>
                    <div className="flex items-center gap-3">
                         <img src={client.avatarUrl} alt={client.name} className="w-10 h-10 rounded-full" />
                         <span className="font-semibold text-slate-800">{client.name}</span>
                    </div>
                 </div>
            </header>
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="space-y-8">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900">Welcome, {client.name.split(' ')[0]}!</h2>
                        <p className="text-slate-500 mt-1">Here is a summary of your account and projects with us.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <StatCard title="Current Balance" value={formatCurrency(client.balance, currency)} icon={<DollarSignIcon className="h-8 w-8" />} colorClass="text-blue-600" />
                        <StatCard title="Total Payments" value={formatCurrency(financialSummary.totalTopUps, currency)} icon={<PlusIcon className="h-8 w-8" />} colorClass="text-green-600" />
                        <StatCard title="Total Spent" value={formatCurrency(financialSummary.totalExpenses, currency)} icon={<BriefcaseIcon className="h-8 w-8" />} colorClass="text-orange-600" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="bg-white p-6 rounded-lg border border-slate-200">
                            <h3 className="text-2xl font-bold text-slate-900 mb-4">Current Focus & Action Plan</h3>
                            {client.notes ? (
                                <div className="prose prose-sm text-slate-600 max-w-none">
                                    <p className="whitespace-pre-wrap">{client.notes}</p>
                                </div>
                            ) : (
                                <p className="text-slate-500 italic">Your action plan will appear here. Please contact us for updates.</p>
                            )}
                        </div>
                         <div className="bg-white p-6 rounded-lg border border-slate-200">
                            <h3 className="text-2xl font-bold text-slate-900 mb-4">Voice Notes</h3>
                             <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                                {(client.audioNotes ?? []).length > 0 ? (
                                    client.audioNotes?.map(note => (
                                        <div key={note.id} className="flex items-center gap-2 bg-slate-100 p-2 rounded-md">
                                            <audio controls src={note.dataUrl} className="w-full h-8"></audio>
                                            <div className="flex flex-col items-end text-xs text-slate-500 flex-shrink-0">
                                                <span>{new Date(note.date).toLocaleDateString()}</span>
                                                <span>{formatTime(note.duration)}</span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                     <p className="text-slate-500 italic">No voice notes have been recorded for you yet.</p>
                                )}
                            </div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                        {/* Projects Section */}
                        <div className="lg:col-span-3 space-y-4">
                             <h3 className="text-2xl font-bold text-slate-900">Your Projects & Tasks</h3>
                             <div className="space-y-4">
                                {projects.length > 0 ? projects.map(p => {
                                    const projectTasks = tasks.filter(t => t.projectId === p.id);
                                    const isExpanded = expandedProjectId === p.id;
                                    
                                    return (
                                        <div key={p.id} className="bg-white rounded-lg border border-slate-200 overflow-hidden transition-shadow hover:shadow-lg">
                                            <div className="p-4 cursor-pointer hover:bg-slate-50 flex justify-between items-center" onClick={() => setExpandedProjectId(isExpanded ? null : p.id)}>
                                                <div>
                                                    <p className="font-semibold text-slate-800">{p.name}</p>
                                                    <p className="text-sm text-slate-500 mt-1">Due: {p.deadline}</p>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                     <span className={`text-xs font-bold px-2 py-1 rounded-full ${projectStatusConfig[p.status].bg} ${projectStatusConfig[p.status].color}`}>{p.status}</span>
                                                     {isExpanded ? <ChevronUpIcon className="h-5 w-5 text-slate-500"/> : <ChevronDownIcon className="h-5 w-5 text-slate-500"/>}
                                                </div>
                                            </div>

                                            {isExpanded && (
                                                <div className="p-4 border-t border-slate-200 bg-slate-50/50">
                                                    <div className="mb-4">
                                                        <div className="flex justify-between items-center mb-1">
                                                            <span className="text-xs font-semibold text-slate-600">Progress</span>
                                                            <span className="text-xs font-semibold text-slate-800">{p.progress}%</span>
                                                        </div>
                                                        <div className="w-full bg-slate-200 rounded-full h-2">
                                                            <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${p.progress}%` }}></div>
                                                        </div>
                                                    </div>
                                                    <p className="text-sm text-slate-600 mb-4">{p.description}</p>
                                                    
                                                    <h4 className="font-semibold text-slate-800 mb-2">Tasks</h4>
                                                    <ul className="space-y-2">
                                                        {projectTasks.length > 0 ? projectTasks.map(task => (
                                                            <li key={task.id} className="flex items-center gap-3 p-2 bg-white rounded-md">
                                                                <div className="flex-shrink-0">{taskStatusIcons[task.status]}</div>
                                                                <span className={`flex-1 text-sm ${taskStatusColors[task.status]}`}>{task.description}</span>
                                                                <span className="text-xs text-slate-400">{task.dueDate}</span>
                                                            </li>
                                                        )) : (
                                                            <p className="text-sm text-slate-500 italic">No tasks for this project yet.</p>
                                                        )}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    )
                                }) : (
                                     <div className="bg-white p-6 rounded-lg border border-dashed border-slate-300 text-center">
                                         <p className="text-slate-500">No active projects at the moment.</p>
                                     </div>
                                )}

                                {generalTasks.length > 0 && (
                                    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden transition-shadow hover:shadow-lg">
                                        <div className="p-4">
                                            <p className="font-semibold text-slate-800">General Tasks</p>
                                            <p className="text-sm text-slate-500 mt-1">Tasks not assigned to a specific project.</p>
                                        </div>
                                        <div className="p-4 border-t border-slate-200 bg-slate-50/50">
                                            <ul className="space-y-2">
                                                {generalTasks.map(task => (
                                                    <li key={task.id} className="flex items-center gap-3 p-2 bg-white rounded-md">
                                                        <div className="flex-shrink-0">{taskStatusIcons[task.status]}</div>
                                                        <span className={`flex-1 text-sm ${taskStatusColors[task.status]}`}>{task.description}</span>
                                                        <span className="text-xs text-slate-400">{task.dueDate}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}
                             </div>
                        </div>
                        
                        {/* Financial History Section */}
                        <div className="lg:col-span-2">
                            <h3 className="text-2xl font-bold text-slate-900 mb-4">Financial History</h3>
                            <div className="overflow-hidden bg-white border border-slate-200 rounded-lg">
                                {client.transactions.length > 0 ? (
                                    <div className="overflow-y-auto max-h-[400px]">
                                        <table className="min-w-full divide-y divide-slate-200">
                                           <thead className="bg-slate-50 sticky top-0">
                                                <tr>
                                                   <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                                                   <th className="py-3 px-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Description</th>
                                                   <th className="py-3 px-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                                               </tr>
                                           </thead>
                                           <tbody className="divide-y divide-slate-200">
                                               {client.transactions.map(t => (
                                                   <tr key={t.id}>
                                                       <td className="py-3 px-4 text-sm text-slate-500 whitespace-nowrap">{t.date}</td>
                                                       <td className="py-3 px-4 text-sm text-slate-800">{t.description}</td>
                                                       <td className={`py-3 px-4 text-sm text-right font-semibold whitespace-nowrap ${t.type === 'top-up' ? 'text-green-600' : 'text-red-600'}`}>
                                                           {t.type === 'top-up' ? '+' : ''}{formatCurrency(t.amount, currency)}
                                                       </td>
                                                   </tr>
                                               ))}
                                           </tbody>
                                        </table>
                                    </div>
                               ) : (
                                   <div className="text-center py-16 px-6">
                                       <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto" />
                                       <h3 className="text-lg font-semibold text-slate-800 mt-4">All Caught Up!</h3>
                                       <p className="mt-2 text-sm text-slate-500">
                                           You have no transactions recorded yet.
                                       </p>
                                   </div>
                               )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
             <footer className="text-center py-6 text-sm text-slate-500 border-t border-slate-200 mt-8">
                <p>&copy; {new Date().getFullYear()} {companyInfo.name}. All rights reserved.</p>
                <p>Contact Us: {companyInfo.phone} | {companyInfo.web}</p>
            </footer>
        </div>
    );
};

export default ClientPortal;