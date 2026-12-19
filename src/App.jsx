
import { useEffect, useState } from "react";
import { supabase } from "./lib/clientSecret.js";
import "./App.css";

const questions = [
  {
    question: "Which language is used with React?",
    options: ["Python", "JavaScript", "PHP", "C++"],
    answer: "JavaScript"
  },
  {
    question: "What does HTML stand for?",
    options: [
      "Hyper Text Markup Language",
      "High Text Machine Language",
      "Home Tool Markup Language",
      "Hyper Transfer Main Language"
    ],
    answer: "Hyper Text Markup Language"
  },
  {
    question: "Which method adds an item to an array?",
    options: ["push()", "pop()", "shift()", "slice()"],
    answer: "push()"
  },
  {
    question: "Which hook is used for React state?",
    options: ["useEffect", "useState", "useRef", "useMemo"],
    answer: "useState"
  },
  {
    question: "Which database does ClassPulse use?",
    options: ["MongoDB", "MySQL", "Supabase", "Firebase"],
    answer: "Supabase"
  }
];

const NAV = [
  ["dashboard", "▦", "Dashboard"],
  ["todos", "✓", "My Todos"],
  ["quiz", "✎", "Quiz Challenge"],
  ["math", "∑", "Math Game"],
  ["notes", "▤", "My Notes"],
  ["feedback", "✉", "Class Feedback"],
  ["progress", "↗", "My Progress"]
];

const PAGE_TITLES = Object.fromEntries(NAV.map(([id, , title]) => [id, title]));

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short"
  });
}

