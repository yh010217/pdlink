import * as vscode from 'vscode';
import { SpecDetail } from './api';
import { findInLine } from './commentParser';
import { hoverShowsImage } from './config';
import { ImageLookup, PageImageCache } from './imageCache';
import { SpecCache } from './specCache';

/** 호버 미리보기 (T2-04): 이름, 설명, 문서·페이지, 페이지 이미지, 패널/웹 링크. */
export class SpecHoverProvider implements vscode.HoverProvider {
  constructor(
    private readonly cache: SpecCache,
    private readonly images: PageImageCache,
  ) {}

  async provideHover(document: vscode.TextDocument, position: vscode.Position): Promise<vscode.Hover | undefined> {
    const line = document.lineAt(position.line).text;
    if (!line.includes('@spec')) return undefined;
    const ref = findInLine(line, position.line).find((r) => position.character >= r.start && position.character <= r.end);
    if (!ref) return undefined;

    const range = new vscode.Range(ref.line, ref.start, ref.line, ref.end);
    const result = await this.cache.get(ref.specId);
    const md = new vscode.MarkdownString(undefined, true);
    md.supportHtml = true;
    md.isTrusted = { enabledCommands: ['devpbara.openSpec', 'devpbara.login', 'devpbara.refresh'] };

    switch (result.kind) {
      case 'found': {
        const { pageImageUrl } = result.spec.document;
        const image = hoverShowsImage() && pageImageUrl ? await this.images.get(pageImageUrl) : undefined;
        appendSpec(md, result.spec, image);
        break;
      }
      case 'unauthorized':
        md.appendMarkdown(`**${ref.specId}** — 로그인이 필요합니다. [로그인](command:devpbara.login)`);
        break;
      case 'notFound':
        md.appendMarkdown(`**${ref.specId}** — 없는 스펙입니다.`);
        break;
      case 'error':
        md.appendMarkdown(`**${ref.specId}** — 조회 실패: ${escape(result.message)}  \n[다시 시도](command:devpbara.refresh)`);
        break;
    }
    return new vscode.Hover(md, range);
  }
}

function appendSpec(md: vscode.MarkdownString, spec: SpecDetail, image: ImageLookup | undefined) {
  const { document: doc } = spec;
  md.appendMarkdown(`**${spec.specId}** · ${escape(spec.name)}${spec.deleted ? ' — ⚠ 삭제된 스펙' : ''}\n\n`);
  if (spec.description) {
    md.appendMarkdown(`${escape(spec.description).replace(/\n/g, '  \n')}\n\n`);
  }
  md.appendMarkdown(`$(book) ${escape(doc.title)} · ${doc.pageNumber}/${doc.totalPages}페이지\n\n`);
  if (image && doc.pageImageUrl) {
    // 호버 CSP가 http: 이미지를 막으므로 data: URI로 넣는다 (J-2-13). 못 넣으면 링크로 대체
    if (image.kind === 'ok') {
      md.appendMarkdown(`<img src="${image.dataUri}" width="420" />\n\n`);
    } else {
      const reason = image.kind === 'tooLarge' ? '이미지가 커서 생략' : '이미지를 불러오지 못함';
      md.appendMarkdown(`$(file-media) ${reason} — [페이지 이미지 열기](${doc.pageImageUrl})\n\n`);
    }
  }
  const args = encodeURIComponent(JSON.stringify([spec.specId]));
  md.appendMarkdown(`[$(preview) 패널에서 보기](command:devpbara.openSpec?${args}) · [$(link-external) 웹에서 열기](${spec.viewerUrl})`);
}

/** 마크다운 특수문자 이스케이프 (사용자 입력인 이름·설명) */
function escape(text: string): string {
  return text.replace(/[\\`*_{}[\]()#+\-.!|<>]/g, '\\$&');
}
