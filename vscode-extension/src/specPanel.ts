import * as vscode from 'vscode';
import { randomBytes } from 'node:crypto';
import { AuthStore } from './auth';
import { serverOrigin, serverUrl } from './config';

/** embed 화면이 보내는 메시지 (web/client/src/shared/lib/embedBridge.ts) */
type EmbedMessage =
  | { source: 'devpbara'; type: 'ready' }
  | { source: 'devpbara'; type: 'loginRequired' }
  | { source: 'devpbara'; type: 'specChanged'; specId: string | null }
  | { source: 'devpbara'; type: 'spaceChanged'; spaceId: string }
  | { source: 'devpbara'; type: 'browseLocalChanges'; target: string | null };

/**
 * 스펙 패널 (T2-05). Webview 안 iframe으로 Step 1 embed 화면을 띄운다.
 * 확장 ↔ Webview 스크립트 ↔ iframe 순으로 메시지를 중계해 토큰·테마·이동을 전달한다.
 */
export class SpecPanel implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(private readonly auth: AuthStore) {
    this.disposables.push(
      vscode.window.onDidChangeActiveColorTheme(() => this.post({ type: 'setTheme', theme: currentTheme() })),
      auth.onDidChange(() => void this.sendToken()),
    );
  }

  show(specId: string) {
    if (this.panel) {
      this.panel.title = specId;
      this.panel.reveal(vscode.ViewColumn.Beside, true);
      this.post({ type: 'goto', specId });
      return;
    }
    this.panel = vscode.window.createWebviewPanel('devpbara.spec', specId, { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, {
      enableScripts: true,
      retainContextWhenHidden: true,
    });
    this.panel.webview.html = renderHtml(specId);
    this.panel.webview.onDidReceiveMessage((message: EmbedMessage) => this.onMessage(message));
    this.panel.onDidDispose(() => (this.panel = undefined));
  }

  /** 서버 주소가 바뀌면 패널을 닫는다 (다음 열기 때 새 주소로). */
  reset() {
    this.panel?.dispose();
  }

  private async onMessage(message: EmbedMessage) {
    switch (message.type) {
      case 'ready':
        await this.sendToken();
        break;
      case 'loginRequired':
        if (!(await this.sendToken())) {
          const choice = await vscode.window.showInformationMessage('DEV-P-BARA 로그인이 필요합니다.', '로그인');
          if (choice) await vscode.commands.executeCommand('devpbara.login');
        }
        break;
      case 'specChanged':
        if (this.panel && message.specId) this.panel.title = message.specId;
        break;
      case 'spaceChanged':
        if (this.panel) this.panel.title = message.spaceId;
        break;
      case 'browseLocalChanges':
        await vscode.commands.executeCommand('devpbara.browseChanges', message.target);
        break;
    }
  }

  /** 확장에 저장된 토큰을 iframe에 전달. 토큰이 없으면 false */
  private async sendToken(): Promise<boolean> {
    const token = await this.auth.getToken();
    if (!token) return false;
    this.post({ type: 'setToken', accessToken: token.accessToken, expiresIn: token.expiresIn });
    return true;
  }

  private post(message: Record<string, unknown>) {
    void this.panel?.webview.postMessage({ source: 'devpbara-ext', message });
  }

  dispose() {
    this.panel?.dispose();
    this.disposables.forEach((d) => d.dispose());
  }
}

function currentTheme(): 'light' | 'dark' {
  const kind = vscode.window.activeColorTheme.kind;
  return kind === vscode.ColorThemeKind.Dark || kind === vscode.ColorThemeKind.HighContrast ? 'dark' : 'light';
}

function renderHtml(specId: string): string {
  const nonce = randomBytes(16).toString('base64');
  const origin = serverOrigin();
  const src = `${serverUrl()}/embed/view/${encodeURIComponent(specId)}?theme=${currentTheme()}`;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; frame-src ${origin}; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
  html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; }
  body { display: flex; flex-direction: column; }
  button { align-self: flex-end; margin: 4px 8px; color: var(--vscode-button-secondaryForeground); background: var(--vscode-button-secondaryBackground); border: 0; padding: 4px 8px; }
  iframe { border: 0; width: 100%; flex: 1; }
</style>
</head>
<body>
<button id="localChanges">로컬 관련 변경…</button>
<iframe id="viewer" src="${escapeAttr(src)}"></iframe>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  const frame = document.getElementById('viewer');
  const origin = ${JSON.stringify(origin)};
  let target = ${JSON.stringify(specId)};
  document.getElementById('localChanges').addEventListener('click', () =>
    vscode.postMessage({ source: 'devpbara', type: 'browseLocalChanges', target }));
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data) return;
    if (event.source === frame.contentWindow) {
      if (event.origin !== origin || data.source !== 'devpbara') return;
      if (data.type === 'specChanged') target = data.specId;
      if (data.type === 'spaceChanged') target = data.spaceId;
      vscode.postMessage(data);
    } else if (data.source === 'devpbara-ext') {
      if (data.message.type === 'goto') target = data.message.specId;
      frame.contentWindow.postMessage(Object.assign({ source: 'devpbara-host' }, data.message), origin);
    }
  });
</script>
</body>
</html>`;
}

function escapeAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
