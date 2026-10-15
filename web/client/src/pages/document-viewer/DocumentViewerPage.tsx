import { useParams, useSearchParams } from 'react-router';

// T1-06: 캐러셀 뷰어 + 핀 오버레이. URL: /docs/:docId?page=N&highlight=SPEC-x
export function DocumentViewerPage() {
  const { docId } = useParams();
  const [searchParams] = useSearchParams();
  const page = Number(searchParams.get('page') ?? '1');
  const highlight = searchParams.get('highlight');

  return (
    <section>
      <h1>{docId}</h1>
      <p>
        페이지 {page}
        {highlight && ` · 하이라이트 ${highlight}`}
      </p>
    </section>
  );
}
