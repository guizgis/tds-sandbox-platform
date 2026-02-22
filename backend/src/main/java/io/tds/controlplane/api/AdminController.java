package io.tds.controlplane.api;

import io.swagger.v3.oas.annotations.Operation;
import io.tds.controlplane.service.InitDbService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collections;
import java.util.Map;

@RestController
public class AdminController {
    private final InitDbService initDbService;

    public AdminController(InitDbService initDbService) {
        this.initDbService = initDbService;
    }

    @Operation(summary = "Initialize database schema")
    @PostMapping("/v1/admin/init-db")
    public Map<String, String> initDb() {
        initDbService.ensureSchema();
        return Collections.singletonMap("status", "initialized");
    }
}
