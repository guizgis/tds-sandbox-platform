package io.tds.sandbox.v1;

import lombok.Data;
import java.util.List;

@Data
public class SandboxSpec {
    private String type; // DEV or RUN
    private String image;
    private String tenantId;
    private List<String> datasetIds;
    private String datasetTier;
    private String algorithmHash;
    private ResourceSpec resourceSpec;
    private Integer ttlHours = 8;
    private List<String> policyRefs;
    private List<DataContract> dataContracts;
    private List<ExportRoute> exportRoutes;

    @Data
    public static class ResourceSpec {
        private String cpu;
        private String memory;
        private String gpu;
    }

    @Data
    public static class DataContract {
        private String datasetId;
        private String contractId;
        private String endpoint;
        private String tokenRef;
    }

    @Data
    public static class ExportRoute {
        private String consumerDid;
        private String endpoint;
    }
}
