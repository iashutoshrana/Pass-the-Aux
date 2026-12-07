// A box at the bottom of every screen with links to the legal pages.
const link = { target: "_blank", rel: "noopener noreferrer" };

export default function Footer() {
  return (
    <>
      {/* keeps page content from ending up underneath the box */}
      <div className="legal-spacer" aria-hidden="true" />

      <footer className="legal-footer">
        <div className="legal-box">
          <div className="legal-buttons">
            <a className="legal-btn" href="/terms.html" {...link}>
              Terms of Service
            </a>
            <a className="legal-btn" href="/privacy.html" {...link}>
              Privacy Policy
            </a>
          </div>
          <p className="legal-note">
            Uses YouTube API Services &middot;{" "}
            <a href="https://www.youtube.com/t/terms" {...link}>
              YouTube Terms of Service
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}
