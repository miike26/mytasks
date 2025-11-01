import React, { useState, useEffect, useMemo, useRef } from 'react';
import type { Task, Category, Tag, Status, SubTask, Activity } from '../types';
import { 
    XIcon, TrashIcon, CheckCircleIcon, PlayCircleIcon, StopCircleIcon, 
    ChatBubbleLeftEllipsisIcon, PlusCircleIcon, ArrowPathIcon, PlusIcon, CalendarDaysIcon, PencilIcon,
    LinkIcon, ListBulletIcon, BellIcon, ClockIcon, ChevronLeftIcon, ChevronRightIcon
} from './icons';
import Calendar from './Calendar';
import TaskCard from './TaskCard';


interface TaskSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveNew: (task: Task) => void;
  onUpdate: (taskId: string, updates: Partial<Task>) => void;
  onDelete: (taskId: string) => void;
  onDeleteActivity: (taskId: string, activityId: string, type: Activity['type']) => void;
  taskToEdit?: Task | null;
  categories: Category[];
  tags: Tag[];
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onViewTaskFromCalendar?: (task: Task) => void;
  zIndex?: number;
}

interface ConfirmationDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
}

const statusConfig: Record<Status, { icon: React.ReactNode; color: string; text: string }> = {
    'Pendente': { icon: <StopCircleIcon className="w-5 h-5 mr-2"/>, color: 'border-gray-400 text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10', text: 'Pendente' },
    'Em andamento': { icon: <PlayCircleIcon className="w-5 h-5 mr-2"/>, color: 'border-yellow-500 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-100 dark:hover:bg-yellow-900/50', text: 'Em Andamento' },
    'Concluída': { icon: <CheckCircleIcon className="w-5 h-5 mr-2"/>, color: 'border-green-500 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/50', text: 'Concluída' },
};

interface ReminderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: { notifyAt: string; message: string }) => void;
    initialData?: Activity | null;
}

