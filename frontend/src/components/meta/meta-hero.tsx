import Link from "next/link";

export function MetaHero() {
  return (
    <section className="meta-hero" aria-labelledby="meta-hero-title">
      <div className="meta-hero__soft" aria-hidden="true" />
      <div className="meta-hero__band">TG ECET • Diploma engineering</div>
      <h1 className="meta-hero__title" id="meta-hero-title">
        Plan your <em>TG ECET</em> study time
      </h1>
      <p className="meta-hero__subtitle">
        Split your budget by exam weight, browse the syllabus archive, and
        practise past-paper questions — built for TG ECET diploma students.
      </p>
      <div className="meta-hero__ctas">
        <Link href="/" className="meta-button meta-button--primary">
          Open study planner
        </Link>
        <Link href="/exams" className="meta-button meta-button--secondary">
          Browse exam library
        </Link>
      </div>
    </section>
  );
}
