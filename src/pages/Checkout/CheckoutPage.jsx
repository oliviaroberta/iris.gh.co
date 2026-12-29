import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Lock, Smartphone, X } from 'lucide-react';
import Container from '../../components/common/Container';
import BackButton from '../../components/common/BackButton';
import { useCart } from '../../hooks/useCart';
import { formatCurrency } from '../../utils/formatCurrency';
import { DELIVERY_NOTE, deliveryAreas, findDiscount, mobileMoneyProviders, normaliseGhanaPhone } from '../../data/checkout';
import { checkPaymentStatus, startMobileMoneyCharge, submitOtp } from '../../services/checkout';
import './checkout.css';

const PROMPT_SECONDS = 180;
const POLL_EVERY_MS = 5000;
const FIRST_POLL_MS = 8000;
const pendingKey = 'iris-pending-payment';

const emptyCustomer = { fullName: '', email: '', phone: '', deliveryArea: 'accra', address: '', gpsAddress: '', notes: '' };

function validateCustomer(customer) {
  const errors = {};
  if (customer.fullName.trim().length < 2) errors.fullName = 'Please enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) errors.email = 'Please enter a valid email. Your receipt goes here.';
  if (!normaliseGhanaPhone(customer.phone)) errors.phone = 'Please enter a Ghana mobile number, for example 024 123 4567.';
  if (customer.address.trim().length < 5) errors.address = 'Please add your delivery address or a nearby landmark.';
  return errors;
}

function rememberPending(value) {
  try {
    if (value) sessionStorage.setItem(pendingKey, JSON.stringify(value));
    else sessionStorage.removeItem(pendingKey);
  } catch { /* storage unavailable */ }
}

function readPending() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingKey) || 'null');
    return saved && Date.now() - saved.startedAt < 10 * 60 * 1000 ? saved : null;
  } catch { return null; }
}

