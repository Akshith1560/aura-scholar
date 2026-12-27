import papers from "../../../lib/exams/archive.json";
import { searchPapers } from "../../../lib/exams/library";
export function GET(request: Request) {
  return Response.json(searchPapers(papers, new URL(request.url).searchParams));
}
