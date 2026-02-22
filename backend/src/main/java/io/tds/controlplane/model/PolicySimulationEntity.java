package io.tds.controlplane.model;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;

@TableName("policy_simulations")
public class PolicySimulationEntity {
    @TableId
    private String simulationId;
    private String policyVersion;
    private String state;
    private Double coverage;
    private Double falseBlockRate;
    private Boolean approved;

    public String getSimulationId() { return simulationId; }
    public void setSimulationId(String simulationId) { this.simulationId = simulationId; }
    public String getPolicyVersion() { return policyVersion; }
    public void setPolicyVersion(String policyVersion) { this.policyVersion = policyVersion; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public Double getCoverage() { return coverage; }
    public void setCoverage(Double coverage) { this.coverage = coverage; }
    public Double getFalseBlockRate() { return falseBlockRate; }
    public void setFalseBlockRate(Double falseBlockRate) { this.falseBlockRate = falseBlockRate; }
    public Boolean getApproved() { return approved; }
    public void setApproved(Boolean approved) { this.approved = approved; }
}
