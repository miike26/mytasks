import React from 'react';
import type { Notification, Task, Category } from '../types';
import { BellIcon, XIcon } from './icons';

interface NotificationToastProps {
  notification: Notification;
  task: Task;
  category: Category;
  isExiting: boolean;
  onClose: () => void;
}

const NotificationToast: React.FC<NotificationToastProps> = ({ notification, task, category, isExiting, onClose }) => {
  const CategoryIcon = category.icon;
  
  const animationClass = isExiting ? 'animate-toast-out' : 'animate-toast-in';

  return (
    <div className={`fixed top-24 right-6 w-96 bg-white dark:bg-[#21262D] rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 z-50 p-4 flex gap-4 ${animationClass}`}>
      <div className="flex-shrink-0 mt-1">
          <BellIcon className="w-8 h-8 text-primary-500" />
      </div>
      <div className="flex-grow min-w-0">
          <p className="font-semibold text-gray-900 dark:text-white truncate">{notification.taskTitle}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">{notification.message}</p>
          <div className="flex items-center gap-2 mt-2 text-xs text-gray-500 dark:text-gray-400">
              {CategoryIcon && <CategoryIcon className="w-4 h-4" />}
              <span>{category.name}</span>
          </div>
      </div>
      <button onClick={onClose} className="absolute top-2 right-2 p-1 rounded-full text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10" aria-label="Fechar notificação">
        <XIcon className="w-4 h-4" />
      </button>
    </div>
  );
};

export default NotificationToast;