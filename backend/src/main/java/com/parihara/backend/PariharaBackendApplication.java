package com.parihara.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class PariharaBackendApplication {
    public static void main(String[] args) {
        SpringApplication.run(PariharaBackendApplication.class, args);
    }
}
