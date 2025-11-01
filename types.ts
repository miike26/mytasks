
import React from 'react';

export type Status = 'Pendente' | 'Em andamento' | 'Concluída';
export type View = 'dashboard' | 'calendar' | 'list' | 'reports' | 'settings' | 'reminders';

export interface Tag {
  id: string;
  name: string;
  color: string;
  bgColor: string;
}

export interface Category {
  id:string;
  name: string;
  color: 'blue' | 'purple' | 'yellow' | 'red' | 'green' | 'gray';
  icon: React.FC<{ className?: string }>;
}

export interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

export interface Activity {
  id: string;
  type: 'status_change' | 'note' | 'creation' | 'reminder';
  timestamp: string; // When the event happened (e.g., reminder was set)
  
  // Common
  user?: string; 

  // For status_change
  from?: Status;
  to?: Status;
  
  // For note & reminder message
  note?: string;

  // For reminder
  notifyAt?: string; // The time the notification should trigger
}

export interface Notification {
  id: string; // e.g., 'task-1-overdue', 'reminder-123'
  taskId: string;
  taskTitle: string;
  message: string;
  notifyAt: string; // The original due date or reminder time
}

export interface NotificationSettings {
  enabled: boolean;
  remindDaysBefore: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  dateTime: string;
  dueDate?: string;
  categoryId: string;
  tagId: string;
  status: Status;
  subTasks: SubTask[];
  activity: Activity[];
}