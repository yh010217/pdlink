package com.devpbara;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class DevpbaraServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(DevpbaraServerApplication.class, args);
    }
}
