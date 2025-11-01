import React from 'react';
import type { View } from '../types';
import { DashboardIcon, CalendarIcon, ListIcon, SettingsIcon, BarChartIcon, BellIcon } from './icons';

interface SidebarProps {
  currentView: View;
  setCurrentView: (view: View) => void;
}

const NavItem: React.FC<{
  viewName: View;
  label: string;
  icon: React.ReactNode;
  currentView: View;
  onClick: (view: View) => void;
}> = ({ viewName, label, icon, currentView, onClick }) => {
  const isActive = currentView === viewName;
  return (
    <li>
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          onClick(viewName);
        }}
        className={`flex items-center p-3 text-base font-normal rounded-lg transition-colors
          ${isActive 
            ? 'bg-primary-600 text-white' 
            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10'
          }`}
      >
        {icon}
        <span className="ml-3 font-medium">{label}</span>
      </a>
    </li>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ currentView, setCurrentView }) => {
  return (
    <aside className="w-64 bg-white dark:bg-[#161B22] rounded-2xl p-4 flex flex-col" aria-label="Sidebar">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-8 ml-2">Minha Agenda</h1>
        <ul className="space-y-2">
          <NavItem 
            viewName="dashboard" 
            label="Dashboard" 
            icon={<DashboardIcon className="w-6 h-6" />}
            currentView={currentView}
            onClick={setCurrentView}
          />
          <NavItem
            viewName="list"
            label="Lista de Tarefas"
            icon={<ListIcon className="w-6 h-6" />}
            currentView={currentView}
            onClick={setCurrentView}
          />
          <NavItem
            viewName="calendar"
            label="Calendário"
            icon={<CalendarIcon className="w-6 h-6" />}
            currentView={currentView}
            onClick={setCurrentView}
          />
           <NavItem
            viewName="reminders"
            label="Meus Lembretes"
            icon={<BellIcon className="w-6 h-6" />}
            currentView={currentView}
            onClick={setCurrentView}
          />
          <NavItem
            viewName="reports"
            label="Relatórios"
            icon={<BarChartIcon className="w-6 h-6" />}
            currentView={currentView}
            onClick={setCurrentView}
          />
          <NavItem
            viewName="settings"
            label="Configurações"
            icon={<SettingsIcon className="w-6 h-6" />}
            currentView={currentView}
            onClick={setCurrentView}
          />
        </ul>
    </aside>
  );
};

export default Sidebar;