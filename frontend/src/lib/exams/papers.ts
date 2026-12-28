import nsc from "./nsc.json";
import regional from "./regional.json";
import atlantic from "./atlantic.json";
import olympiads from "./olympiads.json";
import pacific from "./pacific.json";
import archive from "./archive.json";
import world from "./world.json";
import type { Paper } from "./library";

const papers: Paper[] = [
  ...archive,
  ...world,
  ...pacific,
  ...olympiads,
  ...atlantic,
  ...regional,
  ...nsc,
].sort((a, b) => b.year - a.year);
export default papers;
