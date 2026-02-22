package io.tds.sandbox.client;

import lombok.extern.slf4j.Slf4j;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Slf4j
public class OpaClient {

    private final HttpClient client;
    private final String opaUrl;

    public OpaClient(String opaUrl) {
        this.opaUrl = opaUrl;
        this.client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build();
    }

    public boolean checkPolicy(String inputJson) {
        try {
            if (!isReady()) {
                log.error("OPA not ready or policies not loaded.");
                return false;
            }
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(opaUrl + "/v1/data/tds/sandbox/admission/allow"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(inputJson))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            
            if (response.statusCode() == 200) {
                // 简单的 JSON 解析 (实际应使用 Jackson)
                return response.body().contains("\"result\":true");
            } else {
                log.error("OPA check failed with status: {}", response.statusCode());
                return false;
            }
        } catch (Exception e) {
            log.error("Error calling OPA: {}", e.getMessage());
            return false;
        }
    }

    public boolean isReady() {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(opaUrl + "/v1/policies"))
                    .timeout(Duration.ofSeconds(2))
                    .GET()
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            return response.statusCode() == 200;
        } catch (Exception e) {
            log.error("Error checking OPA readiness: {}", e.getMessage());
            return false;
        }
    }
}
