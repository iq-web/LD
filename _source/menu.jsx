/* menu.jsx — DOiT V5 menu, product sheet and cart. React 18 + Motion (motion/react).
   Build: esbuild menu.jsx --bundle --minify --format=iife --outfile=js/menu.js */
import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, LayoutGroup, MotionConfig, animate, useReducedMotion } from 'motion/react';
import { Coffee, Cake, Glass, Drop, Lovely, Category, Sun1, Wind, Timer1, Flash, Magicpen, Star1 } from 'iconsax-react';

const D = window.DOIT;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const emit = (n, d) => window.dispatchEvent(new CustomEvent(n, { detail: d }));
const spring = { type: 'spring', stiffness: 420, damping: 36, mass: .9 };
const soft = { type: 'spring', stiffness: 200, damping: 28 };
const expo = [0.22, 1, 0.36, 1];
const byId = (id) => D.items.find((i) => i.id === id);
const extra = (list, id) => (list.find((x) => x.id === id) || { extra: 0 }).extra;
const unit = (it, size, milk) => it.price + (it.drink ? extra(D.sizes, size) : 0) + (it.hasMilk ? extra(D.milks, milk) : 0);

/* ───────── hooks ───────── */
function useLang() {
  const [lang, set] = useState(document.documentElement.lang === 'en' ? 'en' : 'ar');
  useEffect(() => { const f = (e) => set(e.detail); addEventListener('doit:lang', f); return () => removeEventListener('doit:lang', f); }, []);
  const t = useCallback((s) => (lang === 'ar' ? s : D.en[s] || D.en[s.trim()] || s), [lang]);
  return { lang, t, rtl: lang === 'ar' };
}
function useMedia(q) {
  const [m, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const mq = matchMedia(q), f = () => set(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [q]);
  return m;
}

/* ───────── icons ───────── */
const Ic = ({ id, ...p }) => <svg className="ic" {...p}><use href={'#i-' + id} /></svg>;
const Plus = () => <svg className="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>;
const Minus = () => <svg className="ic" viewBox="0 0 24 24"><path d="M5 12h14" /></svg>;
const Search = () => <svg className="ic" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>;
const Trash = () => <svg className="ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" /></svg>;

/* ───────── price ───────── */
function Num({ value, format }) {
  const ref = useRef(null), prev = useRef(null);
  useLayoutEffect(() => {
    const from = prev.current; prev.current = value;
    if (!ref.current) return;
    if (from === null || from === value) { ref.current.textContent = format(value); return; }
    const c = animate(from, value, { duration: .6, ease: expo, onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v); } });
    return () => c.stop();
  }, [value, format]);
  return <b ref={ref} />;
}
function Price({ iqd, cur, t }) {
  const fmt = useCallback((v) => (cur === 'USD' ? '$' + (v / D.usdRate).toFixed(2) : Math.round(v).toLocaleString('en-US')), [cur]);
  return <span className="price" dir="ltr"><Num value={iqd} format={fmt} />{cur === 'IQD' && <small>{t('د.ع')}</small>}</span>;
}

