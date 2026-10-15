package com.devpbara;

import static org.assertj.core.api.Assertions.assertThat;

import com.devpbara.common.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

/** 기본(nodb) 프로필로 DB 없이 컨텍스트가 뜨는지 확인한다. */
@SpringBootTest(properties = "devpbara.public-base-url=http://example.test/")
class DevpbaraServerApplicationTests {

    @Autowired
    AppProperties appProperties;

    @Test
    void DB_없이_컨텍스트가_뜬다() {
        assertThat(appProperties.publicBaseUrl()).isEqualTo("http://example.test");
    }
}
