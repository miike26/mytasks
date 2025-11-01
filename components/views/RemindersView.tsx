import React, { useMemo } from 'react';
import type { Task, Category, Activity } from '../../types';
import { BellIcon, CalendarIcon, TrashIcon } from '../icons';

interface RemindersViewProps {
  tasks: Task[];
  categories: Category[];
  onSelectTask: (task: Task) => void;
  onDeleteReminderRequest: (taskId: string, reminderId: string) => void;
}

const ReminderCard: React.FC<{
    reminder: Activity & { task: Task; category?: Category };
    onSelectTask: (task: Task) => void;
    onDelete: () => void;
    isInactive: boolean;
}> = ({ reminder, onSelectTask, onDelete, isInactive }) => {
    const { task, category } = reminder;
    const CategoryIcon = category?.icon || BellIcon;
    const reminderDate = new Date(reminder.notifyAt!);

    return (
        <li className={`bg-white dark:bg-[#161B22] p-4 rounded-xl shadow-md border border-gray-200 dark:border-gray-800 flex items-start gap-4 group transition-opacity ${isInactive ? 'opacity-60' : ''}`}>
            <div className={`mt-1 flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center bg-primary-100 dark:bg-primary-900/50`}>
                <div className="text-center">
                    <div className="text-primary-700 dark:text-primary-300 font-bold text-lg leading-none">{reminderDate.getDate()}</div>
                    <div className="text-primary-600 dark:text-primary-400 text-xs font-semibold uppercase">{reminderDate.toLocaleString('pt-BR', {month: 'short'}).replace('.','')}</div>
                </div>
            </div>
            <div className="flex-grow">
                <p className="font-semibold text-gray-800 dark:text-white cursor-pointer hover:underline" onClick={() => onSelectTask(task)}>
                    {task.title}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    {reminder.note || `Lembrete agendado`}
                </p>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 flex items-center gap-4">
                    <span className="flex items-center gap-1.5">
                        <CalendarIcon className="w-3.5 h-3.5"/>
                        {reminderDate.toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})}
                    </span>
                    {category && (
                        <span className="flex items-center gap-1.5">
                            <CategoryIcon className="w-3.5 h-3.5"/>
                            {category.name}
                        </span>
                    )}
                </div>
            </div>
            <button 
                onClick={onDelete}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-500 p-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/50"
                aria-label="Deletar lembrete"
            >
                <TrashIcon className="w-5 h-5"/>
            </button>
        </li>
    );
};


const RemindersView: React.FC<RemindersViewProps> = ({ tasks, categories, onSelectTask, onDeleteReminderRequest }) => {
    
    const { activeReminders, inactiveReminders } = useMemo(() => {
        const now = new Date();
        const all = tasks.flatMap(task => 
            task.activity
                .filter((act): act is Activity & { type: 'reminder', notifyAt: string } => act.type === 'reminder' && !!act.notifyAt)
                .map(reminderActivity => ({ 
                    ...reminderActivity,
                    task, 
                    category: categories.find(c => c.id === task.categoryId) 
                }))
        ).sort((a, b) => new Date(a.notifyAt).getTime() - new Date(b.notifyAt).getTime());

        const active = all.filter(r => new Date(r.notifyAt) >= now && r.task.status !== 'Concluída');
        const inactive = all.filter(r => new Date(r.notifyAt) < now || r.task.status === 'Concluída').reverse();

        return { activeReminders: active, inactiveReminders: inactive };

    }, [tasks, categories]);

    return (
        <div className="p-6 m-4 max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Meus Lembretes</h2>
            
            <div className="space-y-8">
                 <section>
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 border-b pb-2 border-gray-200 dark:border-gray-800">Lembretes Ativos</h3>
                    {activeReminders.length > 0 ? (
                        <ul className="space-y-4">
                            {activeReminders.map(reminder => (
                                <ReminderCard 
                                    key={reminder.id}
                                    reminder={reminder}
                                    onSelectTask={onSelectTask}
                                    onDelete={() => onDeleteReminderRequest(reminder.task.id, reminder.id)}
                                    isInactive={false}
                                />
                            ))}
                        </ul>
                    ) : (
                         <div className="text-center py-10">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Nenhum lembrete ativo.
                            </p>
                        </div>
                    )}
                </section>
                
                 <section>
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 border-b pb-2 border-gray-200 dark:border-gray-800">Vencidos e Concluídos</h3>
                    {inactiveReminders.length > 0 ? (
                        <ul className="space-y-4">
                             {inactiveReminders.map(reminder => (
                                <ReminderCard 
                                    key={reminder.id}
                                    reminder={reminder}
                                    onSelectTask={onSelectTask}
                                    onDelete={() => onDeleteReminderRequest(reminder.task.id, reminder.id)}
                                    isInactive={true}
                                />
                            ))}
                        </ul>
                    ) : (
                         <div className="text-center py-10">
                             <p className="text-sm text-gray-500 dark:text-gray-400">
                                Nenhum lembrete nesta seção.
                            </p>
                        </div>
                    )}
                </section>
                
                 {activeReminders.length === 0 && inactiveReminders.length === 0 && (
                     <div className="text-center py-16">
                        <BellIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-700"/>
                        <h3 className="mt-4 text-lg font-semibold text-gray-800 dark:text-gray-200">Nenhum lembrete definido</h3>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Você pode adicionar lembretes personalizados dentro de cada tarefa.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RemindersView;