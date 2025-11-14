import React, { useState, useEffect } from 'react';

interface ScheduleMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (details: { title: string; date: string; time: string }) => void;
  clientName: string;
}

const ScheduleMeetingModal: React.FC<ScheduleMeetingModalProps> = ({ isOpen, onClose, onSchedule, clientName }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(`Meeting with ${clientName}`);
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      setDate(`${yyyy}-${mm}-${dd}`);
      setTime('10:00');
    }
  }, [isOpen, clientName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title && date && time) {
      onSchedule({ title, date, time });
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 transition-opacity"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 border border-slate-200 transition-all"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-slate-900 mb-4">Schedule Meeting</h2>
        <p className="text-sm text-slate-500 mb-6">
          Set up a meeting with <span className="font-semibold text-blue-600">{clientName}</span>.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-slate-700 mb-1">
              Meeting Title
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
                <label htmlFor="date" className="block text-sm font-medium text-slate-700 mb-1">
                Date
                </label>
                <input
                type="date"
                id="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                />
            </div>
            <div className="flex-1">
                <label htmlFor="time" className="block text-sm font-medium text-slate-700 mb-1">
                Time
                </label>
                <input
                type="time"
                id="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-slate-100 p-2 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                />
            </div>
          </div>
          <div className="flex justify-end gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
              disabled={!title || !date || !time}
            >
              Send Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ScheduleMeetingModal;