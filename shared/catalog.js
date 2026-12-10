// Builds one lookup over every chapter. Pure: the caller loads the JSON files
// (Vite on the phone, fs on the server) and passes them in by file name.

export function pageText(page) {
  const ex = page.example ? ` Example: ${page.example.problem} ${page.example.steps.join(' ')} Answer: ${page.example.answer}` : '';
  return `${page.title}\n${page.paragraphs.join(' ')}${ex}`;
}

export function buildCatalog(catalog, files) {
  const chapters = [];
  const subjects = catalog.subjects.map((s) => {
    const list = s.chapters.map((file, i) => {
      const data = files[file];
      if (!data) throw new Error(`Missing chapter file ${file}`);
      const ch = { ...data, id: data.chapter.id, subjectId: s.id, subjectName: s.name, number: i + 1 };
      chapters.push(ch);
      return ch;
    });
    return { id: s.id, name: s.name, chapters: list };
  });

  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const pageById = new Map();
  const topicById = new Map();
  for (const c of chapters) {
    c.chapter.pages.forEach((page, index) => pageById.set(page.id, { chapter: c, page, index }));
    for (const topic of c.topics) topicById.set(topic.id, { chapter: c, topic });
  }

  return {
    grade: catalog.grade,
    subjects,
    chapters,
    defaultChapterId: chapters[0].id,
    getChapter: (id) => chapterById.get(id) || null,
    findPage: (id) => pageById.get(id) || null,
    findTopic: (id) => topicById.get(id) || null,
    chapterText: (c) => c.chapter.pages.map((p, i) => `PAGE ${i + 1}: ${pageText(p)}`).join('\n\n')
  };
}
