import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';

function Legend() {
  return <figure className="legend">
    <div className="legendEnd">Intent</div>
    <div className="legendPaths"><span>↑ Discover</span><span>Formalise ↓</span></div>
    <div className="legendBox">
      <span>Forma</span>
      <div>Abstract specifications</div>
      <div className="lift">↑ Refinement</div>
      <div>Design models</div>
      <div className="lift">↑ Refinement</div>
      <div>Implementation models</div>
    </div>
      <div className="legendRelation">↕ Conformance<br /><small>Drive tests · Traces</small></div>
    <div className="legendEnd">Software</div>
  </figure>;
}

export function Help() {
  return <DialogTrigger>
    <Button className="tool">Help</Button>
    <ModalOverlay isDismissable className="veil"><Modal className="overlay guide">
      <Dialog className="dialog">{({ close }) => <>
        <div className="row"><Heading slot="title">Reading a theory</Heading><Button className="tool" onPress={close}>Close</Button></div>
        <div className="guideSpread"><Legend /><div>
          <p>Choose a component in System. Its behaviours describe how it responds. Its properties state what must be true of it. Its assumptions name what it takes for granted.</p>
          <h3>A property and its evidence</h3>
          <p>A property appears twice, in words and as the version an experiment checked. Compare the two. Then read which findings support or challenge it, what they assume and which fault has broken it.</p>
          <h3>An investigation</h3>
          <p>A theory keeps the argument behind a decision. Its Map leads from findings to evidence. A model and a program can answer different parts of the same question.</p>
          <h3>The commitment in Intent</h3>
          <p>A discovery can lead to a proposal. A Check in Intent can lead to several experiments. The owner decides what to require.</p>
          <h3>Refinement between models</h3>
          <p>Follow a refinement up from the detailed model. Read what the mapping hides. Check the targets before joining two results.</p>
          <h3>Conformance with software</h3>
          <p>A trace experiment checks a saved recording. In a drive test Spock sends calls to the program. Check which fields the observer saw and which the model supplied.</p>
        </div></div>
        <p className="asideText">Each theory can begin anywhere in this drawing. Its map shows only the declared connections.
          Choose a view and follow its branches to browse related theories. Search covers the entire project. Follow underlined references and use Back to return.
          A triangle opens material here. The address holds your place in a history.</p>
        <p>Run <code>forma guide flows</code> to choose an investigation or review a change.
          Each guide names the files to read, the evidence to keep and the decision left to the owner.</p>
      </>}</Dialog>
    </Modal></ModalOverlay>
  </DialogTrigger>;
}
