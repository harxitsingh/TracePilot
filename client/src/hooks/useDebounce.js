import { useState, useEffect } from 'react';

/**
 * Simple value debouncer for API-backed search inputs.
 * Cleans up pending timers automatically when value changes or component unmounts.
 */
export default function useDebounce(value, delayMs = 280) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
