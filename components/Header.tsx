import React, { useState, useMemo, useEffect, useRef } from 'react';
import { SunIcon, MoonIcon, SearchIcon, PlusIcon, BellIcon, ClockIcon, ChevronDownIcon } from './icons';
import type { View, Category, Task, Tag, Status, Notification } from '../types';
import TaskCard from './TaskCard';
import { STATUS_COLORS } from '../constants';

const NotificationCard: React.FC<{
  notification: Notification;
  task?: Task;
  category?: Category;
  onClick: () => void;
  onSnooze: () => void;
  isRead?: boolean;
}> = ({ notification, task, category, onClick, onSnooze, isRead }) => {
    const [isSnoozing, setIsSnoozing] = useState(false);
    if (!task) return null;
    const CategoryIcon = category?.icon;
    const statusColor = STATUS_COLORS[task.status];

    const handleSnooze = () => {
        setIsSnoozing(true);
        setTimeout(() => {
            onSnooze();
        }, 500);
    }

    return (
        <li className={`group relative border-b border-gray-100 dark:border-gray-800 last:border-b-0 hover:bg-gray-50 dark:hover:bg-white/5 p-3 transition-all duration-300 ${isRead ? 'opacity-60' : ''}`}>
            {!isRead && (
                <div className="absolute top-3 left-1.5 h-2 w-2 rounded-full bg-red-500"></div>
            )}
            <div onClick={onClick} className="cursor-pointer flex items-start gap-3 pl-3">
                <div className={`mt-1 flex-shrink-0 w-2 h-10 ${statusColor} rounded-full`}></div>
                <div className="flex-grow">
                    <p className="font-semibold text-sm text-gray-900 dark:text-white line-clamp-1">{notification.taskTitle}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">{notification.message}</p>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                        {CategoryIcon && <CategoryIcon className="w-3.5 h-3.5" />}
                        <span>{category?.name}</span>
                    </div>
                </div>
            </div>
            <div className="flex justify-end pl-8">
              <button 
                onClick={handleSnooze} 
                disabled={isSnoozing}
                 className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md transition-all duration-300 ${
                    isSnoozing
                    ? 'text-green-700 bg-green-100 dark:text-green-200 dark:bg-green-900/50 cursor-default'
                    : 'text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/40'
                }`}
              >
                <ClockIcon className="w-3.5 h-3.5"/>
                {isSnoozing ? 'Adiado' : 'Lembrar daqui 2 horas'}
              </button>
            </div>
        </li>
    );
};

const NotificationBell: React.FC<{
  notifications: Notification[];
  unreadNotifications: Notification[];
  tasks: Task[];
  categories: Category[];
  onNotificationClick: (notification: Notification) => void;
  onSnooze: (notification: Notification) => void;
  onMarkAllAsRead: () => void;
}> = ({ notifications, unreadNotifications, tasks, categories, onNotificationClick, onSnooze, onMarkAllAsRead }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    
    const readNotifications = useMemo(() => 
        notifications.filter(n => !unreadNotifications.some(un => un.id === n.id)),
        [notifications, unreadNotifications]
    );

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    
    return (
        <div ref={dropdownRef} className="relative">
            <button onClick={() => setIsOpen(prev => !prev)} className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400">
                <BellIcon className="w-6 h-6" />
                {unreadNotifications.length > 0 && (
                    <span className="absolute top-0 right-0 h-3 w-3 rounded-full bg-red-500 border-2 border-white dark:border-[#21262D]"></span>
                )}
            </button>
            {isOpen && (
                <div className="absolute top-full right-0 mt-2 w-96 bg-white dark:bg-[#21262D] rounded-xl shadow-lg border border-gray-200 dark:border-gray-800 z-20 overflow-hidden">
                    <div className="flex justify-between items-center p-3 font-semibold border-b border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200">
                        Notificações
                        {notifications.length > 0 && unreadNotifications.length > 0 && (
                           <button onClick={onMarkAllAsRead} className="text-xs font-medium text-primary-600 hover:underline">
                                Marcar todas como lidas
                           </button>
                        )}
                    </div>
                    {notifications.length > 0 ? (
                        <ul className="max-h-96 overflow-y-auto">
                            {unreadNotifications.length > 0 && (
                                <>
                                    <li className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">Não Lidas</li>
                                    {unreadNotifications.map(n => {
                                        const task = tasks.find(t => t.id === n.taskId);
                                        const category = task ? categories.find(c => c.id === task.categoryId) : undefined;
                                        return (
                                            <NotificationCard
                                                key={n.id}
                                                notification={n}
                                                task={task}
                                                category={category}
                                                onClick={() => onNotificationClick(n)}
                                                onSnooze={() => onSnooze(n)}
                                                isRead={false}
                                            />
                                        )
                                    })}
                                </>
                            )}
                             {readNotifications.length > 0 && (
                                <>
                                    <li className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10">Lidas</li>
                                    {readNotifications.map(n => {
                                        const task = tasks.find(t => t.id === n.taskId);
                                        const category = task ? categories.find(c => c.id === task.categoryId) : undefined;
                                        return (
                                            <NotificationCard
                                                key={n.id}
                                                notification={n}
                                                task={task}
                                                category={category}
                                                onClick={() => onNotificationClick(n)}
                                                onSnooze={() => onSnooze(n)}
                                                isRead={true}
                                            />
                                        )
                                    })}
                                </>
                            )}
                        </ul>
                    ) : (
                        <p className="p-4 text-center text-sm text-gray-500">Nenhuma notificação.</p>
                    )}
                </div>
            )}
        </div>
    );
};


interface HeaderProps {
  currentView: View;
  tasks: Task[];
  tags: Tag[];
  categories: Category[];
  onSelectTask: (task: Task) => void;
  onAddTask: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  globalCategoryFilter: string;
  onCategoryChange: (categoryId: string) => void;
  notifications: Notification[];
  unreadNotifications: Notification[];
  onNotificationClick: (notification: Notification) => void;
  onSnoozeNotification: (notification: Notification) => void;
  onMarkAllNotificationsAsRead: () => void;
}

const viewTitles: Record<View, string> = {
  dashboard: 'Olá!',
  calendar: 'Calendário',
  list: 'Lista de Tarefas',
  reminders: 'Meus Lembretes',
  reports: 'Relatórios',
  settings: 'Configurações',
};

const Header: React.FC<HeaderProps> = ({ currentView, tasks, tags, categories, onSelectTask, onAddTask, theme, toggleTheme, globalCategoryFilter, onCategoryChange, notifications, unreadNotifications, onNotificationClick, onSnoozeNotification, onMarkAllNotificationsAsRead }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCategoryFilterOpen, setIsCategoryFilterOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const categoryFilterRef = useRef<HTMLDivElement>(null);


  const searchResults = useMemo(() => {
    const grouped: Record<Status, Task[]> = {
      'Pendente': [],
      'Em andamento': [],
      'Concluída': [],
    };

    if (searchQuery) {
      tasks
        .filter(
          (task) =>
            task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            task.description?.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .forEach((task) => {
          grouped[task.status].push(task);
        });
    }

    return grouped;
  }, [searchQuery, tasks]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
      if (categoryFilterRef.current && !categoryFilterRef.current.contains(event.target as Node)) {
        setIsCategoryFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  
  const handleResultClick = (task: Task) => {
      onSelectTask(task);
      setSearchQuery('');
      setIsSearchOpen(false);
  }

  const hasResults = useMemo(() => 
    (Object.keys(searchResults) as Status[]).some(status => searchResults[status].length > 0),
  [searchResults]);
  
  const selectedCategoryName = useMemo(() => {
    if (!globalCategoryFilter) return 'Todas as Categorias';
    return categories.find(c => c.id === globalCategoryFilter)?.name || 'Todas as Categorias';
  }, [globalCategoryFilter, categories]);

  return (
    <header className="p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-bold text-gray-900 dark:text-white">{viewTitles[currentView]}</h2>
        <div className="flex items-center space-x-4">
          <div ref={searchContainerRef} className="relative hidden md:block">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <SearchIcon className="w-5 h-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Buscar tarefas..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(e.target.value.length > 0);
              }}
              onFocus={() => searchQuery && setIsSearchOpen(true)}
              className="bg-white dark:bg-[#21262D] shadow-sm text-gray-900 dark:text-gray-200 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 w-72"
            />
            {isSearchOpen && hasResults && (
              <div className="absolute top-full mt-2 w-full bg-white dark:bg-[#21262D] rounded-xl shadow-lg border border-gray-200 dark:border-gray-800 z-20 max-h-96 overflow-y-auto p-2">
                {(Object.keys(searchResults) as Status[]).map((status) => {
                  const tasksInStatus = searchResults[status];
                  if (tasksInStatus.length === 0) return null;
                  return (
                    <div key={status}>
                      <h4 className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 px-2 py-2">{status}</h4>
                      <div className="space-y-2">
                        {tasksInStatus.map(task => {
                            const category = categories.find(c => c.id === task.categoryId);
                            const tag = tags.find(t => t.id === task.tagId);
                            return (
                                <div key={task.id} className="rounded-lg hover:bg-gray-100 dark:hover:bg-white/10" onClick={() => handleResultClick(task)}>
                                    <TaskCard
                                      task={task}
                                      category={category}
                                      tag={tag}
                                      onSelect={() => {}} 
                                      variant="compact"
                                    />
                                </div>
                            );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {isSearchOpen && !hasResults && searchQuery && (
                <div className="absolute top-full mt-2 w-full bg-white dark:bg-[#21262D] rounded-xl shadow-lg border border-gray-200 dark:border-gray-800 z-20 p-4 text-center text-sm text-gray-500">
                    Nenhum resultado encontrado.
                </div>
            )}
          </div>
          <div ref={categoryFilterRef} className="relative hidden md:block">
             <button
                onClick={() => setIsCategoryFilterOpen(prev => !prev)}
                className={`flex items-center justify-between gap-2 px-4 py-2 border rounded-lg text-sm font-medium transition-colors w-48 ${
                    globalCategoryFilter
                    ? 'bg-primary-50 dark:bg-primary-900/40 border-primary-500 text-primary-700 dark:text-primary-300' 
                    : 'bg-white dark:bg-[#21262D] border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-white/10'
                }`}
             >
                <span className="truncate">{selectedCategoryName}</span>
                <ChevronDownIcon className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform ${isCategoryFilterOpen ? 'rotate-180' : ''}`} />
             </button>
             {isCategoryFilterOpen && (
                <div className="absolute top-full mt-2 left-0 bg-white dark:bg-[#21262D] p-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10 w-full space-y-1">
                    <button onClick={() => { onCategoryChange(''); setIsCategoryFilterOpen(false); }} className="w-full text-left flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10">
                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">Todas as Categorias</span>
                    </button>
                    {categories.map(cat => {
                        const CategoryIcon = cat.icon;
                        return (
                            <button key={cat.id} onClick={() => { onCategoryChange(cat.id); setIsCategoryFilterOpen(false); }} className="w-full text-left flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10">
                                <CategoryIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{cat.name}</span>
                            </button>
                        )
                    })}
                </div>
             )}
          </div>
          <NotificationBell 
            notifications={notifications}
            unreadNotifications={unreadNotifications}
            tasks={tasks}
            categories={categories}
            onNotificationClick={onNotificationClick}
            onSnooze={onSnoozeNotification}
            onMarkAllAsRead={onMarkAllNotificationsAsRead}
          />
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400">
            {theme === 'light' ? <MoonIcon className="w-6 h-6" /> : <SunIcon className="w-6 h-6" />}
          </button>
          <button
            onClick={onAddTask}
            className="flex items-center bg-primary-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-primary-700 transition-colors"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Adicionar Tarefa
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;