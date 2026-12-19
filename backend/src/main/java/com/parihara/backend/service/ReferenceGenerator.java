package com.parihara.backend.service;

import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Component
public class ReferenceGenerator {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.BASIC_ISO_DATE;

    public String nextCampaignRef() {
        return "CAM-" + LocalDate.now().format(DATE_FMT) + "-" + shortUuid();
    }

    public String nextSupportRef() {
        return "SUP-" + LocalDate.now().format(DATE_FMT) + "-" + shortUuid();
    }

    private String shortUuid() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
    }
}
