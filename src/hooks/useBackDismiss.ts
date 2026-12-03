import { useEffect, useRef } from 'react';
import { registerBackDismiss } from '../utils/backDismiss';

export function useBackDismiss(isOpen: boolean, onDismiss: () => void): void {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!isOpen) return;
    return registerBackDismiss(() => dismissRef.current());
  }, [isOpen]);
}
