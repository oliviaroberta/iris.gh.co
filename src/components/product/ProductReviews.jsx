import { useEffect, useId, useRef, useState } from 'react';
import { Star, X } from 'lucide-react';
import Container from '../common/Container';
import './product-reviews.css';

const EMPTY_FORM = { name: '', rating: 0, review: '', email: '', website: '' };
const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

function Stars({ value, size = 'sm' }) {
  return <span className={`review-stars review-stars--${size}`} aria-label={`${value} out of 5 stars`} role="img">
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden="true" className={n <= value ? 'is-on' : ''} />)}
  </span>;
}

const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.valueOf()) ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
};

export default function ProductReviews({ product }) {
  const [reviews, setReviews] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [state, setState] = useState({ status: 'idle', message: '' });
  const formId = useId();
  const dialogRef = useRef(null);
  const openerRef = useRef(null);

  // Native <dialog>: traps focus, closes on Escape, and is announced as a dialog by screen readers.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.classList.add('has-modal');
    }
    if (!open && dialog.open) dialog.close();
    return undefined;
  }, [open]);

  function closeModal() {
    setOpen(false);
    setState((current) => (current.status === 'sent' ? current : { status: 'idle', message: '' }));
    document.documentElement.classList.remove('has-modal');
    openerRef.current?.focus();
  }

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reviews?product=${encodeURIComponent(product.slug)}`)
      .then((response) => (response.ok ? response.json() : { reviews: [] }))
      .then((json) => { if (!cancelled) setReviews(Array.isArray(json.reviews) ? json.reviews : []); })
      .catch(() => { if (!cancelled) setReviews([]); });
    return () => { cancelled = true; };
  }, [product.slug]);

  const clearError = () => setState((current) => (current.status === 'error' ? { status: 'idle', message: '' } : current));
  const update = (field) => (event) => { clearError(); setForm((current) => ({ ...current, [field]: event.target.value })); };
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;

  async function submit(event) {
    event.preventDefault();
    if (!form.rating) return setState({ status: 'error', message: 'Please choose a star rating.' });
    setState({ status: 'sending', message: '' });
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, product: product.slug }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.ok) throw new Error(json.error || 'Your review couldn’t be sent. Please try again.');
      setForm(EMPTY_FORM);
      setState({ status: 'sent', message: '' });
    } catch (error) {
      setState({ status: 'error', message: error.message });
    }
  }

  return <Container className="product-reviews" id="reviews">
    <div className="product-reviews__heading">
      <div>
        <p className="eyebrow">From our customers</p>
        <h2>Reviews</h2>
        {reviews.length > 0 && <p className="product-reviews__summary"><Stars value={Math.round(average)} /> {average.toFixed(1)} · {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</p>}
      </div>
      <button type="button" ref={openerRef} onClick={() => { setState({ status: 'idle', message: '' }); setOpen(true); }} aria-haspopup="dialog" aria-controls={formId}>Write a review</button>
    </div>

    <dialog ref={dialogRef} className="review-modal" id={formId} aria-labelledby={`${formId}-title`}
      onClose={() => { if (open) closeModal(); }}
      onClick={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
      <div className="review-modal__panel">
      <button type="button" className="review-modal__close" onClick={closeModal} aria-label="Close"><X aria-hidden="true" /></button>
      {state.status === 'sent'
        ? <div className="product-reviews__thanks" role="status">
            <p id={`${formId}-title`}>Thank you for your review.</p>
            <span>It will appear here once it has been approved.</span>
            <button type="button" onClick={() => { closeModal(); setState({ status: 'idle', message: '' }); }}>Close</button>
          </div>
        : <form className="product-reviews__form" onSubmit={submit} noValidate>
            <p className="product-reviews__form-title" id={`${formId}-title`}>Review the {product.name}</p>
            <fieldset className="product-reviews__rating">
              <legend>Your rating</legend>
              <div className="product-reviews__rating-stars">
                {[1, 2, 3, 4, 5].map((n) => <label key={n} className={n <= form.rating ? 'is-on' : ''}>
                  <input type="radio" name="rating" value={n} checked={form.rating === n} onChange={() => { clearError(); setForm((current) => ({ ...current, rating: n })); }} />
                  <Star aria-hidden="true" /><span className="sr-only">{n} {n === 1 ? 'star' : 'stars'}</span>
                </label>)}
                <span className="product-reviews__rating-word">{RATING_WORDS[form.rating]}</span>
              </div>
            </fieldset>
            <label className="product-reviews__field"><span>Your review</span>
              <textarea value={form.review} onChange={update('review')} rows={5} maxLength={1500} required placeholder="How do they fit? How do you wear them?" />
            </label>
            <div className="product-reviews__row">
              <label className="product-reviews__field"><span>Name shown with your review</span>
                <input value={form.name} onChange={update('name')} maxLength={60} autoComplete="name" required />
              </label>
              <label className="product-reviews__field"><span>Email <em>(optional, never shown)</em></span>
                <input type="email" value={form.email} onChange={update('email')} maxLength={120} autoComplete="email" />
              </label>
            </div>
            <label className="product-reviews__trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={update('website')} /></label>
            {state.status === 'error' && <p className="product-reviews__error" role="alert">{state.message}</p>}
            <div className="product-reviews__actions">
              <button type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending…' : 'Submit review'}</button>
              <button type="button" className="product-reviews__cancel" onClick={closeModal}>Cancel</button>
            </div>
            <p className="product-reviews__note">Reviews are checked by the IRIS team before they appear.</p>
          </form>}
      </div>
    </dialog>

    {reviews.length > 0
      ? <ul className="product-reviews__list">
          {reviews.map((review) => <li key={review.id} className="product-reviews__item">
            <Stars value={review.rating} />
            <p className="product-reviews__text">{review.text}</p>
            <p className="product-reviews__meta">{review.name}{formatDate(review.date) && <> · {formatDate(review.date)}</>}</p>
          </li>)}
        </ul>
      : <div className="product-reviews__empty"><p>A considered experience, in your words.</p><span>Be the first to review the {product.name}.</span></div>}
  </Container>;
}