/* ───────── segmented control with a shared-layout pill ───────── */
function Seg({ id, options, value, onChange, t, cur, base }) {
  return (
    <LayoutGroup id={id}>
      <div className="seg" role="radiogroup">
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
            {value === o.id && <motion.i layoutId="pill" className="seg__pill" transition={spring} />}
            <span>{t(o.id)}</span>
            {o.extra > 0 && <small dir="ltr">+{cur === 'USD' ? '$' + (o.extra / D.usdRate).toFixed(2) : o.extra.toLocaleString('en-US')}</small>}
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

const CAT_IC = { all: Category, espresso: Coffee, iced: Glass, filter: Drop, special: Lovely, bakery: Cake };
const kcal = (it) => (it.specs.find((x) => /سعر/.test(x)) || '').replace(/[^0-9]/g, '');

/* inline stepper that replaces the + once the item is in the order */
function CardBuy({ it, t, inCart, onQuick, onStep }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {inCart > 0 ? (
        <motion.div key="s" className="mstep" dir="ltr" initial={{ opacity: 0, scale: .8, width: 42 }} animate={{ opacity: 1, scale: 1, width: 'auto' }} exit={{ opacity: 0, scale: .8 }} transition={spring}
          onClick={(e) => e.stopPropagation()}>
          <motion.button whileTap={{ scale: .8 }} type="button" aria-label={t('تقليل')} onClick={() => onStep(it, -1)}><Minus /></motion.button>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.b key={inCart} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: .22 }}>{inCart}</motion.b>
          </AnimatePresence>
          <motion.button whileTap={{ scale: .8 }} type="button" aria-label={t('زيادة')} onClick={(e) => onQuick(it, e.currentTarget.closest('.mcard').querySelector('img'))}><Plus /></motion.button>
        </motion.div>
      ) : (
        <motion.button key="a" type="button" className="qadd" aria-label={t('إضافة سريعة') + ' — ' + t(it.name)} initial={{ opacity: 0, scale: .8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .8 }}
          whileHover={{ scale: 1.08, rotate: 90 }} whileTap={{ scale: .82 }} transition={spring}
          onClick={(e) => { e.stopPropagation(); onQuick(it, e.currentTarget.closest('.mcard').querySelector('img')); }}>
          <Plus />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/* today's pick — a large feature card, rotates daily among the tagged items */
function Featured({ t, cur, onOpen, onQuick, inCartOf }) {
  const picks = D.items.filter((i) => i.tag);
  const day = Math.floor(Date.now() / 864e5);
  const it = picks[day % picks.length];
  if (!it) return null;
  return (
    <motion.article className="mfeat glass3d" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 1, ease: expo }}
      onClick={() => onOpen(it.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onOpen(it.id); }}>
      <div className="mfeat__media"><img src={it.img} alt={t(it.name)} loading="lazy" />{it.temp === 'hot' && <span className="mcard__steam" style={{ opacity: 1, top: '22%' }}><i /><i /><i /></span>}</div>
      <div className="mfeat__body">
        <span className="mfeat__badge"><Star1 size={16} variant="Bold" />{t('اختيار اليوم')}</span>
        <h3>{t(it.name)}</h3>
        <p>{t(it.notes)}</p>
        <p style={{ color: 'var(--muted)', fontSize: 14 }}>{t('مختارات الباريستا لهذا اليوم، تنصحك بيها قبل لا تختار.')}</p>
        <div className="mfeat__row">
          <Price iqd={it.price} cur={cur} t={t} />
          <motion.button type="button" className="btn btn--primary" whileTap={{ scale: .95 }} onClick={(e) => { e.stopPropagation(); onQuick(it, e.currentTarget.closest('.mfeat').querySelector('img')); }}>
            <span>{t('أضفه للطلب')}</span>{inCartOf(it.id) > 0 && <b className="num" dir="ltr" style={{ opacity: .7 }}>· {inCartOf(it.id)}</b>}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}

/* ───────── menu card ───────── */
function Card({ it, i, t, cur, hidden, onOpen, onQuick, onStep, inCart }) {
  const ref = useRef(null);
  const move = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = ref.current.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty('--gx', x * 100 + '%'); ref.current.style.setProperty('--gy', y * 100 + '%');
    ref.current.style.transform = `perspective(900px) rotateX(${((.5 - y) * 6).toFixed(2)}deg) rotateY(${((x - .5) * 6).toFixed(2)}deg)`;
  };
  const leave = () => { if (ref.current) ref.current.style.transform = ''; };
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 40, scale: .96, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', transition: { ...soft, delay: Math.min(i, 8) * .045 } }}
      exit={{ opacity: 0, scale: .94, filter: 'blur(6px)', transition: { duration: .22 } }}
      className="mcard glass3d" tabIndex={0} role="button" aria-label={t(it.name)}
      onClick={() => onOpen(it.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(it.id); } }}
    >
      <div className="mcard__in" ref={ref} onPointerMove={move} onPointerLeave={leave}>
      {hidden ? <div className="mcard__ph" /> : (
        <motion.div layoutId={'media-' + it.id} className="mcard__media" transition={spring}>
          <img src={it.img} alt="" loading="lazy" decoding="async" />
          {it.temp === 'hot' && <span className="mcard__steam" aria-hidden="true"><i /><i /><i /></span>}
          <span className="mcard__price"><Price iqd={it.price} cur={cur} t={t} /></span>
        </motion.div>
      )}
      {it.tag && <span className="mcard__tag">{t(it.tag)}</span>}
      {it.temp && <span className={'mcard__temp ' + it.temp} title={t(it.temp === 'hot' ? 'حار' : 'بارد')}>{it.temp === 'hot' ? <Sun1 size={17} variant="Bulk" /> : <Wind size={17} variant="Bulk" />}</span>}
      <div className="mcard__body">
        <h3>{t(it.name)}</h3>
        <p>{t(it.notes)}</p>
        <div className="mcard__foot">
          <div className="mcard__meta" dir="ltr">
            <span><Timer1 size={14} /> {it.prep} {t('دقيقة')}</span>
            {kcal(it) && <span><Flash size={14} /> {kcal(it)} {t('سعرة')}</span>}
          </div>
          <CardBuy it={it} t={t} inCart={inCart} onQuick={onQuick} onStep={onStep} />
        </div>
      </div>
      </div>
    </motion.article>
  );
}

