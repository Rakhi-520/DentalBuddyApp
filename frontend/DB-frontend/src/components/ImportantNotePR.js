// src/components/ImportantNotePR.
import React, { useState, useEffect } from "react";

const PAGE_KEY = "patient-records";

const ImportantNotePR = () => {
  const [notes, setNotes] = useState([]);
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/important-notes/saved/${PAGE_KEY}`);
      const data = await res.json();
      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch notes", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;
    try {
      const res = await fetch("/api/important-notes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          author: author.trim(),
          page: PAGE_KEY,
          isSaved: true,
        }),
      });
      if (res.ok) {
        setContent("");
        setAuthor("");
        await fetchNotes();
        // Refresh the navbar badge immediately
        window.dispatchEvent(new Event("important-messages-updated"));
      }
    } catch (err) {
      console.error("Failed to add note", err);
    }
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm("Delete this note?")) return;
    try {
      const res = await fetch(`/api/important-notes/delete/${noteId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchNotes();
        window.dispatchEvent(new Event("important-messages-updated"));
      }
    } catch (err) {
      console.error("Error deleting note", err);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  return (
    <div style={s.wrap}>
      <h1 style={s.title}>📩 Important Notes to Admin</h1>

      <div style={s.card}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <input
            style={s.input}
            placeholder="Your Name (optional)"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
          <textarea
            style={{ ...s.input, height: 110, flex: "1 1 100%" }}
            placeholder="Write your message to Admin..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
          <button onClick={handleSubmit} style={s.primary}>
            📤 Submit Note
          </button>
          <button
            onClick={() => setShowNotes((v) => !v)}
            style={s.secondary}
            title="Toggle submitted notes"
          >
            {showNotes ? "🔽 Hide Submitted Notes" : "📝 Show Submitted Notes"}
          </button>
        </div>
      </div>

      {showNotes && (
        <div style={s.card}>
          <h3 style={s.subTitle}>Submitted Notes</h3>
          {loading ? (
            <div style={{ color: "#888" }}>Loading…</div>
          ) : notes.length === 0 ? (
            <p style={s.empty}>No notes yet.</p>
          ) : (
            <ul style={s.list}>
              {notes.map((note) => (
                <li key={note._id} style={s.item}>
                  <div style={{ marginBottom: 6 }}>
                    <strong>{note.author?.trim() || "Anonymous"}:</strong>{" "}
                    {note.content}
                  </div>
                  <small style={s.time}>
                    {note.createdAt
                      ? new Date(note.createdAt).toLocaleString()
                      : ""}
                  </small>
                  <div>
                    <button style={s.danger} onClick={() => handleDelete(note._id)}>
                      ❌ Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

const s = {
  wrap: {
    padding: "20px",
    maxWidth: 900,
    margin: "20px auto",
    fontFamily: "Segoe UI, system-ui, sans-serif",
  },
  title: {
    textAlign: "center",
    color: "#2a97c9",
    fontWeight: 800,
    letterSpacing: 0.5,
    margin: "10px 0 18px",
    textTransform: "uppercase",
  },
  subTitle: {
    margin: "0 0 10px",
    color: "#2c3e50",
    fontWeight: 700,
  },
  card: {
    background: "#fff",
    borderRadius: 12,
    border: "1px solid #e9f3f8",
    padding: 16,
    boxShadow: "0 4px 14px rgba(0,0,0,0.05)",
    marginBottom: 16,
  },
  input: {
    padding: 12,
    fontSize: 16,
    borderRadius: 8,
    border: "1px solid #cfe6f1",
    minWidth: 240,
    outline: "none",
  },
  primary: {
    padding: "10px 18px",
    background: "#2a97c9",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  secondary: {
    padding: "10px 18px",
    background: "#f0f7fb",
    color: "#2a97c9",
    border: "1px solid #cfe6f1",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  list: { listStyle: "none", padding: 0, margin: 0 },
  item: {
    background: "#f8fcff",
    border: "1px solid #e7f1f7",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  time: { display: "block", color: "#8aa2b2", marginBottom: 8 },
  empty: { color: "#8aa2b2", fontStyle: "italic" },
  danger: {
    background: "#d32f2f",
    color: "#fff",
    border: "none",
    padding: "8px 12px",
    borderRadius: 6,
    cursor: "pointer",
  },
};

export default ImportantNotePR;
