import { useEffect, useState } from 'react';
import { PLATFORM_UTILS } from '../platforms/index.js';

export function useToolAvailability(platform) {
  const [available, setAvailable] = useState(null);

  useEffect(() => {
    if (!platform) return undefined;
    let active = true;
    setAvailable(null);
    PLATFORM_UTILS[platform]
      .checkAvailable()
      .then(result => {
        if (active) setAvailable(result);
      })
      .catch(() => {
        if (active) setAvailable(false);
      });
    return () => {
      active = false;
    };
  }, [platform]);

  return available;
}
