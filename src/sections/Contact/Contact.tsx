/* Author: Jeyaseelan B */
'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { FaEnvelope, FaWhatsapp, FaLinkedin, FaMapMarkerAlt } from 'react-icons/fa';
import Eyebrow from '../../Components/Eyebrow/Eyebrow';
import { Reveal } from '../../Components/Reveal/Reveal';
import RevealText from '../../Components/RevealText/RevealText';
import { ElbowArrow, DiagonalArrow } from '../../Components/Icon/Arrows';
import MagneticButton from '../../Components/animations/MagneticButton';
import { scrollToY } from '../../lib/scroll';
import {
  EMAIL,
  LINKEDIN_HANDLE,
  LINKEDIN_URL,
  PERSON,
  PHONE,
  RESUME_FILENAME,
  RESUME_PATH,
  WHATSAPP_NUMBER,
} from '../../data/portfolio';
import './Contact.scss';

/* The channels used to carry a brand colour each, which the icon painted and
   echoed as a glow behind itself. The system is monochrome — there is no
   accent — so the icons all sit at one alpha of ink and the colours are gone. */
/* The break between the two lines is load-bearing — the starred phrase is
   meant to land on its own line in the serif accent face. It lives here as a
   template literal rather than inline on the JSX prop because a newline typed
   inside a string *attribute* is collapsed to a single space by the compiler,
   which silently ran this heading onto one line. */
const CONTACT_TITLE = `Have a project in mind?
*Let us build something great*`;

const contactCards = [
  { Icon: FaEnvelope, label: 'Email', value: EMAIL, href: `mailto:${EMAIL}` },
  {
    Icon: FaWhatsapp,
    label: 'WhatsApp',
    value: PHONE,
    href: `https://wa.me/${WHATSAPP_NUMBER}`,
  },
  {
    Icon: FaMapMarkerAlt,
    label: 'Location',
    value: PERSON.location,
    href: `https://maps.google.com?q=${encodeURIComponent(PERSON.location)}`,
  },
  { Icon: FaLinkedin, label: 'LinkedIn', value: LINKEDIN_HANDLE, href: LINKEDIN_URL },
];

/** How long the confirmation stays up, and how long a repeat submit is
    refused for. One number, because they are the same window. */
