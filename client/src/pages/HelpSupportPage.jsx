import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { HeroCurves } from '../components/common/DecorativeCurves';
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Mail,
  MessageSquare,
  ShieldCheck,
  CreditCard,
  Car,
  Home,
  CheckCircle2,
} from 'lucide-react';

const FAQS = [
  {
    category: 'renters',
    question: 'How do I search and book a parking space?',
    answer:
      'Enter your destination city, area, or landmark on the search bar or interactive map. Choose a spot that fits your vehicle and schedule, select your date and time duration, and proceed to secure checkout to instantly confirm your reservation.',
  },
  {
    category: 'renters',
    question: 'Can I negotiate the hourly rate with the parking space owner?',
    answer:
      'Yes! Many hosts on DriveNPark welcome rate negotiations. On eligible listing detail pages, you can submit a custom hourly price offer. Once the host accepts your offer, the discounted rate applies directly at checkout.',
  },
  {
    category: 'owners',
    question: 'How do I list my driveway or garage on DriveNPark?',
    answer:
      'Register for an account and navigate to your Host Studio. Fill out the "List a Space" form with your parking space location, total spot capacity, photos, and hourly rate. Once submitted, our team reviews and approves your listing for marketplace discovery.',
  },
  {
    category: 'owners',
    question: 'How do host payouts and earnings work?',
    answer:
      'DriveNPark provides a 100% earnings pass-through model with 0% platform commission for hosts. As soon as a driver completes their parking reservation, the earnings are credited to your host account history.',
  },
  {
    category: 'payments',
    question: 'What payment methods do you accept?',
    answer:
      'We support all major Credit/Debit Cards (Visa, Mastercard, RuPay), UPI (Google Pay, PhonePe, Paytm), and Net Banking via our simulated and secured payment processing gateway.',
  },
  {
    category: 'payments',
    question: 'How does cancellation and refund policy work?',
    answer:
      'Drivers can cancel reservations anytime before the scheduled start time. Depending on the timing, refunds are calculated and automatically credited back to your original payment method.',
  },
  {
    category: 'account',
    question: 'How are my host verification documents protected?',
    answer:
      'All government identification and property ownership documents are encrypted and uploaded to restricted cloud storage accessible exclusively by platform compliance administrators.',
  },
];

export const HelpSupportPage = () => {
  const { currentUser } = useAuth();
  const { success: toastSuccess } = useToast();

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(null);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    category: 'General Inquiry',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const filteredFaqs = FAQS.filter((faq) => {
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    const matchesSearch =
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    toastSuccess('Your support ticket has been logged. Our team will contact you shortly.');
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white flex flex-col relative overflow-hidden pt-28 pb-16">
      <HeroCurves />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 w-full">
        {/* Header */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            — HELP & SUPPORT
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-neutral-900 tracking-tight">
            How can we help you?
          </h1>
          <p className="text-sm sm:text-base text-neutral-500">
            Find answers to common questions about booking, hosting, payments, and safety.
          </p>

          {/* Search Bar */}
          <div className="relative pt-4 max-w-lg mx-auto">
            <Search className="w-5 h-5 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 mt-2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions, topics, or keywords..."
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-neutral-200 text-sm text-neutral-900 focus:outline-none focus:border-black shadow-sm"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center justify-center gap-2 overflow-x-auto pb-2">
          {[
            { id: 'all', label: 'All Topics' },
            { id: 'renters', label: 'For Renters' },
            { id: 'owners', label: 'For Space Owners' },
            { id: 'payments', label: 'Payments & Refunds' },
            { id: 'account', label: 'Account & Security' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                activeCategory === cat.id
                  ? 'bg-black text-white shadow-sm'
                  : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* FAQ Accordions */}
        <div className="space-y-3 max-w-3xl mx-auto">
          {filteredFaqs.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-400 bg-neutral-50 rounded-2xl border border-neutral-200">
              No matching answers found. Try a different search query or contact our support team below.
            </div>
          ) : (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.question}
                  className="bg-white rounded-2xl border border-neutral-200 overflow-hidden transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-neutral-900 hover:bg-neutral-50/50 transition"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs text-neutral-600 leading-relaxed border-t border-neutral-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Contact Support Form Card */}
        <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-10 max-w-2xl mx-auto space-y-6">
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              — CONTACT SUPPORT
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
              Still have questions?
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500">
              Our support team is available 24/7 to assist with bookings, payments, and account inquiries.
            </p>
          </div>

          {submitted ? (
            <div className="p-8 text-center space-y-3 bg-neutral-50 rounded-2xl border border-neutral-200">
              <CheckCircle2 className="w-10 h-10 text-neutral-900 mx-auto" />
              <h3 className="text-base font-bold text-neutral-900">Message Received</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Thank you for reaching out. We have logged your request and a member of our team will respond via email within 2-4 hours.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-4 py-2 rounded-xl bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    placeholder="e.g. John Doe"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="e.g. john@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Subject Category</label>
                <select
                  value={contactForm.category}
                  onChange={(e) => setContactForm({ ...contactForm, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                >
                  <option value="General Inquiry">General Inquiry</option>
                  <option value="Booking Assistance">Booking Assistance</option>
                  <option value="Host / Listing Support">Host / Listing Support</option>
                  <option value="Payment or Refund">Payment or Refund</option>
                  <option value="Report an Issue">Report an Issue</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Message *</label>
                <textarea
                  required
                  rows={4}
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  placeholder="Describe your inquiry or the issue you are experiencing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-black text-white font-semibold text-xs sm:text-sm hover:bg-neutral-800 transition shadow-sm"
              >
                Submit Support Request
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default HelpSupportPage;
