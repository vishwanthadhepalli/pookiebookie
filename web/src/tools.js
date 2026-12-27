// The learning tools, grouped by what the student wants to do.
export const GROUPS = [
  ["Understand it", [["interact", "LearnInteract"], ["myway", "Read my way"]]],
  ["Visualize it", [["mindmap", "Mindmap"], ["comic", "Comic"], ["video", "Video"], ["reel", "ReelLearn"]]],
  ["Remember it", [["cards", "Cards"], ["paper", "Pen & Paper"], ["answer", "Model answer"]]],
];
export const TOOLS = GROUPS.flatMap(([, tools]) => tools);
