// Links to the legal pages. Shown on every screen.
const link = { target: "_blank", rel: "noopener noreferrer" };

export default function Footer() {
  return (
    <footer className="legal-footer">
      <a href="/terms.html" {...link}>Terms</a>
      <a href="/privacy.html" {...link}>Privacy</a>
      <a href="https://www.youtube.com/t/terms" {...link}>YouTube Terms</a>
    </footer>
  );
}
