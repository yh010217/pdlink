import { useState, type ReactNode } from 'react';
import { COMMENT_STYLES, specCommentTemplate, specShortUrl } from '@/entities/spec';
import { copyText } from '@/shared/lib';
import { IconChevronDown, IconCode, IconCopy, IconLink, toast } from '@/shared/ui';

interface CopySpecButtonsProps {
  specId: string;
  name: string;
  /** 목록 끝에 덧붙일 버튼 (예: 수정). `.action-btn` 클래스를 쓰면 모양이 맞는다 */
  children?: ReactNode;
}

/**
 * 가로로 꽉 찬 버튼을 세로로: [ID 복사] [링크 복사] [주석 복사 ▾] (T1-09).
 * 주석 복사를 누르면 아래에 기호별 버튼(`//`, `#`)이 펼쳐진다 (C-38).
 */
export function CopySpecButtons({ specId, name, children }: CopySpecButtonsProps) {
  const [commentOpen, setCommentOpen] = useState(false);

  const copy = async (text: string, label: string) => {
    const ok = await copyText(text);
    toast(ok ? `${label} 복사: ${text}` : '복사하지 못했습니다.', ok ? 'info' : 'error');
  };

  return (
    <div className="action-list">
      <button type="button" className="btn action-btn" onClick={() => copy(specId, 'ID')}>
        <IconCopy size={16} />
        ID 복사
        <span className="action-hint">{specId}</span>
      </button>
      <button type="button" className="btn action-btn" onClick={() => copy(specShortUrl(specId), '링크')}>
        <IconLink size={16} />
        링크 복사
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
          {COMMENT_STYLES.map(({ style, languages }) => (
            <button
              key={style}
              type="button"
              className="btn action-btn action-btn--sub"
              onClick={() => copy(specCommentTemplate(specId, name, style), '주석')}
            >
              <code>{style} @spec</code>
              <span className="action-hint">{languages}</span>
            </button>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
