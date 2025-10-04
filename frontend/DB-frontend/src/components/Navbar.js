
import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  Box
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import { useNavigate } from 'react-router-dom';
import NavbarSearchModal from './NavbarSearchModal';
import logo from '../assets/dental-buddy-logo.svg';

const Navbar = () => {
  const navigate = useNavigate();
  const [anchorElNav, setAnchorElNav] = React.useState(null);
  const [anchorElMore, setAnchorElMore] = React.useState(null);

  // 🔔 Important messages badge count (UNREAD only)
  const [msgCount, setMsgCount] = React.useState(0);

  // Load logged-in user from localStorage
  const storedUser = localStorage.getItem('loggedInUser');
  const loggedInUser = storedUser ? JSON.parse(storedUser) : null;
  const isAdmin = loggedInUser?.role?.toLowerCase() === 'admin';

  // --------- 🔔 Count important messages (lightweight) ----------
  React.useEffect(() => {
    let mounted = true;

    async function countFrom(paths) {
      for (const p of paths) {
        try {
          const r = await fetch(p);
          const ct = (r.headers.get('content-type') || '').toLowerCase();
          if (!ct.includes('application/json')) continue;
          const d = await r.json();
          if (!r.ok) continue;
          const arr = Array.isArray(d) ? d : [d];
          // count UNREAD only; treat missing isRead as unread
          return arr.filter(it => {
            const m = it.message || it.content || it.note || it.text || '';
            const unread = it.isRead === undefined ? true : !it.isRead;
            return unread && m && m.trim().length > 0;
          }).length;
        } catch (_) {}
      }
      return 0;
    }

    async function countAll() {
      const totals = await Promise.all([
        // Patients (your saved route returns `content`)
        countFrom(['/api/important-notes/saved/patient-records', '/api/patient-notes/all']),
        // Inventory (your inventory notes return `message`)
        countFrom(['/api/inventory-notes/all', '/api/important-notes/saved/inventory']),
        // Add more sources when you expose them:
        countFrom(['/api/appointment-notes/all', '/api/important-notes/saved/appointments']),
        countFrom(['/api/finance-notes/all', '/api/important-notes/saved/finance']),
        countFrom(['/api/lab-notes/all', '/api/important-notes/saved/lab']),
      ]);
      const sum = totals.reduce((a, b) => a + (b || 0), 0);
      if (mounted) setMsgCount(sum);
    }

    countAll();
    const id = setInterval(countAll, 60_000);

    // Refresh instantly when the Important Messages page updates anything
    function handlePing() {
      countAll();
    }
    window.addEventListener('important-messages-updated', handlePing);

    return () => {
      mounted = false;
      clearInterval(id);
      window.removeEventListener('important-messages-updated', handlePing);
    };
  }, []);

  // 👉 Hooks must run before returns; now it's safe to early-return if no user
  if (!loggedInUser) {
    return null;
  }

  const pages = [
    { title: 'Home', route: '/home', key: 'home' },
    { title: 'Patient Records', route: '/patient-records', key: 'patient-records' },
    { title: 'Appointments', route: '/appointments', key: 'appointments' },
    { title: 'Dental Assistant', route: '/dental-Assistant', key: 'dental-assistant' },
    { title: 'Illustrations', route: '/illustrations', key: 'illustrations' },
  ];

  const morePages = [
    { title: 'Inventory', route: '/stock', key: 'inventory' },
    { title: 'Finance & Billing', route: '/finance', key: 'finance' },
    { title: 'Dental Diary', route: '/notes', key: 'notes' },
    { title: 'Settings', route: '/config', key: 'settings' },
    { title: 'Admin Panel', route: '/admin-panel', key: 'admin-panel' },
  ];

  const allowedPages =
    isAdmin || loggedInUser?.permissions?.includes('all')
      ? [...pages, ...morePages].map((p) => p.key)
      : loggedInUser?.permissions || [];

  const filterByPermission = (page) => {
    if (isAdmin || allowedPages.includes('all')) return true;
    if (page.key === 'admin-panel') return false;
    return allowedPages.includes(page.key);
  };

  return (
    <AppBar
      position="sticky"
      sx={{
        backgroundColor: '#2a97c9ff',
        boxShadow: 3,
        zIndex: 999,
      }}
    >
      <Toolbar sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        {/* Logo + Title */}
        <Box
          sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
          onClick={() => navigate('/home')}
        >
          <img
            src={logo}
            alt="DentalBuddy Logo"
            style={{
              height: 50,
              width: 50,
              borderRadius: '50%',
              objectFit: 'cover',
              marginRight: 10,
              backgroundColor: 'white',
            }}
          />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'white', lineHeight: 1.2 }}>
              DENTAL BUDDY
            </Typography>
            <Typography variant="caption" sx={{ color: 'white', fontSize: '0.9rem', letterSpacing: 0.5 }}>
              Your Complete Dental Practice Manager
            </Typography>
          </Box>
        </Box>

        {/* Desktop Navigation */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 3, alignItems: 'center' }}>
          {pages.filter(filterByPermission).map((page) => (
            <Typography
              key={page.title}
              onClick={() => navigate(page.route)}
              sx={{
                color: 'white',
                fontWeight: 500,
                fontSize: '1.09rem',
                cursor: 'pointer',
                '&:hover': {
                  color: '#e0f7fa',
                  textDecoration: 'underline',
                },
              }}
            >
              {page.title}
            </Typography>
          ))}

          {/* 🔔 Important Messages bell */}
          <button
            onClick={() => navigate('/important-messages')}
            style={{
              position: 'relative',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              marginRight: 4,
            }}
            aria-label="Important Messages"
            title="Important Messages"
          >
            <NotificationsNoneIcon style={{ color: 'white' }} />
            <span
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                minWidth: 18,
                padding: '0 6px',
                height: 18,
                borderRadius: 9,
                background: msgCount > 0 ? '#ff3b30' : '#9e9e9e',
                color: '#fff',
                fontSize: 11,
                lineHeight: '18px',
                textAlign: 'center',
              }}
            >
              {msgCount}
            </span>
          </button>

          {/* More Dropdown */}
          {(isAdmin || morePages.some((page) => allowedPages.includes(page.key))) && (
            <>
              <IconButton onClick={(e) => setAnchorElMore(e.currentTarget)} sx={{ color: 'white' }}>
                <MoreVertIcon />
              </IconButton>
              <Menu
                anchorEl={anchorElMore}
                open={Boolean(anchorElMore)}
                onClose={() => setAnchorElMore(null)}
              >
                {/* Shortcut to Important Messages */}
                <MenuItem
                  onClick={() => {
                    navigate('/important-messages');
                    setAnchorElMore(null);
                  }}
                >
                  Important Messages
                </MenuItem>

                {morePages
                  .filter((page) =>
                    isAdmin ? true : allowedPages.includes(page.key)
                  )
                  .map((page) => (
                    <MenuItem
                      key={page.title}
                      onClick={() => {
                        navigate(page.route);
                        setAnchorElMore(null);
                      }}
                    >
                      {page.title}
                    </MenuItem>
                  ))}
              </Menu>
            </>
          )}

          {/* Global Search (Admin Only) */}
          {isAdmin && <NavbarSearchModal />}
        </Box>

        {/* Mobile Hamburger */}
        <Box sx={{ display: { xs: 'flex', md: 'none' } }}>
          <IconButton onClick={(e) => setAnchorElNav(e.currentTarget)} sx={{ color: 'white' }}>
            <MenuIcon />
          </IconButton>
          <Menu
            anchorEl={anchorElNav}
            open={Boolean(anchorElNav)}
            onClose={() => setAnchorElNav(null)}
          >
            {/* Important Messages in mobile menu */}
            <MenuItem
              onClick={() => {
                navigate('/important-messages');
                setAnchorElNav(null);
              }}
            >
              Important Messages
            </MenuItem>

            {[...pages, ...morePages].filter(filterByPermission).map((page) => (
              <MenuItem
                key={page.title}
                onClick={() => {
                  navigate(page.route);
                  setAnchorElNav(null);
                }}
              >
                {page.title}
              </MenuItem>
            ))}
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
