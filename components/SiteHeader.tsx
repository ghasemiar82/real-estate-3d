import Link from 'next/link';
import { Bookmark, Plus, UserRound } from 'lucide-react';

export default function SiteHeader() {
  return <header className="masthead">
    <nav className="wrap" aria-label="منوی اصلی">
      <Link href="/" className="wordmark" aria-label="نما۳۶۰، خانه">
        <svg width="38" height="40" viewBox="0 0 38 40" fill="none" aria-hidden="true">
          <path d="M33 37V16a14 14 0 0 0-28 0v21h6V16a8 8 0 0 1 16 0v21Z" fill="currentColor"/>
          <path d="M16 37V16l7-4v21Z" fill="var(--clay)"/>
        </svg>نما۳۶۰
      </Link>
      <Link href="/#homes" className="browse-link">خانه‌ها</Link>
      <Link href="/saved" aria-label="ذخیره‌شده‌ها"><Bookmark/><span>ذخیره‌شده‌ها</span></Link>
      <Link href="/panel" aria-label="آگهی‌های من"><UserRound/><span>آگهی‌های من</span></Link>
      <Link href="/panel/new" className="btn"><Plus/>ثبت ملک</Link>
    </nav>
  </header>;
}
