import * as vscode from 'vscode';
import { DevpbaraApi, errorMessage } from './api';
import { AuthStore } from './auth';
import { SpecCodeLensProvider } from './codeLens';
import { CommentIndex } from './commentIndex';
import { registerChangeLinks } from './changeLinks';
import { affectsDisplay, affectsServerUrl, serverUrl } from './config';
import { SpecHoverProvider } from './hover';
import { PageImageCache } from './imageCache';
import { SpecCache } from './specCache';
import { SpecPanel } from './specPanel';
import { MappingUi } from './mapping/mappingUi';

/** DEV-P-BARA VS Code 확장 진입점 (Step 2). */
export function activate(context: vscode.ExtensionContext) {
  const auth = new AuthStore(context.secrets);
  const api = new DevpbaraApi(auth);
  const cache = new SpecCache(api);
  const images = new PageImageCache(context.globalStorageUri);
  const codeLens = new SpecCodeLensProvider(cache);
  const panel = new SpecPanel(auth);
  const mappings = new MappingUi(cache, api, panel);
  registerChangeLinks(context);
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 50);

  const refreshAll = () => {
    cache.clear();
    images.clear();
    codeLens.refresh();
    mappings.refresh();
    void updateStatus(status, auth);
  };

  const selector: vscode.DocumentSelector = [{ scheme: 'file' }, { scheme: 'untitled' }];

  context.subscriptions.push(
    auth,
    codeLens,
    panel,
    mappings,
    new CommentIndex(),
    status,
    vscode.languages.registerCodeLensProvider(selector, codeLens),
    vscode.languages.registerHoverProvider(selector, new SpecHoverProvider(cache, images)),

    vscode.commands.registerCommand('devpbara.login', () => login(api)),
    vscode.commands.registerCommand('devpbara.logout', async () => {
      await auth.clear();
      void vscode.window.showInformationMessage('DEV-P-BARA에서 로그아웃했습니다.');
    }),
    vscode.commands.registerCommand('devpbara.refresh', refreshAll),
    vscode.commands.registerCommand('devpbara.openSpec', (specId: string) => panel.show(specId)),
    vscode.commands.registerCommand('devpbara.openSpecById', async () => {
      const input = await vscode.window.showInputBox({
        prompt: '열 스펙 ID',
        placeHolder: 'SPEC-104',
        validateInput: (v) => (/^SPEC-\d+$/.test(v.trim()) ? undefined : 'SPEC-숫자 형식'),
      });
      if (input) panel.show(input.trim());
    }),

    auth.onDidChange(refreshAll),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (affectsServerUrl(e)) {
        panel.reset();
        refreshAll();
      } else if (affectsDisplay(e)) {
        codeLens.refresh();
        mappings.refresh();
      }
    }),
  );

  void updateStatus(status, auth);
}

export function deactivate() {
  // 정리는 context.subscriptions가 한다
}

async function login(api: DevpbaraApi) {
  const loginId = await vscode.window.showInputBox({
    title: `DEV-P-BARA 로그인 (${serverUrl()})`,
    prompt: '아이디',
    ignoreFocusOut: true,
  });
  if (!loginId) return;
  const password = await vscode.window.showInputBox({
    title: `DEV-P-BARA 로그인 (${serverUrl()})`,
    prompt: '비밀번호',
    password: true,
    ignoreFocusOut: true,
  });
  if (!password) return;
  try {
    await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'DEV-P-BARA 로그인 중…' },
      () => api.login(loginId.trim(), password),
    );
    void vscode.window.showInformationMessage('DEV-P-BARA에 로그인했습니다.');
  } catch (e) {
    void vscode.window.showErrorMessage(`DEV-P-BARA 로그인 실패: ${errorMessage(e)}`);
  }
}

/** 상태 표시줄: 로그인 여부. 클릭하면 로그인 / 새로고침 */
async function updateStatus(status: vscode.StatusBarItem, auth: AuthStore) {
  const token = await auth.getToken();
  if (token) {
    status.text = '$(file-media) DEV-P-BARA';
    status.tooltip = `${serverUrl()} — 로그인됨 (클릭: 스펙 정보 새로고침)`;
    status.command = 'devpbara.refresh';
  } else {
    status.text = '$(lock) DEV-P-BARA';
    status.tooltip = `${serverUrl()} — 로그인 필요 (클릭: 로그인)`;
    status.command = 'devpbara.login';
  }
  status.show();
}
