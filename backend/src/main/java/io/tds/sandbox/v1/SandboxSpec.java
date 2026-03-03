package io.tds.sandbox.v1;

import java.util.List;

public class SandboxSpec {
    private String name;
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

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public List<String> getDatasetIds() { return datasetIds; }
    public void setDatasetIds(List<String> datasetIds) { this.datasetIds = datasetIds; }

    public String getDatasetTier() { return datasetTier; }
    public void setDatasetTier(String datasetTier) { this.datasetTier = datasetTier; }

    public String getAlgorithmHash() { return algorithmHash; }
    public void setAlgorithmHash(String algorithmHash) { this.algorithmHash = algorithmHash; }

    public ResourceSpec getResourceSpec() { return resourceSpec; }
    public void setResourceSpec(ResourceSpec resourceSpec) { this.resourceSpec = resourceSpec; }

    public Integer getTtlHours() { return ttlHours; }
    public void setTtlHours(Integer ttlHours) { this.ttlHours = ttlHours; }

    public List<String> getPolicyRefs() { return policyRefs; }
    public void setPolicyRefs(List<String> policyRefs) { this.policyRefs = policyRefs; }

    public List<DataContract> getDataContracts() { return dataContracts; }
    public void setDataContracts(List<DataContract> dataContracts) { this.dataContracts = dataContracts; }

    public List<ExportRoute> getExportRoutes() { return exportRoutes; }
    public void setExportRoutes(List<ExportRoute> exportRoutes) { this.exportRoutes = exportRoutes; }

    public static class ResourceSpec {
        private String cpu;
        private String memory;
        private String gpu;

        public String getCpu() { return cpu; }
        public void setCpu(String cpu) { this.cpu = cpu; }

        public String getMemory() { return memory; }
        public void setMemory(String memory) { this.memory = memory; }

        public String getGpu() { return gpu; }
        public void setGpu(String gpu) { this.gpu = gpu; }
    }

    public static class DataContract {
        private String datasetId;
        private String contractId;
        private String endpoint;
        private String tokenRef;

        public String getDatasetId() { return datasetId; }
        public void setDatasetId(String datasetId) { this.datasetId = datasetId; }

        public String getContractId() { return contractId; }
        public void setContractId(String contractId) { this.contractId = contractId; }

        public String getEndpoint() { return endpoint; }
        public void setEndpoint(String endpoint) { this.endpoint = endpoint; }

        public String getTokenRef() { return tokenRef; }
        public void setTokenRef(String tokenRef) { this.tokenRef = tokenRef; }
    }

    public static class ExportRoute {
        private String consumerDid;
        private String endpoint;

        public String getConsumerDid() { return consumerDid; }
        public void setConsumerDid(String consumerDid) { this.consumerDid = consumerDid; }

        public String getEndpoint() { return endpoint; }
        public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
    }
}
