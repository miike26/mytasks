import React, { useState, useMemo, useRef } from 'react';
import type { Task, Category, Tag, Status } from '../../types';
import TaskCard from '../TaskCard';
import { STATUS_OPTIONS, STATUS_COLORS } from '../../constants';
import { KanbanIcon, TableCellsIcon, ChevronDownIcon } from '../icons';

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

interface ListViewProps {
  tasks: Task[];
  setTasks: (tasks: Task[] | ((tasks: Task[]) => Task[])) => void;
  categories: Category[];
  tags: Tag[];
  onSelectTask: (task: Task) => void;
  onToggleComplete: (taskId: string) => void;
  onStatusChange: (taskId: string, newStatus: Status) => void;
  onBulkStatusChange: (taskIds: string[], newStatus: Status) => void;
}

type ViewMode = 'kanban' | 'detailed-list';
type TableSortKey = 'title' | 'categoryId' | 'tagId' | 'dateTime' | 'dueDate' | 'status';

const kanbanSortFunction = (a: Task, b: Task) => {
    const now = new Date();
    const aIsOverdue = a.dueDate && new Date(a.dueDate) < now && a.status !== 'Concluída';
    const bIsOverdue = b.dueDate && new Date(b.dueDate) < now && b.status !== 'Concluída';

    if (aIsOverdue && !bIsOverdue) return -1;
    if (!aIsOverdue && bIsOverdue) return 1;

    const aDueDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const bDueDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;

    return aDueDate - bDueDate;
};


const defaultTableSort = (a: Task, b: Task) => {
    const statusOrder: Record<Status, number> = { 'Pendente': 1, 'Em andamento': 1, 'Concluída': 2 };
    const now = new Date();
    const aIsOverdue = a.dueDate && new Date(a.dueDate) < now && a.status !== 'Concluída';
    const bIsOverdue = b.dueDate && new Date(b.dueDate) < now && b.status !== 'Concluída';

    if (aIsOverdue && !bIsOverdue) return -1;
    if (!aIsOverdue && bIsOverdue) return 1;
    
    const aStatusOrder = statusOrder[a.status];
    const bStatusOrder = statusOrder[b.status];
    if (aStatusOrder !== bStatusOrder) {
        return aStatusOrder - bStatusOrder;
    }

    const aDueDate = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const bDueDate = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
    
    if (aIsOverdue && bIsOverdue) {
        return aDueDate - bDueDate;
    }

    return aDueDate - bDueDate;
};


