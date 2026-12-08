import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEMO_USERS, USER_ROLES } from '../data/authDemoData';

const AuthContext = createContext();

const AUTH_STORAGE_KEY = 'resapwatch_auth_user';
const USERS_STORAGE_KEY = 'resapwatch_registered_users';

const getApiBase = () =>
  typeof window !== 'undefined' && window.location.pathname.startsWith('/resapwatch')
    ? '/resapwatch/api'
    : '/api';

export function AuthProvider({ children }) {
  // All system users (hydrated from MySQL DB, with local fallback)
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem(USERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const demoEmails = new Set(DEMO_USERS.map((u) => u.email.toLowerCase()));
        const customUsers = parsed.filter((u) => !demoEmails.has(u.email.toLowerCase()));
        return [...DEMO_USERS, ...customUsers];
      }
    } catch (e) {
      console.error('Error loading users:', e);
    }
    return DEMO_USERS;
  });

  // Currently authenticated user from saved session
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading current user:', e);
    }
    return null;
  });

  // Hydrate users list from local MySQL database via PHP API
  useEffect(() => {
    let active = true;
    const loadUsersFromDb = async () => {
      try {
        const res = await fetch(`${getApiBase()}/auth.php`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && data.success && Array.isArray(data.users) && data.users.length > 0) {
          setUsers(data.users);
        }
      } catch (e) {
        // Fallback to local state if API server is offline
      }
    };
    loadUsersFromDb();
    return () => {
      active = false;
    };
  }, []);

  // Persist session
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [currentUser]);

  // Persist users cache
  useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.error('Error saving users:', e);
    }
  }, [users]);

  // Login with email & password against MySQL database
  const login = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    try {
      const res = await fetch(`${getApiBase()}/auth.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          email: cleanEmail,
          password: cleanPassword
        })
      });
      const data = await res.json();
      if (data.success && data.user) {
        setCurrentUser(data.user);
        return { success: true, user: data.user };
      }
      return {
        success: false,
        error: data.error || 'Invalid email address or password. Please check your credentials and try again.'
      };
    } catch (e) {
      // Fallback for offline/test environments without HTTP server
      const matched = users.find(
        (u) => u.email.toLowerCase() === cleanEmail && u.password === cleanPassword
      );
      if (matched) {
        setCurrentUser(matched);
        return { success: true, user: matched };
      }
      return {
        success: false,
        error: 'Invalid email address or password. Please check your credentials and try again.'
      };
    }
  };

  // Public registration (Strictly restricted to Community / Citizen users only; never auto-logs in)
  const registerCommunityUser = async ({ name, email, password, confirmPassword, phone, district, subdistrict }) => {
    const cleanName = (name || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();
    const rawPassword = password || '';

    if (!cleanName || !cleanEmail || !rawPassword.trim()) {
      return { success: false, error: 'Please fill in all required fields.' };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    if (rawPassword.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }

    if (confirmPassword !== undefined && rawPassword !== confirmPassword) {
      return { success: false, error: 'Password and Confirm Password do not match.' };
    }

    try {
      const res = await fetch(`${getApiBase()}/auth.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          name: cleanName,
          email: cleanEmail,
          password: rawPassword,
          confirmPassword,
          phone: phone ? phone.trim() : '+62 812-0000-0000',
          district: district || 'Jakarta Barat',
          subdistrict: subdistrict || 'Cengkareng'
        })
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUsers((prev) => [...prev, data.user]);
        return { success: true, user: data.user };
      }
      return { success: false, error: data.error || 'Registration failed.' };
    } catch (e) {
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { success: false, error: 'Email address is already registered. Please sign in instead.' };
      }
      const newUser = {
        id: `USR-COM-${Date.now().toString().slice(-4)}`,
        name: cleanName,
        email: cleanEmail,
        password: rawPassword,
        role: USER_ROLES.COMMUNITY,
        title: 'Community Member (Citizen)',
        phone: phone ? phone.trim() : '+62 812-0000-0000',
        district: district || 'Jakarta Barat',
        subdistrict: subdistrict || 'Cengkareng',
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanEmail}`
      };
      setUsers((prev) => [...prev, newUser]);
      return { success: true, user: newUser };
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setCurrentUser(null);
  };

  // Admin User Management: Update user role or profile
  const updateUser = (updatedUser) => {
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    if (currentUser && currentUser.id === updatedUser.id) {
      setCurrentUser(updatedUser);
    }
    fetch(`${getApiBase()}/auth.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_user', ...updatedUser })
    }).catch(() => {});
  };

  // Admin User Management: Add new internal user
  const addUser = (newUser) => {
    setUsers((prev) => [...prev, newUser]);
    fetch(`${getApiBase()}/auth.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_user', ...newUser })
    }).catch(() => {});
  };

  // Check role permission
  const hasRole = (roleOrRoles) => {
    if (!currentUser) return false;
    if (Array.isArray(roleOrRoles)) {
      return roleOrRoles.includes(currentUser.role);
    }
    return currentUser.role === roleOrRoles;
  };

  // Get landing dashboard path for any role
  const getDashboardPathForRole = (role) => {
    switch (role) {
      case USER_ROLES.ADMIN:
        return '/admin';
      case USER_ROLES.INSPECTOR:
        return '/inspector';
      case USER_ROLES.TECHNICIAN:
        return '/technician';
      case USER_ROLES.COMMUNITY:
        return '/community';
      default:
        return '/';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        users,
        login,
        registerCommunityUser,
        logout,
        updateUser,
        addUser,
        hasRole,
        getDashboardPathForRole,
        isAuthenticated: !!currentUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
