import * as vscode from 'vscode';
import { codeLensEnabled } from '../config';
import { SpecCache } from '../specCache';
import { MappingIndex, ResolvedLink } from './mappingIndex';

class MappingLens extends vscode.CodeLens {
  constructor(readonly links: ResolvedLink[]) {
    const line = Math.max(0, (links[0].line ?? 1) - 1);
    super(new vscode.Range(line, 0, line, 0));
  }
}

export class MappingLensProvider implements vscode.CodeLensProvider<MappingLens>, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this.changed.event;
  constructor(private readonly index: MappingIndex, private readonly cache: SpecCache) {}

  refresh() { this.changed.fire(); }

  async provideCodeLenses(document: vscode.TextDocument): Promise<MappingLens[]> {
    if (!codeLensEnabled() || document.lineCount > 20_000) return [];
    await this.index.whenReady();
    const groups = new Map<number, ResolvedLink[]>();
    for (const link of this.index.linksForDocument(document)) {
      if (link.status !== 'OK') continue;
      const links = groups.get(link.line!) ?? [];
      links.push(link);
      groups.set(link.line!, links);
    }
    return [...groups.values()].map((links) => new MappingLens(links));
  }

  async resolveCodeLens(lens: MappingLens): Promise<MappingLens> {
    const ids = [...new Set(lens.links.map((r) => r.link.spec))];
    const result = await this.cache.get(ids[0]);
    let title = ids[0];
    switch (result.kind) {
      case 'found': title += ` · ${result.spec.name}${result.spec.deleted ? ' (삭제됨)' : ''}`; break;
      case 'unauthorized': title += ' · 로그인 필요'; break;
      case 'notFound': title += ' · 없는 스펙'; break;
      case 'error': title += ' · 조회 실패'; break;
    }
    if (ids.length > 1) title += ` 외 ${ids.length - 1}`;
    lens.command = {
      title: `$(references) ${title}`,
      tooltip: '매핑된 기획서 목록 / 연결 삭제',
      command: 'devpbara.chooseMapping', arguments: [lens.links],
    };
    return lens;
  }

  dispose() { this.changed.dispose(); }
}
