import * as vscode from 'vscode';

const SECTION = 'devpbara';

/** 서버 주소 (끝의 '/' 제거). 설정이 비면 기본값. */
export function serverUrl(): string {
  const value = vscode.workspace.getConfiguration(SECTION).get<string>('serverUrl') ?? '';
  return (value.trim() || 'http://localhost:8085').replace(/\/+$/, '');
}

export function serverOrigin(): string {
  try {
    return new URL(serverUrl()).origin;
  } catch {
    return serverUrl();
  }
}

export function codeLensEnabled(): boolean {
  return vscode.workspace.getConfiguration(SECTION).get<boolean>('codeLens.enabled') ?? true;
}

export function hoverShowsImage(): boolean {
  return vscode.workspace.getConfiguration(SECTION).get<boolean>('hover.showImage') ?? true;
}

export function affectsServerUrl(e: vscode.ConfigurationChangeEvent): boolean {
  return e.affectsConfiguration(`${SECTION}.serverUrl`);
}

export function affectsDisplay(e: vscode.ConfigurationChangeEvent): boolean {
  return e.affectsConfiguration(`${SECTION}.codeLens.enabled`) || e.affectsConfiguration(`${SECTION}.hover.showImage`);
}