const HANDOFF_MS = 6000;

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  /* There used to be a 'sending' state here with the label "Opening your mail
     app...". It was unreachable: nothing in the handler awaits, so React
     batched `setStatus('sending')` and `setStatus('sent')` into one commit and
     only ever rendered the second. Measured in the browser — the button read
     "Check your mail app" 50ms after submit, having never read anything else.
     A state that cannot be observed is not a state. */
  const [status, setStatus] = useState<'idle' | 'sent'>('idle');

  /* The re-entry guard, and it has to be a ref rather than `status`.
     `status` is only true on the NEXT commit, so two clicks inside one frame —
     a double-click, a tap that registers twice, Enter held down in the last
     field — both read 'idle' and both open a draft. A ref is written
     synchronously, so the second one sees the first. */
  const handedOffRef = useRef(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* The reset timer outlived the component: this section is a lazy chunk, and
     anything that unmounts it inside the window — a route change to a case
     study — left a `setStatus` scheduled against a component that no longer
     existed. */
  useEffect(
    () => () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    },
    []
  );

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  /**
   * This used to wait 1200ms and then report "Message sent". Nothing was sent:
   * there is no backend here — the site is a static export — so the timer was
   * the whole implementation, and anyone who filled the form in got a success
   * message for a message that never existed. That is the worst failure mode a
   * contact form has, because the visitor has no reason to try again.
   *
   * With no server to post to, the one thing that genuinely delivers is the
   * visitor's own mail client, so the form composes the message and hands it
   * over. The fields are not wasted — they become the subject and body — and
   * the status copy says what actually happened rather than claiming delivery
   * this page cannot perform.
   *
   * To switch to a real endpoint later (Formspree, Netlify Forms, a Lambda),
   * POST `form` to it here and keep the mail client as the fallback for a
   * failed request.
   */
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    /* Setting `location.href` to a mailto: hands the OS a draft; it does not
       navigate, so the page — and this button — are still here a moment later.
       Without this guard a double-click opened two drafts, and on a mail
       client that is slow to come up there is no feedback telling the visitor
       to stop clicking. */
    if (handedOffRef.current) return;
    handedOffRef.current = true;

    const subject = `Portfolio enquiry from ${form.name || 'a visitor'}`;
    const body = [
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      '',
      form.message,
    ].join('\n');

    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    setStatus('sent');
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      handedOffRef.current = false;
      setStatus('idle');
    }, HANDOFF_MS);
  };

  return (
    <section id="contact" className="contact section">
      <div className="container">
        <div className="contact__header section-divider">
          <Eyebrow>Get in touch</Eyebrow>
          <RevealText as="h2" className="section-title" text={CONTACT_TITLE} />
          <Reveal kind="line-x" className="section-divider__rule" aria-hidden="true" />
        </div>

        <div className="contact__intro">
          {/* the one place besides the section titles that earns a word-by-word
              reveal — it is the line the whole section is asking you to read,
              and the starred words are the headline's italic serif accent */}
          <RevealText
            as="h3"
            className="contact__headline"
            text="Open to *new opportunities*"
            stagger={55}
          />
          <Reveal as="p" className="contact__subtext">
            I&apos;m currently open to new opportunities and collaborations. Whether you have a
            project in mind, a question, or just want to say hi — my inbox is always open.
          </Reveal>

          {/* Both controls lean toward an approaching cursor. The wrapper is
              what moves — the anchor keeps its `download`, the button keeps
              its handler, and both keep their own focus rings and hit areas. */}
          <Reveal kind="wipe" className="contact__actions">
            <MagneticButton strength={12} textStrength={5} radius={70}>
              <a
                href={RESUME_PATH}
                download={RESUME_FILENAME}
                className="btn btn--outline"
                title="Download resume (PDF)"
                data-cursor="button"
              >
                <span data-magnetic-text>
                  Download Resume
                  <ElbowArrow size={18} stroke={1.2} className="btn__arrow" />
                </span>
              </a>
            </MagneticButton>
            {/* The floating scroll-to-top button only appears past 600px and
                is icon-only; this is the labelled one the section asks for,
                and it goes through the same Lenis helper so the travel matches
                every other jump on the page. */}
            <MagneticButton strength={12} textStrength={5} radius={70}>
              <button
                type="button"
                className="btn btn--outline contact__top"
                onClick={() => scrollToY(0)}
                data-cursor="button"
              >
                <span data-magnetic-text>
                  Back to Top
                  <ElbowArrow size={18} stroke={1.2} className="btn__arrow contact__top-arrow" />
                </span>
              </button>
            </MagneticButton>
          </Reveal>
        </div>

        <div className="contact__body">
          <div className="contact__cards">
            {contactCards.map(({ Icon, label, value, href }) => (
              <Reveal
                as="a"
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="contact__card"
              >
                <div className="contact__card-icon">
                  <Icon />
                </div>
                <div className="contact__card-info">
                  <span className="contact__card-label micro-label">{label}</span>
                  <span className="contact__card-value">{value}</span>
                </div>
                {/* every channel opens somewhere else, so the mark is the
                    diagonal arrow rather than the in-page elbow */}
                <span className="contact__card-arrow">
                  <DiagonalArrow size={18} stroke={1.2} />
                </span>
              </Reveal>
            ))}
          </div>

          {/* The form reveals as one block rather than field by field: a
              stagger running down a column of inputs reads as the form still
              loading, and it delays the first field you would actually
              click. */}
          <Reveal as="form" className="contact__form" onSubmit={handleSubmit}>
            <h3 className="contact__form-title">Send a message</h3>

            <div className="contact__field">
              <label htmlFor="name">Name</label>
              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="Your name"
                required
                autoComplete="off"
              />
            </div>

            <div className="contact__field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="your@email.com"
                required
                autoComplete="off"
              />
            </div>

            <div className="contact__field">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                name="message"
                value={form.message}
                onChange={handleChange}
                placeholder="Tell me about your project..."
                rows={5}
                required
              />
            </div>

            {/* The handover is announced rather than only drawn. The button's
                own label changes, which a screen reader only reports if that
                button happens to be focused — and submitting with Enter from
                the message field leaves focus there. `role="status"` is the
                polite live region that covers both. */}
            <p className="contact__status" role="status" aria-live="polite">
              {status === 'sent' ? 'Your mail app should now be open with this message ready to send.' : ''}
            </p>

            <button
              type="submit"
              className="contact__submit btn btn--primary"
              /* Disabled for the length of the confirmation, which is the same
                 window the re-entry guard refuses a repeat in — so the control
                 and the guard cannot disagree about whether a second press
                 will do anything. */
              disabled={status === 'sent'}
              /* No MagneticButton on this one. It is a full-width submit at
                 the foot of a form, and a control that slides away from the
                 pointer as you reach for it is a usability cost everywhere —
                 but on the one button the whole section exists to get pressed
                 it is not a trade worth making. The cursor state still
                 applies. */
              data-cursor="button"
            >
              {status === 'sent' ? (
                'Check your mail app'
              ) : (
                <>
                  Send message
                  <ElbowArrow className="btn__arrow" size={18} stroke={1.2} />
                </>
              )}
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default Contact;
