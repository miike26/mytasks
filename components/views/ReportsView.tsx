import React from 'react';
import type { Task } from '../../types';

interface ReportsViewProps {
  tasks: Task[];
}

const ReportsView: React.FC<ReportsViewProps> = ({ tasks }) => {
  return (
    <div className="p-4">
      <div className="bg-white dark:bg-[#161B22] p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">Relatórios</h3>
        <p className="text-gray-600 dark:text-gray-400">
          Esta seção está em desenvolvimento. Em breve, você poderá visualizar gráficos detalhados e relatórios de produtividade aqui.
        </p>
      </div>
    </div>
  );
};

export default ReportsView;