const ReminderModal: React.FC<ReminderModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
    const [date, setDate] = useState<Date>(new Date());
    const [time, setTime] = useState('09:00');
    const [message, setMessage] = useState('');
    const [calendarDisplayDate, setCalendarDisplayDate] = useState(new Date());
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if(isOpen) {
            const initialDate = initialData?.notifyAt ? new Date(initialData.notifyAt) : new Date();
            if(!initialData) { // Set tomorrow 9am for new reminders
                initialDate.setDate(initialDate.getDate() + 1);
                initialDate.setHours(9, 0, 0, 0);
            }
            setDate(initialDate);
            setCalendarDisplayDate(initialDate);
            setTime(initialDate.toTimeString().substring(0,5));
            setMessage(initialData?.note || '');
        }
    }, [isOpen, initialData]);
    
    const formattedDateTime = useMemo(() => {
      const [hours, minutes] = time.split(':').map(Number);
      const combinedDate = new Date(date);
      combinedDate.setHours(hours, minutes, 0, 0);
      return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeStyle: 'short' }).format(combinedDate);
    }, [date, time]);

    if (!isOpen) return null;

    const handleSave = () => {
        const [hours, minutes] = time.split(':').map(Number);
        const notifyAtDate = new Date(date);
        notifyAtDate.setHours(hours, minutes, 0, 0);
        onSave({ notifyAt: notifyAtDate.toISOString(), message });
    };
    
    const setPreset = (days: number, hours: number, minutes: number) => {
      const newDate = new Date();
      if (days > 0) newDate.setDate(newDate.getDate() + days);
      newDate.setHours(hours, minutes, 0, 0);
      setDate(newDate);
      setTime(newDate.toTimeString().substring(0, 5));
      setCalendarDisplayDate(newDate);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
            <div ref={modalRef} className="bg-white dark:bg-[#161B22] rounded-2xl p-6 shadow-2xl w-full max-w-4xl mx-4 flex gap-8">
                <div className="flex-1 flex flex-col">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Configurar Lembrete</h3>
                    
                    <div className="space-y-4">
                        <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Horário</label>
                            <div className="flex items-center gap-4 mt-2">
                                <div className="flex-1 flex items-center gap-2 bg-ice-blue dark:bg-[#0D1117] p-2 rounded-md">
                                    <CalendarDaysIcon className="w-5 h-5 text-gray-500" />
                                    <span className="font-medium text-gray-800 dark:text-gray-200">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(date)}</span>
                                </div>
                                <input type="time" value={time} onChange={e => setTime(e.target.value)}
                                    className="p-2 w-32 rounded-md border-gray-300 dark:border-gray-700 shadow-sm focus:border-primary-500 focus:ring-primary-500 bg-ice-blue dark:bg-[#0D1117] text-gray-900 dark:text-gray-200"
                                />
                            </div>
                        </div>

                         <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Opções Rápidas</label>
                            <div className="grid grid-cols-2 gap-2 mt-2">
                                <button onClick={() => setPreset(0, new Date().getHours() + 2, new Date().getMinutes())} className="text-sm p-2 bg-gray-100 dark:bg-gray-800 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">Daqui 2 horas</button>
                                <button onClick={() => setPreset(1, 9, 0)} className="text-sm p-2 bg-gray-100 dark:bg-gray-800 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">Amanhã, 9:00</button>
                                <button onClick={() => setPreset(2, 9, 0)} className="text-sm p-2 bg-gray-100 dark:bg-gray-800 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">Em 2 dias</button>
                                <button onClick={() => setPreset(7, 9, 0)} className="text-sm p-2 bg-gray-100 dark:bg-gray-800 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">Próxima semana</button>
                            </div>
                        </div>
                        
                        <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Mensagem</label>
                            <textarea value={message} onChange={e => setMessage(e.target.value)} rows={3}
                                placeholder="Lembrar de..."
                                className="mt-2 block w-full rounded-md border-gray-300 dark:border-gray-700 shadow-sm focus:border-primary-500 focus:ring-primary-500 bg-ice-blue dark:bg-[#0D1117] text-gray-900 dark:text-gray-200 p-2"
                            />
                        </div>
                    </div>
                    
                    <div className="mt-auto pt-6 text-center">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        O lembrete será enviado em:
                      </p>
                      <p className="font-semibold text-gray-800 dark:text-gray-200 text-lg">{formattedDateTime}</p>
                    </div>

                    <div className="mt-6 flex justify-end space-x-3">
                        <button onClick={onClose} className="px-5 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 font-semibold text-sm">Cancelar</button>
                        <button onClick={handleSave} className="px-5 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-semibold text-sm">Salvar Lembrete</button>
                    </div>
                </div>
                 <Calendar 
                    selectedDate={date} 
                    onSelectDate={setDate}
                    displayDate={calendarDisplayDate}
                    onDisplayDateChange={setCalendarDisplayDate}
                />
            </div>
        </div>
    );
};


const SimpleRichTextEditor: React.FC<{ value: string; onChange: (value: string) => void; placeholder: string }> = ({ value, onChange, placeholder }) => {
    const editorRef = useRef<HTMLDivElement>(null);

    // This useEffect prevents re-rendering the contentEditable div on every keystroke,
    // which fixes the backward typing and cursor jumping issue. It only updates the
    // content if the `value` prop changes from an external source (e.g., clearing the note).
    useEffect(() => {
        if (editorRef.current && value !== editorRef.current.innerHTML) {
            editorRef.current.innerHTML = value;
        }
    }, [value]);

    const handleFormat = (command: string, valueArg?: string) => {
        document.execCommand(command, false, valueArg);
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
        editorRef.current?.focus();
    };

    const handleLink = () => {
        const url = prompt("Enter the URL:");
        if (url) {
            handleFormat('createLink', url);
        }
    };

    const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
        onChange(e.currentTarget.innerHTML);
    };

    return (
        <div>
            <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-900/50 rounded-t-md border border-b-0 border-gray-300 dark:border-gray-700">
                <button type="button" onClick={() => handleFormat('bold')} className="font-bold w-8 h-8 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">B</button>
                <button type="button" onClick={() => handleFormat('italic')} className="italic w-8 h-8 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">I</button>
                <button type="button" onClick={handleLink} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-gray-700 dark:text-gray-300" aria-label="Add link"><LinkIcon className="w-5 h-5"/></button>
                <button type="button" onClick={() => handleFormat('insertUnorderedList')} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-gray-700 dark:text-gray-300" aria-label="Bulleted list"><ListBulletIcon className="w-5 h-5"/></button>
            </div>
            <div
                ref={editorRef}
                contentEditable
                onInput={handleInput}
                data-placeholder={placeholder}
                className="prose prose-sm dark:prose-invert max-w-none block w-full rounded-b-md border border-gray-300 dark:border-gray-700 shadow-sm focus:border-primary-500 focus:ring-primary-500 bg-white dark:bg-[#0D1117] text-gray-900 dark:text-gray-200 p-2 min-h-[120px] focus:outline-none empty:before:text-gray-400 empty:before:content-[attr(data-placeholder)]"
            />
        </div>
    );
};

const FilterButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
    <button
        onClick={onClick}
        className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
            active
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
        }`}
    >
        {children}
    </button>
);


const TaskSheet: React.FC<TaskSheetProps> = ({ isOpen, onClose, onSaveNew, onUpdate, onDelete, onDeleteActivity, taskToEdit, categories, tags, tasks, onSelectTask, onViewTaskFromCalendar, zIndex = 40 }) => {
  const [taskData, setTaskData] = useState<Task | null>(null);
  const [newSubTask, setNewSubTask] = useState('');
  const [newNote, setNewNote] = useState('');
  const isCreating = !taskToEdit;
  
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'notes' | 'changes' | 'reminders'>('all');
  
  // State for calendar when creating a new task
  const [calendarDisplayDate, setCalendarDisplayDate] = useState(new Date());

  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Activity | null>(null);
  
  useEffect(() => {
    if (isOpen) {
        if (taskToEdit) {
            setTaskData(taskToEdit);
            setDescriptionDraft(taskToEdit.description || '');
            setIsEditingDescription(false);
        } else {
            const now = new Date();
            const tomorrow = new Date();
            tomorrow.setDate(now.getDate() + 1);
            setTaskData({
              id: `task-${Date.now()}`,
              title: '',
              description: '',
              dateTime: now.toISOString(),
              dueDate: tomorrow.toISOString(),
              categoryId: categories[0]?.id || '',
              tagId: tags[1]?.id || '',
              status: 'Pendente',
              subTasks: [],
              activity: [],
            });
            setCalendarDisplayDate(tomorrow); // Set calendar to show tomorrow initially
        }
    } else {
        setTaskData(null);
        setActivityFilter('all');
        setIsReminderModalOpen(false);
        setEditingReminder(null);
    }
  }, [taskToEdit, isOpen, categories, tags]);


  const filteredActivity = useMemo(() => {
    if (!taskData) return [];
    switch(activityFilter) {
        case 'notes':
            return taskData.activity.filter(a => a.type === 'note');
        case 'reminders':
            return taskData.activity.filter(a => a.type === 'reminder');
        case 'changes':
            return taskData.activity.filter(a => a.type === 'status_change' || a.type === 'creation');
        default:
            return taskData.activity;
    }
  }, [activityFilter, taskData?.activity]);

  const tasksByDueDate = useMemo(() => {
    return tasks.reduce((acc, task) => {
        if (task.dueDate) {
            const date = new Date(task.dueDate).toDateString();
            if (!acc[date]) {
                acc[date] = [];
            }
            acc[date].push(task);
        }
        return acc;
    }, {} as Record<string, Task[]>);
  }, [tasks]);

  const selectedDayTasks = useMemo(() => {
    if (!taskData?.dueDate) return [];
    const selectedDateStr = new Date(taskData.dueDate).toDateString();
    return tasksByDueDate[selectedDateStr] || [];
  }, [taskData?.dueDate, tasksByDueDate]);


  if (!isOpen || !taskData) return null;

  const handleUpdate = (updates: Partial<Task>) => {
    if (isCreating) {
        setTaskData(prev => prev ? { ...prev, ...updates } : null);
    } else {
        onUpdate(taskData.id, updates);
    }
  };
  
  const handleDateSelect = (date: Date) => {
    const newDueDate = new Date(date);
    newDueDate.setHours(23, 59, 59);
    handleUpdate({ dueDate: newDueDate.toISOString() });
  };
  
  const handleCategoryChange = (newCatId: string) => {
    if (isCreating || newCatId === taskData.categoryId) {
        handleUpdate({ categoryId: newCatId });
        return;
    }
    const oldCategoryName = categories.find(c => c.id === taskData.categoryId)?.name || 'N/A';
    const newCategoryName = categories.find(c => c.id === newCatId)?.name || 'N/A';
    const activityEntry: Activity = {
        id: `act-${Date.now()}`, type: 'note', timestamp: new Date().toISOString(),
        note: `Categoria alterada de <strong>${oldCategoryName}</strong> para <strong>${newCategoryName}</strong>.`, user: 'Usuário'
    };
    handleUpdate({ categoryId: newCatId, activity: [...taskData.activity, activityEntry] });
  };
  
  const handleTagChange = (newTagId: string) => {
    if (isCreating || newTagId === taskData.tagId) {
        handleUpdate({ tagId: newTagId });
        return;
    }
    const oldTagName = tags.find(t => t.id === taskData.tagId)?.name || 'N/A';
    const newTagName = tags.find(t => t.id === newTagId)?.name || 'N/A';
    const activityEntry: Activity = {
        id: `act-${Date.now()}`, type: 'note', timestamp: new Date().toISOString(),
        note: `Prioridade alterada de <strong>${oldTagName}</strong> para <strong>${newTagName}</strong>.`, user: 'Usuário'
    };
    handleUpdate({ tagId: newTagId, activity: [...taskData.activity, activityEntry] });
  };

  const handleStatusChange = (newStatus: Status) => {
    if (newStatus === taskData.status) return;
    const activityEntry: Activity = {
      id: `act-${Date.now()}`, type: 'status_change', timestamp: new Date().toISOString(),
      from: taskData.status, to: newStatus, user: 'Usuário'
    };
    handleUpdate({ status: newStatus, activity: [...taskData.activity, activityEntry] });
  };
  
  const handleAddNote = () => {
    if (!newNote.replace(/<[^>]*>/g, '').trim()) return;
    const activityEntry: Activity = {
        id: `act-${Date.now()}`, type: 'note', timestamp: new Date().toISOString(),
        note: newNote, user: 'Usuário'
    };
    handleUpdate({ activity: [...taskData.activity, activityEntry] });
    setNewNote('');
  };
  
  const handleSubTaskToggle = (subTaskId: string) => {
    handleUpdate({
      subTasks: taskData.subTasks.map(st => st.id === subTaskId ? { ...st, completed: !st.completed } : st)
    });
  };
  
  const handleAddSubTask = () => {
    if(newSubTask.trim() === '') return;
    const subTask: SubTask = { id: `sub-${Date.now()}`, text: newSubTask.trim(), completed: false };
    handleUpdate({ subTasks: [...taskData.subTasks, subTask] });
    setNewSubTask('');
  };

  const handleDeleteSubTask = (subTaskId: string) => {
    handleUpdate({ subTasks: taskData.subTasks.filter(st => st.id !== subTaskId) });
  };
  
  const handleCreate = () => {
    if (!taskData.title.trim()) {
      alert('O título da tarefa é obrigatório.');
      return;
    }
    onSaveNew(taskData);
  }

  const handleDescriptionSave = () => {
    handleUpdate({ description: descriptionDraft });
    setIsEditingDescription(false);
  }
  
  const handleSaveReminder = ({ notifyAt, message }: { notifyAt: string; message: string }) => {
    if (isCreating) {
        const newReminderActivity: Activity = {
            id: `act-rem-${Date.now()}`,
            type: 'reminder',
            timestamp: new Date().toISOString(),
            notifyAt,
            note: message,
            user: 'Usuário'
        };
        setTaskData(prev => prev ? { ...prev, activity: [...prev.activity, newReminderActivity] } : null);
    } else {
        let newActivityLog: Activity[];
        if (editingReminder) { // Editing existing
            newActivityLog = taskData.activity.map(act => 
                act.id === editingReminder.id 
                    ? { ...act, notifyAt, note: message, timestamp: new Date().toISOString() } 
                    : act
            );
        } else { // Adding new
            const newReminderActivity: Activity = {
                id: `act-rem-${Date.now()}`,
                type: 'reminder',
                timestamp: new Date().toISOString(),
                notifyAt,
                note: message,
                user: 'Usuário'
            };
            newActivityLog = [...taskData.activity, newReminderActivity];
        }
        handleUpdate({ activity: newActivityLog });
    }
    setIsReminderModalOpen(false);
    setEditingReminder(null);
  };


  const renderActivity = (act: Activity) => {
    const time = new Date(act.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const Icon = act.type === 'note' ? ChatBubbleLeftEllipsisIcon 
               : act.type === 'status_change' ? ArrowPathIcon 
               : act.type === 'reminder' ? BellIcon
               : PlusCircleIcon;

    return (
        <li key={act.id} className="group flex items-start space-x-3 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="bg-gray-200 dark:bg-gray-700 rounded-full p-1.5 mt-1">
                <Icon className="w-4 h-4 text-gray-600 dark:text-gray-300"/>
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-700 dark:text-gray-300 break-words">
                    <span className="font-semibold">{act.user}</span>{' '}
                    {act.type === 'creation' && 'criou esta tarefa.'}
                    {act.type === 'note' && `adicionou uma nota:`}
                    {act.type === 'reminder' && `agendou um lembrete para:`}
                    {act.type === 'status_change' && <>alterou o status de <strong>{act.from}</strong> para <strong>{act.to}</strong>.</>}
                </p>
                {act.type === 'note' && act.note && (
                     <div
                        className="mt-1 p-2 border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-gray-900/50 text-sm note-content break-words"
                        dangerouslySetInnerHTML={{ __html: act.note }}
                     />
                )}
                {act.type === 'reminder' && act.notifyAt && (
                    <div className="mt-1 p-2 border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-gray-900/50 text-sm">
                        <p className="font-semibold">{new Date(act.notifyAt).toLocaleString('pt-BR', {dateStyle: 'full', timeStyle: 'short'})}</p>
                        {act.note && <p className="mt-1 italic">"{act.note}"</p>}
                    </div>
                )}
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{time}</p>
            </div>
            {(act.type === 'note' || act.type === 'reminder') && (
                <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {act.type === 'reminder' &&
                        <button onClick={() => { setEditingReminder(act); setIsReminderModalOpen(true); }} className="text-gray-400 hover:text-primary-500">
                            <PencilIcon className="w-4 h-4" />
                        </button>
                    }
                    <button onClick={() => onDeleteActivity(taskData.id, act.id, act.type)} className="text-gray-400 hover:text-red-500">
                        <TrashIcon className="w-4 h-4" />
                    </button>
                </div>
            )}
        </li>
    );
  };
  
    const InteractiveCalendar = () => {
        const currentDate = calendarDisplayDate;
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        const startDate = new Date(startOfMonth);
        startDate.setDate(startDate.getDate() - startDate.getDay());
        const endDate = new Date(endOfMonth);
        endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));

        const days = [];
        let day = new Date(startDate);
        while (day <= endDate) {
            days.push(new Date(day));
            day.setDate(day.getDate() + 1);
        }
        
        const weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

        return (
            <div className="bg-white dark:bg-[#21262D] rounded-lg shadow-sm flex flex-col lg:flex-row h-full overflow-hidden">
                <div className="flex-1 p-4 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <button onClick={() => setCalendarDisplayDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} type="button" className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                            <ChevronLeftIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                        <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100 capitalize">
                            {currentDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}
                        </h3>
                        <button onClick={() => setCalendarDisplayDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} type="button" className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                            <ChevronRightIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                        </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 dark:text-gray-400 font-medium">
                        {weekDays.map((wd, i) => <div key={i}>{wd}</div>)}
                    </div>
                    <div className="grid grid-cols-7 grid-rows-6 gap-1 mt-2 flex-1">
                        {days.map((d, i) => {
                            const isCurrentMonth = d.getMonth() === currentDate.getMonth();
                            const isToday = d.toDateString() === new Date().toDateString();
                            const isSelected = taskData.dueDate && d.toDateString() === new Date(taskData.dueDate).toDateString();
                            const dayTasks = tasksByDueDate[d.toDateString()] || [];

                            const dayClasses = `
                                flex flex-col items-center justify-start p-1 rounded-lg cursor-pointer transition-colors
                                ${isCurrentMonth ? 'text-gray-800 dark:text-gray-200' : 'text-gray-400 dark:text-gray-600 bg-gray-50 dark:bg-black/20'}
                                ${!isSelected && 'hover:bg-gray-100 dark:hover:bg-white/10'}
                                ${isSelected && 'bg-primary-600 text-white font-bold'}
                            `;

                            return (
                                <div key={i} onClick={() => handleDateSelect(d)} className={dayClasses}>
                                    <span className={`w-7 h-7 flex items-center justify-center rounded-full text-sm ${isToday && !isSelected ? 'border border-gray-400 dark:border-gray-500' : ''} ${isSelected ? 'bg-primary-600' : ''}`}>
                                        {d.getDate()}
                                    </span>
                                    <div className="flex justify-center items-center mt-1 space-x-1 h-2">
                                        {dayTasks.length > 0 && dayTasks.slice(0, 4).map(t => {
                                           const tag = tags.find(tg => tg.id === t.tagId)
                                           const colorClass = tag ? `bg-${tag.color.split('-')[1]}-500` : 'bg-gray-400'
                                           return <div key={t.id} className={`w-1.5 h-1.5 rounded-full ${colorClass}`}></div>
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="w-full lg:w-80 p-4 border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-gray-800 overflow-y-auto">
                    <h4 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
                        Tarefas para {taskData.dueDate ? new Date(taskData.dueDate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long'}) : 'N/A'}
                    </h4>
                    <div className="mt-4 space-y-3">
                        {selectedDayTasks.length > 0 ? (
                            selectedDayTasks.map(task => (
                                <TaskCard 
                                    key={task.id}
                                    task={task}
                                    category={categories.find(c => c.id === task.categoryId)}
                                    tag={tags.find(t => t.id === task.tagId)}
                                    onSelect={onViewTaskFromCalendar || onSelectTask}
                                    variant="compact"
                                />
                            ))
                        ) : (
                            <p className="text-center text-xs text-gray-500 dark:text-gray-400 py-8">Nenhuma tarefa para este dia.</p>
                        )}
                    </div>
                </div>
            </div>
        )
    };


  const { title, description, dateTime, categoryId, tagId, status, subTasks, dueDate } = taskData;


  return (
    <div className={`fixed inset-0 bg-black bg-opacity-50 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'} flex items-center justify-center p-4`} style={{ zIndex }} onClick={onClose}>
        <div 
          className={
            `relative w-full max-w-screen-xl bg-ice-blue dark:bg-[#161B22] rounded-2xl shadow-2xl flex flex-col h-auto max-h-[95vh] transition-all duration-300 ease-in-out overflow-hidden ${isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`
          }
          onClick={e => e.stopPropagation()}
        >
            {!isCreating && <ReminderModal isOpen={isReminderModalOpen} onClose={() => { setIsReminderModalOpen(false); setEditingReminder(null); }} onSave={handleSaveReminder} initialData={editingReminder} />}
            {/* Header */}
            <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800 flex-shrink-0">
              <div className="flex-1 flex items-center gap-4">
                  <input 
                      type="text"
                      value={title}
                      onChange={e => setTaskData(t => t ? {...t, title: e.target.value} : null)}
                      onBlur={e => !isCreating && handleUpdate({ title: e.target.value })}
                      placeholder="Título da Tarefa"
                      className="text-2xl font-bold bg-transparent focus:outline-none w-full text-gray-900 dark:text-white"
                      aria-label="Título da Tarefa"
                  />
                  {!isCreating && 
                    <button onClick={() => setIsReminderModalOpen(true)} className="flex-shrink-0 flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 whitespace-nowrap" aria-label="Configurar Lembrete">
                        <BellIcon className="w-5 h-5" />
                        Configurar Lembrete
                    </button>
                  }
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 ml-4" aria-label="Fechar">
                    <XIcon className="w-6 h-6" />
                </button>
            </header>
            
            {/* Content */}
            <div className={`flex-1 p-6 grid grid-cols-1 ${isCreating ? 'lg:grid-cols-5' : 'lg:grid-cols-7'} gap-6 min-h-0`}>
                <div className={isCreating ? "lg:col-span-2 space-y-6 overflow-y-auto pr-2" : "lg:col-span-4 space-y-6 overflow-y-auto pr-2"}>
                    {/* Status Section - Edit only */}
                    {!isCreating &&
                      <section aria-labelledby="status-heading">
                          <h2 id="status-heading" className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-3">Status</h2>
                          <div className="flex space-x-2">
                              {Object.entries(statusConfig).map(([key, config]) => (
                                  <button key={key} onClick={() => handleStatusChange(key as Status)}
                                      className={`flex items-center justify-center p-2 rounded-lg border text-sm font-semibold transition-all duration-300 ease-in-out w-full
                                      ${status === key ? `shadow-lg ${config.color.replace('hover:','')}` : `bg-opacity-0 ${config.color}`}`}
                                  >
                                      {config.icon} {config.text}
                                  </button>
                              ))}
                          </div>
                      </section>
                    }
                    
                    {/* Details Section */}
                    <section className="bg-white dark:bg-[#21262D] p-4 rounded-lg space-y-4 shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Categoria</label>
                                <div className="flex flex-wrap gap-2">
                                    {categories.map(cat => (
                                        <button key={cat.id} onClick={() => handleCategoryChange(cat.id)}
                                            className={`px-3 py-1 text-sm font-medium rounded-full border transition-colors ${categoryId === cat.id ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-[#161B22] border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-white/10'}`}
                                        >{cat.name}</button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prioridade</label>
                                <div className="flex flex-wrap gap-2">
                                    {tags.map(tag => (
                                        <button key={tag.id} onClick={() => handleTagChange(tag.id)}
                                            className={`px-3 py-1 text-sm rounded-full border transition-colors ${tagId === tag.id ? `${tag.bgColor} ${tag.color} border-transparent shadow` : 'bg-white dark:bg-[#161B22] border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300'}`}
                                        >{tag.name}</button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>
                    
                     {isCreating && (
                        <section className="bg-white dark:bg-[#21262D] p-4 rounded-lg shadow-sm">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Prazo Final</label>
                            <div className="relative mt-1">
                                <div
                                    className="relative w-full text-left cursor-default rounded-md border border-gray-300 dark:border-gray-700 shadow-sm bg-white dark:bg-[#0D1117] text-gray-900 dark:text-gray-200 pl-3 pr-10 py-2 text-sm"
                                >
                                    <span>
                                        {dueDate ? new Date(dueDate).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric'}) : 'Selecione uma data'}
                                    </span>
                                    <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                                        <CalendarDaysIcon className="h-5 w-5 text-gray-400" />
                                    </span>
                                </div>
                           </div>
                        </section>
                    )}
                        
                    <section className="bg-white dark:bg-[#21262D] p-4 rounded-lg shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Descrição</label>
                            {!isEditingDescription && !isCreating && (
                                <button onClick={() => setIsEditingDescription(true)} className="text-gray-500 hover:text-primary-600">
                                    <PencilIcon className="w-4 h-4"/>
                                </button>
                            )}
                        </div>
                        <textarea id="description" 
                           value={isCreating ? (taskData.description || '') : isEditingDescription ? descriptionDraft : (description || '')} 
                           readOnly={!isEditingDescription && !isCreating}
                           onChange={e => isCreating ? setTaskData(t => t ? {...t, description: e.target.value} : null) : setDescriptionDraft(e.target.value)}
                           rows={6} 
                           className={`block w-full rounded-md border-gray-300 dark:border-gray-700 shadow-sm focus:border-primary-500 focus:ring-primary-500 bg-white dark:bg-[#0D1117] text-gray-900 dark:text-gray-200 text-sm ${!isEditingDescription && !isCreating ? 'cursor-default' : ''}`}
                        />
                        {isEditingDescription && !isCreating && (
                            <div className="flex justify-end gap-2 mt-2">
                                <button onClick={() => { setIsEditingDescription(false); setDescriptionDraft(description || ''); }} className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded-md">Cancelar</button>
                                <button onClick={handleDescriptionSave} className="px-3 py-1 text-sm bg-primary-600 text-white rounded-md">Salvar</button>
                            </div>
                        )}
                    </section>
                        
                    <section className="bg-white dark:bg-[#21262D] p-4 rounded-lg shadow-sm flex flex-col">
                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sub-tarefas</h4>
                        <div className="space-y-2 overflow-y-auto pr-2 max-h-64">
                            {subTasks.map(st => (
                                <div key={st.id} className="flex items-center bg-gray-100 dark:bg-[#0D1117] p-2 rounded-md group">
                                    <input type="checkbox" id={`subtask-${st.id}`} checked={st.completed} onChange={() => handleSubTaskToggle(st.id)} className="appearance-none h-5 w-5 rounded-md border-2 border-gray-300 dark:border-gray-600 checked:bg-primary-600 checked:border-transparent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-900"/>
                                    <label htmlFor={`subtask-${st.id}`} className={`ml-3 flex-1 text-sm cursor-pointer ${st.completed ? 'line-through text-gray-500' : 'text-gray-800 dark:text-gray-200'}`}>{st.text}</label>
                                    <button onClick={() => handleDeleteSubTask(st.id)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Deletar sub-tarefa"><TrashIcon className="w-4 h-4"/></button>
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-2 mt-auto pt-2">
                            <input type="text" value={newSubTask} onChange={e => setNewSubTask(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddSubTask()} placeholder="Adicionar sub-tarefa..." className="flex-grow block w-full rounded-md border-gray-300 dark:border-gray-700 shadow-sm focus:border-primary-500 focus:ring-primary-500 bg-white dark:bg-[#0D1117] text-gray-900 dark:text-gray-200 text-sm"/>
                            <button onClick={handleAddSubTask} className="bg-primary-600 text-white p-2 rounded-md hover:bg-primary-700 disabled:opacity-50" disabled={!newSubTask.trim()} aria-label="Adicionar sub-tarefa"><PlusIcon className="w-5 h-5"/></button>
                        </div>
                    </section>
                     {!isCreating && (
                        <section className="bg-white dark:bg-[#21262D] p-4 rounded-lg shadow-sm">
                            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Adicionar Anotação</h4>
                            <SimpleRichTextEditor
                                value={newNote}
                                onChange={setNewNote}
                                placeholder="Adicionar uma anotação..."
                            />
                            <div className="mt-2 flex justify-end">
                                <button onClick={handleAddNote} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 text-sm font-medium" disabled={!newNote.replace(/<[^>]*>/g, '').trim()}>Adicionar</button>
                            </div>
                        </section>
                    )}
                </div>

                {isCreating ? (
                   <div className="lg:col-span-3 h-full">
                       <InteractiveCalendar />
                   </div>
                ) : (
                    <section className="lg:col-span-3 bg-white dark:bg-[#21262D] rounded-lg shadow-sm flex flex-col overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                             <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Atividade</h4>
                             <div className="flex items-center gap-2">
                                <FilterButton active={activityFilter === 'all'} onClick={() => setActivityFilter('all')}>Todas</FilterButton>
                                <FilterButton active={activityFilter === 'notes'} onClick={() => setActivityFilter('notes')}>Anotações</FilterButton>
                                <FilterButton active={activityFilter === 'reminders'} onClick={() => setActivityFilter('reminders')}>Lembretes</FilterButton>
                                <FilterButton active={activityFilter === 'changes'} onClick={() => setActivityFilter('changes')}>Alterações</FilterButton>
                             </div>
                        </div>
                         <div className="flex-1 overflow-y-auto p-4">
                            <ul className="space-y-4">
                               {filteredActivity.slice().reverse().map(renderActivity)}
                            </ul>
                         </div>
                    </section>
                )}
            </div>

            {/* Footer */}
            <footer className="relative p-4 bg-white dark:bg-[#21262D] border-t border-gray-200 dark:border-gray-700 flex justify-between items-center flex-shrink-0">
                {!isCreating ? (
                    <button onClick={() => onDelete(taskData.id)} className="flex items-center text-red-600 hover:text-red-800 font-semibold disabled:opacity-50" disabled={isCreating}>
                        <TrashIcon className="w-5 h-5 mr-2"/> Deletar Tarefa
                    </button>
                ) : <div></div>}
                
                {!isCreating && (
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-xs text-gray-500 dark:text-gray-400">
                        Criado em: {new Date(dateTime).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às')}
                    </div>
                )}
                
                <div className="flex space-x-3 ml-auto">
                    <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 font-medium">Cancelar</button>
                     {isCreating && (
                        <button type="button" onClick={handleCreate} className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 font-semibold">Criar Tarefa</button>
                    )}
                </div>
            </footer>
        </div>
    </div>
  );
};

export default TaskSheet;