/* ───────── product sheet ───────── */
const stag = { hidden: {}, show: { transition: { staggerChildren: .05, delayChildren: .12 } } };
const rise = { hidden: { opacity: 0, y: 18, filter: 'blur(6px)' }, show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: .7, ease: expo } } };

function Sheet({ sel, setSel, list, t, cur, rtl, onAdd, mobile }) {
  const it = byId(sel.id);
  const [size, setSize] = useState(D.sizes[0].id);
  const [milk, setMilk] = useState(D.milks[0].id);
  const [qty, setQty] = useState(1);
  const [ok, setOk] = useState(false);
  const closeRef = useRef(null), imgRef = useRef(null);
  useEffect(() => { setSize(D.sizes[0].id); setMilk(D.milks[0].id); setQty(1); setOk(false); }, [sel.id]);
  useEffect(() => { closeRef.current && closeRef.current.focus({ preventScroll: true }); }, []);
  const idx = list.findIndex((x) => x.id === sel.id);
  const go = (d) => { const n = list[(idx + d + list.length) % list.length]; if (n) setSel({ id: n.id, origin: sel.origin }); };
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') setSel(null);
      if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
      if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  if (!it) return null;
  const pair = byId(it.pair);
  const total = unit(it, size, milk) * qty;
  const shared = sel.id === sel.origin;
  const add = () => {
    onAdd(it, size, milk, qty, imgRef.current);
    setOk(true);
    setTimeout(() => setSel(null), 750);
  };
  return (
    <div className="psheet">
      <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: .3 } }} onClick={() => setSel(null)} />
      <motion.div className="psheet__card" role="dialog" aria-modal="true" aria-label={t(it.name)} data-lenis-prevent
        initial={mobile ? { y: '100%' } : { opacity: 0, y: 40, scale: .97 }}
        animate={mobile ? { y: 0, transition: { ...soft, stiffness: 260 } } : { opacity: 1, y: 0, scale: 1, transition: { duration: .6, ease: expo } }}
        exit={mobile ? { y: '100%', transition: { duration: .35, ease: [.4, 0, 1, 1] } } : { opacity: 0, y: 30, scale: .98, transition: { duration: .28 } }}
        drag={mobile ? 'y' : false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .6 }}
        onDragEnd={(e, info) => { if (info.offset.y > 120 || info.velocity.y > 600) setSel(null); }}>
        <motion.div layoutId={shared ? 'media-' + it.id : undefined} className="psheet__media" transition={spring}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img key={it.id} ref={imgRef} src={it.img} alt={t(it.name)}
              initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1, transition: { duration: .8, ease: expo } }} exit={{ opacity: 0, transition: { duration: .3 } }} />
          </AnimatePresence>
          <div className="psheet__nav" dir="ltr">
            <button type="button" className="ibtn" aria-label={t('السابق')} onClick={() => go(rtl ? 1 : -1)}><Ic id="prev" /></button>
            <button type="button" className="ibtn" aria-label={t('التالي')} onClick={() => go(rtl ? -1 : 1)}><Ic id="next" /></button>
          </div>
        </motion.div>
        <button ref={closeRef} type="button" className="ibtn ibtn--lg psheet__x" aria-label={t('إغلاق')} onClick={() => setSel(null)}><Ic id="close" /></button>
        <motion.div className="psheet__info" key={it.id} variants={stag} initial="hidden" animate="show">
          {it.tag && <motion.p variants={rise} className="eyebrow"><i className="dot" /><span>{t(it.tag)}</span></motion.p>}
          <motion.h2 variants={rise}>{t(it.name)}</motion.h2>
          <motion.p variants={rise} className="psheet__notes">{t(it.notes)}</motion.p>
          <motion.div variants={rise} className="specs">{it.specs.map((s) => <span key={s}>{t(s)}</span>)}</motion.div>
          {it.drink && <motion.div variants={rise} className="opt"><span className="opt__l">{t('الحجم')}</span><Seg id="size" options={D.sizes} value={size} onChange={setSize} t={t} cur={cur} /></motion.div>}
          {it.hasMilk && <motion.div variants={rise} className="opt"><span className="opt__l">{t('نوع الحليب')}</span><Seg id="milk" options={D.milks} value={milk} onChange={setMilk} t={t} cur={cur} /></motion.div>}
          {pair && (
            <motion.div variants={rise} className="pair" role="button" tabIndex={0} onClick={() => setSel({ id: pair.id, origin: sel.origin })}>
              <img src={pair.img} alt="" />
              <div><small>{t('يحلى معه')}</small><b>{t(pair.name)}</b></div>
              <Price iqd={pair.price} cur={cur} t={t} />
            </motion.div>
          )}
          <motion.div variants={rise} className="buybar">
            <div className="qty" dir="ltr" aria-label={t('الكمية')}>
              <motion.button whileTap={{ scale: .8 }} type="button" aria-label={t('تقليل')} onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus /></motion.button>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.b key={qty} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: .25 }}>{qty}</motion.b>
              </AnimatePresence>
              <motion.button whileTap={{ scale: .8 }} type="button" aria-label={t('زيادة')} onClick={() => setQty((q) => Math.min(20, q + 1))}><Plus /></motion.button>
            </div>
            <motion.button type="button" className={'addbtn' + (ok ? ' ok' : '')} whileTap={{ scale: .97 }} onClick={add} disabled={ok} layout>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={ok ? 'ok' : 'add'} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: .25 }}>
                  {ok ? t('أضيف ✓') : t('أضف للطلب')}
                </motion.span>
              </AnimatePresence>
              {!ok && <Price iqd={total} cur={cur} t={t} />}
            </motion.button>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ───────── fly-to-cart ───────── */
