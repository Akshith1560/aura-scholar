import Link from "next/link";

const tabs = [
  { href: "/", label: "Planner" },
  { href: "/exams", label: "Exam library" },
  { href: "/studio", label: "Tutor studio" },
];

export function MetaNavbar() {
  return (
    <nav className="meta-navbar" aria-label="Main navigation">
      <div className="meta-navbar__surface">
        <div className="meta-navbar__wrap">
          <div className="meta-navbar__inner">
            <div className="meta-navbar__left">
              <Link
                href="/"
                className="meta-navbar__brand"
                title="Aura Scholar"
              >
                <span aria-hidden="true">▹</span> Aura Scholar
              </Link>
              <div className="meta-navbar__tabs">
                {tabs.map((t) => (
                  <Link
                    key={t.label}
                    href={t.href}
                    className="meta-navbar__tab"
                  >
                    {t.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="meta-navbar__right">
              <span className="meta-navbar__search">
                <span aria-hidden="true">&#8226;</span>
                <input
                  className="meta-navbar__search-input"
                  type="search"
                  placeholder="Search exams, syllabus, practice"
                  aria-label="Search Aura Scholar"
                  spellCheck={false}
                />
              </span>
              <button
                className="meta-navbar__icon"
                aria-label="Account"
                title="Account"
                type="button"
              >
                <span aria-hidden="true">&#8504;</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
