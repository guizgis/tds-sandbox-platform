package io.tds.controlplane.service;

import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class ConnectorIntegrationService {

    // 1.2 Identity mapping from tenant_id to Connector DID
    private final Map<String, String> tenantToDidMap = new HashMap<String, String>() {{
        put("tenant-a", "did:web:dataspace.example.com:tenant-a");
        put("tenant-b", "did:web:dataspace.example.com:tenant-b");
    }};

    public String resolveDid(String tenantId) {
        return tenantToDidMap.getOrDefault(tenantId, "did:web:dataspace.example.com:default");
    }

    // 1.1 & 1.3 Negotiate Contract
    public Map<String, Object> negotiateContract(String consumerTenantId, String providerTenantId, String datasetId) {
        String consumerDid = resolveDid(consumerTenantId);
        String providerDid = resolveDid(providerTenantId);
        
        // Mocking contract negotiation logic
        Map<String, Object> contract = new LinkedHashMap<String, Object>();
        contract.put("contract_id", "ctr-" + UUID.randomUUID().toString().substring(0, 8));
        contract.put("consumer_did", consumerDid);
        contract.put("provider_did", providerDid);
        contract.put("dataset_id", datasetId);
        contract.put("status", "agreed");
        return contract;
    }

    // 1.1 & 1.3 Get Access Token
    public Map<String, Object> getAccessToken(String contractId) {
        // Mocking token exchange
        Map<String, Object> tokenResponse = new LinkedHashMap<String, Object>();
        tokenResponse.put("access_token", "jwt-" + UUID.randomUUID().toString());
        tokenResponse.put("expires_in", 3600);
        tokenResponse.put("endpoint", "https://provider-connector.example.com/api/v1/data");
        return tokenResponse;
    }

    // 1.1 Transfer Data (Export)
    public Map<String, Object> transferData(String producerTenantId, String consumerTenantId, String payloadRef) {
        String producerDid = resolveDid(producerTenantId);
        String consumerDid = resolveDid(consumerTenantId);
        
        Map<String, Object> transfer = new LinkedHashMap<String, Object>();
        transfer.put("transfer_id", "txn-" + UUID.randomUUID().toString().substring(0, 8));
        transfer.put("producer_did", producerDid);
        transfer.put("consumer_did", consumerDid);
        transfer.put("payload_ref", payloadRef);
        transfer.put("status", "transferred");
        return transfer;
    }
}
