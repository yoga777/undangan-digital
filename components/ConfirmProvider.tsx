"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import ConfirmModal from "@/components/admin/ConfirmModal";

// Konfirmasi modal bersama untuk SELURUH platform (aturan user 2026-12-01:
// setiap tindakan create/update/delete/logout wajib konfirmasi via modal
// kustom — bukan window.confirm). Pemakaian di komponen klien mana pun:
//   const confirm = useConfirm();
//   if (!(await confirm({ title, message, confirmLabel }))) return;
export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn>(async () => true);

export const useConfirm = () => useContext(ConfirmContext);

export default function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ConfirmOptions & { open: boolean }>({
    open: false,
    title: "",
    message: "",
  });
  const resolver = useRef<(value: boolean) => void>(() => {});

  const confirm = useCallback<ConfirmFn>((opts) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setState({ ...opts, open: true });
    });
  }, []);

  const settle = useCallback((value: boolean) => {
    setState((s) => ({ ...s, open: false }));
    resolver.current(value);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmModal
        open={state.open}
        title={state.title}
        message={state.message}
        confirmLabel={state.confirmLabel}
        cancelLabel={state.cancelLabel}
        danger={state.danger ?? false}
        onCancel={() => settle(false)}
        onConfirm={() => settle(true)}
      />
    </ConfirmContext.Provider>
  );
}
