import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, Phone, Mail, MapPin, Send } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useSettings } from '../lib/hooks';

export default function Contact() {
  const { settings } = useSettings();
  const contact = settings?.commissionerContactInfo;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);
    setStatus('idle');
    setErrorMsg('');
    try {
      await addDoc(collection(db, 'inquiries'), {
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        houseId: null,
        status: 'new',
        createdAt: new Date().toISOString(),
      });
      setStatus('success');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      console.error('Inquiry error:', err);
      setStatus('error');
      setErrorMsg('We could not send your message. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-light pt-28 pb-24">
      <div className="container mx-auto px-6 md:px-12">
        {/* Header */}
        <div className="max-w-2xl mb-14">
          <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">Private Consultations</p>
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-brand-dark mb-4">Contact</h1>
          <p className="text-brand-dark/60 text-lg font-light">
            Tell us what you are looking for — a commissioner will respond within one business day.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
          {/* Form */}
          <div className="lg:col-span-3">
            {status === 'success' ? (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-green-50 text-green-800 p-10 rounded-2xl border border-green-200 text-center"
              >
                <CheckCircle2 size={56} className="mx-auto mb-5 text-green-500" />
                <h2 className="font-serif text-2xl font-bold mb-2 text-green-700">Inquiry received</h2>
                <p className="text-lg font-light max-w-md mx-auto">
                  Thank you. A commissioner will be in touch with you shortly.
                </p>
                <button
                  onClick={() => setStatus('idle')}
                  className="mt-8 text-sm text-green-700 font-medium hover:underline"
                >
                  Send another message
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="glass p-7 md:p-9 rounded-2xl border border-black/5 shadow-xl space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark/70 mb-2">Full name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full bg-white border border-black/10 rounded-xl px-4 py-3.5 focus:outline-none focus:border-brand-accent transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark/70 mb-2">Email address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane@example.com"
                      className="w-full bg-white border border-black/10 rounded-xl px-4 py-3.5 focus:outline-none focus:border-brand-accent transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark/70 mb-2">Message</label>
                  <textarea
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we assist you? Area of interest, budget, timeline…"
                    className="w-full bg-white border border-black/10 rounded-xl px-4 py-3.5 h-40 focus:outline-none focus:border-brand-accent transition-colors resize-none"
                  />
                </div>

                {status === 'error' && (
                  <div className="bg-red-50 text-red-700 text-sm p-4 rounded-lg border border-red-200">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-brand-dark hover:bg-brand-accent text-white px-10 py-4 rounded-full font-medium transition-colors disabled:opacity-60"
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  Send inquiry
                </button>
              </form>
            )}
          </div>

          {/* Contact info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-brand-dark text-white p-8 rounded-2xl shadow-xl">
              <h3 className="font-serif text-xl font-semibold mb-6 text-brand-accent">Commissioner</h3>
              <p className="text-lg font-medium mb-1">{contact?.name ?? 'Richard Prince'}</p>
              <p className="text-white/50 text-sm mb-6 font-light">Private client services</p>
              <div className="space-y-4 text-sm text-white/80">
                {contact?.phone && (
                  <a href={`tel:${contact.phone}`} className="flex items-center gap-3 hover:text-white transition-colors">
                    <Phone size={16} className="text-brand-accent shrink-0" /> {contact.phone}
                  </a>
                )}
                {contact?.email && (
                  <a href={`mailto:${contact.email}`} className="flex items-center gap-3 hover:text-white transition-colors break-all">
                    <Mail size={16} className="text-brand-accent shrink-0" /> {contact.email}
                  </a>
                )}
                <p className="flex items-center gap-3 text-white/60">
                  <MapPin size={16} className="text-brand-accent shrink-0" /> By appointment worldwide
                </p>
              </div>
            </div>

            <div className="bg-white border border-black/5 rounded-2xl p-8 shadow-md">
              <h3 className="font-serif text-xl font-semibold text-brand-dark mb-4">What happens next?</h3>
              <ol className="space-y-4 text-sm text-brand-dark/65 font-light">
                <li className="flex gap-3">
                  <span className="font-serif font-bold text-brand-accent">01</span>
                  Your inquiry reaches the commissioner’s private inbox.
                </li>
                <li className="flex gap-3">
                  <span className="font-serif font-bold text-brand-accent">02</span>
                  A personal reply is sent within one business day.
                </li>
                <li className="flex gap-3">
                  <span className="font-serif font-bold text-brand-accent">03</span>
                  We arrange a viewing — in person or by video.
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
