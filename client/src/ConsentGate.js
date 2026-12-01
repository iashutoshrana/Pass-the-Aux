// Shown before anything else, until the visitor agrees.
const link = { target: "_blank", rel: "noopener noreferrer" };

export default function ConsentGate({ onAgree }) {
  return (
    <div className="consent-wrap">
      <div className="glass-card consent-card">
        <h2>Before you join the party</h2>
        <p>
          Pass the Aux lets everyone in a room add songs and vote on what plays
          next. Songs play through YouTube.
        </p>
        <ul>
          <li>
            We keep a random ID in your browser so your votes and host role
            survive a refresh. There are no accounts, and we never ask for your
            name or email.
          </li>
          <li>
            This app uses YouTube API Services, so the YouTube Terms of Service
            also apply to you.
          </li>
        </ul>
        <p className="consent-small">
          By continuing you agree to our{" "}
          <a href="/terms.html" {...link}>Terms of Service</a> and{" "}
          <a href="/privacy.html" {...link}>Privacy Policy</a>, you agree to be
          bound by the{" "}
          <a href="https://www.youtube.com/t/terms" {...link}>
            YouTube Terms of Service
          </a>
          , and you acknowledge the{" "}
          <a href="http://www.google.com/policies/privacy" {...link}>
            Google Privacy Policy
          </a>
          .
        </p>
        <button className="btn-primary" onClick={onAgree}>
          I agree and continue
        </button>
      </div>
    </div>
  );
}
