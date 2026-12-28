import archive from "./archive.json";
import world from "./world.json";
import type { Paper } from "./library";

const papers: Paper[] = [...archive, ...world].sort((a, b) => b.year - a.year);
export default papers;
