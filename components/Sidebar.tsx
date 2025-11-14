

import React from 'react';
import { DashboardIcon, UsersIcon, BriefcaseIcon, InboxIcon, SettingsIcon, TargetIcon, GlobeIcon, FileTextIcon, CalendarIcon, MegaphoneIcon, PodcastIcon, ContentStudioIcon } from './icons';

interface SidebarProps {
  activeItem: string;
  setActiveItem: (item: string) => void;
  navCounts: Record<string, number>;
}

const Sidebar: React.FC<SidebarProps> = ({ activeItem, setActiveItem, navCounts }) => {
  const navItems = [
    { name: 'Dashboard', icon: DashboardIcon },
    { name: 'Inbox', icon: InboxIcon },
    { name: 'Clients', icon: UsersIcon },
    { name: 'Projects', icon: BriefcaseIcon },
    { name: 'Planning', icon: CalendarIcon },
    { name: 'Meeting Summarizer', icon: PodcastIcon },
    { name: 'Invoices', icon: FileTextIcon },
    { name: 'Websites', icon: GlobeIcon },
    { name: 'Lead Center', icon: TargetIcon },
    { name: 'Campaign Generator', icon: MegaphoneIcon },
    { name: 'Content Studio', icon: ContentStudioIcon },
    { name: 'Settings', icon: SettingsIcon },
  ];

  return (
    <aside className="w-16 md:w-64 bg-white text-slate-600 flex flex-col border-r border-slate-200 flex-shrink-0">
      <div className="h-16 flex items-center justify-center md:justify-start md:px-6 border-b border-slate-200 flex-shrink-0">
        <div className="w-8 h-8 bg-blue-600 rounded-lg"></div>
        <h1 className="hidden md:block ml-3 text-xl font-bold text-slate-900">AgencyOS</h1>
      </div>
      <nav className="flex-1 mt-6 overflow-y-auto">
        <ul>
          {navItems.map((item) => {
            const countKey = item.name.toLowerCase().replace(/\s+/g, '');
            const count = navCounts[countKey] || 0;
            return (
              <li key={item.name} className="px-3">
                <a
                  href="#"
                  onClick={(e) => {
                      e.preventDefault();
                      setActiveItem(item.name);
                  }}
                  className={`flex items-center p-3 my-1 rounded-lg transition-colors duration-200 ${
                    activeItem === item.name
                      ? 'bg-blue-100 text-blue-600'
                      : 'hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <item.icon className="h-6 w-6" />
                  <span className="hidden md:block ml-4 font-medium">{item.name}</span>
                  {count > 0 && (
                    <span className={`hidden md:block ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${
                      activeItem === item.name
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}>
                      {count}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="p-4 border-t border-slate-200 flex-shrink-0">
        <div className="flex items-center justify-between">
            <div className="flex items-center">
                <img
                    src="https://picsum.photos/id/237/100/100"
                    alt="User Avatar"
                    className="w-10 h-10 rounded-full"
                />
                <div className="hidden md:block ml-3">
                    <p className="text-sm font-semibold text-slate-900">John Doe</p>
                    <p className="text-xs text-slate-500">Owner</p>
                </div>
            </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
