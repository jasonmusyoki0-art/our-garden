/* The pages that existed before (letters, voice notes, questions, albums, calendar) now live inside their areas. */
(function () {
  const T = LN.tools;
  T.register({ id: "letters", area: "love", icon: "💌", name: "Letters & Open When", desc: "Daily letters, love letters and envelopes to open later", group: "Write", order: 1, title: false, render: (r) => LN.views.letters.render(r) });
  T.register({ id: "voice", area: "love", icon: "🎙️", name: "Voice Letters", desc: "Record and send audio letters", group: "Write", order: 3, title: false, render: (r) => LN.views.voice.render(r) });
  T.register({ id: "questions", area: "love", icon: "💭", name: "Ask Me Anything & Daily Question", desc: "Questions to answer together", group: "Talk", order: 5, title: false, render: (r) => LN.views.questions.render(r) });
  T.register({ id: "albums", area: "memory", icon: "🖼️", name: "Albums & Uploads", desc: "Photos, videos and albums", group: "Keep", order: 1, title: false, render: (r) => LN.views.memories.render(r) });
  T.register({ id: "calendar", area: "adventures", icon: "📅", name: "Date Planner & Calendar", desc: "Plan dates and keep our days", group: "Plan", order: 1, title: false, render: (r) => LN.views.calendar.render(r) });
})();
