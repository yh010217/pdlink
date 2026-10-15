package com.devpbara.common.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** 현재 시각은 이 Clock으로만 얻는다 ({@code LocalDateTime.now(clock)}). 테스트에서 고정 시각으로 교체 가능. */
@Configuration
public class TimeConfig {

    @Bean
    public Clock clock(AppProperties appProperties) {
        return Clock.system(appProperties.timeZone());
    }
}
