import { useParams } from 'react-router';

// T1-10: GET /api/specs/{specId} 조회 → /docs/{docId}?page=N&highlight={specId} 로 이동
export function SpecRedirectPage() {
  const { specId } = useParams();

  return (
    <section>
      <p>{specId} 위치로 이동합니다…</p>
    </section>
  );
}
