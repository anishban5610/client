import { useEffect, useState } from 'react';

const ACCENTS = [['purple', '#8b3fe8'], ['gold', '#d4a017']];

/** TEMPORARY: floating accent-colour picker for choosing the 10% colour. Remove once chosen. */
export default function PaletteSwitcher() {
  const [accent, setAccent] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('accent') || localStorage.getItem('accent') || 'purple');
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
    localStorage.setItem('accent', accent);
  }, [accent]);
  return (
    <div className="palette no-print" role="group" aria-label="Preview accent colour">
      <span>Accent</span>
      {ACCENTS.map(([name, c]) => (
        <button key={name} type="button" title={name} aria-label={name} className={accent === name ? 'active' : ''} style={{ background: c }} onClick={() => setAccent(name)} />
      ))}
    </div>
  );
}
