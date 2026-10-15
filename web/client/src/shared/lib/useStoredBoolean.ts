import { useCallback, useState } from 'react';

/** localStorage에 남는 on/off 상태 (패널 접기 등 화면 취향). 저장소를 못 쓰면 메모리로만 동작 */
export function useStoredBoolean(
  key: string,
  initial: boolean,
): [boolean, (next: boolean | ((prev: boolean) => boolean)) => void] {
  const [value, setValue] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored === null ? initial : stored === 'true';
    } catch {
      return initial;
    }
  });

  const update = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        try {
          window.localStorage.setItem(key, String(resolved));
        } catch {
          // 저장 실패는 무시 (시크릿 모드 등)
        }
        return resolved;
      });
    },
    [key],
  );

  return [value, update];
}
