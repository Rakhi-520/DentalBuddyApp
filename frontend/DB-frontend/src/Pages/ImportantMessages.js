import React, { useEffect, useMemo, useState } from "react";
import Seo from "../components/Seo";

async function fetchFirstJSON(paths) {
  for (const path of paths) {
    try {
      const r = await fetch(path);
      const ct = (r.headers.get("content-type") || "").toLowerCase();
      if (!ct.includes("application/json")) continue;
      const d = await r.json();
      if (!r.ok) continue;
      return d;
    } catch {}
  }
  return [];
}

function normalizeNotes(input, sourceKey, sourceTitle) {
  const arr = Array.isArray(input) ? input : [input];
  return arr
    .map((item) => {
      const id = item._id || item.id || `${sourceKey}-${Math.random().toString(36)}`;
      const message = item.message || item.content || item.note || item.text || "";
      if (!message) return null;
      const author = item.author || item.by || item.createdBy || "Anonymous";
      const createdAt = item.createdAt || item.date || item.timestamp || null;
      const isRead = item.isRead === true; 
      return { id, message, author, createdAt, isRead, sourceKey, sourceTitle };
    })
    .filter(Boolean);
}

/* Call the right API based on section.key */
async function apiMarkRead(sectionKey, id) {
  if (sectionKey === "patients") {
    return fetch(`/api/important-notes/mark-read/${id}`, { method: "PUT" });
  }
  if (sectionKey === "inventory") {
    return fetch(`/api/inventory-notes/mark-read/${id}`, { method: "PUT" });
  }

  return Promise.resolve();
}

async function apiDelete(sectionKey, id) {
  if (sectionKey === "patients") {
    return fetch(`/api/important-notes/delete/${id}`, { method: "DELETE" });
  }
  if (sectionKey === "inventory") {
    return fetch(`/api/inventory-notes/delete/${id}`, { method: "DELETE" });
  }
  return Promise.resolve();
}

async function apiMarkAllRead(sectionKey) {
  if (sectionKey === "patients") {
    return fetch(`/api/important-notes/mark-all-read/patient-records`, { method: "PUT" });
  }
  if (sectionKey === "inventory") {
    return fetch(`/api/inventory-notes/mark-all-read`, { method: "PUT" });
  }
  return Promise.resolve();
}

/* ---------- component ---------- */

export default function ImportantMessages() {
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState([]);

  useEffect(() => {
    let mounted = true;

    (async () => {
      // Patients (NOTE: your real route returns `content`, not `message`)
      const prData = await fetchFirstJSON([
        "/api/important-notes/saved/patient-records",
        "/api/patient-notes/all",
      ]);
      const pr = normalizeNotes(prData, "patients", "Patient Records");

      // Inventory
      const invData = await fetchFirstJSON([
        "/api/inventory-notes/all",
        "/api/important-notes/saved/inventory",
      ]);
      const inv = normalizeNotes(invData, "inventory", "Inventory");

      // Stubs (keep structure for future modules; safe to keep empty)
      const appts = normalizeNotes([], "appointments", "Appointments");
      const finance = normalizeNotes([], "finance", "Finance");
      const lab = normalizeNotes([], "lab", "Lab");

      if (!mounted) return;
      setSections([
        { key: "patients", title: "Patient Records", notes: pr },
        { key: "inventory", title: "Inventory", notes: inv },
        { key: "appointments", title: "Appointments", notes: appts },
        { key: "finance", title: "Finance", notes: finance },
        { key: "lab", title: "Lab", notes: lab },
      ]);
      setLoading(false);
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const totalUnread = useMemo(
    () =>
      sections.reduce(
        (sum, s) => sum + (s.notes || []).filter((n) => !n.isRead).length,
        0
      ),
    [sections]
  );

  /* Ping navbar to refresh badge */
  const pingNavbar = () =>
    window.dispatchEvent(new Event("important-messages-updated"));

  return (
    <div style={{ padding: 16 }}>
      <Seo
        title="Important Messages"
        path="/important-messages"
        description="All important notes across modules in one place."
      />

      <h1 style={{ margin: "0 0 8px", textAlign: "center", letterSpacing: 1 }}>
        IMPORTANT MESSAGES
      </h1>
      <div style={{ color: "#666", marginBottom: 16, textAlign: "center" }}>
        Total messages:{" "}
        {sections.reduce((sum, s) => sum + (s.notes?.length || 0), 0)} • Unread:{" "}
        {totalUnread}
      </div>

      {loading ? (
        <div>Loading…</div>
      ) : (
        sections.map((s, si) =>
          (s.notes?.length || 0) > 0 ? (
            <div key={s.key} style={{ marginBottom: 18 }}>
              <div
                style={{
                  background: "#cfedefff",
                  padding: "8px 12px",
                  borderRadius: 6,
                  fontWeight: 600,
                  color: "#6e2c00",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>
                  {s.title}{" "}
                  <span style={{ color: "#2d6a7a", fontWeight: 500 }}>
                    ({(s.notes || []).length})
                  </span>
                </span>
                <button
                  onClick={async () => {
                    await apiMarkAllRead(s.key);
                    const next = [...sections];
                    next[si] = {
                      ...s,
                      notes: s.notes.map((n) => ({ ...n, isRead: true })),
                    };
                    setSections(next);
                    pingNavbar();
                  }}
                  style={{
                    border: "none",
                    background: "#0d8ca6",
                    color: "#fff",
                    padding: "6px 10px",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                  title="Mark all as read"
                >
                  Mark all read
                </button>
              </div>

              <ul style={{ listStyle: "none", paddingLeft: 10, marginTop: 10 }}>
                {s.notes.map((n, ni) => (
                  <li
                    key={n.id}
                    style={{
                      background: "#fff",
                      borderLeft: "4px solid #0077b6",
                      marginBottom: 10,
                      padding: 10,
                      borderRadius: 6,
                      boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
                      opacity: n.isRead ? 0.7 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                        alignItems: "flex-start",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <strong>{n.author}:</strong> {n.message}
                        <br />
                        <small style={{ color: "#888" }}>
                          {n.createdAt
                            ? new Date(n.createdAt).toLocaleString()
                            : ""}{" "}
                          • {s.title}
                        </small>
                      </div>

                      <div style={{ display: "flex", gap: 8 }}>
                        {!n.isRead && (
                          <button
                            onClick={async () => {
                              await apiMarkRead(s.key, n.id);
                              const next = [...sections];
                              next[si] = {
                                ...s,
                                notes: s.notes.map((x, idx) =>
                                  idx === ni ? { ...x, isRead: true } : x
                                ),
                              };
                              setSections(next);
                              pingNavbar();
                            }}
                            style={{
                              border: "none",
                              background: "#2e7d32",
                              color: "#fff",
                              padding: "6px 10px",
                              borderRadius: 6,
                              cursor: "pointer",
                              whiteSpace: "nowrap",
                            }}
                            title="Mark as read"
                          >
                            Mark read
                          </button>
                        )}

                        <button
                          onClick={async () => {
                            if (!window.confirm("Delete this message?")) return;
                            await apiDelete(s.key, n.id);
                            const next = [...sections];
                            next[si] = {
                              ...s,
                              notes: s.notes.filter((_, idx) => idx !== ni),
                            };
                            setSections(next);
                            pingNavbar();
                          }}
                          style={{
                            border: "none",
                            background: "#d32f2f",
                            color: "#fff",
                            padding: "6px 10px",
                            borderRadius: 6,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                          title="Delete"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        )
      )}
    </div>
  );
}
