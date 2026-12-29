import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { api, post, saveLanguage } from "./api.js";
import { continueAsGuest, judgeShelf, signIn, signOut, start } from "./auth.js";
import Game from "./Game.jsx";
import Guide from "./Guide.jsx";
import Home from "./Home.jsx";
import JudgeGuide from "./JudgeGuide.jsx";
import Landing from "./Landing.jsx";
import Learning from "./Learning.jsx";
import Logo from "./Logo.jsx";
import { forget, identify } from "./track.js";
import useBack from "./useBack.js";
import Welcome from "./Welcome.jsx";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined: still checking
  const [data, setData] = useState(null);
  const [learningId, setLearningId] = useState(null);
  const [playing, setPlaying] = useState(null); // {chapterId, number}
  const [error, setError] = useState("");
  // Without sign-in (on your own computer) the home page shows until you press start.
  const [started, setStarted] = useState(() => localStorage.getItem("started") === "yes");

  // A reply can land after sign-out has cleared the data: then there is nothing to update.
  const edit = (update) => setData((d) => d && update(d));

  useEffect(() => { start(setUser).catch((e) => setError(e.message)); }, []);

  useEffect(() => {
    setData(null);
    setLearningId(null);
    setPlaying(null);
    if (user === null) forget(); // signed out
    if (!user) return;
    // The judge's login was pressed: fill this new account with the ready-made books first.
    const asked = localStorage.getItem("judge");
    localStorage.removeItem("judge");
    (asked ? post("/api/judge", {}).catch((e) => setError(e.message)) : Promise.resolve())
      // Fill in only what the profile lacks, so a name the student typed is never overwritten.
      .then(() => api("/api/me"))
      .then(({ profile }) => {
        const missing = {};
        if (!user.local && !profile.name && !["Guest", "Learner"].includes(user.name)) missing.name = user.name;
        if (user.email && user.email !== profile.email) missing.email = user.email;
        return post("/api/me", missing, "PUT");
      })
      .then(() => api("/api/me"))
      .then((me) => {
        if (me.profile.language) localStorage.setItem("lang", me.profile.language);
        identify(me.profile.uid, { plan: me.profile.plan, language: me.profile.language, guest: !!(user.guest || user.local) });
        setData(me);
      })
      .catch((e) => setError(e.message));
  }, [user?.name, user?.email, user?.local, user?.guest, user?.unverified]);

  // Came from "Do this with your own book": keep that language and open a place to add the chapter.
  useLayoutEffect(() => {
    const pick = localStorage.getItem("pick");
    if (!pick || !data || (user.local && !started)) return;
    localStorage.removeItem("pick");
    (async () => {
      if (!data.profile.language) {
        edit((d) => ({ ...d, profile: { ...d.profile, language: pick } }));
        await saveLanguage(pick);
      }
      if (data.learnings.length) return;
      const made = await post("/api/learnings", { title: "My book" });
      edit((d) => ({ ...d, learnings: [...d.learnings, made] }));
      setLearningId(made.id);
    })().catch((e) => setError(e.message));
  }, [!!data, started]);

  // Without sign-in there is no account to leave: go back to the home page, keeping the work.
  const leave = user?.local ? () => { localStorage.removeItem("started");
    if (localStorage.getItem("judgeUser")) { localStorage.removeItem("judgeUser"); window.location.reload(); }
    setStarted(false); window.scrollTo(0, 0); } : signOut;

  const change = useCallback((id, update) => {
    edit((old) => ({ ...old, learnings: old.learnings.map((l) => (l.id === id ? update(l) : l)) }));
  }, []);

  const today = () => edit((old) => ({ ...old, activity: [...old.activity, Date.now() / 1000] }));

  const learning = data?.learnings.find((l) => l.id === learningId);
  const chapter = learning?.chapters.find((c) => c.id === playing?.chapterId);
  useBack(!!learning, () => setLearningId(null));
  useBack(!!chapter, () => setPlaying(null));

  const finish = useCallback(async () => {
    const { chapterId, number } = playing;
    try {
      await post(`/api/learnings/${learningId}/chapters/${chapterId}/lessons/${number}/done`, {});
      change(learningId, (l) => ({
        ...l,
        chapters: l.chapters.map((c) => (c.id === chapterId ? { ...c, done: { ...c.done, [number]: true } } : c)),
      }));
      today();
    } catch (e) {
      setError(e.message);
    }
  }, [learningId, playing, change]);

  const explained = (number, score) => today() || change(learningId, (l) => ({
    ...l,
    chapters: l.chapters.map((c) => (c.id === playing?.chapterId ? { ...c, explained: { ...c.explained, [number]: score } } : c)),
  }));

  if (chapter) {
    const next = playing.number + 1;
    return <Game key={`${chapter.id}-${playing.number}`} learningId={learningId} chapter={chapter} number={playing.number}
                 onScore={explained}
                 done={!!chapter.done[playing.number]} onDone={finish} onBack={() => setPlaying(null)}
                 onNext={next < chapter.lessons.length ? () => setPlaying({ chapterId: chapter.id, number: next }) : null} />;
  }

  if (user === null || (user?.local && !started)) {
    const begin = () => {
      if (user) {
        localStorage.setItem("started", "yes");
        setStarted(true);
        window.scrollTo(0, 0);
      } else signIn().catch((e) => setError(e.message));
    };
    const judge = async () => {
      localStorage.removeItem("pick");
      localStorage.removeItem("judgeTried"); // a new visit starts the checklist again, with Anu muted
      localStorage.removeItem("judgeVoice");
      localStorage.setItem("guide", "done"); // the tour starts by adding a book; a judge has three (Help restarts it)
      try {
        if (!user) {
          localStorage.setItem("judge", "yes"); // copied once the new account exists
          return await continueAsGuest();
        }
        if (!localStorage.getItem("judgeUser")) localStorage.setItem("judgeUser", crypto.randomUUID());
        await post("/api/judge", {});
        localStorage.setItem("started", "yes");
        window.location.reload();
      } catch (e) {
        localStorage.removeItem("judge");
        setError(e.message);
      }
    };
    return (
      <main>
        <Logo />
        <Landing action={user ? "Start learning" : "Continue with Google"} onStart={begin} error={error} onJudge={judgeShelf ? judge : undefined}
                 onGuest={user ? undefined : () => continueAsGuest().catch((e) => setError(e.message))} />
      </main>
    );
  }

  // First login: ask for their language before anything else.
  if (data && !data.profile.language) {
    return <Welcome name={user.guest || user.local ? "" : user.name}
                    onDone={(language) => edit((d) => ({ ...d, profile: { ...d.profile, language } }))} />;
  }

  return (
    <main>
      <Logo />
      {error && <p className="status" role="alert">{error}</p>}
      {(user === undefined || (user && !data)) && !error && <p className="status">Loading…</p>}
      {data && !learning && (
        <Home user={user} profile={data.profile} plan={data.plan} learnings={data.learnings} activity={data.activity}
              onProfile={(changes) => edit((d) => ({ ...d, profile: { ...d.profile, ...changes } }))}
              onActivity={(activity) => edit((d) => ({ ...d, activity }))}
              onOpen={setLearningId} onSignOut={leave}
              onCreated={(l) => { edit((d) => ({ ...d, learnings: [...d.learnings, l] })); setLearningId(l.id); }} />
      )}
      {learning && (
        <Learning learning={learning} onBack={() => setLearningId(null)}
                  onChapter={(c) => change(learning.id, (l) => ({ ...l, chapters: [...l.chapters, c] }))}
                  onPlay={(chapterId, number) => setPlaying({ chapterId, number })}
                  onScore={(chapterId, number, score) => today() || change(learning.id, (l) => ({
                    ...l,
                    chapters: l.chapters.map((c) => (c.id === chapterId ? { ...c, explained: { ...c.explained, [number]: score } } : c)),
                  }))} />
      )}
      {data && (data.plan.name === "judge" ? <JudgeGuide /> : <Guide />)}
    </main>
  );
}
