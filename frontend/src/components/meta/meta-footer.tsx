import Link from "next/link";

export function MetaFooter() {
  return (
    <footer className="meta-footer" aria-label="Site footer">
      <div className="meta-footer__wrap">
        <div className="meta-footer__grid">
          <div className="meta-footer__col">
            <span className="meta-footer__brand">Aura Scholar</span>
            <p className="meta-footer__copy" style={{ marginTop: 8 }}>
              Study planning and exam preparation for TG ECET diploma students.
            </p>
          </div>
          <div className="meta-footer__col">
            <h3 className="meta-footer__title">Plan</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li>
                <Link href="/" className="meta-footer__link">
                  Study planner
                </Link>
              </li>
              <li>
                <a href="/studio" className="meta-footer__link">
                  Tutor studio
                </a>
              </li>
              <li>
                <a href="#" className="meta-footer__link">
                  Appearance preferences
                </a>
              </li>
            </ul>
          </div>
          <div className="meta-footer__col">
            <h3 className="meta-footer__title">Exams</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li>
                <a href="/exams" className="meta-footer__link">
                  Exam library
                </a>
              </li>
              <li>
                <a href="/exams/archive" className="meta-footer__link">
                  Paper archive
                </a>
              </li>
              <li>
                <a href="#" className="meta-footer__link">
                  Practice questions
                </a>
              </li>
            </ul>
          </div>
          <div className="meta-footer__col">
            <h3 className="meta-footer__title">Resources</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li>
                <a
                  href="https://ecet.tgche.ac.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="meta-footer__link"
                >
                  TG ECET authority
                </a>
              </li>
              <li>
                <a href="#" className="meta-footer__link">
                  Syllabus units
                </a>
              </li>
              <li>
                <a href="#" className="meta-footer__link">
                  2025 question archive
                </a>
              </li>
            </ul>
          </div>
          <div className="meta-footer__col">
            <h3 className="meta-footer__title">Legal</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li>
                <a href="#" className="meta-footer__link">Privacy</a>
              </li>
              <li>
                <a href="#" className="meta-footer__link">Terms</a>
              </li>
              <li>
                <a href="#" className="meta-footer__link">Cookie settings</a>
              </li>
            </ul>
          </div>
          <div className="meta-footer__col">
            <h3 className="meta-footer__title">Stay in touch</h3>
            <p className="meta-footer__copy" style={{ marginBottom: 12 }}>
              Questions, suggestions or corrections are welcome.
            </p>
            <a href="mailto:support@example.in" className="meta-footer__link">
              support@example.in
            </a>
          </div>
        </div>
        <p className="meta-footer__copy">
          Aura Scholar is an independent study aid. Adapted questions, wording,
          difficulty ratings and solutions are editorial — consult the linked
          official papers and answer keys. No affiliation with Meta Platforms.
        </p>
      </div>
    </footer>
  );
}
