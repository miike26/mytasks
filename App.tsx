import React, { useState, useEffect, useMemo, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardView from './components/views/DashboardView';
import CalendarView from './components/views/CalendarView';
import ListView from './components/views/ListView';
import SettingsView from './components/views/SettingsView';
import ReportsView from './components/views/ReportsView';
import RemindersView from './components/views/RemindersView';
import TaskSheet from './components/TaskModal';
import NotificationToast from './components/NotificationToast';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { View, Task, Category, Tag, Status, NotificationSettings, Notification, Activity } from './types';
import { DEFAULT_TASKS, DEFAULT_CATEGORIES, DEFAULT_TAGS } from './constants';

interface ConfirmationDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
}

const ConfirmationDialog: React.FC<{ state: ConfirmationDialogState; setState: React.Dispatch<React.SetStateAction<ConfirmationDialogState>> }> = ({ state, setState }) => {
    if (!state.isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-[#21262D] rounded-xl p-6 shadow-2xl max-w-sm w-full mx-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{state.title}</h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{state.message}</p>
                <div className="mt-6 flex justify-end space-x-3">
                    <button onClick={() => setState({ ...state, isOpen: false })} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 font-medium">Cancelar</button>
                    <button onClick={() => {
                        state.onConfirm();
                        setState({ ...state, isOpen: false });
                    }} className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-semibold">Confirmar</button>
                </div>
            </div>
        </div>
    );
};


function App() {
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('theme', 'light');
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [tasks, setTasks] = useLocalStorage<Task[]>('tasks', DEFAULT_TASKS);
  const [categories, setCategories] = useLocalStorage<Category[]>('categories', DEFAULT_CATEGORIES);
  const [tags, setTags] = useLocalStorage<Tag[]>('tags', DEFAULT_TAGS);

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [viewingTaskOnTop, setViewingTaskOnTop] = useState<Task | null>(null);
  const [globalCategoryFilter, setGlobalCategoryFilter] = useLocalStorage<string>('globalCategoryFilter', '');
  
  const [notificationSettings, setNotificationSettings] = useLocalStorage<NotificationSettings>('notificationSettings', { enabled: true, remindDaysBefore: 1 });
  const [readNotificationIds, setReadNotificationIds] = useLocalStorage<string[]>('readNotificationIds', []);
  const [confirmationState, setConfirmationState] = useState<ConfirmationDialogState>({
    isOpen: false, title: '', message: '', onConfirm: () => {},
  });
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [toast, setToast] = useState<{ notification: Notification, task: Task, category: Category, key: string } | null>(null);
  const [isToastExiting, setIsToastExiting] = useState(false);
  
  const notificationsRef = useRef(notifications);
  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  useEffect(() => {
    const generateAndCheckNotifications = () => {
        const now = new Date();
        const generated: Notification[] = [];

        // From settings (upcoming/overdue)
        if (notificationSettings.enabled) {
          tasks.forEach(task => {
            if (task.status !== 'Concluída' && task.dueDate) {
              const dueDate = new Date(task.dueDate);
              const daysDiff = (dueDate.getTime() - now.getTime()) / (1000 * 3600 * 24);

              // Overdue
              if (daysDiff < 0) {
                generated.push({
                  id: `${task.id}-overdue`,
                  taskId: task.id,
                  taskTitle: task.title,
                  message: `Atrasada desde ${dueDate.toLocaleDateString('pt-BR')}.`,
                  notifyAt: task.dueDate,
                });
              }
              // Upcoming
              else if (daysDiff < notificationSettings.remindDaysBefore) {
                const days = Math.ceil(daysDiff);
                const message = days <= 0 ? 'Vence hoje.' : days === 1 ? 'Vence amanhã.' : `Vence em ${days} dias.`;
                generated.push({
                  id: `${task.id}-upcoming-${days}`,
                  taskId: task.id,
                  taskTitle: task.title,
                  message: message,
                  notifyAt: task.dueDate,
                });
              }
            }
          });
        }
        
        // From custom reminders in activity
        tasks.forEach(task => {
          task.activity.forEach(act => {
             if(act.type === 'reminder' && act.notifyAt && new Date(act.notifyAt) <= now && task.status !== 'Concluída') {
                generated.push({
                  id: act.id,
                  taskId: task.id,
                  taskTitle: task.title,
                  message: `Lembrete: ${act.note || new Date(act.notifyAt).toLocaleString('pt-BR')}`,
                  notifyAt: act.notifyAt,
                });
             }
          });
        });

        const sortedGenerated = generated.sort((a, b) => new Date(a.notifyAt).getTime() - new Date(b.notifyAt).getTime());
        
        const currentNotificationIds = new Set(notificationsRef.current.map(n => n.id));
        const newNotifications = sortedGenerated.filter(n => !currentNotificationIds.has(n.id));

        if (newNotifications.length > 0) {
            const firstNew = newNotifications[0];
            const taskForToast = tasks.find(t => t.id === firstNew.taskId);
            const categoryForToast = taskForToast ? categories.find(c => c.id === taskForToast.categoryId) : undefined;
            
            if (taskForToast && categoryForToast) {
                setIsToastExiting(false);
                setToast({
                    notification: firstNew,
                    task: taskForToast,
                    category: categoryForToast,
                    key: firstNew.id,
                });
            }
        }
        
        setNotifications(sortedGenerated);
    };

    generateAndCheckNotifications();
    const interval = setInterval(generateAndCheckNotifications, 5000);

    return () => clearInterval(interval);
  }, [tasks, categories, notificationSettings]);

  useEffect(() => {
    if (toast) {
        const hideTimer = setTimeout(() => setIsToastExiting(true), 10000); // 10 seconds
        const clearTimer = setTimeout(() => setToast(null), 10500); // 10.5 seconds
        return () => { clearTimeout(hideTimer); clearTimeout(clearTimer); };
    }
  }, [toast?.key]);


  const unreadNotifications = useMemo(() => notifications.filter(n => !readNotificationIds.includes(n.id)), [notifications, readNotificationIds]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const handleAddTask = () => {
    setSelectedTask(null);
    setIsSheetOpen(true);
  };

  const handleSelectTask = (task: Task) => {
    setSelectedTask(task);
    setIsSheetOpen(true);
  };
  
  const handleViewTaskFromCalendar = (task: Task) => {
    setViewingTaskOnTop(task);
  };
  
  const handleDeleteTaskRequest = (taskId: string) => {
    setConfirmationState({
        isOpen: true,
        title: 'Excluir Tarefa',
        message: 'Tem certeza que deseja excluir esta tarefa? Esta ação não pode ser desfeita.',
        onConfirm: () => {
            setTasks(currentTasks => currentTasks.filter(t => t.id !== taskId));
            if (viewingTaskOnTop?.id === taskId) {
              setViewingTaskOnTop(null);
            }
            if (selectedTask?.id === taskId) {
              setIsSheetOpen(false);
              setSelectedTask(null);
            }
        }
    });
  }

  const handleSaveNewTask = (task: Task) => {
    if (!task.activity.some(a => a.type === 'creation')) {
        task.activity.unshift({
            id: `act-${Date.now()}`,
            type: 'creation',
            timestamp: new Date().toISOString(),
            user: 'Usuário',
            note: 'Tarefa criada.'
        });
    }
    setTasks(prevTasks => [...prevTasks, task]);
    setIsSheetOpen(false);
  };
  
  const handleUpdateTask = (taskId: string, updates: Partial<Task>) => {
    let updatedTask: Task | null = null;
    setTasks(currentTasks => 
        currentTasks.map(t => {
            if (t.id === taskId) {
                updatedTask = { ...t, ...updates };
                return updatedTask;
            }
            return t;
        })
    );

    if (updatedTask) {
        if (selectedTask?.id === taskId) {
          setSelectedTask(updatedTask);
        }
        if (viewingTaskOnTop?.id === taskId) {
          setViewingTaskOnTop(updatedTask);
        }
    }
  };


  const handleTaskStatusChange = (taskId: string, newStatus: Status) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === newStatus) return;

    const oldStatus = task.status;
    const activityEntry = {
        id: `act-${Date.now()}`,
        type: 'status_change' as const,
        timestamp: new Date().toISOString(),
        from: oldStatus,
        to: newStatus,
        user: 'Usuário'
    };
    
    handleUpdateTask(taskId, {
      status: newStatus,
      activity: [...task.activity, activityEntry]
    });
  };

  const handleBulkStatusChange = (taskIds: string[], newStatus: Status) => {
    setTasks(currentTasks =>
        currentTasks.map(task => {
            if (taskIds.includes(task.id) && task.status !== newStatus) {
                const activityEntry = {
                    id: `act-${Date.now()}-${Math.random()}`,
                    type: 'status_change' as const,
                    timestamp: new Date().toISOString(),
                    from: task.status,
                    to: newStatus,
                    user: 'Usuário'
                };
                return { ...task, status: newStatus, activity: [...task.activity, activityEntry] };
            }
            return task;
        })
    );
  };

  const handleToggleComplete = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const newStatus: Status = task.status === 'Concluída' ? 'Pendente' : 'Concluída';
    handleTaskStatusChange(taskId, newStatus);
  };
  
  const filteredTasks = useMemo(() => {
    let results = tasks;

    if (globalCategoryFilter) {
      results = results.filter(task => task.categoryId === globalCategoryFilter);
    }
    
    return results;
  }, [tasks, globalCategoryFilter]);

  const handleDeleteReminderRequest = (taskId: string, reminderId: string) => {
    setConfirmationState({
        isOpen: true,
        title: 'Excluir Lembrete',
        message: 'Tem certeza que deseja excluir este lembrete?',
        onConfirm: () => {
            let updatedTask: Task | null = null;
            const newTasks = tasks.map(task => {
                if (task.id === taskId) {
                    updatedTask = { ...task, activity: task.activity.filter(r => r.id !== reminderId) };
                    return updatedTask;
                }
                return task;
            });
            setTasks(newTasks);
            if (selectedTask?.id === taskId && updatedTask) {
                setSelectedTask(updatedTask);
            }
        }
    });
  };
  
  const handleDeleteActivityRequest = (taskId: string, activityId: string, type: Activity['type']) => {
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;

        const onConfirmDelete = () => {
            handleUpdateTask(taskId, { activity: task.activity.filter(act => act.id !== activityId) });
        };

        if (type === 'reminder') {
            handleDeleteReminderRequest(taskId, activityId);
        } else {
             setConfirmationState({
                isOpen: true,
                title: 'Excluir Anotação',
                message: 'Tem certeza que deseja excluir esta anotação?',
                onConfirm: onConfirmDelete
            });
        }
    };

  const handleSnoozeNotification = (notification: Notification) => {
    const now = new Date();
    const snoozeTime = new Date();
    snoozeTime.setHours(snoozeTime.getHours() + 2); // Snooze for 2 hours
    
    const newReminderActivity: Activity = {
      id: `act-snooze-${Date.now()}`,
      type: 'reminder',
      timestamp: now.toISOString(),
      notifyAt: snoozeTime.toISOString(),
      note: `Soneca de: ${notification.taskTitle}`,
      user: 'Sistema'
    };

    setTasks(currentTasks => currentTasks.map(task => {
      if (task.id === notification.taskId) {
        return { ...task, activity: [...task.activity, newReminderActivity] };
      }
      return task;
    }));

    // Mark original notification as read
    setReadNotificationIds(prev => [...new Set([...prev, notification.id])]);
  };
  
  const handleNotificationClick = (notification: Notification) => {
    const task = tasks.find(t => t.id === notification.taskId);
    if (task) {
      handleSelectTask(task);
      setReadNotificationIds(prev => [...new Set([...prev, notification.id])]);
    }
  };

  const handleMarkAllNotificationsAsRead = () => {
    setReadNotificationIds(notifications.map(n => n.id));
  };


  const renderView = () => {
    const commonProps = {
        tasks: filteredTasks,
        categories,
        tags,
        onSelectTask: handleSelectTask,
        onToggleComplete: handleToggleComplete,
    };
    switch (currentView) {
      case 'dashboard':
        return <DashboardView {...commonProps} />;
      case 'calendar':
        return <CalendarView {...commonProps} />;
      case 'list':
        return <ListView {...commonProps} setTasks={setTasks} onStatusChange={handleTaskStatusChange} onBulkStatusChange={handleBulkStatusChange} />;
      case 'reminders':
        return <RemindersView tasks={tasks} categories={categories} onSelectTask={handleSelectTask} onDeleteReminderRequest={handleDeleteReminderRequest}/>;
      case 'reports':
        return <ReportsView tasks={tasks} />;
      case 'settings':
        return <SettingsView categories={categories} setCategories={setCategories} tags={tags} setTags={setTags} notificationSettings={notificationSettings} setNotificationSettings={setNotificationSettings} />;
      default:
        return <DashboardView {...commonProps} />;
    }
  };

  return (
    <div className="min-h-screen bg-ice-blue dark:bg-[#0D1117] text-gray-800 dark:text-gray-200 font-sans p-4">
      {toast && (
          <NotificationToast
              key={toast.key}
              notification={toast.notification}
              task={toast.task}
              category={toast.category}
              isExiting={isToastExiting}
              onClose={() => setToast(null)}
          />
      )}
      <ConfirmationDialog state={confirmationState} setState={setConfirmationState} />
      <div className="flex gap-4 h-[calc(100vh-2rem)]">
        <Sidebar currentView={currentView} setCurrentView={setCurrentView} />
        <main className="flex-1 flex flex-col overflow-hidden">
          <Header 
            currentView={currentView} 
            tasks={tasks}
            tags={tags}
            onSelectTask={handleSelectTask}
            onAddTask={handleAddTask} 
            theme={theme}
            toggleTheme={toggleTheme}
            categories={categories}
            globalCategoryFilter={globalCategoryFilter}
            onCategoryChange={setGlobalCategoryFilter}
            notifications={notifications}
            unreadNotifications={unreadNotifications}
            onNotificationClick={handleNotificationClick}
            onSnoozeNotification={handleSnoozeNotification}
            onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
          />
          <div className="flex-1 overflow-x-hidden overflow-y-auto h-full">
            {renderView()}
          </div>
        </main>
      </div>
      <TaskSheet
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        onSaveNew={handleSaveNewTask}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTaskRequest}
        onDeleteActivity={handleDeleteActivityRequest}
        taskToEdit={selectedTask}
        categories={categories}
        tags={tags}
        tasks={tasks}
        onSelectTask={handleSelectTask}
        onViewTaskFromCalendar={handleViewTaskFromCalendar}
      />
      {viewingTaskOnTop && (
        <TaskSheet
          isOpen={true}
          onClose={() => setViewingTaskOnTop(null)}
          onSaveNew={() => {}}
          onUpdate={handleUpdateTask}
          onDelete={handleDeleteTaskRequest}
          onDeleteActivity={handleDeleteActivityRequest}
          taskToEdit={viewingTaskOnTop}
          categories={categories}
          tags={tags}
          tasks={tasks}
          onSelectTask={handleSelectTask}
          zIndex={50}
        />
      )}
    </div>
  );
}

export default App;