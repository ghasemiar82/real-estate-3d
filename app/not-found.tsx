import Link from 'next/link';

export default function NotFound() {
  return <main className="empty"><h1>این صفحه در دسترس نیست</h1><p>ممکن است آگهی از انتشار خارج شده باشد.</p><Link className="btn" href="/">بازگشت به خانه‌ها</Link></main>;
}
