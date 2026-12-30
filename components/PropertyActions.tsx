'use client';

import { useState, useSyncExternalStore } from 'react';
import { Bookmark, Check, Share2 } from 'lucide-react';

const key = 'nama-bookmarks';
function subscribe(update: () => void) {
  window.addEventListener('storage', update);
  return () => window.removeEventListener('storage', update);
}
function snapshot() {
  try { return localStorage.getItem(key) ?? ''; } catch { return ''; }
}
export function useBookmarks() {
  const saved = useSyncExternalStore(subscribe, snapshot, () => '');
  return saved.split(',').filter(Boolean);
}

export function BookmarkButton({ id }: { id: string }) {
  const ids = useBookmarks();
  const saved = ids.includes(id);
  function toggle() {
    try {
      localStorage.setItem(key, (saved ? ids.filter(item => item !== id) : [...ids, id]).join(','));
      window.dispatchEvent(new Event('storage'));
    } catch { alert('ذخیره در مرورگر امکان‌پذیر نیست.'); }
  }
  return <button className="icon" onClick={toggle} aria-pressed={saved} aria-label={saved ? 'حذف از ذخیره‌ها' : 'ذخیره ملک'}>
    <Bookmark fill={saved ? 'currentColor' : 'none'}/>
  </button>;
}

export function ShareButton() {
  const [copied, setCopied] = useState(false);
  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch { prompt('لینک آگهی', location.href); }
  }
  return <button className="btn outline" onClick={share}>{copied ? <Check/> : <Share2/>}{copied ? 'کپی شد' : 'اشتراک‌گذاری'}</button>;
}
