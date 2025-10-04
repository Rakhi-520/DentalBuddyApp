// src/Pages/Home.js
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUserRole } from "../context/UserRoleContext";
import "./Home.css";

// Icons
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import ImageIcon from "@mui/icons-material/Image";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import SettingsIcon from "@mui/icons-material/Settings";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";

// SEO (React 19 metadata)
import Seo from "../components/Seo";

/**
 * Utility: robust fetcher that tries multiple endpoints until one returns valid JSON (array or object).
 * - Accepts an array of candidate paths
 * - Returns { ok: true, data: any } or { ok: false, data: [] }
 */
async function fetchFirstJSON(paths) {
  for (const path of paths) {
    try {
      const res = await fetch(path);
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (!contentType.includes("application/json")) {
        // Non-JSON response → try next candidate
        continue;
      }
      const data = await res.json();
      if (!res.ok) continue;
      return { ok: true, data };
    } catch {
      // continue to next candidate
    }
  }
  return { ok: false, data: [] };
}

/**
 * Normalize different note shapes to a standard shape for UI.
 * Accepts arrays or single objects; returns a flat array of:
 * { id, message, author, createdAt, source }
 */
function normalizeNotes(input, source) {
  if (!input) return [];
  const arr = Array.isArray(input) ? input : [input];

  return arr
    .map((item) => {
      const id =
        item._id ||
        item.id ||
        item.noteId ||
        `${source}-${(item.message || item.content || item.note || item.text || Math.random().toString(36)).slice(0, 16)}-${item.createdAt || ""}`;

      // IMPORTANT: include 'content' for Patient Records schema
      const message = item.message || item.content || item.note || item.text || "";
      const author = item.author || item.by || item.createdBy || "Anonymous";
      const createdAt = item.createdAt || item.date || item.timestamp || null;

      if (!message) return null;

      return { id, message, author, createdAt, source };
    })
    .filter(Boolean);
}
/**
 * Clear helper that tries multiple delete endpoints (best-effort).
 */
async function tryDelete(paths) {
  for (const p of paths) {
    try {
      await fetch(p, { method: "DELETE" });
    } catch {
      // ignore and try next
    }
  }
}