function fly(img) {
  if (!img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = document.querySelector('.cpill__n') || document.getElementById('bagBtn');
  if (!target) return;
  const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
  const s = Math.min(a.width, a.height, 160);
  const f = document.createElement('img');
  f.src = img.currentSrc || img.src; f.className = 'flyer';
  Object.assign(f.style, { left: a.left + a.width / 2 - s / 2 + 'px', top: a.top + a.height / 2 - s / 2 + 'px', width: s + 'px', height: s + 'px' });
  document.body.appendChild(f);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  f.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1, borderRadius: '16px' },
    { transform: `translate(${dx * .5}px, ${dy * .5 - 120}px) scale(.55)`, opacity: 1, borderRadius: '40%', offset: .55 },
    { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: .4, borderRadius: '50%' }
  ], { duration: 850, easing: 'cubic-bezier(.5,0,.2,1)' }).onfinish = () => f.remove();
}

/* ───────── cart drawer ───────── */
function Drawer({ open, setOpen, cart, setQty, t, cur, rtl, mobile, onSend, done, resetDone }) {
  const [mode, setMode] = useState('بالمقهى');
  const [table, setTable] = useState('');
  const [note, setNote] = useState('');
  const total = cart.reduce((s, l) => s + unit(byId(l.id), l.size, l.milk) * l.qty, 0);
  const count = cart.reduce((s, l) => s + l.qty, 0);
  useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [open]);
  const off = mobile ? { y: '100%' } : { x: rtl ? '-110%' : '110%' };
  return (
    <AnimatePresence onExitComplete={resetDone}>
      {open && (
        <div className="drawer" key="d">
          <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside className="drawer__panel" role="dialog" aria-modal="true" aria-label={t('طلبك')} data-lenis-prevent
            initial={off} animate={{ x: 0, y: 0, transition: { ...soft, stiffness: 240 } }} exit={{ ...off, transition: { duration: .35, ease: [.4, 0, 1, 1] } }}
            drag={mobile ? 'y' : false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .6 }}
            onDragEnd={(e, i) => { if (i.offset.y > 120 || i.velocity.y > 600) setOpen(false); }}>
            <header className="drawer__head">
              <div><h2>{t('طلبك')}</h2><small><span dir="ltr">{count}</span> {t('مادة')}</small></div>
              <button type="button" className="ibtn" aria-label={t('إغلاق')} onClick={() => setOpen(false)}><Ic id="close" /></button>
            </header>
            {done ? (
              <motion.div className="ddone" initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={soft}>
                <motion.span className="ddone__ic" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...spring, delay: .1 }}>
                  <svg viewBox="0 0 24 24"><motion.path d="m5 12.5 4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .6, delay: .35, ease: expo }} /></svg>
                </motion.span>
                <h3>{t('تم إرسال طلبك!')}</h3>
                <p>{t('الباريستا راح يبدأ بتحضيره. ننتظرك.')}</p>
                <button type="button" className="btn btn--primary" style={{ marginTop: 16 }} onClick={resetDone}>{t('طلب جديد')}</button>
              </motion.div>
            ) : (
              <>
                <div className="drawer__body">
                  {cart.length === 0 ? (
                    <motion.div className="dempty" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                      <Ic id="bag" /><p>{t('سلتك بعدها فاضية.')}</p><small>{t('اختار شي تحبه من المنيو.')}</small>
                      <button type="button" className="btn btn--ghost" style={{ marginTop: 14 }} onClick={() => { setOpen(false); const m = document.getElementById('menu'); window.DOIT_APP && window.DOIT_APP.scrollToY(m.getBoundingClientRect().top + scrollY); }}>{t('تصفّح المنيو')}</button>
                    </motion.div>
                  ) : (
                    <ul className="lines">
                      <AnimatePresence initial={false}>
                        {cart.map((l) => {
                          const it = byId(l.id);
                          const opts = [it.drink && t(l.size), it.hasMilk && t(l.milk)].filter(Boolean).join(' · ');
                          return (
                            <motion.li key={l.key} className="line" layout initial={{ opacity: 0, x: rtl ? -30 : 30 }} animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: rtl ? 60 : -60, height: 0, marginBottom: -10, paddingTop: 0, paddingBottom: 0, transition: { duration: .3 } }} transition={soft}>
                              <img src={it.img} alt="" />
                              <div className="line__m"><b>{t(it.name)}</b>{opts && <small>{opts}</small>}<Price iqd={unit(it, l.size, l.milk) * l.qty} cur={cur} t={t} /></div>
                              <div className="line__q" dir="ltr">
                                <button type="button" aria-label={l.qty === 1 ? t('حذف') : t('تقليل')} onClick={() => setQty(l.key, l.qty - 1)}>{l.qty === 1 ? <Trash /> : <Minus />}</button>
                                <b>{l.qty}</b>
                                <button type="button" aria-label={t('زيادة')} onClick={() => setQty(l.key, l.qty + 1)}><Plus /></button>
                              </div>
                            </motion.li>
                          );
                        })}
                      </AnimatePresence>
                    </ul>
                  )}
                </div>
                <footer className="dfoot">
                  <Seg id="mode" options={[{ id: 'بالمقهى', extra: 0 }, { id: 'سفري', extra: 0 }]} value={mode} onChange={setMode} t={t} cur={cur} />
                  <div className="dfields">
                    {mode === 'بالمقهى' && <label className="field">{t('رقم الطاولة')}<input inputMode="numeric" maxLength={4} placeholder={t('مثال: 04')} value={table} onChange={(e) => setTable(e.target.value.replace(/[^0-9٠-٩]/g, ''))} /></label>}
                    <label className="field" style={mode !== 'بالمقهى' ? { gridColumn: '1/-1' } : null}>{t('ملاحظة للباريستا')}<input maxLength={80} placeholder={t('مثال: سكر خفيف')} value={note} onChange={(e) => setNote(e.target.value)} /></label>
                  </div>
                  <div className="dtotal"><span>{t('المجموع')}</span><Price iqd={total} cur={cur} t={t} /></div>
                  <motion.button type="button" className="sendbtn" whileTap={{ scale: .97 }} disabled={!cart.length} onClick={() => onSend({ mode, table, note, total })}>
                    <Ic id="chat" /><span>{t('إرسال الطلب عبر واتساب')}</span>
                  </motion.button>
                  <p className="dnote">{t('يفتح واتساب برسالة طلبك جاهزة.')}</p>
                </footer>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ───────── app ───────── */
