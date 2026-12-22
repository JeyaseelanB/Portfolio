'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { FaEnvelope, FaWhatsapp, FaLinkedin, FaMapMarkerAlt } from 'react-icons/fa';
import { FiSend } from 'react-icons/fi';
import RevealText from '../../Components/RevealText/RevealText';
import { EASE_POWER3_OUT, headerReveal, revealViewport } from '../../lib/scrollMotion';
import './Contact.scss';

const contactCards = [
  {
    Icon: FaEnvelope,
    label: 'Email',
    value: 'jeyaseelan869583@gmail.com',
    href: 'mailto:jeyaseelan869583@gmail.com',
    color: '#64ffda',
  },
  {
    Icon: FaWhatsapp,
    label: 'WhatsApp',
    value: '+91 6382100596',
    href: 'https://wa.me/916382100596',
    color: '#25D366',
  },
  {
    Icon: FaMapMarkerAlt,
    label: 'Location',
    value: 'Chennai, TamilNadu, India',
    href: 'https://maps.google.com?q=Chennai,TamilNadu,India',
    color: '#d81e2f',
  },
  {
    Icon: FaLinkedin,
    label: 'LinkedIn',
    value: 'jeyaseelan-b-jm112002',
    href: 'https://www.linkedin.com/in/jeyaseelan-b-jm112002',
    color: '#0A66C2',
  },
];

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.1, ease: EASE_POWER3_OUT },
  }),
};

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('sending');
    await new Promise((r) => setTimeout(r, 1200));
    setStatus('sent');
    setForm({ name: '', email: '', message: '' });
    setTimeout(() => setStatus('idle'), 5000);
  };

  return (
    <section id="contact" className="contact section">
      <div className="container">
        <motion.div className="contact__header section-divider" {...headerReveal}>
          <span className="section-label">Contact</span>
          <RevealText as="h2" className="section-title" text="Get In Touch" />
        </motion.div>

        <motion.div
          className="contact__intro"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: 0.5, delay: 0.1, ease: EASE_POWER3_OUT }}
        >
          <h3 className="contact__headline">Let&apos;s Build Something</h3>
          <p className="contact__subtext">
            I&apos;m currently open to new opportunities and collaborations. Whether you have a
            project in mind, a question, or just want to say hi — my inbox is always open.
          </p>
        </motion.div>

        <div className="contact__body">
          <div className="contact__cards">
            {contactCards.map(({ Icon, label, value, href, color }, i) => (
              <motion.a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="contact__card"
                custom={i}
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                viewport={revealViewport}
                whileHover={{ y: -4 }}
              >
                <div
                  className="contact__card-icon"
                  style={{ color, boxShadow: `0 0 20px ${color}25` }}
                >
                  <Icon />
                </div>
                <div className="contact__card-info">
                  <span className="contact__card-label">{label}</span>
                  <span className="contact__card-value">{value}</span>
                </div>
                <span className="contact__card-arrow">→</span>
              </motion.a>
            ))}
          </div>

          <motion.form
            className="contact__form"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={revealViewport}
            transition={{ duration: 0.6, delay: 0.2, ease: EASE_POWER3_OUT }}
          >
            <h3 className="contact__form-title">Send a Message</h3>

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

            <motion.button
              type="submit"
              className="contact__submit"
              disabled={status === 'sending'}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {status === 'sending' ? (
                'Sending...'
              ) : status === 'sent' ? (
                'Message Sent!'
              ) : (
                <>
                  Send Message <FiSend />
                </>
              )}
            </motion.button>
          </motion.form>
        </div>
      </div>
    </section>
  );
};

export default Contact;
