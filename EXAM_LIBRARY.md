# Exam library

Visit /exams or choose Browse exam library on the home page. This library works without an account, API credentials or PostgreSQL. The main planner and signed-in catalogue retain their TG ECET syllabus and timing rules.

## Coverage on 2026-12-28

The 16 practice tracks share 48 distinct questions. There are 26 original items and 22 adapted examples. An adapted example links to its source. Original questions are labeled. Each has a quick method, answer and worked explanation. For arithmetic practice, the six mental maths techniques each offer 19 examples. The shortcut explains the conditions for using it.

The archive indexes 3,942 primary document links, including eight SAT practice tests. A document can be one subject, shift or language version. These counts do not represent unique exam sittings or locally reproduced questions. The app provides question navigation for 111 GATE papers with consecutive numbers 1–65. Of those 7,215 entries, 7,156 have automatic response checks, 58 are marked MTA and one requires manual checking. Key and page extraction is mechanical. The linked paper and official key take precedence. In particular, a matching key does not establish that a student used a valid method.

| Collection | Source |
| --- | --- |
| Civil services, NDA, CDS and other commission examinations | [UPSC papers](https://upsc.gov.in/examinations/previous-question-papers) and [archives](https://upsc.gov.in/examinations/previous-question-papers/archives) |
| GATE | [IIT Guwahati downloads](https://gate2026.iitg.ac.in/download.html) |
| AP EAPCET | [APSCHE 2026 papers with preliminary keys](https://cets.apsche.ap.gov.in/EAPCET/Eapcet/EAPCET_ExamPapers.aspx) |
| JEE Main | [NTA question papers](https://jeemain.nta.nic.in/question-papers/) |
| JEE Advanced and earlier IIT-JEE | [Official paper archive](https://jeeadv.ac.in/archive.html) |
| SAT | [College Board practice material](https://satsuite.collegeboard.org/practice/practice-tests/paper) |
| TG ECET | [2025 archive](https://admission.aglasem.com/ts-ecet-2025-question-paper/) |
| SSC CGL, RRB NTPC, IBPS PO, NEET and AIPMT | Career Power [SSC](https://www.careerpower.in/ssc-cgl-previous-year-question-paper.html), [RRB](https://www.careerpower.in/rrb-ntpc-previous-year-question-papers.html), [IBPS](https://www.careerpower.in/ibps-po-previous-year-question-paper.html), [NEET](https://www.careerpower.in/neet-previous-year-question-paper.html) |
| CAT | [2IIM](https://online.2iim.com/CAT-question-paper/) |
| TG EAPCET | [CollegeDekho](https://www.collegedekho.com/exam/ts-eamcet/previous-year-question-papers) |

All 16 tracks have links. The 672 additions include 549 third-party copies, 87 similar practice documents and 36 memory-based documents. Labels and years are derived from publisher listings and filenames and may reflect recruitment years. Verify individual copies against the exam authority. The paper type filter can isolate practice material, memory-based questions, third-party copies or interactive checks. The AP and TG EAPCET tracks focus on engineering. The UPSC practice track focuses on Civil Services prelims. Paper coverage varies by year. The app does not automatically ingest new releases. External links can move or expire.

## International archive pilot

Choose Paper archive and filter by the country of the organizer. A country entry does not establish national coverage. The US collection includes SAT practice tests and administered physics papers. EGMO is grouped under Europe with the host shown for each edition. New entries are external links without locally graded questions.

| Organizer and listing | Years represented | Papers | Related links |
| --- | --- | ---: | --- |
| Brazil · [Inep ENEM](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos) | 1998–2026 | 389 | 336 answer key links |
| United Kingdom · [Oxford MAT](https://www.maths.ox.ac.uk/study-here/undergraduate-study/maths-admissions-test) | 2007–2025 | 19 | 19 solution documents |
| Canada · [Waterloo Beaver Computing Challenge](https://cemc.uwaterloo.ca/resources/past-contests) | 2023–2026 | 10 | 10 solution documents |

To reproduce the first batch, save the Oxford and Waterloo landing pages as mat and cemc in a local directory. Save each Inep yearly page as br/YYYY under it. Run `python scripts/index_world.py /path/to/directory > /tmp/candidates.json`. Review differences against frontend/src/lib/exams/world.json before updating it. Retain older records when rolling listings change. Never replace a full history with a single page. The parser pairs matching contest filenames and groups ENEM papers with keys from the same listing block and year. It skips ambiguous groups. A 2012 listing pointed to a 2011 key and that key is excluded.

Only the first Waterloo page is indexed. The Oxford list excludes specimens and supplementary papers. ENEM includes booklet variants and resits. Sample 2025 Oxford and Waterloo paper and solution PDFs opened. The sampled Inep PDF host returned HTTP 503 during review. Use the linked year page if a download fails. Individual links and contents require further review.

## Asia and Oceania

- [Study in Japan](https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/examination.html) lists 72 MEXT scholarship papers from 2022–2025. They reference 26 distinct answer documents. Some keys cover multiple subjects.
- [VCAA](https://www.vcaa.vic.edu.au/assessment/vce/examination-specifications-past-examinations-and-examination-reports/mathematical-methods) provides the Victorian VCE archive. The first batch contains 58 papers across six subjects from selected years between 2003 and 2024. Each row links to its subject listing.
- The 130 paper URLs and 26 answer URLs returned PDF headers during inspection. This checks file type only. Another 224 Australian candidates need rechecking after access failures, including maintenance responses. Assessment reports are excluded. Filter by Published answer key or Worked solution document across the entire archive.

Save the Japanese page as ap-jp and each Australian page as vce-SLUG using AU and SUBJECTS in scripts/index_pacific.py. Run `python scripts/index_pacific.py /path/to/listings --verify > /tmp/pacific.json`. Omit --verify for all candidates. Review changes before updating frontend/src/lib/exams/pacific.json. Availability can change. Run `backend/.venv/bin/python -m pytest scripts/test_index_pacific.py` for grouping and filtering checks.

## Science olympiads and junior mathematics

- [HBCSE](https://olympiads.hbcse.tifr.res.in/how-to-prepare/past-papers/) contributes 79 Indian National Olympiad papers across astronomy, biology, chemistry, junior science and physics from selected years between 2008 and 2025. The importer matches subject and year within a single table row. It skips mismatched identifiers, including IOQ Part II variants, and excludes blank answer booklets.
- [University of Otago](https://www.maths.otago.ac.nz/jmc/previous/) contributes 14 New Zealand Junior Mathematics Competition papers. The app flags the publisher’s 2023 Q8(b) solution error and 2007 omissions. Four multiple-choice adaptations of the 2025 paper's first four problems include shortcuts and explanations. Original open-response scoring does not apply.
- These 93 papers reference 72 distinct solution documents and one answer key. English and Hindi versions sometimes share solutions. All 166 distinct URLs returned PDF headers during the initial check. This does not validate every solution.

Save the two official listings as hbc2 and otago in a local directory. Run `python scripts/index_olympiads.py /path/to/listings --verify > /tmp/olympiads.json` and review differences against frontend/src/lib/exams/olympiads.json. Test with `backend/.venv/bin/python -m pytest scripts/test_index*.py`.

## Europe and North America

- [AAPT](https://www.aapt.org/physicsteam/PT-exams.cfm) contributes 42 US physics competition papers from 2008–2026, with 39 solution documents and three answer files. The archive includes F=ma variants and USAPhO rounds. The importer requires paired links from the same list entry and skips training camp material.
- [European Girls’ Mathematical Olympiad](https://www.egmo.org/egmos/) contributes two days per year from 2012–2026. Select Paper language to open an edition in another language. The 930 alternate links are excluded from the primary document count. Twelve editions have shared solution documents. The importer found no matching solutions.pdf for 2012, 2014 and 2019.
- The 72 primary papers, 51 distinct solution files and three answer files returned PDF headers. Alternate language links are taken from the official edition pages. Only the two 2025 French papers were sampled among those translations.

Save the AAPT listing as eu-usa and the EGMO edition pages as egmo1 through egmo15. Run `python scripts/index_atlantic.py /path/to/listings --verify > /tmp/atlantic.json`. Compare with frontend/src/lib/exams/atlantic.json before updating. The optional check covers the primary documents and associated answers. Use the existing importer test command above.

## Türkiye, South Africa and Brazil

The regional importer adds 155 papers, 95 solution documents, three answer keys and 22 alternate language files. All 275 distinct document URLs in this batch returned PDF headers. This verifies file type only. The archive search accepts unaccented names such as tubitak and olimpiada.

| Publisher | Selected years | Primary papers | Selection |
| --- | --- | ---: | --- |
| [TÜBİTAK](https://bilimolimpiyatlari.tubitak.gov.tr/tr/gecmis-sinav-sorulari) | 2018–2026 | 112 | Turkish science olympiads. Match separate solutions by subject, stage and year. |
| [South African Mathematics Foundation](https://www.samf.ac.za/en/kangaroo-questions-and-answers) | 2024–2026 | 15 | Kangaroo divisions. Group translations by division and year. Eight alternate links failed the checks and were excluded. |
| [Olimpíada Brasileira de Matemática](https://www.obm.org.br/como-se-preparar/provas-e-gabaritos/) | 2020–2026 | 28 | Selected Portuguese papers at four levels. No separate answer links in this batch. |

Save the three listings under south-tr, za-kangaroo-questions-and-answers and south-br2 respectively. Run `python scripts/index_regional.py /path/to/listings --verify > /tmp/regional.json`. Review changes against frontend/src/lib/exams/regional.json before updating. The verifier checks translations as well as primary documents. Do not discard historical records solely because a server is temporarily unavailable.

## South African National Senior Certificate

The Department of Basic Education November listings for [2017](https://www.education.gov.za/Home/2017NSCNovemberpastpapers.aspx), [2023](https://www.education.gov.za/Curriculum/NationalSeniorCertificate(NSC)Examinations/2023NSCNovemberpastpapers.aspx) and [2024](https://www.education.gov.za/2024NSCNovemberpastpapers.aspx) supply 44 selected paper pairs. Each archive entry groups English and Afrikaans. Choose Marking guidelines in Paper type to find them. Switching language also selects the corresponding marking guide, blank answer book and addendum when listed.

All 179 included URLs returned PDF headers. These comprise 88 question papers, 67 marking guides including shared bilingual guides, 14 blank books and 10 addenda. Four pairs failed document checks. One 2023 Mathematical Literacy pair was excluded because the same URL appeared as both paper and addendum. The four worked multiple-choice adaptations use 2024 Mathematics Paper 1, page 3, questions 1.1.1–1.1.3 and 2.1.1. They do not reproduce the original marking scheme.

Save the three annual pages as nsc-YYYY and run `python scripts/index_nsc.py /path/to/listings --verify > /tmp/candidates.json`. Compare against frontend/src/lib/exams/nsc.json. The importer matches documents within one subject section, paper number and language. Verification checks file signatures only. Review access failures and changes before publishing.

## Explain a pasted problem

In live mode sign in at /studio, then open /exams and choose Solve a question from any exam. Enter the exam and up to 5,000 characters of question text including options. POST /api/v1/tutor/paper-solution sends those fields and tutoring instructions to the configured model. The endpoint does not fetch URLs or save chat history. Provider retention policies apply. Generated answers can be wrong. Demo mode keeps worked examples and key checks available without a provider.

## Add material

For personal use, download the [example](frontend/public/practice-pack.json) from the library, edit the JSON, and load it under Practice with your own question file. Use an HTTPS source and unique positive question numbers. Each question needs a topic, stem, 2–8 distinct options, a zero-based answer, shortcut and solution. The importer accepts up to 1,000 questions and 3 MB per file. It validates structure only. The browser discards the data on reload. Opening a source link sends a request to that external site.

For public material, review provenance and reuse rights before publication. Edit tracks.json and questions.json under frontend/src/lib/exams. Add public paper metadata to archive.json with exam ID, year, title, HTTPS URL and optional key URL. The server endpoint /exams/archive accepts country, exam, year, q, kind and offset. It returns at most 15 papers. Do not put private student uploads in this directory.

To rebuild GATE metadata, extract individual PDFs locally with pdftotext -layout. Name paper files BASENAME.txt and answer files key-YEAR-FILENAME.pdf.txt. Run the following from the repository root, then inspect changed maps, section variants and answer keys before committing.

```sh
python scripts/index_gate.py /path/to/local-text
git diff --stat
(cd frontend && pnpm typecheck && pnpm lint && pnpm test:unit && pnpm build && pnpm test:e2e)
```

The indexer skips missing paper files. Ambiguous numbering and scanned papers need manual review. It retains unsupported answers as null when a complete numbered key exists. No external PDFs are bundled.
