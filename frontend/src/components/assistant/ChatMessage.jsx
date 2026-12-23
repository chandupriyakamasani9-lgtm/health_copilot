import React, { useState } from 'react';
import { Bot, User, FileText, ExternalLink, Volume2, VolumeX, Copy, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';
import useLanguage from '../../hooks/useLanguage';

const cleanContent = (text) => {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/\n+\s*(?:\*{3,}|-{3,}|_{3,})\s*\n?\s*(?:>|\*|_)*\s*(?:medical\s+)?(?:disclaimer|please\s+note|note)\b[\s\S]*$/i, '')
    .replace(/\n+\s*(?:>|\*|_)*\s*(?:medical\s+)?disclaimer\s*:?[\s\S]*$/i, '')
    .replace(/\n+\s*(?:>|\*|_)*\s*(?:please\s+note|note)\s*:?\s*(?:this\s+information|ai-generated\s+information|this\s+is\s+for\s+educational)[\s\S]*$/i, '')
    .trim();
};

const stripMarkdownForSpeech = (text) =>
  String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\n+/g, '. ');

/**
 * Safely renders inline markdown (**bold**, *italic*, `code`) as React elements
 * with zero dangerouslySetInnerHTML and no stray visible asterisks.
 */
const renderInline = (text, keyPrefix = 'in') => {
  if (!text) return null;
  const tokens = [];
  const pattern = /(\*\*([^*]+?)\*\*|`([^`]+?)`|\*([^*]+?)\*)/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    if (match[2] !== undefined) {
      tokens.push(
        <strong key={`${keyPrefix}-b-${idx++}`} style={{ fontWeight: 600, color: '#0f172a' }}>
          {match[2]}
        </strong>
      );
    } else if (match[3] !== undefined) {
      tokens.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          style={{
            backgroundColor: '#f1f5f9',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            padding: '0.05rem 0.3rem',
            fontSize: '0.84em',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            color: '#0f172a',
          }}
        >
          {match[3]}
        </code>
      );
    } else if (match[4] !== undefined) {
      tokens.push(
        <em key={`${keyPrefix}-i-${idx++}`} style={{ fontStyle: 'italic' }}>
          {match[4]}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens.length > 0 ? tokens : text;
};

/**
 * Clean, zero-dependency Markdown block renderer for assistant messages.
 */
const renderFormattedMarkdown = (content) => {
  if (!content) return null;
  const lines = content.split(/\r?\n/);
  const blocks = [];
  let listType = null; // 'ul' | 'ol' | null
  let listItems = [];
  let keyCounter = 0;

  const flushList = () => {
    if (!listItems.length) return;
    const key = `list-${keyCounter++}`;
    if (listType === 'ol') {
      blocks.push(
        <ol
          key={key}
          style={{
            margin: '0.45rem 0 0.7rem 0',
            paddingLeft: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.38rem',
          }}
        >
          {listItems.map((item, i) => (
            <li key={`${key}-${i}`} style={{ paddingLeft: '0.15rem', lineHeight: 1.58 }}>
              {renderInline(item, `${key}-${i}`)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul
          key={key}
          style={{
            margin: '0.45rem 0 0.7rem 0',
            paddingLeft: '1.15rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.38rem',
            listStyleType: 'disc',
          }}
        >
          {listItems.map((item, i) => (
            <li key={`${key}-${i}`} style={{ paddingLeft: '0.15rem', lineHeight: 1.58 }}>
              {renderInline(item, `${key}-${i}`)}
            </li>
          ))}
        </ul>
      );
    }
    listType = null;
    listItems = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      flushList();
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      flushList();
      blocks.push(
        <hr
          key={`hr-${keyCounter++}`}
          style={{ border: 'none', borderTop: '1px solid #eef0f3', margin: '0.75rem 0' }}
        />
      );
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      blocks.push(
        <h4
          key={`h-${keyCounter++}`}
          style={{
            fontSize: headingMatch[1].length <= 2 ? '0.96rem' : '0.9rem',
            fontWeight: 600,
            color: '#0f172a',
            margin: blocks.length > 0 ? '0.85rem 0 0.3rem 0' : '0 0 0.3rem 0',
            lineHeight: 1.35,
          }}
        >
          {renderInline(headingMatch[2], `h-${keyCounter}`)}
        </h4>
      );
      continue;
    }

    // Unordered list item (* , - , • )
    const ulMatch = line.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
      }
      listItems.push(ulMatch[1].trim());
      continue;
    }

    // Ordered list item (1. , 2) )
    const olMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
      }
      listItems.push(olMatch[1].trim());
      continue;
    }

    // Regular paragraph
    flushList();
    blocks.push(
      <p
        key={`p-${keyCounter++}`}
        style={{
          margin: blocks.length > 0 ? '0.5rem 0 0 0' : '0',
          color: '#1e293b',
          fontSize: '0.915rem',
          lineHeight: 1.62,
        }}
      >
        {renderInline(line, `p-${keyCounter}`)}
      </p>
    );
  }

  flushList();
  return blocks;
};

const ChatMessage = ({ message }) => {
  const { isTelugu } = useLanguage();
  const { speak, stopSpeaking, isSpeaking, isLoadingAudio } = useVoiceAssistant();
  const isUser = message.role === 'user';
  const displayContent = isUser ? message.content : cleanContent(message.content);

  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable on non-HTTPS origins
    }
  };

  const handleSpeakToggle = () => {
    if (isSpeaking || isLoadingAudio) {
      stopSpeaking();
    } else {
      speak(stripMarkdownForSpeech(displayContent), { language: isTelugu ? 'te' : 'en' });
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        gap: '0.75rem',
        alignItems: 'flex-start',
        marginBottom: '1.1rem',
        flexDirection: isUser ? 'row-reverse' : 'row',
      }}
      className="animate-fade-in"
    >
      {/* Avatar */}
      <div
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '8px',
          backgroundColor: isUser ? 'var(--primary)' : '#0f172a',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>

      {/* Bubble Content */}
      <div
        className="chat-message-bubble"
        style={{
          backgroundColor: isUser
            ? 'var(--primary)'
            : message.isError
              ? '#fef2f2'
              : '#ffffff',
          color: isUser
            ? '#ffffff'
            : message.isError
              ? '#991b1b'
              : 'var(--text-main)',
          padding: isUser ? '0.75rem 1rem' : '0.95rem 1.15rem',
          borderRadius: isUser ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          border: isUser
            ? '1px solid var(--primary)'
            : message.isError
              ? '1px solid #fee2e2'
              : '1px solid var(--border-light)',
          fontSize: '0.915rem',
          lineHeight: 1.6,
          minWidth: 0,
        }}
      >
        {/* Attached Images or Documents */}
        {message.attachments && message.attachments.length > 0 && (
          <div style={{ marginBottom: displayContent ? '0.65rem' : 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {message.attachments.map((att, idx) => {
              const isImg = att.attachmentType === 'image' || att.fileType?.startsWith('image/') || att.previewUrl;
              const docUrl = att.documentId ? `/api/documents/${att.documentId}/file` : att.fileUrl || att.previewUrl;
              return (
                <div key={idx} style={{ maxWidth: '100%' }}>
                  {isImg && (att.previewUrl || att.documentId) ? (
                    <div style={{ borderRadius: '8px', overflow: 'hidden', border: isUser ? '1px solid rgba(255,255,255,0.3)' : '1px solid var(--border-light)', maxWidth: '280px', maxHeight: '200px' }}>
                      <img
                        src={att.previewUrl || docUrl}
                        alt={att.fileName || 'Attachment'}
                        style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '200px', objectFit: 'cover' }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.4rem 0.65rem',
                        borderRadius: '6px',
                        backgroundColor: isUser ? 'rgba(255, 255, 255, 0.15)' : '#f8fafc',
                        color: isUser ? '#ffffff' : 'var(--text-main)',
                        fontSize: '0.8rem',
                        fontWeight: 500,
                        border: isUser ? '1px solid rgba(255, 255, 255, 0.25)' : '1px solid var(--border-light)',
                      }}
                    >
                      <FileText size={14} />
                      <span style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {att.fileName}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Message Body */}
        {isUser ? (
          <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
            {displayContent}
          </div>
        ) : (
          <div style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
            {renderFormattedMarkdown(displayContent)}
          </div>
        )}

        {/* Voice & Copy Action Row */}
        {!isUser && displayContent && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.25rem', marginTop: '0.5rem' }}>
            <button
              type="button"
              onClick={handleCopy}
              title={copied ? 'Copied' : 'Copy answer'}
              style={{
                background: 'none',
                border: 'none',
                color: copied ? '#059669' : 'var(--text-subtle)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.74rem',
                fontWeight: 500,
                padding: '0.2rem 0.45rem',
                borderRadius: '6px',
                transition: 'color 0.14s ease',
              }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleSpeakToggle}
              title={isSpeaking || isLoadingAudio ? 'Stop voice' : isTelugu ? 'వినండి (తెలుగు)' : 'Read aloud'}
              style={{
                background: 'none',
                border: 'none',
                color: isSpeaking ? '#dc2626' : isLoadingAudio ? 'var(--primary)' : 'var(--text-subtle)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.74rem',
                fontWeight: 500,
                padding: '0.2rem 0.4rem',
                borderRadius: '6px',
                transition: 'color 0.14s ease',
              }}
            >
              {isSpeaking ? <VolumeX size={13} color="#dc2626" /> : <Volume2 size={13} />}
              <span>
                {isLoadingAudio
                  ? (isTelugu ? 'సిద్ధం చేస్తోంది…' : 'Preparing voice…')
                  : isSpeaking
                    ? 'Stop'
                    : (isTelugu ? 'వినండి' : 'Listen')}
              </span>
            </button>
          </div>
        )}

        {/* Source Citations for AI Responses */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div
            style={{
              marginTop: '0.75rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <p style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-subtle)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Sources from your records
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {message.sources.map((src, i) =>
                src.documentId ? (
                  <Link
                    key={i}
                    to={`/documents/${src.documentId}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.74rem',
                      padding: '0.22rem 0.55rem',
                      backgroundColor: '#f8fafc',
                      border: '1px solid var(--border-light)',
                      borderRadius: '6px',
                      color: 'var(--primary)',
                      textDecoration: 'none',
                      fontWeight: 500,
                      maxWidth: '100%',
                      overflow: 'hidden',
                    }}
                    title={src.excerpt || src.fileName}
                  >
                    <FileText size={11} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{src.fileName}</span>
                    <ExternalLink size={10} style={{ flexShrink: 0 }} />
                  </Link>
                ) : (
                  <span
                    key={i}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.74rem',
                      padding: '0.22rem 0.55rem',
                      backgroundColor: '#f8fafc',
                      border: '1px solid var(--border-light)',
                      borderRadius: '6px',
                      color: 'var(--text-secondary)',
                      fontWeight: 500,
                      maxWidth: '100%',
                      overflow: 'hidden',
                    }}
                    title={src.excerpt || src.fileName}
                  >
                    <FileText size={11} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{src.fileName}</span>
                  </span>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