function App() {
  const { lang, t, rtl } = useLang();
  const mobile = useMedia('(max-width: 900px)');
  const reduced = useReducedMotion();
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [cur, setCur] = useState(store.get('doit5-cur') === 'USD' ? 'USD' : 'IQD');
  const [sel, setSel] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState(null);
  const [cart, setCart] = useState(() => { try { const c = JSON.parse(store.get('doit5-cart') || '[]'); return Array.isArray(c) ? c.filter((l) => byId(l.id)) : []; } catch (e) { return []; } });

  const count = cart.reduce((s, l) => s + l.qty, 0);
  const total = cart.reduce((s, l) => s + unit(byId(l.id), l.size, l.milk) * l.qty, 0);
  useEffect(() => { store.set('doit5-cart', JSON.stringify(cart)); emit('doit:cart', { count, total }); }, [cart]);
  useEffect(() => { store.set('doit5-cur', cur); }, [cur]);
  useEffect(() => { const f = () => setDrawer(true); addEventListener('doit:cart-open', f); return () => removeEventListener('doit:cart-open', f); }, []);
  useEffect(() => { emit('doit:lock', !!(sel || drawer)); document.documentElement.classList.toggle('is-modal', !!(sel || drawer)); }, [sel, drawer]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return D.items.filter((it) => (cat === 'all' || it.cat === cat) && (!s || it.name.toLowerCase().includes(s) || (D.en[it.name] || '').toLowerCase().includes(s) || it.notes.includes(s)));
  }, [cat, q]);
  const counts = useMemo(() => Object.fromEntries(D.categories.map((c) => [c.id, c.id === 'all' ? D.items.length : D.items.filter((i) => i.cat === c.id).length])), []);

  const add = useCallback((it, size, milk, qty, img) => {
    const s = it.drink ? size : '', m = it.hasMilk ? milk : '';
    const key = it.id + '|' + s + '|' + m;
    setCart((c) => { const ex = c.find((l) => l.key === key); return ex ? c.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l)) : [...c, { key, id: it.id, size: s, milk: m, qty }]; });
    fly(img);
    try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
    setToast({ id: Date.now(), name: it.name });
  }, []);
  useEffect(() => { if (!toast) return; const x = setTimeout(() => setToast(null), 1800); return () => clearTimeout(x); }, [toast]);
  const inCartOf = (id) => cart.filter((l) => l.id === id).reduce((s, l) => s + l.qty, 0);
  const step = (it, d) => {
    setCart((c) => {
      const lines = c.filter((l) => l.id === it.id); if (!lines.length) return c;
      const l = lines[lines.length - 1], n = l.qty + d;
      return n <= 0 ? c.filter((x) => x.key !== l.key) : c.map((x) => (x.key === l.key ? { ...x, qty: n } : x));
    });
  };
  const setQty = (key, n) => setCart((c) => (n <= 0 ? c.filter((l) => l.key !== key) : c.map((l) => (l.key === key ? { ...l, qty: Math.min(20, n) } : l))));

  const send = ({ mode, table, note, total }) => {
    const T = (s) => t(s);
    const f = (v) => (cur === 'USD' ? '$' + (v / D.usdRate).toFixed(2) : v.toLocaleString('en-US') + ' ' + T('د.ع'));
    const lines = cart.map((l, i) => {
      const it = byId(l.id); const o = [it.drink && T(l.size), it.hasMilk && T(l.milk)].filter(Boolean).join('، ');
      return `${i + 1}) ${T(it.name)} × ${l.qty}${o ? ' — ' + o : ''} — ${f(unit(it, l.size, l.milk) * l.qty)}`;
    });
    const msg = [`☕ ${T('طلب جديد من موقع DOiT')}`, '', ...lines, '', `${T('نوع الطلب')}: ${T(mode)}`, mode === 'بالمقهى' && table ? `${T('الطاولة')}: ${table}` : '', note ? `${T('ملاحظة')}: ${note}` : '', `${T('المجموع')}: ${f(total)}`].filter((x) => x !== '').join('\n');
    window.open('https://wa.me/' + D.whatsapp + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    setDone(true);
  };
  const resetDone = () => { if (done) { setDone(false); setCart([]); } };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mtools">
        <LayoutGroup id="cats">
          <div className="chips glass" role="tablist" aria-label={t('المنيو')}>
            {D.categories.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className={'chip-b' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>
                {cat === c.id && <motion.i layoutId="chip" className="chip-b__pill" transition={spring} />}
                {React.createElement(CAT_IC[c.id] || Category, { size: 18, variant: cat === c.id ? 'Bulk' : 'Linear', color: 'currentColor' })}<span>{t(c.ar)}</span><small dir="ltr">{counts[c.id]}</small>
              </button>
            ))}
          </div>
        </LayoutGroup>
        <label className="msearch glass">
          <Search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ابحث بالمنيو')} aria-label={t('ابحث بالمنيو')} />
        </label>
        <motion.button type="button" className="mcur glass" whileTap={{ scale: .94 }} onClick={() => setCur((c) => (c === 'IQD' ? 'USD' : 'IQD'))} dir="ltr">
          <b>{cur}</b> / {cur === 'IQD' ? 'USD' : 'IQD'}
        </motion.button>
      </div>

      {cat === 'all' && !q && <Featured t={t} cur={cur} inCartOf={inCartOf} onOpen={(id) => setSel({ id, origin: -1 })} onQuick={(it, img) => add(it, D.sizes[0].id, D.milks[0].id, 1, img)} />}
      <LayoutGroup id="menu">
        <motion.div className="mgrid" layout>
          <AnimatePresence mode="popLayout">
            {list.map((it, i) => (
              <Card key={it.id} it={it} i={i} t={t} cur={cur} hidden={sel && sel.origin === it.id}
                onOpen={(id) => setSel({ id, origin: id })} onQuick={(it, img) => add(it, D.sizes[0].id, D.milks[0].id, 1, img)} onStep={step} inCart={inCartOf(it.id)} />
            ))}
          </AnimatePresence>
        </motion.div>
        {!list.length && <motion.p className="mempty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{t('ما لقينا نتيجة، جرّب كلمة ثانية.')}</motion.p>}
        {createPortal(<AnimatePresence>{sel && <Sheet key="sheet" sel={sel} setSel={setSel} list={list.length ? list : D.items} t={t} cur={cur} rtl={rtl} onAdd={add} mobile={mobile} />}</AnimatePresence>, document.body)}
      </LayoutGroup>

      {createPortal(
        <>
          <AnimatePresence>
            {count > 0 && !drawer && !sel && (
              <motion.button type="button" className="cpill" onClick={() => setDrawer(true)} aria-label={t('عرض الطلب')}
                initial={{ y: 120, x: '-50%', opacity: 0, scale: .9 }} animate={{ y: 0, x: '-50%', opacity: 1, scale: 1 }} exit={{ y: 120, x: '-50%', opacity: 0 }} transition={soft}>
                <motion.span key={count} className="cpill__n" initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={spring} dir="ltr">{count}</motion.span>
                <span className="cpill__t"><small>{t('طلبك')}</small><Price iqd={total} cur={cur} t={t} /></span>
                <span className="cpill__go">{t('عرض الطلب')}<Ic id="next" /></span>
              </motion.button>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {toast && (
              <motion.div key={toast.id} className="toast" role="status" initial={{ y: -30, x: '-50%', opacity: 0, scale: .9 }} animate={{ y: 0, x: '-50%', opacity: 1, scale: 1 }} exit={{ y: -20, x: '-50%', opacity: 0 }} transition={soft}>
                ✓ {t('تمت الإضافة')} · {t(toast.name)}
              </motion.div>
            )}
          </AnimatePresence>
          <Drawer open={drawer} setOpen={setDrawer} cart={cart} setQty={setQty} t={t} cur={cur} rtl={rtl} mobile={mobile} onSend={send} done={done} resetDone={resetDone} />
        </>,
        document.body
      )}
    </MotionConfig>
  );
}

createRoot(document.getElementById('menuRoot')).render(<App />);
