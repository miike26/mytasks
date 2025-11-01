import React from 'react';
import type { Task, Category, Tag, Status } from '../types';
import { BriefcaseIcon, CalendarDaysIcon } from './icons';
import { STATUS_COLORS } from '../constants';

interface TaskCardProps {
  task: Task;
  category?: Category;
  tag?: Tag;
  onSelect: (task: Task) => void;
  isDraggable?: boolean;
  variant?: 'full' | 'compact';
  isOverdue?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>, taskId: string) => void;
  onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop?: (e: React.DragEvent<HTMLDivElement>, status?: string, targetTaskId?: string) => void;
}

const priorityColors: Record<string, string> = {
    'tag-1': 'bg-red-500',
    'tag-2': 'bg-yellow-500',
    'tag-3': 'bg-green-500',
};

const ProgressBar: React.FC<{ subTasks: Task['subTasks'], statusColor: string }> = ({ subTasks, statusColor }) => {
    if (subTasks.length === 0) return null;
    const completed = subTasks.filter(st => st.completed).length;
    const progress = (completed / subTasks.length) * 100;
    
    return (
        <div className="mt-2">
            <div className="flex justify-between items-center mb-1 text-gray-600 dark:text-gray-400">
                <span className="text-xs font-medium">Progresso</span>
                <span className="text-xs font-semibold">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                <div className={`${statusColor} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${progress}%` }}></div>
            </div>
        </div>
    );
};

const DueDateDisplay: React.FC<{ dueDate: string, compact?: boolean }> = ({ dueDate, compact = false }) => {
    const date = new Date(dueDate);
    if (compact) {
        return (
            <div className="flex items-baseline gap-1 text-right flex-shrink-0">
                <div className="font-bold leading-none text-base text-gray-700 dark:text-gray-200">
                    {date.getDate()}
                </div>
                <div className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase">
                    {date.toLocaleString('pt-BR', { month: 'short' }).replace('.', '')}
                </div>
            </div>
        );
    }
    return (
        <div className="text-right flex-shrink-0">
            <div className={`font-bold leading-none text-3xl text-gray-800 dark:text-white`}>
                {date.getDate()}
            </div>
            <div className={`text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase`}>
                {date.toLocaleString('pt-BR', { month: 'short' }).replace('.', '')}'{date.getFullYear().toString().slice(-2)}
            </div>
        </div>
    );
};


const TaskCard: React.FC<TaskCardProps> = ({ 
  task, 
  category, 
  tag,
  onSelect,
  isDraggable = false,
  variant = 'full',
  isOverdue = false,
  onDragStart,
  onDragOver,
  onDrop
}) => {
  const { title, description, id, dueDate, status, subTasks } = task;

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (onDragStart) onDragStart(e, id);
    e.dataTransfer.setData('taskId', id);
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (onDragOver) onDragOver(e);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (onDrop) onDrop(e, undefined, id);
  };
  
  const statusColor = STATUS_COLORS[status];
  const CategoryIcon = category ? category.icon : BriefcaseIcon;
  const overdueClasses = isOverdue ? 'bg-red-50/50 dark:bg-red-950/30 animate-pulse-glow' : 'bg-white dark:bg-[#21262D]';

  if (variant === 'compact') {
      return (
        <div
            onClick={() => onSelect(task)}
            className={`relative rounded-2xl shadow-sm hover:shadow-xl hover:scale-[1.02] transform-gpu transition-all duration-300 ease-in-out p-3 pl-5 cursor-pointer flex flex-col justify-between ${overdueClasses}`}
        >
            <div className={`absolute left-0 top-0 h-full w-2 ${statusColor} rounded-l-2xl`}></div>
            <div>
                <p className="font-semibold text-gray-800 dark:text-white text-sm line-clamp-2">{title}</p>
            </div>
            <div className="flex justify-between items-center mt-2">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <CategoryIcon className="w-3.5 h-3.5" />
                    <span>{category?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                    {dueDate && <DueDateDisplay dueDate={dueDate} compact />}
                    {tag && <div title={`Prioridade: ${tag.name}`} className={`w-3 h-3 rounded-full ${priorityColors[tag.id]}`}></div>}
                </div>
            </div>
        </div>
    );
  }

  return (
    <div
      draggable={isDraggable}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={() => onSelect(task)}
      className={`relative rounded-2xl shadow-md hover:shadow-xl hover:scale-[1.01] transform-gpu transition-all duration-200 ease-in-out overflow-hidden flex flex-col
      ${isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} ${overdueClasses}`}
    >
        <div className={`absolute left-0 top-0 h-full w-3 ${statusColor}`}></div>

        <div className="p-4 pl-6 flex flex-col flex-grow">
            <div className="flex justify-between items-start mb-2">
                <div className="flex-1 pr-4">
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-1">
                        {category && <> 
                            <CategoryIcon className="w-4 h-4 mr-2" /> 
                            <span>{category.name}</span> 
                        </>}
                    </div>
                    <h3 className="font-bold text-lg text-gray-900 dark:text-white line-clamp-2">{title}</h3>
                     {description && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-1">{description}</p>}
                </div>
                {dueDate && <DueDateDisplay dueDate={dueDate} />}
            </div>
            
            <div className="mt-auto pt-2 flex justify-between items-end">
                <div className="flex-1">
                    <ProgressBar subTasks={subTasks} statusColor={statusColor} />
                </div>
                {tag && (
                    <div className={`ml-4 text-xs font-semibold px-2.5 py-1 rounded-full ${tag.bgColor} ${tag.color}`}>
                        {tag.name}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default TaskCard;