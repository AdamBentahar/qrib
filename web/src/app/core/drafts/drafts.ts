import { Injectable } from '@angular/core';

const PREFIX = 'qrib.draft.';

/**
 * Keeps what people were writing, in case they leave to check something. Only in their own browser,
 * and only until they close it.
 */
@Injectable({ providedIn: 'root' })
export class Drafts {
  read<T extends object>(key: string): Partial<T> {
    try {
      return JSON.parse(sessionStorage.getItem(PREFIX + key) ?? '{}') as Partial<T>;
    } catch {
      return {};
    }
  }

  keep(key: string, draft: Record<string, string>): void {
    try {
      if (Object.values(draft).some((text) => text.trim() !== '')) {
        sessionStorage.setItem(PREFIX + key, JSON.stringify(draft));
      } else {
        sessionStorage.removeItem(PREFIX + key);
      }
    } catch {
      // Private browsing can refuse storage. People can still write.
    }
  }

  forget(key: string): void {
    this.keep(key, {});
  }

  /** So that the next person on this browser does not read them. */
  forgetAll(): void {
    try {
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith(PREFIX))
        .forEach((key) => sessionStorage.removeItem(key));
    } catch {
      // Nothing was kept in the first place.
    }
  }
}
