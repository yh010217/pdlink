import { Link } from 'react-router';
import { EmptyState, IconAlertCircle, IconArrowLeft } from '@/shared/ui';

export function NotFoundPage() {
  return (
    <section className="notice" style={{ border: 0, padding: 0 }}>
      <EmptyState
        icon={<IconAlertCircle size={22} />}
        title="페이지를 찾을 수 없습니다"
        description="주소가 잘못되었거나 이동된 페이지입니다."
        action={
          <Link to="/" className="btn btn--has-icon">
            <IconArrowLeft size={16} />
            문서 목록으로
          </Link>
        }
      />
    </section>
  );
}
