package com.devpbara.intellij.api;

import com.devpbara.intellij.Devpbara;
import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.components.Service;
import com.intellij.util.concurrency.AppExecutorUtil;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * 스펙 조회 캐시 (T4-03). Code Vision·호버가 같은 ID를 여러 번 조회해도 서버 요청은 한 번, 진행 중 요청도 공유.
 * 성공 5분, 실패·로그인 필요 30초 (Step 2 J-2-06과 같음). 이미지 서명 URL 만료(최소 1시간)보다 짧게.
 */
@Service(Service.Level.APP)
public final class SpecCache {

    private static final long FOUND_TTL_MS = TimeUnit.MINUTES.toMillis(5);
    private static final long ERROR_TTL_MS = TimeUnit.SECONDS.toMillis(30);
    /** 조회 결과가 여러 개 연달아 도착하면 편집기 재계산을 한 번으로 모은다 */
    private static final long RESTART_DELAY_MS = 300;

    private final Map<String, Entry> entries = new ConcurrentHashMap<>();
    private final AtomicBoolean restartScheduled = new AtomicBoolean();

    public static SpecCache getInstance() {
        return ApplicationManager.getApplication().getService(SpecCache.class);
    }

    /** 조회 (캐시 우선). 결과는 백그라운드에서 채워진다. */
    public CompletableFuture<SpecLookup> get(String specId) {
        long now = System.currentTimeMillis();
        Entry cached = entries.get(specId);
        if (cached != null && cached.expiresAt > now) {
            return cached.future;
        }
        Entry entry = new Entry(now + FOUND_TTL_MS);
        entries.put(specId, entry);
        CompletableFuture.supplyAsync(() -> DevpbaraApi.lookupSpec(specId), AppExecutorUtil.getAppExecutorService())
                .whenComplete((result, error) -> {
                    SpecLookup value = error != null ? new SpecLookup.Failed(String.valueOf(error.getMessage())) : result;
                    if (!(value instanceof SpecLookup.Found) && !(value instanceof SpecLookup.NotFound)) {
                        // 일시적 실패·로그인 필요는 짧게만 캐시 (로그인 후 바로 다시 조회되게)
                        entry.expiresAt = System.currentTimeMillis() + ERROR_TTL_MS;
                    }
                    entry.future.complete(value);
                    scheduleEditorRefresh();
                });
        return entry.future;
    }

    /**
     * 이미 받은 결과만 돌려준다 (없으면 조회를 시작하고 null). 편집기 표시처럼 기다리면 안 되는 곳에서 사용 —
     * 결과가 도착하면 열린 편집기를 다시 계산한다.
     */
    public SpecLookup peek(String specId) {
        CompletableFuture<SpecLookup> future = get(specId);
        return future.isDone() ? future.getNow(null) : null;
    }

    public void clear() {
        entries.clear();
    }

    private void scheduleEditorRefresh() {
        if (!restartScheduled.compareAndSet(false, true)) {
            return;
        }
        AppExecutorUtil.getAppScheduledExecutorService().schedule(() -> {
            restartScheduled.set(false);
            ApplicationManager.getApplication().invokeLater(Devpbara::restartHighlighting);
        }, RESTART_DELAY_MS, TimeUnit.MILLISECONDS);
    }

    private static final class Entry {
        final CompletableFuture<SpecLookup> future = new CompletableFuture<>();
        volatile long expiresAt;

        Entry(long expiresAt) {
            this.expiresAt = expiresAt;
        }
    }
}