export default function CheckoutPage() {
  const { items, total: subtotal, clearCart } = useCart();
  const [customer, setCustomer] = useState(emptyCustomer);
  const [errors, setErrors] = useState({});
  const [codeInput, setCodeInput] = useState('');
  const [discount, setDiscount] = useState(null);
  const [codeMessage, setCodeMessage] = useState('');
  const [payment, setPayment] = useState({ open: false, step: 'details', phone: '', provider: 'mtn', message: '', reference: '', otp: '', secondsLeft: PROMPT_SECONDS });
  const [confirmed, setConfirmed] = useState(null);
  const pollTimer = useRef(null);
  const countdownTimer = useRef(null);
  const deadline = useRef(0);
  const dialogRef = useRef(null);
  const formRef = useRef(null);

  const discountAmount = discount ? Math.round(subtotal * discount.percent) / 100 : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const area = deliveryAreas.find((item) => item.id === customer.deliveryArea);

  const orderSnapshot = useMemo(() => ({
    items: items.map(({ name, size, quantity, price, images, lineId, optionLabel, type, timing }) => ({ name, size, quantity, price, image: images?.[0], lineId, optionLabel, type, timing })),
    subtotal, discountAmount, total, discountCode: discount?.code || '',
  }), [items, subtotal, discountAmount, total, discount]);

  const stopTimers = useCallback(() => {
    window.clearTimeout(pollTimer.current);
    window.clearInterval(countdownTimer.current);
  }, []);
  useEffect(() => stopTimers, [stopTimers]);

  const finishPaid = useCallback((reference) => {
    stopTimers();
    const saved = readPending();
    rememberPending(null);
    const snapshot = orderSnapshot.items.length ? orderSnapshot : (saved?.snapshot || orderSnapshot);
    setConfirmed((current) => current || { reference, ...snapshot });
    setPayment((current) => ({ ...current, open: false }));
    clearCart();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [clearCart, orderSnapshot, stopTimers]);

  const poll = useCallback(async (reference) => {
    const result = await checkPaymentStatus(reference);
    if (result.ok && result.state === 'paid') { finishPaid(reference); return; }
    if (result.ok && result.state === 'failed') {
      stopTimers(); rememberPending(null);
      setPayment((current) => ({ ...current, step: 'failed', message: result.message || 'The payment did not go through.' }));
      return;
    }
    if (result.ok && result.state === 'review') {
      stopTimers(); rememberPending(null);
      setPayment((current) => ({ ...current, step: 'review', message: result.message }));
      return;
    }
    if (Date.now() > deadline.current) {
      stopTimers();
      setPayment((current) => ({ ...current, step: 'timeout' }));
      return;
    }
    pollTimer.current = window.setTimeout(() => poll(reference), POLL_EVERY_MS);
  }, [finishPaid, stopTimers]);

  const startWaiting = useCallback((reference, message, startedAt = Date.now()) => {
    stopTimers();
    deadline.current = startedAt + (PROMPT_SECONDS + 30) * 1000;
    const tick = () => setPayment((current) => ({ ...current, secondsLeft: Math.max(0, Math.round((startedAt + PROMPT_SECONDS * 1000 - Date.now()) / 1000)) }));
    tick();
    countdownTimer.current = window.setInterval(tick, 1000);
    setPayment((current) => ({ ...current, open: true, step: 'waiting', reference, message: message || 'Check your phone and enter your mobile money PIN to approve the payment.' }));
    pollTimer.current = window.setTimeout(() => poll(reference), Math.max(1000, FIRST_POLL_MS - (Date.now() - startedAt)));
  }, [poll, stopTimers]);

  // If the page was refreshed mid-payment, pick up where we left off.
  useEffect(() => {
    const pending = readPending();
    if (pending?.reference) startWaiting(pending.reference, pending.message, pending.startedAt);
  }, [startWaiting]);

  // Keep keyboard focus inside the payment dialog.
  useEffect(() => {
    if (!payment.open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector('input, button:not(.checkout-dialog__close)')?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape' && ['details', 'failed'].includes(payment.step)) setPayment((current) => ({ ...current, open: false }));
      if (event.key !== 'Tab') return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]')];
      const first = focusable[0]; const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey); };
  }, [payment.open, payment.step]);

  const update = (field) => (event) => {
    setCustomer((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const applyCode = () => {
    const found = findDiscount(codeInput);
    if (!codeInput.trim()) { setDiscount(null); setCodeMessage(''); return; }
    if (!found) { setDiscount(null); setCodeMessage('That code is not valid.'); return; }
    setDiscount(found); setCodeMessage(`${found.code} applied: ${found.label}.`);
  };

  const openPayment = (event) => {
    event.preventDefault();
    const nextErrors = validateCustomer(customer);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    setPayment((current) => ({ ...current, open: true, step: 'details', phone: current.phone || customer.phone, message: '' }));
  };

  const sendPrompt = async (event) => {
    event.preventDefault();
    if (!normaliseGhanaPhone(payment.phone)) {
      setPayment((current) => ({ ...current, message: 'Please enter the mobile money number that will pay, for example 024 123 4567.' }));
      return;
    }
    setPayment((current) => ({ ...current, step: 'sending', message: '' }));
    const result = await startMobileMoneyCharge({
      customer,
      payment: { phone: payment.phone, provider: payment.provider },
      items: items.map((item) => ({ ...item.line, quantity: item.quantity })),
      discountCode: discount?.code || '',
    });

    if (!result.ok) {
      setPayment((current) => ({ ...current, step: 'failed', message: result.error || 'We could not start the payment.' }));
      if (result.fields?.some((field) => field in emptyCustomer)) setErrors(Object.fromEntries(result.fields.map((field) => [field, 'Please check this field.'])));
      return;
    }
    if (result.state === 'paid') { finishPaid(result.reference); return; }
    if (result.state === 'failed') { setPayment((current) => ({ ...current, step: 'failed', message: result.message })); return; }

    const startedAt = Date.now();
    rememberPending({ reference: result.reference, startedAt, message: result.message, snapshot: orderSnapshot });
    if (result.state === 'needs_otp') {
      setPayment((current) => ({ ...current, step: 'otp', reference: result.reference, message: result.message || 'Enter the code sent to your phone by text message.' }));
      return;
    }
    startWaiting(result.reference, result.message, startedAt);
  };

  const sendOtp = async (event) => {
    event.preventDefault();
    setPayment((current) => ({ ...current, step: 'sending' }));
    const result = await submitOtp(payment.reference, payment.otp);
    if (!result.ok) { setPayment((current) => ({ ...current, step: 'otp', message: result.error || 'That code was not accepted.' })); return; }
    if (result.state === 'paid') { finishPaid(payment.reference); return; }
    if (result.state === 'failed') { setPayment((current) => ({ ...current, step: 'failed', message: result.message })); return; }
    startWaiting(payment.reference, result.message);
  };

  const checkAgain = () => {
    setPayment((current) => ({ ...current, step: 'waiting' }));
    deadline.current = Date.now() + 20_000;
    poll(payment.reference);
  };

  if (confirmed) {
    return <section className="page-section checkout-page"><Container>
      <div className="checkout-confirmed">
        <CheckCircle2 aria-hidden="true" />
        <p className="eyebrow">Payment received</p>
        <h1>Thank you. Your order is confirmed.</h1>
        <p>Your order reference is <strong>{confirmed.reference}</strong>. Keep it in case you need to contact us.</p>
        <p>{confirmed.items?.some((item) => item.type === 'preorder') ? 'Your pre-order pieces are now being made for you. ' : ''}{DELIVERY_NOTE} We will be in touch on {customer.phone || 'your phone'} to arrange delivery.</p>
        {confirmed.items?.some((item) => item.type === 'preorder') && <p className="checkout-confirmed__small">If a chosen fabric becomes unavailable, we’ll offer you another print or a full refund.</p>}
        {confirmed.items?.length > 0 && <ul className="checkout-confirmed__items">{confirmed.items.map((item) => <li key={item.lineId}><span>{item.quantity} × {item.name}, {item.optionLabel}, size {item.size}<small>{item.type === 'ready' ? 'Ready to wear' : 'Pre-order'} · {item.timing}</small></span><span>{formatCurrency(item.price * item.quantity)}</span></li>)}{confirmed.discountAmount > 0 && <li><span>Discount ({confirmed.discountCode})</span><span>−{formatCurrency(confirmed.discountAmount)}</span></li>}<li className="is-total"><span>Paid</span><span>{formatCurrency(confirmed.total)}</span></li></ul>}
        <Link className="checkout-button" to="/shop">Continue shopping</Link>
      </div>
    </Container></section>;
  }

  if (!items.length && !payment.open) {
    return <section className="page-section checkout-page"><Container>
      <div className="checkout-empty"><h1>Your bag is empty.</h1><p>Add a piece to your bag to check out.</p><Link className="checkout-button" to="/shop">Explore the collection</Link></div>
    </Container></section>;
  }

  const fieldProps = (name) => ({ id: `checkout-${name}`, name, value: customer[name], onChange: update(name), 'aria-invalid': errors[name] ? 'true' : undefined, 'aria-describedby': errors[name] ? `checkout-${name}-error` : undefined });
  const fieldError = (name) => errors[name] ? <span className="checkout-field__error" id={`checkout-${name}-error`}>{errors[name]}</span> : null;

  return <section className="page-section checkout-page"><Container>
    <div className="page-back page-back--inline"><BackButton fallback="/cart" /></div>
    <p className="eyebrow">Checkout</p>
    <h1 className="checkout-title">Delivery and payment</h1>

    <div className="checkout-layout">
      <form className="checkout-form" onSubmit={openPayment} noValidate ref={formRef}>
        <fieldset>
          <legend>Your details</legend>
          <label className="checkout-field" htmlFor="checkout-fullName">Full name<input {...fieldProps('fullName')} autoComplete="name" />{fieldError('fullName')}</label>
          <div className="checkout-row">
            <label className="checkout-field" htmlFor="checkout-phone">Phone (WhatsApp)<input {...fieldProps('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="024 123 4567" />{fieldError('phone')}</label>
            <label className="checkout-field" htmlFor="checkout-email">Email<input {...fieldProps('email')} type="email" autoComplete="email" />{fieldError('email')}</label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Delivery</legend>
          <div className="checkout-areas" role="radiogroup" aria-label="Delivery area">
            {deliveryAreas.map((option) => <label key={option.id} className={`checkout-area${customer.deliveryArea === option.id ? ' is-selected' : ''}`}>
              <input type="radio" name="deliveryArea" value={option.id} checked={customer.deliveryArea === option.id} onChange={update('deliveryArea')} />
              <span>{option.label}</span>
              <small>{option.fee === null ? 'Fee paid on delivery' : formatCurrency(option.fee)}</small>
            </label>)}
          </div>
          <label className="checkout-field" htmlFor="checkout-address">Address or nearest landmark<textarea {...fieldProps('address')} rows="3" autoComplete="street-address" placeholder="House number, street, area, landmark" />{fieldError('address')}</label>
          <div className="checkout-row">
            <label className="checkout-field" htmlFor="checkout-gpsAddress"><span>Ghana Post GPS address <small>(optional)</small></span><input {...fieldProps('gpsAddress')} placeholder="GA-123-4567" /></label>
            <label className="checkout-field" htmlFor="checkout-notes"><span>Delivery notes <small>(optional)</small></span><input {...fieldProps('notes')} placeholder="Best time to call, gate colour…" /></label>
          </div>
          <p className="checkout-note">{DELIVERY_NOTE}</p>
        </fieldset>

        <button className="checkout-button checkout-button--pay" type="submit"><Smartphone aria-hidden="true" />Pay {formatCurrency(total)} with Mobile Money</button>
        {items.some((item) => item.type === 'preorder') && <p className="checkout-note checkout-note--preorder">Pre-order pieces are made for you after payment. If a chosen fabric becomes unavailable, we’ll offer you another print or a full refund.</p>}
        <p className="checkout-policies">By placing your order you agree to our <Link to="/shipping-delivery">Shipping &amp; Delivery</Link> and <Link to="/returns-exchanges">Returns &amp; Exchanges</Link> policies.</p>
        <p className="checkout-secure"><Lock aria-hidden="true" />Secured by Paystack. You approve the payment on your own phone with your PIN. IRIS never sees your PIN.</p>
      </form>

      <aside className="checkout-summary" aria-label="Order summary">
        <h2>Your order</h2>
        <ul>{items.map((item) => <li key={item.lineId}>
          <img src={item.images[0]} alt="" />
          <div><p>{item.name}</p><small>{item.optionLabel} · Size {item.size} · Qty {item.quantity}</small><small className={`checkout-summary__timing${item.type === 'ready' ? ' is-ready' : ''}`}>{item.type === 'ready' ? 'Ready to wear' : 'Pre-order'} · {item.timing}</small></div>
          <span>{formatCurrency(item.price * item.quantity)}</span>
        </li>)}</ul>
        <div className="checkout-code">
          <label htmlFor="checkout-code" className="sr-only">Discount code</label>
          <input id="checkout-code" value={codeInput} onChange={(event) => setCodeInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyCode(); } }} placeholder="Discount code" autoCapitalize="characters" />
          <button type="button" onClick={applyCode}>Apply</button>
        </div>
        {codeMessage && <p className={`checkout-code__message${discount ? ' is-applied' : ''}`} role="status">{codeMessage}</p>}
        <dl>
          <div><dt>Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div>
          {discount && <div><dt>Discount ({discount.code})</dt><dd>−{formatCurrency(discountAmount)}</dd></div>}
          <div><dt>Delivery</dt><dd>{area?.fee === null ? 'Paid on delivery' : formatCurrency(area?.fee || 0)}</dd></div>
          <div className="is-total"><dt>Total to pay now</dt><dd>{formatCurrency(total)}</dd></div>
        </dl>
      </aside>
    </div>

    {payment.open && <div className="checkout-dialog-backdrop">
      <div className="checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="checkout-dialog-title" ref={dialogRef}>
        {['details', 'failed', 'timeout', 'review'].includes(payment.step) && <button type="button" className="checkout-dialog__close" aria-label="Close" onClick={() => { stopTimers(); setPayment((current) => ({ ...current, open: false })); }}><X /></button>}

        {payment.step === 'details' && <form onSubmit={sendPrompt}>
          <p className="eyebrow">Mobile Money</p>
          <h2 id="checkout-dialog-title">Pay {formatCurrency(total)}</h2>
          <p>Enter the number that will pay. We'll send a prompt to that phone, and you approve it with your PIN.</p>
          <fieldset className="checkout-networks"><legend>Network</legend>
            {mobileMoneyProviders.map((provider) => <label key={provider.id} className={payment.provider === provider.id ? 'is-selected' : ''}><input type="radio" name="provider" value={provider.id} checked={payment.provider === provider.id} onChange={() => setPayment((current) => ({ ...current, provider: provider.id }))} />{provider.label}</label>)}
          </fieldset>
          <label className="checkout-field" htmlFor="checkout-momo">Mobile money number<input id="checkout-momo" type="tel" inputMode="tel" autoComplete="tel" value={payment.phone} onChange={(event) => setPayment((current) => ({ ...current, phone: event.target.value, message: '' }))} placeholder="024 123 4567" aria-invalid={payment.message ? 'true' : undefined} /></label>
          {payment.message && <p className="checkout-dialog__error" role="alert">{payment.message}</p>}
          <button className="checkout-button" type="submit">Send payment prompt</button>
        </form>}

        {payment.step === 'sending' && <div className="checkout-dialog__state" aria-live="polite">
          <Loader2 className="checkout-spin" aria-hidden="true" />
          <h2 id="checkout-dialog-title">Contacting your network…</h2>
          <p>This takes a few seconds.</p>
        </div>}

        {payment.step === 'waiting' && <div className="checkout-dialog__state" aria-live="polite">
          <Smartphone className="checkout-pulse" aria-hidden="true" />
          <h2 id="checkout-dialog-title">Check your phone</h2>
          <p>{payment.message}</p>
          <p className="checkout-dialog__hint">Enter your mobile money PIN on your phone to approve {formatCurrency(total)}. Keep this page open.</p>
          {payment.secondsLeft > 0 ? <p className="checkout-dialog__timer">{Math.floor(payment.secondsLeft / 60)}:{String(payment.secondsLeft % 60).padStart(2, '0')} left to approve</p> : <p className="checkout-dialog__timer">Confirming your payment…</p>}
          <p className="checkout-dialog__small">No prompt? On MTN, dial <strong>*170#</strong> and choose <em>My Wallet → My Approvals</em>.</p>
        </div>}

        {payment.step === 'otp' && <form onSubmit={sendOtp}>
          <p className="eyebrow">One more step</p>
          <h2 id="checkout-dialog-title">Enter the code</h2>
          <p>{payment.message}</p>
          <label className="checkout-field" htmlFor="checkout-otp">Code from text message<input id="checkout-otp" inputMode="numeric" autoComplete="one-time-code" value={payment.otp} onChange={(event) => setPayment((current) => ({ ...current, otp: event.target.value }))} /></label>
          <button className="checkout-button" type="submit">Continue</button>
        </form>}

        {payment.step === 'failed' && <div className="checkout-dialog__state">
          <h2 id="checkout-dialog-title">Payment not completed</h2>
          <p>{payment.message} No money has been taken for this attempt.</p>
          <button className="checkout-button" type="button" onClick={() => setPayment((current) => ({ ...current, step: 'details', message: '', otp: '' }))}>Try again</button>
        </div>}

        {payment.step === 'timeout' && <div className="checkout-dialog__state">
          <h2 id="checkout-dialog-title">We haven't received confirmation yet</h2>
          <p>If you approved the payment, it may still be processing. <strong>Please don't pay again.</strong></p>
          <p className="checkout-dialog__small">Reference: <strong>{payment.reference}</strong></p>
          <button className="checkout-button" type="button" onClick={checkAgain}>Check again</button>
          <button className="checkout-link" type="button" onClick={() => { rememberPending(null); setPayment((current) => ({ ...current, step: 'details', message: '' })); }}>I didn't approve it, try again</button>
        </div>}

        {payment.step === 'review' && <div className="checkout-dialog__state">
          <h2 id="checkout-dialog-title">We're checking your payment</h2>
          <p>{payment.message}</p>
          <p className="checkout-dialog__small">Reference: <strong>{payment.reference}</strong></p>
        </div>}
      </div>
    </div>}
  </Container></section>;
}
