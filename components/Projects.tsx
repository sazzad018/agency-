
import React, { useState, useMemo } from 'react';
import type { Project, Client, Task, TaskStatus, TaskPriority, NewTaskPayload } from '../types';
import { SearchIcon, PlusIcon, CalendarIcon, PencilIcon, TrashIcon, CheckCircleIcon, CircleIcon, FlagIcon } from './icons';
import ProjectModal from './AddProjectModal';
import AIActions from './AIActions';

// Priority styling config
const priorityConfig: Record<TaskPriority, { color: string; title: string }> = {
    'High': { color: 'text-red-500', title: 'High Priority' },
    'Medium': { color: 'text-yellow-500', title: 'Medium Priority' },
    'Low': { color: 'text-gray-500', title: 'Low Priority' },
};

// Project Card Component
const ProjectCard: React.FC<{
    project: Project;
    clients: Client[];
    tasks: Task[];
    onEditProject: (project: Project) => void;
    onDeleteProject: (id: number) => void;
    onAddTask: (payload: NewTaskPayload) => void;
    onUpdateTask: (task: Task) => void;
    onDeleteTask: (id: number) => void;
}> = ({ project, clients, tasks, onEditProject, onDeleteProject, onAddTask, onUpdateTask, onDeleteTask }) => {
    
    const [newTaskDesc, setNewTaskDesc] = useState('');
    const priorityOrder: Record<TaskPriority, number> = { 'High': 1, 'Medium': 2, 'Low': 3 };

    const client = useMemo(() => clients.find(c => c.name === project.clientName), [clients, project.clientName]);

    const projectTasks = useMemo(() => {
        return tasks.filter(t => t.projectId === project.id).sort((a,b) => {
             if (a.status === 'Completed' && b.status !== 'Completed') return 1;
             if (a.status !== 'Completed' && b.status === 'Completed') return -1;
             
             const priorityA = priorityOrder[a.priority ?? 'Medium'];
             const priorityB = priorityOrder[b.priority ?? 'Medium'];

             if (priorityA !== priorityB) {
                return priorityA - priorityB;
             }
             
             return a.id - b.id;
        });
    }, [tasks, project.id]);
    
    const completedTasksCount = useMemo(() => projectTasks.filter(t => t.status === 'Completed').length, [projectTasks]);

    const projectProgress = useMemo(() => {
        if (project.status === 'Completed') return 100;
        if (projectTasks.length === 0) return project.progress || 0;
        return Math.round((completedTasksCount / projectTasks.length) * 100);
    }, [project, projectTasks, completedTasksCount]);

    const handleAddTaskSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (newTaskDesc.trim() && client) {
            onAddTask({
                description: newTaskDesc.trim(),
                projectId: project.id,
                clientId: client.id,
            });
            setNewTaskDesc('');
        }
    };
    
    const toggleTaskStatus = (task: Task) => {
        const newStatus: TaskStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
        onUpdateTask({ ...task, status: newStatus, progress: newStatus === 'Completed' ? 100 : 0 });
    };

    const cycleTaskPriority = (task: Task) => {
        const priorities: TaskPriority[] = ['Low', 'Medium', 'High'];
        const currentPriority = task.priority ?? 'Medium';
        const currentIndex = priorities.indexOf(currentPriority);
        const nextIndex = (currentIndex + 1) % priorities.length;
        const newPriority = priorities[nextIndex];
        onUpdateTask({ ...task, priority: newPriority });
    };
    
    return (
         <div className="bg-white border border-slate-200 rounded-lg flex flex-col transition-all shadow-sm hover:shadow-lg">
            {/* Header */}
            <div className="flex justify-between items-start p-3 bg-slate-50 rounded-t-lg">
                <div className="flex items-center gap-3">
                    {client && <img src={client.avatarUrl} alt={client.name} className="w-10 h-10 rounded-full"/>}
                    <div>
                        <p className="font-bold text-slate-900 text-base leading-tight">{project.name}</p>
                        <p className="text-sm text-slate-500">{project.clientName}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => onEditProject(project)} className="p-1.5 text-slate-500 bg-slate-200 rounded-md hover:bg-slate-300" title="Edit Project"><PencilIcon className="h-4 w-4" /></button>
                    <button onClick={() => onDeleteProject(project.id)} className="p-1.5 text-slate-500 bg-slate-200 rounded-md hover:bg-slate-300" title="Delete Project"><TrashIcon className="h-4 w-4" /></button>
                </div>
            </div>

            <div className="p-3 pt-2 space-y-3">
                 <div className="flex items-start justify-between">
                    <p className="text-sm text-slate-600 pr-2">{project.description}</p>
                    <AIActions textToAnalyze={project.description} promptContext="projectDescription" />
                 </div>

                 {/* Deadline */}
                <div className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4" />
                        <span className="text-slate-600">{project.deadline}</span>
                    </div>
                </div>

                {/* Progress Bar */}
                <div>
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-semibold text-slate-600">Progress</span>
                        <span className="text-xs font-semibold text-slate-800">{projectProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 flex-1">
                        <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${projectProgress}%` }}></div>
                    </div>
                </div>
                
                {/* Task Management */}
                <div className="flex-grow flex flex-col space-y-2 pt-2 border-t border-slate-200">
                    <h4 className="font-semibold text-slate-900 text-sm">Tasks ({completedTasksCount}/{projectTasks.length})</h4>
                     <div className="space-y-2 flex-grow max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                        {projectTasks.length > 0 ? projectTasks.map(task => (
                            <div key={task.id} className="flex items-center gap-2 p-2 bg-slate-100 rounded-lg group">
                                <button onClick={() => toggleTaskStatus(task)} className="flex-shrink-0" aria-label={`Toggle status for task: ${task.description}`}>
                                    {task.status === 'Completed' ? <CheckCircleIcon className="h-5 w-5" /> : <CircleIcon className="h-5 w-5 group-hover:text-blue-400" />}
                                </button>
                                <span className={`flex-1 text-sm ${task.status === 'Completed' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                                    {task.description}
                                </span>
                                <button onClick={() => cycleTaskPriority(task)} className={`p-1 opacity-50 group-hover:opacity-100 transition-opacity`} title={`Change Priority (Current: ${task.priority ?? 'Medium'})`}>
                                    <FlagIcon className={`h-4 w-4 ${priorityConfig[task.priority ?? 'Medium'].color}`} />
                                </button>
                                <button onClick={() => onDeleteTask(task.id)} className="p-1 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" title="Delete Task">
                                    <TrashIcon className="h-4 w-4" />
                                </button>
                            </div>
                        )) : <p className="text-xs text-center text-slate-500 py-4">No tasks added yet.</p>}
                    </div>
                    <form onSubmit={handleAddTaskSubmit} className="flex items-center gap-2 mt-auto pt-1.5 border-t border-slate-200">
                        <input type="text" value={newTaskDesc} onChange={e => setNewTaskDesc(e.target.value)}
                            placeholder="Add new task..."
                            className="flex-1 bg-slate-100 px-2.5 py-1 text-sm rounded-md text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600" />
                        <button type="submit" className="p-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700" title="Add Task">
                            <PlusIcon className="h-5 w-5 text-white" />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

