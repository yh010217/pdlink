package com.devpbara.document.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@Profile("!nodb")
@EnableScheduling
@RequiredArgsConstructor
public class DocumentUploadWorker {

    private final DocumentUploadService uploads;

    @Scheduled(fixedDelay = 1000)
    public void processUpload() {
        uploads.processNext();
    }

    @Scheduled(fixedDelay = 3000)
    public void cleanUpSources() {
        uploads.cleanUpSources();
    }
}
