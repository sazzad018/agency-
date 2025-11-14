import React, { useState, useEffect, useRef } from 'react';
import { PlusIcon, TrashIcon, ChevronDownIcon, ChevronUpIcon, MessageSquareIcon } from './icons';

interface QuickMessageWidgetProps {
  onTemplateSelect: (template: string) => void;
}

const defaultTemplates = [
  "Hello, how can I help you today?",
  "Thank you for your message. I'll review it and get back to you shortly.",
  "Could you please provide some more details on this?",
  "Let's schedule a call to discuss this further. What time works for you?",
  "The payment has been received. Thank you!",
];

const QuickMessageWidget: React.FC<QuickMessageWidgetProps> = ({ onTemplateSelect }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [templates, setTemplates] = useState<string[]>([]);
  const [newTemplate, setNewTemplate] = useState('');
  
  const [position, setPosition] = useState({ x: window.innerWidth - 420, y: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const widgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedTemplates = localStorage.getItem('quickMessageTemplates');
      if (savedTemplates) {
        setTemplates(JSON.parse(savedTemplates));
      } else {
        setTemplates(defaultTemplates);
      }
    } catch (error) {
      console.error("Failed to load templates from localStorage", error);
      setTemplates(defaultTemplates);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('quickMessageTemplates', JSON.stringify(templates));
    } catch (error) {
      console.error("Failed to save templates to localStorage", error);
    }
  }, [templates]);

  const handleAddTemplate = () => {
    if (newTemplate.trim() && !templates.includes(newTemplate.trim())) {
      setTemplates(prev => [...prev, newTemplate.trim()]);
      setNewTemplate('');
    }
  };

  const handleDeleteTemplate = (index: number) => {
    setTemplates(prev => prev.filter((_, i) => i !== index));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!widgetRef.current) return;
    const rect = widgetRef.current.getBoundingClientRect();
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      let newX = e.clientX - dragOffset.x;
      let newY = e.clientY - dragOffset.y;

      // Constrain to viewport
      const widgetWidth = widgetRef.current?.offsetWidth || 0;
      const widgetHeight = widgetRef.current?.offsetHeight || 0;
      if (newX < 0) newX = 0;
      if (newY < 0) newY = 0;
      if (newX + widgetWidth > window.innerWidth) newX = window.innerWidth - widgetWidth;
      if (newY + widgetHeight > window.innerHeight) newY = window.innerHeight - widgetHeight;
      
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  if (!isOpen) {
    return (
      <div
        className="fixed z-40 p-2 bg-blue-600 text-white rounded-full shadow-lg cursor-pointer hover:bg-blue-700 transition-colors"
        style={{ top: position.y, left: position.x }}
        onClick={() => setIsOpen(true)}
        title="Open Quick Messages"
      >
        <MessageSquareIcon className="h-6 w-6" />
      </div>
    );
  }

  return (
    <div
      ref={widgetRef}
      className="fixed z-40 w-full max-w-sm flex flex-col bg-white/80 backdrop-blur-md rounded-lg shadow-2xl border border-slate-200/50"
      style={{ top: position.y, left: position.x }}
    >
      <div
        className="flex justify-between items-center p-3 border-b border-slate-200/50 cursor-move"
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
            <MessageSquareIcon className="h-5 w-5 text-blue-500" />
            <h3 className="font-bold text-slate-800">Quick Messages</h3>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="p-1 text-slate-500 hover:text-slate-800 rounded-full hover:bg-slate-200 transition-colors"
          title="Minimize"
        >
          <ChevronDownIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-grow p-3 space-y-2 overflow-y-auto h-64">
        {templates.length > 0 ? templates.map((template, index) => (
          <div key={index} className="group flex items-center justify-between p-2 rounded-md hover:bg-slate-200/50">
            <p
              className="text-sm text-slate-700 flex-1 cursor-pointer"
              onClick={() => onTemplateSelect(template)}
            >
              {template}
            </p>
            <button
              onClick={() => handleDeleteTemplate(index)}
              className="ml-2 p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Delete Template"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        )) : (
            <p className="text-sm text-slate-500 text-center py-4">No templates saved.</p>
        )}
      </div>

      <div className="p-3 border-t border-slate-200/50">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newTemplate}
            onChange={(e) => setNewTemplate(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddTemplate()}
            placeholder="Add new template..."
            className="flex-1 bg-slate-100 px-3 py-1.5 text-sm rounded-md text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleAddTemplate}
            className="p-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
            title="Add Template"
            disabled={!newTemplate.trim()}
          >
            <PlusIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuickMessageWidget;