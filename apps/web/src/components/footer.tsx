export function Footer() {
  return (
    <footer className="border-t border-hairline">
      <div className="container-x flex flex-col gap-2 py-10 text-xs uppercase tracking-widest text-muted md:flex-row md:items-center md:justify-between">
        <span>© {new Date().getFullYear()} events.ru</span>
        <span>For foreigners in Russia</span>
      </div>
    </footer>
  );
}
