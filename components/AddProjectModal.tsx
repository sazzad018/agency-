import React, { useState, useEffect } from 'react';
import type { Client, Project, ProjectStatus, ProjectCategory } from '../types';
import { XIcon } from './icons';

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProject: (project: Omit<Project, 'id' | 'progress'> & { progress?: number }) => void;
  onUpdateProject: (project: Project) => void;
  clients: Client[];
  projectToEdit?: Project | null;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ isOpen, onClose, onAddProject, onUpdateProject, clients, projectToEdit }) => {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('New');
  const [category, setCategory] = useState<ProjectCategory>('Facebook Marketing');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  // Effect to populate form when editing or reset when adding
  useEffect(() => {
    if (isOpen) {
      if (projectToEdit) {
        // Edit mode
        setName(projectToEdit.name);
        setClientName(projectToEdit.clientName);
        setDeadline(projectToEdit.deadline);
        setStatus(projectToEdit.status);
        setCategory(projectToEdit.category);
        setDescription(projectToEdit.description);
        setTags(projectToEdit.tags?.join(', ') ?? '');
      } else {
        // Add mode: reset form
        const firstClientName = clients.length > 0 ? clients[0].name : '';
        const firstClient = clients.find(c => c.name === firstClientName);
        
        setName('');
        setClientName(firstClientName);
        const today = new Date();
        today.setDate(today.getDate() + 7); // Default deadline 1 week from now
        setDeadline(today.toISOString().split('T')[0]);
        setStatus('New');
        setCategory('Facebook Marketing');
        setDescription('');
        setTags(firstClient?.tags?.join(', ') ?? '');
      }
    }
  }, [isOpen, projectToEdit, clients]);

  // Effect to update tags when client changes in "Add" mode
  useEffect(() => {
    if (isOpen && !projectToEdit) {
        const selectedClient = clients.find(c => c.name === clientName);
        setTags(selectedClient?.tags?.join(', ') ?? '');
    }
  }, [clientName, clients, isOpen, projectToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && clientName && deadline) {
      const projectData = {
        name,
        clientName,
        deadline,
        status,
        category,
        description,
        progress: projectToEdit?.progress ?? (status === 'Completed' ? 100 : 0),
        tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      };

      if (projectToEdit) {
        onUpdateProject({ ...projectData, id: projectToEdit.id });
      } else {
        onAddProject(projectData);
      }
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity duration-300" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 border border-slate-200 transform transition-all duration-300" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900">{projectToEdit ? 'Edit Project' : 'Add New Project'}</h2>
          <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-800 rounded-full hover:bg-slate-200">
            <XIcon className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="project-name" className="block text-sm font-medium text-slate-700 mb-1">Project Name</label>
            <input id="project-name" type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="client-name" className="block text-sm font-medium text-slate-700 mb-1">Client</label>
              <select id="client-name" value={clientName} onChange={e => setClientName(e.target.value)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                {clients.map(client => (
                  <option key={client.id} value={client.name}>{client.name}</option>
                ))}
              </select>
            </div>
            <div>
                <label htmlFor="project-category" className="block text-sm font-medium text-slate-700 mb-1">Project Category</label>
                <select id="project-category" value={category} onChange={e => setCategory(e.target.value as ProjectCategory)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="Facebook Marketing">Facebook Marketing</option>
                    <option value="Website Development">Website Development</option>
                </select>
            </div>
          </div>
          
          <div className="flex gap-4">
            <div className="flex-1">
                 <label htmlFor="deadline" className="block text-sm font-medium text-slate-700 mb-1">Deadline</label>
                 <input id="deadline" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
             <div className="flex-1">
                 <label htmlFor="status" className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                 <select id="status" value={status} onChange={e => setStatus(e.target.value as ProjectStatus)} required className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="New">New</option>
                    <option value="In Progress">In Progress</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                 </select>
            </div>
          </div>

          <div>
            <label htmlFor="tags" className="block text-sm font-medium text-slate-700 mb-1">Tags (comma-separated)</label>
            <input id="tags" type="text" value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g. SEO, Web Dev" className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-1">Description (Optional)</label>
            <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">{projectToEdit ? 'Save Changes' : 'Create Project'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectModal;