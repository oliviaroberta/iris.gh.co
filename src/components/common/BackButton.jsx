import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

// Goes back to the previous page on this site, where ScrollManager puts the visitor back where
// they were. If the page was opened directly (a shared link, a new tab), there is no previous
// page here, so it goes to `fallback` instead of leaving the site.
export default function BackButton({ fallback = '/', label = 'Back', className = '' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const hasHistory = location.key !== 'default' && window.history.length > 1;

  return <button type="button" className={`back-button ${className}`.trim()} onClick={() => (hasHistory ? navigate(-1) : navigate(fallback))}>
    <ArrowLeft aria-hidden="true" /><span>{label}</span>
  </button>;
}
