package com.briefready;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BriefReadyApplication {

    public static void main(String[] args) {
        SpringApplication.run(BriefReadyApplication.class, args);
    }
}
