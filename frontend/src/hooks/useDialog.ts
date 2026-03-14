import { useContext } from 'react';
import { DialogContext } from '../contexts/DialogContext';

export function useDialog() {
  const context = useContext(DialogContext);

  if (!context) {
    throw new Error('useDialog 必须在 DialogProvider 中使用');
  }

  return context;
}
