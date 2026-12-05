import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { fetchSpec, type SpecDetail } from '@/entities/spec';
import { ApiError, errorMessage } from '@/shared/api';
import { spaceReturnPath } from '@/shared/lib';
import { IconArrowLeft, LoadingState, StatusBadge } from '@/shared/ui';

type State =
  | { kind: 'loading' }
  | { kind: 'found'; spec: SpecDetail }
  | { kind: 'error'; message: string };

/**
 * 딥링크 `/view/SPEC-n` (T1-10). 핀을 조회해 `/docs/DOC-n?page=p&highlight=SPEC-n`으로 이동한다.
 */
export function SpecRedirectPage({ embed = false }: { embed?: boolean }) {
  const { specId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const returnToSpace = embed ? spaceReturnPath(searchParams) : undefined;

  useEffect(() => {
    let cancelled = false;
    fetchSpec(specId)
      .then((spec) => !cancelled && setState({ kind: 'found', spec }))
      .catch((err) => {
        if (cancelled) return;
        const notFound = err instanceof ApiError && (err.status === 404 || err.status === 400);
        setState({
          kind: 'error',
          message: notFound ? `${specId}는 없는 스펙입니다.` : errorMessage(err),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [specId]);

  if (state.kind === 'loading') {
    return <LoadingState label={`${specId} 위치로 이동합니다…`} centered />;
  }

  if (state.kind === 'error') {
    return (
      <section className="notice">
        <h1>스펙을 찾을 수 없습니다</h1>
        <p className="muted">{state.message}</p>
        <div>
          <Link to={returnToSpace ?? '/'} className="link">
            <IconArrowLeft size={15} />
            {returnToSpace ? 'Space로 돌아가기' : '문서 목록으로'}
          </Link>
        </div>
      </section>
    );
  }

  const { spec } = state;
  if (!spec.deleted) {
    const { docId, pageNumber } = spec.document;
    const base = embed ? '/embed/docs' : '/docs';
    const query = new URLSearchParams({ page: String(pageNumber), highlight: spec.specId });
    const theme = searchParams.get('theme');
    if (embed && theme) query.set('theme', theme);
    if (returnToSpace) query.set('returnToSpace', returnToSpace);
    return <Navigate to={`${base}/${docId}?${query}`} replace />;
  }

  // 삭제된 스펙: 정보는 보여준다 (C-11)
  return (
    <section className="notice">
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <StatusBadge tone="danger">삭제된 스펙</StatusBadge>
        <span className="doc-id">{spec.specId}</span>
      </div>
      <h1>{spec.name}</h1>
      {spec.description && <p className="pre-wrap">{spec.description}</p>}
      <p className="muted small">
        {spec.document.title} · {spec.document.pageNumber}페이지
      </p>
      {spec.document.pageImageUrl && (
        <img className="notice-image" src={spec.document.pageImageUrl} alt="" />
      )}
      <div>
        <Link to={returnToSpace ?? '/'} className="link">
          <IconArrowLeft size={15} />
          {returnToSpace ? 'Space로 돌아가기' : '문서 목록으로'}
        </Link>
      </div>
    </section>
  );
}
