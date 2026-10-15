import * as vscode from 'vscode';
import { findSpecReferences, SpecReference } from './commentParser';
import { codeLensEnabled } from './config';
import { SpecCache } from './specCache';

/** 너무 큰 파일은 건너뜀 (성능) */
const MAX_LINES = 20_000;

class SpecCodeLens extends vscode.CodeLens {
  constructor(readonly reference: SpecReference) {
    super(new vscode.Range(reference.line, reference.start, reference.line, reference.end));
  }
}

/** `@spec` 주석 위에 `SPEC-104 · 이름` 표시 (T2-04). 클릭 → 스펙 패널. */
export class SpecCodeLensProvider implements vscode.CodeLensProvider<SpecCodeLens>, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this.changed.event;

  constructor(private readonly cache: SpecCache) {}

  refresh() {
    this.changed.fire();
  }

  provideCodeLenses(document: vscode.TextDocument): SpecCodeLens[] {
    if (!codeLensEnabled() || document.lineCount > MAX_LINES) return [];
    return findSpecReferences(document.getText()).map((ref) => new SpecCodeLens(ref));
  }

  async resolveCodeLens(lens: SpecCodeLens): Promise<SpecCodeLens> {
    const { specId } = lens.reference;
    const result = await this.cache.get(specId);
    switch (result.kind) {
      case 'found': {
        const { spec } = result;
        lens.command = {
          title: `$(file-media) ${spec.specId} · ${spec.name}${spec.deleted ? ' (삭제됨)' : ''}`,
          tooltip: `${spec.document.title} · ${spec.document.pageNumber}페이지 — 클릭하면 기획서 패널`,
          command: 'devpbara.openSpec',
          arguments: [spec.specId],
        };
        break;
      }
      case 'unauthorized':
        lens.command = {
          title: `$(lock) ${specId} — 로그인 필요`,
          tooltip: 'DEV-P-BARA 로그인',
          command: 'devpbara.login',
        };
        break;
      case 'notFound':
        lens.command = { title: `$(warning) ${specId} — 없는 스펙`, command: '' };
        break;
      case 'error':
        lens.command = {
          title: `$(error) ${specId} — 조회 실패`,
          tooltip: result.message,
          command: 'devpbara.refresh',
        };
        break;
    }
    return lens;
  }

  dispose() {
    this.changed.dispose();
  }
}
