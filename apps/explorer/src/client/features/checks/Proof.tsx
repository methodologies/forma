// A proof supplies totals and sometimes individual open obligations. Only an explicit witness gives a path.
import { proofDetails } from '../../../domain/derive/nativeProof.ts';
import type { FormalQuestion } from '../../../domain/intent.ts';
import text from '../../ui/text.module.css';
import { StateTable, Trace } from './Trace.tsx';
import styles from './NativeEvidence.module.css';

export function Proof({ question }: { question: FormalQuestion }) {
  if (question.operation !== 'prove' || question.engine !== 'spock') return null;
  const { counts, unchecked, failures, unknowns } = proofDetails(question.result?.native);
  if (!counts && !unchecked.length && !failures.length && !unknowns.length) return null;
  return (
    <div role="group" aria-label="Proof obligations">
      {counts && (
        <dl className={styles.tally}>
          {Object.entries(counts).map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{n}</dd></div>)}
        </dl>
      )}
      {unchecked.length > 0 && <p className={styles.note}>Unchecked subjects · {unchecked.join(', ')}</p>}
      {((counts?.Failed ?? 0) > 0 || failures.length > 0) && (
        <p className={styles.note}>A failed induction step alone does not show that the initial state can reach it.</p>
      )}
      {failures.map((entry, i) => <Obligation key={i} status="Failed" entry={entry} />)}
      {unknowns.map((entry, i) => <Obligation key={i} status="Unknown" entry={entry} />)}
    </div>
  );
}

type Entry = ReturnType<typeof proofDetails>['failures'][number];

function Obligation({ entry, status }: { entry: Entry; status: 'Failed' | 'Unknown' }) {
  const { label, kind, reason, target, action, pre, post, reachability } = entry;
  const state = post ?? pre;
  return (
    <div className={styles.obligation} role="group" aria-label={`${status} obligation · ${label}`}>
      <div className={styles.heading}>
        <span className={text.cap}>{status} obligation</span>
        <strong>{label}</strong>
        {kind && <span>{kind}</span>}
      </div>
      {reason && <p>{reason}</p>}
      {target && <p>Target · {target}</p>}
      {action && <p>Action · {action}</p>}
      {pre && pre.label !== 'Pre-state' && <p>Before · {pre.label}</p>}
      {post && post.label !== 'Post-state' && post.label !== action && <p>After · {post.label}</p>}
      {state && (
        <>
          <div className={text.cap}>{pre && post ? 'Proof step' : pre ? 'Pre-state' : 'Post-state'}</div>
          <StateTable engine="spock" step={state} previous={post && pre} label={`Proof state for ${label}`} />
        </>
      )}
      {reachability?.kind === 'unreachable' && (
        <p>Reachability · <strong>unreachable</strong> through depth {reachability.depth}</p>
      )}
      {reachability?.kind === 'reachable' && (
        <>
          <p>Reachability · <strong>reachable</strong> in {reachability.steps} {reachability.steps === 1 ? 'step' : 'steps'}</p>
          {reachability.witness.length > 0 && (
            <Trace engine="spock" title="Reachability witness" subject={label} steps={reachability.witness} />
          )}
        </>
      )}
    </div>
  );
}
