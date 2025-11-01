import type { Category, Tag, Task, Status, Activity } from './types';
import { BriefcaseIcon, UserIcon, AcademicCapIcon } from './components/icons';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'Trabalho', color: 'blue', icon: BriefcaseIcon },
  { id: 'cat-2', name: 'Pessoal', color: 'purple', icon: UserIcon },
  { id: 'cat-3', name: 'Estudos', color: 'yellow', icon: AcademicCapIcon },
];

export const DEFAULT_TAGS: Tag[] = [
  { id: 'tag-1', name: 'Alta', color: 'text-red-700', bgColor: 'bg-red-100 dark:bg-red-900/50 dark:text-red-300' },
  { id: 'tag-2', name: 'Normal', color: 'text-yellow-700', bgColor: 'bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-300' },
  { id: 'tag-3', name: 'Baixa', color: 'text-green-700', bgColor: 'bg-green-100 dark:bg-green-900/50 dark:text-green-300' },
];

export const STATUS_OPTIONS: Status[] = ['Pendente', 'Em andamento', 'Concluída'];

export const STATUS_COLORS: Record<Status, string> = {
  'Pendente': 'bg-blue-500',
  'Em andamento': 'bg-yellow-500',
  'Concluída': 'bg-green-500',
};

const today = new Date();
const tomorrow = new Date(today);
tomorrow.setDate(tomorrow.getDate() + 1);
const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);
const nextWeek = new Date(today);
nextWeek.setDate(nextWeek.getDate() + 7);

const creationActivity = (timestamp: string): Activity => ({
  id: `act-${Date.now()}-${Math.random()}`,
  type: 'creation',
  timestamp,
  user: 'Usuário',
  note: 'Tarefa criada.'
});


export const DEFAULT_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Finalizar relatório trimestral',
    description: 'Compilar dados de vendas e marketing para o relatório do Q3.',
    dateTime: today.toISOString(),
    dueDate: nextWeek.toISOString(),
    categoryId: 'cat-1',
    tagId: 'tag-1',
    status: 'Em andamento',
    subTasks: [
        { id: 'sub-1-1', text: 'Coletar dados de vendas', completed: true },
        { id: 'sub-1-2', text: 'Coletar dados de marketing', completed: false },
    ],
    activity: [creationActivity(today.toISOString())],
  },
  {
    id: 'task-2',
    title: 'Consulta médica',
    description: 'Check-up anual com Dr. Silva.',
    dateTime: tomorrow.toISOString(),
    dueDate: tomorrow.toISOString(),
    categoryId: 'cat-2',
    tagId: 'tag-2',
    status: 'Pendente',
    subTasks: [],
    activity: [creationActivity(tomorrow.toISOString())],
  },
  {
    id: 'task-3',
    title: 'Estudar para a prova de React',
    description: 'Revisar hooks e gerenciamento de estado.',
    dateTime: nextWeek.toISOString(),
    dueDate: nextWeek.toISOString(),
    categoryId: 'cat-3',
    tagId: 'tag-1',
    status: 'Pendente',
    subTasks: [
        { id: 'sub-3-1', text: 'Capítulo 1: Introdução', completed: false },
        { id: 'sub-3-2', text: 'Capítulo 2: Hooks', completed: false },
        { id: 'sub-3-3', text: 'Capítulo 3: Context API', completed: false },
    ],
    activity: [creationActivity(nextWeek.toISOString())],
  },
  {
    id: 'task-4',
    title: 'Comprar mantimentos',
    description: 'Leite, pão, ovos e frutas.',
    dateTime: today.toISOString(),
    dueDate: today.toISOString(),
    categoryId: 'cat-2',
    tagId: 'tag-3',
    status: 'Concluída',
    subTasks: [],
    activity: [creationActivity(today.toISOString())],
  },
  {
    id: 'task-5',
    title: 'Pagar conta de energia',
    description: 'Vencimento da conta de energia elétrica deste mês.',
    dateTime: yesterday.toISOString(),
    dueDate: yesterday.toISOString(),
    categoryId: 'cat-2',
    tagId: 'tag-1',
    status: 'Pendente',
    subTasks: [],
    activity: [creationActivity(yesterday.toISOString())],
  },
];