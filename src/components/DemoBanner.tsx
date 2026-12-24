/** Shown only in Demo mode. The text is adapted from the demo video script. */
export function DemoBanner() {
  return (
    <section className="banner demo-banner" aria-label="About this demo">
      <h2>Demo mode: no API key needed</h2>
      <p>
        Pick a sample contract below and click <strong>Review contract</strong>. Nothing to sign up for, no cost, and nothing is sent
        anywhere. An API key is only needed if you switch to <strong>Live</strong> to have Claude review a contract.
      </p>
      <div className="banner-notes">
        <div>
          <h3>Why I made this</h3>
          <p>
            I wanted to show how simple it can be to use AI to quickly build tools that make legal work more efficient, while keeping the
            critical human judgment and supervision that will always be required. The lawyer sets the standards in a playbook, the AI
            applies them, and the lawyer decides what to raise.
          </p>
        </div>
        <div>
          <h3>Limitations</h3>
          <ul>
            <li>The demo shows example results prepared in advance, not a live AI review, so editing the playbook won't change them.</li>
            <li>Live results can vary from run to run, and AI can miss or misread terms. Check every issue against the contract.</li>
            <li>This is a personal project, not legal advice.</li>
          </ul>
        </div>
        <div>
          <h3>Before using real contracts</h3>
          <ul>
            <li><strong>Data use:</strong> Where does the data go, how long is it kept, and is it used for training?</li>
            <li><strong>Confidentiality and privilege:</strong> Could sharing it put either at risk?</li>
            <li><strong>Security:</strong> Is the tool secure?</li>
            <li><strong>Human review:</strong> Who checks the output?</li>
          </ul>
          <p>
            Real client work would also need vetted vendor terms, a clear AI policy, and client consent where required. Please use only
            fictional contracts here.
          </p>
        </div>
      </div>
    </section>
  );
}
