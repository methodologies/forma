import type { ReactNode } from 'react';
import { Button, Disclosure, DisclosurePanel } from 'react-aria-components';
import { cx } from './cx.ts';
import styles from './Fold.module.css';

/** Large native files and results (checks.md §reading) are drawn only while the fold is open. */
export function Fold({ summary, small, children }: { summary: ReactNode; small?: boolean; children: ReactNode | (() => ReactNode) }) {
  return (
    <Disclosure className={styles.fold}>
      {({ isExpanded }) => (
        <>
          <Button slot="trigger" className={cx(styles.summary, small && styles.small)}>
            {summary}
          </Button>
          <DisclosurePanel>{typeof children === 'function' ? isExpanded && children() : children}</DisclosurePanel>
        </>
      )}
    </Disclosure>
  );
}
