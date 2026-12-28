import papers from "../../../lib/exams/papers";
import { searchPapers } from "../../../lib/exams/library";
export function GET(request: Request) {
  return Response.json(searchPapers(papers, new URL(request.url).searchParams));
}
