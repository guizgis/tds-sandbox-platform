package io.tds.controlplane.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

@Service
public class MigrationGovernanceService {
    private final ObjectMapper objectMapper;

    public MigrationGovernanceService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> runtimeOwnershipOverview() {
        return readJsonResource("migration/runtime-ownership.json");
    }

    public Map<String, Object> latestGateReport() {
        return readJsonResource("migration/gate-report.json");
    }

    private Map<String, Object> readJsonResource(String path) {
        try {
            ClassPathResource resource = new ClassPathResource(path);
            try (InputStream is = resource.getInputStream()) {
                return objectMapper.readValue(is, new TypeReference<Map<String, Object>>() {});
            }
        } catch (IOException e) {
            Map<String, Object> fallback = new HashMap<String, Object>();
            fallback.put("error", "resource_unavailable");
            fallback.put("path", path);
            fallback.put("details", e.getMessage());
            return fallback;
        }
    }
}
