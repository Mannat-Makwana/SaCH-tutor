import { useEffect, useRef, useState } from 'react';
import { Icon, Sheet, Stitch, StitchPath } from '../components/ui.jsx';
import { chapterOr } from '../lib/content.js';
import { countWords, createPageTimer, expectedSeconds, isOver, shouldOffer } from '../lib/strugglePolicy.js';
import { getProgress, queueFor, updateProgress } from '../lib/store.js';

// Checks offered this session, so going to Help and back doesn't offer again.
const offeredKey = (sid) => `sach.offered.${sid}`;
const getOffered = (sid) => {
  try { return JSON.parse(sessionStorage.getItem(offeredKey(sid))) || {}; } catch { return {}; }
};
const markOffered = (sid, pageId) => {
  try { sessionStorage.setItem(offeredKey(sid), JSON.stringify({ ...getOffered(sid), [pageId]: true })); } catch { /* ignore */ }
};

export function ExampleBox({ example }) {
  return (
    <section className="example" aria-label="Try it step by step">
      <span className="example-label">Try it step by step</span>
      <p className="example-problem">{example.problem}</p>
      <ol className="steps">
        {example.steps.map((s, i) => (
          <li key={i}><span className="n">{i + 1}</span><span>{s}</span></li>
        ))}
      </ol>
      <p className="example-answer">{example.answer}</p>
    </section>
  );
}

export default function Reader({ profile, params, go }) {
  const chapter = chapterOr(params.chapter);
  const pages = chapter.chapter.pages;
  const index = Math.max(0, Math.min(Number(params.page) || 0, pages.length - 1));
  const page = pages[index];
  const mode = profile?.class?.timerMode || 'demo';
  const exampleText = page.example ? [page.example.problem, ...page.example.steps, page.example.answer] : [];
  const expected = expectedSeconds({ mode, demoSeconds: profile?.class?.demoSeconds, words: countWords([page.title, ...page.paragraphs, ...exampleText]) });
  const [sheet, setSheet] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const timer = useRef(null);
  const recorded = useRef(false);
  const progress = getProgress(profile?.studentId);
  const q = queueFor(profile);

  const log = (type, payload = {}) => q?.enqueue({ type, page_id: page.id, topic_id: page.topicId, payload });

  const recordTime = () => {
    if (recorded.current || !timer.current) return;
    recorded.current = true;
    const s = timer.current.visibleSeconds();
    log('page_time', { visible_seconds: s, expected_seconds: expected, over: isOver(s, expected), mode });
    updateProgress(profile.studentId, (p) => ({ ...p, lastChapter: chapter.id, lastPageBy: { ...p.lastPageBy, [chapter.id]: index }, pagesRead: { ...p.pagesRead, [page.id]: true } }));
  };

  useEffect(() => {
    if (!profile) return undefined;
    timer.current = createPageTimer();
    timer.current.start(document.visibilityState === 'visible');
    recorded.current = false;
    updateProgress(profile.studentId, (p) => ({ ...p, lastChapter: chapter.id, lastPageBy: { ...p.lastPageBy, [chapter.id]: index } }));
    const onVis = () => timer.current.setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    const tick = setInterval(() => {
      const offer = shouldOffer({
        visibleSeconds: timer.current.visibleSeconds(),
        expected,
        alreadyOffered: Boolean(getOffered(profile.studentId)[page.id]),
        topicMastered: getProgress(profile.studentId).topics[page.topicId] === 'got'
      });
      if (offer) {
        markOffered(profile.studentId, page.id);
        log('check_offered', { seconds_at_offer: timer.current.visibleSeconds(), expected_seconds: expected, mode });
        setSheet(true);
      }
    }, 1000);
    return () => {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', onVis);
      window.speechSynthesis?.cancel();
      recordTime();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.id]);

  useEffect(() => {
    if (!profile) go('readers', {}, { replace: true });
  }, [profile, go]);
  if (!profile) return null;

  const speak = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance([page.title, ...page.paragraphs, ...exampleText].join('. '));
    u.lang = 'en-IN';
    u.rate = 0.9;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(u);
    setSpeaking(true);
  };

  const toChapters = () => go('subject', { subject: chapter.subjectId }, { replace: true });
  const toPage = (i) => {
    recordTime();
    if (i < 0) return toChapters();
    if (i >= pages.length) {
      updateProgress(profile.studentId, (p) => ({ ...p, finished: { ...p.finished, [chapter.id]: true } }));
      return go('review', { chapter: chapter.id }, { replace: true });
    }
    go('reader', { chapter: chapter.id, page: i }, { replace: true });
  };
  const accept = () => {
    log('check_accepted');
    go('check', { chapter: chapter.id, page: index });
  };
  const decline = () => {
    log('check_declined');
    setSheet(false);
    setDeclined(true);
  };

  return (
    <>
      <header className="topbar" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6, padding: '6px 16px 12px 8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" className="iconbtn" aria-label="Back to chapters" onClick={() => { recordTime(); toChapters(); }}>
            <Icon name="back" />
          </button>
          <span className="title">{chapter.subjectName}, {chapter.chapter.title}</span>
          <span className="chip mitti">Page {index + 1} of {pages.length}</span>
        </div>
        <div style={{ paddingLeft: 12 }}>
          <StitchPath total={pages.length} current={index} done={pages.map((p) => Boolean(progress.pagesRead[p.id]))} />
        </div>
      </header>

      <main className="screen reading">
        <h1 className="page-title">{page.title}</h1>
        {page.paragraphs.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
        {page.example && <ExampleBox example={page.example} />}
      </main>

      <footer className="bottombar">
        <div className="row">
          <button type="button" className="btn pill" onClick={speak} aria-pressed={speaking}>
            <Icon name={speaking ? 'stop' : 'speak'} size={18} /> {speaking ? 'Stop' : 'Read aloud'}
          </button>
          <button type="button" className="btn pill" onClick={() => go('doubt', { chapter: chapter.id, page: index })}>
            <Icon name="chat" size={18} /> Ask a doubt
          </button>
        </div>
        {declined && !sheet && (
          <button type="button" className="btn pill haldi" onClick={() => setSheet(true)}>
            Quick check is ready when you are
          </button>
        )}
        <div className="row">
          <button type="button" className="btn" onClick={() => toPage(index - 1)}>Back</button>
          <button type="button" className="btn primary" onClick={() => toPage(index + 1)}>
            {index === pages.length - 1 ? 'Finish chapter' : 'Next page'}
          </button>
        </div>
      </footer>

      {sheet && (
        <Sheet label="Quick check" onClose={decline}>
          <Stitch />
          <h2 style={{ fontSize: 26, fontWeight: 700 }}>Taking your time? That's good.</h2>
          <p style={{ fontSize: 18 }}>Chottu has 2 quick questions about this page. Want to try them?</p>
          <button type="button" className="btn primary big" onClick={accept} autoFocus>Yes, let's try</button>
          <button type="button" className="btn" onClick={decline}>Keep reading</button>
        </Sheet>
      )}
    </>
  );
}
