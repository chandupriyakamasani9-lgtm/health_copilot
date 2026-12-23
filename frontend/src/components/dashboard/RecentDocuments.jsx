import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowUpRight, UploadCloud } from 'lucide-react';
import useLanguage from '../../hooks/useLanguage';

const RecentDocuments = ({ documents = [] }) => {
  const { t, isTelugu } = useLanguage();

  const getStatusMeta = (status) => {
    switch (status) {
      case 'PROCESSED':
        return { label: isTelugu ? 'సిద్ధం' : 'Analyzed', dot: '#059669', color: '#047857', bg: '#ecfdf5' };
      case 'PROCESSING':
        return { label: isTelugu ? 'విశ్లేషణ' : 'Processing', dot: '#d97706', color: '#b45309', bg: '#fffbeb' };
      case 'FAILED':
        return { label: isTelugu ? 'విఫలం' : 'Needs review', dot: '#dc2626', color: '#b91c1c', bg: '#fef2f2' };
      default:
        return { label: isTelugu ? 'అప్‌లోడ్' : 'Uploaded', dot: '#64748b', color: '#475569', bg: '#f1f5f9' };
    }
  };

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.95rem 1.25rem',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <h3 style={{ fontSize: '0.92rem', fontWeight: 600, margin: 0, color: 'var(--text-main)' }}>
          {t('dashboard.recentDocuments', 'Recent Documents')}
        </h3>
        <Link
          to="/documents"
          style={{
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--primary)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.2rem',
          }}
        >
          {t('dashboard.viewAll', 'View all')} <ArrowUpRight size={13} />
        </Link>
      </div>

      {documents.length === 0 ? (
        <div style={{ padding: '2.25rem 1.25rem', textAlign: 'center' }}>
          <UploadCloud size={26} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
          <p style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
            {isTelugu ? 'ఇంకా డాక్యుమెంట్లు లేవు' : 'No documents yet'}
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.9rem' }}>
            {isTelugu ? 'రక్త పరీక్ష నివేదికలు లేదా ప్రిస్క్రిప్షన్లను అప్‌లోడ్ చేయండి' : 'Upload lab reports or prescriptions to analyze.'}
          </p>
          <Link to="/documents" className="btn btn-primary btn-sm">
            {isTelugu ? 'అప్‌లోడ్ చేయండి' : 'Upload Document'}
          </Link>
        </div>
      ) : (
        <div>
          {documents.map((doc, idx) => {
            const st = getStatusMeta(doc.status);
            return (
              <Link
                key={doc._id}
                to={`/documents/${doc._id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.75rem 1.25rem',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                  textDecoration: 'none',
                  transition: 'background-color 0.14s ease',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9fafb'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: 1 }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '7px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid var(--border-light)',
                    color: '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <FileText size={15} />
                  </div>
                  <div style={{ minWidth: 0, overflow: 'hidden' }}>
                    <div style={{
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      color: 'var(--text-main)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {doc.fileName}
                    </div>
                    <div className="tabular" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '1px' }}>
                      {doc.documentType || 'Medical Report'} · {new Date(doc.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </div>
                </div>

                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.18rem 0.55rem',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  backgroundColor: st.bg,
                  color: st.color,
                  flexShrink: 0,
                }}>
                  <span className="status-dot" style={{ backgroundColor: st.dot }} />
                  {st.label}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RecentDocuments;
