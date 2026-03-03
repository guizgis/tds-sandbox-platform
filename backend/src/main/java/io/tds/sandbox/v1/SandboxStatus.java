package io.tds.sandbox.v1;

public class SandboxStatus {
    private String state;
    private String namespace;
    private String podName;
    private String createdAt;
    private String expiredAt;

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getNamespace() { return namespace; }
    public void setNamespace(String namespace) { this.namespace = namespace; }

    public String getPodName() { return podName; }
    public void setPodName(String podName) { this.podName = podName; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getExpiredAt() { return expiredAt; }
    public void setExpiredAt(String expiredAt) { this.expiredAt = expiredAt; }
}
