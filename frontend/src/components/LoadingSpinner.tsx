import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ message?: string }> = ({ message = 'Cargando información...' }) => (
  <div className="flex flex-col items-center justify-center py-12 text-slate-500">
    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
    <p className="mt-3 text-sm font-medium">{message}</p>
  </div>
);
