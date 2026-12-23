import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import LegalModal from '../components/common/LegalModal';
import {
  HeartPulse,
  Bot,
  FileText,
  Pill,
  Calendar,
  Clock,
  ArrowRight,
  Stethoscope,
  ShieldCheck,
  TrendingUp,
  ChevronDown,
  PhoneCall,
  HeartHandshake,
} from 'lucide-react';

const Landing = () => {
  const { user, logout } = useAuth();
  const [openFaq, setOpenFaq] = useState(0);
  const [legalTab, setLegalTab] = useState(null); // null | 'privacy' | 'terms'

  const faqs = [
    {
      q: 'How does Health Copilot read and explain my medical reports?',
      a: 'Upload a PDF or clear photo of any lab report or prescription. Health Copilot extracts values, normalizes units and reference ranges, and grounds every AI reply strictly in your saved documents with exact citations.',
    },
    {
      q: 'How is my personal and family health data protected?',
      a: 'Accounts are protected with secure email verification, Google Sign-In, encrypted passwords, and private sessions. Each family member profile stays completely separate so records, medications, visits, and chats never mix.',
    },
    {
      q: 'Does Health Copilot replace my doctor or provide diagnoses?',
      a: 'No. It is an informational companion that organizes your records, explains lab terms calmly, and suggests practical questions to bring to your clinician. It never diagnoses diseases or alters prescriptions.',
    },
    {
      q: 'How does it handle urgent symptoms or sensitive health concerns?',
      a: 'If you describe urgent warning signs (like chest pain or trouble breathing), it immediately urges emergency care (112 in India / 911 in the US). For emotional distress, it responds gently and shares 24/7 crisis lines like Tele-MANAS (14416).',
    },
    {
      q: 'Can I use Health Copilot in Telugu as well as English?',
      a: 'Yes. Switch between English and Telugu (తెలుగు) anytime from the top bar or Profile Settings. Summaries and AI replies adapt naturally while preserving exact medical terms, dosages, and numeric units.',
    },
  ];

  const features = [
    {
      icon: FileText,
      title: 'Lab Reports & Prescriptions',
      desc: 'Store PDFs, blood work, and prescriptions in one searchable place with clear, plain-language summaries.',
    },
    {
      icon: Bot,
      title: 'Empathetic, Cited AI Chat',
      desc: 'Ask questions about your health records in a calm, non-alarmist tone. Replies cite the exact report name and date.',
    },
    {
      icon: TrendingUp,
      title: 'Biomarker Trends',
      desc: 'Track HbA1c, fasting glucose, lipids, hemoglobin, platelets, and creatinine over time with clear reference ranges.',
    },
    {
      icon: Pill,
      title: 'Medication Tracking',
      desc: 'Keep dosages, timings, and doctor instructions organized with simple Taken and Snooze controls on your dashboard.',
    },
    {
      icon: Calendar,
      title: 'Visits & Follow-Ups',
      desc: 'Stay ahead of upcoming consultations and overdue follow-ups, cleanly isolated for each family member profile.',
    },
    {
      icon: Clock,
      title: 'Unified Health Timeline',
      desc: 'See every lab report, prescription milestone, and clinic consultation arranged chronologically in one place.',
    },
  ];

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#fafaf9',
      color: '#0f172a',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Clean Sticky Navigation */}
      <header style={{
        height: '68px',
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(226, 232, 240, 0.85)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{
          maxWidth: '1220px',
          height: '100%',
          margin: '0 auto',
          padding: '0 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none' }}>
            <div style={{
              backgroundColor: '#0f766e',
              color: '#ffffff',
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <HeartPulse size={19} strokeWidth={2.2} />
            </div>
            <span style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.025em' }}>
              Health<span style={{ color: '#0f766e' }}>Copilot</span>
            </span>
          </Link>

          <nav className="landing-nav-links">
            <a href="#how-it-works" style={{ fontSize: '0.88rem', fontWeight: 500, color: '#475569' }}>How it works</a>
            <a href="#features" style={{ fontSize: '0.88rem', fontWeight: 500, color: '#475569' }}>Features</a>
            <a href="#care" style={{ fontSize: '0.88rem', fontWeight: 500, color: '#475569' }}>Care &amp; Safety</a>
            <a href="#faq" style={{ fontSize: '0.88rem', fontWeight: 500, color: '#475569' }}>FAQ</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {user ? (
              <>
                <button
                  type="button"
                  onClick={logout}
                  className="btn btn-secondary btn-sm"
                >
                  Sign Out
                </button>
                <Link to="/dashboard" className="btn btn-primary btn-sm">
                  Dashboard <ArrowRight size={14} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">Sign In</Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero with Real Family Portrait */}
      <section style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #eceae4',
        backgroundImage: 'radial-gradient(ellipse 65% 55% at 75% 15%, rgba(15, 118, 110, 0.06), transparent)',
      }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto', padding: '4rem 1.5rem 4.75rem' }}>
          <div className="landing-hero-grid">
            {/* Left Copy */}
            <div>
              <h1 style={{
                fontSize: 'clamp(2.35rem, 4.4vw, 3.45rem)',
                fontWeight: 700,
                color: '#0f172a',
                letterSpacing: '-0.035em',
                lineHeight: 1.09,
                margin: '0 0 1.15rem',
              }}>
                Calm, clear care for your family&apos;s health records.
              </h1>

              <p style={{
                fontSize: '1.05rem',
                lineHeight: 1.65,
                color: '#475569',
                maxWidth: '500px',
                margin: '0 0 1.9rem',
              }}>
                Bring lab reports, prescriptions, trends, and doctor visits into one secure space—and ask gentle, cited questions grounded strictly in your own records.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '2rem' }}>
                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      className="btn btn-primary"
                      style={{ padding: '0.78rem 1.5rem', fontSize: '0.94rem', borderRadius: '10px' }}
                    >
                      Go to Dashboard <ArrowRight size={16} />
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="btn btn-secondary"
                      style={{ padding: '0.78rem 1.4rem', fontSize: '0.94rem', borderRadius: '10px' }}
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="btn btn-primary"
                      style={{ padding: '0.78rem 1.5rem', fontSize: '0.94rem', borderRadius: '10px' }}
                    >
                      Create Free Account <ArrowRight size={16} />
                    </Link>
                    <Link
                      to="/login"
                      className="btn btn-secondary"
                      style={{ padding: '0.78rem 1.4rem', fontSize: '0.94rem', borderRadius: '10px' }}
                    >
                      Sign In
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Right Family Portrait with 2 Tasteful Glass Cards */}
            <div style={{ position: 'relative' }}>
              <div style={{
                borderRadius: '24px',
                overflow: 'hidden',
                aspectRatio: '4 / 3.4',
                boxShadow: '0 24px 60px -20px rgba(15, 23, 42, 0.22)',
                border: '1px solid rgba(15, 23, 42, 0.06)',
                backgroundColor: '#e7e5e4',
              }}>
                <img
                  src="/hero-family.jpg"
                  alt="Smiling family managing health records together"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center 20%',
                    display: 'block',
                  }}
                />
              </div>

              {/* Top-Right Subtle Trust Card */}
              <div style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.9)',
                borderRadius: '12px',
                padding: '0.6rem 0.85rem',
                boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
              }}>
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <ShieldCheck size={16} />
                </div>
                <div style={{ lineHeight: 1.2 }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>Private Profile</div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Private family profiles</div>
                </div>
              </div>

              {/* Bottom-Left Grounded Trend Card */}
              <div style={{
                position: 'absolute',
                bottom: '18px',
                left: '18px',
                width: '235px',
                maxWidth: 'calc(100% - 36px)',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.92)',
                borderRadius: '14px',
                padding: '0.85rem 0.95rem',
                boxShadow: '0 14px 32px rgba(15, 23, 42, 0.18)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Cholesterol
                  </span>
                  <span style={{ fontSize: '0.66rem', fontWeight: 600, color: '#047857', backgroundColor: '#ecfdf5', padding: '0.1rem 0.4rem', borderRadius: '999px' }}>
                    Improving
                  </span>
                </div>
                <div className="tabular" style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                  195 <span style={{ fontSize: '0.72rem', fontWeight: 500, color: '#64748b' }}>mg/dL</span>
                </div>
                <svg viewBox="0 0 200 32" style={{ width: '100%', height: '30px', display: 'block' }}>
                  <defs>
                    <linearGradient id="heroMiniFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0f766e" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#0f766e" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <polygon points="4,30 4,6 100,15 196,24 196,30" fill="url(#heroMiniFill)" />
                  <polyline fill="none" stroke="#0f766e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points="4,6 100,15 196,24" />
                  <circle cx="4" cy="6" r="3" fill="#0f766e" />
                  <circle cx="100" cy="15" r="3" fill="#0f766e" />
                  <circle cx="196" cy="24" r="3.5" fill="#0f766e" stroke="#fff" strokeWidth="1.5" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Showcase: Health Records Visual */}
      <section id="how-it-works" style={{ maxWidth: '1220px', width: '100%', margin: '0 auto', padding: '5rem 1.5rem' }}>
        <div className="landing-split">
          <div style={{
            borderRadius: '20px',
            overflow: 'hidden',
            aspectRatio: '16 / 10',
            boxShadow: '0 20px 50px -22px rgba(15, 23, 42, 0.2)',
            border: '1px solid #e5e7eb',
            backgroundColor: '#e7e5e4',
          }}>
            <img
              src="/health-records.jpg"
              alt="Clean tablet with abstract health trend lines, cream medical folder, and stethoscope"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '0.55rem' }}>
              How It Works
            </div>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.25rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0f172a', margin: '0 0 0.75rem', lineHeight: 1.18 }}>
              Turn scattered PDFs into clarity in seconds.
            </h2>
            <p style={{ fontSize: '0.96rem', lineHeight: 1.65, color: '#475569', margin: '0 0 1.75rem' }}>
              No spreadsheets, no squinting at tiny lab ranges. Health Copilot structures your medical reports cleanly and explains them with care.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', marginBottom: '1.85rem' }}>
              {[
                { num: '01', title: 'Upload a lab report or prescription', desc: 'Supports PDFs, JPG, PNG, and WEBP scans—auto-normalized for Indian units and formats.' },
                { num: '02', title: 'Review extracted values & trends', desc: 'Track biomarkers across dates with clear target bands and instant links to each source report.' },
                { num: '03', title: 'Ask calm, cited questions', desc: 'Get empathetic explanations in English or Telugu along with practical questions for your doctor.' },
              ].map((step) => (
                <div key={step.num} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <span className="tabular" style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: '#0f766e',
                    backgroundColor: '#f0f7f5',
                    border: '1px solid #cce7e0',
                    borderRadius: '8px',
                    padding: '0.32rem 0.52rem',
                    flexShrink: 0,
                  }}>
                    {step.num}
                  </span>
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.15rem' }}>{step.title}</div>
                    <div style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.55 }}>{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            {user ? (
              <Link to="/dashboard" className="btn btn-primary" style={{ borderRadius: '10px' }}>
                Open Dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <Link to="/register" className="btn btn-primary" style={{ borderRadius: '10px' }}>
                Create Free Account <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Core Capabilities Grid */}
      <section id="features" style={{ backgroundColor: '#f2f5f4', borderTop: '1px solid #e3e8e6', borderBottom: '1px solid #e3e8e6' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto', padding: '4.75rem 1.5rem' }}>
          <div style={{ maxWidth: '580px', marginBottom: '2.5rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '0.5rem' }}>
              Core Platform
            </div>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.2rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0f172a', margin: '0 0 0.5rem' }}>
              Everything essential, thoughtfully crafted.
            </h2>
            <p style={{ fontSize: '0.95rem', color: '#475569', margin: 0 }}>
              Everything you need to stay organized and informed, all in one calm space.
            </p>
          </div>

          <div className="grid-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8e6',
                    borderRadius: '14px',
                    padding: '1.6rem',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: '#f0f7f5',
                    color: '#0f766e',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.1rem',
                  }}>
                    <Icon size={19} />
                  </div>
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 600, color: '#0f172a', margin: '0 0 0.45rem' }}>{f.title}</h3>
                  <p style={{ fontSize: '0.86rem', lineHeight: 1.6, color: '#64748b', margin: 0 }}>{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Human Care & Safety Section with Doctor Photography */}
      <section id="care" style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #eceae4' }}>
        <div style={{ maxWidth: '1220px', margin: '0 auto', padding: '5rem 1.5rem' }}>
          <div className="landing-split">
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '0.55rem' }}>
                Built for Sensitive Care
              </div>
              <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.25rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0f172a', margin: '0 0 0.75rem', lineHeight: 1.18 }}>
                Gentle, cautious, and supportive when health feels personal.
              </h2>
              <p style={{ fontSize: '0.96rem', lineHeight: 1.65, color: '#475569', margin: '0 0 1.75rem' }}>
                Health results can carry real worry. Our assistant avoids alarmist language, explains uncertainty honestly, and helps you walk into your doctor&apos;s room informed and calm.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                {[
                  { icon: Stethoscope, title: 'Informational guidance, never diagnosis', desc: 'Single abnormal numbers are framed with nuance alongside questions for your doctor.' },
                  { icon: PhoneCall, title: 'Emergency & crisis support built in', desc: 'Direct routing for urgent warning signs (112 / 911) and 24/7 helplines (Tele-MANAS 14416 / 988).' },
                  { icon: HeartHandshake, title: 'Respectful, judgment-free tone', desc: 'Stigma-free guidance across mental health, chronic conditions, nutrition, and caregiving.' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
                      <div style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '9px',
                        backgroundColor: '#f0f7f5',
                        color: '#0f766e',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}>
                        <Icon size={17} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#0f172a' }}>{item.title}</div>
                        <div style={{ fontSize: '0.83rem', color: '#64748b', marginTop: '2px', lineHeight: 1.55 }}>{item.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ position: 'relative' }}>
              <div style={{
                borderRadius: '22px',
                overflow: 'hidden',
                aspectRatio: '4 / 3',
                boxShadow: '0 22px 55px -22px rgba(15, 23, 42, 0.22)',
                border: '1px solid #e5e7eb',
                backgroundColor: '#e7e5e4',
              }}>
                <img
                  src="/doctor-care.jpg"
                  alt="Empathetic physician listening calmly to a patient in a sunlit clinic"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>

              <div style={{
                position: 'absolute',
                bottom: '18px',
                left: '18px',
                right: '18px',
                maxWidth: '340px',
                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                backdropFilter: 'blur(12px)',
                borderRadius: '12px',
                padding: '0.85rem 1rem',
                boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                fontSize: '0.8rem',
                lineHeight: 1.48,
                color: '#334155',
              }}>
                <strong style={{ color: '#0f172a' }}>Partner to your doctor.</strong> Every summary ends with tailored questions to make consultations clearer.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Calm Deep-Teal Closing Banner */}
      <section style={{ maxWidth: '1220px', width: '100%', margin: '0 auto', padding: '4rem 1.5rem 1rem' }}>
        <div style={{
          borderRadius: '22px',
          background: 'linear-gradient(135deg, #0c4a46 0%, #0f766e 100%)',
          padding: '3.25rem 2.25rem',
          textAlign: 'center',
          color: '#ffffff',
          boxShadow: '0 20px 50px -24px rgba(15, 118, 110, 0.5)',
        }}>
          <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.025em', margin: '0 0 0.65rem' }}>
            Your health story, organized with care.
          </h2>
          <p style={{ fontSize: '0.96rem', color: 'rgba(240, 253, 250, 0.88)', maxWidth: '520px', margin: '0 auto 1.6rem', lineHeight: 1.6 }}>
            Create your free account in under a minute and keep every lab report, medication, and appointment calm and easy to find.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            {user ? (
              <Link
                to="/dashboard"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.78rem 1.5rem',
                  borderRadius: '10px',
                  backgroundColor: '#ffffff',
                  color: '#0f766e',
                  fontWeight: 600,
                  fontSize: '0.92rem',
                  textDecoration: 'none',
                }}
              >
                Open Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.78rem 1.5rem',
                    borderRadius: '10px',
                    backgroundColor: '#ffffff',
                    color: '#0f766e',
                    fontWeight: 600,
                    fontSize: '0.92rem',
                    textDecoration: 'none',
                  }}
                >
                  Get Started Free <ArrowRight size={16} />
                </Link>
                <Link
                  to="/login"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '0.78rem 1.4rem',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(255, 255, 255, 0.14)',
                    border: '1px solid rgba(255, 255, 255, 0.28)',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '0.92rem',
                    textDecoration: 'none',
                  }}
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" style={{ maxWidth: '820px', width: '100%', margin: '0 auto', padding: '4rem 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.025em', color: '#0f172a', margin: '0 0 0.45rem' }}>
            Frequently asked questions
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>
            Clear answers about privacy, clinical safety, and how your records are handled.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={index}
                style={{
                  backgroundColor: '#ffffff',
                  border: `1px solid ${isOpen ? '#cbd5e1' : '#e5e7eb'}`,
                  borderRadius: '12px',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  style={{
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    padding: '1.05rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    textAlign: 'left',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    color: '#0f172a',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={16}
                    color="#64748b"
                    style={{
                      flexShrink: 0,
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.16s ease',
                    }}
                  />
                </button>
                {isOpen && (
                  <div style={{ padding: '0 1.25rem 1.1rem', fontSize: '0.86rem', lineHeight: 1.62, color: '#475569' }}>
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        marginTop: 'auto',
        borderTop: '1px solid #e5e7eb',
        backgroundColor: '#ffffff',
        padding: '1.85rem 1.5rem',
      }}>
        <div style={{
          maxWidth: '1220px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          fontSize: '0.8rem',
          color: '#64748b',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: '#0f172a' }}>
            <HeartPulse size={15} color="#0f766e" />
            <span>HealthCopilot</span>
          </div>
          <span>Informational health tool only — not medical diagnosis or emergency care.</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button
              type="button"
              onClick={() => setLegalTab('privacy')}
              style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.8rem', padding: 0, textDecoration: 'underline', textDecorationColor: '#cbd5e1' }}
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalTab('terms')}
              style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.8rem', padding: 0, textDecoration: 'underline', textDecorationColor: '#cbd5e1' }}
            >
              Terms &amp; Safety
            </button>
            <span>© 2026 HealthCopilot</span>
          </div>
        </div>
      </footer>

      <LegalModal
        isOpen={Boolean(legalTab)}
        initialTab={legalTab || 'privacy'}
        onClose={() => setLegalTab(null)}
      />
    </div>
  );
};

export default Landing;
