export default function Logo() {
  return (
    <header className="brand">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect width="48" height="48" rx="14" fill="#c2452d" />
        <path d="M9 15c5-3 10-2 15 2 5-4 10-5 15-2v19c-5-2-10-1-15 3-5-4-10-5-15-3z" fill="#fff" />
        <path d="M24 30c-9-5-6-11-2.5-10 1.3.3 2.1 1.3 2.5 2.2.4-.9 1.2-1.9 2.5-2.2 3.500-1 6.500 5-2.500 10z" fill="#e8735a" />
      </svg>
      <div>
        <h1>Pookie<b>Bookie</b></h1>
        <p>Fall in love with your books</p>
      </div>
    </header>
  );
}
