import { useEffect, useState } from 'react';
import { getPaymentOptions } from '../services/api';
import { isLiveSession } from '../services/socket';
import { DEMO_FALLBACKS } from '../utils/devMode';

// Whether Mobile Money can be used right now. The server says so: MABS can
// launch cash-only while Hubtel approves the merchant account. Until the
// answer arrives (or if it can't be fetched) MoMo stays hidden, since the
// server would refuse it anyway. The demo build without a server shows it.
let cached: boolean | null = null;

export function usePaymentOptions() {
  const demo = DEMO_FALLBACKS && !isLiveSession();
  const [momo, setMomo] = useState<boolean>(demo ? true : cached ?? false);

  useEffect(() => {
    if (demo) return;
    let alive = true;
    getPaymentOptions()
      .then((r) => {
        cached = r.data?.momo === true;
        if (alive) setMomo(cached);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [demo]);

  return { momo };
}