function App() {
  const [user, setUser] = useState(null);
  const [authName, setAuthName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState("dashboard");
  const [profile, setProfile] = useState(null);
  const [todos, setTodos] = useState([]);
  const [notes, setNotes] = useState([]);
  const [scores, setScores] = useState([]);
  const [feedback, setFeedback] = useState([]);

  const [todoTitle, setTodoTitle] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [feedbackSubject, setFeedbackSubject] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");

  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const [mathQuestion, setMathQuestion] = useState(null);
  const [mathAnswer, setMathAnswer] = useState("");
  const [mathResult, setMathResult] = useState("");
  const [mathPoints, setMathPoints] = useState(0);

  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setTodos([]);
      setNotes([]);
      setScores([]);
      setFeedback([]);
      setProfile(null);
    }
  }, [user]);

  async function loadData() {
    const studentKey = user?.id;
    if (!studentKey) return;

    const results = await Promise.all([
      supabase.from("students").select("*").eq("id", studentKey).maybeSingle(),
      supabase.from("todos").select("*").eq("student_id", studentKey).order("created_at", { ascending: false }),
      supabase.from("notes").select("*").eq("student_id", studentKey).order("created_at", { ascending: false }),
      supabase.from("quiz_scores").select("*").eq("student_id", studentKey).order("created_at", { ascending: false }),
      supabase.from("class_feedback").select("*").eq("student_id", studentKey).order("created_at", { ascending: false })
    ]);

    const [p, t, n, s, f] = results;

    const firstError = results.find((result) => result.error)?.error;
    if (firstError) {
      showNotice(firstError.message);
      return;
    }

    if (p.data) setProfile(p.data);
    if (t.data) setTodos(t.data);
    if (n.data) setNotes(n.data);
    if (s.data) setScores(s.data);
    if (f.data) setFeedback(f.data);
  }

  async function handleAuth(e) {
    e.preventDefault();
    setAuthMessage("");

    const cleanName = authName.trim();
    const cleanStudentId = studentId.trim();

    if (!cleanName || !cleanStudentId) {
      setAuthMessage("Enter your full name and student ID.");
      return;
    }

    if (!/^[a-zA-Z0-9_-]{3,40}$/.test(cleanStudentId)) {
      setAuthMessage("Student ID must be 3-40 characters (letters, numbers, _ or -).");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("students")
      .upsert(
        { id: cleanStudentId, full_name: cleanName },
        { onConflict: "id" }
      )
      .select()
      .single();

    setLoading(false);

    if (error) {
      setAuthMessage(error.message);
      return;
    }

    setProfile(data);
    setUser({ id: data.id, full_name: data.full_name });
    setAuthName(data.full_name);
    setStudentId(data.id);
  }

  function logout() {
    setUser(null);
    setPage("dashboard");
    setAuthMessage("");
  }

  function showNotice(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 3000);
  }

  async function addTodo(e) {
    e.preventDefault();

    if (!todoTitle.trim()) return;

    const { error } = await supabase.from("todos").insert({
      title: todoTitle.trim(),
      student_id: user.id
    });

    if (error) showNotice(error.message);
    else {
      setTodoTitle("");
      loadData();
      showNotice("Task added successfully.");
    }
  }

  async function toggleTodo(item) {
    const { error } = await supabase
      .from("todos")
      .update({ completed: !item.completed })
      .eq("id", item.id);

    if (error) showNotice(error.message);
    else loadData();
  }

  async function deleteTodo(id) {
    const { error } = await supabase
      .from("todos")
      .delete()
      .eq("id", id);

    if (error) showNotice(error.message);
    else loadData();
  }

  async function addNote(e) {
    e.preventDefault();

    if (!noteTitle.trim()) return;

    const { error } = await supabase.from("notes").insert({
      title: noteTitle.trim(),
      content: noteContent,
      student_id: user.id
    });

    if (error) showNotice(error.message);
    else {
      setNoteTitle("");
      setNoteContent("");
      loadData();
      showNotice("Note saved.");
    }
  }

  async function deleteNote(id) {
    const { error } = await supabase
      .from("notes")
      .delete()
      .eq("id", id);

    if (error) showNotice(error.message);
    else loadData();
  }

  async function submitFeedback(e) {
    e.preventDefault();

    if (!feedbackSubject.trim() || !feedbackMessage.trim()) return;

    const { error } = await supabase.from("class_feedback").insert({
      student_id: user.id,
      student_name: profile?.full_name || user.full_name,
      subject: feedbackSubject.trim(),
      feedback: feedbackMessage.trim()
    });

    if (error) showNotice(error.message);
    else {
      setFeedbackSubject("");
      setFeedbackMessage("");
      loadData();
      showNotice("Feedback submitted.");
    }
  }

  function startQuiz() {
    setQuestionIndex(0);
    setQuizScore(0);
    setSelectedAnswer("");
    setQuizFinished(false);
    setPage("quiz");
  }

  async function nextQuestion() {
    if (!selectedAnswer) return;

    const newScore =
      quizScore +
      (selectedAnswer === questions[questionIndex].answer ? 1 : 0);

    setQuizScore(newScore);
    setSelectedAnswer("");

    if (questionIndex === questions.length - 1) {
      setQuizScore(newScore);
      setQuizFinished(true);

      const { error } = await supabase.from("quiz_scores").insert({
        student_id: user.id,
        score: newScore,
        total: questions.length
      });

      if (error) showNotice(error.message);
      else loadData();
    } else {
      setQuestionIndex(questionIndex + 1);
    }
  }

  function generateMath() {
    const a = Math.floor(Math.random() * 20) + 1;
    const b = Math.floor(Math.random() * 10) + 1;
    const operations = ["+", "-", "×"];
    const operation = operations[Math.floor(Math.random() * 3)];

    let answer = a + b;

    if (operation === "-") answer = a - b;
    if (operation === "×") answer = a * b;

    setMathQuestion({
      text: `${a} ${operation} ${b}`,
      answer
    });

    setMathAnswer("");
    setMathResult("");
  }

  function openPage(id) {
    if (id === "quiz") {
      startQuiz(); // always start a fresh quiz
      return;
    }
    setPage(id);
    if (id === "math") generateMath();
  }

  function checkMath(e) {
    if (e) e.preventDefault();
    if (mathAnswer.trim() === "") return;
    if (mathResult) return; // already answered - stops repeated point farming

    if (Number(mathAnswer) === mathQuestion.answer) {
      setMathResult("Correct answer!");
      setMathPoints(mathPoints + 1);
    } else {
      setMathResult(`Wrong answer. Correct answer: ${mathQuestion.answer}`);
    }
  }

  if (loading) {
    return <div className="loading-screen">Loading ClassPulse...</div>;
  }

  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-left">
          <div className="auth-brand">
            <div className="brand-icon">C</div>
            ClassPulse
          </div>

          <div className="auth-content">
            <span className="eyebrow">YOUR PERSONAL LEARNING SPACE</span>
            <h1>Learn better.<br />Grow every day.</h1>
            <p>
              Keep your tasks organized, challenge your knowledge
              and track your learning journey.
            </p>
            <div className="auth-points">
              <span>✓ Personal task manager</span>
              <span>✓ Interactive learning quizzes</span>
              <span>✓ Progress tracking</span>
            </div>
          </div>

          <span className="auth-footer">ClassPulse © 2026</span>
        </div>

        <div className="auth-right">
          <form className="auth-card" onSubmit={handleAuth}>
            <span className="eyebrow">WELCOME TO CLASSPULSE</span>
            <h2>Enter your workspace</h2>
            <p>Enter your name and student ID to continue.</p>

            <label htmlFor="auth-name">Full name</label>
            <input
              id="auth-name"
              autoComplete="name"
              value={authName}
              onChange={(e) => setAuthName(e.target.value)}
              placeholder="Your full name"
              required
            />

            <label htmlFor="auth-id">Student ID</label>
            <input
              id="auth-id"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="e.g. STU-1001"
              autoComplete="off"
              required
            />

            {authMessage && (
              <div className="notice error" role="alert">{authMessage}</div>
            )}

            <button className="auth-submit" disabled={loading}>
              {loading ? "Please wait..." : "Continue"}
            </button>
            <p className="auth-switch">
              No password or email verification is used.
            </p>
          </form>
        </div>
      </div>
    );
  }

  const completedTodos = todos.filter((item) => item.completed).length;
  const averageScore = scores.length
    ? Math.round(
        scores.reduce((sum, item) => sum + item.score / item.total * 100, 0) /
        scores.length
      )
    : 0;

  const firstName =
    profile?.full_name?.split(" ")[0] ||
    user.full_name?.split(" ")[0] ||
    "Student";

  return (
    <div className="student-app">
      <aside className="student-sidebar">
        <div className="student-brand">
          <div className="brand-icon">C</div>
          <div>
            <strong>ClassPulse</strong>
            <span>Learning workspace</span>
          </div>
        </div>

        <span className="menu-label">MENU</span>

        <nav className="menu-list" aria-label="Main menu">
          {NAV.map(([id, icon, title]) => (
            <button
              key={id}
              className={`menu-item ${page === id ? "selected" : ""}`}
              aria-current={page === id ? "page" : undefined}
              onClick={() => openPage(id)}
            >
              <span aria-hidden="true">{icon}</span>{title}
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">
            {firstName.charAt(0).toUpperCase()}
          </div>
          <div className="user-details">
            <strong>{firstName}</strong>
            <span>Student account</span>
          </div>
          <button onClick={logout} title="Logout" aria-label="Log out">↪</button>
        </div>
      </aside>

      <main className="student-main">
        <header className="student-header">
          <div>
            <span className="eyebrow">STUDENT WORKSPACE</span>
            <h1>
              {page === "dashboard"
                ? `Good to see you, ${firstName}`
                : PAGE_TITLES[page]}
            </h1>
            <p>Make today a productive learning day.</p>
          </div>
          <div className="account-pill">
            <div className="avatar">{firstName.charAt(0).toUpperCase()}</div>
            <span>Student ID: {user.id}</span>
          </div>
        </header>

        {notice && (
          <div className="toast" role="status" aria-live="polite">
            {notice}
          </div>
        )}

        {page === "dashboard" && (
          <>
            <section className="welcome-banner">
              <div>
                <span>YOUR LEARNING JOURNEY</span>
                <h2>Small steps make<br />big progress.</h2>
                <p>Choose an activity and keep moving forward.</p>
                <button onClick={() => setPage("todos")}>View my tasks →</button>
              </div>
              <div className="banner-mark">C</div>
            </section>

            <section className="dashboard-stats">
              <div className="dash-stat">
                <span>Total tasks</span>
                <h2>{todos.length}</h2>
                <small>Personal todo list</small>
              </div>
              <div className="dash-stat">
                <span>Completed tasks</span>
                <h2>{completedTodos}</h2>
                <small>Tasks finished</small>
              </div>
              <div className="dash-stat">
                <span>Quiz attempts</span>
                <h2>{scores.length}</h2>
                <small>Completed quizzes</small>
              </div>
              <div className="dash-stat">
                <span>Quiz average</span>
                <h2>{averageScore}%</h2>
                <small>Your average score</small>
              </div>
            </section>

            <h3 className="section-title">Your learning activities</h3>

            <section className="activity-grid">
              {[
                ["todos", "✓", "My Todos", "Organize your daily tasks."],
                ["quiz", "✎", "Quiz Challenge", "Test your knowledge."],
                ["math", "∑", "Math Game", "Practice your calculations."],
                ["notes", "▤", "My Notes", "Keep important ideas safe."],
                ["progress", "↗", "My Progress", "Review your performance."],
                ["feedback", "✉", "Class Feedback", "Share your thoughts."]
              ].map(([id, icon, title, description]) => (
                <button
                  className="activity-card"
                  key={id}
                  onClick={() => openPage(id)}
                >
                  <span className="activity-icon">{icon}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <span className="activity-link">Open activity →</span>
                </button>
              ))}
            </section>
          </>
        )}

        {page === "todos" && (
          <section className="workspace-panel">
            <h2>My Todos</h2>
            <p>Keep track of the things you need to do.</p>

            <form className="simple-form" onSubmit={addTodo}>
              <input
                value={todoTitle}
                onChange={(e) => setTodoTitle(e.target.value)}
                placeholder="What do you need to do?"
                aria-label="New task"
              />
              <button>Add task</button>
            </form>

            {todos.length > 0 && (
              <div className="todo-progress">
                <div className="todo-progress-text">
                  <span>{completedTodos} of {todos.length} completed</span>
                  <strong>{Math.round((completedTodos / todos.length) * 100)}%</strong>
                </div>
                <div className="progress-track">
                  <div style={{ width: `${(completedTodos / todos.length) * 100}%` }} />
                </div>
              </div>
            )}

            <div className="task-list">
              {todos.map((item) => (
                <div className={`task-item ${item.completed ? "is-done" : ""}`} key={item.id}>
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => toggleTodo(item)}
                    aria-label={`Mark "${item.title}" as ${item.completed ? "not done" : "done"}`}
                  />
                  <span className={`task-title ${item.completed ? "task-done" : ""}`}>
                    {item.title}
                  </span>
                  <span className="meta">{formatDate(item.created_at)}</span>
                  <button className="danger-link" onClick={() => deleteTodo(item.id)}>Delete</button>
                </div>
              ))}
              {!todos.length && (
                <div className="empty">
                  <span aria-hidden="true">✓</span>
                  <p>No tasks yet. Add your first task above.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {page === "quiz" && (
          <section className="workspace-panel quiz-panel">
            {!quizFinished ? (
              <>
                <span className="eyebrow">KNOWLEDGE CHALLENGE</span>
                <div className="quiz-progress">
                  Question {questionIndex + 1} of {questions.length}
                </div>
                <div className="progress-track">
                  <div style={{ width: `${(questionIndex + 1) / questions.length * 100}%` }} />
                </div>
                <h2>{questions[questionIndex].question}</h2>
                <div className="answer-list">
                  {questions[questionIndex].options.map((option, i) => (
                    <button
                      key={option}
                      aria-pressed={selectedAnswer === option}
                      className={selectedAnswer === option ? "answer selected-answer" : "answer"}
                      onClick={() => setSelectedAnswer(option)}
                    >
                      <span className="answer-letter">{String.fromCharCode(65 + i)}</span>
                      {option}
                    </button>
                  ))}
                </div>
                <button
                  className="main-button"
                  disabled={!selectedAnswer}
                  onClick={nextQuestion}
                >
                  {questionIndex === questions.length - 1 ? "Finish quiz" : "Next question"}
                </button>
              </>
            ) : (
              <div className="result-box">
                <span className="eyebrow">QUIZ COMPLETED</span>
                <h2>Your score</h2>
                <div className="score-circle">
                  {quizScore}/{questions.length}
                </div>
                <p>You scored {Math.round(quizScore / questions.length * 100)}%.</p>
                <button className="main-button" onClick={startQuiz}>Try again</button>
                <button className="secondary-button" onClick={() => setPage("dashboard")}>Dashboard</button>
              </div>
            )}
          </section>
        )}

        {page === "math" && (
          <section className="workspace-panel math-panel">
            <span className="eyebrow">DAILY MATH PRACTICE</span>
            <h2>Math Challenge</h2>
            <p>Solve the question and improve your calculation skills.</p>

            <div className="math-score">Correct answers: {mathPoints}</div>

            {mathQuestion && (
              <>
                <form onSubmit={checkMath}>
                  <div className="math-question">{mathQuestion.text} = ?</div>
                  <input
                    className="math-input"
                    type="number"
                    value={mathAnswer}
                    onChange={(e) => setMathAnswer(e.target.value)}
                    placeholder="Your answer"
                    aria-label="Your answer"
                    autoFocus
                  />
                  {mathResult && (
                    <p
                      className={`math-result ${mathResult.startsWith("Correct") ? "ok" : "bad"}`}
                      role="status"
                    >
                      {mathResult}
                    </p>
                  )}
                  <div className="math-buttons">
                    <button type="submit" className="main-button" disabled={!!mathResult}>
                      Check answer
                    </button>
                    <button type="button" className="secondary-button" onClick={generateMath}>
                      Next question
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        )}

        {page === "notes" && (
          <section className="workspace-panel">
            <h2>My Notes</h2>
            <p>Write down your ideas and important learning points.</p>

            <form className="note-form" onSubmit={addNote}>
              <input
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title"
              />
              <textarea
                rows="5"
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write your note..."
              />
              <button className="main-button">Save note</button>
            </form>

            <div className="note-grid">
              {notes.map((note) => (
                <article className="note-card" key={note.id}>
                  <h3>{note.title}</h3>
                  <p>{note.content}</p>
                  <div className="note-footer">
                    <span className="meta">{formatDate(note.created_at)}</span>
                    <button className="danger-link" onClick={() => deleteNote(note.id)}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
            {!notes.length && (
              <div className="empty">
                <span aria-hidden="true">▤</span>
                <p>No notes yet. Write your first one above.</p>
              </div>
            )}
          </section>
        )}

        {page === "feedback" && (
          <section className="workspace-panel">
            <h2>Class Feedback</h2>
            <p>Share your learning experience with your teacher.</p>

            <form className="note-form" onSubmit={submitFeedback}>
              <input
                value={feedbackSubject}
                onChange={(e) => setFeedbackSubject(e.target.value)}
                placeholder="Feedback subject"
              />
              <textarea
                rows="5"
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                placeholder="Write your feedback..."
              />
              <button className="main-button">Submit feedback</button>
            </form>

            <div className="task-list">
              {feedback.map((item) => (
                <div className="feedback-item" key={item.id}>
                  <div className="feedback-head">
                    <strong>{item.subject}</strong>
                    {item.status && (
                      <span className={`badge badge-${String(item.status).toLowerCase()}`}>
                        {item.status}
                      </span>
                    )}
                  </div>
                  <p>{item.feedback}</p>
                  <span className="meta">{formatDate(item.created_at)}</span>
                </div>
              ))}
              {!feedback.length && (
                <div className="empty">
                  <span aria-hidden="true">✉</span>
                  <p>No feedback sent yet.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {page === "progress" && (
          <section className="workspace-panel">
            <h2>My Progress</h2>
            <p>Your personal learning activity summary.</p>

            <div className="dashboard-stats">
              <div className="dash-stat">
                <span>Tasks created</span>
                <h2>{todos.length}</h2>
              </div>
              <div className="dash-stat">
                <span>Tasks completed</span>
                <h2>{completedTodos}</h2>
              </div>
              <div className="dash-stat">
                <span>Quizzes completed</span>
                <h2>{scores.length}</h2>
              </div>
              <div className="dash-stat">
                <span>Average score</span>
                <h2>{averageScore}%</h2>
              </div>
            </div>

            <h3 className="section-title">Quiz history</h3>
            <div className="task-list">
              {scores.map((score) => (
                <div className="task-item history-item" key={score.id}>
                  <span className="task-title">Quiz result</span>
                  <span className="meta">{formatDate(score.created_at)}</span>
                  <strong>{score.score}/{score.total} ({Math.round(score.score / score.total * 100)}%)</strong>
                </div>
              ))}
              {!scores.length && (
                <div className="empty">
                  <span aria-hidden="true">↗</span>
                  <p>Complete a quiz to see your results here.</p>
                </div>
              )}
            </div>
          </section>
        )}

        <footer className="student-footer">
          <span>ClassPulse © 2026</span>
          <span>Learning made organized.</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
