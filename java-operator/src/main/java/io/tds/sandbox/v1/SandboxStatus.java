package io.tds.sandbox.v1;

import lombok.Data;

@Data
public class SandboxStatus {
    private String state;
    private String podName;
    private String namespace;
    private String createdAt;
    private String expiredAt;
}
