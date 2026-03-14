import { createContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import './DialogContext.css';

type DialogVariant = 'info' | 'success' | 'error' | 'warning';
type DialogMode = 'alert' | 'confirm';

type DialogOptions = {
  title?: string;
  message: string;
  variant?: DialogVariant;
  confirmText?: string;
  cancelText?: string;
};

type DialogState = {
  open: boolean;
  mode: DialogMode;
  title: string;
  message: string;
  variant: DialogVariant;
  confirmText: string;
  cancelText: string;
};

interface DialogContextType {
  showAlert: (options: DialogOptions) => Promise<void>;
  showConfirm: (options: DialogOptions) => Promise<boolean>;
}

const DEFAULT_DIALOG_STATE: DialogState = {
  open: false,
  mode: 'alert',
  title: '',
  message: '',
  variant: 'info',
  confirmText: '我知道了',
  cancelText: '取消',
};

const VARIANT_LABEL_MAP: Record<DialogVariant, string> = {
  info: '提示',
  success: '成功',
  error: '错误',
  warning: '确认',
};

export const DialogContext = createContext<DialogContextType | undefined>(undefined);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialogState, setDialogState] = useState<DialogState>(DEFAULT_DIALOG_STATE);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  useEffect(() => {
    if (!dialogState.open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [dialogState.open]);

  const openDialog = (mode: DialogMode, options: DialogOptions) =>
    new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setDialogState({
        open: true,
        mode,
        title: options.title || VARIANT_LABEL_MAP[options.variant || (mode === 'confirm' ? 'warning' : 'info')],
        message: options.message,
        variant: options.variant || (mode === 'confirm' ? 'warning' : 'info'),
        confirmText: options.confirmText || (mode === 'confirm' ? '确认' : '我知道了'),
        cancelText: options.cancelText || '取消',
      });
    });

  const closeDialog = (result: boolean) => {
    resolverRef.current?.(result);
    resolverRef.current = null;
    setDialogState(DEFAULT_DIALOG_STATE);
  };

  const showAlert = async (options: DialogOptions) => {
    await openDialog('alert', options);
  };

  const showConfirm = (options: DialogOptions) => openDialog('confirm', options);

  return (
    <DialogContext.Provider
      value={{
        showAlert,
        showConfirm,
      }}
    >
      {children}

      {dialogState.open && (
        <div className="dialog-overlay" role="presentation" onClick={() => closeDialog(false)}>
          <div
            className={`dialog-panel dialog-${dialogState.variant}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby="dialog-message"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dialog-header">
              <div className="dialog-badge">{VARIANT_LABEL_MAP[dialogState.variant]}</div>
              <h2 id="dialog-title" className="dialog-title">
                {dialogState.title}
              </h2>
            </div>

            <p id="dialog-message" className="dialog-message">
              {dialogState.message}
            </p>

            <div className="dialog-actions">
              {dialogState.mode === 'confirm' && (
                <button type="button" className="dialog-button dialog-button-secondary" onClick={() => closeDialog(false)}>
                  {dialogState.cancelText}
                </button>
              )}
              <button
                type="button"
                className="dialog-button dialog-button-primary"
                onClick={() => closeDialog(true)}
              >
                {dialogState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}
