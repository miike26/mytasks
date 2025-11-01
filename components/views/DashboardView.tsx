import React, { useMemo } from 'react';
import type { Task, Category, Tag } from '../../types';
import TaskCard from '../TaskCard';
import { CheckCircleIcon, PlayCircleIcon, StopCircleIcon } from '../icons';

const taskSortFunction = (a: Task, b: Task) => {
    const now = new Date();
    const aIsOverdue = a.dueDate && new Date(a.dueDate) < now && a.status !== 'Concluída';
    const bIsOverdue = b.dueDate && new Date(b.dueDate) < now && b.status !== 'Concluída';

    if (aIsOverdue && !bIsOverdue) return -1;
    if (!aIsOverdue && bIsOverdue) return 1;

    const aDueDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const bDueDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;

    return aDueDate - bDueDate;
};

const PerformanceChart: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
    const chartData = useMemo(() => {
        const createdTotal = tasks.length;
        const completedTotal = tasks.filter(task => task.status === 'Concluída').length;
        return { created: createdTotal, completed: completedTotal };
    }, [tasks]);

    const completionRate = chartData.created > 0 ? (chartData.completed / chartData.created) * 100 : 0;

    return (
        <div className="h-full flex flex-col">
            <h4 className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-2">Desempenho</h4>
             <div className="flex-grow flex flex-col justify-center gap-3 pt-2">
                <div>
                    <div className="flex justify-between items-center text-xs mb-1">
                        <span className="font-medium text-gray-500 dark:text-gray-400">Criadas</span>
                        <span className="font-bold text-primary-600 dark:text-primary-400">{chartData.created}</span>
                    </div>
                    <div className="w-full bg-primary-100 dark:bg-primary-900/50 rounded-full h-2.5">
                        <div className="bg-primary-500 h-2.5 rounded-full" style={{ width: '100%' }}></div>
                    </div>
                </div>
                <div>
                   <div className="flex justify-between items-center text-xs mb-1">
                    <span className="font-medium text-gray-500 dark:text-gray-400">Concluídas</span>
                    <span className="font-bold text-green-600 dark:text-green-400">{chartData.completed}</span>
                  </div>
                  <div className="w-full bg-green-100 dark:bg-green-900/50 rounded-full h-2.5">
                    <div className="bg-green-500 h-2.5 rounded-full" style={{ width: `${completionRate}%` }}></div>
                  </div>
                </div>
            </div>
        </div>
    );
};

const KanbanColumn: React.FC<{
    title: string;
    tasks: Task[];
    categories: Category[];
    tags: Tag[];
    isOverdueColumn?: boolean;
    onSelectTask: (task: Task) => void;
}> = ({ title, tasks, categories, tags, onSelectTask, isOverdueColumn = false }) => {
    
    const getCategory = (id: string) => categories.find(c => c.id === id);
    const getTag = (id: string) => tags.find(t => t.id === id);

    return (
        <div className="rounded-xl flex flex-col border border-gray-200 dark:border-gray-800">
            <h3 className="font-semibold text-lg p-4 text-gray-800 dark:text-gray-200">{title} <span className="text-sm font-normal text-gray-500">({tasks.length})</span></h3>
            <div className="flex-grow overflow-y-auto p-4 pt-0 space-y-3 h-[400px]">
                 {tasks.length > 0 ? (
                    tasks.map(task => (
                        <TaskCard 
                            key={task.id} 
                            task={task}
                            variant="compact"
                            category={getCategory(task.categoryId)}
                            tag={getTag(task.tagId)}
                            onSelect={onSelectTask}
                            isOverdue={isOverdueColumn || (task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'Concluída')}
                        />
                    ))
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <p className="text-gray-500 dark:text-gray-400 text-sm">Nenhuma tarefa.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const StatCard: React.FC<{ label: string; value: number; icon: React.FC<{className?: string}>; color: string; }> = ({ label, value, icon: Icon, color }) => (
    <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col justify-center items-center text-center">
        <p className="text-4xl font-bold text-gray-800 dark:text-gray-100">{value}</p>
        <div className={`flex items-center ${color} mt-1`}>
            <Icon className="w-4 h-4 mr-1.5" />
            <span className="text-sm font-medium">{label}</span>
        </div>
    </div>
);


interface DashboardViewProps {
  tasks: Task[];
  categories: Category[];
  tags: Tag[];
  onSelectTask: (task: Task) => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ tasks, categories, tags, onSelectTask }) => {
  const { pendingTasks, inProgressTasks, completedTasks, overdueTasks } = useMemo(() => {
    const now = new Date();
    return {
      pendingTasks: tasks.filter(t => t.status === 'Pendente' && (!t.dueDate || new Date(t.dueDate) >= now)).sort(taskSortFunction),
      inProgressTasks: tasks.filter(t => t.status === 'Em andamento').sort(taskSortFunction),
      completedTasks: tasks.filter(t => t.status === 'Concluída').sort(taskSortFunction),
      overdueTasks: tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'Concluída').sort(taskSortFunction),
    };
  }, [tasks]);

  const stats = useMemo(() => ({
    pending: tasks.filter(t => t.status === 'Pendente' && (!t.dueDate || new Date(t.dueDate) >= new Date())).length,
    inProgress: inProgressTasks.length,
    completed: completedTasks.length,
    overdue: overdueTasks.length,
  }), [tasks, inProgressTasks, completedTasks, overdueTasks]);

  const statsData = [
    { label: 'Pendente', value: stats.pending, icon: StopCircleIcon, color: 'text-blue-500 dark:text-blue-400' },
    { label: 'Em Andamento', value: stats.inProgress, icon: PlayCircleIcon, color: 'text-yellow-500 dark:text-yellow-400' },
    { label: 'Concluída', value: stats.completed, icon: CheckCircleIcon, color: 'text-green-500 dark:text-green-400' },
    { label: 'Atrasada', value: stats.overdue, icon: StopCircleIcon, color: 'text-red-500 dark:text-red-400' },
  ];

  return (
    <div className="p-4 space-y-4">
        <p className="text-gray-600 dark:text-gray-400">Aqui está um resumo de suas atividades.</p>
        
        <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl shadow-lg">
            <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
                     {statsData.map(stat => <StatCard key={stat.label} {...stat} />)}
                </div>
                <div className="lg:col-span-2">
                    <PerformanceChart tasks={tasks} />
                </div>
            </section>
        </div>

        <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl shadow-lg">
            <section>
                 <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">Visão Geral das Tarefas</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    <KanbanColumn title="Atrasadas" tasks={overdueTasks} categories={categories} tags={tags} onSelectTask={onSelectTask} isOverdueColumn={true} />
                    <KanbanColumn title="Pendente" tasks={pendingTasks} categories={categories} tags={tags} onSelectTask={onSelectTask} />
                    <KanbanColumn title="Em Andamento" tasks={inProgressTasks} categories={categories} tags={tags} onSelectTask={onSelectTask} />
                    <KanbanColumn title="Concluídas" tasks={completedTasks} categories={categories} tags={tags} onSelectTask={onSelectTask} />
                 </div>
            </section>
        </div>
    </div>
  );
};

export default DashboardView;