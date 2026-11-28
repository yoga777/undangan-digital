import Link from "next/link";

// Logo resmi UndanganKita: dua cincin pernikahan yang saling bertaut
// (emas #B08D57, tanpa gradien) + wordmark. File sumber: public/logo.svg,
// juga dipakai sebagai favicon lewat app/icon.svg.
export default function Logo({
  href = "/",
  size = 30,
  textClassName = "font-display text-lg tracking-wide text-ink sm:text-xl",
  centered = false,
}: {
  href?: string | null;
  size?: number;
  textClassName?: string;
  centered?: boolean;
}) {
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="Logo UndanganKita" width={size} height={Math.round(size * (64 / 72))} />
      <span className={textClassName}>
        Undangan<span className="text-gold">Kita</span>
      </span>
    </>
  );
  const cls = `inline-flex items-center gap-2 ${centered ? "justify-center" : ""}`;
  if (href === null) return <span className={cls}>{inner}</span>;
  return (
    <Link href={href} className={cls} aria-label="UndanganKita — beranda">
      {inner}
    </Link>
  );
}
