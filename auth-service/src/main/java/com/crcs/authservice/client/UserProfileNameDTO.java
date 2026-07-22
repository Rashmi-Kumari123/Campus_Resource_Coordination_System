package com.crcs.authservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Minimal view of user-service's UserProfileResponseDTO — only the name is needed.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserProfileNameDTO {
    private String name;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
