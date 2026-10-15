import { specCommentTemplate, specShortUrl } from '@/entities/spec';
import { copyText } from '@/shared/lib';
import { toast } from '@/shared/ui';

interface CopySpecButtonsProps {
  specId: string;
  name: string;
}

/** [ID 복사] [링크 복사] [주석 복사] (T1-09). */
export function CopySpecButtons({ specId, name }: CopySpecButtonsProps) {
  const copy = async (text: string, label: string) => {
    const ok = await copyText(text);
    toast(ok ? `${label} 복사: ${text}` : '복사하지 못했습니다.', ok ? 'info' : 'error');
  };

  return (
    <span className="copy-buttons">
      <button type="button" className="btn btn--small" onClick={() => copy(specId, 'ID')}>
        ID 복사
      </button>
      <button
        type="button"
        className="btn btn--small"
        onClick={() => copy(specShortUrl(specId), '링크')}
      >
        링크 복사
      </button>
      <button
        type="button"
        className="btn btn--small"
        onClick={() => copy(specCommentTemplate(specId, name), '주석')}
        title="코드에 붙일 주석 템플릿"
      >
        주석 복사
      </button>
    </span>
  );
}