const ProjectColumn: React.FC<{
    title: string;
    projects: Project[];
    colorClass: string;
    clients: Client[];
    tasks: Task[];
    onEditProject: (project: Project) => void;
    onDeleteProject: (id: number) => void;
    onAddTask: (payload: NewTaskPayload) => void;
    onUpdateTask: (task: Task) => void;
    onDeleteTask: (id: number) => void;
}> = ({ title, projects, colorClass, ...props }) => {
    return (
        <div className="flex flex-col">
            <div className={`flex justify-between items-center px-3 py-2 border-b-4 ${colorClass}`}>
                <h2 className="text-xl font-bold text-slate-900">{title}</h2>
                <span className="px-2.5 py-1 text-sm font-semibold text-slate-800 bg-slate-200 rounded-full">{projects.length}</span>
            </div>
            <div className="flex-1 p-3 space-y-4 bg-slate-100 rounded-b-lg overflow-y-auto custom-scrollbar">
                {projects.map(project => (
                    <ProjectCard 
                        key={project.id} 
                        project={project}
                        {...props}
                    />
                ))}
                 {projects.length === 0 && (
                    <div className="text-center py-10 text-sm text-slate-500">
                        No projects in this column.
                    </div>
                )}
            </div>
        </div>
    );
};

// Main Projects component
const Projects: React.FC<{
    projects: Project[];
    clients: Client[];
    tasks: Task[];
    onAddProject: (project: Omit<Project, 'id'>) => void;
    onUpdateProject: (project: Project) => void;
    onDeleteProject: (id: number) => void;
    onAddTask: (payload: NewTaskPayload) => void;
    onUpdateTask: (task: Task) => void;
    onDeleteTask: (id: number) => void;
}> = (props) => {
    const { projects, clients, tasks } = props;
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);

    const { facebookMarketingProjects, websiteDevelopmentProjects, completedProjects } = useMemo(() => {
        const completed: Project[] = [];
        const facebook: Project[] = [];
        const website: Project[] = [];

        const searchedProjects = projects.filter(project => {
            const search = searchTerm.toLowerCase();
            if (!search) return true;
            return project.name.toLowerCase().includes(search) ||
                project.clientName.toLowerCase().includes(search) ||
                project.tags?.some(tag => tag.toLowerCase().includes(search));
        });

        for (const project of searchedProjects) {
            if (project.status === 'Completed') {
                completed.push(project);
                continue;
            }

            if (project.category === 'Facebook Marketing') {
                facebook.push(project);
            } else { // This handles 'Website Development' and any potential legacy projects without a category
                website.push(project);
            }
        }
        
        return { 
            facebookMarketingProjects: facebook,
            websiteDevelopmentProjects: website,
            completedProjects: completed 
        };
    }, [projects, searchTerm]);


    const handleAddNewProject = () => {
        setProjectToEdit(null);
        setIsModalOpen(true);
    };

    const handleEditProject = (project: Project) => {
        setProjectToEdit(project);
        setIsModalOpen(true);
    };

    return (
        <div className="flex flex-col h-full space-y-6">
            <ProjectModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)}
                clients={clients}
                projectToEdit={projectToEdit}
                {...props}
            />

            <div>
                <h1 className="text-3xl font-bold text-slate-900">🚀 Project Hub</h1>
                <p className="text-slate-500 mt-1">A Kanban-style overview of all your projects.</p>
            </div>
            
             <div className="flex-shrink-0 flex items-center gap-2">
                <div className="relative flex-grow">
                    <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5" />
                    <input type="text" placeholder="Search projects..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                        className="w-full bg-white border border-slate-200 pl-10 pr-4 py-2 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600" />
                </div>
                <button onClick={handleAddNewProject} className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700" title="Add New Project">
                    <PlusIcon className="h-5 w-5 text-white" />
                    <span className="hidden sm:inline">New Project</span>
                </button>
            </div>

            <div className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
                <ProjectColumn 
                    title="Facebook Marketing"
                    projects={facebookMarketingProjects}
                    colorClass="border-sky-500"
                    clients={clients}
                    tasks={tasks}
                    onEditProject={handleEditProject}
                    {...props}
                />
                 <ProjectColumn 
                    title="Website Development"
                    projects={websiteDevelopmentProjects}
                    colorClass="border-violet-500"
                    clients={clients}
                    tasks={tasks}
                    onEditProject={handleEditProject}
                    {...props}
                />
                 <ProjectColumn 
                    title="Completed Projects"
                    projects={completedProjects}
                    colorClass="border-green-500"
                    clients={clients}
                    tasks={tasks}
                    onEditProject={handleEditProject}
                    {...props}
                />
            </div>
        </div>
    );
};

export default Projects;
