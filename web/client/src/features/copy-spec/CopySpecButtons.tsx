import { useEffect, useRef, useState, type ReactNode } from 'react';
import { COMMENT_STYLES, specCommentTemplate, specShortUrl } from '@/entities/spec';
import { copyText } from '@/shared/lib';
import { IconChevronDown, IconCode, IconCopy, IconLink, SwapIcon, toast } from '@/shared/ui';

interface CopySpecButtonsProps {
  specId: string;
  name: string;
  /** `compact`: 인스펙터용 가로 3분할 바 / `stack`: 발급 모달용 세로 목록 */
  layout?: 'stack' | 'compact';
  children?: ReactNode;
}

/**
 * 스펙 ID · 딥링크 · 코드 주석 복사 액션.
 * 복사 시 아이콘이 체크 표시로 전환된다.
 */
export function CopySpecButtons({
  specId,
  name,
  layout = 'stack',
  children,
}: CopySpecButtonsProps) {
  const [commentOpen, setCommentOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copy = async (key: string, text: string, label: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedKey(key);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopiedKey(null), 1600);
      toast(`${label} 복사: ${text}`, 'success');
    } else {
      toast('복사하지 못했습니다.', 'error');
    }
  };

  if (layout === 'compact') {
    return (
      <div className="copy-bar">
        <div className="copy-bar-row">
          <button
            type="button"
            className="copy-pill"
            onClick={() => void copy('id', specId, 'ID')}
            title={`${specId} 복사`}
          >
            <SwapIcon active={copiedKey === 'id'} base={<IconCopy size={14} />} size={14} />
            <span>{copiedKey === 'id' ? '복사됨' : 'ID'}</span>
          </button>
          <button
            type="button"
            className="copy-pill"
            onClick={() => void copy('link', specShortUrl(specId), '링크')}
            title="딥링크 복사"
          >
            <SwapIcon active={copiedKey === 'link'} base={<IconLink size={14} />} size={14} />
            <span>{copiedKey === 'link' ? '복사됨' : '링크'}</span>
          </button>
          <button
            type="button"
            className={`copy-pill${commentOpen ? ' copy-pill--open' : ''}`}
            aria-expanded={commentOpen}
            onClick={() => setCommentOpen((v) => !v)}
            title="코드 주석 템플릿 복사"
          >
            <IconCode size={14} />
            <span>주석</span>
            <IconChevronDown size={13} className="copy-pill-chevron" />
          </button>
        </div>

        {commentOpen && (
          <div className="copy-comment-grid">
            {COMMENT_STYLES.map(({ style, languages }) => {
              const key = `comment:${style}`;
              const copied = copiedKey === key;
              return (
                <button
                  key={style}
                  type="button"
                  className="copy-comment-item"
                  onClick={() => void copy(key, specCommentTemplate(specId, name, style), '주석')}
                >
                  <SwapIcon active={copied} base={<IconCopy size={13} />} size={13} />
                  <code>{style} @spec</code>
                  <span className="copy-comment-langs">{copied ? '복사됨' : languages}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="action-list">
      <button
        type="button"
        className="btn action-btn"
        onClick={() => void copy('id', specId, 'ID')}
      >
        <SwapIcon active={copiedKey === 'id'} base={<IconCopy size={16} />} />
        {copiedKey === 'id' ? 'ID 복사됨' : 'ID 복사'}
        <span className="action-hint">{specId}</span>
      </button>
      <button
        type="button"
        className="btn action-btn"
        onClick={() => void copy('link', specShortUrl(specId), '링크')}
      >
        <SwapIcon active={copiedKey === 'link'} base={<IconLink size={16} />} />
        {copiedKey === 'link' ? '링크 복사됨' : '링크 복사'}
      </button>
      <button
        type="button"
        className="btn action-btn"
        aria-expanded={commentOpen}
        onClick={() => setCommentOpen((open) => !open)}
        title="코드에 붙일 주석 템플릿"
      >
        <IconCode size={16} />
        주석 복사
        <IconChevronDown size={16} className="action-chevron" />
      </button>
      {commentOpen && (
        <div className="action-sub">
          {COMMENT_STYLES.map(({ style, languages }) => {
            const key = `comment:${style}`;
            const copied = copiedKey === key;
            return (
              <button
                key={style}
                type="button"
                className="btn action-btn action-btn--sub"
                onClick={() => void copy(key, specCommentTemplate(specId, name, style), '주석')}
              >
                <SwapIcon active={copied} base={<IconCopy size={14} />} size={14} />
                <code>{style} @spec</code>
                <span className="action-hint">{copied ? '복사됨' : languages}</span>
              </button>
            );
          })}
        </div>
      )}
      {children}
    </div>
  );
}
