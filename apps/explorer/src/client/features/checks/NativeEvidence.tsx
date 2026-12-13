// Read the supplied run, including when the caller selects an earlier answer to the same question.
import { nativeMeasures, uncheckedSubjects } from '../../../domain/derive/native.ts';
import { alloyDeclarations, alloyInstance, alloyRows } from '../../../domain/derive/nativeAlloy.ts';
import { nativePaths } from '../../../domain/derive/nativeTrace.ts';
import type { FormalQuestion, TraceStep } from '../../../domain/intent.ts';
import text from '../../ui/text.module.css';
import { Proof } from './Proof.tsx';
import { StateTable, Trace } from './Trace.tsx';
import styles from './NativeEvidence.module.css';

export function NativeEvidence({ question }: { question: FormalQuestion }) {
  const { engine, result, operation } = question;
  if (!result) return null;
  const proof = engine === 'spock' && operation === 'prove';
  const unchecked = engine === 'spock' && !proof ? uncheckedSubjects(result.native) : [];
  const alloy = engine === 'alloy' ? alloyDeclarations(result.native) : undefined;
  const measures = nativeMeasures(engine, result.native);
  const paths = proof ? [] : nativePaths(engine, result);
  return (
    <div className={styles.evidence} key={JSON.stringify([question.id, question.at, question.basis])}>
      {alloy?.command && <code className={styles.command}>{alloy.command}</code>}
      {proof && <Proof question={question} />}
      {measures.length > 0 && (
        <dl className={proof ? styles.duration : styles.tally} aria-label="Native measures">
          {measures.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
      {unchecked.length > 0 && <p className={styles.note}>Unchecked subjects · {unchecked.join(', ')}</p>}
      {alloy && <Declarations alloy={alloy} />}
      {paths.map((path, i) => (
        <Trace
          key={`${i}.${path.steps.length}`}
          engine={engine}
          {...path}
          renderState={alloy && ((step, previous) => <Instance alloy={alloy} step={step} previous={previous} />)}
        />
      ))}
    </div>
  );
}

type Declarations = ReturnType<typeof alloyDeclarations>;

function Declarations({ alloy }: { alloy: Declarations }) {
  const { scopes, signatures, fields } = alloy;
  if (!scopes.length && !signatures.length && !fields.length) return null;
  return (
    <dl className={styles.declarations}>
      {scopes.length > 0 && <div><dt>Signature scopes</dt><dd>{scopes.join(' · ')}</dd></div>}
      {signatures.length > 0 && <div><dt>Signatures</dt><dd>{signatures.join(' · ')}</dd></div>}
      {fields.length > 0 && (
        <div>
          <dt>Fields</dt>
          <dd>
            {fields.map(({ signature, name, type }, i) => (
              <div key={i}>{signature}.{name}{type && <span> {type}</span>}</div>
            ))}
          </dd>
        </div>
      )}
    </dl>
  );
}

function Instance({ alloy, step, previous }: { alloy: Declarations; step: TraceStep; previous?: TraceStep }) {
  const instance = alloyInstance(step.values, alloy.fields);
  const before = previous && alloyInstance(previous.values, alloy.fields);
  if (!instance || (previous && !before)) return <StateTable engine="alloy" step={step} previous={previous} />;
  const rows = alloyRows(instance.relations, before?.relations);
  return (
    <>
      <p className={styles.atoms}>
        <span className={text.cap}>Recorded atoms</span>{' '}
        {instance.atoms.length ? instance.atoms.join(' · ') : <i>none reported</i>}
      </p>
      {rows.length > 0 && (
        <table className={styles.state} aria-label={`State at ${step.label}`}>
          <thead>
            <tr>
              <th scope="col">Owner and field</th>
              {before && <th scope="col">Tuples before</th>}
              <th scope="col">{before ? 'Tuples after' : 'Recorded tuples'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <th scope="row">{row.owner}.<strong>{row.field}</strong></th>
                {before && <td><Tuples tuples={row.before} /></td>}
                <td><Tuples tuples={row.after} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {instance.unreported.map(({ signature, name }, i) => (
        <p className={styles.note} key={i}>{signature}.{name} · tuples unreported</p>
      ))}
    </>
  );
}

function Tuples({ tuples }: { tuples?: string[][] }) {
  if (!tuples) return <i>unreported</i>;
  if (!tuples.length) return <i>empty relation</i>;
  return tuples.map((tuple, i) => (
    <div key={i} className={styles.tuple}>{tuple.length ? tuple.join(' → ') : '()'}</div>
  ));
}
