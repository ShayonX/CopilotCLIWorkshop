import { useState } from "react";
import CreateNote from "./CreateNote";
import NotesList from "./NotesList";
import type { View } from "./types";

export default function App() {
  const [view, setView] = useState<View>("create");
  const [reloadKey, setReloadKey] = useState(0);

  function goToList() {
    setReloadKey((k) => k + 1);
    setView("list");
  }

  return (
    <div className="page">
      <header className="page__header">
        <div className="page__bar">
          <div className="brand">
            <span className="brand__dot" />
            <h1>On-Call Handoff Notes</h1>
          </div>
          <nav className="nav">
            <button
              type="button"
              className={"nav__link" + (view === "create" ? " is-active" : "")}
              onClick={() => setView("create")}
            >
              Create
            </button>
            <button
              type="button"
              className={"nav__link" + (view === "list" ? " is-active" : "")}
              onClick={goToList}
            >
              All notes
            </button>
          </nav>
        </div>
        <p className="page__subtitle">
          Leave structured context for the next on-call engineer.
        </p>
      </header>

      <main>
        {view === "create" ? (
          <CreateNote onCreated={() => undefined} onViewList={goToList} />
        ) : (
          <NotesList reloadKey={reloadKey} onCreateNew={() => setView("create")} />
        )}
      </main>
    </div>
  );
}
