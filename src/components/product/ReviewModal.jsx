import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Star, X } from 'lucide-react';

const emptyForm = { name: '', email: '', rating: 0, title: '', review: '' };

export default function ReviewModal({ open, onClose, product }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector('button')?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { onClose(); return; }
      if (event.key !== 'Tab') return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled])')];
      const first = focusable[0]; const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); };
  }, [open, onClose]);
  if (!open) return null;

  const update = (field, value) => { setForm((current) => ({ ...current, [field]: value })); setErrors((current) => ({ ...current, [field]: '' })); };
  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Please enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) nextErrors.email = 'Please enter a valid email address.';
    if (!form.rating) nextErrors.rating = 'Please choose a rating.';
    if (form.review.trim().length < 10) nextErrors.review = 'Please write at least 10 characters.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { dialogRef.current?.querySelector('[aria-invalid="true"]')?.focus(); return; }
    try {
      const key = 'iris-pending-reviews-v1';
      const pending = JSON.parse(window.sessionStorage.getItem(key) || '[]');
      window.sessionStorage.setItem(key, JSON.stringify([...pending, { productSlug: product.slug, name: form.name.trim(), rating: form.rating, title: form.title.trim(), review: form.review.trim(), submittedAt: new Date().toISOString() }]));
    } catch { /* Confirmation remains available if session storage is blocked. */ }
    setSubmitted(true);
  };
  const close = () => { setForm(emptyForm); setErrors({}); setSubmitted(false); onClose(); };

  return createPortal(<div className="review-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
    <div ref={dialogRef} className="review-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="review-modal-title">
      <button className="review-modal__close" type="button" onClick={close} aria-label="Close review form"><X aria-hidden="true" /></button>
      {!submitted ? <form onSubmit={submit} noValidate>
        <h2 id="review-modal-title">Add a Review</h2>
        <p>Share your experience with this piece. Your email will remain private.</p>
        <label>Customer Name <span>*</span><input value={form.name} onChange={(event) => update('name', event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'review-name-error' : undefined} />{errors.name && <small id="review-name-error">{errors.name}</small>}</label>
        <label>Email <span>* <em>(private)</em></span><input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'review-email-error' : undefined} />{errors.email && <small id="review-email-error">{errors.email}</small>}</label>
        <fieldset className="review-modal__rating" aria-invalid={Boolean(errors.rating)}><legend>Rating *</legend><div>{[1, 2, 3, 4, 5].map((rating) => <button type="button" key={rating} aria-label={`${rating} star${rating === 1 ? '' : 's'}`} aria-pressed={form.rating === rating} onClick={() => update('rating', rating)}><Star fill={rating <= form.rating ? 'currentColor' : 'none'} /></button>)}</div>{errors.rating && <small>{errors.rating}</small>}</fieldset>
        <label>Title <span><em>(optional)</em></span><input value={form.title} onChange={(event) => update('title', event.target.value)} /></label>
        <label>Your Review <span>*</span><textarea rows="6" value={form.review} onChange={(event) => update('review', event.target.value)} aria-invalid={Boolean(errors.review)} aria-describedby={errors.review ? 'review-copy-error' : undefined} />{errors.review && <small id="review-copy-error">{errors.review}</small>}</label>
        <button className="review-modal__submit" type="submit">Submit Review</button>
      </form> : <div className="review-modal__success"><h2 id="review-modal-title">Thank you</h2><p>Your review has been saved for this session and is awaiting moderation.</p><button type="button" onClick={close}>Close</button></div>}
    </div>
  </div>, document.body);
}