const Home = () => {
  const navigate = useNavigate();
  const { role } = useUserRole();
  const safeRole = (role || "assistant").toLowerCase();

  const [showNotifications, setShowNotifications] = useState(false);
  const [openSection, setOpenSection] = useState(null);

  // Per-module notes
  const [patientNotes, setPatientNotes] = useState([]);
  const [inventoryNotes, setInventoryNotes] = useState([]);
  const [appointmentNotes, setAppointmentNotes] = useState([]);
  const [financeNotes, setFinanceNotes] = useState([]);
  const [labNotes, setLabNotes] = useState([]);

  // Fetch notes from all modules (each with safe fallbacks)
  useEffect(() => {
    let mounted = true;

    async function loadAll() {
      // Patients
      const patientsResp = await fetchFirstJSON([
      "/api/important-notes/saved/patient-records",
      "/api/patient-notes/all",
      "/api/notes/patient-records"
]);

      const patients = normalizeNotes(patientsResp.data, "Patients");

      // Inventory
      const inventoryResp = await fetchFirstJSON([
        "/api/inventory-notes/all",
        "/api/important-notes/saved/inventory",
        "/api/notes/inventory",
      ]);
      const inventory = normalizeNotes(inventoryResp.data, "Inventory");

      // Appointments
      const apptResp = await fetchFirstJSON([
        "/api/appointment-notes/all",
        "/api/important-notes/saved/appointments",
        "/api/notes/appointments",
      ]);
      const appts = normalizeNotes(apptResp.data, "Appointments");

      // Finance
      const financeResp = await fetchFirstJSON([
        "/api/finance-notes/all",
        "/api/important-notes/saved/finance",
        "/api/notes/finance",
      ]);
      const finance = normalizeNotes(financeResp.data, "Finance");

      // Lab
      const labResp = await fetchFirstJSON([
        "/api/lab-notes/all",
        "/api/important-notes/saved/lab",
        "/api/notes/lab",
      ]);
      const lab = normalizeNotes(labResp.data, "Lab");

      if (!mounted) return;

      setPatientNotes(patients);
      setInventoryNotes(inventory);
      setAppointmentNotes(appts);
      setFinanceNotes(finance);
      setLabNotes(lab);
    }

    loadAll();
    return () => {
      mounted = false;
    };
  }, []);

  // Aggregate for Admin dropdown
  const importantSections = useMemo(
    () => [
      { key: "patient-records", title: "Patient Records", notes: patientNotes, icon: "🦷" },
      { key: "inventory", title: "Inventory", notes: inventoryNotes, icon: "📦" },
      { key: "appointments", title: "Appointments", notes: appointmentNotes, icon: "📅" },
      { key: "finance", title: "Finance", notes: financeNotes, icon: "💳" },
      { key: "lab", title: "Lab", notes: labNotes, icon: "🧪" },
    ],
    [patientNotes, inventoryNotes, appointmentNotes, financeNotes, labNotes]
  );

  // Clear all notes (best-effort) + reset UI lists
  const handleClearAll = async () => {
    await Promise.all([
      tryDelete(["/api/inventory-notes/clear", "/api/important-notes/clear/inventory"]),
      tryDelete(["/api/patient-notes/clear", "/api/important-notes/clear/patient-records"]),
      tryDelete(["/api/appointment-notes/clear", "/api/important-notes/clear/appointments"]),
      tryDelete(["/api/finance-notes/clear", "/api/important-notes/clear/finance"]),
      tryDelete(["/api/lab-notes/clear", "/api/important-notes/clear/lab"]),
    ]);

    setInventoryNotes([]);
    setPatientNotes([]);
    setAppointmentNotes([]);
    setFinanceNotes([]);
    setLabNotes([]);
  };

  const toggleSection = (section) => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  const allLinks = [
    {
      title: "Patient Records",
      route: "/patient-records",
      icon: <MedicalServicesIcon fontSize="large" style={{ color: "#0077b6" }} />,
    },
    {
      title: "Appointments",
      route: "/appointments",
      icon: <EventAvailableIcon fontSize="large" style={{ color: "#0077b6" }} />,
    },
    {
      title: "Dental Assistant",
      route: "/dental-assistant",
      icon: <SmartToyIcon fontSize="large" style={{ color: "#0077b6" }} />,
    },
    {
      title: "Finance & Billing",
      route: "/finance",
      icon: <AttachMoneyIcon fontSize="large" style={{ color: "#0077b6" }} />,
    },
    {
      title: "Inventory Management",
      route: "/stock",
      icon: <Inventory2Icon fontSize="large" style={{ color: "#0077b6" }} />,
    },
    {
      title: "Lab Records",
      route: "/lab-records",
      icon: (
        <img
          src={require("../assets/tooth-icon.png")}
          alt="Tooth Icon"
          style={{
            width: 40,
            height: 40,
            filter:
              "invert(37%) sepia(94%) saturate(506%) hue-rotate(169deg) brightness(96%) contrast(91%)",
          }}
        />
      ),
    },
    {
      title: "Illustrations",
      route: "/illustrations",
      icon: <ImageIcon fontSize="large" style={{ color: "#0077b6" }} />,
    },
    {
      title: "Dental Diary",
      route: "/notes",
      icon: <MenuBookIcon fontSize="large" style={{ color: "#0077b6" }} />,
    },
    {
      title: "Access Settings",
      route: "/config",
      icon: <SettingsIcon fontSize="large" style={{ color: "#0077b6" }} />,
    },
  ];

  // Derived flag: whether any notes exist (for Admin banner visibility)
  const hasAnyNotes = importantSections.some((s) => (s.notes || []).length > 0);

  return (
    <div className="home-container">
      {/* Page-specific SEO */}
      <Seo
        title="Home"
        path="/home"
        description="Welcome to DentalBuddy—manage patients, appointments, billing, inventory, lab and more."
      />

      {/* 🔔 Important Messages (Admin only) */}
      {safeRole === "admin" && hasAnyNotes && (
        <div
          style={{
            backgroundColor: "#ffffffff",
            border: "1px solid #ffffffff",
            borderRadius: "12px",
            padding: "20px",
            marginBottom: "20px",
            boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              cursor: "pointer",
            }}
            onClick={() => setShowNotifications((v) => !v)}
            aria-label="Toggle important messages"
            role="button"
          >
            <h2 style={{ color: "#d35400", fontSize: 22, margin: 0 }}>🔔 Important Messages</h2>
            {showNotifications ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </div>

          {showNotifications && (
            <>
              <div style={{ marginTop: "15px" }}>
                {importantSections.map((section) => {
                  const notes = section.notes || [];
                  if (notes.length === 0) return null;

                  return (
                    <div key={section.key} style={{ marginBottom: "15px" }}>
                      <div
                        onClick={() => toggleSection(section.key)}
                        style={{
                          backgroundColor: "#cfedefff",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          fontWeight: "bold",
                          color: "#6e2c00",
                          cursor: "pointer",
                        }}
                      >
                        {section.icon} {section.title}
                        {openSection === section.key ? " ▲" : " ▼"}
                      </div>

                      {openSection === section.key && notes.length > 0 && (
                        <ul
                          style={{
                            listStyle: "none",
                            paddingLeft: "10px",
                            marginTop: "10px",
                          }}
                        >
                          {notes.map((note) => (
                            <li
                              key={note.id}
                              style={{
                                backgroundColor: "#ffffff",
                                borderLeft: "4px solid #0077b6",
                                marginBottom: "10px",
                                padding: "10px",
                                borderRadius: "6px",
                                boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
                              }}
                            >
                              <strong>{note.author}:</strong> {note.message}
                              <br />
                              <small style={{ color: "#888" }}>
                                {note.createdAt
                                  ? new Date(note.createdAt).toLocaleString()
                                  : ""}
                                {note.source ? ` • ${note.source}` : ""}
                              </small>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handleClearAll}
                style={{
                  backgroundColor: "#d32f2f",
                  color: "white",
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  marginTop: "10px",
                }}
              >
                <DeleteSweepIcon style={{ marginRight: "6px" }} />
                Clear All
              </button>
            </>
          )}
        </div>
      )}

      {/* Navigation Cards */}
      <div className="quick-links">
        {allLinks.map((link, idx) => (
          <div key={idx} className="card" onClick={() => navigate(link.route)}>
            <div style={{ marginBottom: "0.5rem" }}>{link.icon}</div>
            <h3>{link.title}</h3>
            <button
              style={{
                backgroundColor: "#0d8ca6",
                color: "white",
                border: "none",
                borderRadius: "20px",
                padding: "6px 16px",
                fontSize: "0.875rem",
                fontWeight: 600,
                cursor: "pointer",
                marginTop: "10px",
                width: "90px",
                alignSelf: "center",
                boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                transition: "background-color 0.3s ease",
              }}
            >
              Go
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;
