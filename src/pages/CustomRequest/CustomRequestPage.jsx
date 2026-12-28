import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react';
import Container from '../../components/common/Container';
import { useCatalog } from '../../hooks/useCatalog';
import { normaliseGhanaPhone } from '../../data/checkout';
import '../Checkout/checkout.css';
import './custom-request.css';

const FABRIC_OPTIONS = [
  { id: 'dropoff', label: 'I’ll drop my fabric at the studio' },
  { id: 'rider', label: 'I’ll send my fabric by rider' },
  { id: 'source', label: 'Please find a similar print for me' },
];

// Shrinks the photo in the browser so uploads stay quick on mobile data.
function compressImage(file, maxSide = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    image.src = url;
  });
}

export default function CustomRequestPage() {
  const { products, denimColours } = useCatalog();
  const [searchParams] = useSearchParams();
  const customisable = useMemo(() => products.filter((product) => product.allowCustomRequests), [products]);
  const initialStyle = customisable.some((item) => item.slug === searchParams.get('style')) ? searchParams.get('style') : (customisable[0]?.slug || '');
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', style: initialStyle, denim: '', size: '', fabricSource: 'dropoff', notes: '', website: '' });
  const [photo, setPhoto] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ status: 'idle', message: '', reference: '' });
  const fileRef = useRef(null);
  const formRef = useRef(null);

  const product = customisable.find((item) => item.slug === form.style);
  const denims = denimColours.filter((item) => item.available);
  const update = (field) => (event) => { setForm((current) => ({ ...current, [field]: event.target.value })); setErrors((current) => ({ ...current, [field]: '' })); };

  const choosePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setPhotoError('Please choose a photo.'); return; }
    try {
      setPhotoError('');
      setPhoto(await compressImage(file));
    } catch {
      setPhotoError('We could not read that photo. Please try another one.');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Please enter your name.';
    if (!normaliseGhanaPhone(form.phone)) next.phone = 'Please enter a Ghana mobile number, e.g. 024 123 4567.';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Please check your email.';
    if (form.fabricSource === 'source' && !photo && form.notes.trim().length < 5) next.notes = 'Add a photo or describe the print you would like.';
    setErrors(next);
    if (Object.keys(next).length) { formRef.current?.querySelector('[aria-invalid="true"]')?.focus(); return; }

    setState({ status: 'sending', message: '', reference: '' });
    let body;
    try {
      const response = await fetch('/api/custom-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...form, photo }),
      });
      body = await response.json().catch(() => null);
    } catch {
      body = null;
    }
    if (!body?.ok) {
      if (body?.fields) setErrors(Object.fromEntries(body.fields.map((field) => [field, 'Please check this.'])));
      setState({ status: 'error', message: body?.error || 'We could not send your request. Check your connection and try again.', reference: '' });
      return;
    }
    setState({ status: 'sent', message: '', reference: body.reference });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (state.status === 'sent') {
    return <section className="page-section"><Container><div className="checkout-confirmed">
      <CheckCircle2 aria-hidden="true" />
      <p className="eyebrow">Request received</p>
      <h1>Thank you, we’ll be in touch.</h1>
      <p>We’ll look at your fabric and message you on WhatsApp at <strong>{form.phone}</strong> with a price and timing, usually within a day.</p>
      <p className="checkout-confirmed__small">Your request reference is <strong>{state.reference}</strong>. Nothing has been charged.</p>
      <Link className="checkout-button" to="/shop">Back to the shop</Link>
    </div></Container></section>;
  }

  const fieldProps = (name) => ({ id: `custom-${name}`, name, value: form[name], onChange: update(name), 'aria-invalid': errors[name] ? 'true' : undefined });
  const fieldError = (name) => errors[name] ? <span className="checkout-field__error">{errors[name]}</span> : null;

  return <section className="page-section custom-request"><Container>
    <div className="custom-request__intro">
      <p className="eyebrow">Custom pair</p>
      <h1 className="checkout-title">Your Ankara, our denim.</h1>
      <p>Got a fabric you love? Send us a photo and tell us which IRIS style you’d like. We’ll check it and reply on WhatsApp with a price and timing before you pay anything.</p>
    </div>

    <form className="checkout-form custom-request__form" onSubmit={submit} noValidate ref={formRef}>
      <input type="text" name="website" value={form.website} onChange={update('website')} className="custom-request__trap" tabIndex="-1" autoComplete="off" aria-hidden="true" />

      <fieldset>
        <legend>Your fabric</legend>
        <div className="custom-request__photo">
          {photo
            ? <div className="custom-request__preview"><img src={photo} alt="Your fabric" /><button type="button" onClick={() => setPhoto('')} aria-label="Remove photo"><X /></button></div>
            : <button type="button" className="custom-request__upload" onClick={() => fileRef.current?.click()}><ImagePlus aria-hidden="true" /><span><strong>Add a photo of the fabric</strong><small>Lay it flat in daylight. Or a photo of a style you’ve seen.</small></span></button>}
          <input ref={fileRef} type="file" accept="image/*" onChange={choosePhoto} hidden />
          {photoError && <span className="checkout-field__error">{photoError}</span>}
        </div>
        <div className="checkout-areas custom-request__sources" role="radiogroup" aria-label="How we get the fabric">
          {FABRIC_OPTIONS.map((option) => <label key={option.id} className={`checkout-area${form.fabricSource === option.id ? ' is-selected' : ''}`}>
            <input type="radio" name="fabricSource" value={option.id} checked={form.fabricSource === option.id} onChange={update('fabricSource')} />
            <span>{option.label}</span>
          </label>)}
        </div>
      </fieldset>

      <fieldset>
        <legend>Your jeans</legend>
        <div className="checkout-row">
          <label className="checkout-field" htmlFor="custom-style">Style<select {...fieldProps('style')}>{customisable.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
          <label className="checkout-field" htmlFor="custom-denim">Denim colour<select {...fieldProps('denim')}><option value="">Not sure yet</option>{denims.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label>
        </div>
        <label className="checkout-field" htmlFor="custom-size">Size<select {...fieldProps('size')}><option value="">Not sure yet</option>{(product?.sizes || []).map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
        <label className="checkout-field" htmlFor="custom-notes"><span>Anything else? <small>(optional)</small></span><textarea {...fieldProps('notes')} rows="3" placeholder="Where you’d like the print, your height for length, a deadline…" />{fieldError('notes')}</label>
      </fieldset>

      <fieldset>
        <legend>Your details</legend>
        <label className="checkout-field" htmlFor="custom-fullName">Full name<input {...fieldProps('fullName')} autoComplete="name" />{fieldError('fullName')}</label>
        <div className="checkout-row">
          <label className="checkout-field" htmlFor="custom-phone">WhatsApp number<input {...fieldProps('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="024 123 4567" />{fieldError('phone')}</label>
          <label className="checkout-field" htmlFor="custom-email"><span>Email <small>(optional)</small></span><input {...fieldProps('email')} type="email" autoComplete="email" />{fieldError('email')}</label>
        </div>
      </fieldset>

      {state.status === 'error' && <p className="checkout-dialog__error" role="alert">{state.message}</p>}
      <button className="checkout-button checkout-button--pay" type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? <><Loader2 className="checkout-spin" aria-hidden="true" />Sending…</> : 'Send my request'}</button>
      <p className="checkout-secure">Nothing is charged now. We’ll confirm the price on WhatsApp first.</p>
    </form>
  </Container></section>;
}
