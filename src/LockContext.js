import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Keyboard } from 'react-native';

import { DEFAULT_DELAY, deletePin, hasPin, mustLock, readDelay, readLeftAt, savePin, writeDelay, writeLeftAt } from './pin';

const Context = createContext(null);

export function useLock() {
  const value = useContext(Context);
  if (!value) throw new Error('useLock must be used inside LockProvider');
  return value;
}

export function LockProvider({ children }) {
  const [status, setStatusState] = useState('loading');
  const [delay, setDelayState] = useState(DEFAULT_DELAY);
  const [leftAt, setLeftAt] = useState(0);
  const statusNow = useRef('loading');
  const delayNow = useRef(DEFAULT_DELAY);

  const setStatus = useCallback((next) => {
    statusNow.current = next;
    setStatusState(next);
    if (next !== 'open') Keyboard.dismiss();
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const [exists, savedDelay, savedLeftAt] = await Promise.all([hasPin(), readDelay(), readLeftAt()]);
        delayNow.current = savedDelay;
        setDelayState(savedDelay);
        if (!exists) setStatus('setup');
        else setStatus(mustLock(savedLeftAt, savedDelay) ? 'locked' : 'open');
      } catch {
        setStatus('locked');
      }
    })();
  }, [setStatus]);

  useEffect(() => {
    let left = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (statusNow.current !== 'open') return;
      if (state === 'background') {
        left = Date.now();
        setLeftAt(left);
        void writeLeftAt(left).catch(() => {});
        if (delayNow.current === 0) setStatus('locked');
      } else if (state === 'active' && left !== null) {
        if (mustLock(left, delayNow.current)) setStatus('locked');
        left = null;
      }
    });
    return () => subscription.remove();
  }, [setStatus]);

  const isOpen = useCallback(() => statusNow.current === 'open', []);

  const unlock = useCallback(() => {
    void writeLeftAt(Date.now()).catch(() => {});
    setStatus('open');
  }, [setStatus]);

  const createPin = useCallback(async (pin) => {
    await savePin(pin);
    unlock();
  }, [unlock]);

  const forgetPin = useCallback(async () => {
    await deletePin();
    setStatus('setup');
  }, [setStatus]);

  const setDelay = useCallback((next) => {
    delayNow.current = next;
    setDelayState(next);
    void writeDelay(next).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ status, isOpen, leftAt, delay, setDelay, unlock, createPin, forgetPin }),
    [status, isOpen, leftAt, delay, setDelay, unlock, createPin, forgetPin],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
