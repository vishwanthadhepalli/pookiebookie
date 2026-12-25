// Progress lives in this browser: {"<chapterId>:<lessonNumber>": true}
export const load = () => JSON.parse(localStorage.getItem("progress") || "{}");
export const save = (progress) => localStorage.setItem("progress", JSON.stringify(progress));
export const doneIn = (chapter, progress) =>
  chapter.lessons.filter((_, i) => progress[`${chapter.id}:${i}`]).length;
