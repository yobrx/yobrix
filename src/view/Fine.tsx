// What is seldom changed: shown at once to a collector, and one press away for parents.
import type { ReactNode } from 'react';
import { useDesk } from '../controller/desk.ts';

export function Fine({ children }: { children: ReactNode }) {
  const { say, isSimple } = useDesk();
  return isSimple ? <details className="fine"><summary>{say('do.more')}</summary><div>{children}</div></details> : children;
}
