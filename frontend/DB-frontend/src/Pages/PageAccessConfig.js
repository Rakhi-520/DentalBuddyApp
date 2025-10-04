import React, { useState } from 'react';
import '../App.css';

const defaultAccess = {
  assistant: {
    patientRecords: false,
    appointments: false,
    aiAssistant: false,
    finance: false,
    inventory: false,
    lab: false,
    illustrations: false,
    notes: false,
  },
  nurse: {
    patientRecords: true,
    appointments: true,
    aiAssistant: false,
    finance: false,
    inventory: false,
    lab: false,
    illustrations: false,
    notes: false,
  },
  front: {
    appointments: true,
    patientRecords: false,
    aiAssistant: false,
    finance: false,
    inventory: false,
    lab: false,
    illustrations: false,
    notes: false,
  },
  accountant: {
    finance: true,
    patientRecords: false,
    appointments: false,
    inventory: false,
    lab: false,
    aiAssistant: false,
    illustrations: false,
    notes: false,
  },
  lab: {
    lab: true,
    illustrations: true,
    patientRecords: false,
    appointments: false,
    finance: false,
    aiAssistant: false,
    inventory: false,
    notes: false,
  },
  manager: {
    appointments: true,
    finance: true,
    inventory: true,
    patientRecords: false,
    lab: false,
    aiAssistant: false,
    illustrations: false,
    notes: false,
  },
};

// Merge any stored config with defaults so missing roles/pages never break rendering
function mergeWithDefaults(stored, defaults) {
  const out = { ...defaults, ...(stored || {}) };
  for (const role of Object.keys(defaults)) {
    out[role] = { ...defaults[role], ...(stored?.[role] || {}) };
  }
  return out;
}

function loadAccess() {
  try {
    const raw = localStorage.getItem('pageAccess');
    const parsed = raw ? JSON.parse(raw) : null;
    return mergeWithDefaults(parsed, defaultAccess);
  } catch {
    return { ...defaultAccess };
  }
}

const PageAccessConfig = () => {
  const [access, setAccess] = useState(loadAccess());

  const handleToggle = (role, page) => {
    const roleCfg = access?.[role] || {};
    const updated = {
      ...(access || {}),
      [role]: {
        ...roleCfg,
        [page]: !roleCfg[page],
      },
    };
    setAccess(updated);
    try {
      localStorage.setItem('pageAccess', JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const renderToggles = (role) => {
    const roleCfg = access?.[role] || {};
    return (
      <div className="role-section">
        <h3>{role.toUpperCase()}</h3>
        {Object.keys(roleCfg).map((page) => (
          <label key={page}>
            <input
              type="checkbox"
              checked={!!roleCfg[page]}
              onChange={() => handleToggle(role, page)}
            />
            {page}
          </label>
        ))}
      </div>
    );
  };

  return (
    <div className="page-access-container">
      <h2>🔐 Page Access Configuration</h2>
      <p>Select which pages should be accessible for each role</p>
      <div className="roles-wrapper">
        {renderToggles('assistant')}
        {renderToggles('lab')}
      </div>
    </div>
  );
};

export default PageAccessConfig;