const KanbanColumn: React.FC<{
    status: Status;
    tasks: Task[];
    onDrop: (e: React.DragEvent<HTMLDivElement>, status: string) => void;
    children: React.ReactNode;
}> = ({ status, tasks, onDrop, children }) => {
    const [isOver, setIsOver] = useState(false);

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsOver(true);
    };

    const handleDragLeave = () => {
        setIsOver(false);
    };
    
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsOver(false);
        onDrop(e, status);
    };

    return (
        <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex-1 p-3 rounded-xl transition-colors min-w-[300px] border border-gray-200 dark:border-gray-800 ${isOver ? 'bg-primary-100 dark:bg-primary-900/50' : ''}`}
        >
            <h3 className="font-semibold text-lg mb-4 px-1 text-gray-800 dark:text-gray-200">{status} <span className="text-sm font-normal text-gray-500">({tasks.length})</span></h3>
            <div className="space-y-4">
                {children}
            </div>
        </div>
    );
};

const ListView: React.FC<ListViewProps> = ({ tasks, categories, tags, onSelectTask, onStatusChange, onBulkStatusChange }) => {
  const [filterCategories, setFilterCategories] = useState<string[]>([]);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [filterStatuses, setFilterStatuses] = useState<Status[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [tableSortConfig, setTableSortConfig] = useState<{ key: TableSortKey; direction: 'asc' | 'desc' } | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState(new Set<string>());
  const [confirmationState, setConfirmationState] = useState<ConfirmationDialogState>({ isOpen: false, title: '', message: '', onConfirm: () => {} });
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);

  const handleFilterMouseEnter = (filterName: string) => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }
    setOpenFilter(filterName);
  };

  const handleFilterMouseLeave = () => {
    closeTimer.current = window.setTimeout(() => {
      setOpenFilter(null);
    }, 200);
  };

  const handleMultiSelectFilterChange = (setter: React.Dispatch<React.SetStateAction<any[]>>) => (value: string) => {
    setter(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]);
  };

  const areFiltersActive = useMemo(() => filterCategories.length > 0 || filterTags.length > 0 || filterStatuses.length > 0, [filterCategories, filterTags, filterStatuses]);

  const handleClearFilters = () => {
    setFilterCategories([]);
    setFilterTags([]);
    setFilterStatuses([]);
  };

  const filteredAndSortedTasks = useMemo(() => {
    let filtered = tasks.filter(task => {
        const categoryMatch = filterCategories.length === 0 || filterCategories.includes(task.categoryId);
        const tagMatch = filterTags.length === 0 || filterTags.includes(task.tagId);
        const statusMatch = filterStatuses.length === 0 || filterStatuses.includes(task.status);
        return categoryMatch && tagMatch && statusMatch;
    });
    
    let sorted = [...filtered];

    if (viewMode === 'detailed-list') {
        if (tableSortConfig) {
          sorted.sort((a, b) => {
            const key = tableSortConfig.key;
            let aValue: any;
            let bValue: any;

            if (key === 'categoryId') {
              aValue = categories.find(c => c.id === a.categoryId)?.name || '';
              bValue = categories.find(c => c.id === b.categoryId)?.name || '';
            } else if (key === 'tagId') {
              aValue = tags.findIndex(t => t.id === a.tagId);
              bValue = tags.findIndex(t => t.id === b.tagId);
            } else {
              aValue = a[key];
              bValue = b[key];
            }
            if (aValue === undefined || aValue === null) aValue = key === 'dueDate' ? Infinity : '';
            if (bValue === undefined || bValue === null) bValue = key === 'dueDate' ? Infinity : '';

            if (aValue < bValue) return tableSortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return tableSortConfig.direction === 'asc' ? 1 : -1;
            return 0;
          });
        } else {
            sorted.sort(defaultTableSort);
        }
    } else {
        sorted.sort(kanbanSortFunction);
    }

    return sorted;
  }, [tasks, filterCategories, filterTags, filterStatuses, tags, categories, viewMode, tableSortConfig]);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };
  
  const handleKanbanDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: string) => {
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) onStatusChange(taskId, newStatus as Status);
  };

  const handleTableSort = (key: TableSortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (tableSortConfig && tableSortConfig.key === key && tableSortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setTableSortConfig({ key, direction });
  };
  
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
        setSelectedTaskIds(new Set(filteredAndSortedTasks.map(t => t.id)));
    } else {
        setSelectedTaskIds(new Set());
    }
  };

  const handleSelectOne = (taskId: string) => {
      const newSelection = new Set(selectedTaskIds);
      if (newSelection.has(taskId)) {
          newSelection.delete(taskId);
      } else {
          newSelection.add(taskId);
      }
      setSelectedTaskIds(newSelection);
  };
  
  const handleBulkStatusChange = (newStatus: Status) => {
      if (selectedTaskIds.size === 0) return;
      setConfirmationState({
          isOpen: true,
          title: 'Confirmar Alteração de Status',
          message: `Deseja alterar o status de ${selectedTaskIds.size} tarefa(s) para "${newStatus}"?`,
          onConfirm: () => {
              onBulkStatusChange(Array.from(selectedTaskIds), newStatus);
              setSelectedTaskIds(new Set());
          }
      });
  };

  const getCategory = (id: string) => categories.find(c => c.id === id);
  const getTag = (id: string) => tags.find(t => t.id === id);
  
  const formatDate = (dateString?: string) => dateString ? new Date(dateString).toLocaleDateString('pt-BR') : 'N/A';

  const checkboxClass = "appearance-none h-4 w-4 rounded border-2 border-gray-300 dark:border-gray-600 checked:bg-primary-600 checked:border-transparent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-800";
  const filterCheckboxClass = "appearance-none h-4 w-4 rounded border-2 border-gray-300 dark:border-gray-600 checked:bg-primary-600 checked:border-transparent focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600";


  return (
    <div className="p-6 bg-white dark:bg-[#161B22] rounded-2xl m-4 flex flex-col h-[calc(100%-2rem)] shadow-lg">
      <ConfirmationDialog state={confirmationState} setState={setConfirmationState} />
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
            
            {/* Category Filter */}
            <div className="relative" onMouseEnter={() => handleFilterMouseEnter('category')} onMouseLeave={handleFilterMouseLeave}>
                <button className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium transition-colors ${
                    filterCategories.length > 0 
                    ? 'bg-primary-50 dark:bg-primary-900/40 border-primary-500 text-primary-700 dark:text-primary-300' 
                    : 'bg-white dark:bg-[#21262D] border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-white/10'
                }`}>
                    <span>Categoria</span>
                    {filterCategories.length > 0 && <span className="bg-primary-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">{filterCategories.length}</span>}
                    <ChevronDownIcon className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform ${openFilter === 'category' ? 'rotate-180' : ''}`} />
                </button>
                {openFilter === 'category' && (
                    <div className="absolute top-full mt-2 left-0 bg-white dark:bg-[#21262D] p-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10 w-60 space-y-1">
                        {categories.map(cat => {
                            const CategoryIcon = cat.icon;
                            return (
                                <label key={cat.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer">
                                    <input type="checkbox" checked={filterCategories.includes(cat.id)} onChange={() => handleMultiSelectFilterChange(setFilterCategories)(cat.id)} className={filterCheckboxClass}/>
                                    <CategoryIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{cat.name}</span>
                                </label>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Priority Filter */}
            <div className="relative" onMouseEnter={() => handleFilterMouseEnter('priority')} onMouseLeave={handleFilterMouseLeave}>
                 <button className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium transition-colors ${
                    filterTags.length > 0 
                    ? 'bg-primary-50 dark:bg-primary-900/40 border-primary-500 text-primary-700 dark:text-primary-300' 
                    : 'bg-white dark:bg-[#21262D] border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-white/10'
                }`}>
                    <span>Prioridade</span>
                    {filterTags.length > 0 && <span className="bg-primary-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">{filterTags.length}</span>}
                    <ChevronDownIcon className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform ${openFilter === 'priority' ? 'rotate-180' : ''}`} />
                </button>
                {openFilter === 'priority' && (
                    <div className="absolute top-full mt-2 left-0 bg-white dark:bg-[#21262D] p-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10 w-60 space-y-1">
                        {tags.map(tag => (
                            <label key={tag.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer">
                                <input type="checkbox" checked={filterTags.includes(tag.id)} onChange={() => handleMultiSelectFilterChange(setFilterTags)(tag.id)} className={filterCheckboxClass}/>
                                <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${tag.bgColor} ${tag.color}`}>{tag.name}</span>
                            </label>
                        ))}
                    </div>
                )}
            </div>
            
            {/* Status Filter */}
            <div className="relative" onMouseEnter={() => handleFilterMouseEnter('status')} onMouseLeave={handleFilterMouseLeave}>
                 <button className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium transition-colors ${
                    filterStatuses.length > 0 
                    ? 'bg-primary-50 dark:bg-primary-900/40 border-primary-500 text-primary-700 dark:text-primary-300' 
                    : 'bg-white dark:bg-[#21262D] border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-white/10'
                }`}>
                    <span>Status</span>
                    {filterStatuses.length > 0 && <span className="bg-primary-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">{filterStatuses.length}</span>}
                    <ChevronDownIcon className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform ${openFilter === 'status' ? 'rotate-180' : ''}`} />
                </button>
                 {openFilter === 'status' && (
                    <div className="absolute top-full mt-2 left-0 bg-white dark:bg-[#21262D] p-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10 w-60 space-y-1">
                        {STATUS_OPTIONS.map(status => (
                            <label key={status} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer">
                                <input type="checkbox" checked={filterStatuses.includes(status)} onChange={() => handleMultiSelectFilterChange(setFilterStatuses)(status)} className={filterCheckboxClass}/>
                                <div className={`w-2.5 h-2.5 rounded-full ${STATUS_COLORS[status]}`}></div>
                                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{status}</span>
                            </label>
                        ))}
                    </div>
                )}
            </div>

            {areFiltersActive && (
                <button
                    onClick={handleClearFilters}
                    className="px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400"
                >
                    Limpar Filtros
                </button>
            )}

        </div>
        <div className="flex items-center bg-ice-blue dark:bg-[#0D1117] p-1 rounded-lg">
            <button title="Visualização Kanban" onClick={() => setViewMode('kanban')} className={`p-1.5 rounded-md transition-colors ${viewMode === 'kanban' ? 'bg-white dark:bg-[#21262D] shadow text-primary-600' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}>
                <KanbanIcon className="w-5 h-5" />
            </button>
            <button title="Visualização em Tabela" onClick={() => { setViewMode('detailed-list'); setTableSortConfig(null); }} className={`p-1.5 rounded-md transition-colors ${viewMode === 'detailed-list' ? 'bg-white dark:bg-[#21262D] shadow text-primary-600' : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}>
                <TableCellsIcon className="w-5 h-5" />
            </button>
        </div>
      </div>
      
       {viewMode === 'detailed-list' && selectedTaskIds.size > 0 && (
          <div className="mb-4 p-2 bg-gray-100 dark:bg-gray-900/50 rounded-lg flex items-center gap-4">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{selectedTaskIds.size} selecionada(s)</span>
              <div className="relative group">
                  <button className="px-3 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-sm">
                      Marcar como...
                  </button>
                  <div className="absolute top-full mt-1 w-40 bg-white dark:bg-gray-700 rounded-md shadow-lg border border-gray-200 dark:border-gray-600 z-10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                      {STATUS_OPTIONS.map(status => (
                          <a key={status} href="#" onClick={(e) => { e.preventDefault(); handleBulkStatusChange(status); }} className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">{status}</a>
                      ))}
                  </div>
              </div>
          </div>
       )}

      {viewMode === 'kanban' ? (
        <div className="flex-1 flex gap-4 overflow-x-auto pb-4">
            {STATUS_OPTIONS.map(status => (
                <KanbanColumn 
                    key={status} 
                    status={status} 
                    tasks={filteredAndSortedTasks.filter(t => t.status === status)}
                    onDrop={handleKanbanDrop}
                >
                    {filteredAndSortedTasks
                        .filter(task => task.status === status)
                        .map(task => (
                             <TaskCard
                                key={task.id}
                                task={task}
                                category={getCategory(task.categoryId)}
                                tag={getTag(task.tagId)}
                                onSelect={onSelectTask}
                                isDraggable={true}
                                isOverdue={task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'Concluída'}
                                onDragStart={handleDragStart}
                              />
                        ))
                    }
                </KanbanColumn>
            ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                    <tr>
                        <th scope="col" className="p-4">
                            <div className="flex items-center">
                                <input id="checkbox-all" type="checkbox" 
                                  onChange={handleSelectAll} 
                                  checked={filteredAndSortedTasks.length > 0 && selectedTaskIds.size === filteredAndSortedTasks.length}
                                  className={checkboxClass} />
                                <label htmlFor="checkbox-all" className="sr-only">checkbox</label>
                            </div>
                        </th>
                        { (['title', 'status', 'categoryId', 'tagId', 'dueDate'] as TableSortKey[]).map(key => (
                           <th key={key} scope="col" className="px-6 py-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleTableSort(key)}>
                             <div className="flex items-center">
                               { {title: 'Nome', status: 'Status', categoryId: 'Categoria', tagId: 'Prioridade', dateTime: 'Data de Criação', dueDate: 'Prazo'}[key] }
                               { tableSortConfig?.key === key && (<span>{tableSortConfig.direction === 'asc' ? ' ▲' : ' ▼'}</span>) }
                             </div>
                           </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {filteredAndSortedTasks.map(task => {
                        const tag = getTag(task.tagId);
                        const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'Concluída';
                        return (
                           <tr key={task.id} className={`border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 ${isOverdue ? 'bg-red-50 dark:bg-red-900/10' : 'bg-white dark:bg-gray-800'}`}>
                                <td className="w-4 p-4">
                                    <div className="flex items-center">
                                        <input id={`checkbox-${task.id}`} type="checkbox"
                                          checked={selectedTaskIds.has(task.id)}
                                          onChange={() => handleSelectOne(task.id)}
                                          className={checkboxClass} />
                                        <label htmlFor={`checkbox-${task.id}`} className="sr-only">checkbox</label>
                                    </div>
                                </td>
                                <td onClick={() => onSelectTask(task)} className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white cursor-pointer">{task.title}</td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center">
                                      <div className={`h-2.5 w-2.5 rounded-full mr-2 ${STATUS_COLORS[task.status]}`}></div>
                                      {task.status}
                                    </div>
                                </td>
                                <td className="px-6 py-4">{getCategory(task.categoryId)?.name}</td>
                                <td className="px-6 py-4">
                                    {tag && <span className={`px-2 py-1 font-semibold leading-tight rounded-full ${tag.bgColor} ${tag.color}`}>{tag.name}</span>}
                                </td>
                                <td className="px-6 py-4">{formatDate(task.dueDate)}</td>
                           </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
      )}
      { viewMode === 'detailed-list' && filteredAndSortedTasks.length === 0 && (
          <p className="col-span-full text-center text-gray-500 dark:text-gray-400 py-10">Nenhuma tarefa encontrada.</p>
      )}
    </div>
  );
};

export default ListView;