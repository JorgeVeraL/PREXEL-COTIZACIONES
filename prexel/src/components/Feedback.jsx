import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { Modal } from './ui.jsx';
import { Button } from './ui.jsx';

const FeedbackCtx = createContext(null);
export const useToast = () => useContext(FeedbackCtx).toast;
export const useConfirm = () => useContext(FeedbackCtx).confirm;

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const idRef = useRef(0);

  const toast = useCallback((message, type = 'success') => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'error' ? 7000 : 3800);
  }, []);

  const confirm = useCallback(
    (opts) => new Promise((resolve) => setDialog({ ...opts, resolve })),
    []
  );
  const close = (v) => { dialog.resolve(v); setDialog(null); };

  const Icon = { success: CheckCircle2, error: AlertTriangle, info: Info };
  return (
    <FeedbackCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => {
          const I = Icon[t.type] || Info;
          return <div key={t.id} className={`toast toast-${t.type}`}><I size={18} aria-hidden="true" />{t.message}</div>;
        })}
      </div>
      {dialog && (
        <Modal
          title={dialog.title}
          onClose={() => close(false)}
          footer={<>
            <Button onClick={() => close(false)}>{dialog.cancelText || 'Cancelar'}</Button>
            <Button variant={dialog.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{dialog.confirmText || 'Aceptar'}</Button>
          </>}
        >
          <p className="modal-text">{dialog.message}</p>
        </Modal>
      )}
    </FeedbackCtx.Provider>
  );
}
