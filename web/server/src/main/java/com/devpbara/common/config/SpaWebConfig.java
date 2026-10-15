package com.devpbara.common.config;

import java.io.IOException;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * 단일 jar 배포(T1-13)에서 FE 빌드(`classpath:/static`)를 서빙한다.
 * 파일이 없는 경로(`/docs/DOC-1`, `/view/SPEC-1` 등 FE 라우트)는 index.html로 보내 React Router가 처리하게 한다.
 * `/api/**`는 대상이 아니다 (없는 API는 JSON 404). FE를 포함하지 않고 빌드하면 아무 일도 하지 않는다.
 */
@Configuration
public class SpaWebConfig implements WebMvcConfigurer {

    private static final String INDEX = "index.html";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        Resource requested = location.createRelative(resourcePath);
                        if (requested.exists() && requested.isReadable()) {
                            return requested;
                        }
                        if (resourcePath.startsWith("api/") || resourcePath.equals("api")) {
                            return null;
                        }
                        Resource index = location.createRelative(INDEX);
                        return index.exists() && index.isReadable() ? index : null;
                    }
                });
    }
}
