import { Friend } from '../types';
import { LIFF_ID } from '../config';

const STORAGE_FRIENDS_KEY = 'lineflow_friends';

// --- LIFF & Auth Logic ---

// ID is now managed by the developer in config.ts, not by the user in localStorage
export const getLiffId = () => LIFF_ID;

export const initLiff = async (): Promise<{ success: boolean; error?: string }> => {
  const liffId = getLiffId();
  
  // If no ID is configured in code, we gracefully fail to "Demo Mode"
  if (!liffId) {
    console.warn("LIFF ID is not set in config.ts. Running in Demo Mode.");
    return { success: false, error: 'no_id_configured' };
  }
  
  try {
    if (window.liff) {
        await window.liff.init({ liffId });
        return { success: true };
    }
    return { success: false, error: 'sdk_not_loaded' };
  } catch (e: any) {
    console.error("LIFF Init failed", e);
    // Even if init fails (e.g. wrong ID), we handle it gracefully in the UI
    return { success: false, error: e.message || 'init_failed' };
  }
};

export const isLoggedIn = () => {
    // If running in demo mode (no liff), always return false so we rely on manual "demo login" state in App.tsx
    // unless we strictly want to use LIFF's auth state.
    // For this hybrid app, we check LIFF first.
    if (getLiffId() && window.liff) {
        return window.liff.isLoggedIn();
    }
    return false;
};

export const login = () => {
    if (window.liff && getLiffId()) {
        // Standard LINE Login redirect
        window.liff.login();
    } else {
        console.warn("Cannot login: LIFF is not initialized.");
    }
};

export const logout = () => {
    if (window.liff && isLoggedIn()) {
        window.liff.logout();
        window.location.reload();
    }
};

export const fetchProfile = async (): Promise<Friend> => {
  // 1. Try Real LINE Profile
  if (window.liff && isLoggedIn()) {
    try {
        const profile = await window.liff.getProfile();
        return {
            id: profile.userId,
            displayName: profile.displayName,
            avatarUrl: profile.pictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.displayName)}`,
            statusMessage: profile.statusMessage
        };
    } catch (e) {
        console.error('Failed to get LIFF profile', e);
    }
  }

  // 2. Fallback to Demo User (if no ID set or login failed)
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        id: 'demo_user',
        displayName: 'デモユーザー',
        avatarUrl: 'https://picsum.photos/200/200?random=99',
        statusMessage: 'Demo Mode'
      });
    }, 800); // Slightly longer delay to simulate network
  });
};

// --- Contact Management Logic (Local Persistence) ---

const MOCK_FRIENDS: Friend[] = [
  { id: '1', displayName: '佐藤 健太', avatarUrl: 'https://picsum.photos/200/200?random=1', statusMessage: 'ジムに行きたい' },
  { id: '2', displayName: '田中 美咲', avatarUrl: 'https://picsum.photos/200/200?random=2', statusMessage: '忙しいです' },
];

export const getStoredFriends = (): Friend[] => {
  const stored = localStorage.getItem(STORAGE_FRIENDS_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  // Initialize with mocks if empty for first time UX
  localStorage.setItem(STORAGE_FRIENDS_KEY, JSON.stringify(MOCK_FRIENDS));
  return MOCK_FRIENDS;
};

export const addFriend = (friend: Friend): Friend[] => {
  const current = getStoredFriends();
  const updated = [...current, friend];
  localStorage.setItem(STORAGE_FRIENDS_KEY, JSON.stringify(updated));
  return updated;
};

export const removeFriend = (friendId: string): Friend[] => {
  const current = getStoredFriends();
  const updated = current.filter(f => f.id !== friendId);
  localStorage.setItem(STORAGE_FRIENDS_KEY, JSON.stringify(updated));
  return updated;
};
