import { VERSION_LABEL } from '../lib/version';

export function Footer() {
  return (
    <footer className="px-4 pb-28 pt-8 text-center text-xs text-ink-400">
      <p>© 2026 VH Phước. Mọi nội dung thuộc về VH Phước.</p>
      <p className="mt-1">
        Liên hệ: <a href="mailto:lienhe@vhphuoc.io.vn" className="font-semibold underline hover:text-brand-500" data-testid="contact-email">lienhe@vhphuoc.io.vn</a>
      </p>
      <p className="mt-1 font-bold text-ink-300" data-testid="app-version">{VERSION_LABEL}</p>
    </footer>
  );
}
