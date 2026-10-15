import * as vscode from 'vscode';
import { serverUrl } from './config';

const SECRET_KEY = 'devpbara.auth';

interface StoredToken {
  accessToken: string;
  /** epoch ms */
  expiresAt: number;
  /** 토큰을 받은 서버 — 서버 주소가 바뀌면 무효 */
  serverUrl: string;
}

export interface ActiveToken {
  accessToken: string;
  /** 남은 초 (embed에 전달용) */
  expiresIn: number;
}

/**
 * access token 보관 (VS Code SecretStorage, OS 자격 증명 저장소). refresh token 도입 시(C-09) 함께 보관.
 */
export class AuthStore implements vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<void>();
  /** 로그인/로그아웃/토큰 무효화 시 */
  readonly onDidChange = this.changed.event;
  private readonly subscription: vscode.Disposable;

  constructor(private readonly secrets: vscode.SecretStorage) {
    this.subscription = secrets.onDidChange((e) => {
      if (e.key === SECRET_KEY) this.changed.fire();
    });
  }

  async getToken(): Promise<ActiveToken | undefined> {
    const raw = await this.secrets.get(SECRET_KEY);
    if (!raw) return undefined;
    try {
      const stored = JSON.parse(raw) as StoredToken;
      const remainingMs = stored.expiresAt - Date.now();
      if (remainingMs <= 0 || stored.serverUrl !== serverUrl()) return undefined;
      return { accessToken: stored.accessToken, expiresIn: Math.floor(remainingMs / 1000) };
    } catch {
      return undefined;
    }
  }

  async save(accessToken: string, expiresInSeconds: number): Promise<void> {
    const value: StoredToken = {
      accessToken,
      expiresAt: Date.now() + expiresInSeconds * 1000,
      serverUrl: serverUrl(),
    };
    await this.secrets.store(SECRET_KEY, JSON.stringify(value));
  }

  async clear(): Promise<void> {
    if ((await this.secrets.get(SECRET_KEY)) !== undefined) {
      await this.secrets.delete(SECRET_KEY);
    }
  }

  dispose() {
    this.subscription.dispose();
    this.changed.dispose();
  }
}
